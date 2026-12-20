import random
from fractions import Fraction

from fastapi.testclient import TestClient

from app.core.game_theory import solve_game_theory
from app.main import app

client = TestClient(app)


def test_game_theory_saddle_point() -> None:
    mat = [
        [Fraction(3), Fraction(5), Fraction(2)],
        [Fraction(4), Fraction(6), Fraction(4)],
        [Fraction(1), Fraction(2), Fraction(7)],
    ]
    res = solve_game_theory(mat)
    assert res.game_type == "pure_saddle"
    assert res.game_value == Fraction(4)
    assert (1, 0) in res.saddle_points
    assert res.row_strategy == [Fraction(0), Fraction(1), Fraction(0)]


def test_game_theory_mixed_and_dominance() -> None:
    # Redak 2 (0, 1) dominiran retkom 0 (3, 1); ostaje 2x2: [[3,1],[0,4]] -> v = 2, p=(2/3, 1/3)
    mat = [
        [Fraction(3), Fraction(1)],
        [Fraction(0), Fraction(4)],
        [Fraction(0), Fraction(1)],
    ]
    res = solve_game_theory(mat)
    assert res.game_type == "mixed"
    assert len(res.dominance_steps) >= 1
    assert res.game_value == Fraction(2)
    assert res.row_strategy == [Fraction(2, 3), Fraction(1, 3), Fraction(0)]
    assert res.col_strategy == [Fraction(1, 2), Fraction(1, 2)]


def test_game_theory_exact_minimax_theorem_oracle() -> None:
    """Provjerava von Neumannov Minimax teorem u egzaktnim razlomcima na 25 nasumičnih igara."""
    rng = random.Random(99)
    for _ in range(25):
        m = rng.randint(2, 5)
        n = rng.randint(2, 5)
        mat = [[Fraction(rng.randint(-10, 10)) for _ in range(n)] for _ in range(m)]
        res = solve_game_theory(mat)

        assert sum(res.row_strategy, Fraction(0)) == Fraction(1)
        assert sum(res.col_strategy, Fraction(0)) == Fraction(1)
        assert all(p >= 0 for p in res.row_strategy)
        assert all(q >= 0 for q in res.col_strategy)

        # Za svaki stupac j: p^T A_j >= v
        min_expected_p = min(
            sum((res.row_strategy[i] * mat[i][j] for i in range(m)), Fraction(0)) for j in range(n)
        )
        # Za svaki redak i: A_i q <= v
        max_expected_q = max(
            sum((mat[i][j] * res.col_strategy[j] for j in range(n)), Fraction(0)) for i in range(m)
        )
        assert min_expected_p == res.game_value == max_expected_q


def test_game_theory_api_endpoint() -> None:
    payload = {"matrix": [["1", "-1"], ["-1", "1"]]}
    resp = client.post("/api/game-theory/solve", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["game_type"] == "mixed"
    assert data["game_value"]["fraction"] == "0"
