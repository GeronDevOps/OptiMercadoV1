// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { SimplexPage } from '../modules/simplex/SimplexPage'

afterEach(cleanup)
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const change = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } })

it('edita, resuelve y vuelve al tableau inicial sin mutarlo', async () => {
  render(<SimplexPage />)
  change('Lado derecho R1', '350')
  click('Resolver paso a paso')
  expect(await screen.findByText(/Z = 900/)).toBeTruthy()
  const initial = screen.getByRole('table', { name: 'Tabla simplex' }).textContent
  click('Siguiente')
  expect(screen.getByText('Operaciones de Gauss-Jordan')).toBeTruthy()
  click('Anterior')
  expect(screen.getByRole('table', { name: 'Tabla simplex' }).textContent).toBe(initial)
  expect(screen.getByRole('img', { name: /Gráfico cartesiano/ })).toBeTruthy()
  change('Lado derecho R1', '')
  expect(screen.queryByText(/Z = 900/)).toBeNull()
}, 15000)

it('requiere mínimos explícitos y distingue un modelo infactible', async () => {
  render(<SimplexPage />)
  click('Modo comercial')
  change('Objetivo comercial', 'min')
  change('Mínimo (kg), producto 1', '')
  click('Resolver todo')
  expect(within(screen.getByRole('alert')).getByText(/mínimo explícito/)).toBeTruthy()
  change('Mínimo (kg), producto 1', '60')
  change('Presupuesto semanal (COP)', '0')
  click('Resolver todo')
  expect(await screen.findByText('Infactible')).toBeTruthy()
}, 15000)
