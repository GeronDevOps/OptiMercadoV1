import ExcelJS from 'exceljs'
import { expect, it } from 'vitest'
import { academicExample, transportExample } from '../data/examples'
import { exampleScenario } from '../data/scenario'
import { csvCell, toCsv } from '../lib/export/csv'
import { readTransfer, writeTransfer } from '../lib/export/json'
import { makePdf } from '../lib/export/pdf'
import { linearReport, transportReport } from '../lib/export/report'
import { toXlsx } from '../lib/export/xlsx'
import { solveSimplex } from '../lib/solvers/simplex'
import { solveTransport } from '../lib/solvers/transporte'
import { METHODS } from '../lib/solvers/types'

it('escapa comillas, separadores, saltos y texto que Excel puede interpretar como fórmula', () => {
  expect(csvCell('a,b"c\nd')).toBe('"a,b""c\nd"')
  for (const candidate of ['=1+1', '+1', '-1', '@SUM', '  \t=1', '\tfila', '\nfila']) {
    expect(csvCell(candidate)).toBe(`"'${candidate}"`)
  }
  expect(csvCell(-26)).toBe('-26')
  const report = linearReport(academicExample, solveSimplex(academicExample))
  expect(toCsv(report, false).startsWith('\uFEFF')).toBe(true)
  expect(toCsv(report, false)).not.toContain('Resumen de iteraciones')
  expect(toCsv(report, true)).toContain('Tableau')
})

it('valida la versión, los límites y las referencias antes de aceptar JSON', () => {
  const data = { version: 1, kind: 'scenario', data: exampleScenario } as const
  expect(readTransfer(writeTransfer(data))).toEqual(data)
  expect(() => readTransfer('{"version":2}')).toThrow(/versión/)
  expect(() => readTransfer('{')).toThrow(/válido/)
  expect(() => readTransfer('a'.repeat(2_000_001))).toThrow(/2 MB/)
  expect(() => readTransfer(JSON.stringify({ ...data, data: { ...data.data, suppliers: [] } }))).toThrow(/referencias/)
  const linear = linearReport(academicExample, solveSimplex(academicExample)).transfer
  expect(readTransfer(writeTransfer(linear))).toEqual(linear)
})

it('abre el XLSX exportado y comprueba entradas, asignaciones, pasos y comparación', async () => {
  const report = transportReport(transportExample, METHODS.map(method => solveTransport(transportExample, method)), 'northwest')
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(await toXlsx(report, true))
  expect(book.worksheets.map(sheet => sheet.name)).toEqual(['Entradas', 'Resultados', 'Iteraciones', 'Comparación'])
  expect(book.getWorksheet('Entradas')?.getCell('B3').value).toBe(800)
  expect(book.getWorksheet('Resultados')?.getCell('B6').value).toBe(72000)
  expect(book.getWorksheet('Iteraciones')?.rowCount).toBeGreaterThan(25)
  expect(book.getWorksheet('Comparación')?.getCell('B3').value).toBe(162000)
}, 20000)

it('genera PDF multipágina con caracteres españoles y permite omitir la traza', () => {
  const model = transportExample
  const report = transportReport(model, METHODS.map(method => solveTransport(model, method)), 'northwest')
  const full = makePdf(report, true)
  expect(full.getNumberOfPages()).toBeGreaterThan(1)
  expect(full.output().startsWith('%PDF-')).toBe(true)
  expect(full.getNumberOfPages()).toBeGreaterThan(makePdf(report, false).getNumberOfPages())
}, 20000)
