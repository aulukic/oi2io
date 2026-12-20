export type CourseId = 'intro' | 'advanced'

export type ModuleId =
  | 'simplex'
  | 'graphical'
  | 'transport'
  | 'cpm'
  | 'assignment'
  | 'bb'
  | 'game'

export type ModuleIcon =
  | 'table'
  | 'chart'
  | 'truck'
  | 'git-branch'
  | 'grid'
  | 'git-fork'
  | 'swords'

export interface LocalizedText {
  hr: string
  en: string
}

export interface ModuleConfig {
  id: ModuleId
  icon: ModuleIcon
  title: LocalizedText
  description: LocalizedText
  problemPlaceholder: LocalizedText
}

export interface CourseConfig {
  id: CourseId
  title: LocalizedText
  subtitle: LocalizedText
  modules: ModuleConfig[]
}

export interface CurriculumConfig {
  courses: CourseConfig[]
}
