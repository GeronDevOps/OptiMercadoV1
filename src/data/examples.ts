import type { LinearProblem, Relation, TransportProblem } from '../lib/solvers/types'

export const academicExample: LinearProblem = {
  sense: 'max',
  variables: [{ id: 'papa', name: 'Papa criolla' }, { id: 'tomate', name: 'Tomate chonto' }],
  objective: [3000, 2000],
  constraints: [
    { id: 'espacio', coefficients: [1, 1], relation: '<=', rhs: 400 },
    { id: 'papa-max', coefficients: [1, 0], relation: '<=', rhs: 200 },
    { id: 'tomate-max', coefficients: [0, 1], relation: '<=', rhs: 300 },
  ],
}
export const transportExample: TransportProblem = {
  origins: [{ id: 'sopo', name: 'Agro Sopó' }, { id: 'cota', name: 'Huertas de Cota' }],
  destinations: [{ id: 'norte', name: 'Tienda Norte' }, { id: 'centro', name: 'Tienda Centro' }],
  costs: [[800, 350], [300, 750]],
  supply: [120, 100],
  demand: [100, 120],
  dummyCost: 0,
}

export interface CommercialProduct {
  id: string
  name: string
  cost: number
  price: number
  min: number | null
  max: number
  capacityUse: number
}
export interface CommercialInput {
  products: readonly CommercialProduct[]
  budget: number
  capacity: number
  sense: 'max' | 'min'
}

export const commercialExample: CommercialInput = {
  products: [
    { id: 'papa', name: 'Papa criolla', cost: 3100, price: 6100, min: 60, max: 200, capacityUse: 1 },
    { id: 'tomate', name: 'Tomate chonto', cost: 2800, price: 4800, min: 50, max: 300, capacityUse: 1 },
  ],
  budget: 1_400_000, capacity: 400, sense: 'max',
}
export function commercialModel(input: CommercialInput): LinearProblem {
  const { products, budget, capacity, sense } = input
  const limit = (index: number, relation: Relation, rhs: number, id: string) =>
    ({ id, coefficients: products.map((_, j) => Number(j === index)), relation, rhs })
  return {
    variables: products.map(({ id, name }) => ({ id, name })),
    sense, objective: products.map(product => sense === 'max' ? product.price - product.cost : product.cost),
    constraints: [
      { id: 'Presupuesto', coefficients: products.map(p => p.cost), relation: '<=', rhs: budget },
      { id: 'Capacidad', coefficients: products.map(p => p.capacityUse), relation: '<=', rhs: capacity },
      ...products.flatMap((p, i) => [
        limit(i, '<=', p.max, `Máximo ${i + 1}`),
        ...(p.min === null || p.min === 0 ? [] : [limit(i, '>=', p.min, `Mínimo ${i + 1}`)]),
      ]),
    ],
  }
}
