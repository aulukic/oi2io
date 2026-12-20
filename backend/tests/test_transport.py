import random
from fractions import Fraction

from scipy.optimize import linprog  # type: ignore[import-untyped]

from app.core.transport import InitialMethod, solve_transport


def test_transport_all_initial_methods_reach_same_optimum() -> None:
    costs = [
        [Fraction(2), Fraction(3), Fraction(1)],
        [Fraction(5), Fraction(4), Fraction(8)],
        [Fraction(5), Fraction(6), Fraction(8)],
    ]
    supply = [Fraction(20), Fraction(30), Fraction(25)]
    demand = [Fraction(25), Fraction(30), Fraction(20)]

    methods: tuple[InitialMethod, ...] = ("nw", "min_cost", "vam")
    optima = [solve_transport(costs, supply, demand, method=m).optimal_cost for m in methods]
    assert optima[0] == optima[1] == optima[2]


def test_transport_unbalanced_dummy_dest_and_source() -> None:
    costs = [
        [Fraction(4), Fraction(6)],
        [Fraction(3), Fraction(5)],
    ]
    res_dest = solve_transport(costs, [Fraction(30), Fraction(20)], [Fraction(20), Fraction(20)])
    assert res_dest.dummy_added == "dummy_dest"
    assert len(res_dest.demand) == 3
    assert res_dest.optimal_cost == Fraction(180)

    res_src = solve_transport(costs, [Fraction(15), Fraction(20)], [Fraction(25), Fraction(20)])
    assert res_src.dummy_added == "dummy_source"
    assert len(res_src.supply) == 3
    assert res_src.optimal_cost == Fraction(140)


def test_transport_degeneracy_handling() -> None:
    costs = [
        [Fraction(1), Fraction(2), Fraction(3)],
        [Fraction(4), Fraction(5), Fraction(6)],
    ]
    supply = [Fraction(10), Fraction(20)]
    demand = [Fraction(10), Fraction(10), Fraction(10)]
    res = solve_transport(costs, supply, demand, method="nw")
    assert res.is_degenerate is True
    assert res.optimal_cost == Fraction(120)


def test_transport_oracle_against_scipy_highs() -> None:
    rng = random.Random(123)
    methods: tuple[InitialMethod, ...] = ("nw", "min_cost", "vam")

    for idx in range(25):
        m = rng.randint(2, 4)
        n = rng.randint(2, 4)
        costs = [[Fraction(rng.randint(1, 20)) for _ in range(n)] for _ in range(m)]
        supply = [Fraction(rng.randint(5, 30)) for _ in range(m)]
        demand = [Fraction(rng.randint(5, 30)) for _ in range(n)]
        method = methods[idx % 3]

        ours = solve_transport(costs, supply, demand, method=method)

        # SciPy HiGHS na balansiranom problemu
        bm, bn = len(ours.supply), len(ours.demand)
        c_vec = [float(ours.costs[r][c]) for r in range(bm) for c in range(bn)]
        a_eq: list[list[float]] = []
        b_eq: list[float] = []
        for r in range(bm):
            row = [0.0] * (bm * bn)
            for c in range(bn):
                row[r * bn + c] = 1.0
            a_eq.append(row)
            b_eq.append(float(ours.supply[r]))
        for c in range(bn):
            row = [0.0] * (bm * bn)
            for r in range(bm):
                row[r * bn + c] = 1.0
            a_eq.append(row)
            b_eq.append(float(ours.demand[c]))

        sp = linprog(
            c=c_vec,
            A_eq=a_eq,
            b_eq=b_eq,
            bounds=[(0, None)] * (bm * bn),
            method="highs",
            options={"presolve": False},
        )
        assert sp.status == 0
        assert abs(float(ours.optimal_cost) - sp.fun) < 1e-6
