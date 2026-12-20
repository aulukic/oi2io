from fractions import Fraction
from typing import Literal

from app.core.simplex_types import (
    ConstraintOp,
    SimplexProblem,
    SimplexResult,
    SimplexStep,
)

MAX_VARS = 20
MAX_CONSTRAINTS = 20


def _pivot(tableau: list[list[Fraction]], pivot_row: int, pivot_col: int) -> None:
    pivot_val = tableau[pivot_row][pivot_col]
    tableau[pivot_row] = [val / pivot_val for val in tableau[pivot_row]]
    for r, row in enumerate(tableau):
        if r == pivot_row:
            continue
        factor = row[pivot_col]
        if factor != 0:
            tableau[r] = [row[c] - factor * tableau[pivot_row][c] for c in range(len(row))]


def _run_phase(
    tableau: list[list[Fraction]],
    basis: list[int],
    var_names: list[str],
    phase: Literal[1, 2],
    steps: list[SimplexStep],
    max_iterations: int,
) -> tuple[Literal["optimal", "unbounded", "max_iterations"], bool]:
    num_vars = len(var_names)
    num_rows = len(basis)
    is_degenerate = False

    for iteration in range(max_iterations):
        obj_row = tableau[-1]
        # Bland's rule: smallest index with negative reduced cost
        entering_col = next((j for j in range(num_vars) if obj_row[j] < 0), None)

        if entering_col is None:
            steps.append(
                SimplexStep(
                    phase=phase,
                    iteration=iteration,
                    var_names=list(var_names),
                    basis=[var_names[i] for i in basis],
                    tableau=[list(r) for r in tableau],
                    entering_col=None,
                    leaving_row=None,
                    pivot_value=None,
                    ratios=[None] * num_rows,
                    note_key=f"phase_{phase}_optimal",
                )
            )
            return "optimal", is_degenerate

        ratios: list[Fraction | None] = []
        leaving_row: int | None = None
        min_ratio: Fraction | None = None

        for i in range(num_rows):
            coeff = tableau[i][entering_col]
            if coeff > 0:
                ratio = tableau[i][-1] / coeff
                ratios.append(ratio)
                if ratio == 0:
                    is_degenerate = True
                if (
                    min_ratio is None
                    or ratio < min_ratio
                    or (ratio == min_ratio and basis[i] < basis[leaving_row])  # type: ignore[index]
                ):
                    min_ratio = ratio
                    leaving_row = i
            else:
                ratios.append(None)

        if leaving_row is None:
            steps.append(
                SimplexStep(
                    phase=phase,
                    iteration=iteration,
                    var_names=list(var_names),
                    basis=[var_names[i] for i in basis],
                    tableau=[list(r) for r in tableau],
                    entering_col=entering_col,
                    leaving_row=None,
                    pivot_value=None,
                    ratios=ratios,
                    note_key="unbounded",
                )
            )
            return "unbounded", is_degenerate

        pivot_val = tableau[leaving_row][entering_col]
        steps.append(
            SimplexStep(
                phase=phase,
                iteration=iteration,
                var_names=list(var_names),
                basis=[var_names[i] for i in basis],
                tableau=[list(r) for r in tableau],
                entering_col=entering_col,
                leaving_row=leaving_row,
                pivot_value=pivot_val,
                ratios=ratios,
                note_key=f"phase_{phase}_pivot",
            )
        )
        _pivot(tableau, leaving_row, entering_col)
        basis[leaving_row] = entering_col

    return "max_iterations", is_degenerate


def _flip_op(op: ConstraintOp) -> ConstraintOp:
    if op == "<=":
        return ">="
    if op == ">=":
        return "<="
    return "="


def solve_simplex(problem: SimplexProblem) -> SimplexResult:
    n_dec = len(problem.c)
    m = len(problem.b)
    if n_dec == 0 or m == 0:
        raise ValueError("Problem must have at least one variable and one constraint.")
    if n_dec > MAX_VARS or m > MAX_CONSTRAINTS:
        raise ValueError(f"Limits exceeded: max {MAX_VARS} vars and {MAX_CONSTRAINTS} constraints.")

    dec_names = problem.var_names or [f"x_{i + 1}" for i in range(n_dec)]
    internal_c = list(problem.c) if problem.sense == "max" else [-val for val in problem.c]

    # Normalize b_i >= 0
    norm_a: list[list[Fraction]] = []
    norm_ops: list[ConstraintOp] = []
    norm_b: list[Fraction] = []
    for i in range(m):
        if problem.b[i] < 0:
            norm_a.append([-val for val in problem.a_matrix[i]])
            norm_ops.append(_flip_op(problem.ops[i]))
            norm_b.append(-problem.b[i])
        else:
            norm_a.append(list(problem.a_matrix[i]))
            norm_ops.append(problem.ops[i])
            norm_b.append(problem.b[i])

    # Build augmented columns (slack, surplus, artificial)
    var_names = list(dec_names)
    extra_cols: list[list[Fraction]] = []
    artificial_indices: list[int] = []
    basis: list[int] = []
    s_cnt = e_cnt = a_cnt = 0

    for i, op in enumerate(norm_ops):
        if op == "<=":
            s_cnt += 1
            col = [Fraction(1 if r == i else 0) for r in range(m)]
            extra_cols.append(col)
            basis.append(len(var_names))
            var_names.append(f"s_{s_cnt}")
        elif op == ">=":
            e_cnt += 1
            a_cnt += 1
            e_col = [Fraction(-1 if r == i else 0) for r in range(m)]
            a_col = [Fraction(1 if r == i else 0) for r in range(m)]
            extra_cols.extend([e_col, a_col])
            var_names.append(f"e_{e_cnt}")
            artificial_indices.append(len(var_names))
            basis.append(len(var_names))
            var_names.append(f"a_{a_cnt}")
        else:
            a_cnt += 1
            a_col = [Fraction(1 if r == i else 0) for r in range(m)]
            extra_cols.append(a_col)
            artificial_indices.append(len(var_names))
            basis.append(len(var_names))
            var_names.append(f"a_{a_cnt}")

    tableau: list[list[Fraction]] = []
    for i in range(m):
        row = list(norm_a[i]) + [col[i] for col in extra_cols] + [norm_b[i]]
        tableau.append(row)

    steps: list[SimplexStep] = []
    is_degenerate = False

    # Phase 1 if artificial variables exist
    if artificial_indices:
        p1_obj = [Fraction(1 if j in artificial_indices else 0) for j in range(len(var_names))] + [
            Fraction(0)
        ]
        for i, b_idx in enumerate(basis):
            if b_idx in artificial_indices:
                p1_obj = [p1_obj[c] - tableau[i][c] for c in range(len(p1_obj))]
        tableau.append(p1_obj)

        p1_status, deg1 = _run_phase(tableau, basis, var_names, 1, steps, problem.max_iterations)
        is_degenerate = is_degenerate or deg1
        if p1_status == "max_iterations":
            return SimplexResult("max_iterations", None, {}, False, is_degenerate, steps)
        if tableau[-1][-1] < 0:
            return SimplexResult("infeasible", None, {}, False, is_degenerate, steps)

        # Remove Phase 1 objective row and drive out any zero-valued artificials from basis
        tableau.pop()
        non_art_cols = [j for j in range(len(var_names)) if j not in artificial_indices]
        redundant_rows: list[int] = []
        for i, b_idx in enumerate(basis):
            if b_idx in artificial_indices:
                pivot_c = next((j for j in non_art_cols if tableau[i][j] != 0), None)
                if pivot_c is not None:
                    _pivot(tableau, i, pivot_c)
                    basis[i] = pivot_c
                else:
                    redundant_rows.append(i)

        for r in reversed(redundant_rows):
            tableau.pop(r)
            basis.pop(r)

        # Strip artificial columns and remap basis indices
        col_map = {old_j: new_j for new_j, old_j in enumerate(non_art_cols)}
        var_names = [var_names[j] for j in non_art_cols]
        tableau = [[row[j] for j in non_art_cols] + [row[-1]] for row in tableau]
        basis = [col_map[b_idx] for b_idx in basis]

    # Phase 2: original objective
    p2_obj = [-internal_c[j] if j < n_dec else Fraction(0) for j in range(len(var_names))] + [
        Fraction(0)
    ]
    for i, b_idx in enumerate(basis):
        coeff = p2_obj[b_idx]
        if coeff != 0:
            p2_obj = [p2_obj[c] - coeff * tableau[i][c] for c in range(len(p2_obj))]
    tableau.append(p2_obj)

    p2_status, deg2 = _run_phase(tableau, basis, var_names, 2, steps, problem.max_iterations)
    is_degenerate = is_degenerate or deg2
    if p2_status != "optimal":
        return SimplexResult(p2_status, None, {}, False, is_degenerate, steps)

    # Extract solution
    sol = {name: Fraction(0) for name in dec_names}
    for i, b_idx in enumerate(basis):
        if b_idx < n_dec:
            sol[var_names[b_idx]] = tableau[i][-1]

    raw_opt = tableau[-1][-1]
    opt_val = raw_opt if problem.sense == "max" else -raw_opt
    basis_set = set(basis)
    has_alt = any(tableau[-1][j] == 0 for j in range(len(var_names)) if j not in basis_set)

    return SimplexResult("optimal", opt_val, sol, has_alt, is_degenerate, steps)
