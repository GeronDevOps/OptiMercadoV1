import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { Report, Value } from './report'

const clean = (text: string) => text
  .replace(/[−–—]/gu, '-').replace(/→/gu, ' a ').replace(/≤/gu, '<=').replace(/≥/gu, '>=')
  .replace(/θ/gu, 'theta').replace(/Δ/gu, 'delta').replace(/∞/gu, 'infinito')
const formatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 6 })
const display = (value: Value) => typeof value === 'number' ? formatter.format(value) : clean(value ?? '-')

export function makePdf(report: Report, includeSteps: boolean) {
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4', compress: true, putOnlyUsedFonts: true })
  const width = doc.internal.pageSize.getWidth()
  const height = doc.internal.pageSize.getHeight()
  const left = 13
  const margin = { top: 20, right: 13, bottom: 16, left }
  let y = 24
  const section = (title: string, minimum = 12) => {
    if (y + minimum > height - margin.bottom) { doc.addPage(); y = margin.top }
    doc.setTextColor(23, 68, 51).setFont('helvetica', 'bold').setFontSize(12)
    const lines: string[] = doc.splitTextToSize(clean(title), width - 2 * left)
    doc.text(lines, left, y)
    y += 4 + (lines.length - 1) * 4.5
  }
  doc.setProperties({ title: clean(`OptiMercado · ${report.title}`), subject: 'Reporte académico de optimización' })
  doc.setTextColor(23, 68, 51).setFont('helvetica', 'bold').setFontSize(21)
  const title: string[] = doc.splitTextToSize(clean(report.title), width - 2 * left)
  doc.text(title, left, y)
  y += 9 + (title.length - 1) * 8
  doc.setTextColor(65, 83, 75).setFont('helvetica', 'normal').setFontSize(9)
  doc.text(clean(report.subtitle), left, y, { maxWidth: width - 2 * left })
  y += 11
  const graph = report.graph
  if (graph) {
    section('Región factible y ventana de visualización', 69)
    const chartY = y + 3
    const x = (value: number) => 23 + value / graph.frame.x * 127
    const yy = (value: number) => chartY + 46 - value / graph.frame.y * 46
    doc.setFillColor(244, 249, 245).setDrawColor(145, 169, 156).rect(x(0), chartY, 127, 46, 'FD')
    const [first, ...points] = graph.clipped
    if (first && points.length > 1) {
      const offsets = points.map((point, index) => {
        const prior = graph.clipped[index]
        return [x(point[0]) - x(prior[0]), yy(point[1]) - yy(prior[1])]
      })
      doc.setFillColor(176, 220, 190).lines(offsets, x(first[0]), yy(first[1]), [1, 1], 'F', true)
    }
    for (const line of graph.lines) {
      const [a, b] = line.points
      if (!a || !b) continue
      if (line.id === 'Recta objetivo') doc.setDrawColor(167, 73, 29).setLineDashPattern([2, 1], 0)
      else doc.setDrawColor(42, 107, 102).setLineDashPattern([], 0)
      doc.line(x(a[0]), yy(a[1]), x(b[0]), yy(b[1]))
    }
    doc.setLineDashPattern([], 0).setTextColor(65, 83, 75).setFont('helvetica', 'normal').setFontSize(9)
    doc.text(`x1: 0 a ${display(graph.frame.x)}`, x(0), yy(0) + 5)
    doc.text(`x2: 0 a ${display(graph.frame.y)}`, x(0), yy(0) + 9)
    if (graph.unboundedRegion) doc.text('Región no acotada. El marco indica el recorte visual.', 160, chartY + 12)
    y = yy(0) + 21
  } else if (report.bars.length) {
    section(`Comparación visual (${report.chartUnit})`, 73)
    const items = report.bars.slice(0, 8)
    const largest = Math.max(1, ...items.map(item => Math.abs(item.value)))
    const origin = 126
    const negative = items.some(item => item.value < 0)
    doc.setFont('helvetica', 'normal').setFontSize(9)
    items.forEach((item, index) => {
      const rowY = y + 2 + index * 7
      doc.text(clean(item.label).slice(0, 43), left, rowY + 3)
      doc.setFillColor(62, 137, 105)
      const size = Math.abs(item.value) / largest * (negative ? 43 : 101)
      if (size > 0) doc.rect(origin - (item.value < 0 ? size : 0), rowY, size, 4, 'F')
      doc.text(display(item.value), 232, rowY + 3)
    })
    y += items.length * 7 + 9
  }
  for (const table of report.tables) {
    if (table.group === 'Iteraciones' && !includeSteps) continue
    if (table.appendix) continue
    section(table.title, 24)
    autoTable(doc, {
      head: [table.headers.map(clean)], body: table.rows.map(row => row.map(display)), margin, startY: y,
      theme: 'striped', showHead: 'everyPage', rowPageBreak: 'avoid',
      styles: { fontSize: table.headers.length > 10 ? 6.4 : 8.4, cellPadding: 1.75, overflow: 'linebreak' },
      headStyles: { fillColor: [29, 82, 62], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [241, 247, 243] },
      horizontalPageBreak: table.headers.length > 10, horizontalPageBreakRepeat: 0,
    })
    y = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 9
  }
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    doc.setTextColor(65, 83, 75).setFont('helvetica', 'normal').setFontSize(9)
    doc.text('OptiMercado · Informe académico', left, 12)
    doc.setDrawColor(207, 225, 213).line(left, 15, width - left, 15)
    doc.text(`Página ${page} de ${pages}`, width - left, height - 7, { align: 'right' })
  }
  return doc
}
