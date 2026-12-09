import type { LinearProblem, TransportProblem } from '../lib/solvers/types'

export function enumerateVertices2D(problem: LinearProblem) {
  const requirements = [...problem.constraints,
    { coefficients: [1, 0], rhs: 0, relation: '>=' },
    { coefficients: [0, 1], rhs: 0, relation: '>=' }]
  const candidates: number[] = []
  for (let i = 0; i < requirements.length; i++) {
    for (let j = i + 1; j < requirements.length; j++) {
      const { coefficients: [a, b], rhs: r } = requirements[i]
      const { coefficients: [c, d], rhs: s } = requirements[j]
      const det = a * d - b * c
      if (det === 0) continue
      const x = (r * d - b * s) / det
      const y = (a * s - r * c) / det
      if (requirements.every(row => {
        const residual = row.coefficients[0] * x + row.coefficients[1] * y - row.rhs
        return row.relation === '<=' ? residual <= 1e-8 : row.relation === '>=' ? residual >= -1e-8 : Math.abs(residual) <= 1e-8
      })) candidates.push(problem.objective[0] * x + problem.objective[1] * y)
    }
  }
  return candidates.length ? (problem.sense === 'max' ? Math.max : Math.min)(...candidates) : undefined
}

export function enumerateIntegerTransport(problem: TransportProblem) {
  const supply = [...problem.supply]
  const demand = [...problem.demand]
  const costs = problem.costs.map(row => [...row])
  const delta = supply.reduce((a, b) => a + b, 0) - demand.reduce((a, b) => a + b, 0)
  if (delta > 0) {
    demand.push(delta)
    costs.forEach(row => row.push(problem.dummyCost ?? 0))
  }
  if (delta < 0) {
    supply.push(-delta)
    costs.push(demand.map(() => problem.dummyCost ?? 0))
  }
  const n = demand.length
  let best = Infinity
  const visit = (index: number, subtotal: number) => {
    if (index === supply.length * n) {
      if (demand.every(value => value === 0)) best = Math.min(best, subtotal)
      return
    }
    const i = Math.floor(index / n)
    const j = index % n
    const maximum = Math.min(supply[i], demand[j])
    const minimum = j === n - 1 ? supply[i] : i === supply.length - 1 ? demand[j] : 0
    for (let value = minimum; value <= maximum; value++) {
      supply[i] -= value
      demand[j] -= value
      visit(index + 1, subtotal + value * costs[i][j])
      supply[i] += value
      demand[j] += value
    }
  }
  visit(0, 0)
  return best
}

// Oráculo por camino aumentante más corto, usado solo para instancias académicas grandes.
export function flowOracle(problem: TransportProblem) {
  const supply = [...problem.supply]
  const demand = [...problem.demand]
  const costs = problem.costs.map(row => [...row])
  const delta = supply.reduce((a, b) => a + b, 0) - demand.reduce((a, b) => a + b, 0)
  if (delta > 0) {
    demand.push(delta)
    costs.forEach(row => row.push(problem.dummyCost ?? 0))
  }
  if (delta < 0) {
    supply.push(-delta)
    costs.push(demand.map(() => problem.dummyCost ?? 0))
  }
  const total = supply.reduce((a, b) => a + b, 0)
  const sink = 1 + supply.length + demand.length
  const edges: { from: number; to: number; capacity: number; cost: number }[] = []
  const add = (from: number, to: number, capacity: number, cost: number) => {
    edges.push({ from, to, capacity, cost }, { from: to, to: from, capacity: 0, cost: -cost })
  }
  supply.forEach((quantity, i) => add(0, 1 + i, quantity, 0))
  demand.forEach((quantity, j) => add(1 + supply.length + j, sink, quantity, 0))
  costs.forEach((row, i) => row.forEach((cost, j) => add(1 + i, 1 + supply.length + j, total, cost)))
  let sent = 0
  let cost = 0
  while (sent < total) {
    const distance = Array<number>(sink + 1).fill(Infinity)
    const previous = Array<number>(sink + 1).fill(-1)
    distance[0] = 0
    for (let pass = 0; pass < sink; pass++) {
      edges.forEach((edge, i) => {
        const next = distance[edge.from] + edge.cost
        if (edge.capacity <= 0 || next >= distance[edge.to]) return
        distance[edge.to] = next
        previous[edge.to] = i
      })
    }
    const path: number[] = []
    for (let node = sink; node !== 0; ) {
      const index = previous[node]
      if (index < 0 || path.length > sink) throw new Error('Camino inválido en el oráculo')
      path.push(index)
      node = edges[index].from
    }
    const amount = Math.min(...path.map(i => edges[i].capacity))
    for (const i of path) {
      edges[i].capacity -= amount
      edges[i ^ 1].capacity += amount
      cost += amount * edges[i].cost
    }
    sent += amount
  }
  return cost
}
