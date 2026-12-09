import { solveSimplex } from '../solvers/simplex'
import { solveTransport } from '../solvers/transporte'
import { METHODS } from '../solvers/types'
import type { LinearProblem, Method, SimplexResult, TransportProblem, TransportResult } from '../solvers/types'

export type Task =
  | { kind: 'linear'; problem: LinearProblem }
  | { kind: 'scenarios'; comparisons: readonly { problem: TransportProblem; method: Method }[] }
  | { kind: 'transport'; problem: TransportProblem; optimize: readonly Method[] }
export type Response =
  | { kind: 'linear'; result: SimplexResult }
  | { kind: 'scenarios'; result: TransportResult[] }
  | { kind: 'transport'; result: TransportResult[] }
  | { kind: 'error'; message: string }

export function executeTask(task: Task): Response {
  if (task.kind === 'linear') return { kind: 'linear', result: solveSimplex(task.problem) }
  if (task.kind === 'scenarios') return { kind: 'scenarios', result: task.comparisons.map(({ problem, method }) => solveTransport(problem, method)) }
  return { kind: 'transport', result: METHODS.map(method => solveTransport(task.problem, method, task.optimize.includes(method))) }
}
