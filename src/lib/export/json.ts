import { isScenario } from '../scenarios/model'
import type { Scenario } from '../scenarios/model'
import type { LinearProblem, TransportProblem } from '../solvers/types'
import { MAX_JSON_BYTES } from '../storage/scenarios'
import { isLinear, isRecord, isTransport } from '../validation/problems'

export type Transfer =
  | { readonly version: 1; readonly kind: 'scenario'; readonly data: Scenario }
  | { readonly version: 1; readonly kind: 'linear'; readonly data: LinearProblem }
  | { readonly version: 1; readonly kind: 'transport'; readonly data: TransportProblem }

export function readTransfer(raw: string): Transfer {
  if (new TextEncoder().encode(raw).byteLength > MAX_JSON_BYTES) throw new Error('El archivo supera el límite de 2 MB.')
  let value: unknown
  try { value = JSON.parse(raw.replace(/^\uFEFF/, '')) } catch { throw new Error('El archivo no contiene JSON válido.') }
  if (!isRecord(value) || value.version !== 1) throw new Error('Se requiere un archivo OptiMercado con versión 1.')
  if (value.kind === 'scenario' && isScenario(value.data)) return { version: 1, kind: 'scenario', data: value.data }
  if (value.kind === 'linear' && isLinear(value.data)) return { version: 1, kind: 'linear', data: value.data }
  if (value.kind === 'transport' && isTransport(value.data)) return { version: 1, kind: 'transport', data: value.data }
  throw new Error('El archivo contiene datos inválidos o referencias incompletas.')
}
export const writeTransfer = (value: Transfer) => JSON.stringify(value, null, 2) + '\n'
