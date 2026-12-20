import { ArrowRightLeft, Scale } from 'lucide-react'
import type { Lang } from '../i18n'
import type { DualAnalysis, DualVarSign, FormattedNumber } from '../types/simplex'
import { MathTex } from './MathTex'

interface Props {
  dual: DualAnalysis
  lang: Lang
  useFractions: boolean
}

function formatSignTex(sign: DualVarSign, idx: number): string {
  if (sign === '>= 0') return `y_{${idx + 1}} \\ge 0`
  if (sign === '<= 0') return `y_{${idx + 1}} \\le 0`
  return `y_{${idx + 1}} \\in \\mathbb{R}`
}

function opToTex(op: string): string {
  if (op === '<=') return '\\le'
  if (op === '>=') return '\\ge'
  return '='
}

export function DualAnalysisCard({ dual, lang, useFractions }: Props) {
  const renderNum = (n: FormattedNumber) =>
    useFractions ? <MathTex tex={n.latex} /> : <span className="tabular-nums">{n.decimal}</span>

  return (
    <div className="paper-sheet rounded-2xl border-indigo-100 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
          <span>
            {lang === 'hr'
              ? 'Dualni problem i cijene u sjeni (Shadow Prices)'
              : 'Dual Problem & Shadow Prices'}
          </span>
        </div>

        {dual.dual_optimal_value && (
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 ring-1 ring-indigo-200">
            <Scale className="h-3.5 w-3.5" />
            <MathTex tex="W^* =" /> {renderNum(dual.dual_optimal_value)}
          </div>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Formulacija duala */}
        <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/80 space-y-2.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hr' ? 'Formulacija dualnog modela' : 'Dual Model Formulation'}
          </p>

          <div className="font-medium text-slate-800 flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-xs font-bold text-indigo-800 uppercase">
              {dual.dual_sense}
            </span>
            <MathTex tex="W =" />
            {dual.dual_objective.map((coeff, i) => (
              <span key={i} className="inline-flex items-center gap-0.5">
                {i > 0 && <span className="text-slate-400">+</span>}
                {renderNum(coeff)}
                <MathTex tex={`y_{${i + 1}}`} />
              </span>
            ))}
          </div>

          <div className="space-y-1.5 pt-1 text-xs text-slate-700">
            {dual.dual_constraints.map((con, j) => (
              <div key={j} className="flex flex-wrap items-center gap-1.5">
                {con.coeffs.map((c, i) => (
                  <span key={i} className="inline-flex items-center gap-0.5">
                    {i > 0 && <span className="text-slate-400">+</span>}
                    {renderNum(c)}
                    <MathTex tex={`y_{${i + 1}}`} />
                  </span>
                ))}
                <MathTex tex={opToTex(con.op)} />
                {renderNum(con.rhs)}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-500">
            {dual.dual_var_signs.map((sign, i) => (
              <MathTex key={i} tex={formatSignTex(sign, i)} />
            ))}
          </div>
        </div>

        {/* Cijene u sjeni */}
        <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200/80 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hr'
              ? 'Optimalne dualne varijable (cijene u sjeni)'
              : 'Optimal Dual Variables (Shadow Prices)'}
          </p>

          {dual.shadow_prices ? (
            <>
              <div className="flex flex-wrap gap-2">
                {Object.entries(dual.shadow_prices).map(([k, val]) => (
                  <span
                    key={k}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      Number(val.decimal) !== 0
                        ? 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <MathTex tex={`${k}^* =`} /> {renderNum(val)}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {lang === 'hr'
                  ? 'Cijena u sjeni yᵢ* pokazuje za koliko se mijenja optimalna vrijednost funkcije cilja Z* ako se desna strana i-tog ograničenja (resurs bᵢ) poveća za 1 jedinicu.'
                  : 'Shadow price yᵢ* indicates the change in optimal objective value Z* per 1-unit increase in the right-hand side of constraint i (resource bᵢ).'}
              </p>
            </>
          ) : (
            <p className="text-xs text-slate-500">
              {lang === 'hr'
                ? 'Cijene u sjeni dostupne su kada primal ima konačno optimalno rješenje.'
                : 'Shadow prices are available when the primal has a finite optimal solution.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
