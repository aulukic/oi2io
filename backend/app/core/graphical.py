from __future__ import annotations

import math
from dataclasses import dataclass
from fractions import Fraction
from typing import Literal

ObjectiveSense = Literal["max", "min"]
ConstraintOp = Literal["<=", ">=", "="]
GraphicalStatus = Literal["optimal", "unbounded", "infeasible"]


@dataclass(frozen=True)
class GraphicalConstraint:
    a1: Fraction
    a2: Fraction
    op: ConstraintOp
    b: Fraction


@dataclass(frozen=True)
class Point2D:
    x1: Fraction
    x2: Fraction


@dataclass(frozen=True)
class VertexEval:
    point: Point2D
    z_value: Fraction
    is_optimal: bool


@dataclass(frozen=True)
class GraphicalResult:
    status: GraphicalStatus
    optimal_value: Fraction | None
    optimal_points: list[Point2D]
    vertices: list[VertexEval]
    feasible_polygon: list[Point2D]
    region_unbounded: bool
    has_alternative_optima: bool
    plot_bounds: tuple[Fraction, Fraction]


def _normalize_halfspaces(
    constraints: list[GraphicalConstraint],
) -> list[tuple[Fraction, Fraction, Fraction]]:
    """Pretvara sva ograničenja (uključujući x1 >= 0, x2 >= 0) u oblik A*x1 + B*x2 <= C."""
    hs: list[tuple[Fraction, Fraction, Fraction]] = [
        (Fraction(-1), Fraction(0), Fraction(0)),
        (Fraction(0), Fraction(-1), Fraction(0)),
    ]
    for con in constraints:
        if con.op == "<=":
            hs.append((con.a1, con.a2, con.b))
        elif con.op == ">=":
            hs.append((-con.a1, -con.a2, -con.b))
        else:
            hs.append((con.a1, con.a2, con.b))
            hs.append((-con.a1, -con.a2, -con.b))
    return hs


def _satisfies_all(pt: Point2D, halfspaces: list[tuple[Fraction, Fraction, Fraction]]) -> bool:
    return all(a * pt.x1 + b * pt.x2 <= c for a, b, c in halfspaces)


def _find_vertices(
    halfspaces: list[tuple[Fraction, Fraction, Fraction]],
) -> list[Point2D]:
    pts: set[Point2D] = set()
    n = len(halfspaces)
    for i in range(n):
        a1, b1, c1 = halfspaces[i]
        for j in range(i + 1, n):
            a2, b2, c2 = halfspaces[j]
            det = a1 * b2 - a2 * b1
            if det == 0:
                continue
            x1 = (c1 * b2 - c2 * b1) / det
            x2 = (a1 * c2 - a2 * c1) / det
            cand = Point2D(x1=x1, x2=x2)
            if _satisfies_all(cand, halfspaces):
                pts.add(cand)
    return sorted(pts, key=lambda p: (p.x1, p.x2))


def _find_recession_rays(
    halfspaces: list[tuple[Fraction, Fraction, Fraction]],
) -> list[Point2D]:
    """Nalazi ekstremne recesijske zrake d = (d1, d2) >= 0 za koje vrijedi A*d1 + B*d2 <= 0."""
    candidates: set[Point2D] = {
        Point2D(Fraction(1), Fraction(0)),
        Point2D(Fraction(0), Fraction(1)),
    }
    for a, b, _ in halfspaces:
        for d1, d2 in ((b, -a), (-b, a)):
            if (d1 != 0 or d2 != 0) and d1 >= 0 and d2 >= 0:
                scale = d1 + d2
                candidates.add(Point2D(d1 / scale, d2 / scale))

    return [d for d in candidates if all(a * d.x1 + b * d.x2 <= 0 for a, b, _ in halfspaces)]


def _sort_ccw(points: list[Point2D]) -> list[Point2D]:
    if len(points) <= 2:
        return points
    cx = sum((p.x1 for p in points), Fraction(0)) / len(points)
    cy = sum((p.x2 for p in points), Fraction(0)) / len(points)
    return sorted(
        points,
        key=lambda p: math.atan2(float(p.x2 - cy), float(p.x1 - cx)),
    )


def _compute_bounds(
    constraints: list[GraphicalConstraint], vertices: list[Point2D]
) -> tuple[Fraction, Fraction]:
    xs: list[Fraction] = [p.x1 for p in vertices]
    ys: list[Fraction] = [p.x2 for p in vertices]
    for con in constraints:
        if con.a1 != 0 and con.b / con.a1 > 0:
            xs.append(con.b / con.a1)
        if con.a2 != 0 and con.b / con.a2 > 0:
            ys.append(con.b / con.a2)
    max_x = max(xs) if xs else Fraction(10)
    max_y = max(ys) if ys else Fraction(10)
    pad_x = max(Fraction(5), (max_x * Fraction(6, 5)).limit_denominator(10))
    pad_y = max(Fraction(5), (max_y * Fraction(6, 5)).limit_denominator(10))
    return (pad_x, pad_y)


def solve_graphical(
    sense: ObjectiveSense,
    c1: Fraction,
    c2: Fraction,
    constraints: list[GraphicalConstraint],
) -> GraphicalResult:
    halfspaces = _normalize_halfspaces(constraints)
    raw_vertices = _find_vertices(halfspaces)

    if not raw_vertices:
        bounds = _compute_bounds(constraints, [])
        return GraphicalResult(
            status="infeasible",
            optimal_value=None,
            optimal_points=[],
            vertices=[],
            feasible_polygon=[],
            region_unbounded=False,
            has_alternative_optima=False,
            plot_bounds=bounds,
        )

    rays = _find_recession_rays(halfspaces)
    region_unbounded = len(rays) > 0
    bounds = _compute_bounds(constraints, raw_vertices)

    if region_unbounded:
        clipped_hs = [
            *halfspaces,
            (Fraction(1), Fraction(0), bounds[0]),
            (Fraction(0), Fraction(1), bounds[1]),
        ]
        polygon = _sort_ccw(_find_vertices(clipped_hs))
    else:
        polygon = _sort_ccw(raw_vertices)

    is_obj_unbounded = any(
        (c1 * r.x1 + c2 * r.x2 > 0) if sense == "max" else (c1 * r.x1 + c2 * r.x2 < 0) for r in rays
    )

    if is_obj_unbounded:
        vertex_evals = [
            VertexEval(point=p, z_value=c1 * p.x1 + c2 * p.x2, is_optimal=False)
            for p in raw_vertices
        ]
        return GraphicalResult(
            status="unbounded",
            optimal_value=None,
            optimal_points=[],
            vertices=vertex_evals,
            feasible_polygon=polygon,
            region_unbounded=True,
            has_alternative_optima=False,
            plot_bounds=bounds,
        )

    z_values = [c1 * p.x1 + c2 * p.x2 for p in raw_vertices]
    best_z = max(z_values) if sense == "max" else min(z_values)
    opt_points = [p for p, z in zip(raw_vertices, z_values, strict=True) if z == best_z]
    zero_ray = any(c1 * r.x1 + c2 * r.x2 == 0 for r in rays)
    has_alt = len(opt_points) > 1 or zero_ray

    vertex_evals = [
        VertexEval(point=p, z_value=z, is_optimal=(z == best_z))
        for p, z in zip(raw_vertices, z_values, strict=True)
    ]

    return GraphicalResult(
        status="optimal",
        optimal_value=best_z,
        optimal_points=opt_points,
        vertices=vertex_evals,
        feasible_polygon=polygon,
        region_unbounded=region_unbounded,
        has_alternative_optima=has_alt,
        plot_bounds=bounds,
    )
