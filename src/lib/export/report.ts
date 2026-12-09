import { scenarioCommercial, transportMetrics } from '../scenarios/model'
import type { Scenario } from '../scenarios/model'
import { graphLinear } from '../solvers/geometry'
import { METHOD_NAMES, STATUS_NAMES } from '../solvers/types'
import type { LinearProblem, Method, SimplexResult, TransportProblem, TransportResult } from '../solvers/types'
import type { Transfer } from './json'

export type Value = string | number | null
export type Group = 'Entradas' | 'Resultados' | 'Iteraciones' | 'Comparación'
export interface ReportTable {
  readonly group: Group
  readonly title: string
  readonly headers: readonly string[]
  readonly rows: readonly (readonly Value[])[]
  readonly appendix?: boolean
}
export interface Report {
  readonly title: string
  readonly subtitle: string
  readonly transfer: Transfer
  readonly tables: readonly ReportTable[]
  readonly bars: readonly { readonly label: string; readonly value: number }[]
  readonly chartUnit: string
  readonly graph?: ReturnType<typeof graphLinear>
}
const table = (group: Group, title: string, headers: readonly string[], rows: ReportTable['rows'], appendix = false): ReportTable =>
  ({ group, title, headers, rows, appendix })
const metricTable = (title: string, rows: ReportTable['rows']) => table('Resultados', title, ['Indicador', 'Valor'], rows)

export function linearReport(p: LinearProblem, r: SimplexResult): Report {
  const certificate = r.certificate
  const resultRows: Value[][] = [
    ['Estado', STATUS_NAMES[r.status]], ['Objetivo original (COP)', r.objective ?? null],
    ['Residual primal', r.primalResidual ?? null], ['Residual dual', certificate?.dualResidual ?? null],
    ['Objetivo dual', certificate?.dualObjective ?? null], ['Brecha', certificate?.gap ?? null],
    ['Suma de artificiales', r.artificialSum ?? null], ['Base degenerada', r.degenerate ? 'Sí' : '—'],
    ...r.diagnostics.map(message => ['Observación', message]),
  ]
  const mainTables = [
    table('Entradas', 'Modelo original', ['Fila', ...p.variables.map(v => v.name), 'Relación', 'LD'],
      [[p.sense === 'max' ? 'Maximizar' : 'Minimizar', ...p.objective, null, null],
        ...p.constraints.map(({ id, coefficients, relation, rhs }) => [id, ...coefficients, relation, rhs])]),
    metricTable('Resumen de programación lineal', resultRows),
    table('Resultados', 'Variables de decisión', ['Variable', 'Cantidad (kg)', 'Dirección de mejora ilimitada'],
      p.variables.map((v, i) => [v.name, r.solution?.[i] ?? null, r.ray?.[i] ?? null])),
  ]
  if (r.sensitivity) {
    const s = r.sensitivity
    mainTables.push(
      table('Resultados', 'Sensibilidad de coeficientes', ['Variable', 'Costo reducido', 'Desde', 'Hasta'],
        p.variables.map((v, i) => [v.name, s.reducedCosts[i], s.objectiveRanges[i].lower ?? 'Sin límite', s.objectiveRanges[i].upper ?? 'Sin límite'])),
      table('Resultados', 'Sensibilidad de restricciones', ['Restricción', 'Precio sombra', 'LD desde', 'LD hasta'],
        p.constraints.map((row, i) => [row.id, s.shadowPrices[i], s.rhsRanges[i].lower ?? 'Sin límite', s.rhsRanges[i].upper ?? 'Sin límite'])),
    )
  }
  const trace = table('Iteraciones', 'Resumen de iteraciones Simplex', ['Paso', 'Fase', 'Movimiento', 'Pivote', 'Z interno'],
    r.steps.map((step, i) => [i + 1, step.phase, step.explanation, step.pivot?.value ?? null, step.matrix.at(-1)?.at(-1) ?? null]))
  const steps = r.steps.map((step, i) => table('Iteraciones', `Tableau ${i + 1} · fase ${step.phase}`,
    ['Base', ...step.columns.map(c => c.name), 'LD', 'Cociente anterior'],
    step.matrix.map((row, j) => [j === step.basis.length ? 'Z' : step.columns[step.basis[j]].name, ...row, step.ratios?.[j] ?? null]), true))
  const graph = r.status === 'optimal' ? graphLinear(p, r.solution, r.objective) : graphLinear(p)
  return {
    title: 'Programación lineal', subtitle: 'Cantidades continuas en kg semanales. Coeficientes monetarios del ejemplo en COP.',
    transfer: { version: 1, kind: 'linear', data: p }, bars: p.variables.flatMap((v, i) =>
      r.solution ? [{ label: v.name, value: r.solution[i] }] : []), chartUnit: 'kg', graph,
    tables: [...mainTables, trace, ...steps],
  }
}

export function transportReport(p: TransportProblem, results: readonly TransportResult[], method: Method, scenario?: Scenario): Report {
  const result = results.find(item => item.method === method)
  const certificate = result?.certificate
  const balanced = result?.balanced
  const metrics = result && transportMetrics(result)
  const axis = balanced?.dummy?.axis
  const inputs = [
    table('Entradas', 'Matriz original de costos (COP/kg)',
      ['Origen', ...p.destinations.map(item => item.name), 'Oferta (kg)'],
      [...p.origins.map((origin, i) => [origin.name, ...p.costs[i], p.supply[i]]),
        ['Demanda (kg)', ...p.demand, null], ['Penalización ficticia (COP/kg)', p.dummyCost ?? 0]]),
  ]
  if (scenario) {
    const commercial = scenarioCommercial(scenario)
    inputs.push(table('Entradas', 'Parámetros del escenario', ['Parámetro', 'Valor'],
      [['Nombre', scenario.name], ['Presupuesto PL (COP)', commercial.budget], ['Capacidad PL (kg equivalentes)', commercial.capacity],
        ['Producto de la matriz', scenario.products.find(item => item.id === scenario.productId)?.name ?? '—']]))
    inputs.push(table('Entradas', 'Catálogo de productos', ['Producto', 'Referencia (COP/kg)', 'Venta (COP/kg)', 'Mínimo (kg)', 'Uso capacidad/kg'],
      scenario.products.map(item => [item.name, item.cost, item.price, item.minimum, item.capacityUse])))
  }
  const summary: ReportTable[] = [metricTable('Resumen de transporte', [
    ['Método seleccionado', METHOD_NAMES[method]], ['Estado', result ? STATUS_NAMES[result.status] : null],
    ['Costo inicial (COP)', result?.initialCost ?? null], ['Costo del plan seleccionado (COP)', result?.totalCost ?? null],
    ['Costo de envíos reales (COP)', metrics?.realCost ?? null], ['Penalización modelada (COP)', metrics?.fictitiousCost ?? null],
    ['Ahorro (COP)', metrics?.savings ?? null], ['Ahorro (%)', metrics?.percentage ?? 'No aplicable'],
    ['Residual primal', certificate?.primalResidual ?? null], ['Residual dual', certificate?.dualResidual ?? null],
    ['Objetivo dual', certificate?.dualObjective ?? null], ['Brecha', certificate?.gap ?? null],
    [...(axis === 'origin' ? ['Demanda no atendida (kg)'] : ['Excedente de oferta (kg)']), balanced?.dummy?.amount ?? 0],
    ...(result?.diagnostics ?? []).map(message => ['Observación', message]),
  ])]
  if (balanced && result?.allocations.length) {
    summary.push(table('Resultados', 'Asignaciones positivas', ['Origen', 'Destino', 'Tipo', 'kg', 'COP/kg'],
      result.allocations.flatMap((row, i) => row.flatMap((quantity, j) => quantity > 0 ? [
        [balanced.origins[i].name, balanced.destinations[j].name,
          axis === 'origin' && i === balanced.dummy?.index ? 'Faltante' :
            axis === 'destination' && j === balanced.dummy?.index ? 'Excedente' : 'Envío real', quantity, balanced.costs[i][j]],
      ] : []))))
  }
  if (metrics) summary.push(table('Resultados', 'Utilización real', ['Proveedor', 'Despachado (kg)', 'Oferta (kg)', 'Utilización (%)'],
    metrics.providers.map(row => [row.name, row.used, row.supply, row.utilization])))
  const comparison = table('Comparación', 'Comparación de métodos', ['Método', 'Inicial (COP)', 'Final MODI (COP)', 'Estado'],
    results.map(item => [METHOD_NAMES[item.method], item.initialCost ?? null,
      item.status === 'optimal' ? item.totalCost ?? null : null, STATUS_NAMES[item.status]]))
  const trace = table('Iteraciones', 'Resumen de asignaciones y pivotes', ['Método', 'Paso', 'Detalle', 'Celda', 'kg', 'Theta', 'Costo (COP)'],
    results.flatMap(item => [...item.initialSteps, ...item.optimizationSteps].map((step, i) => [
      METHOD_NAMES[item.method], i + 1, step.explanation,
      step.selected ? `${step.selected[0] + 1}, ${step.selected[1] + 1}` : null,
      step.quantity ?? null, step.theta ?? null, step.cost,
    ])))
  const steps = results.flatMap(item => [...item.initialSteps, ...item.optimizationSteps].map((step, i) => {
    const model = item.balanced!
    const cells = step.allocations.map((row, a) => [model.origins[a].name, ...row, step.remainingSupply[a]])
    return table('Iteraciones', `${METHOD_NAMES[item.method]} · asignaciones del paso ${i + 1}`,
      ['Origen', ...model.destinations.map(d => d.name), 'Saldo oferta'], [...cells, ['Saldo demanda', ...step.remainingDemand, null]], true)
  }))
  return {
    title: scenario ? scenario.name : 'Distribución semanal',
    subtitle: 'Mercancía homogénea en kg semanales. Tarifas explícitas en COP/kg. Balance ficticio separado de los envíos reales.',
    transfer: scenario ? { version: 1, kind: 'scenario', data: scenario } : { version: 1, kind: 'transport', data: p },
    tables: [...inputs, ...summary, comparison, trace, ...steps], chartUnit: 'COP',
    bars: results.flatMap(item => item.initialCost === undefined ? [] :
      [{ label: METHOD_NAMES[item.method] + ' inicial', value: item.initialCost },
        ...(item.status === 'optimal' && item.totalCost !== undefined ? [{ label: METHOD_NAMES[item.method] + ' MODI', value: item.totalCost }] : [])]),
  }
}
