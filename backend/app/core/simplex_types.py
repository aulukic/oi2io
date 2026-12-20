from dataclasses import dataclass, field
from fractions import Fraction
from typing import Literal

ObjectiveSense = Literal["max", "min"]
ConstraintOp = Literal["<=", ">=", "="]
SimplexStatus = Literal["optimal", "unbounded", "infeasible", "max_iterations"]


@dataclass(frozen=True)
class SimplexProblem:
    sense: ObjectiveSense
    c: list[Fraction]
    a_matrix: list[list[Fraction]]
    ops: list[ConstraintOp]
    b: list[Fraction]
    var_names: list[str] | None = None
    max_iterations: int = 100


@dataclass(frozen=True)
class SimplexStep:
    phase: Literal[1, 2]
    iteration: int
    var_names: list[str]
    basis: list[str]
    tableau: list[list[Fraction]]
    entering_col: int | None
    leaving_row: int | None
    pivot_value: Fraction | None
    ratios: list[Fraction | None]
    note_key: str


@dataclass(frozen=True)
class SimplexResult:
    status: SimplexStatus
    optimal_value: Fraction | None
    solution: dict[str, Fraction]
    has_alternative_optima: bool
    is_degenerate: bool
    steps: list[SimplexStep] = field(default_factory=list)
