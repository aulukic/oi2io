from fractions import Fraction

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.branch_and_bound import BBStatus, NodeStatus, Sense, solve_branch_and_bound
from app.core.fraction_utils import parse_fraction, to_decimal, to_latex
from app.core.simplex_types import ConstraintOp

router = APIRouter(prefix="/api/bb", tags=["branch_and_bound"])


class FormattedNumber(BaseModel):
    fraction: str
    latex: str
    decimal: str


class BBConstraintRequest(BaseModel):
    coeffs: list[str] = Field(min_length=1, max_length=8)
    op: ConstraintOp
    rhs: str


class BBSolveRequest(BaseModel):
    sense: Sense = "max"
    objective: list[str] = Field(min_length=1, max_length=8)
    constraints: list[BBConstraintRequest] = Field(min_length=1, max_length=12)
    integer_vars: list[int] | None = None


class BBNodeResponse(BaseModel):
    node_id: int
    parent_id: int | None
    depth: int
    added_constraint: str | None
    status: NodeStatus
    lp_value: FormattedNumber | None
    solution: dict[str, FormattedNumber]
    branch_var: str | None


class BBSolveResponse(BaseModel):
    status: BBStatus
    sense: Sense
    optimal_value: FormattedNumber | None
    solution: dict[str, FormattedNumber]
    best_node_id: int | None
    nodes: list[BBNodeResponse]


def _fmt(val: Fraction) -> FormattedNumber:
    return FormattedNumber(
        fraction=str(val),
        latex=to_latex(val),
        decimal=to_decimal(val),
    )


@router.post("/solve", response_model=BBSolveResponse)
def solve_bb_endpoint(req: BBSolveRequest) -> BBSolveResponse:
    n = len(req.objective)
    if any(len(con.coeffs) != n for con in req.constraints):
        raise HTTPException(
            status_code=422,
            detail="Svako ograničenje mora imati jednak broj koeficijenata kao funkcija cilja.",
        )

    try:
        c = [parse_fraction(v) for v in req.objective]
        a_matrix = [[parse_fraction(v) for v in con.coeffs] for con in req.constraints]
        ops = [con.op for con in req.constraints]
        b = [parse_fraction(con.rhs) for con in req.constraints]
    except (ValueError, ZeroDivisionError) as exc:
        raise HTTPException(status_code=422, detail=f"Neispravan brojčani unos: {exc}") from exc

    res = solve_branch_and_bound(
        sense=req.sense,
        c=c,
        a_matrix=a_matrix,
        ops=ops,
        b=b,
        integer_vars=req.integer_vars,
    )

    return BBSolveResponse(
        status=res.status,
        sense=res.sense,
        optimal_value=_fmt(res.optimal_value) if res.optimal_value is not None else None,
        solution={k: _fmt(v) for k, v in res.solution.items()},
        best_node_id=res.best_node_id,
        nodes=[
            BBNodeResponse(
                node_id=nd.node_id,
                parent_id=nd.parent_id,
                depth=nd.depth,
                added_constraint=nd.added_constraint,
                status=nd.status,
                lp_value=_fmt(nd.lp_value) if nd.lp_value is not None else None,
                solution={k: _fmt(v) for k, v in nd.solution.items()},
                branch_var=nd.branch_var,
            )
            for nd in res.nodes
        ],
    )
