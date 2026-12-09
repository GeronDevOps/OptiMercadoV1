// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { CatalogPage } from '../modules/dashboard/CatalogPage'
import { readWorkspace, SCENARIO_KEY, writeWorkspace } from '../lib/storage/scenarios'

function PersistentCatalog() {
  const [workspace, setWorkspace] = useState(() => readWorkspace(localStorage).workspace)
  return <CatalogPage scenario={workspace.active} onChange={active => {
    const next = { ...workspace, active }
    setWorkspace(next)
    writeWorkspace(localStorage, next)
  }} />
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

afterEach(() => { cleanup(); localStorage.removeItem(SCENARIO_KEY) })
it('crea, edita, conserva al remontar y elimina un destino', () => {
  const view = render(<PersistentCatalog />)
  click('Destinos')
  click('Añadir registro')
  fireEvent.change(screen.getByLabelText('Nombre de destino'), { target: { value: 'Bodega Sur' } })
  click('Guardar registro')
  const row = screen.getByRole('row', { name: /Bodega Sur/ })
  fireEvent.click(within(row).getByRole('button', { name: 'Editar' }))
  fireEvent.change(screen.getByLabelText('Nombre de destino'), { target: { value: 'Tienda Sur' } })
  click('Guardar registro')
  view.unmount()
  render(<PersistentCatalog />)
  click('Destinos')
  fireEvent.click(within(screen.getByRole('row', { name: /Tienda Sur/ })).getByRole('button', { name: 'Eliminar' }))
  click('Confirmar eliminación')
  expect(screen.queryByRole('row', { name: /Tienda Sur/ })).toBeNull()
  expect(readWorkspace(localStorage).workspace.active.destinations).not.toContainEqual(expect.objectContaining({ name: 'Tienda Sur' }))
}, 20000)
