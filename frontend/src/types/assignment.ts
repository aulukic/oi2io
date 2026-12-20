import type { FormattedNumber } from './simplex'

export type AssignmentSense = 'min' | 'max'
export type DummyKind = 'none' | 'dummy_row' | 'dummy_col'

export interface AssignmentStep {
  step_index: number
  note_key: string
  matrix: FormattedNumber[][]
  covered_rows: number[]
  covered_cols: number[]
  min_uncovered: FormattedNumber | null
  assigned_cells: [number, number][]
}

export interface AssignmentResponse {
  sense: AssignmentSense
  dummy_added: DummyKind
  original_rows: number
  original_cols: number
  padded_size: number
  original_matrix: FormattedNumber[][]
  assignments: [number, number][]
  optimal_value: FormattedNumber
  steps: AssignmentStep[]
}
