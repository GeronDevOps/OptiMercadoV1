import { invert } from './gaussJordan'
import { clean, dot } from './numeric'
import type { Certificate, NormalizedConstraint, Range, Sensitivity } from './types'

function interval(baseValue: number, terms: readonly { constant: number; slope: number }[], epsilon: number): Range {
  let lower = -Infinity
  let upper = Infinity
  for (const { constant, slope } of terms) {
    if (slope > epsilon) upper = Math.min(upper, baseValue + Math.max(0, -constant) / slope)
    if (slope < -epsilon) lower = Math.max(lower, baseValue + Math.max(0, -constant) / slope)
  }
  return { lower: Number.isFinite(lower) ? lower : null, upper: Number.isFinite(upper) ? upper : null }
}

export function analyzeBasis(
  a: readonly (readonly number[])[], normalized: readonly NormalizedConstraint[],
  basis: readonly number[], cost: readonly number[], originalCost: readonly number[],
  sense: 1 | -1, primal: number, primalResidual: number, epsilon: number,
): { sensitivity: Sensitivity; certificate: Certificate; dualScale: number } {
  const inverse = invert(a.map(row => basis.map(column => row[column])), epsilon)
  const basicCost = basis.map(column => cost[column])
  const dual = normalized.map((_, j) => dot(basicCost, inverse.map(row => row[j])))
  const columns = cost.map((_, j) => a.map(row => row[j]))
  const reduced = cost.map((value, j) => value - dot(dual, columns[j]))
  const dualScale = Math.max(1, ...cost.map(Math.abs), ...columns.map(column => dot(dual.map(Math.abs), column.map(Math.abs))))
  const basicValues = inverse.map(row => dot(row, normalized.map(item => item.rhs)))
  const nonBasic = cost.map((_, j) => j).filter(j => !basis.includes(j))
  const transformed = columns.map(column => inverse.map(row => dot(row, column)))
  const objectiveRanges = originalCost.map((value, j) => {
    const row = basis.indexOf(j)
    return interval(value, nonBasic.map(k => ({
      constant: clean(reduced[k], epsilon),
      slope: sense * (row === -1 ? Number(j === k) : -transformed[k][row]),
    })), epsilon)
  })
  const rhsRanges = normalized.map(({ rhs, multiplier }, j) => interval(rhs * multiplier, basicValues.map((value, i) => ({
    constant: -value,
    slope: -inverse[i][j] * multiplier,
  })), epsilon))
  const dualObjective = sense * dot(dual, normalized.map(row => row.rhs))
  const dualResidual = Math.max(0, ...reduced, ...basis.map(j => Math.abs(reduced[j])))
  return {
    sensitivity: {
      shadowPrices: dual.map((value, j) => clean(value * sense * normalized[j].multiplier, epsilon)),
      reducedCosts: reduced.slice(0, originalCost.length).map(value => clean(value * sense, epsilon)),
      objectiveRanges, rhsRanges,
    },
    certificate: { primalResidual, dualResidual, dualObjective, gap: Math.abs(primal - dualObjective) },
    dualScale,
  }
}
