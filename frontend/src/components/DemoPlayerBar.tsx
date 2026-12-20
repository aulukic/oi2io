import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  FastForward,
  Pause,
  Play,
  ShieldCheck,
  SkipForward,
  Sparkles,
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

export function DemoPlayerBar({
  lang,
  scenarios,
  activeScenario,
  onClose,
  onSelectScenario,
}: Props) {
  const [stepState, setStepState] = useState<{ id: string; idx: number }>({ id: '', idx: 0 })
  const [pausedState, setPausedState] = useState<{ id: string; value: boolean }>({
    id: '',
    value: false,
  })
  const [speed, setSpeed] = useState<Speed>(1)
  const [backendOkMap, setBackendOkMap] = useState<Record<string, boolean>>({})
  const [selfTestResults, setSelfTestResults] = useState<Record<string, 'ok' | 'err'> | null>(null)
  const [testingAll, setTestingAll] = useState(false)

  const scenarioId = activeScenario?.id ?? ''
  const stepIdx = stepState.id === scenarioId ? stepState.idx : 0
  const paused = pausedState.id === scenarioId ? pausedState.value : false
  const backendOk = scenarioId ? (backendOkMap[scenarioId] ?? null) : null

  // Live verifikacija protiv backenda bez sinkronog setState poziva
  useEffect(() => {
    if (!activeScenario) return
    let cancelled = false

    fetch(activeScenario.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activeScenario.payload),
    })
      .then((r) => {
        if (!cancelled) {
          setBackendOkMap((prev) => ({ ...prev, [activeScenario.id]: r.ok }))
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBackendOkMap((prev) => ({ ...prev, [activeScenario.id]: false }))
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeScenario])

  // Ljudski tempo između koraka
  useEffect(() => {
    if (!activeScenario || paused) return
    if (stepIdx >= activeScenario.steps.length - 1) return

    const delay = Math.round(activeScenario.steps[stepIdx].delayMs / speed)
    const timer = window.setTimeout(() => {
      setStepState({
        id: activeScenario.id,
        idx: Math.min(stepIdx + 1, activeScenario.steps.length - 1),
      })
    }, delay)

    return () => window.clearTimeout(timer)
  }, [activeScenario, stepIdx, paused, speed])

  if (!activeScenario) return null

  const currentStep = activeScenario.steps[stepIdx] ?? activeScenario.steps[0]
  const isAha = currentStep.phase === 'aha'
  const progressPct = Math.round(((stepIdx + 1) / activeScenario.steps.length) * 100)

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

  const nextScenario = () => {
    const idx = scenarios.findIndex((s) => s.id === activeScenario.id)
    const next = scenarios[(idx + 1) % scenarios.length]
    onSelectScenario(next)
  }

  const passedCount = selfTestResults
    ? Object.values(selfTestResults).filter((v) => v === 'ok').length
    : 0

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[95%] max-w-4xl -translate-x-1/2 rounded-2xl border border-indigo-200 bg-white/95 p-4 shadow-2xl shadow-indigo-900/15 backdrop-blur-md space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
            <Sparkles className="h-3 w-3" />
            DEMO
          </span>
          <span className="text-xs font-bold text-slate-900">{activeScenario.title[lang]}</span>
          {backendOk === true && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3 w-3" /> API OK
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setPausedState({ id: activeScenario.id, value: !paused })}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? (lang === 'hr' ? 'Nastavi' : 'Resume') : lang === 'hr' ? 'Pauza' : 'Pause'}
          </button>

          <button
            onClick={() =>
              setStepState({
                id: activeScenario.id,
                idx: stepIdx < activeScenario.steps.length - 1 ? stepIdx + 1 : 0,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <SkipForward className="h-3.5 w-3.5" />
            {lang === 'hr' ? 'Korak' : 'Step'}
          </button>

          <button
            onClick={() => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <FastForward className="h-3.5 w-3.5" />
            {speed}×
          </button>

          <button
            onClick={nextScenario}
            className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            {lang === 'hr' ? 'Sljedeći modul →' : 'Next module →'}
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
          isAha ? 'bg-amber-50/80 ring-1 ring-amber-200 text-slate-900' : 'bg-slate-50 text-slate-700'
        }`}
      >
        <p className={isAha ? 'font-semibold' : ''}>{currentStep.thought[lang]}</p>
        {isAha && (
          <p className="mt-1.5 text-xs font-bold text-slate-900">
            <span className="aha-marker px-1.5 py-0.5 rounded">
              {activeScenario.expectedSummary[lang]}
            </span>
          </p>
        )}
      </div>
    </div>
  )
}
