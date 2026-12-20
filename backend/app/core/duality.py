from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

from app.core.simplex import solve_simplex
from app.core.simplex_types import ConstraintOp, ObjectiveSense, SimplexProblem

DualVarSign = Literal[">= 0", "<= 0", "free"]


@dataclass(frozen=True)
class DualConstraint:
    coeffs: list[Fraction]
    op: ConstraintOp
    rhs: Fraction


@dataclass(frozen=True)
class DualAnalysis:
    dual_sense: ObjectiveSense
    dual_objective: list[Fraction]
    dual_constraints: list[DualConstraint]
    dual_var_signs: list[DualVarSign]
    shadow_prices: dict[str, Fraction] | None
    dual_optimal_value: Fraction | None


def _dual_var_sign(primal_sense: ObjectiveSense, op: ConstraintOp) -> DualVarSign:
    if op == "=":
        return "free"
    if primal_sense == "max":
        return ">= 0" if op == "<=" else "<= 0"
    return ">= 0" if op == ">=" else "<= 0"


def build_and_solve_dual(problem: SimplexProblem, solve_values: bool) -> DualAnalysis:
    m = len(problem.b)
    n = len(problem.c)

    dual_sense: ObjectiveSense = "min" if problem.sense == "max" else "max"
    dual_op: ConstraintOp = ">=" if problem.sense == "max" else "<="
    dual_var_signs = [_dual_var_sign(problem.sense, op) for op in problem.ops]

    dual_constraints = [
        DualConstraint(
            coeffs=[problem.a_matrix[i][j] for i in range(m)],
            op=dual_op,
            rhs=problem.c[j],
        )
        for j in range(n)
    ]

    if not solve_values:
        return DualAnalysis(
            dual_sense=dual_sense,
            dual_objective=list(problem.b),
            dual_constraints=dual_constraints,
            dual_var_signs=dual_var_signs,
            shadow_prices=None,
            dual_optimal_value=None,
        )

    # Pretvorba dualnih varijabli (<= 0 i free) u nenegativne za solve_simplex
    expanded_c: list[Fraction] = []
    expanded_a: list[list[Fraction]] = [[] for _ in range(n)]
    var_map: list[tuple[int, int | None, DualVarSign]] = []

    for i, sign in enumerate(dual_var_signs):
        if sign == ">= 0":
            idx = len(expanded_c)
            expanded_c.append(problem.b[i])
            for j in range(n):
                expanded_a[j].append(problem.a_matrix[i][j])
            var_map.append((idx, None, sign))
        elif sign == "<= 0":
            idx = len(expanded_c)
            expanded_c.append(-problem.b[i])
            for j in range(n):
                expanded_a[j].append(-problem.a_matrix[i][j])
            var_map.append((idx, None, sign))
        else:
            idx_pos = len(expanded_c)
            idx_neg = idx_pos + 1
            expanded_c.extend([problem.b[i], -problem.b[i]])
            for j in range(n):
                expanded_a[j].extend([problem.a_matrix[i][j], -problem.a_matrix[i][j]])
            var_map.append((idx_pos, idx_neg, sign))

    dual_res = solve_simplex(
        SimplexProblem(
            sense=dual_sense,
            c=expanded_c,
            a_matrix=expanded_a,
            ops=[dual_op] * n,
            b=list(problem.c),
        )
    )

    if dual_res.status != "optimal" or dual_res.optimal_value is None:
        return DualAnalysis(
            dual_sense=dual_sense,
            dual_objective=list(problem.b),
            dual_constraints=dual_constraints,
            dual_var_signs=dual_var_signs,
            shadow_prices=None,
            dual_optimal_value=None,
        )

    shadow_prices: dict[str, Fraction] = {}
    for i, (idx1, idx2, sign) in enumerate(var_map):
        if sign == ">= 0":
            val = dual_res.solution[f"x_{idx1 + 1}"]
        elif sign == "<= 0":
            val = -dual_res.solution[f"x_{idx1 + 1}"]
        else:
            assert idx2 is not None
            val = dual_res.solution[f"x_{idx1 + 1}"] - dual_res.solution[f"x_{idx2 + 1}"]
        shadow_prices[f"y_{i + 1}"] = val

    return DualAnalysis(
        dual_sense=dual_sense,
        dual_objective=list(problem.b),
        dual_constraints=dual_constraints,
        dual_var_signs=dual_var_signs,
        shadow_prices=shadow_prices,
        dual_optimal_value=dual_res.optimal_value,
    )
