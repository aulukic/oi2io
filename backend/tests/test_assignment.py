import random
from fractions import Fraction

from fastapi.testclient import TestClient
from scipy.optimize import linear_sum_assignment  # type: ignore[import-untyped]

from app.core.assignment import AssignmentSense, solve_assignment
from app.main import app

client = TestClient(app)


def test_assignment_min_and_max() -> None:
    mat = [
        [Fraction(9), Fraction(2), Fraction(7), Fraction(8)],
        [Fraction(6), Fraction(4), Fraction(3), Fraction(7)],
        [Fraction(5), Fraction(8), Fraction(1), Fraction(8)],
        [Fraction(7), Fraction(6), Fraction(9), Fraction(4)],
    ]
    res_min = solve_assignment(mat, sense="min")
    assert res_min.optimal_value == Fraction(13)

    res_max = solve_assignment(mat, sense="max")
    assert res_max.optimal_value == Fraction(33)


def test_assignment_rectangular_dummy_padding() -> None:
    mat = [
        [Fraction(4), Fraction(2), Fraction(8)],
        [Fraction(2), Fraction(3), Fraction(7)],
    ]
    res = solve_assignment(mat, sense="min")
    assert res.dummy_added == "dummy_row"
    assert res.padded_size == 3
    assert res.optimal_value == Fraction(4)


def test_assignment_oracle_against_scipy() -> None:
    rng = random.Random(77)
    senses: tuple[AssignmentSense, ...] = ("min", "max")

    for _ in range(30):
        m = rng.randint(2, 6)
        n = rng.randint(2, 6)
        sense = rng.choice(senses)
        mat = [[Fraction(rng.randint(1, 25)) for _ in range(n)] for _ in range(m)]

        ours = solve_assignment(mat, sense=sense)
        padded_float = [[float(v) for v in row] for row in ours.original_matrix]
        r_ind, c_ind = linear_sum_assignment(padded_float, maximize=(sense == "max"))
        expected = sum(padded_float[r][c] for r, c in zip(r_ind, c_ind, strict=True))
        assert abs(float(ours.optimal_value) - expected) < 1e-6


def test_assignment_api_endpoint() -> None:
    payload = {
        "sense": "min",
        "matrix": [
            ["9", "2", "7", "8"],
            ["6", "4", "3", "7"],
            ["5", "8", "1", "8"],
            ["7", "6", "9", "4"],
        ],
    }
    resp = client.post("/api/assignment/solve", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["optimal_value"]["fraction"] == "13"
    assert len(data["assignments"]) == 4
