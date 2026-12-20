from fractions import Fraction

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.assignment import AssignmentSense, DummyKind, solve_assignment
from app.core.fraction_utils import parse_fraction, to_decimal, to_latex

router = APIRouter(prefix="/api/assignment", tags=["assignment"])


class FormattedNumber(BaseModel):
    fraction: str
    latex: str
    decimal: str


class AssignmentSolveRequest(BaseModel):
    sense: AssignmentSense = "min"
    matrix: list[list[str]] = Field(min_length=2, max_length=10)


class AssignmentStepResponse(BaseModel):
    step_index: int
    note_key: str
    matrix: list[list[FormattedNumber]]
    covered_rows: list[int]
    covered_cols: list[int]
    min_uncovered: FormattedNumber | None
    assigned_cells: list[tuple[int, int]]


class AssignmentSolveResponse(BaseModel):
    sense: AssignmentSense
    dummy_added: DummyKind
    original_rows: int
    original_cols: int
    padded_size: int
    original_matrix: list[list[FormattedNumber]]
    assignments: list[tuple[int, int]]
    optimal_value: FormattedNumber
    steps: list[AssignmentStepResponse]


def _fmt(val: Fraction) -> FormattedNumber:
    return FormattedNumber(
        fraction=str(val),
        latex=to_latex(val),
        decimal=to_decimal(val),
    )


@router.post("/solve", response_model=AssignmentSolveResponse)
def solve_assignment_endpoint(req: AssignmentSolveRequest) -> AssignmentSolveResponse:
    cols = len(req.matrix[0])
    if cols < 2 or cols > 10 or any(len(row) != cols for row in req.matrix):
        raise HTTPException(
            status_code=422,
            detail="Svi retci matrice moraju imati jednak broj stupaca (2 do 10).",
        )

    try:
        parsed = [[parse_fraction(cell) for cell in row] for row in req.matrix]
    except (ValueError, ZeroDivisionError) as exc:
        raise HTTPException(status_code=422, detail=f"Neispravan brojčani unos: {exc}") from exc

    res = solve_assignment(matrix=parsed, sense=req.sense)

    return AssignmentSolveResponse(
        sense=res.sense,
        dummy_added=res.dummy_added,
        original_rows=res.original_rows,
        original_cols=res.original_cols,
        padded_size=res.padded_size,
        original_matrix=[[_fmt(v) for v in row] for row in res.original_matrix],
        assignments=res.assignments,
        optimal_value=_fmt(res.optimal_value),
        steps=[
            AssignmentStepResponse(
                step_index=s.step_index,
                note_key=s.note_key,
                matrix=[[_fmt(v) for v in row] for row in s.matrix],
                covered_rows=s.covered_rows,
                covered_cols=s.covered_cols,
                min_uncovered=_fmt(s.min_uncovered) if s.min_uncovered is not None else None,
                assigned_cells=s.assigned_cells,
            )
            for s in res.steps
        ],
    )
