from fractions import Fraction
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.fraction_utils import parse_fraction, to_decimal, to_latex
from app.core.graphical import (
    ConstraintOp,
    GraphicalConstraint,
    ObjectiveSense,
    Point2D,
    solve_graphical,
)

router = APIRouter(prefix="/api/graphical", tags=["graphical"])


class FormattedNumber(BaseModel):
    fraction: str
    latex: str
    decimal: str
    value: float


class FormattedPoint(BaseModel):
    x1: FormattedNumber
    x2: FormattedNumber


class FormattedVertex(BaseModel):
    point: FormattedPoint
    z_value: FormattedNumber
    is_optimal: bool


class GraphicalSolveRequest(BaseModel):
    sense: ObjectiveSense
    c: list[str] = Field(min_length=2, max_length=2)
    a_matrix: list[list[str]] = Field(min_length=1, max_length=12)
    ops: list[ConstraintOp] = Field(min_length=1, max_length=12)
    b: list[str] = Field(min_length=1, max_length=12)


class GraphicalSolveResponse(BaseModel):
    status: Literal["optimal", "unbounded", "infeasible"]
    optimal_value: FormattedNumber | None
    optimal_points: list[FormattedPoint]
    vertices: list[FormattedVertex]
    feasible_polygon: list[FormattedPoint]
    region_unbounded: bool
    has_alternative_optima: bool
    plot_bounds: tuple[float, float]


def _fmt_num(val: Fraction) -> FormattedNumber:
    return FormattedNumber(
        fraction=str(val),
        latex=to_latex(val),
        decimal=to_decimal(val),
        value=float(val),
    )


def _fmt_pt(pt: Point2D) -> FormattedPoint:
    return FormattedPoint(x1=_fmt_num(pt.x1), x2=_fmt_num(pt.x2))


@router.post("/solve", response_model=GraphicalSolveResponse)
def solve_graphical_endpoint(req: GraphicalSolveRequest) -> GraphicalSolveResponse:
    m = len(req.a_matrix)
    if len(req.ops) != m or len(req.b) != m:
        raise HTTPException(
            status_code=422, detail="Broj redaka, operatora i desnih strana mora biti jednak."
        )
    if any(len(row) != 2 for row in req.a_matrix):
        raise HTTPException(
            status_code=422, detail="Grafička metoda podržava točno 2 varijable (x1, x2)."
        )

    try:
        c1 = parse_fraction(req.c[0])
        c2 = parse_fraction(req.c[1])
        constraints = [
            GraphicalConstraint(
                a1=parse_fraction(row[0]),
                a2=parse_fraction(row[1]),
                op=op,
                b=parse_fraction(rhs),
            )
            for row, op, rhs in zip(req.a_matrix, req.ops, req.b, strict=True)
        ]
    except (ValueError, ZeroDivisionError) as exc:
        raise HTTPException(status_code=422, detail=f"Neispravan brojčani unos: {exc}") from exc

    res = solve_graphical(sense=req.sense, c1=c1, c2=c2, constraints=constraints)

    return GraphicalSolveResponse(
        status=res.status,
        optimal_value=_fmt_num(res.optimal_value) if res.optimal_value is not None else None,
        optimal_points=[_fmt_pt(p) for p in res.optimal_points],
        vertices=[
            FormattedVertex(
                point=_fmt_pt(v.point),
                z_value=_fmt_num(v.z_value),
                is_optimal=v.is_optimal,
            )
            for v in res.vertices
        ],
        feasible_polygon=[_fmt_pt(p) for p in res.feasible_polygon],
        region_unbounded=res.region_unbounded,
        has_alternative_optima=res.has_alternative_optima,
        plot_bounds=(float(res.plot_bounds[0]), float(res.plot_bounds[1])),
    )
