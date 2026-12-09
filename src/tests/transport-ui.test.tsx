// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { TransportPage } from '../modules/transport/TransportPage'

beforeAll(() => {
  class Observer { observe() {} unobserve() {} disconnect() {} }
  globalThis.ResizeObserver ??= Observer
})
afterEach(cleanup)

it('compara métodos, registra el saldo ficticio y recalcula el grafo al editar', async () => {
  render(<TransportPage />)
  const demand = screen.getByLabelText('Demanda destino 2')
  const solve = screen.getByRole('button', { name: 'Resolver transporte' })
  fireEvent.change(demand, { target: { value: '140' } })
  fireEvent.click(solve)
  expect(await screen.findByText(/Origen ficticio · demanda no atendida/)).toBeTruthy()
  const routes = screen.getByRole('table', { name: 'Rutas positivas' })
  expect(within(routes).getByText('Faltante')).toBeTruthy()
  expect(screen.getByRole('region', { name: 'Grafo de transporte' })).toBeTruthy()
  fireEvent.click(within(screen.getByRole('table', { name: 'Comparación de métodos en la misma matriz' }))
    .getByRole('button', { name: 'Vogel' }))
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
  expect(screen.getByRole('table', { name: 'Penalizaciones de Vogel' })).toBeTruthy()
  fireEvent.change(demand, { target: { value: '120' } })
  expect(screen.queryByRole('region', { name: 'Grafo de transporte' })).toBeNull()
  fireEvent.click(solve)
  expect(await screen.findByText('Oferta y demanda balanceadas.')).toBeTruthy()
  expect(within(screen.getByRole('table', { name: 'Rutas positivas' })).queryByText('Faltante')).toBeNull()
}, 20000)
