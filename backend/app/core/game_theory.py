from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

from app.core.simplex import solve_simplex
from app.core.simplex_types import SimplexProblem

GameType = Literal["pure_saddle", "mixed"]


@dataclass(frozen=True)
class DominanceStep:
    player: Literal["row", "col"]
    removed_index: int
    dominated_by: int


@dataclass(frozen=True)
class GameTheoryResult:
    game_type: GameType
    row_mins: list[Fraction]
    col_maxs: list[Fraction]
    lower_value: Fraction
    upper_value: Fraction
    saddle_points: list[tuple[int, int]]
    dominance_steps: list[DominanceStep]
    game_value: Fraction
    row_strategy: list[Fraction]
    col_strategy: list[Fraction]
    shift_applied: Fraction


def _reduce_dominance(
    matrix: list[list[Fraction]],
) -> tuple[list[int], list[int], list[DominanceStep]]:
    active_rows = list(range(len(matrix)))
    active_cols = list(range(len(matrix[0])))
    steps: list[DominanceStep] = []

    changed = True
    while changed and (len(active_rows) > 1 or len(active_cols) > 1):
        changed = False

        # Dominirani retci (Igrač I max): r1 dominiran s r2 ako a[r1][c] <= a[r2][c]
        if len(active_rows) > 1:
            removed_r: int | None = None
            dom_by_r: int | None = None
            for r1 in active_rows:
                for r2 in active_rows:
                    if r1 == r2:
                        continue
                    if all(matrix[r1][c] <= matrix[r2][c] for c in active_cols) and any(
                        matrix[r1][c] < matrix[r2][c] for c in active_cols
                    ):
                        removed_r, dom_by_r = r1, r2
                        break
                if removed_r is not None:
                    break
            if removed_r is not None and dom_by_r is not None:
                active_rows.remove(removed_r)
                steps.append(DominanceStep("row", removed_r, dom_by_r))
                changed = True
                continue

        # Dominirani stupci (Igrač II min): c1 dominiran s c2 ako a[r][c1] >= a[r][c2]
        if len(active_cols) > 1:
            removed_c: int | None = None
            dom_by_c: int | None = None
            for c1 in active_cols:
                for c2 in active_cols:
                    if c1 == c2:
                        continue
                    if all(matrix[r][c1] >= matrix[r][c2] for r in active_rows) and any(
                        matrix[r][c1] > matrix[r][c2] for r in active_rows
                    ):
                        removed_c, dom_by_c = c1, c2
                        break
                if removed_c is not None:
                    break
            if removed_c is not None and dom_by_c is not None:
                active_cols.remove(removed_c)
                steps.append(DominanceStep("col", removed_c, dom_by_c))
                changed = True

    return active_rows, active_cols, steps


def solve_game_theory(matrix: list[list[Fraction]]) -> GameTheoryResult:
    m = len(matrix)
    n = len(matrix[0]) if m > 0 else 0
    if m == 0 or n == 0:
        raise ValueError("Matrica isplata ne smije biti prazna.")

    row_mins = [min(row) for row in matrix]
    col_maxs = [max(matrix[r][c] for r in range(m)) for c in range(n)]
    lower_val = max(row_mins)
    upper_val = min(col_maxs)

    # 1. Provjera sedlaste točke (čiste strategije)
    if lower_val == upper_val:
        saddle_points = [
            (r, c)
            for r in range(m)
            for c in range(n)
            if matrix[r][c] == lower_val and row_mins[r] == lower_val and col_maxs[c] == upper_val
        ]
        r0, c0 = saddle_points[0]
        row_strat = [Fraction(1 if i == r0 else 0) for i in range(m)]
        col_strat = [Fraction(1 if j == c0 else 0) for j in range(n)]
        return GameTheoryResult(
            game_type="pure_saddle",
            row_mins=row_mins,
            col_maxs=col_maxs,
            lower_value=lower_val,
            upper_value=upper_val,
            saddle_points=saddle_points,
            dominance_steps=[],
            game_value=lower_val,
            row_strategy=row_strat,
            col_strategy=col_strat,
            shift_applied=Fraction(0),
        )

    # 2. Iterativna redukcija dominacijom
    act_r, act_c, dom_steps = _reduce_dominance(matrix)
    sub = [[matrix[r][c] for c in act_c] for r in act_r]
    sm, sn = len(act_r), len(act_c)

    # 3. Pomak matrice da svi elementi budu strogo pozitivni (v' > 0)
    min_entry = min(val for row in sub for val in row)
    shift = -min_entry + Fraction(1) if min_entry <= 0 else Fraction(0)
    shifted = [[val + shift for val in row] for row in sub]

    # LP za Igrača II (stupci): max sum(y_j) s.t. A' y <= 1, y >= 0
    lp_col = solve_simplex(
        SimplexProblem(
            sense="max",
            c=[Fraction(1)] * sn,
            a_matrix=shifted,
            ops=["<="] * sm,
            b=[Fraction(1)] * sm,
        )
    )
    assert (
        lp_col.status == "optimal" and lp_col.optimal_value is not None and lp_col.optimal_value > 0
    )
    v_shifted = Fraction(1) / lp_col.optimal_value
    sub_q = [lp_col.solution[f"x_{j + 1}"] * v_shifted for j in range(sn)]

    # LP za Igrača I (retci): min sum(x_i) s.t. (A')^T x >= 1, x >= 0
    shifted_t = [[shifted[r][c] for r in range(sm)] for c in range(sn)]
    lp_row = solve_simplex(
        SimplexProblem(
            sense="min",
            c=[Fraction(1)] * sm,
            a_matrix=shifted_t,
            ops=[">="] * sn,
            b=[Fraction(1)] * sn,
        )
    )
    assert (
        lp_row.status == "optimal" and lp_row.optimal_value is not None and lp_row.optimal_value > 0
    )
    sub_p = [lp_row.solution[f"x_{i + 1}"] * v_shifted for i in range(sm)]

    row_strat = [Fraction(0)] * m
    for idx, orig_r in enumerate(act_r):
        row_strat[orig_r] = sub_p[idx]

    col_strat = [Fraction(0)] * n
    for idx, orig_c in enumerate(act_c):
        col_strat[orig_c] = sub_q[idx]

    return GameTheoryResult(
        game_type="mixed",
        row_mins=row_mins,
        col_maxs=col_maxs,
        lower_value=lower_val,
        upper_value=upper_val,
        saddle_points=[],
        dominance_steps=dom_steps,
        game_value=v_shifted - shift,
        row_strategy=row_strat,
        col_strategy=col_strat,
        shift_applied=shift,
    )
