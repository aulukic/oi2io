from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_transport_solve_endpoint() -> None:
    payload = {
        "costs": [["2", "3", "1"], ["5", "4", "8"], ["5", "6", "8"]],
        "supply": ["20", "30", "25"],
        "demand": ["25", "30", "20"],
        "method": "vam",
    }
    resp = client.post("/api/transport/solve", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["dummy_added"] == "none"
    assert data["optimal_cost"]["fraction"] == "265"
    assert len(data["steps"]) >= 1
