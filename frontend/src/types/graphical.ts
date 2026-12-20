import type { ConstraintOp, ObjectiveSense } from './simplex'

export type { ConstraintOp, ObjectiveSense }

export interface GraphicalNumber {
  fraction: string
  latex: string
  decimal: string
  value: number
}

export interface GraphicalPoint {
  x1: GraphicalNumber
  x2: GraphicalNumber
}

export interface GraphicalVertex {
  point: GraphicalPoint
  z_value: GraphicalNumber
  is_optimal: boolean
}

export interface GraphicalResponse {
  status: 'optimal' | 'unbounded' | 'infeasible'
  optimal_value: GraphicalNumber | null
  optimal_points: GraphicalPoint[]
  vertices: GraphicalVertex[]
  feasible_polygon: GraphicalPoint[]
  region_unbounded: boolean
  has_alternative_optima: boolean
  plot_bounds: [number, number]
}
