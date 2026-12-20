import { useState } from 'react'
import { AlertTriangle, CheckCircle2, GitFork, Minus, Play, Plus, Sparkles } from 'lucide-react'
import { dict, type Lang } from '../i18n'
import type { BBConstraintInput, BBNodeStatus, BBResponse, Sense } from '../types/branchAndBound'
import type { ConstraintOp, FormattedNumber } from '../types/simplex'
import { MathTex } from './MathTex'

interface Props {
  lang: Lang
  useFractions: boolean
}

export function BranchAndBoundView({ lang, useFractions }: Props) {
  const t = dict[lang]
  const [sense, setSense] = useState<Sense>('max')
  const [objective, setObjective] = useState<string[]>(['5', '4'])
  const [constraints, setConstraints] = useState<BBConstraintInput[]>([
    { coeffs: ['1', '1'], op: '<=', rhs: '5' },
    { coeffs: ['10', '6'], op: '<=', rhs: '45' },
  ])
  const [result, setResult] = useState<BBResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const addVar = () => {
    if (objective.length >= 6) return
    setObjective([...objective, '1'])
    setConstraints(constraints.map((c) => ({ ...c, coeffs: [...c.coeffs, '0'] })))
  }

  const removeVar = () => {
    if (objective.length <= 2) return
    setObjective(objective.slice(0, -1))
    setConstraints(constraints.map((c) => ({ ...c, coeffs: c.coeffs.slice(0, -1) })))
  }

  const addConstraint = () => {
    if (constraints.length >= 10) return
    setConstraints([
      ...constraints,
      { coeffs: Array(objective.length).fill('1'), op: '<=', rhs: '10' },
    ])
  }

  const removeConstraint = () => {
    if (constraints.length <= 1) return
    setConstraints(constraints.slice(0, -1))
  }

  const loadPreset = (kind: 'classicMax' | 'knapsackMin') => {
    setResult(null)
    setError(null)
    if (kind === 'classicMax') {
      setSense('max')
      setObjective(['5', '4'])
      setConstraints([
        { coeffs: ['1', '1'], op: '<=', rhs: '5' },
        { coeffs: ['10', '6'], op: '<=', rhs: '45' },
      ])
    } else {
      setSense('min')
      setObjective(['3', '5'])
      setConstraints([
        { coeffs: ['2', '1'], op: '>=', rhs: '5' },
        { coeffs: ['1', '3'], op: '>=', rhs: '6' },
      ])
    }
  }

  const solve = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/bb/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sense, objective, constraints }),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: 'Server error' }))
        throw new Error(errData.detail || 'Error solving Branch & Bound')
      }
      setResult((await res.json()) as BBResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const renderNum = (n: FormattedNumber) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>

  const statusMeta = (st: BBNodeStatus): { label: string; cls: string } => {
    const mapHr: Record<BBNodeStatus, { label: string; cls: string }> = {
      branched: { label: 'Grananje', cls: 'bg-amber-100 text-amber-900' },
      integer_feasible: { label: 'Cjelobrojno rješenje', cls: 'bg-emerald-100 text-emerald-900' },
      pruned_bound: { label: 'Odsječeno (međa)', cls: 'bg-slate-200 text-slate-700' },
      infeasible: { label: 'Nedopustivo', cls: 'bg-rose-100 text-rose-800' },
      unbounded: { label: 'Neograničeno', cls: 'bg-rose-100 text-rose-800' },
    }
    const mapEn: Record<BBNodeStatus, { label: string; cls: string }> = {
      branched: { label: 'Branched', cls: 'bg-amber-100 text-amber-900' },
      integer_feasible: { label: 'Integer Feasible', cls: 'bg-emerald-100 text-emerald-900' },
      pruned_bound: { label: 'Pruned (Bound)', cls: 'bg-slate-200 text-slate-700' },
      infeasible: { label: 'Infeasible', cls: 'bg-rose-100 text-rose-800' },
      unbounded: { label: 'Unbounded', cls: 'bg-rose-100 text-rose-800' },
    }
    return (lang === 'hr' ? mapHr : mapEn)[st]
  }
  return (
    <div className="space-y-8">
      <div className="paper-sheet rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadPreset('classicMax')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: MAX ILP (2 var)' : 'Preset: MAX ILP (2 vars)'}
            </button>
            <button
              onClick={() => loadPreset('knapsackMin')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: MIN ILP (≥)' : 'Preset: MIN ILP (≥)'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button onClick={addVar} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Varijabla' : 'Var'}
            </button>
            <button onClick={removeVar} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button onClick={addConstraint} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Ograničenje' : 'Constraint'}
            </button>
            <button onClick={removeConstraint} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Funkcija cilja */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sense}
            onChange={(e) => setSense(e.target.value as Sense)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-indigo-700 shadow-2xs"
          >
            <option value="max">MAX</option>
            <option value="min">MIN</option>
          </select>
          <span className="text-sm font-semibold text-slate-600">Z =</span>
          {objective.map((val, j) => (
            <div key={j} className="flex items-center gap-1">
              {j > 0 && <span className="text-slate-400">+</span>}
              <input
                value={val}
                onChange={(e) =>
                  setObjective(objective.map((v, idx) => (idx === j ? e.target.value : v)))
                }
                className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
              />
              <MathTex tex={`x_{${j + 1}}`} />
            </div>
          ))}
        </div>

        {/* Ograničenja */}
        <div className="space-y-2">
          {constraints.map((con, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              {con.coeffs.map((val, j) => (
                <div key={j} className="flex items-center gap-1">
                  {j > 0 && <span className="text-slate-400">+</span>}
                  <input
                    value={val}
                    onChange={(e) =>
                      setConstraints(
                        constraints.map((c, ci) =>
                          ci === i
                            ? { ...c, coeffs: c.coeffs.map((v, vj) => (vj === j ? e.target.value : v)) }
                            : c,
                        ),
                      )
                    }
                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
                  />
                  <MathTex tex={`x_{${j + 1}}`} />
                </div>
              ))}
              <select
                value={con.op}
                onChange={(e) =>
                  setConstraints(
                    constraints.map((c, ci) =>
                      ci === i ? { ...c, op: e.target.value as ConstraintOp } : c,
                    ),
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-sm font-semibold text-slate-700"
              >
                <option value="<=">≤</option>
                <option value=">=">≥</option>
                <option value="=">=</option>
              </select>
              <input
                value={con.rhs}
                onChange={(e) =>
                  setConstraints(
                    constraints.map((c, ci) => (ci === i ? { ...c, rhs: e.target.value } : c)),
                  )
                }
                className="w-20 rounded-lg border border-indigo-200 bg-indigo-50/50 px-2 py-1 text-center text-sm font-semibold text-indigo-900"
              />
            </div>
          ))}
          <p className="pt-1 text-xs text-slate-500">
            <MathTex tex="x_i \ge 0,\; x_i \in \mathbb{Z}" />
          </p>
        </div>

        <button
          onClick={solve}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50"
        >
          <Play className="h-4 w-4 fill-current" />
          {loading ? t.solving : lang === 'hr' ? 'Riješi (Branch & Bound)' : 'Solve (Branch & Bound)'}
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
                  {result.status === 'optimal'
                    ? lang === 'hr'
                      ? 'Optimalno cjelobrojno rješenje'
                      : 'Optimal Integer Solution'
                    : result.status.toUpperCase()}
                </span>
              </div>
              {result.optimal_value && (
                <div className="rounded-xl bg-indigo-600 px-4 py-1.5 text-base font-bold text-white shadow-sm">
                  <MathTex tex="Z^* =" /> {renderNum(result.optimal_value)}
                </div>
              )}
            </div>

            {Object.keys(result.solution).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(result.solution).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200"
                  >
                    <MathTex tex={`${k} =`} /> {renderNum(v)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Stablo grananja */}
          <div className="paper-sheet rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <GitFork className="h-4 w-4 text-indigo-600" />
              <span>
                {lang === 'hr'
                  ? `Stablo grananja (${result.nodes.length} čvorova)`
                  : `Branch & Bound Tree (${result.nodes.length} nodes)`}
              </span>
            </div>

            <div className="space-y-2.5">
              {result.nodes.map((nd) => {
                const meta = statusMeta(nd.status)
                const isBest = result.best_node_id === nd.node_id
                return (
                  <div
                    key={nd.node_id}
                    style={{ marginLeft: `${Math.min(nd.depth, 6) * 20}px` }}
                    className={`rounded-xl border p-3.5 text-xs transition ${
                      isBest
                        ? 'border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-300'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-indigo-100 px-2 py-0.5 font-bold text-indigo-800">
                          #{nd.node_id}
                        </span>
                        {nd.added_constraint ? (
                          <span className="font-mono font-semibold text-slate-700">
                            {nd.added_constraint}
                          </span>
                        ) : (
                          <span className="font-semibold text-slate-500">
                            {lang === 'hr' ? 'Korijen (LP relaksacija)' : 'Root (LP Relaxation)'}
                          </span>
                        )}
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 font-semibold ${meta.cls}`}>
                        {meta.label}
                        {isBest ? ' ★' : ''}
                      </span>
                    </div>

                    {nd.lp_value && (
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Z = {renderNum(nd.lp_value)}
                        </span>
                        {Object.entries(nd.solution).map(([k, v]) => (
                          <span key={k}>
                            <MathTex tex={`${k}=`} />
                            {renderNum(v)}
                          </span>
                        ))}
                        {nd.branch_var && (
                          <span className="ml-auto font-medium text-amber-800">
                            {lang === 'hr' ? 'Grananje po' : 'Branch on'}{' '}
                            <MathTex tex={nd.branch_var} />
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
