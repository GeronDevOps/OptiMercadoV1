import { close, dot, sum } from './numeric'
import type { BalancedTransport, Cell } from './types'

export const compareCell = (a: Cell, b: Cell) => a[0] - b[0] || a[1] - b[1]
export const keyOf = ([i, j]: Cell) => `${i}:${j}`
export const cellsOf = (matrix: readonly (readonly number[])[]): Cell[] =>
  matrix.flatMap((row, i) => row.map((_, j): Cell => [i, j]))
export const transportCost = (costs: readonly (readonly number[])[], allocations: readonly (readonly number[])[]) =>
  sum(allocations.map((row, i) => dot(row, costs[i])))

export function completeBasis(matrix: readonly (readonly number[])[], epsilon: number): Cell[] {
  const m = matrix.length
  const n = matrix[0].length
  const parent = Array.from({ length: m + n }, (_, i) => i)
  const root = (i: number): number => parent[i] === i ? i : (parent[i] = root(parent[i]))
  const cells = cellsOf(matrix)
  const sorted = [...cells.filter(([i, j]) => matrix[i][j] > 0), ...cells.filter(([i, j]) => matrix[i][j] <= 0)]
  const basis: Cell[] = []
  for (const cell of sorted) {
    const [i, j] = cell
    const a = root(i)
    const b = root(m + j)
    if (a === b) {
      if (matrix[i][j] > epsilon) throw new Error('Las celdas positivas forman un ciclo.')
      continue
    }
    parent[a] = b
    basis.push(cell)
  }
  return basis.sort(compareCell)
}

export function linksOf(basis: readonly Cell[], m: number, n: number) {
  const links: { node: number; cell: Cell }[][] = Array.from({ length: m + n }, () => [])
  for (const cell of basis) {
    const [i, j] = cell
    links[i].push({ node: m + j, cell })
    links[m + j].push({ node: i, cell })
  }
  return links
}

export function verifyNetwork(p: BalancedTransport, allocations: readonly (readonly number[])[], basis: readonly Cell[], epsilon: number) {
  const m = p.supply.length
  const n = p.demand.length
  if (basis.length !== m + n - 1 || new Set(basis.map(keyOf)).size !== basis.length) return false
  const links = linksOf(basis, m, n)
  const seen = new Set<number>([0])
  const visit = [0]
  for (const node of visit) {
    for (const link of links[node]) {
      if (seen.has(link.node)) continue
      seen.add(link.node)
      visit.push(link.node)
    }
  }
  const keys = new Set(basis.map(keyOf))
  return seen.size === m + n &&
    allocations.every((row, i) => close(sum(row), p.supply[i], epsilon) &&
      row.every((value, j) => Number.isFinite(value) && value >= -epsilon && (value <= epsilon || keys.has(keyOf([i, j]))))) &&
    p.demand.every((demand, j) => close(sum(allocations.map(row => row[j])), demand, epsilon))
}
