from fractions import Fraction
from typing import Literal

from hypothesis import given, settings
from hypothesis import strategies as st
from scipy.optimize import linprog  # type: ignore[import-untyped]

from app.core.simplex import solve_simplex
from app.core.simplex_types import ConstraintOp, SimplexProblem


def test_standard_max_problem() -> None:
    # max 3x1 + 2x2 s.t. x1 + x2 <= 4, 2x1 + x2 <= 5 => x1=1, x2=3, Z=9
    prob = SimplexProblem(
        sense="max",
        c=[Fraction(3), Fraction(2)],
        a_matrix=[[Fraction(1), Fraction(1)], [Fraction(2), Fraction(1)]],
        ops=["<=", "<="],
        b=[Fraction(4), Fraction(5)],
    )
    res = solve_simplex(prob)
    assert res.status == "optimal"
    assert res.optimal_value == Fraction(9)
    assert res.solution == {"x_1": Fraction(1), "x_2": Fraction(3)}
    assert not res.has_alternative_optima


def test_two_phase_min_with_ge_and_eq() -> None:
    # min 2x1 + 3x2 s.t. x1 + x2 >= 4, x1 + 2x2 = 6 => x1=2, x2=2, Z=10
    prob = SimplexProblem(
        sense="min",
        c=[Fraction(2), Fraction(3)],
        a_matrix=[[Fraction(1), Fraction(1)], [Fraction(1), Fraction(2)]],
        ops=[">=", "="],
        b=[Fraction(4), Fraction(6)],
    )
    res = solve_simplex(prob)
    assert res.status == "optimal"
    assert res.optimal_value == Fraction(10)
    assert res.solution == {"x_1": Fraction(2), "x_2": Fraction(2)}


def test_infeasible_and_unbounded() -> None:
    inf_prob = SimplexProblem(
        sense="max",
        c=[Fraction(1), Fraction(1)],
        a_matrix=[[Fraction(1), Fraction(1)], [Fraction(1), Fraction(1)]],
        ops=["<=", ">="],
        b=[Fraction(2), Fraction(5)],
    )
    assert solve_simplex(inf_prob).status == "infeasible"

    unb_prob = SimplexProblem(
        sense="max",
        c=[Fraction(1), Fraction(1)],
        a_matrix=[[Fraction(-1), Fraction(1)]],
        ops=["<="],
        b=[Fraction(2)],
    )
    assert solve_simplex(unb_prob).status == "unbounded"


def test_alternative_optima_and_negative_rhs() -> None:
    # max 2x1 + 2x2 s.t. -x1 - x2 >= -4 (equiv x1 + x2 <= 4)
    prob = SimplexProblem(
        sense="max",
        c=[Fraction(2), Fraction(2)],
        a_matrix=[[Fraction(-1), Fraction(-1)]],
        ops=[">="],
        b=[Fraction(-4)],
    )
    res = solve_simplex(prob)
    assert res.status == "optimal"
    assert res.optimal_value == Fraction(8)
    assert res.has_alternative_optima is True


@settings(max_examples=40, deadline=None)
@given(
    sense=st.sampled_from(["max", "min"]),
    c=st.lists(st.integers(-10, 10), min_size=2, max_size=4),
    rows=st.integers(2, 4),
    data=st.data(),
)
def test_oracle_against_scipy_highs(
    sense: Literal["max", "min"],
    c: list[int],
    rows: int,
    data: st.DataObject,
) -> None:
    n = len(c)
    a_int = [data.draw(st.lists(st.integers(-5, 5), min_size=n, max_size=n)) for _ in range(rows)]
    ops: list[ConstraintOp] = [data.draw(st.sampled_from(["<=", ">=", "="])) for _ in range(rows)]
    b_int = [data.draw(st.integers(-10, 10)) for _ in range(rows)]

    prob = SimplexProblem(
        sense=sense,
        c=[Fraction(x) for x in c],
        a_matrix=[[Fraction(v) for v in row] for row in a_int],
        ops=ops,
        b=[Fraction(x) for x in b_int],
    )
    ours = solve_simplex(prob)

    # Build SciPy HiGHS inputs (SciPy always minimizes)
    c_sp = [-float(x) for x in c] if sense == "max" else [float(x) for x in c]
    a_ub, b_ub, a_eq, b_eq = [], [], [], []
    for row, op, bi in zip(a_int, ops, b_int, strict=True):
        if op == "<=":
            a_ub.append([float(v) for v in row])
            b_ub.append(float(bi))
        elif op == ">=":
            a_ub.append([-float(v) for v in row])
            b_ub.append(-float(bi))
        else:
            a_eq.append([float(v) for v in row])
            b_eq.append(float(bi))

    sp_res = linprog(
        c_sp,
        A_ub=a_ub or None,
        b_ub=b_ub or None,
        A_eq=a_eq or None,
        b_eq=b_eq or None,
        method="highs",
        options={"presolve": False},
    )

    if sp_res.status == 0:
        assert ours.status == "optimal"
        assert ours.optimal_value is not None
        expected = -sp_res.fun if sense == "max" else sp_res.fun
        assert abs(float(ours.optimal_value) - expected) < 1e-6
    elif sp_res.status == 2:
        assert ours.status == "infeasible"
    elif sp_res.status == 3:
        assert ours.status == "unbounded"
