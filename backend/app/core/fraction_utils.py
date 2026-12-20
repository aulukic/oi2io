from fractions import Fraction


def parse_fraction(value: str | int | Fraction) -> Fraction:
    """Parse string, int, or Fraction into an exact Fraction (never float)."""
    if isinstance(value, Fraction):
        return value
    if isinstance(value, int):
        return Fraction(value)
    cleaned = value.strip().replace(",", ".")
    if not cleaned:
        raise ValueError("Empty numeric value")
    return Fraction(cleaned)


def to_latex(val: Fraction) -> str:
    """Format a Fraction as a clean LaTeX string."""
    if val.denominator == 1:
        return str(val.numerator)
    if val.numerator < 0:
        return f"-\\frac{{{-val.numerator}}}{{{val.denominator}}}"
    return f"\\frac{{{val.numerator}}}{{{val.denominator}}}"


def to_decimal(val: Fraction, digits: int = 4) -> str:
    """Format a Fraction as a rounded decimal string for UI toggle."""
    if val.denominator == 1:
        return str(val.numerator)
    return f"{float(val):.{digits}f}".rstrip("0").rstrip(".")
