import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Minus, Play, Plus, Sparkles } from 'lucide-react'
import { dict, type Lang } from '../i18n'
import type { FormattedNumber } from '../types/simplex'
import type { InitialMethod, TransportResponse } from '../types/transport'
import { MathTex } from './MathTex'

interface Props {
  lang: Lang
  useFractions: boolean
}

export function TransportView({ lang, useFractions }: Props) {
  const t = dict[lang]
  const [method, setMethod] = useState<InitialMethod>('vam')
  const [costs, setCosts] = useState<string[][]>([
    ['2', '3', '1'],
    ['5', '4', '8'],
    ['5', '6', '8'],
  ])
  const [supply, setSupply] = useState<string[]>(['20', '30', '25'])
  const [demand, setDemand] = useState<string[]>(['25', '30', '20'])
  const [result, setResult] = useState<TransportResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const addSource = () => {
    if (supply.length >= 8) return
    setCosts([...costs, Array(demand.length).fill('1')])
    setSupply([...supply, '10'])
  }

  const removeSource = () => {
    if (supply.length <= 2) return
    setCosts(costs.slice(0, -1))
    setSupply(supply.slice(0, -1))
  }

  const addDest = () => {
    if (demand.length >= 8) return
    setCosts(costs.map((row) => [...row, '1']))
    setDemand([...demand, '10'])
  }

  const removeDest = () => {
    if (demand.length <= 2) return
    setCosts(costs.map((row) => row.slice(0, -1)))
    setDemand(demand.slice(0, -1))
  }

  const loadPreset = (kind: 'balanced' | 'unbalanced') => {
    setResult(null)
    setError(null)
    if (kind === 'balanced') {
      setCosts([
        ['2', '3', '1'],
        ['5', '4', '8'],
        ['5', '6', '8'],
      ])
      setSupply(['20', '30', '25'])
      setDemand(['25', '30', '20'])
    } else {
      setCosts([
        ['4', '6'],
        ['3', '5'],
      ])
      setSupply(['30', '20'])
      setDemand(['20', '20'])
    }
  }

  const solve = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/transport/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ costs, supply, demand, method }),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: 'Server error' }))
        throw new Error(errData.detail || 'Error solving transport problem')
      }
      setResult((await res.json()) as TransportResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const renderNum = (n: FormattedNumber) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>

  const methodLabels: Record<InitialMethod, string> = {
    nw: lang === 'hr' ? 'Sjeverozapadni kut (NW)' : 'Northwest Corner (NW)',
    min_cost: lang === 'hr' ? 'Minimalni troškovi' : 'Least Cost',
    vam: lang === 'hr' ? 'Vogelova metoda (VAM)' : "Vogel's Approximation (VAM)",
  }
  return (
    <div className="space-y-8">
      <div className="paper-sheet rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadPreset('balanced')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: Balansirani (3×3)' : 'Preset: Balanced (3×3)'}
            </button>
            <button
              onClick={() => loadPreset('unbalanced')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hr' ? 'Primjer: Nebalansirani (fiktivno)' : 'Preset: Unbalanced (dummy)'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as InitialMethod)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-indigo-700 shadow-2xs focus:border-indigo-500 focus:outline-none"
            >
              <option value="nw">{methodLabels.nw}</option>
              <option value="min_cost">{methodLabels.min_cost}</option>
              <option value="vam">{methodLabels.vam}</option>
            </select>
            <button onClick={addSource} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Ishodište' : 'Source'}
            </button>
            <button onClick={removeSource} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button onClick={addDest} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              <Plus className="h-3.5 w-3.5" /> {lang === 'hr' ? 'Odredište' : 'Dest'}
            </button>
            <button onClick={removeDest} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-3 py-2">{lang === 'hr' ? 'Ishodište \\ Odredište' : 'Source \\ Dest'}</th>
                {demand.map((_, j) => (
                  <th key={j} className="px-2 py-2">
                    <MathTex tex={`D_{${j + 1}}`} />
                  </th>
                ))}
                <th className="px-3 py-2 text-indigo-700">{lang === 'hr' ? 'Ponuda (aᵢ)' : 'Supply (aᵢ)'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costs.map((row, i) => (
                <tr key={i}>
                  <td className="px-3 py-2 font-semibold text-slate-700">
                    <MathTex tex={`S_{${i + 1}}`} />
                  </td>
                  {row.map((val, j) => (
                    <td key={j} className="px-2 py-1.5">
                      <input
                        value={val}
                        onChange={(e) =>
                          setCosts(
                            costs.map((r, ri) =>
                              ri === i ? r.map((v, ci) => (ci === j ? e.target.value : v)) : r,
                            ),
                          )
                        }
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
                      />
                    </td>
                  ))}
                  <td className="px-2 py-1.5">
                    <input
                      value={supply[i]}
                      onChange={(e) => setSupply(supply.map((v, idx) => (idx === i ? e.target.value : v)))}
                      className="w-20 rounded-lg border border-indigo-200 bg-indigo-50/50 px-2 py-1 text-center text-sm font-semibold text-indigo-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-200 bg-slate-50/70">
                <td className="px-3 py-2 text-xs font-semibold uppercase text-indigo-700">
                  {lang === 'hr' ? 'Potražnja (bⱼ)' : 'Demand (bⱼ)'}
                </td>
                {demand.map((val, j) => (
                  <td key={j} className="px-2 py-2">
                    <input
                      value={val}
                      onChange={(e) => setDemand(demand.map((v, idx) => (idx === j ? e.target.value : v)))}
                      className="w-16 rounded-lg border border-indigo-200 bg-indigo-50/50 px-2 py-1 text-center text-sm font-semibold text-indigo-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </td>
                ))}
                <td className="px-3 py-2 text-xs text-slate-400">—</td>
              </tr>
            </tbody>
          </table>
        </div>

        <button
          onClick={solve}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50"
        >
          <Play className="h-4 w-4 fill-current" />
          {loading ? t.solving : lang === 'hr' ? 'Riješi (Početno + MODI)' : 'Solve (Initial + MODI)'}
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
          <div className="paper-sheet rounded-2xl border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/60 p-6 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <CheckCircle2 className="h-5 w-5 text-indigo-600" />
                <span>
                  {lang === 'hr' ? 'Optimalni trošak prijevoza' : 'Optimal Transportation Cost'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-white px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                  {lang === 'hr' ? 'Početni' : 'Initial'}: {renderNum(result.initial_cost)}
                </span>
                <div className="rounded-xl bg-indigo-600 px-4 py-1.5 text-base font-bold text-white shadow-sm">
                  <MathTex tex="Z^* =" /> {renderNum(result.optimal_cost)}
                </div>
              </div>
            </div>

            {result.dummy_added !== 'none' && (
              <p className="text-xs font-medium text-indigo-700">
                {result.dummy_added === 'dummy_dest'
                  ? lang === 'hr'
                    ? 'Problem nije bio balansiran: dodano je fiktivno odredište (trošak 0).'
                    : 'Unbalanced problem: a dummy destination (cost 0) was added.'
                  : lang === 'hr'
                    ? 'Problem nije bio balansiran: dodano je fiktivno ishodište (trošak 0).'
                    : 'Unbalanced problem: a dummy source (cost 0) was added.'}
              </p>
            )}
            {result.has_alternative_optima && (
              <p className="text-xs font-medium text-amber-700">{t.altOptima}</p>
            )}
            {result.is_degenerate && (
              <p className="text-xs font-medium text-slate-600">{t.degenerate}</p>
            )}
          </div>

          <div className="space-y-5">
            {result.steps.map((step, sIdx) => {
              const loopMap = new Map<string, '+' | '-'>()
              step.loop.forEach(([r, c], idx) => {
                loopMap.set(`${r},${c}`, idx % 2 === 0 ? '+' : '-')
              })

              return (
                <div key={sIdx} className="paper-sheet rounded-2xl overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                        {sIdx + 1}
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                        {step.note_key === 'transport_optimal'
                          ? lang === 'hr'
                            ? 'Optimalno rješenje (svi Δᵢⱼ ≥ 0)'
                            : 'Optimal Solution (all Δᵢⱼ ≥ 0)'
                          : `${lang === 'hr' ? 'MODI iteracija' : 'MODI Iteration'} ${step.iteration + 1}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
                      {step.theta && (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                          <MathTex tex="\theta =" /> {renderNum(step.theta)}
                        </span>
                      )}
                      <span>
                        <MathTex tex="Z =" /> {renderNum(step.total_cost)}
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto p-4">
                    <table className="w-full border-collapse text-center text-sm">
                      <thead>
                        <tr className="border-b-2 border-slate-200 text-xs text-slate-500">
                          <th className="px-2 py-2">S \ D</th>
                          {result.demand.map((_, j) => (
                            <th key={j} className="px-2 py-2">
                              <div>
                                <MathTex tex={`D_{${j + 1}}`} />
                              </div>
                              <div className="text-[11px] font-normal text-indigo-600">
                                {step.v[j] ? (
                                  <>
                                    <MathTex tex={`v_{${j + 1}}=`} /> {renderNum(step.v[j]!)}
                                  </>
                                ) : null}
                              </div>
                            </th>
                          ))}
                          <th className="px-2 py-2 text-indigo-700">aᵢ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.costs.map((row, i) => (
                          <tr key={i}>
                            <td className="border-r border-slate-200 px-2 py-2 font-semibold text-slate-700">
                              <div>
                                <MathTex tex={`S_{${i + 1}}`} />
                              </div>
                              <div className="text-[11px] font-normal text-indigo-600">
                                {step.u[i] ? (
                                  <>
                                    <MathTex tex={`u_{${i + 1}}=`} /> {renderNum(step.u[i]!)}
                                  </>
                                ) : null}
                              </div>
                            </td>
                            {row.map((costCell, j) => {
                              const alloc = step.allocations[i][j]
                              const delta = step.deltas[i][j]
                              const sign = loopMap.get(`${i},${j}`)
                              const isEntering =
                                step.entering_cell?.[0] === i && step.entering_cell?.[1] === j

                              let bg = 'bg-white'
                              if (isEntering) bg = 'bg-amber-100/90 ring-2 ring-inset ring-amber-400'
                              else if (sign === '+') bg = 'bg-emerald-50 ring-1 ring-inset ring-emerald-300'
                              else if (sign === '-') bg = 'bg-rose-50 ring-1 ring-inset ring-rose-300'
                              else if (alloc) bg = 'bg-indigo-50/40'

                              return (
                                <td key={j} className={`border border-slate-200 p-2 align-middle ${bg}`}>
                                  <div className="flex items-start justify-between text-[11px] text-slate-400">
                                    <span>c={renderNum(costCell)}</span>
                                    {sign && (
                                      <span
                                        className={`font-bold ${
                                          sign === '+' ? 'text-emerald-700' : 'text-rose-700'
                                        }`}
                                      >
                                        {sign}θ
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-1 text-base font-bold text-slate-900">
                                    {alloc ? (
                                      alloc.fraction === '0' ? (
                                        <span className="text-indigo-500">ε</span>
                                      ) : (
                                        renderNum(alloc)
                                      )
                                    ) : delta ? (
                                      <span
                                        className={`text-xs font-medium ${
                                          delta.decimal.startsWith('-')
                                            ? 'font-bold text-rose-600'
                                            : 'text-slate-400'
                                        }`}
                                      >
                                        Δ={renderNum(delta)}
                                      </span>
                                    ) : (
                                      '—'
                                    )}
                                  </div>
                                </td>
                              )
                            })}
                            <td className="border-l border-slate-200 px-2 py-2 font-semibold text-indigo-700">
                              {renderNum(result.supply[i])}
                            </td>
                          </tr>
                        ))}
                        <tr className="border-t-2 border-slate-200 bg-slate-50/70 font-semibold text-indigo-700">
                          <td className="px-2 py-2 text-xs uppercase">bⱼ</td>
                          {result.demand.map((d, j) => (
                            <td key={j} className="px-2 py-2">
                              {renderNum(d)}
                            </td>
                          ))}
                          <td className="px-2 py-2 text-slate-400">—</td>
                        </tr>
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
