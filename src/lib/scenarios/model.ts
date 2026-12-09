import type { CommercialInput } from '../../data/examples'
import { sum } from '../solvers/numeric'
import { METHODS } from '../solvers/types'
import type { Method, Named, TransportProblem, TransportResult } from '../solvers/types'
import { isRecord, validName, validNumber } from '../validation/problems'

export interface Product extends Named {
  readonly cost: number
  readonly price: number
  readonly minimum: number
  readonly capacityUse: number
}
export interface Supplier extends Named { readonly distance: number }
export interface Offer {
  readonly id: string
  readonly productId: string
  readonly supplierId: string
  readonly capacity: number
  readonly price: number
  readonly routes: readonly { readonly destinationId: string; readonly rate: number }[]
}
export interface Demand {
  readonly id: string
  readonly productId: string
  readonly destinationId: string
  readonly quantity: number
}
export interface Scenario {
  readonly name: string
  readonly budget: number
  readonly capacity: number
  readonly dummyCost: number
  readonly productId: string
  readonly method: Method
  readonly products: readonly Product[]
  readonly suppliers: readonly Supplier[]
  readonly destinations: readonly Named[]
  readonly offers: readonly Offer[]
  readonly demands: readonly Demand[]
}
export interface SavedScenario { readonly id: string; readonly data: Scenario }
export const SCENARIO_LIMITS = { products: 19, suppliers: 20, destinations: 20, offers: 380, demands: 380, saved: 12 }
export const nonNegative = (value: unknown): value is number => validNumber(value) && value >= 0

function records<T>(value: unknown, max: number, guard: (row: Record<string, unknown>) => boolean): value is T[] {
  return Array.isArray(value) && value.length <= max && value.every(row => isRecord(row) && guard(row))
}
function distinct(values: readonly string[]) {
  return new Set(values).size === values.length
}
export function isScenario(value: unknown): value is Scenario {
  if (!isRecord(value) || !validName(value.name) || !nonNegative(value.budget) ||
      !nonNegative(value.capacity) || !validNumber(value.dummyCost) ||
      typeof value.productId !== 'string' || !METHODS.includes(value.method as Method)) return false
  const { products, suppliers, destinations, offers, demands } = value
  const named = (row: Record<string, unknown>) => validName(row.id) && validName(row.name)
  if (!records<Product>(products, SCENARIO_LIMITS.products, row => named(row) &&
      [row.cost, row.price, row.minimum, row.capacityUse].every(nonNegative)) ||
      !records<Supplier>(suppliers, SCENARIO_LIMITS.suppliers, row => named(row) && nonNegative(row.distance)) ||
      !records<Named>(destinations, SCENARIO_LIMITS.destinations, named)) return false
  if (!products.some(item => item.id === value.productId) && value.productId !== '') return false
  const exists = (id: unknown, items: readonly Named[]) => items.some(item => item.id === id)
  if (!records<Offer>(offers, SCENARIO_LIMITS.offers, row => validName(row.id) &&
      exists(row.productId, products) && exists(row.supplierId, suppliers) &&
      nonNegative(row.capacity) && nonNegative(row.price) &&
      records<Offer['routes'][number]>(row.routes, SCENARIO_LIMITS.destinations, route =>
        exists(route.destinationId, destinations) && nonNegative(route.rate)) &&
      distinct(row.routes.map(route => route.destinationId))) ||
      !records<Demand>(demands, SCENARIO_LIMITS.demands, row => validName(row.id) &&
        exists(row.productId, products) && exists(row.destinationId, destinations) && nonNegative(row.quantity))) return false
  return [products, suppliers, destinations, offers, demands].every(list => distinct(list.map(row => row.id))) &&
    distinct(offers.map(row => JSON.stringify([row.productId, row.supplierId]))) &&
    distinct(demands.map(row => JSON.stringify([row.productId, row.destinationId])))
}

export function scenarioTransport(s: Scenario): { model?: TransportProblem; error?: string } {
  const product = s.products.find(row => row.id === s.productId)
  if (!product) return { error: 'Selecciona el producto que vas a distribuir.' }
  const pairs = s.suppliers.flatMap(supplier => {
    const offer = s.offers.find(row => row.productId === product.id && row.supplierId === supplier.id)
    return offer ? [{ supplier, offer }] : []
  })
  const demands = s.demands.filter(row => row.productId === product.id)
  if (!pairs.length || !demands.length) return { error: 'El producto requiere al menos una oferta y un registro de demanda semanal.' }
  const destinations = s.destinations.filter(destination => demands.some(row => row.destinationId === destination.id))
  const missing = pairs.flatMap(({ supplier, offer }) => destinations.filter(d => !offer.routes.some(route => route.destinationId === d.id))
    .map(d => `${supplier.name} → ${d.name}`))
  if (missing.length) return { error: `Registra el costo de ruta de estas ofertas: ${missing.join(', ')}.` }
  return { model: {
    origins: pairs.map(({ supplier: { id, name } }) => ({ id, name })), destinations,
    supply: pairs.map(({ offer }) => offer.capacity),
    demand: destinations.map(d => demands.find(row => row.destinationId === d.id)!.quantity),
    costs: pairs.map(({ offer }) => destinations.map(d => offer.routes.find(route => route.destinationId === d.id)!.rate)),
    dummyCost: s.dummyCost,
  } }
}

export function scenarioCommercial(s: Scenario): CommercialInput {
  return {
    budget: s.budget, capacity: s.capacity, sense: 'max',
    products: s.products.map(({ id, name, cost, price, minimum, capacityUse }) => ({
      id, name, cost, price, min: minimum,
      max: sum(s.demands.filter(item => item.productId === id).map(item => item.quantity)), capacityUse,
    })),
  }
}

export function comparisonWarning(a: Scenario, b: Scenario): string | undefined {
  const pa = a.products.find(row => row.id === a.productId)
  const pb = b.products.find(row => row.id === b.productId)
  if (!pa || !pb || pa.id !== pb.id || pa.name !== pb.name) return 'Los escenarios distribuyen productos distintos.'
  if (a.method !== b.method) return 'Cambió el método inicial que sirve como base para el ahorro.'
  if (a.dummyCost !== b.dummyCost) return 'Cambió la penalización de faltante o excedente.'
  const aModel = scenarioTransport(a).model
  const bModel = scenarioTransport(b).model
  if (!aModel || !bModel || JSON.stringify([aModel.destinations.map(d => d.id), aModel.demand]) !==
      JSON.stringify([bModel.destinations.map(d => d.id), bModel.demand])) return 'Cambió la demanda semanal o el conjunto de destinos.'
}

export function transportMetrics(result: TransportResult) {
  if (result.status !== 'optimal' || !result.balanced || result.totalCost === undefined || result.initialCost === undefined) return
  const { balanced: p, allocations } = result
  const dummy = p.dummy
  const realFlow = (row: readonly number[]) => sum(row.filter((_, j) => !(dummy?.axis === 'destination' && dummy.index === j)))
  const providers = p.origins.flatMap((origin, i) => {
    if (dummy?.axis === 'origin' && i === dummy.index) return []
    const used = realFlow(allocations[i])
    return [{ id: origin.id, name: origin.name, used, supply: p.supply[i], utilization: p.supply[i] === 0 ? null : used / p.supply[i] * 100 }]
  })
  const initial = result.initialCost
  const total = result.totalCost
  const savings = initial - total
  const unmet = dummy?.axis === 'origin' ? sum(allocations[dummy.index]) : 0
  const delivered = sum(providers.map(row => row.used))
  const surplus = dummy?.axis === 'destination' ? sum(allocations.map(row => row[dummy.index])) : 0
  const fictitiousCost = (unmet + surplus) * (dummy?.cost ?? 0)
  return { initial, total, realCost: total - fictitiousCost, fictitiousCost, savings,
    percentage: initial === 0 ? null : savings / Math.abs(initial) * 100, unmet, delivered, surplus, providers }
}
