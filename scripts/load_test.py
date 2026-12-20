import asyncio
import statistics
import sys
import time
import urllib.request
import json

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"
CONCURRENCY = int(sys.argv[2]) if len(sys.argv) > 2 else 400

PAYLOADS = [
    (
        "/api/simplex/solve",
        {
            "sense": "max",
            "c": ["3", "5"],
            "a_matrix": [["1", "0"], ["0", "2"], ["3", "2"]],
            "ops": ["<=", "<=", "<="],
            "b": ["4", "12", "18"],
        },
    ),
    (
        "/api/assignment/solve",
        {
            "sense": "min",
            "matrix": [["9", "2", "7", "8"], ["6", "4", "3", "7"], ["5", "8", "1", "8"], ["7", "6", "9", "4"]],
        },
    ),
    (
        "/api/bb/solve",
        {
            "sense": "max",
            "objective": ["5", "4"],
            "constraints": [
                {"coeffs": ["1", "1"], "op": "<=", "rhs": "5"},
                {"coeffs": ["10", "6"], "op": "<=", "rhs": "45"},
            ],
        },
    ),
    (
        "/api/game-theory/solve",
        {"matrix": [["3", "1"], ["0", "4"], ["0", "1"]]},
    ),
]


def _post_sync(path: str, payload: dict[str, object]) -> tuple[int, float]:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=15) as resp:
        resp.read()
        return resp.status, (time.perf_counter() - t0) * 1000.0


async def main() -> None:
    print(f"Pokrećem load-test: {CONCURRENCY} istovremenih zahtjeva na {BASE_URL} ...")
    t_start = time.perf_counter()

    tasks = [
        asyncio.to_thread(_post_sync, *PAYLOADS[i % len(PAYLOADS)])
        for i in range(CONCURRENCY)
    ]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    total_s = time.perf_counter() - t_start

    latencies: list[float] = []
    errors = 0
    for r in results:
        if isinstance(r, Exception):
            errors += 1
        elif r[0] == 200:
            latencies.append(r[1])
        else:
            errors += 1

    latencies.sort()
    p50 = statistics.median(latencies) if latencies else 0.0
    p95 = latencies[int(0.95 * len(latencies))] if latencies else 0.0
    p99 = latencies[int(0.99 * len(latencies))] if latencies else 0.0

    print(f"Ukupno vrijeme: {total_s:.2f}s | RPS: {CONCURRENCY / total_s:.1f} req/s")
    print(f"Uspješno: {len(latencies)}/{CONCURRENCY} | Greške: {errors}")
    print(f"Latencija -> p50: {p50:.1f}ms | p95: {p95:.1f}ms | p99: {p99:.1f}ms")


if __name__ == "__main__":
    asyncio.run(main())
