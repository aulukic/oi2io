import { useEffect, useRef, useState } from 'react'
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
    delayMs: 5500,
    title: { hr: '1/3 · Zaglavlje i postavke prikaza', en: '1/3 · Header & Display Controls' },
    thought: {
      hr: 'U gornjem desnom kutu birate egzaktni prikaz razlomaka (KaTeX) ili decimala, izvoz (PDF/TeX/MD) te jezik (HR / EN).',
      en: 'In the top right, toggle exact fractions (KaTeX) vs. decimals, export (PDF/TeX/MD), and language (HR / EN).',
    },
  },
  {
    selector: '[data-tour="course-nav"]',
    delayMs: 5800,
    title: { hr: '2/3 · Kolegiji i 7 metoda', en: '2/3 · Courses & 7 Methods' },
    thought: {
      hr: 'Uvod u OI (Simpleks, Grafička, Transport) i Napredna OI (CPM/PERT, Mađarska, Branch & Bound, Teorija igara).',
      en: 'Intro to OR (Simplex, Graphical, Transport) and Advanced OR (CPM/PERT, Hungarian, Branch & Bound, Game Theory).',
    },
  },
  {
    selector: '[data-tour="problem-box"]',
    delayMs: 5500,
    title: { hr: '3/3 · Rješavanje na papiru (7/7)', en: '3/3 · Paper-Style Solving (7/7)' },
    thought: {
      hr: 'Krećemo s potpunim hands-free rješavanjem svih 7 modula — korak po korak, tempom studenta na papiru!',
      en: 'Starting full hands-free solving across all 7 modules — step by step, at a student-on-paper pace!',
    },
  },
]

function clearPaperHighlights() {
  document.querySelectorAll('.paper-step-active, .paper-step-dimmed').forEach((el) => {
    el.classList.remove('paper-step-active', 'paper-step-dimmed')
  })
}

function getAllSheets(): HTMLElement[] {
  const mainEl = document.querySelector('main')
  return mainEl ? Array.from(mainEl.querySelectorAll<HTMLElement>('.paper-sheet')) : []
}

function getResultSheets(baselineCount: number): HTMLElement[] {
  const all = getAllSheets()
  if (all.length > baselineCount) return all.slice(baselineCount)
  return all.length > 1 ? all.slice(1) : all
}

function clickSolveAndWait(onReady: (count: number) => void, attempt = 0) {
  const mainEl = document.querySelector('main')
  if (!mainEl) return

  const primaryBtn = mainEl.querySelector<HTMLButtonElement>(
    'button[class*="from-indigo-600"]:not(:disabled)',
  )
  const fallbackBtn = Array.from(mainEl.querySelectorAll('button')).find(
    (b) =>
      /riješi|solve|izračunaj|pokreni|nacrtaj|compute|run/i.test(b.textContent ?? '') &&
      !b.disabled,
  )
  const solveBtn = primaryBtn ?? fallbackBtn

  if (!solveBtn) {
    if (attempt < 15) window.setTimeout(() => clickSolveAndWait(onReady, attempt + 1), 250)
    return
  }

  const baselineCount = getAllSheets().length
  solveBtn.click()

  let polls = 0
  const poll = () => {
    polls += 1
    const all = getAllSheets()
    if (all.length > baselineCount || polls >= 20) {
      onReady(getResultSheets(baselineCount).length)
    } else {
      window.setTimeout(poll, 250)
    }
  }
  window.setTimeout(poll, 350)
}

export function DemoPlayerBar({
  lang,
  scenarios,
  activeScenario,
  onClose,
  onSelectScenario,
}: Props) {
  const [phase, setPhase] = useState<'tour' | 'solve' | 'done'>('tour')
  const [tourIdx, setTourIdx] = useState(0)
  const [sheetState, setSheetState] = useState<{
    id: string
    idx: number
    count: number
    baseline: number
  }>({ id: '', idx: -1, count: 0, baseline: 1 })
  const [paused, setPaused] = useState(false)
  const [autoAdvance, setAutoAdvance] = useState(true)
  const [speed, setSpeed] = useState<Speed>(1)
  const [selfTestResults, setSelfTestResults] = useState<Record<string, 'ok' | 'err'> | null>(null)
  const [testingAll, setTestingAll] = useState(false)
  const solvedScenarioRef = useRef<string>('')

  const scenarioId = activeScenario?.id ?? ''
  const sheetIdx = sheetState.id === scenarioId ? sheetState.idx : -1
  const sheetCount = sheetState.id === scenarioId ? sheetState.count : 0
  const sheetBaseline = sheetState.id === scenarioId ? sheetState.baseline : 1

  useEffect(() => {
    clearPaperHighlights()
    if (!activeScenario) return
    solvedScenarioRef.current = ''
    if (phase === 'solve') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [scenarioId, activeScenario, phase])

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

  useEffect(() => {
    if (!activeScenario || phase !== 'solve') return
    clearPaperHighlights()
    if (sheetIdx < 0) return

    const sheets = getResultSheets(sheetBaseline)
    if (sheets.length === 0) return

    const safeIdx = Math.min(sheetIdx, sheets.length - 1)
    sheets.forEach((el, i) => {
      if (i === safeIdx) {
        el.classList.add('paper-step-active')
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      } else {
        el.classList.add('paper-step-dimmed')
      }
    })

    return () => clearPaperHighlights()
  }, [activeScenario, phase, sheetIdx, sheetCount, sheetBaseline])

  useEffect(() => {
    if (!activeScenario || paused || phase === 'done') return

    if (phase === 'tour') {
      const delay = Math.round(TOUR_STEPS[tourIdx].delayMs / speed)
      const timer = window.setTimeout(() => {
        if (tourIdx < TOUR_STEPS.length - 1) {
          setTourIdx((prev) => prev + 1)
        } else {
          setPhase('solve')
          setSheetState({ id: activeScenario.id, idx: -1, count: 0, baseline: getAllSheets().length })
        }
      }, delay)
      return () => window.clearTimeout(timer)
    }

    if (sheetIdx === -1) {
      const readDelay = Math.round((activeScenario.steps[0]?.delayMs ?? 5500) / speed)
      const timer = window.setTimeout(() => {
        if (solvedScenarioRef.current !== activeScenario.id) {
          solvedScenarioRef.current = activeScenario.id
          const baseline = getAllSheets().length
          clickSolveAndWait((count) => {
            setSheetState({ id: activeScenario.id, idx: 0, count, baseline })
          })
        }
      }, readDelay)
      return () => window.clearTimeout(timer)
    }

    const totalSheets = Math.max(sheetCount, 1)
    const isLastSheet = sheetIdx >= totalSheets - 1
    // Ljudski tempo za OBS: ~5s po tablici/koraku, ~7s za završni rezultat
    const baseMs = isLastSheet ? 7000 : 5000
    const delay = Math.round(baseMs / speed)

    const timer = window.setTimeout(() => {
      if (!isLastSheet) {
        setSheetState({ id: activeScenario.id, idx: sheetIdx + 1, count: sheetCount, baseline: sheetBaseline })
      } else if (autoAdvance) {
        const curIdx = scenarios.findIndex((s) => s.id === activeScenario.id)
        if (curIdx >= 0 && curIdx < scenarios.length - 1) {
          const next = scenarios[curIdx + 1]
          onSelectScenario(next)
          setSheetState({ id: next.id, idx: -1, count: 0, baseline: 1 })
        } else {
          clearPaperHighlights()
          setPhase('done')
        }
      }
    }, delay)

    return () => window.clearTimeout(timer)
  }, [
    activeScenario,
    phase,
    tourIdx,
    sheetIdx,
    sheetCount,
    sheetBaseline,
    paused,
    speed,
    autoAdvance,
    scenarios,
    onSelectScenario,
  ])

  if (!activeScenario) return null

  const scenarioPos = scenarios.findIndex((s) => s.id === activeScenario.id) + 1
  const currentTour = TOUR_STEPS[tourIdx]

  const mappedStepIdx =
    sheetIdx < 0
      ? 0
      : sheetCount <= 1
        ? activeScenario.steps.length - 1
        : Math.min(
            activeScenario.steps.length - 1,
            Math.round((sheetIdx / Math.max(sheetCount - 1, 1)) * (activeScenario.steps.length - 1)),
          )
  const currentStep = activeScenario.steps[mappedStepIdx] ?? activeScenario.steps[0]
  const isFinalStep = phase === 'solve' && sheetIdx >= Math.max(sheetCount - 1, 0) && sheetCount > 0

  const progressPct =
    phase === 'tour'
      ? Math.round(((tourIdx + 1) / TOUR_STEPS.length) * 100)
      : phase === 'done'
        ? 100
        : sheetIdx < 0
          ? 12
          : Math.round(((sheetIdx + 1) / Math.max(sheetCount, 1)) * 100)

  const handleManualNext = () => {
    if (phase === 'tour') {
      if (tourIdx < TOUR_STEPS.length - 1) setTourIdx(tourIdx + 1)
      else {
        setPhase('solve')
        setSheetState({ id: activeScenario.id, idx: -1, count: 0, baseline: getAllSheets().length })
      }
      return
    }
    if (phase === 'done') {
      setPhase('tour')
      setTourIdx(0)
      onSelectScenario(scenarios[0])
      setSheetState({ id: scenarios[0].id, idx: -1, count: 0, baseline: 1 })
      return
    }
    if (sheetIdx < 0) {
      solvedScenarioRef.current = activeScenario.id
      const baseline = getAllSheets().length
      clickSolveAndWait((count) => {
        setSheetState({ id: activeScenario.id, idx: 0, count, baseline })
      })
    } else if (sheetIdx < sheetCount - 1) {
      setSheetState({ id: activeScenario.id, idx: sheetIdx + 1, count: sheetCount, baseline: sheetBaseline })
    } else {
      const next = scenarios[scenarioPos % scenarios.length]
      onSelectScenario(next)
      setSheetState({ id: next.id, idx: -1, count: 0, baseline: 1 })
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
                : `${activeScenario.title[lang]}${
                    sheetCount > 0 && sheetIdx >= 0
                      ? ` · ${lang === 'hr' ? 'Korak' : 'Step'} ${sheetIdx + 1}/${sheetCount}`
                      : ''
                  }`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setAutoAdvance((a) => !a)}
            title="OBS Hands-Free Auto-Play"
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
            onClick={() => {
              clearPaperHighlights()
              onClose()
            }}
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
                ? 'Svih 7 modula je uspješno riješeno korak-po-korak. Klikni „Dalje“ za ponovni prikaz.'
                : 'All 7 modules have been solved step-by-step. Click "Next" to replay.'}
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
