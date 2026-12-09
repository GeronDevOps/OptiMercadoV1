export type Relation = '<=' | '>=' | '='
export type Sense = 'max' | 'min'
export type Status = 'feasible' | 'optimal' | 'infeasible' | 'unbounded' | 'iteration_limit' | 'numerical_error' | 'cancelled' | 'invalid_input'
export interface Named { readonly id: string; readonly name: string }
export interface Constraint {
  readonly id: string
  readonly coefficients: readonly number[]
  readonly relation: Relation
  readonly rhs: number
}
export interface LinearProblem {
  readonly sense: Sense
  readonly variables: readonly Named[]
  readonly objective: readonly number[]
  readonly constraints: readonly Constraint[]
}
export interface SolverOptions { readonly epsilon?: number; readonly maxIterations?: number }
export interface RowOperation {
  readonly row: number
  readonly kind: 'divide' | 'subtract'
  readonly factor: number
  readonly source?: number
  readonly before: readonly number[]
  readonly after: readonly number[]
}
export interface Column extends Named {
  readonly kind: 'decision' | 'slack' | 'surplus' | 'artificial'
  readonly constraint?: string
}
export interface TableauStep {
  readonly phase: 1 | 2
  readonly kind: 'initial' | 'pivot' | 'redundant' | 'transition' | 'end'
  readonly columns: readonly Column[]
  readonly basis: readonly number[]
  readonly matrix: readonly (readonly number[])[]
  readonly entering?: number
  readonly leaving?: number
  readonly pivot?: { readonly row: number; readonly column: number; readonly value: number }
  readonly ratios?: readonly (number | null)[]
  readonly rowOperations: readonly RowOperation[]
  readonly explanation: string
}
export interface NormalizedConstraint extends Constraint { readonly multiplier: 1 | -1 }
export interface Range { readonly lower: number | null; readonly upper: number | null }
export interface Sensitivity {
  readonly shadowPrices: readonly number[]
  readonly reducedCosts: readonly number[]
  readonly objectiveRanges: readonly Range[]
  readonly rhsRanges: readonly Range[]
}
export interface Certificate {
  readonly primalResidual: number
  readonly dualResidual: number
  readonly dualObjective: number
  readonly gap: number
}
export interface SimplexResult {
  readonly status: Status
  readonly steps: readonly TableauStep[]
  readonly normalized: readonly NormalizedConstraint[]
  readonly diagnostics: readonly string[]
  readonly solution?: readonly number[]
  readonly objective?: number
  readonly degenerate?: boolean
  readonly alternative?: 'verified' | 'candidate'
  readonly ray?: readonly number[]
  readonly artificialSum?: number
  readonly primalResidual?: number
  readonly certificate?: Certificate
  readonly sensitivity?: Sensitivity
}
export interface TransportProblem {
  readonly origins: readonly Named[]
  readonly destinations: readonly Named[]
  readonly costs: readonly (readonly number[])[]
  readonly supply: readonly number[]
  readonly demand: readonly number[]
  readonly dummyCost?: number
}
export type Method = 'northwest' | 'leastCost' | 'vogel'
export type Cell = readonly [row: number, column: number]
export interface BalancedTransport extends TransportProblem {
  readonly dummy?: { readonly axis: 'origin' | 'destination'; readonly index: number; readonly amount: number; readonly cost: number }
}
export interface Penalty {
  readonly axis: 'origin' | 'destination'
  readonly index: number
  readonly value: number | null
  readonly best: Cell
}
export interface TransportStep {
  readonly allocations: readonly (readonly number[])[]
  readonly basis: readonly Cell[]
  readonly remainingSupply: readonly number[]
  readonly remainingDemand: readonly number[]
  readonly selected?: Cell
  readonly quantity?: number
  readonly penalties?: readonly Penalty[]
  readonly potentials?: { readonly u: readonly number[]; readonly v: readonly number[] }
  readonly reducedCosts?: readonly (readonly number[])[]
  readonly cycle?: readonly { readonly cell: Cell; readonly sign: 1 | -1 }[]
  readonly theta?: number
  readonly leaving?: Cell
  readonly previousCost?: number
  readonly cost: number
  readonly explanation: string
}
export interface TransportResult {
  readonly status: Status
  readonly method: Method
  readonly balanced?: BalancedTransport
  readonly initialSteps: readonly TransportStep[]
  readonly optimizationSteps: readonly TransportStep[]
  readonly allocations: readonly (readonly number[])[]
  readonly totalCost?: number
  readonly initialCost?: number
  readonly diagnostics: readonly string[]
  readonly degenerate?: boolean
  readonly alternative?: 'verified' | 'candidate'
  readonly certificate?: Certificate
}
export const METHODS: readonly Method[] = ['northwest', 'leastCost', 'vogel']
export const METHOD_NAMES: Record<Method, string> = {
  northwest: 'Esquina noroeste', leastCost: 'Costo mínimo', vogel: 'Vogel',
}
export const STATUS_NAMES: Record<Status, string> = {
  feasible: 'Factible inicial', optimal: 'Óptimo', infeasible: 'Infactible', unbounded: 'No acotado',
  iteration_limit: 'Límite de iteraciones', numerical_error: 'Límite numérico',
  cancelled: 'Cálculo cancelado', invalid_input: 'Entrada inválida',
}
