import { copyMatrix, finiteMatrix } from './numeric'
import type { RowOperation } from './types'

export function pivotMatrix(input: readonly (readonly number[])[], row: number, column: number, epsilon = 1e-9) {
  const width = input[0]?.length ?? 0
  const pivot = input[row]?.[column]
  if (!input.every(values => values.length === width) || !finiteMatrix(input) ||
      !Number.isFinite(pivot) || Math.abs(pivot) <= epsilon) {
    throw new Error('Pivote nulo, inexistente o matriz no válida.')
  }
  const matrix = copyMatrix(input)
  const operations: RowOperation[] = []
  const before = matrix[row]
  const divided = before.map(value => value / pivot)
  divided[column] = 1
  matrix[row] = divided
  operations.push({ row, factor: pivot, kind: 'divide', before, after: divided })
  for (let index = 0; index < matrix.length; index++) {
    const current = matrix[index]
    const factor = current[column]
    if (index === row || factor === 0) continue
    const after = current.map((value, j) => value - factor * divided[j])
    after[column] = 0
    matrix[index] = after
    operations.push({ row: index, source: row, factor, kind: 'subtract', before: current, after })
  }
  if (!finiteMatrix(matrix)) throw new Error('La operación produjo un valor no finito.')
  return { matrix, operations }
}

export function invert(matrix: readonly (readonly number[])[], epsilon: number): number[][] {
  const n = matrix.length
  let augmented = matrix.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => Number(i === j))])
  for (let column = 0; column < n; column++) {
    let row = column
    for (let index = column + 1; index < n; index++) {
      if (Math.abs(augmented[index][column]) > Math.abs(augmented[row][column])) row = index
    }
    ;[augmented[row], augmented[column]] = [augmented[column], augmented[row]]
    augmented = pivotMatrix(augmented, column, column, epsilon).matrix
  }
  return augmented.map(row => row.slice(n))
}
