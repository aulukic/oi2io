import type { FormattedNumber } from './simplex'

export type CpmMode = 'cpm' | 'pert'

export interface ActivityResult {
  id: string
  predecessors: string[]
  successors: string[]
  duration: FormattedNumber
  variance: FormattedNumber | null
  es: FormattedNumber
  ef: FormattedNumber
  ls: FormattedNumber
  lf: FormattedNumber
  total_float: FormattedNumber
  free_float: FormattedNumber
  is_critical: boolean
}

export interface CpmResponse {
  mode: CpmMode
  project_duration: FormattedNumber
  activities: ActivityResult[]
  critical_paths: string[][]
  critical_path_variance: FormattedNumber | null
  critical_path_std: number | null
  target_time: FormattedNumber | null
  target_probability: number | null
}
