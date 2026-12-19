# ADR-001: Exact Fraction Arithmetic in Core Solvers

## Status
Accepted

## Context
Operations Research coursework at FOI Varaždin requires exact rational arithmetic
(identical to pen-and-paper solving). Floating-point rounding errors (e.g., `1e-16`)
break pivot selection, degeneracy detection, and Bland's rule.

## Decision
All core algorithms in `backend/app/core/` MUST use Python's `fractions.Fraction`.
`float` is strictly forbidden inside solver logic and only allowed at the API
serialization boundary for optional decimal display.

## Consequences
- Zero floating-point drift; exact match with paper solutions.
- Verified against `scipy.optimize.linprog` (HiGHS) via differential testing.
