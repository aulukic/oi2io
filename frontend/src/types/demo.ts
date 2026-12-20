import type { CourseId, LocalizedText, ModuleId } from './curriculum'

export interface DemoNarrationStep {
  delayMs: number
  phase: 'read' | 'input' | 'focus' | 'solve' | 'aha'
  thought: LocalizedText
}

export interface DemoScenario {
  id: string
  courseId: CourseId
  moduleId: ModuleId
  title: LocalizedText
  problemText: LocalizedText
  endpoint: string
  payload: Record<string, unknown>
  expectedSummary: LocalizedText
  steps: DemoNarrationStep[]
}

export interface DemoCatalog {
  scenarios: DemoScenario[]
}
