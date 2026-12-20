import type { ModuleId } from '../types/curriculum'

export type PageOrientation = 'portrait' | 'landscape'

const LANDSCAPE_MODULES: ReadonlySet<ModuleId> = new Set([
  'simplex',
  'transport',
  'cpm',
  'assignment',
])

export function getOrientationForModule(moduleId: ModuleId): PageOrientation {
  return LANDSCAPE_MODULES.has(moduleId) ? 'landscape' : 'portrait'
}

export function exportAsPdf(moduleId: ModuleId): void {
  const orientation = getOrientationForModule(moduleId)
  const styleId = 'oi2io-dynamic-page-orientation'
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null
  if (!styleEl) {
    styleEl = document.createElement('style')
    styleEl.id = styleId
    document.head.appendChild(styleEl)
  }
  styleEl.textContent = `@page { size: A4 ${orientation}; margin: 12mm; }`
  window.print()
}

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function escapeLatex(text: string): string {
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}')
}

function extractMainTablesAsText(): { headers: string[]; rows: string[][] }[] {
  const mainEl = document.querySelector('main')
  if (!mainEl) return []

  const tables = Array.from(mainEl.querySelectorAll('table'))
  return tables
    .map((table) => {
      const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
        (th.textContent ?? '').replace(/\s+/g, ' ').trim(),
      )
      const rows = Array.from(table.querySelectorAll('tbody tr')).map((tr) =>
        Array.from(tr.querySelectorAll('td')).map((td) => {
          const input = td.querySelector('input, select') as
            | HTMLInputElement
            | HTMLSelectElement
            | null
          if (input) return input.value.trim()
          return (td.textContent ?? '').replace(/\s+/g, ' ').trim()
        }),
      )
      return { headers, rows }
    })
    .filter((t) => t.headers.length > 0 || t.rows.length > 0)
}

interface ExportMeta {
  moduleId: ModuleId
  courseTitle: string
  moduleTitle: string
  problemText: string
}

export function exportAsLatex(meta: ExportMeta): void {
  const orientation = getOrientationForModule(meta.moduleId)
  const tables = extractMainTablesAsText()

  const tablesTex = tables
    .map((tbl, idx) => {
      const colCount = Math.max(
        tbl.headers.length,
        ...tbl.rows.map((r) => r.length),
        1,
      )
      const colSpec = `|${Array(colCount).fill('c').join('|')}|`
      const headerRow =
        tbl.headers.length > 0
          ? `${tbl.headers.map((h) => `\\textbf{${escapeLatex(h)}}`).join(' & ')} \\\\ \\hline`
          : ''
      const bodyRows = tbl.rows
        .map((r) => `${r.map((cell) => escapeLatex(cell)).join(' & ')} \\\\ \\hline`)
        .join('\n')

      return [
        `\\subsection*{Tablica ${idx + 1}}`,
        '\\begin{center}',
        `\\begin{tabular}{${colSpec}}`,
        '\\hline',
        headerRow,
        bodyRows,
        '\\end{tabular}',
        '\\end{center}',
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n\n')

  const tex = `\\documentclass[a4paper,11pt]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[a4paper,${orientation},margin=1.5cm]{geometry}
\\usepackage{amsmath,amssymb}
\\usepackage{booktabs}

\\title{oi2io --- ${escapeLatex(meta.moduleTitle)}}
\\author{${escapeLatex(meta.courseTitle)} (FOI Varaždin)}
\\date{\\today}

\\begin{document}
\\maketitle

\\section*{Tekst zadatka}
${escapeLatex(meta.problemText || 'Nije unesen opis zadatka.')}

\\section*{Podaci i rezultati}
${tablesTex || 'Rješenje je generirano u aplikaciji oi2io.'}

\\end{document}
`
  downloadTextFile(`oi2io-${meta.moduleId}.tex`, tex, 'application/x-tex;charset=utf-8')
}

export function exportAsMarkdown(meta: ExportMeta): void {
  const orientation = getOrientationForModule(meta.moduleId)
  const tables = extractMainTablesAsText()

  const tablesMd = tables
    .map((tbl, idx) => {
      const colCount = Math.max(
        tbl.headers.length,
        ...tbl.rows.map((r) => r.length),
        1,
      )
      const headerCells =
        tbl.headers.length > 0
          ? tbl.headers
          : Array.from({ length: colCount }, (_, i) => `Col ${i + 1}`)
      const sep = headerCells.map(() => '---')
      const lines = [
        `### Tablica ${idx + 1}`,
        `| ${headerCells.join(' | ')} |`,
        `| ${sep.join(' | ')} |`,
        ...tbl.rows.map((r) => `| ${r.join(' | ')} |`),
      ]
      return lines.join('\n')
    })
    .join('\n\n')

  const md = `# oi2io — ${meta.moduleTitle}

- **Kolegij:** ${meta.courseTitle}
- **Preporučeni A4 format:** ${orientation === 'landscape' ? 'A4 vodoravno (landscape)' : 'A4 okomito (portrait)'}

## Tekst zadatka
${meta.problemText || '_Nije unesen opis zadatka._'}

## Podaci i rezultati
${tablesMd || '_Pokrenite izračun prije izvoza._'}
`
  downloadTextFile(`oi2io-${meta.moduleId}.md`, md, 'text/markdown;charset=utf-8')
}
