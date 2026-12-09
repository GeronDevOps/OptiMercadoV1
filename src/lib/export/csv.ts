import type { Report, Value } from './report'

export function csvCell(value: Value): string {
  if (typeof value === 'number') return String(value)
  const text = String(value ?? '')
  const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}
export function toCsv(report: Report, includeSteps: boolean) {
  const rows = report.tables.flatMap(table => includeSteps || table.group !== 'Iteraciones'
    ? [[table.title], table.headers, ...table.rows, []] : [])
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n')
}
