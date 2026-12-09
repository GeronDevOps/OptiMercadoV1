import { describe, expect, it } from 'vitest'
import { pivotMatrix, invert } from '../lib/solvers/gaussJordan'
import { graphLinear } from '../lib/solvers/geometry'
import { solveSimplex } from '../lib/solvers/simplex'
import { solveTransport } from '../lib/solvers/transporte'
import { METHODS } from '../lib/solvers/types'
import type { LinearProblem, Relation, TransportProblem } from '../lib/solvers/types'
import { enumerateIntegerTransport, enumerateVertices2D, flowOracle } from './oracles'

type Row = [number[], Relation, number]
const linear = (objective: number[], rows: Row[], sense: 'max' | 'min' = 'max'): LinearProblem => ({
  sense, variables: objective.map((_, i) => ({ id: `x${i}`, name: `x${i + 1}` })), objective,
  constraints: rows.map(([coefficients, relation, rhs], i) => ({ id: `r${i}`, coefficients, relation, rhs })),
})
const transport = (costs: number[][], supply: number[], demand: number[], dummyCost = 0): TransportProblem => ({
  costs, supply, demand, dummyCost,
  origins: supply.map((_, i) => ({ id: `o${i}`, name: `Origen ${i}` })),
  destinations: demand.map((_, i) => ({ id: `d${i}`, name: `Destino ${i}` })),
})

describe('Gauss-Jordan', () => {
  const cases = [
    { name: 'identidad', matrix: [[1, 0, 2], [0, 1, 4]], i: 0, j: 0 },
    { name: 'fracciones', matrix: [[2, 3, 1], [1, 1, 2]], i: 0, j: 0 },
    { name: 'pivote negativo', matrix: [[-2, 8, 0], [1, 0, 2]], i: 0, j: 0 },
    { name: 'elimina objetivo', matrix: [[1, 3, 4], [2, 4, 8], [-2, -3, 0]], i: 1, j: 0 },
    { name: 'última columna elegible', matrix: [[2, 7, 3], [5, 3, 6]], i: 1, j: 1 },
  ]
  it.each(cases)('$name', ({ matrix, i, j }) => {
    const original = structuredClone(matrix)
    const { matrix: next, operations } = pivotMatrix(matrix, i, j)
    expect(matrix).toEqual(original)
    expect(next.map(row => row[j])).toEqual(original.map((_, index) => Number(index === i)))
    for (const operation of operations) {
      expect(operation.before).toEqual(original[operation.row])
      operation.after.forEach((value, col) => expect(value).toBeCloseTo(operation.kind === 'divide'
        ? original[i][col] / operation.factor : original[operation.row][col] - operation.factor * next[i][col]))
    }
  })
  it('rechaza pivote nulo y base singular', () => {
    expect(() => pivotMatrix([[0, 1]], 0, 0)).toThrow()
    expect(() => invert([[1, 2], [2, 4]], 1e-9)).toThrow()
  })
})

const first = linear([3, 2], [[[1, 1], '<=', 4], [[1, 0], '<=', 2], [[0, 1], '<=', 3]])
const academicLinear = [
  { name: 'MIT 16.410 Rec. 10 LP 1', p: linear([3, 4], [[[1, 1], '<=', 4], [[2, 1], '<=', 5]]), z: 16, x: [0, 4] },
  { name: 'MIT 16.410 Rec. 10 LP 2', p: linear([-2, 1], [[[1, 2], '<=', 6], [[3, 2], '<=', 12]], 'min'), z: -8, x: [4, 0] },
  { name: 'MIT 6.046J Clase 15', p: linear([3, 1, 1], [[[1, 1, 3], '<=', 30], [[2, 2, 5], '<=', 24], [[4, 1, 2], '<=', 36]]), z: 28, x: [8, 4, 0] },
  { name: 'MIT 6.251J Clase 6 §3.1', p: linear([-10, -12, -12], [[[1, 2, 2], '<=', 20], [[2, 1, 2], '<=', 20], [[2, 2, 1], '<=', 20]], 'min'), z: -136, x: [4, 4, 4] },
  { name: 'MIT 15.066J Sesión 7', p: linear([40, 50], [[[4 / 5, 6 / 5], '<=', 16], [[2, 3], '<=', 30], [[2 / 3, 2], '<=', 16], [[16 / 3, 4], '<=', 64]]), z: 560, x: [9, 4] },
]
describe('Simplex de dos fases y sensibilidad', () => {
  it.each([
    { name: 'máximo', p: first, z: 10, x: [2, 2] },
    { name: 'mínimo', p: linear([2, 3], [[[1, 1], '>=', 4], [[1, 0], '>=', 1]], 'min'), z: 8, x: [4, 0] },
    { name: 'igualdad', p: linear([1, 2], [[[1, 1], '=', 3], [[1, 0], '<=', 2]]), z: 6, x: [0, 3] },
    { name: 'RHS negativo', p: linear([1], [[[-1], '>=', -2]]), z: 2, x: [2] },
    ...academicLinear,
  ])('$name', ({ p, z, x }) => {
    if (p.variables.length === 2) expect(enumerateVertices2D(p)).toBeCloseTo(z)
    const result = solveSimplex(p)
    expect(result.status, JSON.stringify(result.diagnostics)).toBe('optimal')
    expect(result.objective).toBeCloseTo(z)
    expect(result.solution).toHaveLength(x.length)
    result.solution!.forEach((value, i) => expect(value).toBeCloseTo(x[i]))
    expect(result.certificate?.gap).toBeCloseTo(0)
    for (const step of result.steps) {
      if (step.pivot) expect(step.matrix.map(row => row[step.pivot!.column]))
        .toEqual(step.matrix.map((_, i) => Number(i === step.pivot!.row)))
    }
    expect(JSON.parse(JSON.stringify(result))).toHaveProperty('steps')
  })
  it('identifica infactibilidad, no acotación y límites por separado', () => {
    const impossible = linear([1, 0], [[[1, 0], '>=', 3], [[1, 0], '<=', 2]])
    expect(enumerateVertices2D(impossible)).toBeUndefined()
    expect(solveSimplex(impossible)).toMatchObject({ status: 'infeasible', artificialSum: 1 })
    const ray = solveSimplex(linear([1, 1], [[[1, -1], '>=', 0]]))
    expect(ray).toMatchObject({ status: 'unbounded', ray: [1, 1] })
    expect(solveSimplex(first, { maxIterations: 0 }).status).toBe('iteration_limit')
    expect(solveSimplex(linear([NaN], [])).status).toBe('invalid_input')
  })
  it('distingue degeneración, alternativas y redundancia', () => {
    expect(solveSimplex(linear([1, 1], [[[1, 1], '<=', 4]]))).toMatchObject({ objective: 4, alternative: 'verified' })
    expect(solveSimplex(linear([1, 1], [[[1, 0], '<=', 1], [[0, 1], '<=', 1], [[1, 1], '<=', 2]])))
      .toMatchObject({ objective: 2, degenerate: true })
    const redundant = solveSimplex(linear([1, 1], [[[1, 1], '=', 2], [[2, 2], '=', 4]]))
    expect(redundant).toMatchObject({ status: 'optimal', objective: 2 })
    expect(redundant.sensitivity).toBeUndefined()
    expect(redundant.steps.some(step => step.kind === 'redundant')).toBe(true)
  })
  it('verifica precios sombra y cambios individuales en los extremos', () => {
    const { sensitivity } = solveSimplex(first)
    expect(sensitivity?.shadowPrices).toEqual([2, 1, 0])
    expect(sensitivity?.objectiveRanges).toEqual([{ lower: 2, upper: null }, { lower: 0, upper: 3 }])
    for (const [coefficients, optimum] of [[[2, 2], 8], [[3, 0], 6], [[3, 3], 12], [[3, 4], 15]] as const) {
      const modified = { ...first, objective: coefficients }
      expect(enumerateVertices2D(modified)).toBeCloseTo(optimum)
      expect(solveSimplex(modified).objective).toBeCloseTo(optimum)
    }
  })
  it('distingue la ventana gráfica de los vértices y maneja igualdades', () => {
    const graph = graphLinear(linear([1, 1], [[[1, -1], '>=', 0]]))
    expect(graph?.unboundedRegion).toBe(true)
    expect(graph?.vertices).toEqual([[0, 0]])
    expect(graph?.clipped).toHaveLength(3)
    expect(graphLinear(linear([1, 1], [[[1, 1], '=', 2]]))?.clipped).toHaveLength(2)
  })
})

const ownTransport = [
  { name: '2 × 2 mixto', p: transport([[2, 3], [4, 1]], [20, 30], [25, 25]), optimum: 85 },
  { name: 'cruce óptimo', p: transport([[8, 1], [1, 8]], [10, 10], [10, 10]), optimum: 20 },
  { name: '2 × 3', p: transport([[3, 1, 7], [2, 6, 5]], [5, 5], [3, 4, 3]), optimum: 26 },
  { name: 'destino ficticio', p: transport([[2, 5]], [7], [3, 2]), optimum: 16 },
  { name: 'origen ficticio', p: transport([[4], [1]], [2, 3], [7]), optimum: 11 },
  { name: 'ceros', p: transport([[0, 0], [0, 0]], [1, 1], [1, 1]), optimum: 0 },
  { name: 'origen vacío', p: transport([[1, 2], [3, 4]], [0, 5], [2, 3]), optimum: 18 },
  { name: 'ficción penalizada', p: transport([[3, -1], [0, 2]], [3, 1], [1, 1], 4), optimum: 7 },
]
const academicTransport = [
  { name: 'Viena · diap. 34–41', p: transport([[10, 5, 6, 11], [1, 2, 7, 4], [9, 1, 4, 8]], [25, 25, 50], [15, 20, 30, 35]), optimum: 445 },
  { name: 'VU · tablas 6–16', p: transport([[5, 7, 8], [4, 4, 6], [6, 7, 7]], [70, 30, 50], [65, 42, 43]) },
  { name: 'VU · tablas de fábricas y depósitos', p: transport([[5, 1, 7], [6, 4, 6], [3, 2, 5]], [10, 80, 15], [45, 20, 40]) },
  { name: 'VU · ejercicio 6 (miles de barriles)', p: transport([[400, 300, 330, 380, 360], [350, 350, 380, 320, 350], [370, 300, 400, 350, 340]], [20, 25, 30], [10, 13, 13, 16, 18]) },
  { name: 'VU · tablas 61–62', p: transport([[14, 56, 48, 27], [82, 35, 21, 81], [99, 31, 71, 63]], [70, 47, 93], [70, 35, 45, 60]) },
]
describe('Transporte y MODI', () => {
  const generated = Array.from({ length: 24 }, (_, i) => ({
    name: `enumeración ${i}`,
    p: transport([[i % 5, 2 - i % 4, i % 3], [i % 7, i % 2, i % 6]], [i % 5, 4], [2, 1 + i % 2, i % 3]),
  }))
  it.each([...ownTransport, ...academicTransport, ...generated])('$name', ({ name, p, ...reference }) => {
    const optimum = name.startsWith('VU') || name.startsWith('Viena') ? flowOracle(p) : enumerateIntegerTransport(p)
    if ('optimum' in reference) expect(optimum).toBe(reference.optimum)
    for (const method of METHODS) {
      const r = solveTransport(p, method)
      expect(r.status, JSON.stringify(r.diagnostics)).toBe('optimal')
      expect(r.totalCost).toBeCloseTo(optimum)
      expect(r.initialCost!).toBeGreaterThanOrEqual(optimum)
      const { supply, demand, costs } = r.balanced!
      const completed = r.initialSteps.at(-1)!
      expect(completed.basis).toHaveLength(supply.length + demand.length - 1)
      expect(new Set(completed.basis.map(cell => cell.join(','))).size).toBe(completed.basis.length)
      r.initialSteps.slice(1, -1).forEach((step, k) => {
        const prior = r.initialSteps[k]
        const [i, j] = step.selected!
        expect(step.quantity).toBe(Math.min(prior.remainingSupply[i], prior.remainingDemand[j]))
        expect(step.remainingSupply[i]).toBe(prior.remainingSupply[i] - step.quantity!)
        expect(step.remainingDemand[j]).toBe(prior.remainingDemand[j] - step.quantity!)
        const rows = prior.remainingSupply.flatMap((value, a) => value > 0 ? [a] : [])
        const cols = prior.remainingDemand.flatMap((value, b) => value > 0 ? [b] : [])
        if (method === 'northwest') expect(step.selected).toEqual([rows[0], cols[0]])
        if (method === 'leastCost') expect(costs[i][j]).toBe(Math.min(...rows.flatMap(a => cols.map(b => costs[a][b]))))
        if (method === 'vogel') {
          expect(step.penalties?.length).toBe(rows.length + cols.length)
          for (const penalty of step.penalties!) {
            const values = (penalty.axis === 'origin' ? cols.map(b => costs[penalty.index][b]) :
              rows.map(a => costs[a][penalty.index])).sort((a, b) => a - b)
            expect(penalty.value).toBe(values.length > 1 ? values[1] - values[0] : null)
          }
        }
      })
      r.optimizationSteps.forEach((step, k) => {
        const prior = r.optimizationSteps[k - 1] ?? completed
        const { u, v } = step.potentials!
        prior.basis.forEach(([i, j]) => expect(u[i] + v[j]).toBeCloseTo(costs[i][j]))
        step.reducedCosts!.forEach((row, i) => row.forEach((delta, j) => expect(delta).toBeCloseTo(costs[i][j] - u[i] - v[j])))
        if (!step.cycle) return
        expect(step.cycle.length % 2).toBe(0)
        const min = Math.min(...step.cycle.filter(edge => edge.sign < 0).map(({ cell: [i, j] }) => prior.allocations[i][j]))
        expect(step.theta).toBeCloseTo(min)
        step.cycle.forEach(({ cell: [i, j], sign }, index) => {
          const next = step.cycle![(index + 1) % step.cycle!.length].cell
          expect(i === next[0] || j === next[1]).toBe(true)
          expect(sign).toBe(index % 2 ? -1 : 1)
          expect(step.allocations[i][j]).toBeCloseTo(prior.allocations[i][j] + sign * min)
        })
        expect(step.cost).toBeLessThanOrEqual(prior.cost)
      })
      r.allocations.forEach((row, i) => expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(supply[i]))
      demand.forEach((quantity, j) => expect(r.allocations.reduce((value, row) => value + row[j], 0)).toBeCloseTo(quantity))
      expect(r.certificate?.gap).toBeCloseTo(0)
      expect(r.certificate?.dualResidual).toBeCloseTo(0)
    }
  })
  it('conserva una base factible con costo 160 y permite una parada explícita', () => {
    const p = ownTransport[1].p
    const initial = solveTransport(p, 'northwest', false)
    expect(initial).toMatchObject({ status: 'feasible', totalCost: 160, degenerate: true })
    expect(solveTransport(p, 'northwest', true, { maxIterations: 0 }).status).toBe('iteration_limit')
    expect(solveTransport(ownTransport[5].p, 'northwest').alternative).toBe('verified')
    expect(solveTransport(transport([[0, 0], [0, 0]], [0, 0], [0, 0]), 'northwest').alternative).toBe('candidate')
    expect(solveTransport(transport([[1]], [0], [0]), 'northwest')).toMatchObject({ status: 'optimal', totalCost: 0 })
    expect(solveTransport(transport([[1]], [-1], [0]), 'northwest').status).toBe('invalid_input')
  })
})
