import type { ConstraintOp, FormattedNumber } from './simplex'

export type Sense = 'max' | 'min'

export type BBNodeStatus =
  | 'branched'
  | 'integer_feasible'
  | 'pruned_bound'
  | 'infeasible'
  | 'unbounded'

export type BBStatus = 'optimal' | 'infeasible' | 'unbounded' | 'node_limit'

export interface BBConstraintInput {
  coeffs: string[]
  op: ConstraintOp
  rhs: string
}

export interface BBNode {
  node_id: number
  parent_id: number | null
  depth: number
  added_constraint: string | null
  status: BBNodeStatus
  lp_value: FormattedNumber | null
  solution: Record<string, FormattedNumber>
  branch_var: string | null
}

export interface BBResponse {
  status: BBStatus
  sense: Sense
  optimal_value: FormattedNumber | null
  solution: Record<string, FormattedNumber>
  best_node_id: number | null
  nodes: BBNode[]
}
