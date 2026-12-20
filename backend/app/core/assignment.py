from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

AssignmentSense = Literal["min", "max"]
DummyKind = Literal["none", "dummy_row", "dummy_col"]


@dataclass(frozen=True)
class AssignmentStep:
    step_index: int
    note_key: str
    matrix: list[list[Fraction]]
    covered_rows: list[int]
    covered_cols: list[int]
    min_uncovered: Fraction | None
    assigned_cells: list[tuple[int, int]]


@dataclass(frozen=True)
class AssignmentResult:
    sense: AssignmentSense
    dummy_added: DummyKind
    original_rows: int
    original_cols: int
    padded_size: int
    original_matrix: list[list[Fraction]]
    assignments: list[tuple[int, int]]
    optimal_value: Fraction
    steps: list[AssignmentStep]


def _max_zero_matching(matrix: list[list[Fraction]]) -> dict[int, int]:
    """Nalazi maksimalno sparivanje nula (row -> col) pomoću povećavajućih puteva."""
    n = len(matrix)
    match_col: dict[int, int] = {}

    def dfs(r: int, visited_cols: set[int]) -> bool:
        for c in range(n):
            if matrix[r][c] == 0 and c not in visited_cols:
                visited_cols.add(c)
                if c not in match_col or dfs(match_col[c], visited_cols):
                    match_col[c] = r
                    return True
        return False

    for r in range(n):
        dfs(r, set())

    return {r: c for c, r in match_col.items()}


def _min_line_cover(
    matrix: list[list[Fraction]], row_to_col: dict[int, int]
) -> tuple[list[int], list[int]]:
    """Königov teorem: iz maksimalnog sparivanja nalazi minimalni skup linija (redaka/stupaca)."""
    n = len(matrix)
    col_to_row = {c: r for r, c in row_to_col.items()}
    marked_rows: set[int] = {r for r in range(n) if r not in row_to_col}
    marked_cols: set[int] = set()

    changed = True
    while changed:
        changed = False
        for r in list(marked_rows):
            for c in range(n):
                if matrix[r][c] == 0 and c not in marked_cols:
                    marked_cols.add(c)
                    changed = True
                    if c in col_to_row and col_to_row[c] not in marked_rows:
                        marked_rows.add(col_to_row[c])

    covered_rows = sorted(r for r in range(n) if r not in marked_rows)
    covered_cols = sorted(marked_cols)
    return covered_rows, covered_cols


def solve_assignment(
    matrix: list[list[Fraction]],
    sense: AssignmentSense = "min",
    max_iterations: int = 50,
) -> AssignmentResult:
    orig_m = len(matrix)
    orig_n = len(matrix[0]) if orig_m > 0 else 0
    if orig_m == 0 or orig_n == 0:
        raise ValueError("Matrica ne smije biti prazna.")

    size = max(orig_m, orig_n)
    dummy_added: DummyKind = "none"
    if orig_m < orig_n:
        dummy_added = "dummy_row"
    elif orig_n < orig_m:
        dummy_added = "dummy_col"

    # Pad na kvadratnu matricu s nulama
    padded: list[list[Fraction]] = [
        [matrix[r][c] if r < orig_m and c < orig_n else Fraction(0) for c in range(size)]
        for r in range(size)
    ]

    steps: list[AssignmentStep] = []
    work = [row[:] for row in padded]

    # Ako je MAX, pretvori u MIN: M - a_ij
    if sense == "max":
        max_val = max(val for row in work for val in row)
        work = [[max_val - val for val in row] for row in work]
        steps.append(
            AssignmentStep(
                step_index=len(steps),
                note_key="convert_max_to_min",
                matrix=[row[:] for row in work],
                covered_rows=[],
                covered_cols=[],
                min_uncovered=None,
                assigned_cells=[],
            )
        )

    # 1. Redukcija redaka
    for r in range(size):
        row_min = min(work[r])
        work[r] = [val - row_min for val in work[r]]
    steps.append(
        AssignmentStep(
            step_index=len(steps),
            note_key="row_reduction",
            matrix=[row[:] for row in work],
            covered_rows=[],
            covered_cols=[],
            min_uncovered=None,
            assigned_cells=[],
        )
    )

    # 2. Redukcija stupaca
    for c in range(size):
        col_min = min(work[r][c] for r in range(size))
        for r in range(size):
            work[r][c] -= col_min
    steps.append(
        AssignmentStep(
            step_index=len(steps),
            note_key="col_reduction",
            matrix=[row[:] for row in work],
            covered_rows=[],
            covered_cols=[],
            min_uncovered=None,
            assigned_cells=[],
        )
    )

    # 3. Iterativno pokrivanje nula i prilagodba matrice
    final_matching: dict[int, int] = {}
    for _ in range(max_iterations):
        matching = _max_zero_matching(work)
        if len(matching) == size:
            final_matching = matching
            assigned = sorted(matching.items())
            steps.append(
                AssignmentStep(
                    step_index=len(steps),
                    note_key="optimal_assignment",
                    matrix=[row[:] for row in work],
                    covered_rows=[],
                    covered_cols=[],
                    min_uncovered=None,
                    assigned_cells=assigned,
                )
            )
            break

        cov_r, cov_c = _min_line_cover(work, matching)
        cov_r_set, cov_c_set = set(cov_r), set(cov_c)
        min_unc = min(
            work[r][c]
            for r in range(size)
            for c in range(size)
            if r not in cov_r_set and c not in cov_c_set
        )

        steps.append(
            AssignmentStep(
                step_index=len(steps),
                note_key="cover_and_adjust",
                matrix=[row[:] for row in work],
                covered_rows=cov_r,
                covered_cols=cov_c,
                min_uncovered=min_unc,
                assigned_cells=[],
            )
        )

        for r in range(size):
            for c in range(size):
                if r not in cov_r_set and c not in cov_c_set:
                    work[r][c] -= min_unc
                elif r in cov_r_set and c in cov_c_set:
                    work[r][c] += min_unc

    assignments = sorted(final_matching.items())
    optimal_value = sum((padded[r][c] for r, c in assignments), Fraction(0))

    return AssignmentResult(
        sense=sense,
        dummy_added=dummy_added,
        original_rows=orig_m,
        original_cols=orig_n,
        padded_size=size,
        original_matrix=padded,
        assignments=assignments,
        optimal_value=optimal_value,
        steps=steps,
    )
