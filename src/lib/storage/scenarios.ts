import { exampleScenario } from '../../data/scenario'
import { isScenario, SCENARIO_LIMITS } from '../scenarios/model'
import type { SavedScenario, Scenario } from '../scenarios/model'
import { isRecord, validName } from '../validation/problems'

export const SCENARIO_KEY = 'optimercado.workspace.v1'
export const MAX_JSON_BYTES = 2_000_000
export interface Workspace { readonly version: 1; readonly active: Scenario; readonly saved: readonly SavedScenario[] }
export const defaultWorkspace = (): Workspace => ({ version: 1, active: exampleScenario, saved: [] })
const isWorkspace = (data: unknown): data is Workspace =>
  isRecord(data) && data.version === 1 && isScenario(data.active) &&
  Array.isArray(data.saved) && data.saved.length <= SCENARIO_LIMITS.saved &&
  data.saved.every(s => isRecord(s) && validName(s.id) && isScenario(s.data)) &&
  new Set(data.saved.map(s => s.id)).size === data.saved.length

export function readWorkspace(storage: Pick<Storage, 'getItem'>): { workspace: Workspace; message?: string } {
  try {
    const raw = storage.getItem(SCENARIO_KEY)
    if (raw === null) return { workspace: defaultWorkspace() }
    if (raw.length > MAX_JSON_BYTES) throw new Error('Tamaño de almacenamiento excedido')
    const parsed: unknown = JSON.parse(raw)
    if (isWorkspace(parsed)) return { workspace: parsed }
  } catch { /* Los datos de ejemplo permiten recuperar la sesión. */ }
  return { workspace: defaultWorkspace(), message: 'Se recuperaron los ejemplos porque el almacenamiento local no se pudo leer o validar.' }
}
export function writeWorkspace(storage: Pick<Storage, 'setItem'>, workspace: Workspace): string | undefined {
  try {
    storage.setItem(SCENARIO_KEY, JSON.stringify(workspace))
  } catch {
    return 'El navegador no pudo guardar los cambios. La sesión actual conserva los datos en memoria.'
  }
}
