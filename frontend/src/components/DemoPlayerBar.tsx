import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  FastForward,
  Pause,
  Play,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import type { Lang } from '../i18n'
import type { DemoScenario } from '../types/demo'

interface Props {
  lang: Lang
  scenarios: DemoScenario[]
  activeScenario: DemoScenario | null
  onClose: () => void
  onSelectScenario: (scenario: DemoScenario) => void
}

type Speed = 0.5 | 1 | 2

interface TourStep {
  selector: string
  delayMs: number
  title: { hr: string; en: string }
  thought: { hr: string; en: string }
}

const TOUR_STEPS: TourStep[] = [
  {
    selector: '[data-tour="header-controls"]',
    delayMs: 3200,
    title: { hr: '1/3 · Zaglavlje i postavke prikaza', en: '1/3 · Header & Display Controls' },
    thought: {
      hr: 'U gornjem desnom kutu birate egzaktni prikaz razlomaka (KaTeX) ili decimala te jezik sučelja (HR / EN).',
      en: 'In the top right, toggle exact fractions (KaTeX) vs. decimals and switch interface language (HR / EN).',
    },
  },
  {
    selector: '[data-tour="course-nav"]',
    delayMs: 3500,
    title: { hr: '2/3 · Kolegiji i 7 metoda', en: '2/3 · Courses & 7 Methods' },
    thought: {
      hr: 'Aplikacija je podijeljena na Uvod u OI (Simpleks, Grafička, Transport) i Naprednu OI (CPM/PERT, Mađarska, Branch & Bound, Teorija igara).',
      en: 'Organized into Intro to OR (Simplex, Graphical, Transport) and Advanced OR (CPM/PERT, Hungarian, Branch & Bound, Game Theory).',
    },
  },
  {
    selector: '[data-tour="problem-box"]',
    delayMs: 3200,
    title: { hr: '3/3 · Uredljivi okvir zadatka', en: '3/3 · Editable Problem Statement' },
    thought: {
      hr: 'Ovdje možete upisati ili zalijepiti tekst vlastitog zadatka. Krećemo s automatskim rješavanjem svih 7 modula!',
      en: 'Paste or edit your own assignment text here. Now starting automatic solving across all 7 modules!',
    },
  },
]

function triggerSolveButton() {
  const mainEl = document.querySelector('main')
  if (!mainEl) return
  const buttons = Array.from(mainEl.querySelectorAll('button'))
  const solveBtn = buttons.find((b) =>
    /riješi|solve/i.test(b.textContent ?? '') && !b.disabled,
  )
  if (solveBtn) {
    solveBtn.click()
    window.setTimeout(() => {
      window.scrollBy({ top: 320, behavior: 'smooth' })
    }, 550)
  }
}

export function DemoPlayerBar({
  lang,
  scenarios,
  activeScenario,
  onClose,
  onSelectScenario,
}: Props) {
  // phase: 'tour' (uvodni obilazak) | 'solve' (rješavanje modula) | 'done'
  const [phase, setPhase] = useState<'tour' | 'solve' | 'done'>('tour')
  const [tourIdx, setTourIdx] = useState(0)
  const [stepState, setStepState] = useState<{ id: string; idx: number }>({ id: '', idx: 0 })
  const [paused, setPaused] = useState(false)
  const [autoAdvance, setAutoAdvance] = useState(true)
  const [speed, setSpeed] = useState<Speed>(1)
  const [selfTestResults, setSelfTestResults] = useState<Record<string, 'ok' | 'err'> | null>(null)
  const [testingAll, setTestingAll] = useState(false)

  const scenarioId = activeScenario?.id ?? ''
  const stepIdx = stepState.id === scenarioId ? stepState.idx : 0

  // Vizualno isticanje elemenata tijekom uvodnog obilaska
  useEffect(() => {
    if (!activeScenario || phase !== 'tour') return
    const currentTour = TOUR_STEPS[tourIdx]
    const el = document.querySelector(currentTour.selector)
    if (el) {
      el.classList.add('tour-highlight')
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    return () => {
      if (el) el.classList.remove('tour-highlight')
    }
  }, [activeScenario, phase, tourIdx])

  // Automatski klik na gumb "Riješi" kad uđemo u korak 1 svakog modula
  useEffect(() => {
    if (!activeScenario || phase !== 'solve') return
    if (stepIdx === 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (stepIdx === 1) {
      triggerSolveButton()
    }
  }, [activeScenario, phase, stepIdx])

  // Glavni tajmer za ljudski tempo (obilazak + automatski prijelaz između modula)
  useEffect(() => {
    if (!activeScenario || paused || phase === 'done') return

    if (phase === 'tour') {
      const delay = Math.round(TOUR_STEPS[tourIdx].delayMs / speed)
      const timer = window.setTimeout(() => {
        if (tourIdx < TOUR_STEPS.length - 1) {
          setTourIdx((prev) => prev + 1)
        } else {
          setPhase('solve')
          setStepState({ id: activeScenario.id, idx: 0 })
        }
      }, delay)
      return () => window.clearTimeout(timer)
    }

    const currentStep = activeScenario.steps[stepIdx]
    const delay = Math.round((currentStep?.delayMs ?? 2000) / speed)
    const timer = window.setTimeout(() => {
      if (stepIdx < activeScenario.steps.length - 1) {
        setStepState({ id: activeScenario.id, idx: stepIdx + 1 })
      } else if (autoAdvance) {
        const curIdx = scenarios.findIndex((s) => s.id === activeScenario.id)
        if (curIdx >= 0 && curIdx < scenarios.length - 1) {
          const next = scenarios[curIdx + 1]
          onSelectScenario(next)
          setStepState({ id: next.id, idx: 0 })
        } else {
          setPhase('done')
        }
      }
    }, delay)

    return () => window.clearTimeout(timer)
  }, [activeScenario, phase, tourIdx, stepIdx, paused, speed, autoAdvance, scenarios, onSelectScenario])

  if (!activeScenario) return null

  const scenarioPos = scenarios.findIndex((s) => s.id === activeScenario.id) + 1
  const currentTour = TOUR_STEPS[tourIdx]
  const currentStep = activeScenario.steps[stepIdx] ?? activeScenario.steps[0]
  const isFinalStep = phase === 'solve' && stepIdx === activeScenario.steps.length - 1

  const progressPct =
    phase === 'tour'
      ? Math.round(((tourIdx + 1) / TOUR_STEPS.length) * 100)
      : phase === 'done'
        ? 100
        : Math.round(((stepIdx + 1) / activeScenario.steps.length) * 100)

  const handleManualNext = () => {
    if (phase === 'tour') {
      if (tourIdx < TOUR_STEPS.length - 1) {
        setTourIdx(tourIdx + 1)
      } else {
        setPhase('solve')
        setStepState({ id: activeScenario.id, idx: 0 })
      }
      return
    }
    if (phase === 'done') {
      setPhase('tour')
      setTourIdx(0)
      onSelectScenario(scenarios[0])
      return
    }
    if (stepIdx < activeScenario.steps.length - 1) {
      setStepState({ id: activeScenario.id, idx: stepIdx + 1 })
    } else {
      const next = scenarios[scenarioPos % scenarios.length]
      onSelectScenario(next)
      setStepState({ id: next.id, idx: 0 })
    }
  }

  const runSelfTestAll = async () => {
    setTestingAll(true)
    const results: Record<string, 'ok' | 'err'> = {}
    for (const sc of scenarios) {
      try {
        const res = await fetch(sc.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sc.payload),
        })
        results[sc.id] = res.ok ? 'ok' : 'err'
      } catch {
        results[sc.id] = 'err'
      }
    }
    setSelfTestResults(results)
    setTestingAll(false)
  }

  const passedCount = selfTestResults
    ? Object.values(selfTestResults).filter((v) => v === 'ok').length
    : 0

  return (
    <div className="no-print fixed bottom-4 left-1/2 z-40 w-[95%] max-w-4xl -translate-x-1/2 rounded-2xl border border-indigo-200 bg-white/95 p-4 shadow-2xl shadow-indigo-900/15 backdrop-blur-md space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
            <Sparkles className="h-3 w-3" />
            {phase === 'tour'
              ? lang === 'hr'
                ? 'OBILAZAK'
                : 'TOUR'
              : `DEMO ${scenarioPos}/${scenarios.length}`}
          </span>
          <span className="text-xs font-bold text-slate-900">
            {phase === 'tour'
              ? currentTour.title[lang]
              : phase === 'done'
                ? lang === 'hr'
                  ? 'Prezentacija završena (7/7 modula)'
                  : 'Presentation Complete (7/7 modules)'
                : activeScenario.title[lang]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setAutoAdvance((a) => !a)}
            title="OBS Auto-Play"
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              autoAdvance
                ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            {autoAdvance ? 'Auto' : 'Manual'}
          </button>

          <button
            onClick={() => setPaused((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? (lang === 'hr' ? 'Nastavi' : 'Resume') : lang === 'hr' ? 'Pauza' : 'Pause'}
          </button>

          <button
            onClick={handleManualNext}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <SkipForward className="h-3.5 w-3.5" />
            {lang === 'hr' ? 'Dalje' : 'Next'}
          </button>

          <button
            onClick={() => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <FastForward className="h-3.5 w-3.5" />
            {speed}×
          </button>

          <button
            onClick={runSelfTestAll}
            disabled={testingAll}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {testingAll
              ? '...'
              : selfTestResults
                ? `Self-Test ${passedCount}/${scenarios.length}`
                : 'Self-Test (7/7)'}
          </button>

          <button
            onClick={onClose}
            aria-label="Close demo"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div
        className={`rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
          isFinalStep || phase === 'done'
            ? 'bg-emerald-50/70 ring-1 ring-emerald-200 text-slate-900'
            : 'bg-slate-50 text-slate-700'
        }`}
      >
        {phase === 'tour' ? (
          <p>{currentTour.thought[lang]}</p>
        ) : phase === 'done' ? (
          <div className="flex items-center gap-2 font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {lang === 'hr'
                ? 'Svih 7 modula je uspješno prikazano i riješeno. Klikni „Dalje“ za ponovno pokretanje.'
                : 'All 7 modules have been showcased and solved. Click "Next" to replay.'}
            </span>
          </div>
        ) : (
          <>
            <p className={isFinalStep ? 'font-semibold' : ''}>{currentStep.thought[lang]}</p>
            {isFinalStep && (
              <p className="mt-1.5 text-xs font-bold text-slate-900">
                <span className="aha-marker px-1.5 py-0.5 rounded">
                  {activeScenario.expectedSummary[lang]}
                </span>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
