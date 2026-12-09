import { pivotMatrix } from './gaussJordan'
import { clean, close, copyMatrix, dot, finiteMatrix } from './numeric'
import { analyzeBasis } from './sensitivity'
import { solverSettings, validateLinear } from '../validation/problems'
import type { Column, LinearProblem, NormalizedConstraint, SimplexResult, SolverOptions, Status, TableauStep } from './types'

export function solveSimplex(problem: LinearProblem, options?: SolverOptions): SimplexResult {
  const steps: TableauStep[] = []
  const normalized: NormalizedConstraint[] = []
  const diagnostics = validateLinear(problem)
  const result = (status: Status, fields: Partial<SimplexResult> = {}): SimplexResult =>
    ({ status, steps, normalized, diagnostics, ...fields })
  if (diagnostics.length) return result('invalid_input')
  try {
    const { epsilon, maxIterations } = solverSettings(options)
    const n = problem.variables.length
    const sign = problem.sense === 'max' ? 1 : -1
    for (const row of problem.constraints) {
      const multiplier = row.rhs < 0 ? -1 : 1
      const relation = multiplier === 1 || row.relation === '=' ? row.relation : row.relation === '>=' ? '<=' : '>='
      normalized.push({ ...row, multiplier, relation,
        rhs: row.rhs * multiplier, coefficients: row.coefficients.map(value => value * multiplier),
      })
    }

    let columns: Column[] = problem.variables.map(variable => ({ ...variable, kind: 'decision' }))
    let basis: number[] = []
    const addColumn = (kind: Column['kind'], row: number, prefix: string) => {
      columns.push({ id: `aux-${columns.length}`, name: `${prefix}${row + 1}`, kind, constraint: normalized[row].id })
      return columns.length - 1
    }
    const extras = normalized.map(({ relation }, row) => {
      const entries: { index: number; coefficient: number }[] = []
      if (relation === '<=') entries.push({ index: addColumn('slack', row, 'h'), coefficient: 1 })
      if (relation === '>=') entries.push({ index: addColumn('surplus', row, 'e'), coefficient: -1 })
      if (relation !== '<=') entries.push({ index: addColumn('artificial', row, 'a'), coefficient: 1 })
      basis.push(entries[entries.length - 1].index)
      return entries
    })
    let standard = normalized.map((row, i) => {
      const values = [...row.coefficients, ...Array<number>(columns.length - n).fill(0)]
      for (const { index, coefficient } of extras[i]) values[index] = coefficient
      return values
    })
    let matrix = standard.map((row, i) => [...row, normalized[i].rhs])
    let phase: 1 | 2 = columns.some(column => column.kind === 'artificial') ? 1 : 2
    let iterations = 0
    let redundant = false
    const snapshot = (kind: TableauStep['kind'], explanation: string, extra: Partial<TableauStep> = {}) => {
      steps.push({ phase, kind, explanation, matrix: copyMatrix(matrix), columns: [...columns], basis: [...basis],
        rowOperations: [], ...extra })
    }
    const costOriginal = () => columns.map((_, i) => i < n ? sign * problem.objective[i] : 0)
    const setObjective = (costs: number[], replace = false) => {
      const objective = [...costs.map(value => -value), 0]
      for (const [i, basic] of basis.entries()) {
        const factor = costs[basic]
        if (factor === 0) continue
        for (const [j, value] of matrix[i].entries()) objective[j] += factor * value
        objective[basic] = 0
      }
      if (replace) matrix[basis.length] = objective
      else matrix.push(objective)
      if (!finiteMatrix(matrix)) throw new Error('El tableau contiene valores no finitos.')
    }
    const pivot = (row: number, entering: number, ratios?: (number | null)[]) => {
      const leaving = basis[row]
      const value = matrix[row][entering]
      const next = pivotMatrix(matrix, row, entering, epsilon)
      matrix = next.matrix
      basis[row] = entering
      iterations++
      snapshot('pivot', `Entra ${columns[entering].name} y sale ${columns[leaving].name}. Se transforma la columna pivote en un vector unitario.`, {
        entering, leaving, pivot: { row, column: entering, value }, ratios, rowOperations: next.operations,
      })
    }
    const values = (size: number) => {
      const solution = Array<number>(size).fill(0)
      basis.forEach((column, row) => { if (column < size) solution[column] = clean(matrix[row][columns.length], epsilon) })
      return solution
    }
    const run = (): { status: Status; entering?: number } => {
      while (true) {
        const objective = matrix[basis.length]
        const entering = columns.findIndex((_, j) => objective[j] < -epsilon && !basis.includes(j))
        if (entering === -1) return { status: 'optimal' }
        const ratios = basis.map((_, row) => matrix[row][entering] > epsilon
          ? Math.max(0, matrix[row][columns.length]) / matrix[row][entering] : null)
        if (ratios.some(value => value !== null && !Number.isFinite(value))) return { status: 'numerical_error' }
        let selected = -1
        for (const [row, ratio] of ratios.entries()) {
          if (ratio === null) continue
          const best = selected === -1 ? null : ratios[selected]
          const tie = best !== null && Math.abs(ratio - best) <= epsilon
          if (best === null || (tie ? basis[row] < basis[selected] : ratio < best)) selected = row
        }
        if (selected === -1) {
          snapshot('end', 'La columna entrante carece de coeficientes positivos elegibles.', { entering, ratios })
          return { status: 'unbounded', entering }
        }
        if (iterations >= maxIterations) return { status: 'iteration_limit' }
        pivot(selected, entering, ratios)
        if (basis.some((_, i) => matrix[i][columns.length] < -epsilon)) return { status: 'numerical_error' }
      }
    }
    setObjective(phase === 1 ? columns.map(column => column.kind === 'artificial' ? -1 : 0) : costOriginal())
    snapshot('initial', phase === 1 ? 'Fase I. Se maximiza el negativo de la suma de artificiales con objetivo canónico.' :
      'Fase II. Las holguras forman la base inicial y el objetivo está en convención de maximización.')
    if (phase === 1) {
      const first = run()
      if (first.status !== 'optimal') return result(first.status === 'unbounded' ? 'numerical_error' : first.status)
      const artificialValues = values(columns.length)
      const artificialSum = columns.reduce((sum, column, j) => sum + (column.kind === 'artificial' ? artificialValues[j] : 0), 0)
      if (artificialSum > epsilon) {
        snapshot('end', 'La suma mínima de variables artificiales es positiva. El modelo original es infactible.')
        return result('infeasible', { artificialSum })
      }
      for (let row = 0; row < basis.length; row++) {
        if (columns[basis[row]].kind !== 'artificial') continue
        const entering = columns.findIndex((column, j) =>
          column.kind !== 'artificial' && !basis.includes(j) && Math.abs(matrix[row][j]) > epsilon)
        if (entering !== -1) {
          if (iterations >= maxIterations) return result('iteration_limit')
          pivot(row, entering)
          continue
        }
        redundant = true
        matrix.splice(row, 1)
        basis.splice(row, 1)
        row--
        snapshot('redundant', 'Se elimina una fila redundante con artificial básica de valor cero.')
      }
      const kept = columns.map((_, j) => j).filter(j => columns[j].kind !== 'artificial')
      const rhs = columns.length
      columns = kept.map(j => columns[j])
      basis = basis.map(j => kept.indexOf(j))
      standard = standard.map(row => kept.map(j => row[j]))
      matrix = matrix.map(row => [...kept.map(j => row[j]), row[rhs]])
      phase = 2
      setObjective(costOriginal(), true)
      snapshot('transition', 'Fase II. Se retiran las columnas artificiales y se reconstruye el objetivo original en la base actual.')
    }

    const stop = run()
    if (stop.status === 'unbounded' && stop.entering !== undefined) {
      const entering = stop.entering
      const ray = problem.variables.map((_, j) => {
        const row = basis.indexOf(j)
        return row === -1 ? Number(j === entering) : -matrix[row][entering]
      })
      const rayValid = ray.every(value => value >= -epsilon) && sign * dot(problem.objective, ray) > epsilon &&
        problem.constraints.every(row => constraintViolation(row.relation, dot(row.coefficients, ray), 0) <=
          epsilon * Math.max(1, dot(row.coefficients.map(Math.abs), ray.map(Math.abs))))
      if (!rayValid) {
        diagnostics.push('La dirección de no acotación no superó la verificación en el modelo original.')
        return result('numerical_error')
      }
      return result('unbounded', { solution: values(n), ray })
    }
    if (stop.status !== 'optimal') return result(stop.status)

    const solution = values(n)
    const objective = dot(problem.objective, solution)
    let primalResidual = Math.max(0, ...solution.map(value => -value))
    let valid = solution.every(value => value >= -epsilon) && close(sign * objective, matrix[basis.length][columns.length], epsilon)
    for (const row of problem.constraints) {
      const lhs = dot(row.coefficients, solution)
      const violation = constraintViolation(row.relation, lhs, row.rhs)
      primalResidual = Math.max(primalResidual, violation)
      if (violation > epsilon * Math.max(1, Math.abs(lhs), Math.abs(row.rhs))) valid = false
    }
    const degenerate = basis.some((_, row) => Math.abs(matrix[row][columns.length]) <= epsilon)
    let alternative: SimplexResult['alternative']
    for (const [j, value] of matrix[basis.length].slice(0, columns.length).entries()) {
      if (basis.includes(j) || Math.abs(value) > epsilon) continue
      alternative ??= 'candidate'
      const direction = problem.variables.map((_, k) => {
        const row = basis.indexOf(k)
        return row === -1 ? Number(j === k) : -matrix[row][j]
      })
      if (!direction.some(value => Math.abs(value) > epsilon)) continue
      const upper = Math.min(Infinity, ...basis.flatMap((_, row) =>
        matrix[row][j] > epsilon ? [matrix[row][columns.length] / matrix[row][j]] : []))
      if (upper <= 0) continue
      const shift = Math.min(1, upper)
      const other = solution.map((value, k) => value + shift * direction[k])
      const distinct = other.some((value, k) => Math.abs(value - solution[k]) > epsilon)
      const feasible = other.every(value => value >= -epsilon) && problem.constraints.every(row => {
        const lhs = dot(row.coefficients, other)
        return constraintViolation(row.relation, lhs, row.rhs) <= epsilon * Math.max(1, Math.abs(lhs), Math.abs(row.rhs))
      })
      if (distinct && feasible && close(objective, dot(problem.objective, other), epsilon)) alternative = 'verified'
    }
    const fields = { solution, objective, primalResidual, degenerate, alternative }
    if (!valid || !Number.isFinite(objective)) {
      diagnostics.push('La solución no superó la verificación contra el modelo original.')
      return result('numerical_error', fields)
    }
    snapshot('end', 'No quedan columnas con mejora elegible. Se verifica la solución en el modelo original.')
    if (redundant) {
      diagnostics.push('La eliminación de filas redundantes impide asignar con fiabilidad los precios sombra a las restricciones originales.')
      return result('optimal', fields)
    }
    try {
      const { sensitivity, certificate, dualScale } = analyzeBasis(standard, normalized, basis, costOriginal(),
        problem.objective, sign, objective, primalResidual, epsilon)
      if (!Object.values(certificate).every(Number.isFinite) || certificate.dualResidual > epsilon * dualScale ||
          !close(objective, certificate.dualObjective, epsilon)) {
        diagnostics.push('El certificado dual no superó la tolerancia.')
        return result('numerical_error', { ...fields, certificate })
      }
      return result('optimal', { ...fields, sensitivity, certificate })
    } catch {
      diagnostics.push('No se pudo reconstruir la base numéricamente para certificar el óptimo.')
      return result('numerical_error', fields)
    }
  } catch (error) {
    diagnostics.push(error instanceof Error ? error.message : 'Error de cálculo.')
    return result('numerical_error')
  }
}

export function constraintViolation(relation: '<=' | '>=' | '=', lhs: number, rhs: number) {
  if (relation === '<=') return Math.max(0, lhs - rhs)
  if (relation === '>=') return Math.max(0, rhs - lhs)
  return Math.abs(lhs - rhs)
}
