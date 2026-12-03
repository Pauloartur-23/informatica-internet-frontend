/** Gera e baixa arquivos no navegador (relatórios em CSV, JSON). Sem servidor. */
export function downloadText(filename: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** CSV com ";" (o Excel em pt-BR abre direto) e BOM para os acentos. */
export function downloadCsv(filename: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return
  const cols = Object.keys(rows[0]!)
  const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [cols.map(cell).join(';'), ...rows.map((r) => cols.map((c) => cell(r[c])).join(';'))].join('\r\n')
  downloadText(filename, `﻿${csv}`, 'text/csv')
}
