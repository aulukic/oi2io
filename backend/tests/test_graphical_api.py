from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_graphical_solve_endpoint() -> None:
    payload = {
        "sense": "max",
        "c": ["3", "2"],
        "a_matrix": [["1", "1"], ["2", "1"]],
        "ops": ["<=", "<="],
        "b": ["4", "5"],
    }
    resp = client.post("/api/graphical/solve", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "optimal"
    assert data["optimal_value"]["fraction"] == "9"
    assert len(data["optimal_points"]) == 1
    assert data["optimal_points"][0]["x1"]["fraction"] == "1"
    assert data["optimal_points"][0]["x2"]["fraction"] == "3"
    assert len(data["feasible_polygon"]) == 4
