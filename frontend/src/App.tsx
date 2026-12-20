import { Suspense, lazy, useState } from 'react'
import {
  BookOpen,
  Calculator,
  Download,
  FileCode2,
  Printer,
  GitBranch,
  GitFork,
  Grid3X3,
  LineChart,
  Sparkles,
  Swords,
  Truck,
} from 'lucide-react'
import rawCurriculum from './config/curriculum.json'
import rawDemos from './config/demos.json'
import { DemoPlayerBar } from './components/DemoPlayerBar'
import { AssignmentView } from './components/AssignmentView'
import { BranchAndBoundView } from './components/BranchAndBoundView'
import { CpmView } from './components/CpmView'
import { GameTheoryView } from './components/GameTheoryView'
import { ProblemStatementBox } from './components/ProblemStatementBox'
import { SimplexView } from './components/SimplexView'
import { TransportView } from './components/TransportView'
import { dict, type Lang } from './i18n'
import type { CourseId, CurriculumConfig, ModuleIcon, ModuleId } from './types/curriculum'
import type { DemoCatalog, DemoScenario } from './types/demo'
import { exportAsLatex, exportAsMarkdown, exportAsPdf, getOrientationForModule } from './utils/exportTask'

const GraphicalView = lazy(() =>
  import('./components/GraphicalView').then((m) => ({ default: m.GraphicalView })),
)

const curriculum = rawCurriculum as CurriculumConfig
const demoCatalog = rawDemos as DemoCatalog

function renderModuleIcon(icon: ModuleIcon) {
  switch (icon) {
    case 'table':
    case 'grid':
      return <Grid3X3 className="h-3.5 w-3.5" />
    case 'chart':
      return <LineChart className="h-3.5 w-3.5" />
    case 'truck':
      return <Truck className="h-3.5 w-3.5" />
    case 'git-branch':
      return <GitBranch className="h-3.5 w-3.5" />
    case 'git-fork':
      return <GitFork className="h-3.5 w-3.5" />
    case 'swords':
      return <Swords className="h-3.5 w-3.5" />
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>('hr')
  const [useFractions, setUseFractions] = useState(true)
  const [courseId, setCourseId] = useState<CourseId>('intro')
  const [activeModuleByCourse, setActiveModuleByCourse] = useState<Record<CourseId, ModuleId>>({
    intro: 'simplex',
    advanced: 'cpm',
  })
  const [problemNotes, setProblemNotes] = useState<Partial<Record<ModuleId, string>>>({})
  const [activeDemo, setActiveDemo] = useState<DemoScenario | null>(null)

  const t = dict[lang]
  const activeCourse =
    curriculum.courses.find((c) => c.id === courseId) ?? curriculum.courses[0]
  const activeModuleId = activeModuleByCourse[activeCourse.id]
  const activeModule =
    activeCourse.modules.find((m) => m.id === activeModuleId) ?? activeCourse.modules[0]

  const selectModule = (modId: ModuleId) => {
    setActiveModuleByCourse((prev) => ({ ...prev, [activeCourse.id]: modId }))
  }

  const updateNote = (val: string) => {
    setProblemNotes((prev) => ({ ...prev, [activeModule.id]: val }))
  }

  const startDemoScenario = (scenario: DemoScenario) => {
    setCourseId(scenario.courseId)
    setActiveModuleByCourse((prev) => ({ ...prev, [scenario.courseId]: scenario.moduleId }))
    setProblemNotes((prev) => ({ ...prev, [scenario.moduleId]: scenario.problemText[lang] }))
    setActiveDemo(scenario)
  }

  const startCurrentModuleDemo = () => {
    startDemoScenario(demoCatalog.scenarios[0])
  }

  const renderActiveSolver = () => {
    switch (activeModule.id) {
      case 'simplex':
        return <SimplexView lang={lang} useFractions={useFractions} />
      case 'graphical':
        return (
          <Suspense
            fallback={
              <div className="paper-sheet rounded-2xl p-10 text-center text-sm text-slate-500">
                {lang === 'hr' ? 'Učitavanje grafičkog prikaza...' : 'Loading graphical view...'}
              </div>
            }
          >
            <GraphicalView lang={lang} useFractions={useFractions} />
          </Suspense>
        )
      case 'transport':
        return <TransportView lang={lang} useFractions={useFractions} />
      case 'cpm':
        return <CpmView lang={lang} useFractions={useFractions} />
      case 'assignment':
        return <AssignmentView lang={lang} useFractions={useFractions} />
      case 'bb':
        return <BranchAndBoundView lang={lang} useFractions={useFractions} />
      case 'game':
        return <GameTheoryView lang={lang} useFractions={useFractions} />
    }
  }

  return (
    <div className="min-h-screen bg-paper-grid text-slate-900">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-sm shadow-indigo-500/30">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">oi2io</h1>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                  FOI
                </span>
              </div>
              <p className="text-xs text-slate-500">{t.subtitle}</p>
            </div>
          </div>

          <div data-tour="header-controls" className="flex items-center gap-2.5">
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              <button
                onClick={() => exportAsPdf(activeModule.id)}
                title={`PDF (A4 ${getOrientationForModule(activeModule.id)})`}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-700 transition hover:bg-white hover:text-indigo-700"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                onClick={() =>
                  exportAsLatex({
                    moduleId: activeModule.id,
                    courseTitle: activeCourse.title[lang],
                    moduleTitle: activeModule.title[lang],
                    problemText: problemNotes[activeModule.id] ?? activeModule.problemPlaceholder[lang],
                  })
                }
                title="LaTeX (.tex)"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-700 transition hover:bg-white hover:text-indigo-700"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                TeX
              </button>
              <button
                onClick={() =>
                  exportAsMarkdown({
                    moduleId: activeModule.id,
                    courseTitle: activeCourse.title[lang],
                    moduleTitle: activeModule.title[lang],
                    problemText: problemNotes[activeModule.id] ?? activeModule.problemPlaceholder[lang],
                  })
                }
                title="Markdown (.md)"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-700 transition hover:bg-white hover:text-indigo-700"
              >
                <Download className="h-3.5 w-3.5" />
                MD
              </button>
            </div>

            <button
              onClick={startCurrentModuleDemo}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:from-amber-400 hover:to-orange-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Demo mod' : 'Demo Mode'}
            </button>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              <button
                onClick={() => setUseFractions(true)}
                className={`rounded-md px-2.5 py-1 transition ${
                  useFractions ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {t.fractions}
              </button>
              <button
                onClick={() => setUseFractions(false)}
                className={`rounded-md px-2.5 py-1 transition ${
                  !useFractions ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {t.decimals}
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                onClick={() => setLang('hr')}
                className={`rounded-md px-2.5 py-1 transition ${
                  lang === 'hr' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                HR
              </button>
              <button
                onClick={() => setLang('en')}
                className={`rounded-md px-2.5 py-1 transition ${
                  lang === 'en' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 space-y-6">
        <div data-tour="course-nav" className="no-print flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200">
            {curriculum.courses.map((c) => (
              <button
                key={c.id}
                onClick={() => setCourseId(c.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  activeCourse.id === c.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {c.id === 'intro' ? <BookOpen className="h-4 w-4" /> : <GitBranch className="h-4 w-4" />}
                {c.title[lang]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            {activeCourse.modules.map((m) => (
              <button
                key={m.id}
                onClick={() => selectModule(m.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  activeModule.id === m.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {renderModuleIcon(m.icon)}
                {m.title[lang]}
              </button>
            ))}
          </div>
        </div>

        <div data-tour="problem-box"><ProblemStatementBox
          lang={lang}
          moduleTitle={activeModule.title[lang]}
          moduleDescription={activeModule.description[lang]}
          placeholder={activeModule.problemPlaceholder[lang]}
          value={problemNotes[activeModule.id] ?? ''}
          onChange={updateNote}
        /></div>

        {renderActiveSolver()}
      </main>

      <DemoPlayerBar
        lang={lang}
        scenarios={demoCatalog.scenarios}
        activeScenario={activeDemo}
        onClose={() => setActiveDemo(null)}
        onSelectScenario={startDemoScenario}
      />
    </div>
  )
}
