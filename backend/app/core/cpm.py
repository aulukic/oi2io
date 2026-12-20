from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

CpmMode = Literal["cpm", "pert"]


@dataclass(frozen=True)
class ActivityInput:
    id: str
    predecessors: list[str]
    duration: Fraction | None = None
    optimistic: Fraction | None = None
    most_likely: Fraction | None = None
    pessimistic: Fraction | None = None


@dataclass(frozen=True)
class ActivityResult:
    id: str
    predecessors: list[str]
    successors: list[str]
    duration: Fraction
    variance: Fraction | None
    es: Fraction
    ef: Fraction
    ls: Fraction
    lf: Fraction
    total_float: Fraction
    free_float: Fraction
    is_critical: bool


@dataclass(frozen=True)
class CpmResult:
    mode: CpmMode
    project_duration: Fraction
    activities: list[ActivityResult]
    critical_paths: list[list[str]]
    critical_path_variance: Fraction | None
    critical_path_std: float | None
    target_time: Fraction | None
    target_probability: float | None


def _normal_cdf(z: float) -> float:
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def solve_cpm(
    activities: list[ActivityInput],
    mode: CpmMode = "cpm",
    target_time: Fraction | None = None,
) -> CpmResult:
    if not activities:
        raise ValueError("Lista aktivnosti ne smije biti prazna.")

    ids = [a.id for a in activities]
    if len(set(ids)) != len(ids):
        raise ValueError("Oznake aktivnosti moraju biti jedinstvene.")

    act_map = {a.id: a for a in activities}
    durations: dict[str, Fraction] = {}
    variances: dict[str, Fraction | None] = {}

    for act in activities:
        for p in act.predecessors:
            if p not in act_map:
                raise ValueError(f"Nepoznati prethodnik '{p}' za aktivnost '{act.id}'.")
            if p == act.id:
                raise ValueError(f"Aktivnost '{act.id}' ne može biti prethodnik sama sebi.")

        if mode == "cpm":
            if act.duration is None or act.duration < 0:
                raise ValueError(f"Aktivnost '{act.id}' mora imati nenegativno trajanje.")
            durations[act.id] = act.duration
            variances[act.id] = None
        else:
            if act.optimistic is None or act.most_likely is None or act.pessimistic is None:
                raise ValueError(f"PERT aktivnost '{act.id}' zahtijeva a, m i b.")
            if not (Fraction(0) <= act.optimistic <= act.most_likely <= act.pessimistic):
                raise ValueError(f"Za PERT aktivnost '{act.id}' mora vrijediti 0 <= a <= m <= b.")
            durations[act.id] = (act.optimistic + 4 * act.most_likely + act.pessimistic) / 6
            sigma = (act.pessimistic - act.optimistic) / 6
            variances[act.id] = sigma * sigma

    # Izgradnja grafa i topološko sortiranje (Kahn)
    succs: dict[str, list[str]] = {aid: [] for aid in ids}
    in_deg: dict[str, int] = {aid: len(act_map[aid].predecessors) for aid in ids}
    for act in activities:
        for p in act.predecessors:
            succs[p].append(act.id)

    q: deque[str] = deque(aid for aid in ids if in_deg[aid] == 0)
    topo: list[str] = []
    while q:
        u = q.popleft()
        topo.append(u)
        for v in succs[u]:
            in_deg[v] -= 1
            if in_deg[v] == 0:
                q.append(v)

    if len(topo) != len(ids):
        raise ValueError("Mrežni dijagram sadrži ciklus — CPM/PERT zahtijeva aciklički graf (DAG).")

    # Forward pass (ES, EF)
    es: dict[str, Fraction] = {}
    ef: dict[str, Fraction] = {}
    for u in topo:
        preds = act_map[u].predecessors
        es[u] = max((ef[p] for p in preds), default=Fraction(0))
        ef[u] = es[u] + durations[u]

    project_duration = max(ef.values(), default=Fraction(0))

    # Backward pass (LS, LF)
    ls: dict[str, Fraction] = {}
    lf: dict[str, Fraction] = {}
    for u in reversed(topo):
        lf[u] = min((ls[v] for v in succs[u]), default=project_duration)
        ls[u] = lf[u] - durations[u]

    # Rezerve (TF, FF) i kritične aktivnosti
    results: list[ActivityResult] = []
    crit_set: set[str] = set()
    for aid in ids:
        tf = ls[aid] - es[aid]
        ff = (
            min((es[v] for v in succs[aid]), default=project_duration) - ef[aid]
            if succs[aid]
            else project_duration - ef[aid]
        )
        is_crit = tf == 0
        if is_crit:
            crit_set.add(aid)
        results.append(
            ActivityResult(
                id=aid,
                predecessors=act_map[aid].predecessors,
                successors=succs[aid],
                duration=durations[aid],
                variance=variances[aid],
                es=es[aid],
                ef=ef[aid],
                ls=ls[aid],
                lf=lf[aid],
                total_float=tf,
                free_float=ff,
                is_critical=is_crit,
            )
        )

    # Svi kritični putevi (od startnih kritičnih do završnih kritičnih čvorova)
    critical_paths: list[list[str]] = []
    start_crit = [aid for aid in ids if aid in crit_set and not act_map[aid].predecessors]

    def dfs_paths(u: str, path: list[str]) -> None:
        if not succs[u] and ef[u] == project_duration:
            critical_paths.append(path[:])
            return
        for v in succs[u]:
            if v in crit_set and ef[u] == es[v]:
                path.append(v)
                dfs_paths(v, path)
                path.pop()

    for s in start_crit:
        dfs_paths(s, [s])

    # PERT varijanca i vjerojatnost završetka do roka T
    cp_var: Fraction | None = None
    cp_std: float | None = None
    target_prob: float | None = None

    if mode == "pert" and critical_paths:
        # Kod višestrukih kritičnih puteva uzima se onaj s najvećom varijancom (konzervativno)
        path_vars = [
            sum((variances[node] or Fraction(0) for node in path), Fraction(0))
            for path in critical_paths
        ]
        cp_var = max(path_vars)
        cp_std = math.sqrt(float(cp_var))
        if target_time is not None:
            if cp_std == 0:
                target_prob = 1.0 if target_time >= project_duration else 0.0
            else:
                z = (float(target_time) - float(project_duration)) / cp_std
                target_prob = round(_normal_cdf(z), 6)

    return CpmResult(
        mode=mode,
        project_duration=project_duration,
        activities=results,
        critical_paths=critical_paths,
        critical_path_variance=cp_var,
        critical_path_std=round(cp_std, 6) if cp_std is not None else None,
        target_time=target_time,
        target_probability=target_prob,
    )
