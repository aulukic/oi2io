import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Minus, Play, Plus, Sparkles } from 'lucide-react'
import { dict, type Lang } from '../i18n'
import type { CpmMode, CpmResponse } from '../types/cpm'
import type { FormattedNumber } from '../types/simplex'
import { MathTex } from './MathTex'

interface Props {
  lang: Lang
  useFractions: boolean
}

interface RowInput {
  id: string
  predecessors: string
  duration: string
  optimistic: string
  most_likely: string
  pessimistic: string
}

const PRESET_CPM: RowInput[] = [
  { id: 'A', predecessors: '', duration: '3', optimistic: '1', most_likely: '3', pessimistic: '5' },
  { id: 'B', predecessors: 'A', duration: '4', optimistic: '2', most_likely: '4', pessimistic: '6' },
  { id: 'C', predecessors: 'A', duration: '2', optimistic: '1', most_likely: '2', pessimistic: '3' },
  { id: 'D', predecessors: 'B, C', duration: '5', optimistic: '3', most_likely: '5', pessimistic: '7' },
]

const PRESET_PERT: RowInput[] = [
  { id: 'A', predecessors: '', duration: '4', optimistic: '1', most_likely: '4', pessimistic: '7' },
  { id: 'B', predecessors: 'A', duration: '5', optimistic: '2', most_likely: '5', pessimistic: '8' },
  { id: 'C', predecessors: 'A', duration: '3', optimistic: '1', most_likely: '3', pessimistic: '5' },
  { id: 'D', predecessors: 'B, C', duration: '4', optimistic: '2', most_likely: '4', pessimistic: '6' },
]

export function CpmView({ lang, useFractions }: Props) {
  const t = dict[lang]
  const [mode, setMode] = useState<CpmMode>('cpm')
  const [rows, setRows] = useState<RowInput[]>(PRESET_CPM)
  const [targetTime, setTargetTime] = useState<string>('14')
  const [result, setResult] = useState<CpmResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const addRow = () => {
    if (rows.length >= 20) return
    const nextLetter = String.fromCharCode(65 + rows.length)
    setRows([
      ...rows,
      { id: nextLetter, predecessors: '', duration: '1', optimistic: '1', most_likely: '2', pessimistic: '3' },
    ])
  }

  const removeRow = () => {
    if (rows.length <= 1) return
    setRows(rows.slice(0, -1))
  }

  const updateRow = (idx: number, field: keyof RowInput, val: string) => {
    setRows(rows.map((r, i) => (i === idx ? { ...r, [field]: val } : r)))
  }

  const loadPreset = (m: CpmMode) => {
    setMode(m)
    setRows(m === 'cpm' ? PRESET_CPM : PRESET_PERT)
    setTargetTime(m === 'pert' ? '14' : '')
    setResult(null)
    setError(null)
  }

  const solve = async () => {
    setLoading(true)
    setError(null)
    try {
      const payload = {
        mode,
        target_time: mode === 'pert' && targetTime.trim() ? targetTime.trim() : null,
        activities: rows.map((r) => ({
          id: r.id.trim(),
          predecessors: r.predecessors
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean),
          duration: mode === 'cpm' ? r.duration : null,
          optimistic: mode === 'pert' ? r.optimistic : null,
          most_likely: mode === 'pert' ? r.most_likely : null,
          pessimistic: mode === 'pert' ? r.pessimistic : null,
        })),
      }
      const res = await fetch('/api/cpm/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: 'Server error' }))
        throw new Error(errData.detail || 'Error solving CPM/PERT')
      }
      setResult((await res.json()) as CpmResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const renderNum = (n: FormattedNumber) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>
  const totalDurNum = result ? Number(result.project_duration.decimal) || 1 : 1

  return (
    <div className="space-y-8">
      <div className="paper-sheet rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadPreset('cpm')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'cpm'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              CPM
            </button>
            <button
              onClick={() => loadPreset('pert')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'pert'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              PERT (a, m, b)
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {mode === 'pert' && (
              <label className="flex items-center gap-1.5 text-slate-600">
                <span>{lang === 'hr' ? 'Rok T:' : 'Target T:'}</span>
                <input
                  value={targetTime}
                  onChange={(e) => setTargetTime(e.target.value)}
                  className="w-16 rounded-lg border border-indigo-200 bg-indigo-50/50 px-2 py-1 text-center font-semibold text-indigo-900"
                />
              </label>
            )}
            <button onClick={addRow} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Aktivnost' : 'Activity'}
            </button>
            <button onClick={removeRow} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-2 py-2">ID</th>
                <th className="px-2 py-2">{lang === 'hr' ? 'Prethodnici (npr. A, B)' : 'Predecessors (e.g. A, B)'}</th>
                {mode === 'cpm' ? (
                  <th className="px-2 py-2">{lang === 'hr' ? 'Trajanje (t)' : 'Duration (t)'}</th>
                ) : (
                  <>
                    <th className="px-2 py-2">a (opt)</th>
                    <th className="px-2 py-2">m (najv.)</th>
                    <th className="px-2 py-2">b (pes)</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-2 py-1.5">
                    <input
                      value={row.id}
                      onChange={(e) => updateRow(idx, 'id', e.target.value)}
                      className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-bold text-indigo-700"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      value={row.predecessors}
                      onChange={(e) => updateRow(idx, 'predecessors', e.target.value)}
                      placeholder="—"
                      className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm"
                    />
                  </td>
                  {mode === 'cpm' ? (
                    <td className="px-2 py-1.5">
                      <input
                        value={row.duration}
                        onChange={(e) => updateRow(idx, 'duration', e.target.value)}
                        className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm"
                      />
                    </td>
                  ) : (
                    <>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.optimistic}
                          onChange={(e) => updateRow(idx, 'optimistic', e.target.value)}
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.most_likely}
                          onChange={(e) => updateRow(idx, 'most_likely', e.target.value)}
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          value={row.pessimistic}
                          onChange={(e) => updateRow(idx, 'pessimistic', e.target.value)}
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm"
                        />
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          onClick={solve}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50"
        >
          <Play className="h-4 w-4 fill-current" />
          {loading ? t.solving : lang === 'hr' ? 'Izračunaj kritični put' : 'Compute Critical Path'}
        </button>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-6">
          <div className="paper-sheet rounded-2xl border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/60 p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <CheckCircle2 className="h-5 w-5 text-indigo-600" />
                <span>
                  {lang === 'hr' ? 'Trajanje projekta' : 'Project Duration'}:{' '}
                  <span className="text-indigo-700">{renderNum(result.project_duration)}</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.critical_paths.map((path, i) => (
                  <span
                    key={i}
                    className="rounded-xl bg-rose-600 px-3.5 py-1 text-xs font-bold text-white shadow-xs"
                  >
                    {path.join(' → ')}
                  </span>
                ))}
              </div>
            </div>

            {result.mode === 'pert' && result.critical_path_variance && (
              <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700">
                <span>
                  <MathTex tex="\sigma_{CP}^2 =" /> {renderNum(result.critical_path_variance)}
                </span>
                <span>
                  <MathTex tex="\sigma_{CP} \approx" /> {result.critical_path_std?.toFixed(4)}
                </span>
                {result.target_time && result.target_probability !== null && (
                  <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-900">
                    P(T ≤ {result.target_time.decimal}) = {(result.target_probability * 100).toFixed(2)}%
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Gantt / Vremenska traka */}
          <div className="paper-sheet rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">
              {lang === 'hr' ? 'Ganttov dijagram i kritični put' : 'Gantt Chart & Critical Path'}
            </h3>
            <div className="space-y-2">
              {result.activities.map((a) => {
                const leftPct = (Number(a.es.decimal) / totalDurNum) * 100
                const widthPct = Math.max(2, (Number(a.duration.decimal) / totalDurNum) * 100)
                const floatPct = (Number(a.total_float.decimal) / totalDurNum) * 100
                return (
                  <div key={a.id} className="flex items-center gap-3 text-xs">
                    <span className={`w-10 font-bold ${a.is_critical ? 'text-rose-600' : 'text-slate-700'}`}>
                      {a.id}
                    </span>
                    <div className="relative h-6 flex-1 rounded-lg bg-slate-100 overflow-hidden">
                      {floatPct > 0 && (
                        <div
                          className="absolute top-1.5 bottom-1.5 rounded bg-slate-300/70"
                          style={{ left: `${leftPct + widthPct}%`, width: `${floatPct}%` }}
                        />
                      )}
                      <div
                        className={`absolute top-0.5 bottom-0.5 flex items-center justify-center rounded-md px-1.5 text-[11px] font-semibold text-white ${
                          a.is_critical ? 'bg-rose-600' : 'bg-indigo-600'
                        }`}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      >
                        {a.duration.decimal}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Tablica ES/EF/LS/LF/TF/FF */}
          <div className="paper-sheet rounded-2xl overflow-hidden">
            <div className="overflow-x-auto p-4">
              <table className="w-full border-collapse text-center text-sm">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-xs uppercase text-slate-500">
                    <th className="px-2 py-2">ID</th>
                    <th className="px-2 py-2">t</th>
                    {result.mode === 'pert' && <th className="px-2 py-2">σ²</th>}
                    <th className="px-2 py-2">ES</th>
                    <th className="px-2 py-2">EF</th>
                    <th className="px-2 py-2">LS</th>
                    <th className="px-2 py-2">LF</th>
                    <th className="px-2 py-2">TF</th>
                    <th className="px-2 py-2">FF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.activities.map((a) => (
                    <tr
                      key={a.id}
                      className={a.is_critical ? 'bg-rose-50/80 font-semibold text-rose-950' : 'text-slate-700'}
                    >
                      <td className="px-2 py-2 font-bold">
                        {a.id} {a.is_critical && '★'}
                      </td>
                      <td className="px-2 py-2">{renderNum(a.duration)}</td>
                      {result.mode === 'pert' && (
                        <td className="px-2 py-2">{a.variance ? renderNum(a.variance) : '—'}</td>
                      )}
                      <td className="px-2 py-2">{renderNum(a.es)}</td>
                      <td className="px-2 py-2">{renderNum(a.ef)}</td>
                      <td className="px-2 py-2">{renderNum(a.ls)}</td>
                      <td className="px-2 py-2">{renderNum(a.lf)}</td>
                      <td className="px-2 py-2">{renderNum(a.total_float)}</td>
                      <td className="px-2 py-2">{renderNum(a.free_float)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
