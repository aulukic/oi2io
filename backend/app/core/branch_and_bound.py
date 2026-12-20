from __future__ import annotations

import heapq
import math
from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

from app.core.simplex import solve_simplex
from app.core.simplex_types import ConstraintOp, SimplexProblem

Sense = Literal["max", "min"]
NodeStatus = Literal["branched", "integer_feasible", "pruned_bound", "infeasible", "unbounded"]
BBStatus = Literal["optimal", "infeasible", "unbounded", "node_limit"]


@dataclass(frozen=True)
class BBNode:
    node_id: int
    parent_id: int | None
    depth: int
    added_constraint: str | None
    status: NodeStatus
    lp_value: Fraction | None
    solution: dict[str, Fraction]
    branch_var: str | None


@dataclass(frozen=True)
class BBResult:
    status: BBStatus
    sense: Sense
    optimal_value: Fraction | None
    solution: dict[str, Fraction]
    best_node_id: int | None
    nodes: list[BBNode]


def _is_better(candidate: Fraction, incumbent: Fraction | None, sense: Sense) -> bool:
    if incumbent is None:
        return True
    return candidate > incumbent if sense == "max" else candidate < incumbent


def _can_prune(lp_val: Fraction, incumbent: Fraction | None, sense: Sense) -> bool:
    if incumbent is None:
        return False
    return lp_val <= incumbent if sense == "max" else lp_val >= incumbent


def _pick_branch_var(
    sol: dict[str, Fraction],
    var_names: list[str],
    int_indices: set[int],
) -> tuple[int, str, Fraction] | None:
    best: tuple[Fraction, int, str, Fraction] | None = None
    half = Fraction(1, 2)
    for idx in sorted(int_indices):
        name = var_names[idx]
        val = sol[name]
        if val.denominator != 1:
            frac_part = val - math.floor(val)
            dist = abs(frac_part - half)
            cand = (dist, idx, name, val)
            if best is None or cand < best:
                best = cand
    if best is None:
        return None
    return best[1], best[2], best[3]


def solve_branch_and_bound(
    sense: Sense,
    c: list[Fraction],
    a_matrix: list[list[Fraction]],
    ops: list[ConstraintOp],
    b: list[Fraction],
    integer_vars: list[int] | None = None,
    max_nodes: int = 80,
) -> BBResult:
    n = len(c)
    var_names = [f"x_{i + 1}" for i in range(n)]
    int_indices = set(range(n)) if integer_vars is None else set(integer_vars)

    nodes: list[BBNode] = []
    best_val: Fraction | None = None
    best_sol: dict[str, Fraction] = {}
    best_node_id: int | None = None

    # Prioritetni red (Best-First): (priority_key, counter, parent_id, depth, added_str, extra_cons)
    ExtraCons = list[tuple[list[Fraction], ConstraintOp, Fraction]]
    pq: list[tuple[float, int, int | None, int, str | None, ExtraCons]] = []
    counter = 0
    heapq.heappush(pq, (0.0, counter, None, 0, None, []))
    hit_limit = False

    while pq:
        if len(nodes) >= max_nodes:
            hit_limit = True
            break

        _, _, parent_id, depth, added_str, extra_cons = heapq.heappop(pq)
        node_id = len(nodes)

        cur_a = [row[:] for row in a_matrix] + [ec[0] for ec in extra_cons]
        cur_ops = list(ops) + [ec[1] for ec in extra_cons]
        cur_b = list(b) + [ec[2] for ec in extra_cons]

        lp_res = solve_simplex(
            SimplexProblem(
                sense=sense,
                c=c,
                a_matrix=cur_a,
                ops=cur_ops,
                b=cur_b,
                var_names=var_names,
            )
        )

        if lp_res.status == "unbounded":
            nodes.append(BBNode(node_id, parent_id, depth, added_str, "unbounded", None, {}, None))
            if node_id == 0:
                return BBResult("unbounded", sense, None, {}, None, nodes)
            continue

        if lp_res.status != "optimal" or lp_res.optimal_value is None:
            nodes.append(BBNode(node_id, parent_id, depth, added_str, "infeasible", None, {}, None))
            continue

        lp_val = lp_res.optimal_value
        if _can_prune(lp_val, best_val, sense):
            nodes.append(
                BBNode(
                    node_id,
                    parent_id,
                    depth,
                    added_str,
                    "pruned_bound",
                    lp_val,
                    lp_res.solution,
                    None,
                )
            )
            continue

        branch = _pick_branch_var(lp_res.solution, var_names, int_indices)
        if branch is None:
            nodes.append(
                BBNode(
                    node_id,
                    parent_id,
                    depth,
                    added_str,
                    "integer_feasible",
                    lp_val,
                    lp_res.solution,
                    None,
                )
            )
            if _is_better(lp_val, best_val, sense):
                best_val = lp_val
                best_sol = dict(lp_res.solution)
                best_node_id = node_id
            continue

        b_idx, b_name, b_val = branch
        floor_v = Fraction(math.floor(b_val))
        ceil_v = Fraction(math.ceil(b_val))

        nodes.append(
            BBNode(
                node_id,
                parent_id,
                depth,
                added_str,
                "branched",
                lp_val,
                lp_res.solution,
                b_name,
            )
        )

        unit_row = [Fraction(1 if j == b_idx else 0) for j in range(n)]
        prio = -float(lp_val) if sense == "max" else float(lp_val)

        counter += 1
        heapq.heappush(
            pq,
            (
                prio,
                counter,
                node_id,
                depth + 1,
                f"{b_name} <= {floor_v}",
                [*extra_cons, (unit_row, "<=", floor_v)],
            ),
        )
        counter += 1
        heapq.heappush(
            pq,
            (
                prio,
                counter,
                node_id,
                depth + 1,
                f"{b_name} >= {ceil_v}",
                [*extra_cons, (unit_row, ">=", ceil_v)],
            ),
        )

    if best_val is not None:
        final_status: BBStatus = "node_limit" if hit_limit else "optimal"
        return BBResult(final_status, sense, best_val, best_sol, best_node_id, nodes)

    return BBResult("node_limit" if hit_limit else "infeasible", sense, None, {}, None, nodes)
