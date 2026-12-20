from fractions import Fraction
from functools import lru_cache
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.duality import DualVarSign, build_and_solve_dual
from app.core.fraction_utils import parse_fraction, to_decimal, to_latex
from app.core.simplex import solve_simplex
from app.core.simplex_types import ConstraintOp, ObjectiveSense, SimplexProblem, SimplexStatus

router = APIRouter(prefix="/api/simplex", tags=["simplex"])

NumInput = str | int


class SimplexRequest(BaseModel):
    sense: ObjectiveSense
    c: list[NumInput] = Field(min_length=1, max_length=20)
    a_matrix: list[list[NumInput]] = Field(min_length=1, max_length=20)
    ops: list[ConstraintOp] = Field(min_length=1, max_length=20)
    b: list[NumInput] = Field(min_length=1, max_length=20)
    var_names: list[str] | None = None


class FormattedNumber(BaseModel):
    raw: str
    latex: str
    decimal: str


class SimplexStepResponse(BaseModel):
    phase: Literal[1, 2]
    iteration: int
    var_names: list[str]
    basis: list[str]
    tableau: list[list[FormattedNumber]]
    entering_col: int | None
    leaving_row: int | None
    pivot_value: FormattedNumber | None
    ratios: list[FormattedNumber | None]
    note_key: str


class DualConstraintResponse(BaseModel):
    coeffs: list[FormattedNumber]
    op: ConstraintOp
    rhs: FormattedNumber


class DualAnalysisResponse(BaseModel):
    dual_sense: ObjectiveSense
    dual_objective: list[FormattedNumber]
    dual_constraints: list[DualConstraintResponse]
    dual_var_signs: list[DualVarSign]
    shadow_prices: dict[str, FormattedNumber] | None
    dual_optimal_value: FormattedNumber | None


class SimplexResponse(BaseModel):
    status: SimplexStatus
    optimal_value: FormattedNumber | None
    solution: dict[str, FormattedNumber]
    has_alternative_optima: bool
    is_degenerate: bool
    steps: list[SimplexStepResponse]
    dual: DualAnalysisResponse | None = None


def _fmt(val: Fraction) -> FormattedNumber:
    return FormattedNumber(raw=str(val), latex=to_latex(val), decimal=to_decimal(val))


@lru_cache(maxsize=512)
def _solve_cached(payload_json: str) -> SimplexResponse:
    req = SimplexRequest.model_validate_json(payload_json)
    problem = SimplexProblem(
        sense=req.sense,
        c=[parse_fraction(x) for x in req.c],
        a_matrix=[[parse_fraction(v) for v in row] for row in req.a_matrix],
        ops=req.ops,
        b=[parse_fraction(x) for x in req.b],
        var_names=req.var_names,
    )
    res = solve_simplex(problem)
    dual = build_and_solve_dual(problem, solve_values=(res.status == "optimal"))

    dual_resp = DualAnalysisResponse(
        dual_sense=dual.dual_sense,
        dual_objective=[_fmt(v) for v in dual.dual_objective],
        dual_constraints=[
            DualConstraintResponse(
                coeffs=[_fmt(v) for v in dc.coeffs],
                op=dc.op,
                rhs=_fmt(dc.rhs),
            )
            for dc in dual.dual_constraints
        ],
        dual_var_signs=dual.dual_var_signs,
        shadow_prices=(
            {k: _fmt(v) for k, v in dual.shadow_prices.items()}
            if dual.shadow_prices is not None
            else None
        ),
        dual_optimal_value=(
            _fmt(dual.dual_optimal_value) if dual.dual_optimal_value is not None else None
        ),
    )

    return SimplexResponse(
        status=res.status,
        optimal_value=_fmt(res.optimal_value) if res.optimal_value is not None else None,
        solution={k: _fmt(v) for k, v in res.solution.items()},
        has_alternative_optima=res.has_alternative_optima,
        is_degenerate=res.is_degenerate,
        steps=[
            SimplexStepResponse(
                phase=s.phase,
                iteration=s.iteration,
                var_names=s.var_names,
                basis=s.basis,
                tableau=[[_fmt(cell) for cell in row] for row in s.tableau],
                entering_col=s.entering_col,
                leaving_row=s.leaving_row,
                pivot_value=_fmt(s.pivot_value) if s.pivot_value is not None else None,
                ratios=[_fmt(r) if r is not None else None for r in s.ratios],
                note_key=s.note_key,
            )
            for s in res.steps
        ],
        dual=dual_resp,
    )


@router.post("/solve", response_model=SimplexResponse)
def solve_simplex_endpoint(req: SimplexRequest) -> SimplexResponse:
    if len(req.a_matrix) != len(req.b) or len(req.ops) != len(req.b):
        raise HTTPException(status_code=422, detail="Row count mismatch in A, ops, and b.")
    if any(len(row) != len(req.c) for row in req.a_matrix):
        raise HTTPException(status_code=422, detail="Column count mismatch in A and c.")
    try:
        return _solve_cached(req.model_dump_json())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
