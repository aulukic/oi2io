from fractions import Fraction

import pytest
from fastapi.testclient import TestClient

from app.core.cpm import ActivityInput, solve_cpm
from app.main import app

client = TestClient(app)


def test_cpm_standard_project() -> None:
    acts = [
        ActivityInput("A", [], duration=Fraction(3)),
        ActivityInput("B", ["A"], duration=Fraction(4)),
        ActivityInput("C", ["A"], duration=Fraction(2)),
        ActivityInput("D", ["B", "C"], duration=Fraction(5)),
    ]
    res = solve_cpm(acts, mode="cpm")
    assert res.project_duration == Fraction(12)
    assert res.critical_paths == [["A", "B", "D"]]

    by_id = {a.id: a for a in res.activities}
    assert by_id["C"].total_float == Fraction(2)
    assert by_id["C"].free_float == Fraction(2)
    assert by_id["B"].is_critical is True


def test_pert_with_target_probability() -> None:
    acts = [
        ActivityInput(
            "A", [], optimistic=Fraction(1), most_likely=Fraction(4), pessimistic=Fraction(7)
        ),
        ActivityInput(
            "B", ["A"], optimistic=Fraction(2), most_likely=Fraction(5), pessimistic=Fraction(8)
        ),
    ]
    res = solve_cpm(acts, mode="pert", target_time=Fraction(9))
    assert res.project_duration == Fraction(9)
    assert res.critical_path_variance == Fraction(2)
    assert res.target_probability is not None
    assert abs(res.target_probability - 0.5) < 1e-6


def test_cpm_cycle_detection() -> None:
    acts = [
        ActivityInput("A", ["B"], duration=Fraction(2)),
        ActivityInput("B", ["A"], duration=Fraction(3)),
    ]
    with pytest.raises(ValueError, match="ciklus"):
        solve_cpm(acts, mode="cpm")


def test_cpm_api_endpoint() -> None:
    payload = {
        "mode": "cpm",
        "activities": [
            {"id": "A", "predecessors": [], "duration": "3"},
            {"id": "B", "predecessors": ["A"], "duration": "4"},
            {"id": "C", "predecessors": ["A"], "duration": "2"},
            {"id": "D", "predecessors": ["B", "C"], "duration": "5"},
        ],
    }
    resp = client.post("/api/cpm/solve", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["project_duration"]["fraction"] == "12"
    assert data["critical_paths"] == [["A", "B", "D"]]
