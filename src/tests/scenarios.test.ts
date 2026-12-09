import { expect, it } from 'vitest'
import { exampleScenario } from '../data/scenario'
import { comparisonWarning, isScenario, scenarioCommercial, scenarioTransport, transportMetrics } from '../lib/scenarios/model'
import { solveTransport } from '../lib/solvers/transporte'
import { readWorkspace, writeWorkspace } from '../lib/storage/scenarios'

it('genera modelos separados y calcula costos y uso a partir de flujos reales', () => {
  const { model } = scenarioTransport(exampleScenario)
  expect(model?.costs).toEqual([[780, 350, 590], [300, 720, 410], [620, 680, 470]])
  const result = solveTransport(model!, 'northwest')
  const metrics = transportMetrics(result)
  expect(metrics?.unmet).toBe(15)
  expect(metrics?.delivered).toBe(285)
  expect(metrics?.total).toBe(102250)
  expect(metrics?.providers.map(p => p.used)).toEqual([120, 105, 60])
  expect(scenarioCommercial(exampleScenario).products.map(p => [p.cost, p.max])).toEqual([[3100, 300], [2800, 135]])
  expect(transportMetrics(solveTransport(model!, 'vogel', false))).toBeUndefined()
})

it('pide una tarifa explícita, señala cambios de supuestos y trata la base cero', () => {
  const missing = { ...exampleScenario, offers: exampleScenario.offers.map(row => ({ ...row, routes: [] })) }
  expect(scenarioTransport(missing).error).toContain('Registra el costo')
  expect(comparisonWarning(exampleScenario, { ...exampleScenario, method: 'vogel' })).toContain('método')
  const { model } = scenarioTransport(exampleScenario)
  expect(transportMetrics(solveTransport({ ...model!, costs: model!.costs.map(row => row.map(() => 0)) }, 'northwest'))?.percentage).toBeNull()
  expect(isScenario({ ...exampleScenario, offers: [...exampleScenario.offers, exampleScenario.offers[0]] })).toBe(false)
})

it('persiste un workspace versionado y se recupera de JSON corrupto', () => {
  let content: string | null = null
  const storage = { getItem: () => content, setItem: (_: string, data: string) => { content = data } }
  expect(readWorkspace(storage).workspace.active).toEqual(exampleScenario)
  const scenario = { ...exampleScenario, name: 'Semana alterna' }
  expect(writeWorkspace(storage, { version: 1, active: scenario, saved: [{ id: 'c1', data: scenario }] })).toBeUndefined()
  expect(readWorkspace(storage).workspace).toMatchObject({ version: 1, active: { name: 'Semana alterna' }, saved: [{ id: 'c1' }] })
  content = '{roto'
  expect(readWorkspace(storage)).toMatchObject({ workspace: { active: exampleScenario }, message: expect.any(String) })
})
