import { solverSettings, validateTransport } from '../validation/problems'
import { optimizeModi } from './modi'
import { copyMatrix, sum, zeros } from './numeric'
import { cellsOf, compareCell, completeBasis, transportCost, verifyNetwork } from './transportBasis'
import { vogelSelection } from './vogel'
import { METHODS, METHOD_NAMES } from './types'
import type { BalancedTransport, Cell, Method, Named, Penalty, SolverOptions, TransportProblem, TransportResult, TransportStep } from './types'

function dummyName(names: readonly Named[], axis: 'origin' | 'destination'): Named {
  let id = `dummy-${axis}`
  while (names.some(item => item.id === id)) id += '-'
  return { id, name: axis === 'origin' ? 'Origen ficticio · faltante' : 'Destino ficticio · excedente' }
}

export function balanceTransport(p: TransportProblem): BalancedTransport {
  const difference = sum(p.supply) - sum(p.demand)
  const cost = p.dummyCost ?? 0
  const roundoff = 8 * Number.EPSILON * Math.max(1, sum(p.supply), sum(p.demand))
  if (difference > roundoff) return { ...p,
    destinations: [...p.destinations, dummyName(p.destinations, 'destination')],
    demand: [...p.demand, difference], costs: p.costs.map(row => [...row, cost]),
    dummy: { axis: 'destination', index: p.demand.length, amount: difference, cost },
  }
  if (difference < -roundoff) return { ...p,
    origins: [...p.origins, dummyName(p.origins, 'origin')],
    supply: [...p.supply, -difference], costs: [...p.costs, p.demand.map(() => cost)],
    dummy: { axis: 'origin', index: p.supply.length, amount: -difference, cost },
  }
  return { ...p }
}

export function solveTransport(problem: TransportProblem, method: Method, optimize = true, options?: SolverOptions): TransportResult {
  const initialSteps: TransportStep[] = []
  const diagnostics = validateTransport(problem)
  const fallback = { method, initialSteps, optimizationSteps: [], allocations: [], diagnostics }
  if (!METHODS.includes(method)) diagnostics.push('Método de transporte desconocido.')
  if (diagnostics.length) return { ...fallback, status: 'invalid_input' }
  try {
    const { epsilon, maxIterations } = solverSettings(options)
    const balanced = balanceTransport(problem)
    const supply = [...balanced.supply]
    const demand = [...balanced.demand]
    const allocations = zeros(supply.length, demand.length)
    const candidates = cellsOf(allocations)
    const basis: Cell[] = []
    const snapshot = (explanation: string, extra: Partial<TransportStep> = {}) => {
      initialSteps.push({ explanation, allocations: copyMatrix(allocations), basis: [...basis],
        remainingSupply: [...supply], remainingDemand: [...demand], cost: transportCost(balanced.costs, allocations), ...extra })
    }
    snapshot(`Matriz balanceada para iniciar por ${METHOD_NAMES[method]}.`)
    while (true) {
      const active = candidates.filter(([i, j]) => supply[i] > 0 && demand[j] > 0)
      if (!active.length) break
      let selected = active[0]
      let penalties: readonly Penalty[] | undefined
      if (method === 'vogel') ({ selected, penalties } = vogelSelection(balanced, active, supply, demand))
      if (method === 'leastCost') {
        const cost = ([i, j]: Cell) => balanced.costs[i][j]
        const quantity = ([i, j]: Cell) => Math.min(supply[i], demand[j])
        selected = active.reduce((best, cell) => (cost(cell) - cost(best) || quantity(best) - quantity(cell) ||
          compareCell(cell, best)) < 0 ? cell : best)
      }
      const [i, j] = selected
      const quantity = Math.min(supply[i], demand[j])
      allocations[i][j] = quantity
      supply[i] -= quantity
      demand[j] -= quantity
      basis.push(selected)
      snapshot(`${METHOD_NAMES[method]} asigna el mínimo entre oferta y demanda activas en la celda seleccionada.`,
        { selected, quantity, penalties })
    }
    basis.splice(0, basis.length, ...completeBasis(allocations, epsilon))
    snapshot('Se completa el árbol básico con celdas de asignación cero cuando hacen falta.')
    const initialCost = transportCost(balanced.costs, allocations)
    const result = { ...fallback, balanced, initialCost, totalCost: initialCost, allocations }
    if (!verifyNetwork(balanced, allocations, basis, epsilon)) {
      diagnostics.push('La asignación inicial no superó la verificación de balance y base.')
      return { ...result, status: 'numerical_error' }
    }
    if (optimize) return { ...result, ...optimizeModi(balanced, allocations, basis, epsilon, maxIterations) }
    // Una base aproximada es factible; no se le asigna un estado de optimalidad.
    return { ...result, status: 'feasible', degenerate: basis.some(([i, j]) => allocations[i][j] === 0) }
  } catch (error) {
    diagnostics.push(error instanceof Error ? error.message : 'Error de transporte.')
    return { ...fallback, status: 'numerical_error' }
  }
}
