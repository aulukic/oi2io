import type { FormattedNumber } from './simplex'

export type InitialMethod = 'nw' | 'min_cost' | 'vam'
export type DummyKind = 'none' | 'dummy_source' | 'dummy_dest'

export interface TransportStep {
  iteration: number
  note_key: string
  allocations: (FormattedNumber | null)[][]
  u: (FormattedNumber | null)[]
  v: (FormattedNumber | null)[]
  deltas: (FormattedNumber | null)[][]
  entering_cell: [number, number] | null
  loop: [number, number][]
  theta: FormattedNumber | null
  total_cost: FormattedNumber
}

export interface TransportResponse {
  initial_method: InitialMethod
  dummy_added: DummyKind
  costs: FormattedNumber[][]
  supply: FormattedNumber[]
  demand: FormattedNumber[]
  initial_cost: FormattedNumber
  optimal_cost: FormattedNumber
  has_alternative_optima: boolean
  is_degenerate: boolean
  steps: TransportStep[]
}
