import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Minus, Play, Plus, Sparkles } from 'lucide-react'
import { dict, type Lang } from '../i18n'
import type { GameTheoryResponse } from '../types/gameTheory'
import type { FormattedNumber } from '../types/simplex'
import { MathTex } from './MathTex'

interface Props {
  lang: Lang
  useFractions: boolean
}

export function GameTheoryView({ lang, useFractions }: Props) {
  const t = dict[lang]
  const [matrix, setMatrix] = useState<string[][]>([
    ['3', '1'],
    ['0', '4'],
    ['0', '1'],
  ])
  const [result, setResult] = useState<GameTheoryResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const addRow = () => {
    if (matrix.length >= 6) return
    setMatrix([...matrix, Array(matrix[0].length).fill('0')])
  }

  const removeRow = () => {
    if (matrix.length <= 2) return
    setMatrix(matrix.slice(0, -1))
  }

  const addCol = () => {
    if (matrix[0].length >= 6) return
    setMatrix(matrix.map((row) => [...row, '0']))
  }

  const removeCol = () => {
    if (matrix[0].length <= 2) return
    setMatrix(matrix.map((row) => row.slice(0, -1)))
  }

  const loadPreset = (kind: 'mixed' | 'saddle') => {
    setResult(null)
    setError(null)
    if (kind === 'mixed') {
      setMatrix([
        ['3', '1'],
        ['0', '4'],
        ['0', '1'],
      ])
    } else {
      setMatrix([
        ['3', '5', '2'],
        ['4', '6', '4'],
        ['1', '2', '7'],
      ])
    }
  }

  const solve = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/game-theory/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matrix }),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: 'Server error' }))
        throw new Error(errData.detail || 'Error solving game theory problem')
      }
      setResult((await res.json()) as GameTheoryResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const renderNum = (n: FormattedNumber) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>
  return (
    <div className="space-y-8">
      <div className="paper-sheet rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadPreset('mixed')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: Mješovite + dominacija' : 'Preset: Mixed + Dominance'}
            </button>
            <button
              onClick={() => loadPreset('saddle')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: Sedlasta točka (3×3)' : 'Preset: Saddle Point (3×3)'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button onClick={addRow} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Strategija I' : 'Row'}
            </button>
            <button onClick={removeRow} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button onClick={addCol} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Strategija II' : 'Col'}
            </button>
            <button onClick={removeCol} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-3 py-2">{lang === 'hr' ? 'Igrač I \\ Igrač II' : 'Player I \\ Player II'}</th>
                {matrix[0].map((_, j) => (
                  <th key={j} className="px-2 py-2">
                    <MathTex tex={`B_{${j + 1}}`} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.map((row, i) => (
                <tr key={i}>
                  <td className="px-3 py-2 font-semibold text-slate-700">
                    <MathTex tex={`A_{${i + 1}}`} />
                  </td>
                  {row.map((val, j) => (
                    <td key={j} className="px-2 py-1.5">
                      <input
                        value={val}
                        onChange={(e) =>
                          setMatrix(
                            matrix.map((r, ri) =>
                              ri === i ? r.map((v, ci) => (ci === j ? e.target.value : v)) : r,
                            ),
                          )
                        }
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
                      />
                    </td>
                  ))}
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
          {loading ? t.solving : lang === 'hr' ? 'Riješi matričnu igru' : 'Solve Matrix Game'}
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
          <div className="paper-sheet rounded-2xl border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/60 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <CheckCircle2 className="h-5 w-5 text-indigo-600" />
                <span>
                  {result.game_type === 'pure_saddle'
                    ? lang === 'hr'
                      ? 'Igra ima sedlastu točku (čiste strategije)'
                      : 'Game has a Saddle Point (Pure Strategies)'
                    : lang === 'hr'
                      ? 'Rješenje u mješovitim strategijama (Minimax)'
                      : 'Mixed Strategy Solution (Minimax)'}
                </span>
              </div>
              <div className="rounded-xl bg-indigo-600 px-4 py-1.5 text-base font-bold text-white shadow-sm">
                <MathTex tex="v =" /> {renderNum(result.game_value)}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
              <span>
                <MathTex tex="\underline{v} = \max \min =" /> {renderNum(result.lower_value)}
              </span>
              <span>
                <MathTex tex="\overline{v} = \min \max =" /> {renderNum(result.upper_value)}
              </span>
              {result.shift_applied.fraction !== '0' && (
                <span>
                  {lang === 'hr' ? 'Pomak matrice k =' : 'Matrix shift k ='}{' '}
                  {renderNum(result.shift_applied)}
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                  {lang === 'hr' ? 'Optimalna strategija — Igrač I (p)' : 'Optimal Strategy — Player I (p)'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.row_strategy.map((p, i) => (
                    <span
                      key={i}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        p.fraction !== '0'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <MathTex tex={`p_{${i + 1}} =`} /> {renderNum(p)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                  {lang === 'hr' ? 'Optimalna strategija — Igrač II (q)' : 'Optimal Strategy — Player II (q)'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.col_strategy.map((q, j) => (
                    <span
                      key={j}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        q.fraction !== '0'
                          ? 'bg-indigo-100 text-indigo-900'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <MathTex tex={`q_{${j + 1}} =`} /> {renderNum(q)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {result.dominance_steps.length > 0 && (
            <div className="paper-sheet rounded-2xl p-5 space-y-2">
              <h3 className="text-sm font-semibold text-slate-800">
                {lang === 'hr' ? 'Redukcija dominiranim strategijama' : 'Dominance Reduction Steps'}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {result.dominance_steps.map((s, idx) => (
                  <li key={idx} className="rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200">
                    {s.player === 'row'
                      ? lang === 'hr'
                        ? `Uklonjen redak A${s.removed_index + 1} (dominiran retkom A${s.dominated_by + 1})`
                        : `Removed row A${s.removed_index + 1} (dominated by A${s.dominated_by + 1})`
                      : lang === 'hr'
                        ? `Uklonjen stupac B${s.removed_index + 1} (dominiran stupcem B${s.dominated_by + 1})`
                        : `Removed column B${s.removed_index + 1} (dominated by B${s.dominated_by + 1})`}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
