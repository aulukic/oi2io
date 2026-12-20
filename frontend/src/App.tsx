import { Suspense, lazy, useState } from 'react'
import { BookOpen, Calculator, GitBranch, Grid3X3, LineChart, Truck } from 'lucide-react'
const GraphicalView = lazy(() =>
  import('./components/GraphicalView').then((m) => ({ default: m.GraphicalView })),
)
import { SimplexView } from './components/SimplexView'
import { AssignmentView } from './components/AssignmentView'
import { BranchAndBoundView } from './components/BranchAndBoundView'
import { CpmView } from './components/CpmView'
import { GameTheoryView } from './components/GameTheoryView'
import { TransportView } from './components/TransportView'
import { dict, type Lang } from './i18n'

type Course = 'intro' | 'advanced'
type IntroMethod = 'simplex' | 'graphical' | 'transport'
type AdvMethod = 'cpm' | 'assignment' | 'bb' | 'game'

export default function App() {
  const [lang, setLang] = useState<Lang>('hr')
  const [useFractions, setUseFractions] = useState(true)
  const [course, setCourse] = useState<Course>('intro')
  const [method, setMethod] = useState<IntroMethod>('simplex')
  const [advMethod, setAdvMethod] = useState<AdvMethod>('cpm')
  const t = dict[lang]

  return (
    <div className="min-h-screen bg-paper-grid text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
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

          <div className="flex items-center gap-2.5">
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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl bg-white p-1 shadow-xs ring-1 ring-slate-200">
            <button
              onClick={() => setCourse('intro')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                course === 'intro'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              {t.introCourse}
            </button>
            <button
              onClick={() => setCourse('advanced')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                course === 'advanced'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <GitBranch className="h-4 w-4" />
              {t.advCourse}
            </button>
          </div>

          {course === 'intro' && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <button
                onClick={() => setMethod('simplex')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  method === 'simplex'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                {t.simplex}
              </button>
              <button
                onClick={() => setMethod('graphical')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  method === 'graphical'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                <LineChart className="h-3.5 w-3.5" />
                {t.graphical}
              </button>
              <button
                onClick={() => setMethod('transport')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  method === 'transport'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                <Truck className="h-3.5 w-3.5" />
                {t.transport}
              </button>
            </div>
          )}
        </div>

        {course === 'intro' ? (
          method === 'simplex' ? (
            <SimplexView lang={lang} useFractions={useFractions} />
          ) : method === 'transport' ? (
            <TransportView lang={lang} useFractions={useFractions} />
          ) : (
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
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <button
                onClick={() => setAdvMethod('cpm')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  advMethod === 'cpm'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                CPM / PERT
              </button>
              <button
                onClick={() => setAdvMethod('assignment')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  advMethod === 'assignment'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                {lang === 'hr' ? 'Mađarska metoda' : 'Hungarian Method'}
              </button>
              <button
                onClick={() => setAdvMethod('bb')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  advMethod === 'bb'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                Branch & Bound
              </button>
              <button
                onClick={() => setAdvMethod('game')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  advMethod === 'game'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {lang === 'hr' ? 'Teorija igara' : 'Game Theory'}
              </button>
            </div>
            {advMethod === 'cpm' ? (
              <CpmView lang={lang} useFractions={useFractions} />
            ) : advMethod === 'assignment' ? (
              <AssignmentView lang={lang} useFractions={useFractions} />
            ) : advMethod === 'bb' ? (
              <BranchAndBoundView lang={lang} useFractions={useFractions} />
            ) : (
              <GameTheoryView lang={lang} useFractions={useFractions} />
            )}
          </div>
        )}
      </main>
    </div>
  )
}
