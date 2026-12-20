from fractions import Fraction
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.fraction_utils import parse_fraction, to_decimal, to_latex
from app.core.game_theory import GameType, solve_game_theory

router = APIRouter(prefix="/api/game-theory", tags=["game_theory"])


class FormattedNumber(BaseModel):
    fraction: str
    latex: str
    decimal: str


class GameTheorySolveRequest(BaseModel):
    matrix: list[list[str]] = Field(min_length=2, max_length=8)


class DominanceStepResponse(BaseModel):
    player: Literal["row", "col"]
    removed_index: int
    dominated_by: int


class GameTheorySolveResponse(BaseModel):
    game_type: GameType
    row_mins: list[FormattedNumber]
    col_maxs: list[FormattedNumber]
    lower_value: FormattedNumber
    upper_value: FormattedNumber
    saddle_points: list[tuple[int, int]]
    dominance_steps: list[DominanceStepResponse]
    game_value: FormattedNumber
    row_strategy: list[FormattedNumber]
    col_strategy: list[FormattedNumber]
    shift_applied: FormattedNumber


def _fmt(val: Fraction) -> FormattedNumber:
    return FormattedNumber(
        fraction=str(val),
        latex=to_latex(val),
        decimal=to_decimal(val),
    )


@router.post("/solve", response_model=GameTheorySolveResponse)
def solve_game_theory_endpoint(req: GameTheorySolveRequest) -> GameTheorySolveResponse:
    cols = len(req.matrix[0])
    if cols < 2 or cols > 8 or any(len(row) != cols for row in req.matrix):
        raise HTTPException(
            status_code=422,
            detail="Svi retci matrice isplata moraju imati jednak broj stupaca (2 do 8).",
        )

    try:
        parsed = [[parse_fraction(cell) for cell in row] for row in req.matrix]
    except (ValueError, ZeroDivisionError) as exc:
        raise HTTPException(status_code=422, detail=f"Neispravan brojčani unos: {exc}") from exc

    res = solve_game_theory(parsed)

    return GameTheorySolveResponse(
        game_type=res.game_type,
        row_mins=[_fmt(v) for v in res.row_mins],
        col_maxs=[_fmt(v) for v in res.col_maxs],
        lower_value=_fmt(res.lower_value),
        upper_value=_fmt(res.upper_value),
        saddle_points=res.saddle_points,
        dominance_steps=[
            DominanceStepResponse(
                player=s.player,
                removed_index=s.removed_index,
                dominated_by=s.dominated_by,
            )
            for s in res.dominance_steps
        ],
        game_value=_fmt(res.game_value),
        row_strategy=[_fmt(v) for v in res.row_strategy],
        col_strategy=[_fmt(v) for v in res.col_strategy],
        shift_applied=_fmt(res.shift_applied),
    )
