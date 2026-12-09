import ExcelJS from 'exceljs'
import type { Group, Report } from './report'

export async function toXlsx(report: Report, includeSteps: boolean) {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'OptiMercado'
  const groups: Group[] = ['Entradas', 'Resultados', 'Iteraciones', 'Comparación']
  for (const group of groups) {
    const sheet = workbook.addWorksheet(group, { views: [{ state: 'frozen', ySplit: 1 }] })
    const definitions = report.tables.filter(table => table.group === group && (includeSteps || group !== 'Iteraciones'))
    if (!definitions.length) sheet.addRow([group === 'Iteraciones' ? 'Iteraciones omitidas en la configuración del informe.' : 'Sin datos para este modelo.'])
    for (const table of definitions) {
      const title = sheet.addRow([table.title])
      title.font = { bold: true, color: { argb: 'FF174433' }, size: 12 }
      const header = sheet.addRow([...table.headers])
      header.eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF205A44' } }
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        cell.alignment = { vertical: 'middle', wrapText: true }
      })
      for (const row of table.rows) sheet.addRow([...row])
      sheet.addRow([])
    }
    sheet.columns.forEach((column, index) => { column.width = index === 0 ? 35 : 24 })
  }
  return workbook.xlsx.writeBuffer()
}
