from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

InitialMethod = Literal["nw", "min_cost", "vam"]
DummyKind = Literal["none", "dummy_source", "dummy_dest"]


@dataclass(frozen=True)
class TransportStep:
    iteration: int
    note_key: str
    allocations: list[list[Fraction | None]]
    u: list[Fraction | None]
    v: list[Fraction | None]
    deltas: list[list[Fraction | None]]
    entering_cell: tuple[int, int] | None
    loop: list[tuple[int, int]]
    theta: Fraction | None
    total_cost: Fraction


@dataclass(frozen=True)
class TransportResult:
    initial_method: InitialMethod
    dummy_added: DummyKind
    costs: list[list[Fraction]]
    supply: list[Fraction]
    demand: list[Fraction]
    initial_cost: Fraction
    optimal_cost: Fraction
    has_alternative_optima: bool
    is_degenerate: bool
    steps: list[TransportStep]


class _DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))

    def find(self, x: int) -> int:
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a: int, b: int) -> bool:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        self.parent[ra] = rb
        return True


def _balance_problem(
    costs: list[list[Fraction]],
    supply: list[Fraction],
    demand: list[Fraction],
) -> tuple[list[list[Fraction]], list[Fraction], list[Fraction], DummyKind]:
    c_mat = [row[:] for row in costs]
    sup = supply[:]
    dem = demand[:]
    total_s = sum(sup, Fraction(0))
    total_d = sum(dem, Fraction(0))

    if total_s > total_d:
        diff = total_s - total_d
        for row in c_mat:
            row.append(Fraction(0))
        dem.append(diff)
        return c_mat, sup, dem, "dummy_dest"

    if total_d > total_s:
        diff = total_d - total_s
        c_mat.append([Fraction(0) for _ in dem])
        sup.append(diff)
        return c_mat, sup, dem, "dummy_source"

    return c_mat, sup, dem, "none"


def _initial_nw(supply: list[Fraction], demand: list[Fraction]) -> dict[tuple[int, int], Fraction]:
    m, n = len(supply), len(demand)
    rem_s, rem_d = supply[:], demand[:]
    basis: dict[tuple[int, int], Fraction] = {}
    i, j = 0, 0
    while i < m and j < n:
        qty = min(rem_s[i], rem_d[j])
        basis[(i, j)] = qty
        rem_s[i] -= qty
        rem_d[j] -= qty
        if rem_s[i] == 0 and rem_d[j] == 0:
            if i + 1 < m:
                i += 1
            else:
                j += 1
        elif rem_s[i] == 0:
            i += 1
        else:
            j += 1
    return basis


def _initial_min_cost(
    costs: list[list[Fraction]], supply: list[Fraction], demand: list[Fraction]
) -> dict[tuple[int, int], Fraction]:
    m, n = len(supply), len(demand)
    rem_s, rem_d = supply[:], demand[:]
    active_r = set(range(m))
    active_c = set(range(n))
    basis: dict[tuple[int, int], Fraction] = {}

    while active_r and active_c:
        i, j = min(
            ((r, c) for r in active_r for c in active_c),
            key=lambda rc: (costs[rc[0]][rc[1]], rc[0], rc[1]),
        )
        qty = min(rem_s[i], rem_d[j])
        basis[(i, j)] = qty
        rem_s[i] -= qty
        rem_d[j] -= qty
        if rem_s[i] == 0 and rem_d[j] == 0:
            if len(active_r) > 1:
                active_r.remove(i)
            else:
                active_c.remove(j)
        elif rem_s[i] == 0:
            active_r.remove(i)
        else:
            active_c.remove(j)
    return basis


def _initial_vam(
    costs: list[list[Fraction]], supply: list[Fraction], demand: list[Fraction]
) -> dict[tuple[int, int], Fraction]:
    m, n = len(supply), len(demand)
    rem_s, rem_d = supply[:], demand[:]
    active_r = set(range(m))
    active_c = set(range(n))
    basis: dict[tuple[int, int], Fraction] = {}

    while active_r and active_c:
        best_pen = Fraction(-1)
        best_cell: tuple[int, int] | None = None

        for r in sorted(active_r):
            row_vals = sorted((costs[r][c], c) for c in active_c)
            pen = row_vals[1][0] - row_vals[0][0] if len(row_vals) >= 2 else row_vals[0][0]
            cand = (r, row_vals[0][1])
            if pen > best_pen or (
                pen == best_pen
                and best_cell is not None
                and costs[cand[0]][cand[1]] < costs[best_cell[0]][best_cell[1]]
            ):
                best_pen = pen
                best_cell = cand

        for c in sorted(active_c):
            col_vals = sorted((costs[r][c], r) for r in active_r)
            pen = col_vals[1][0] - col_vals[0][0] if len(col_vals) >= 2 else col_vals[0][0]
            cand = (col_vals[0][1], c)
            if pen > best_pen or (
                pen == best_pen
                and best_cell is not None
                and costs[cand[0]][cand[1]] < costs[best_cell[0]][best_cell[1]]
            ):
                best_pen = pen
                best_cell = cand

        assert best_cell is not None
        i, j = best_cell
        qty = min(rem_s[i], rem_d[j])
        basis[(i, j)] = qty
        rem_s[i] -= qty
        rem_d[j] -= qty
        if rem_s[i] == 0 and rem_d[j] == 0:
            if len(active_r) > 1:
                active_r.remove(i)
            else:
                active_c.remove(j)
        elif rem_s[i] == 0:
            active_r.remove(i)
        else:
            active_c.remove(j)
    return basis


def _complete_basis(
    basis: dict[tuple[int, int], Fraction],
    costs: list[list[Fraction]],
    m: int,
    n: int,
) -> bool:
    """Dodaje simboličke ε-ćelije (alokacija 0) bez stvaranja ciklusa do m + n - 1 ćelija."""
    dsu = _DSU(m + n)
    for r, c in basis:
        dsu.union(r, m + c)

    if len(basis) >= m + n - 1:
        return any(val == 0 for val in basis.values())

    candidates = sorted(
        ((r, c) for r in range(m) for c in range(n) if (r, c) not in basis),
        key=lambda rc: (costs[rc[0]][rc[1]], rc[0], rc[1]),
    )
    for r, c in candidates:
        if len(basis) == m + n - 1:
            break
        if dsu.union(r, m + c):
            basis[(r, c)] = Fraction(0)
    return True


def _compute_potentials(
    basis: dict[tuple[int, int], Fraction],
    costs: list[list[Fraction]],
    m: int,
    n: int,
) -> tuple[list[Fraction | None], list[Fraction | None]]:
    u: list[Fraction | None] = [None] * m
    v: list[Fraction | None] = [None] * n
    u[0] = Fraction(0)

    adj_r: list[list[int]] = [[] for _ in range(m)]
    adj_c: list[list[int]] = [[] for _ in range(n)]
    for r, c in basis:
        adj_r[r].append(c)
        adj_c[c].append(r)

    q: deque[tuple[str, int]] = deque([("r", 0)])
    while q:
        kind, idx = q.popleft()
        if kind == "r":
            ui = u[idx]
            assert ui is not None
            for c in adj_r[idx]:
                if v[c] is None:
                    v[c] = costs[idx][c] - ui
                    q.append(("c", c))
        else:
            vj = v[idx]
            assert vj is not None
            for r in adj_c[idx]:
                if u[r] is None:
                    u[r] = costs[r][idx] - vj
                    q.append(("r", r))
    return u, v


def _find_loop(
    entering: tuple[int, int],
    basis: dict[tuple[int, int], Fraction],
) -> list[tuple[int, int]]:
    er, ec = entering
    by_row: dict[int, list[int]] = {}
    by_col: dict[int, list[int]] = {}
    for r, c in basis:
        by_row.setdefault(r, []).append(c)
        by_col.setdefault(c, []).append(r)

    path: list[tuple[int, int]] = [entering]
    visited: set[tuple[int, int]] = {entering}

    def dfs(r: int, c: int, move_horizontal: bool) -> bool:
        if move_horizontal:
            for nc in by_row.get(r, []):
                nxt = (r, nc)
                if nxt not in visited:
                    visited.add(nxt)
                    path.append(nxt)
                    if dfs(r, nc, False):
                        return True
                    path.pop()
                    visited.remove(nxt)
        else:
            if c == ec and len(path) >= 4:
                return True
            for nr in by_col.get(c, []):
                nxt = (nr, c)
                if nxt not in visited:
                    visited.add(nxt)
                    path.append(nxt)
                    if dfs(nr, c, True):
                        return True
                    path.pop()
                    visited.remove(nxt)
        return False

    if not dfs(er, ec, True):
        raise RuntimeError("Zatvorena petlja nije pronađena (neispravna baza).")
    return path


def _total_cost(basis: dict[tuple[int, int], Fraction], costs: list[list[Fraction]]) -> Fraction:
    return sum((qty * costs[r][c] for (r, c), qty in basis.items()), Fraction(0))


def _alloc_grid(
    basis: dict[tuple[int, int], Fraction], m: int, n: int
) -> list[list[Fraction | None]]:
    grid: list[list[Fraction | None]] = [[None for _ in range(n)] for _ in range(m)]
    for (r, c), qty in basis.items():
        grid[r][c] = qty
    return grid


def solve_transport(
    costs: list[list[Fraction]],
    supply: list[Fraction],
    demand: list[Fraction],
    method: InitialMethod = "vam",
    max_iterations: int = 50,
) -> TransportResult:
    c_mat, sup, dem, dummy_added = _balance_problem(costs, supply, demand)
    m, n = len(sup), len(dem)

    if method == "nw":
        basis = _initial_nw(sup, dem)
    elif method == "min_cost":
        basis = _initial_min_cost(c_mat, sup, dem)
    else:
        basis = _initial_vam(c_mat, sup, dem)

    is_degenerate = _complete_basis(basis, c_mat, m, n)
    initial_cost = _total_cost(basis, c_mat)
    steps: list[TransportStep] = []
    has_alt = False

    for iteration in range(max_iterations):
        u, v = _compute_potentials(basis, c_mat, m, n)
        deltas: list[list[Fraction | None]] = [[None for _ in range(n)] for _ in range(m)]
        best_delta = Fraction(0)
        entering: tuple[int, int] | None = None

        for r in range(m):
            for c in range(n):
                if (r, c) in basis:
                    continue
                ur, vc = u[r], v[c]
                assert ur is not None and vc is not None
                delta = c_mat[r][c] - (ur + vc)
                deltas[r][c] = delta
                if delta < best_delta:
                    best_delta = delta
                    entering = (r, c)

        cur_cost = _total_cost(basis, c_mat)
        if entering is None:
            has_alt = any(
                deltas[r][c] == 0 for r in range(m) for c in range(n) if (r, c) not in basis
            )
            steps.append(
                TransportStep(
                    iteration=iteration,
                    note_key="transport_optimal",
                    allocations=_alloc_grid(basis, m, n),
                    u=u,
                    v=v,
                    deltas=deltas,
                    entering_cell=None,
                    loop=[],
                    theta=None,
                    total_cost=cur_cost,
                )
            )
            break

        loop = _find_loop(entering, basis)
        minus_cells = [loop[k] for k in range(1, len(loop), 2)]
        theta = min(basis[cell] for cell in minus_cells)
        if theta == 0:
            is_degenerate = True

        steps.append(
            TransportStep(
                iteration=iteration,
                note_key="transport_initial" if iteration == 0 else "transport_modi_step",
                allocations=_alloc_grid(basis, m, n),
                u=u,
                v=v,
                deltas=deltas,
                entering_cell=entering,
                loop=loop,
                theta=theta,
                total_cost=cur_cost,
            )
        )

        # Preraspodjela duž zatvorene petlje
        basis[entering] = theta
        for k in range(2, len(loop), 2):
            basis[loop[k]] += theta
        for cell in minus_cells:
            basis[cell] -= theta

        # Izbaci točno jednu minus-ćeliju koja je pala na 0 (ostale ostaju ε-bazne)
        leaving = next(cell for cell in minus_cells if basis[cell] == 0)
        del basis[leaving]

    final_cost = _total_cost(basis, c_mat)
    return TransportResult(
        initial_method=method,
        dummy_added=dummy_added,
        costs=c_mat,
        supply=sup,
        demand=dem,
        initial_cost=initial_cost,
        optimal_cost=final_cost,
        has_alternative_optima=has_alt,
        is_degenerate=is_degenerate,
        steps=steps,
    )
