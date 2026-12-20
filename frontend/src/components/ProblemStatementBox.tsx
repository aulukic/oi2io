import { FileText, RotateCcw, X } from 'lucide-react'
import type { Lang } from '../i18n'

interface Props {
  lang: Lang
  moduleTitle: string
  moduleDescription: string
  placeholder: string
  value: string
  onChange: (val: string) => void
}

export function ProblemStatementBox({
  lang,
  moduleTitle,
  moduleDescription,
  placeholder,
  value,
  onChange,
}: Props) {
  return (
    <section className="paper-sheet rounded-2xl border-l-4 border-l-indigo-500 p-4 sm:p-5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-900">
            {lang === 'hr' ? `Tekst zadatka — ${moduleTitle}` : `Problem Statement — ${moduleTitle}`}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {!value && (
            <button
              type="button"
              onClick={() => onChange(placeholder)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <RotateCcw className="h-3 w-3" />
              {lang === 'hr' ? 'Umetni predložak' : 'Use template'}
            </button>
          )}
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
            >
              <X className="h-3 w-3" />
              {lang === 'hr' ? 'Očisti' : 'Clear'}
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500">{moduleDescription}</p>

      <textarea
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
      />
    </section>
  )
}
