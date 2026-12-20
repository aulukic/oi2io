import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Minus, Play, Plus, Sparkles } from 'lucide-react'
import { dict, type Lang } from '../i18n'
import type { AssignmentResponse, AssignmentSense } from '../types/assignment'
import type { FormattedNumber } from '../types/simplex'
import { MathTex } from './MathTex'

interface Props {
  lang: Lang
  useFractions: boolean
}

export function AssignmentView({ lang, useFractions }: Props) {
  const t = dict[lang]
  const [sense, setSense] = useState<AssignmentSense>('min')
  const [matrix, setMatrix] = useState<string[][]>([
    ['9', '2', '7', '8'],
    ['6', '4', '3', '7'],
    ['5', '8', '1', '8'],
    ['7', '6', '9', '4'],
  ])
  const [result, setResult] = useState<AssignmentResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const addRow = () => {
    if (matrix.length >= 8) return
    setMatrix([...matrix, Array(matrix[0].length).fill('1')])
  }

  const removeRow = () => {
    if (matrix.length <= 2) return
    setMatrix(matrix.slice(0, -1))
  }

  const addCol = () => {
    if (matrix[0].length >= 8) return
    setMatrix(matrix.map((row) => [...row, '1']))
  }

  const removeCol = () => {
    if (matrix[0].length <= 2) return
    setMatrix(matrix.map((row) => row.slice(0, -1)))
  }

  const loadPreset = (kind: 'min4x4' | 'maxRect') => {
    setResult(null)
    setError(null)
    if (kind === 'min4x4') {
      setSense('min')
      setMatrix([
        ['9', '2', '7', '8'],
        ['6', '4', '3', '7'],
        ['5', '8', '1', '8'],
        ['7', '6', '9', '4'],
      ])
    } else {
      setSense('max')
      setMatrix([
        ['12', '8', '15', '10'],
        ['7', '14', '9', '11'],
        ['10', '11', '13', '8'],
      ])
    }
  }

  const solve = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/assignment/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sense, matrix }),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: 'Server error' }))
        throw new Error(errData.detail || 'Error solving assignment problem')
      }
      setResult((await res.json()) as AssignmentResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const renderNum = (n: FormattedNumber) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>

  const stepLabel = (key: string) => {
    const mapHr: Record<string, string> = {
      convert_max_to_min: 'Pretvorba MAX → MIN (M − cᵢⱼ)',
      row_reduction: 'Redukcija redaka (oduzimanje minimuma retka)',
      col_reduction: 'Redukcija stupaca (oduzimanje minimuma stupca)',
      cover_and_adjust: 'Pokrivanje nula minimalnim brojem linija i korekcija',
      optimal_assignment: 'Optimalni raspored',
    }
    const mapEn: Record<string, string> = {
      convert_max_to_min: 'Convert MAX → MIN (M − cᵢⱼ)',
      row_reduction: 'Row Reduction (subtract row minimum)',
      col_reduction: 'Column Reduction (subtract column minimum)',
      cover_and_adjust: 'Minimum Line Cover & Matrix Adjustment',
      optimal_assignment: 'Optimal Assignment',
    }
    return (lang === 'hr' ? mapHr : mapEn)[key] ?? key
  }
  return (
    <div className="space-y-8">
      <div className="paper-sheet rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadPreset('min4x4')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: MIN (4×4)' : 'Preset: MIN (4×4)'}
            </button>
            <button
              onClick={() => loadPreset('maxRect')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: MAX (3×4 fiktivni)' : 'Preset: MAX (3×4 dummy)'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={sense}
              onChange={(e) => setSense(e.target.value as AssignmentSense)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-indigo-700 shadow-2xs"
            >
              <option value="min">MIN</option>
              <option value="max">MAX</option>
            </select>
            <button onClick={addRow} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Redak' : 'Row'}
            </button>
            <button onClick={removeRow} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button onClick={addCol} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Stupac' : 'Col'}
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
                <th className="px-3 py-2">{lang === 'hr' ? 'Radnik \\ Zadatak' : 'Worker \\ Task'}</th>
                {matrix[0].map((_, j) => (
                  <th key={j} className="px-2 py-2">
                    <MathTex tex={`Z_{${j + 1}}`} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.map((row, i) => (
                <tr key={i}>
                  <td className="px-3 py-2 font-semibold text-slate-700">
                    <MathTex tex={`R_{${i + 1}}`} />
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
          {loading ? t.solving : lang === 'hr' ? 'Riješi Mađarskom metodom' : 'Solve with Hungarian Method'}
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
                  {lang === 'hr' ? 'Optimalni raspored' : 'Optimal Assignment'} ({result.sense.toUpperCase()})
                </span>
              </div>
              <div className="rounded-xl bg-indigo-600 px-4 py-1.5 text-base font-bold text-white shadow-sm">
                <MathTex tex="Z^* =" /> {renderNum(result.optimal_value)}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {result.assignments.map(([r, c], idx) => {
                const isDummy = r >= result.original_rows || c >= result.original_cols
                return (
                  <span
                    key={idx}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      isDummy
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200'
                    }`}
                  >
                    R{r + 1} → Z{c + 1} ({renderNum(result.original_matrix[r][c])})
                    {isDummy ? (lang === 'hr' ? ' [fiktivno]' : ' [dummy]') : ''}
                  </span>
                )
              })}
            </div>
          </div>

          <div className="space-y-5">
            {result.steps.map((step, sIdx) => {
              const covR = new Set(step.covered_rows)
              const covC = new Set(step.covered_cols)
              const assignedSet = new Set(step.assigned_cells.map(([r, c]) => `${r},${c}`))

              return (
                <div key={sIdx} className="paper-sheet rounded-2xl overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                        {sIdx + 1}
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                        {stepLabel(step.note_key)}
                      </span>
                    </div>
                    {step.min_uncovered && (
                      <span className="rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        min = {renderNum(step.min_uncovered)}
                      </span>
                    )}
                  </div>

                  <div className="overflow-x-auto p-4">
                    <table className="w-full border-collapse text-center text-sm">
                      <thead>
                        <tr className="border-b-2 border-slate-200 text-xs text-slate-500">
                          <th className="px-2 py-2">R \ Z</th>
                          {step.matrix[0].map((_, j) => (
                            <th
                              key={j}
                              className={`px-2 py-2 ${covC.has(j) ? 'bg-rose-100/80 text-rose-800' : ''}`}
                            >
                              <MathTex tex={`Z_{${j + 1}}`} />
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {step.matrix.map((row, i) => (
                          <tr key={i}>
                            <td
                              className={`border-r border-slate-200 px-2 py-2 font-semibold ${
                                covR.has(i) ? 'bg-rose-100/80 text-rose-800' : 'text-slate-700'
                              }`}
                            >
                              <MathTex tex={`R_{${i + 1}}`} />
                            </td>
                            {row.map((cell, j) => {
                              const isAssigned = assignedSet.has(`${i},${j}`)
                              const inR = covR.has(i)
                              const inC = covC.has(j)

                              let cls = 'bg-white text-slate-700'
                              if (isAssigned) {
                                cls = 'bg-emerald-100 font-bold text-emerald-900 ring-2 ring-inset ring-emerald-500'
                              } else if (inR && inC) {
                                cls = 'bg-amber-100/90 font-semibold text-amber-950'
                              } else if (inR || inC) {
                                cls = 'bg-rose-50/90 text-rose-800'
                              } else if (cell.fraction === '0') {
                                cls = 'bg-indigo-50/70 font-bold text-indigo-700'
                              }

                              return (
                                <td key={j} className={`border border-slate-200 px-3 py-2 ${cls}`}>
                                  {renderNum(cell)}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
