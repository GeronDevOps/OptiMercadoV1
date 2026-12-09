import type { LinearProblem, Named, SolverOptions, TransportProblem } from '../solvers/types'

export const LIMITS = { variables: 20, constraints: 40, origins: 20, destinations: 20, value: 1e9, name: 80 } as const
export const validNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= LIMITS.value
export const validName = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= LIMITS.name
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function named(items: unknown, min: number, max: number): items is Named[] {
  return Array.isArray(items) && items.length >= min && items.length <= max &&
    items.every(item => isRecord(item) && validName(item.id) && validName(item.name)) &&
    new Set(items.map(item => item.id)).size === items.length
}

function vector(values: unknown, size: number, nonNegative = false): values is number[] {
  return Array.isArray(values) && values.length === size &&
    Array.from(values).every(value => validNumber(value) && (!nonNegative || value >= 0))
}

export function validateLinear(input: unknown): string[] {
  if (!isRecord(input)) return ['El modelo debe ser un objeto.']
  const errors: string[] = []
  if (input.sense !== 'min' && input.sense !== 'max') errors.push('Selecciona maximizar o minimizar.')
  if (!named(input.variables, 1, LIMITS.variables)) errors.push('Se requieren de 1 a 20 variables con identificadores únicos y nombres válidos.')
  const size = Array.isArray(input.variables) ? input.variables.length : 0
  if (!vector(input.objective, size)) errors.push('Completa todos los coeficientes finitos del objetivo (máximo 10⁹ en valor absoluto).')
  if (!Array.isArray(input.constraints) || input.constraints.length > LIMITS.constraints) {
    errors.push('Se admiten hasta 40 restricciones.')
    return errors
  }
  const ids = new Set<string>()
  for (const [index, row] of input.constraints.entries()) {
    if (!isRecord(row) || !validName(row.id) || ids.has(row.id) || !vector(row.coefficients, size) ||
      !['<=', '>=', '='].includes(String(row.relation)) || !validNumber(row.rhs)) {
      errors.push(`Revisa la dimensión, la relación y los valores de la restricción ${index + 1}.`)
    } else ids.add(row.id)
  }
  return errors
}

export function validateTransport(input: unknown): string[] {
  if (!isRecord(input)) return ['El modelo debe ser un objeto.']
  if (!named(input.origins, 1, LIMITS.origins) || !named(input.destinations, 1, LIMITS.destinations)) {
    return ['Se requieren de 1 a 20 orígenes y destinos con identificadores únicos y nombres válidos.']
  }
  const m = input.origins.length
  const n = input.destinations.length
  const errors: string[] = []
  if (!vector(input.supply, m, true)) errors.push('Completa la oferta con valores finitos y no negativos.')
  if (!vector(input.demand, n, true)) errors.push('Completa la demanda con valores finitos y no negativos.')
  if (!Array.isArray(input.costs) || input.costs.length !== m || !Array.from(input.costs).every(row => vector(row, n))) {
    errors.push('Completa la matriz con costos finitos (máximo 10⁹ en valor absoluto).')
  }
  if (input.dummyCost !== undefined && !validNumber(input.dummyCost)) errors.push('El costo ficticio debe ser finito.')
  return errors
}
export const isLinear = (input: unknown): input is LinearProblem => validateLinear(input).length === 0
export const isTransport = (input: unknown): input is TransportProblem => validateTransport(input).length === 0

export function solverSettings(options?: SolverOptions) {
  const epsilon = options?.epsilon ?? 1e-9
  const maxIterations = options?.maxIterations ?? 300
  if (!Number.isFinite(epsilon) || epsilon < 1e-14 || epsilon > 1e-3 ||
      !Number.isInteger(maxIterations) || maxIterations < 0 || maxIterations > 1000) {
    throw new Error('Tolerancia o límite de iteraciones fuera de rango.')
  }
  return { epsilon, maxIterations }
}
