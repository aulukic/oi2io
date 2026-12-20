from fractions import Fraction

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.fraction_utils import parse_fraction, to_decimal, to_latex
from app.core.transport import DummyKind, InitialMethod, solve_transport

router = APIRouter(prefix="/api/transport", tags=["transport"])


class FormattedNumber(BaseModel):
    fraction: str
    latex: str
    decimal: str


class TransportSolveRequest(BaseModel):
    costs: list[list[str]] = Field(min_length=2, max_length=10)
    supply: list[str] = Field(min_length=2, max_length=10)
    demand: list[str] = Field(min_length=2, max_length=10)
    method: InitialMethod = "vam"


class TransportStepResponse(BaseModel):
    iteration: int
    note_key: str
    allocations: list[list[FormattedNumber | None]]
    u: list[FormattedNumber | None]
    v: list[FormattedNumber | None]
    deltas: list[list[FormattedNumber | None]]
    entering_cell: tuple[int, int] | None
    loop: list[tuple[int, int]]
    theta: FormattedNumber | None
    total_cost: FormattedNumber


class TransportSolveResponse(BaseModel):
    initial_method: InitialMethod
    dummy_added: DummyKind
    costs: list[list[FormattedNumber]]
    supply: list[FormattedNumber]
    demand: list[FormattedNumber]
    initial_cost: FormattedNumber
    optimal_cost: FormattedNumber
    has_alternative_optima: bool
    is_degenerate: bool
    steps: list[TransportStepResponse]


def _fmt(val: Fraction) -> FormattedNumber:
    return FormattedNumber(
        fraction=str(val),
        latex=to_latex(val),
        decimal=to_decimal(val),
    )


def _fmt_opt(val: Fraction | None) -> FormattedNumber | None:
    return _fmt(val) if val is not None else None


@router.post("/solve", response_model=TransportSolveResponse)
def solve_transport_endpoint(req: TransportSolveRequest) -> TransportSolveResponse:
    m = len(req.supply)
    n = len(req.demand)
    if len(req.costs) != m or any(len(row) != n for row in req.costs):
        raise HTTPException(
            status_code=422,
            detail="Dimenzije matrice troškova moraju odgovarati broju ishodišta i odredišta.",
        )

    try:
        costs = [[parse_fraction(cell) for cell in row] for row in req.costs]
        supply = [parse_fraction(s) for s in req.supply]
        demand = [parse_fraction(d) for d in req.demand]
    except (ValueError, ZeroDivisionError) as exc:
        raise HTTPException(status_code=422, detail=f"Neispravan brojčani unos: {exc}") from exc

    if any(s <= 0 for s in supply) or any(d <= 0 for d in demand):
        raise HTTPException(
            status_code=422, detail="Ponuda i potražnja moraju biti strogo pozitivni brojevi."
        )

    res = solve_transport(costs=costs, supply=supply, demand=demand, method=req.method)

    return TransportSolveResponse(
        initial_method=res.initial_method,
        dummy_added=res.dummy_added,
        costs=[[_fmt(c) for c in row] for row in res.costs],
        supply=[_fmt(s) for s in res.supply],
        demand=[_fmt(d) for d in res.demand],
        initial_cost=_fmt(res.initial_cost),
        optimal_cost=_fmt(res.optimal_cost),
        has_alternative_optima=res.has_alternative_optima,
        is_degenerate=res.is_degenerate,
        steps=[
            TransportStepResponse(
                iteration=step.iteration,
                note_key=step.note_key,
                allocations=[[_fmt_opt(cell) for cell in row] for row in step.allocations],
                u=[_fmt_opt(x) for x in step.u],
                v=[_fmt_opt(x) for x in step.v],
                deltas=[[_fmt_opt(cell) for cell in row] for row in step.deltas],
                entering_cell=step.entering_cell,
                loop=step.loop,
                theta=_fmt_opt(step.theta),
                total_cost=_fmt(step.total_cost),
            )
            for step in res.steps
        ],
    )
