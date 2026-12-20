import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Minus, Play, Plus, Sparkles } from 'lucide-react'
import { dict, type Lang } from '../i18n'
import type { ConstraintOp, ObjectiveSense, SimplexResponse } from '../types/simplex'
import { DualAnalysisCard } from './DualAnalysisCard'
import { MathTex } from './MathTex'

interface Props {
  lang: Lang
  useFractions: boolean
}

function buildRowTex(coeffs: string[]): string {
  return coeffs
    .map((raw, j) => {
      const val = raw.trim() || '0'
      const term = `${val}x_{${j + 1}}`
      if (j === 0) return term
      return val.startsWith('-') ? ` ${term}` : ` + ${term}`
    })
    .join('')
}

function opToTex(op: ConstraintOp): string {
  if (op === '<=') return '\\le'
  if (op === '>=') return '\\ge'
  return '='
}

export function SimplexView({ lang, useFractions }: Props) {
  const t = dict[lang]
  const [sense, setSense] = useState<ObjectiveSense>('max')
  const [c, setC] = useState<string[]>(['3', '2'])
  const [aMatrix, setAMatrix] = useState<string[][]>([
    ['1', '1'],
    ['2', '1'],
  ])
  const [ops, setOps] = useState<ConstraintOp[]>(['<=', '<='])
  const [b, setB] = useState<string[]>(['4', '5'])
  const [result, setResult] = useState<SimplexResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const addVar = () => {
    if (c.length >= 10) return
    setC([...c, '0'])
    setAMatrix(aMatrix.map((row) => [...row, '0']))
  }

  const removeVar = () => {
    if (c.length <= 2) return
    setC(c.slice(0, -1))
    setAMatrix(aMatrix.map((row) => row.slice(0, -1)))
  }

  const addCon = () => {
    if (b.length >= 10) return
    setAMatrix([...aMatrix, Array(c.length).fill('0')])
    setOps([...ops, '<='])
    setB([...b, '0'])
  }

  const removeCon = () => {
    if (b.length <= 1) return
    setAMatrix(aMatrix.slice(0, -1))
    setOps(ops.slice(0, -1))
    setB(b.slice(0, -1))
  }

  const loadPreset = (type: 'std' | 'twoPhase') => {
    setResult(null)
    setError(null)
    if (type === 'std') {
      setSense('max')
      setC(['3', '2'])
      setAMatrix([['1', '1'], ['2', '1']])
      setOps(['<=', '<='])
      setB(['4', '5'])
    } else {
      setSense('min')
      setC(['2', '3'])
      setAMatrix([['1', '1'], ['1', '2']])
      setOps(['>=', '='])
      setB(['4', '6'])
    }
  }

  const solve = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/simplex/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sense, c, a_matrix: aMatrix, ops, b }),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: 'Server error' }))
        throw new Error(errData.detail || 'Error solving problem')
      }
      setResult((await res.json()) as SimplexResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const renderNum = (n: { latex: string; decimal: string }) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Input Card */}
        <div className="paper-sheet rounded-2xl p-6 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => loadPreset('std')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.presetStd}
              </button>
              <button
                onClick={() => loadPreset('twoPhase')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.presetTwoPhase}
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <button onClick={addVar} title={t.addVar} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
                <Plus className="h-3.5 w-3.5" /> Var
              </button>
              <button onClick={removeVar} title={t.removeVar} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button onClick={addCon} title={t.addCon} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
                <Plus className="h-3.5 w-3.5" /> Row
              </button>
              <button onClick={removeCon} title={t.removeCon} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
                <Minus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.objective}
            </label>
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50/80 p-3 ring-1 ring-slate-200/70">
              <select
                value={sense}
                onChange={(e) => setSense(e.target.value as ObjectiveSense)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-indigo-700 shadow-2xs focus:border-indigo-500 focus:outline-none"
              >
                <option value="max">MAX Z =</option>
                <option value="min">MIN Z =</option>
              </select>
              {c.map((val, j) => (
                <div key={j} className="flex items-center gap-1.5">
                  {j > 0 && <span className="text-slate-400 font-medium">+</span>}
                  <input
                    value={val}
                    onChange={(e) => setC(c.map((v, idx) => (idx === j ? e.target.value : v)))}
                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-sm font-medium shadow-2xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                  <MathTex tex={`x_{${j + 1}}`} className="text-sm text-slate-700" />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.constraints}
            </label>
            <div className="space-y-2">
              {aMatrix.map((row, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50/80 p-2.5 ring-1 ring-slate-200/70">
                  {row.map((val, j) => (
                    <div key={j} className="flex items-center gap-1.5">
                      {j > 0 && <span className="text-slate-400">+</span>}
                      <input
                        value={val}
                        onChange={(e) =>
                          setAMatrix(
                            aMatrix.map((r, ri) =>
                              ri === i ? r.map((v, ci) => (ci === j ? e.target.value : v)) : r,
                            ),
                          )
                        }
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm shadow-2xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                      />
                      <MathTex tex={`x_{${j + 1}}`} className="text-sm text-slate-600" />
                    </div>
                  ))}
                  <select
                    value={ops[i]}
                    onChange={(e) =>
                      setOps(ops.map((op, idx) => (idx === i ? (e.target.value as ConstraintOp) : op)))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="<=">≤</option>
                    <option value=">=">≥</option>
                    <option value="=">=</option>
                  </select>
                  <input
                    value={b[i]}
                    onChange={(e) => setB(b.map((v, idx) => (idx === i ? e.target.value : v)))}
                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm font-semibold shadow-2xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={solve}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-blue-500 active:scale-[0.99] disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            {loading ? t.solving : t.solve}
          </button>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right: Live Paper Preview */}
        <div className="paper-sheet rounded-2xl p-6 lg:col-span-5 flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/50">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {lang === 'hr' ? 'Matematički model (papir)' : 'Mathematical Model (Paper)'}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                LP
              </span>
            </div>
            <div className="space-y-3 py-2 text-base text-slate-800 overflow-x-auto">
              <div className="rounded-xl bg-indigo-50/60 px-4 py-3 ring-1 ring-indigo-100">
                <MathTex tex={`\\text{${sense.toUpperCase()}} \\; Z = ${buildRowTex(c)}`} />
              </div>
              <div className="space-y-2 pl-2 border-l-2 border-slate-200">
                {aMatrix.map((row, i) => (
                  <div key={i}>
                    <MathTex tex={`${buildRowTex(row)} ${opToTex(ops[i])} ${b[i] || '0'}`} />
                  </div>
                ))}
                <div className="pt-1 text-slate-500">
                  <MathTex tex={`${c.map((_, j) => `x_{${j + 1}}`).join(', ')} \\ge 0`} />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4 text-[11px] font-medium">
            <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-emerald-700 ring-1 ring-emerald-200">{t.entering}</span>
            <span className="rounded-md bg-rose-50 px-2.5 py-1 text-rose-700 ring-1 ring-rose-200">{t.leaving}</span>
            <span className="rounded-md bg-amber-100 px-2.5 py-1 text-amber-900 ring-1 ring-amber-300 font-semibold">{t.pivot}</span>
          </div>
        </div>
      </div>

      {/* Results & Step-by-Step Paper Sheets */}
      {result && (
        <div className="space-y-6">
          <div className="paper-sheet rounded-2xl border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/60 p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <CheckCircle2 className="h-5 w-5 text-indigo-600" />
                <span>
                  {t.status}: <span className="text-indigo-700">{t[result.status]}</span>
                </span>
              </div>
              {result.optimal_value && (
                <div className="rounded-xl bg-indigo-600 px-4 py-1.5 text-base font-bold text-white shadow-sm">
                  <MathTex tex="Z^* =" /> {renderNum(result.optimal_value)}
                </div>
              )}
            </div>

            {Object.keys(result.solution).length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-1">
                {Object.entries(result.solution).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded-xl bg-white px-3.5 py-1.5 text-sm font-medium text-slate-800 shadow-2xs ring-1 ring-slate-200"
                  >
                    <MathTex tex={`${k} =`} /> {renderNum(v)}
                  </span>
                ))}
              </div>
            )}

            {result.has_alternative_optima && (
              <p className="text-xs font-medium text-amber-700">{t.altOptima}</p>
            )}
            {result.is_degenerate && (
              <p className="text-xs font-medium text-slate-600">{t.degenerate}</p>
            )}
          </div>

          {result.dual && (
            <DualAnalysisCard dual={result.dual} lang={lang} useFractions={useFractions} />
          )}

          <div className="space-y-5">
            {result.steps.map((step, idx) => (
              <div key={idx} className="paper-sheet rounded-2xl overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-800">
                      {t.phase} {step.phase} · {t.iteration} {step.iteration}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {t[step.note_key as keyof typeof t] ?? step.note_key}
                  </span>
                </div>

                <div className="overflow-x-auto p-4">
                  <table className="w-full border-collapse text-center text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-3 py-2.5 font-semibold text-indigo-700">{t.basis}</th>
                        {step.var_names.map((vn, cIdx) => (
                          <th
                            key={vn}
                            className={`px-3 py-2.5 font-semibold ${
                              step.entering_col === cIdx
                                ? 'rounded-t-lg bg-emerald-100/80 text-emerald-900'
                                : ''
                            }`}
                          >
                            <MathTex tex={vn} />
                            {step.entering_col === cIdx && ' ↑'}
                          </th>
                        ))}
                        <th className="px-3 py-2.5 font-semibold text-slate-700">{t.rhs}</th>
                        <th className="px-3 py-2.5 font-semibold text-slate-400">{t.ratio}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {step.tableau.map((row, rIdx) => {
                        const isObjRow = rIdx === step.tableau.length - 1
                        const isLeaving = step.leaving_row === rIdx
                        return (
                          <tr
                            key={rIdx}
                            className={isObjRow ? 'border-t-2 border-slate-200 bg-slate-50/90 font-semibold' : ''}
                          >
                            <td
                              className={`px-3 py-2.5 font-semibold ${
                                isLeaving ? 'bg-rose-100/80 text-rose-900' : 'text-indigo-700'
                              }`}
                            >
                              {isObjRow ? <MathTex tex="Z" /> : <MathTex tex={step.basis[rIdx]} />}
                              {isLeaving && ' ←'}
                            </td>
                            {row.map((cell, cIdx) => {
                              const isEntering = step.entering_col === cIdx && cIdx < step.var_names.length
                              const isPivot = isLeaving && isEntering
                              let cls = 'text-slate-700'
                              if (isPivot)
                                cls = 'rounded-md bg-amber-200/90 font-bold text-amber-950 ring-2 ring-inset ring-amber-400'
                              else if (isLeaving) cls = 'bg-rose-50/80 text-rose-900'
                              else if (isEntering) cls = 'bg-emerald-50/80 text-emerald-900'
                              return (
                                <td key={cIdx} className={`px-3 py-2.5 ${cls}`}>
                                  {renderNum(cell)}
                                  {isPivot && ' ★'}
                                </td>
                              )
                            })}
                            <td className="px-3 py-2.5 text-slate-500">
                              {!isObjRow && step.ratios[rIdx] ? renderNum(step.ratios[rIdx]!) : '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
