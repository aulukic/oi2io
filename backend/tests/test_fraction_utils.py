from fractions import Fraction

import pytest

from app.core.fraction_utils import parse_fraction, to_decimal, to_latex


def test_parse_fraction() -> None:
    assert parse_fraction("3/4") == Fraction(3, 4)
    assert parse_fraction("0,5") == Fraction(1, 2)
    assert parse_fraction(-2) == Fraction(-2, 1)
    with pytest.raises(ValueError):
        parse_fraction("   ")


def test_formatting() -> None:
    assert to_latex(Fraction(3, 1)) == "3"
    assert to_latex(Fraction(-3, 4)) == r"-\frac{3}{4}"
    assert to_decimal(Fraction(1, 4)) == "0.25"
    assert to_decimal(Fraction(2, 1)) == "2"
