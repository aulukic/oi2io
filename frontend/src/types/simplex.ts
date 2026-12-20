export type ObjectiveSense = 'max' | 'min'
export type ConstraintOp = '<=' | '>=' | '='
export type SimplexStatus = 'optimal' | 'unbounded' | 'infeasible' | 'max_iterations'

export interface FormattedNumber {
  fraction?: string
  latex: string
  decimal: string
}

export interface SimplexStep {
  phase: number
  iteration: number
  note_key: string
  var_names: string[]
  basis: string[]
  tableau: FormattedNumber[][]
  entering_col: number | null
  leaving_row: number | null
  ratios: (FormattedNumber | null)[]
}

export interface SimplexResponse {
  status: SimplexStatus
  optimal_value: FormattedNumber | null
  solution: Record<string, FormattedNumber>
  has_alternative_optima: boolean
  is_degenerate: boolean
  steps: SimplexStep[]
  dual?: DualAnalysis | null
}

export type DualVarSign = '>= 0' | '<= 0' | 'free'

export interface DualConstraint {
  coeffs: FormattedNumber[]
  op: ConstraintOp
  rhs: FormattedNumber
}

export interface DualAnalysis {
  dual_sense: 'max' | 'min'
  dual_objective: FormattedNumber[]
  dual_constraints: DualConstraint[]
  dual_var_signs: DualVarSign[]
  shadow_prices: Record<string, FormattedNumber> | null
  dual_optimal_value: FormattedNumber | null
}
