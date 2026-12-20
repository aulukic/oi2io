from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_simplex_solve_endpoint() -> None:
    payload = {
        "sense": "max",
        "c": [3, 2],
        "a_matrix": [[1, 1], [2, 1]],
        "ops": ["<=", "<="],
        "b": [4, 5],
    }
    response = client.post("/api/simplex/solve", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "optimal"
    assert data["optimal_value"]["raw"] == "9"
    assert data["solution"]["x_1"]["raw"] == "1"
    assert data["solution"]["x_2"]["raw"] == "3"
    assert len(data["steps"]) >= 2
