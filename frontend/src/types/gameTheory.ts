import type { FormattedNumber } from './simplex'

export type GameType = 'pure_saddle' | 'mixed'

export interface DominanceStep {
  player: 'row' | 'col'
  removed_index: number
  dominated_by: number
}

export interface GameTheoryResponse {
  game_type: GameType
  row_mins: FormattedNumber[]
  col_maxs: FormattedNumber[]
  lower_value: FormattedNumber
  upper_value: FormattedNumber
  saddle_points: [number, number][]
  dominance_steps: DominanceStep[]
  game_value: FormattedNumber
  row_strategy: FormattedNumber[]
  col_strategy: FormattedNumber[]
  shift_applied: FormattedNumber
}
