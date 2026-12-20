import random
from fractions import Fraction

from scipy.optimize import linprog  # type: ignore[import-untyped]

from app.core.graphical import (
    ConstraintOp,
    GraphicalConstraint,
    ObjectiveSense,
    Point2D,
    solve_graphical,
)


def test_graphical_standard_max() -> None:
    res = solve_graphical(
        sense="max",
        c1=Fraction(3),
        c2=Fraction(2),
        constraints=[
            GraphicalConstraint(Fraction(1), Fraction(1), "<=", Fraction(4)),
            GraphicalConstraint(Fraction(2), Fraction(1), "<=", Fraction(5)),
        ],
    )
    assert res.status == "optimal"
    assert res.optimal_value == Fraction(9)
    assert res.optimal_points == [Point2D(Fraction(1), Fraction(3))]
    assert res.region_unbounded is False
    assert res.has_alternative_optima is False


def test_graphical_min_unbounded_region_finite_optimum() -> None:
    res = solve_graphical(
        sense="min",
        c1=Fraction(2),
        c2=Fraction(3),
        constraints=[
            GraphicalConstraint(Fraction(1), Fraction(1), ">=", Fraction(4)),
            GraphicalConstraint(Fraction(1), Fraction(2), ">=", Fraction(6)),
        ],
    )
    assert res.status == "optimal"
    assert res.optimal_value == Fraction(10)
    assert res.optimal_points == [Point2D(Fraction(2), Fraction(2))]
    assert res.region_unbounded is True
    assert len(res.feasible_polygon) >= 4


def test_graphical_infeasible_and_unbounded() -> None:
    inf = solve_graphical(
        sense="max",
        c1=Fraction(1),
        c2=Fraction(1),
        constraints=[
            GraphicalConstraint(Fraction(1), Fraction(1), "<=", Fraction(2)),
            GraphicalConstraint(Fraction(1), Fraction(1), ">=", Fraction(5)),
        ],
    )
    assert inf.status == "infeasible"

    unb = solve_graphical(
        sense="max",
        c1=Fraction(1),
        c2=Fraction(1),
        constraints=[
            GraphicalConstraint(Fraction(1), Fraction(-1), "<=", Fraction(2)),
        ],
    )
    assert unb.status == "unbounded"
    assert unb.region_unbounded is True


def test_graphical_alternative_optima() -> None:
    res = solve_graphical(
        sense="max",
        c1=Fraction(2),
        c2=Fraction(2),
        constraints=[
            GraphicalConstraint(Fraction(1), Fraction(1), "<=", Fraction(4)),
            GraphicalConstraint(Fraction(1), Fraction(0), "<=", Fraction(3)),
        ],
    )
    assert res.status == "optimal"
    assert res.optimal_value == Fraction(8)
    assert res.has_alternative_optima is True
    assert len(res.optimal_points) == 2


def test_graphical_oracle_against_scipy_highs() -> None:
    rng = random.Random(42)
    for _ in range(30):
        senses: tuple[ObjectiveSense, ...] = ("max", "min")
        sense = rng.choice(senses)
        c1 = Fraction(rng.randint(-5, 8))
        c2 = Fraction(rng.randint(-5, 8))
        cons: list[GraphicalConstraint] = []
        a_ub: list[list[float]] = []
        b_ub: list[float] = []

        for _ in range(rng.randint(2, 4)):
            a1 = Fraction(rng.randint(0, 6))
            a2 = Fraction(rng.randint(0, 6))
            if a1 == 0 and a2 == 0:
                a1 = Fraction(1)
            ops_pool: tuple[ConstraintOp, ...] = ("<=", ">=")
            op = rng.choice(ops_pool)
            b = Fraction(rng.randint(1, 15))
            cons.append(GraphicalConstraint(a1, a2, op, b))
            if op == "<=":
                a_ub.append([float(a1), float(a2)])
                b_ub.append(float(b))
            else:
                a_ub.append([float(-a1), float(-a2)])
                b_ub.append(float(-b))

        ours = solve_graphical(sense=sense, c1=c1, c2=c2, constraints=cons)
        c_vec = [float(-c1), float(-c2)] if sense == "max" else [float(c1), float(c2)]
        sp = linprog(
            c=c_vec,
            A_ub=a_ub,
            b_ub=b_ub,
            bounds=[(0, None), (0, None)],
            method="highs",
            options={"presolve": False},
        )

        if sp.status == 0:
            assert ours.status == "optimal"
            assert ours.optimal_value is not None
            expected = -sp.fun if sense == "max" else sp.fun
            assert abs(float(ours.optimal_value) - expected) < 1e-6
        elif sp.status == 2:
            assert ours.status == "infeasible"
        elif sp.status == 3:
            assert ours.status == "unbounded"
