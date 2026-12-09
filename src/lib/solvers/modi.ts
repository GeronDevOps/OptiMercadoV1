import { clean, close, copyMatrix, dot, sum } from './numeric'
import { cellsOf, compareCell, keyOf, linksOf, transportCost, verifyNetwork } from './transportBasis'
import type { BalancedTransport, Cell, Certificate, TransportResult, TransportStep } from './types'

export function optimizeModi(
  p: BalancedTransport, initial: readonly (readonly number[])[], initialBasis: readonly Cell[],
  epsilon: number, maxIterations: number,
): Pick<TransportResult, 'allocations' | 'status' | 'totalCost' | 'optimizationSteps' | 'diagnostics' | 'certificate' | 'degenerate' | 'alternative'> {
  const m = p.supply.length
  const n = p.demand.length
  const all = cellsOf(p.costs)
  const allocations = copyMatrix(initial)
  let basis = [...initialBasis]
  let totalCost = transportCost(p.costs, allocations)
  const steps: TransportStep[] = []
  const seen = new Set<string>()
  const stop = (status: TransportResult['status'], message?: string, extra?: { certificate: Certificate; alternative?: TransportResult['alternative'] }) =>
    ({ status, allocations, totalCost, optimizationSteps: steps, diagnostics: message ? [message] : [],
      degenerate: basis.some(([i, j]) => allocations[i][j] <= epsilon), ...extra })
  if (!verifyNetwork(p, allocations, basis, epsilon)) return stop('numerical_error', 'La base inicial no satisface el balance o no es un árbol.')
  for (let iteration = 0; ; iteration++) {
    const keys = new Set(basis.map(keyOf))
    const signature = [...keys].join('|')
    if (seen.has(signature)) return stop('numerical_error', 'Se detectó una base repetida.')
    seen.add(signature)
    const links = linksOf(basis, m, n)
    const potentials = Array<number | undefined>(m + n).fill(undefined)
    potentials[0] = 0
    const visit = [0]
    for (const node of visit) {
      for (const { node: next, cell: [i, j] } of links[node]) {
        if (potentials[next] !== undefined) continue
        potentials[next] = p.costs[i][j] - potentials[node]!
        visit.push(next)
      }
    }
    const u = potentials.slice(0, m).map(value => value!)
    const v = potentials.slice(m).map(value => value!)
    const reducedCosts = p.costs.map((row, i) => row.map((cost, j) => clean(cost - u[i] - v[j], epsilon)))
    const nonBasic = all.filter(cell => !keys.has(keyOf(cell)))
    const entering = nonBasic.find(([i, j]) => reducedCosts[i][j] < -epsilon)
    const cycleOf = ([row, col]: Cell) => {
      const parents: ({ from: number; cell: Cell } | undefined)[] = Array(m + n).fill(undefined)
      const queue = [row]
      const visited = new Set<number>(queue)
      for (const node of queue) {
        if (node === m + col) break
        for (const link of links[node]) {
          if (visited.has(link.node)) continue
          visited.add(link.node)
          parents[link.node] = { from: node, cell: link.cell }
          queue.push(link.node)
        }
      }
      const path: { cell: Cell; sign: 1 | -1 }[] = [{ cell: [row, col], sign: 1 }]
      for (let node = m + col; node !== row; ) {
        const parent = parents[node]
        if (!parent) throw new Error('No se encontró el ciclo fundamental.')
        path.push({ cell: parent.cell, sign: path.length % 2 === 1 ? -1 : 1 })
        node = parent.from
      }
      return path
    }
    const balances = { remainingSupply: p.supply.map(() => 0), remainingDemand: p.demand.map(() => 0) }
    if (!entering) {
      const primalResidual = Math.max(0,
        ...allocations.map((row, i) => Math.abs(sum(row) - p.supply[i])),
        ...p.demand.map((d, j) => Math.abs(sum(allocations.map(row => row[j])) - d)))
      const dualResidual = Math.max(0, ...reducedCosts.flat().map(value => -value),
        ...basis.map(([i, j]) => Math.abs(reducedCosts[i][j])))
      const dualObjective = dot(u, p.supply) + dot(v, p.demand)
      const certificate = { primalResidual, dualResidual, dualObjective, gap: Math.abs(totalCost - dualObjective) }
      let alternative: TransportResult['alternative']
      for (const [i, j] of nonBasic) {
        if (Math.abs(reducedCosts[i][j]) > epsilon) continue
        alternative ??= 'candidate'
        if (cycleOf([i, j]).every(({ cell: [a, b], sign }) => sign === 1 || allocations[a][b] > epsilon)) alternative = 'verified'
      }
      steps.push({ ...balances, allocations: copyMatrix(allocations), basis: [...basis], potentials: { u, v },
        reducedCosts, cost: totalCost, explanation: 'Los costos reducidos de las celdas no básicas son no negativos.' })
      if (!close(totalCost, dualObjective, epsilon) || dualResidual > epsilon * Math.max(1, ...p.costs.flat().map(Math.abs))) {
        return stop('numerical_error', 'El certificado dual de MODI no superó la tolerancia.')
      }
      return stop('optimal', undefined, { certificate, alternative })
    }
    if (iteration >= maxIterations) return stop('iteration_limit', 'Se agotó el número permitido de pivotes MODI.')
    const cycle = cycleOf(entering)
    const minus = cycle.filter(edge => edge.sign === -1).map(edge => edge.cell)
    const theta = Math.min(...minus.map(([i, j]) => allocations[i][j]))
    const leaving = minus.filter(([i, j]) => allocations[i][j] === theta).sort(compareCell)[0]
    const next = copyMatrix(allocations)
    for (const { cell: [i, j], sign } of cycle) next[i][j] += sign * theta
    const nextBasis = [...basis.filter(cell => keyOf(cell) !== keyOf(leaving)), entering].sort(compareCell)
    const cost = transportCost(p.costs, next)
    if (!verifyNetwork(p, next, nextBasis, epsilon) || (cost > totalCost && !close(totalCost, cost, epsilon))) {
      return stop('numerical_error', 'El pivote no conservó balance, árbol o costo no creciente.')
    }
    next.forEach((row, i) => { allocations[i] = row })
    basis = nextBasis
    steps.push({ ...balances, allocations: copyMatrix(allocations), basis: [...basis], potentials: { u, v },
      reducedCosts, cycle, selected: entering, leaving, theta, previousCost: totalCost, cost,
      explanation: theta === 0
        ? 'Pivote degenerado. El ciclo cambia la base con θ = 0 y conserva las asignaciones.'
        : 'Se suma θ en las celdas positivas y se resta en las negativas. Los potenciales corresponden a la base anterior.' })
    totalCost = cost
  }
}
