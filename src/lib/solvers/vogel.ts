import type { BalancedTransport, Cell, Penalty } from './types'
import { compareCell } from './transportBasis'

export function vogelSelection(p: BalancedTransport, active: readonly Cell[], supply: readonly number[], demand: readonly number[]) {
  const cost = ([i, j]: Cell) => p.costs[i][j]
  const quantity = ([i, j]: Cell) => Math.min(supply[i], demand[j])
  const compare = (a: Cell, b: Cell) => cost(a) - cost(b) || quantity(b) - quantity(a) || compareCell(a, b)
  const penalties: Penalty[] = []
  for (const axis of ['origin', 'destination'] as const) {
    const dimension = axis === 'origin' ? 0 : 1
    const count = dimension === 0 ? supply.length : demand.length
    for (let index = 0; index < count; index++) {
      const candidates = active.filter(cell => cell[dimension] === index).sort(compare)
      if (!candidates.length) continue
      const [best, second] = candidates
      penalties.push({ axis, index, best, value: second ? cost(second) - cost(best) : null })
    }
  }
  const ranked = [...penalties].sort((a, b) => {
    if (a.value === null && b.value !== null) return -1
    if (b.value === null && a.value !== null) return 1
    return (b.value ?? 0) - (a.value ?? 0) || compare(a.best, b.best)
  })
  return { selected: ranked[0].best, penalties }
}
