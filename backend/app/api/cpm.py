from fractions import Fraction

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.cpm import ActivityInput, CpmMode, solve_cpm
from app.core.fraction_utils import parse_fraction, to_decimal, to_latex

router = APIRouter(prefix="/api/cpm", tags=["cpm"])


class FormattedNumber(BaseModel):
    fraction: str
    latex: str
    decimal: str


class ActivityRequest(BaseModel):
    id: str = Field(min_length=1, max_length=16)
    predecessors: list[str] = Field(default_factory=list)
    duration: str | None = None
    optimistic: str | None = None
    most_likely: str | None = None
    pessimistic: str | None = None


class CpmSolveRequest(BaseModel):
    mode: CpmMode = "cpm"
    activities: list[ActivityRequest] = Field(min_length=1, max_length=30)
    target_time: str | None = None


class ActivityResponse(BaseModel):
    id: str
    predecessors: list[str]
    successors: list[str]
    duration: FormattedNumber
    variance: FormattedNumber | None
    es: FormattedNumber
    ef: FormattedNumber
    ls: FormattedNumber
    lf: FormattedNumber
    total_float: FormattedNumber
    free_float: FormattedNumber
    is_critical: bool


class CpmSolveResponse(BaseModel):
    mode: CpmMode
    project_duration: FormattedNumber
    activities: list[ActivityResponse]
    critical_paths: list[list[str]]
    critical_path_variance: FormattedNumber | None
    critical_path_std: float | None
    target_time: FormattedNumber | None
    target_probability: float | None


def _fmt(val: Fraction) -> FormattedNumber:
    return FormattedNumber(
        fraction=str(val),
        latex=to_latex(val),
        decimal=to_decimal(val),
    )


def _fmt_opt(val: Fraction | None) -> FormattedNumber | None:
    return _fmt(val) if val is not None else None


@router.post("/solve", response_model=CpmSolveResponse)
def solve_cpm_endpoint(req: CpmSolveRequest) -> CpmSolveResponse:
    try:
        parsed: list[ActivityInput] = []
        for a in req.activities:
            parsed.append(
                ActivityInput(
                    id=a.id.strip(),
                    predecessors=[p.strip() for p in a.predecessors if p.strip()],
                    duration=parse_fraction(a.duration) if a.duration not in (None, "") else None,
                    optimistic=(
                        parse_fraction(a.optimistic) if a.optimistic not in (None, "") else None
                    ),
                    most_likely=(
                        parse_fraction(a.most_likely) if a.most_likely not in (None, "") else None
                    ),
                    pessimistic=(
                        parse_fraction(a.pessimistic) if a.pessimistic not in (None, "") else None
                    ),
                )
            )
        target = parse_fraction(req.target_time) if req.target_time not in (None, "") else None
        res = solve_cpm(activities=parsed, mode=req.mode, target_time=target)
    except (ValueError, ZeroDivisionError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return CpmSolveResponse(
        mode=res.mode,
        project_duration=_fmt(res.project_duration),
        activities=[
            ActivityResponse(
                id=a.id,
                predecessors=a.predecessors,
                successors=a.successors,
                duration=_fmt(a.duration),
                variance=_fmt_opt(a.variance),
                es=_fmt(a.es),
                ef=_fmt(a.ef),
                ls=_fmt(a.ls),
                lf=_fmt(a.lf),
                total_float=_fmt(a.total_float),
                free_float=_fmt(a.free_float),
                is_critical=a.is_critical,
            )
            for a in res.activities
        ],
        critical_paths=res.critical_paths,
        critical_path_variance=_fmt_opt(res.critical_path_variance),
        critical_path_std=res.critical_path_std,
        target_time=_fmt_opt(res.target_time),
        target_probability=res.target_probability,
    )
