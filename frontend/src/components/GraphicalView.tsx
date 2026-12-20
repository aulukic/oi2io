import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Minus, Play, Plus, Sparkles } from 'lucide-react'
import Plotly from 'plotly.js-dist-min'
import type { Data, Layout } from 'plotly.js'
import { dict, type Lang } from '../i18n'
import type {
  ConstraintOp,
  GraphicalNumber,
  GraphicalResponse,
  ObjectiveSense,
} from '../types/graphical'
import { MathTex } from './MathTex'

interface Props {
  lang: Lang
  useFractions: boolean
}

function parseNum(raw: string): number {
  const cleaned = raw.trim().replace(',', '.')
  if (cleaned.includes('/')) {
    const [n, d] = cleaned.split('/')
    const den = Number(d)
    return den ? Number(n) / den : 0
  }
  const val = Number(cleaned)
  return Number.isFinite(val) ? val : 0
}

function clipLineToBox(
  a1: number,
  a2: number,
  rhs: number,
  maxX: number,
  maxY: number,
): [number, number][] {
  const pts: [number, number][] = []
  const eps = 1e-9
  const add = (x: number, y: number) => {
    if (x >= -eps && x <= maxX + eps && y >= -eps && y <= maxY + eps) {
      if (!pts.some(([px, py]) => Math.hypot(px - x, py - y) < 1e-6)) {
        pts.push([Math.max(0, x), Math.max(0, y)])
      }
    }
  }
  if (Math.abs(a2) > eps) {
    add(0, rhs / a2)
    add(maxX, (rhs - a1 * maxX) / a2)
  }
  if (Math.abs(a1) > eps) {
    add(rhs / a1, 0)
    add((rhs - a2 * maxY) / a1, maxY)
  }
  return pts.slice(0, 2)
}

function opToTex(op: ConstraintOp): string {
  if (op === '<=') return '\\le'
  if (op === '>=') return '\\ge'
  return '='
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

export function GraphicalView({ lang, useFractions }: Props) {
  const t = dict[lang]
  const [sense, setSense] = useState<ObjectiveSense>('max')
  const [c, setC] = useState<string[]>(['3', '2'])
  const [aMatrix, setAMatrix] = useState<string[][]>([
    ['1', '1'],
    ['2', '1'],
  ])
  const [ops, setOps] = useState<ConstraintOp[]>(['<=', '<='])
  const [b, setB] = useState<string[]>(['4', '5'])
  const [result, setResult] = useState<GraphicalResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const plotRef = useRef<HTMLDivElement | null>(null)

  const addCon = () => {
    if (b.length >= 10) return
    setAMatrix([...aMatrix, ['1', '1']])
    setOps([...ops, '<='])
    setB([...b, '4'])
  }

  const removeCon = () => {
    if (b.length <= 1) return
    setAMatrix(aMatrix.slice(0, -1))
    setOps(ops.slice(0, -1))
    setB(b.slice(0, -1))
  }

  const loadPreset = (type: 'bounded' | 'minUnbounded') => {
    setResult(null)
    setError(null)
    if (type === 'bounded') {
      setSense('max')
      setC(['3', '2'])
      setAMatrix([['1', '1'], ['2', '1']])
      setOps(['<=', '<='])
      setB(['4', '5'])
    } else {
      setSense('min')
      setC(['2', '3'])
      setAMatrix([['1', '1'], ['1', '2']])
      setOps(['>=', '>='])
      setB(['4', '6'])
    }
  }

  const solve = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/graphical/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sense, c, a_matrix: aMatrix, ops, b }),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: 'Server error' }))
        throw new Error(errData.detail || 'Error solving problem')
      }
      setResult((await res.json()) as GraphicalResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const el = plotRef.current
    if (!el || !result) return

    const [maxX, maxY] = result.plot_bounds
    const traces: Data[] = []

    if (result.feasible_polygon.length >= 3) {
      const xs = result.feasible_polygon.map((p) => p.x1.value)
      const ys = result.feasible_polygon.map((p) => p.x2.value)
      traces.push({
        type: 'scatter',
        mode: 'lines',
        x: [...xs, xs[0]],
        y: [...ys, ys[0]],
        fill: 'toself',
        fillcolor: 'rgba(79, 70, 229, 0.16)',
        line: { color: '#4f46e5', width: 2 },
        name: lang === 'hr' ? 'Dopustivo područje' : 'Feasible Region',
      })
    }

    const lineColors = ['#2563eb', '#0d9488', '#7c3aed', '#e11d48', '#ea580c', '#0284c7']
    aMatrix.forEach((row, idx) => {
      const seg = clipLineToBox(parseNum(row[0]), parseNum(row[1]), parseNum(b[idx]), maxX, maxY)
      if (seg.length === 2) {
        traces.push({
          type: 'scatter',
          mode: 'lines',
          x: [seg[0][0], seg[1][0]],
          y: [seg[0][1], seg[1][1]],
          line: { color: lineColors[idx % lineColors.length], width: 2 },
          name: `(${idx + 1}) ${row[0]}x₁ + ${row[1]}x₂ ${ops[idx]} ${b[idx]}`,
        })
      }
    })

    if (result.status === 'optimal' && result.optimal_value) {
      const seg = clipLineToBox(parseNum(c[0]), parseNum(c[1]), result.optimal_value.value, maxX, maxY)
      if (seg.length === 2) {
        traces.push({
          type: 'scatter',
          mode: 'lines',
          x: [seg[0][0], seg[1][0]],
          y: [seg[0][1], seg[1][1]],
          line: { color: '#d97706', width: 2.5, dash: 'dash' },
          name: `Z* = ${useFractions ? result.optimal_value.fraction : result.optimal_value.decimal}`,
        })
      }
    }

    const regular = result.vertices.filter((v) => !v.is_optimal)
    const optimal = result.vertices.filter((v) => v.is_optimal)

    if (regular.length > 0) {
      traces.push({
        type: 'scatter',
        mode: 'markers',
        x: regular.map((v) => v.point.x1.value),
        y: regular.map((v) => v.point.x2.value),
        text: regular.map(
          (v) =>
            `(${useFractions ? v.point.x1.fraction : v.point.x1.decimal}, ${
              useFractions ? v.point.x2.fraction : v.point.x2.decimal
            }) → Z = ${useFractions ? v.z_value.fraction : v.z_value.decimal}`,
        ),
        hoverinfo: 'text',
        marker: { color: '#4f46e5', size: 9, line: { color: '#ffffff', width: 2 } },
        name: lang === 'hr' ? 'Vrhovi' : 'Vertices',
      })
    }

    if (optimal.length > 0) {
      traces.push({
        type: 'scatter',
        mode: 'markers',
        x: optimal.map((v) => v.point.x1.value),
        y: optimal.map((v) => v.point.x2.value),
        text: optimal.map(
          (v) =>
            `★ (${useFractions ? v.point.x1.fraction : v.point.x1.decimal}, ${
              useFractions ? v.point.x2.fraction : v.point.x2.decimal
            }) → Z* = ${useFractions ? v.z_value.fraction : v.z_value.decimal}`,
        ),
        hoverinfo: 'text',
        marker: { color: '#f59e0b', size: 13, symbol: 'star', line: { color: '#92400e', width: 1.5 } },
        name: lang === 'hr' ? 'Optimum ★' : 'Optimum ★',
      })
    }

    const layout: Partial<Layout> = {
      autosize: true,
      height: 440,
      margin: { t: 24, r: 24, b: 48, l: 52 },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: '#ffffff',
      xaxis: { title: { text: 'x₁' }, range: [0, maxX], gridcolor: '#e2e8f0', zerolinecolor: '#64748b' },
      yaxis: { title: { text: 'x₂' }, range: [0, maxY], gridcolor: '#e2e8f0', zerolinecolor: '#64748b' },
      legend: { orientation: 'h', y: -0.18 },
    }

    void Plotly.react(el, traces, layout, { responsive: true, displaylogo: false })
    return () => {
      Plotly.purge(el)
    }
  }, [result, aMatrix, b, c, ops, lang, useFractions])
  const renderNum = (n: GraphicalNumber) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="paper-sheet rounded-2xl p-6 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => loadPreset('bounded')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {lang === 'hr' ? 'Primjer: MAX (ograničeno)' : 'Preset: MAX (bounded)'}
              </button>
              <button
                onClick={() => loadPreset('minUnbounded')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {lang === 'hr' ? 'Primjer: MIN (≥)' : 'Preset: MIN (≥)'}
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <button onClick={addCon} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
                <Plus className="h-3.5 w-3.5" /> Row
              </button>
              <button onClick={removeCon} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-slate-600 hover:bg-slate-200">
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
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-indigo-700 shadow-2xs"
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
                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-sm font-medium shadow-2xs"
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
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm shadow-2xs"
                      />
                      <MathTex tex={`x_{${j + 1}}`} className="text-sm text-slate-600" />
                    </div>
                  ))}
                  <select
                    value={ops[i]}
                    onChange={(e) =>
                      setOps(ops.map((op, idx) => (idx === i ? (e.target.value as ConstraintOp) : op)))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold text-slate-700"
                  >
                    <option value="<=">≤</option>
                    <option value=">=">≥</option>
                    <option value="=">=</option>
                  </select>
                  <input
                    value={b[i]}
                    onChange={(e) => setB(b.map((v, idx) => (idx === i ? e.target.value : v)))}
                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-sm font-semibold shadow-2xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={solve}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            {loading ? t.solving : lang === 'hr' ? 'Nacrtaj i riješi' : 'Plot & Solve'}
          </button>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="paper-sheet rounded-2xl p-6 lg:col-span-5 flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/50">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {lang === 'hr' ? 'Matematički model (2D)' : 'Mathematical Model (2D)'}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                2D LP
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
                  <MathTex tex="x_1, x_2 \ge 0" />
                </div>
              </div>
            </div>
          </div>
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {lang === 'hr'
              ? 'Isprekidana zlatna linija prikazuje izoliniju optimalne funkcije cilja Z*.'
              : 'The dashed gold line shows the optimal objective iso-line Z*.'}
          </p>
        </div>
      </div>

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
            {result.has_alternative_optima && (
              <p className="text-xs font-medium text-amber-700">{t.altOptima}</p>
            )}
            {result.region_unbounded && result.status === 'optimal' && (
              <p className="text-xs font-medium text-slate-600">
                {lang === 'hr'
                  ? 'Dopustivo područje je neograničeno, ali funkcija cilja ima konačan optimum.'
                  : 'The feasible region is unbounded, but the objective function has a finite optimum.'}
              </p>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="paper-sheet rounded-2xl p-4 lg:col-span-7">
              <div ref={plotRef} className="w-full" />
            </div>

            <div className="paper-sheet rounded-2xl p-5 lg:col-span-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">
                {lang === 'hr' ? 'Vrhovi dopustivog područja' : 'Feasible Region Vertices'}
              </h3>
              {result.vertices.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {lang === 'hr' ? 'Nema dopustivih vrhova.' : 'No feasible vertices.'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-center text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200 text-xs uppercase text-slate-500">
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2"><MathTex tex="x_1" /></th>
                        <th className="px-3 py-2"><MathTex tex="x_2" /></th>
                        <th className="px-3 py-2"><MathTex tex="Z" /></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.vertices.map((v, idx) => (
                        <tr
                          key={idx}
                          className={v.is_optimal ? 'bg-amber-100/80 font-bold text-amber-950' : 'text-slate-700'}
                        >
                          <td className="px-3 py-2">{v.is_optimal ? '★' : idx + 1}</td>
                          <td className="px-3 py-2">{renderNum(v.point.x1)}</td>
                          <td className="px-3 py-2">{renderNum(v.point.x2)}</td>
                          <td className="px-3 py-2">{renderNum(v.z_value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
