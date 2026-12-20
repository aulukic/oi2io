from fractions import Fraction

from fastapi.testclient import TestClient

from app.core.duality import build_and_solve_dual
from app.core.simplex import solve_simplex
from app.core.simplex_types import SimplexProblem
from app.main import app

client = TestClient(app)


def test_strong_duality_standard_max() -> None:
    # max 3x1 + 5x2 s.t. x1 <= 4, 2x2 <= 12, 3x1 + 2x2 <= 18 -> Z* = 36, y* = (0, 3/2, 1)
    prob = SimplexProblem(
        sense="max",
        c=[Fraction(3), Fraction(5)],
        a_matrix=[
            [Fraction(1), Fraction(0)],
            [Fraction(0), Fraction(2)],
            [Fraction(3), Fraction(2)],
        ],
        ops=["<=", "<=", "<="],
        b=[Fraction(4), Fraction(12), Fraction(18)],
    )
    primal = solve_simplex(prob)
    dual = build_and_solve_dual(prob, solve_values=True)

    assert primal.optimal_value == Fraction(36)
    assert dual.dual_sense == "min"
    assert dual.dual_optimal_value == primal.optimal_value
    assert dual.shadow_prices == {"y_1": Fraction(0), "y_2": Fraction(3, 2), "y_3": Fraction(1)}


def test_strong_duality_mixed_constraints_min() -> None:
    # min 2x1 + 3x2 s.t. x1 + x2 >= 4, x1 + 2x2 = 6
    prob = SimplexProblem(
        sense="min",
        c=[Fraction(2), Fraction(3)],
        a_matrix=[[Fraction(1), Fraction(1)], [Fraction(1), Fraction(2)]],
        ops=[">=", "="],
        b=[Fraction(4), Fraction(6)],
    )
    primal = solve_simplex(prob)
    dual = build_and_solve_dual(prob, solve_values=True)

    assert primal.status == "optimal"
    assert dual.dual_sense == "max"
    assert dual.dual_var_signs == [">= 0", "free"]
    assert dual.dual_optimal_value == primal.optimal_value


def test_simplex_api_includes_dual() -> None:
    payload = {
        "sense": "max",
        "c": ["3", "5"],
        "a_matrix": [["1", "0"], ["0", "2"], ["3", "2"]],
        "ops": ["<=", "<=", "<="],
        "b": ["4", "12", "18"],
    }
    resp = client.post("/api/simplex/solve", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["dual"]["dual_sense"] == "min"
    assert data["dual"]["dual_optimal_value"]["raw"] == "36"
    assert data["dual"]["shadow_prices"]["y_2"]["raw"] == "3/2"
