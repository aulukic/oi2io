import random
from fractions import Fraction

import numpy as np
from fastapi.testclient import TestClient
from scipy.optimize import Bounds, LinearConstraint, milp  # type: ignore[import-untyped]

from app.core.branch_and_bound import solve_branch_and_bound
from app.main import app

client = TestClient(app)


def test_bb_classic_max_ilp() -> None:
    # max 5x1 + 4x2 s.t. x1 + x2 <= 5, 10x1 + 6x2 <= 45 -> opt (3, 2) = 23
    res = solve_branch_and_bound(
        sense="max",
        c=[Fraction(5), Fraction(4)],
        a_matrix=[[Fraction(1), Fraction(1)], [Fraction(10), Fraction(6)]],
        ops=["<=", "<="],
        b=[Fraction(5), Fraction(45)],
    )
    assert res.status == "optimal"
    assert res.optimal_value == Fraction(23)
    assert res.solution == {"x_1": Fraction(3), "x_2": Fraction(2)}
    assert len(res.nodes) >= 3


def test_bb_oracle_against_scipy_milp() -> None:
    rng = random.Random(42)
    for _ in range(20):
        c_int = [rng.randint(1, 10), rng.randint(1, 10)]
        a_int = [[rng.randint(1, 8), rng.randint(1, 8)] for _ in range(3)]
        b_int = [rng.randint(10, 35) for _ in range(3)]

        ours = solve_branch_and_bound(
            sense="max",
            c=[Fraction(v) for v in c_int],
            a_matrix=[[Fraction(x) for x in row] for row in a_int],
            ops=["<=", "<=", "<="],
            b=[Fraction(v) for v in b_int],
        )

        sp = milp(
            c=np.array([-float(v) for v in c_int]),
            integrality=np.ones(2),
            bounds=Bounds(0, np.inf),
            constraints=LinearConstraint(np.array(a_int, dtype=float), -np.inf, np.array(b_int)),
        )
        assert sp.success
        assert ours.status == "optimal"
        assert ours.optimal_value is not None
        assert abs(float(ours.optimal_value) - (-sp.fun)) < 1e-6


def test_bb_api_endpoint() -> None:
    payload = {
        "sense": "max",
        "objective": ["5", "4"],
        "constraints": [
            {"coeffs": ["1", "1"], "op": "<=", "rhs": "5"},
            {"coeffs": ["10", "6"], "op": "<=", "rhs": "45"},
        ],
    }
    resp = client.post("/api/bb/solve", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "optimal"
    assert data["optimal_value"]["fraction"] == "23"
