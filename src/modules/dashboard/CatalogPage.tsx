import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Errors, Field, newId, NumberInput, ScrollTable } from '../../components/fields'
import { useFormat } from '../../components/format'
import { isScenario, SCENARIO_LIMITS } from '../../lib/scenarios/model'
import type { Demand, Offer, Product, Scenario, Supplier } from '../../lib/scenarios/model'
import type { Named } from '../../lib/solvers/types'

type Group = 'products' | 'suppliers' | 'destinations' | 'offers' | 'demands'
const GROUPS = {
  products: 'Productos', suppliers: 'Proveedores', destinations: 'Destinos', offers: 'Ofertas', demands: 'Demanda semanal',
} satisfies Record<Group, string>
const groups = Object.keys(GROUPS) as Group[]

function EditForm<T>({ initial, onSave, onCancel, children }: {
  initial: T; onSave: (row: T) => boolean; onCancel: () => void
  children: (value: T, edit: (value: Partial<T>) => void) => ReactNode
}) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  return <form className="catalog-form" noValidate onSubmit={event => {
    event.preventDefault()
    if (!onSave(draft)) setError('Revisa los campos obligatorios, los límites y las combinaciones de producto, proveedor o destino ya registradas.')
  }}>
    <div className="field-grid">{children(draft, patch => setDraft({ ...draft, ...patch }))}</div>
    <Errors items={error ? [error] : []} />
    <div className="row-actions"><button type="submit" className="primary">Guardar registro</button><button type="button" onClick={onCancel}>Cancelar edición</button></div>
  </form>
}

function referenceSelect(label: string, items: readonly Named[], value: string, onChange: (id: string) => void) {
  return <Field label={label}><select value={value} onChange={event => onChange(event.target.value)}>
    <option value="">Selecciona…</option>
    {items.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
  </select></Field>
}

function remove(s: Scenario, group: Group, id: string): Scenario {
  const next = { ...s, [group]: s[group].filter(row => row.id !== id) }
  if (group === 'products') return { ...next,
    productId: id === s.productId ? next.products.find(row => row.id !== id)?.id ?? '' : s.productId,
    offers: s.offers.filter(row => row.productId !== id), demands: s.demands.filter(row => row.productId !== id),
  }
  if (group === 'suppliers') return { ...next, offers: s.offers.filter(row => row.supplierId !== id) }
  if (group === 'destinations') return { ...next,
    offers: s.offers.map(offer => ({ ...offer, routes: offer.routes.filter(route => route.destinationId !== id) })),
    demands: s.demands.filter(row => row.destinationId !== id),
  }
  return next
}

export function CatalogPage({ scenario: s, onChange }: { scenario: Scenario; onChange: (scenario: Scenario) => void }) {
  const [group, setGroup] = useState<Group>('products')
  const [editing, setEditing] = useState<string>()
  const [deleting, setDeleting] = useState<string>()
  const f = useFormat()
  const selected = (group: Group) => s[group].find(row => row.id === editing)
  const id = editing || ''
  const save = <T extends { id: string }>(collection: Group, row: T) => {
    const old = s[collection]
    const rows = old.some(item => item.id === row.id) ? old.map(item => item.id === row.id ? row : item) : [...old, row]
    const next = { ...s, [collection]: rows, productId: !s.productId && collection === 'products' ? row.id : s.productId }
    if (!isScenario(next)) return false
    onChange(next)
    setEditing(undefined)
    return true
  }
  const close = () => setEditing(undefined)
  const product = (id: string) => s.products.find(row => row.id === id)?.name ?? '—'
  const supplier = (id: string) => s.suppliers.find(row => row.id === id)?.name ?? '—'
  const destination = (id: string) => s.destinations.find(row => row.id === id)?.name ?? '—'
  const rows = {
    products: s.products.map(p => [p.id, p.name, f(p.cost), f(p.price), f(p.minimum), f(p.capacityUse)]),
    suppliers: s.suppliers.map(p => [p.id, p.name, f(p.distance)]),
    destinations: s.destinations.map(p => [p.id, p.name]),
    offers: s.offers.map(p => [p.id, product(p.productId), supplier(p.supplierId), f(p.price), f(p.capacity), String(p.routes.length)]),
    demands: s.demands.map(p => [p.id, product(p.productId), destination(p.destinationId), f(p.quantity)]),
  }
  const headers = {
    products: ['Nombre', 'Costo de referencia (COP/kg)', 'Venta (COP/kg)', 'Mínimo PL (kg)', 'Uso capacidad/kg'],
    suppliers: ['Nombre', 'Distancia informativa (km)'],
    destinations: ['Ubicación o área'], offers: ['Producto', 'Proveedor', 'Compra (COP/kg)', 'Oferta (kg)', 'Tarifas registradas'],
    demands: ['Producto', 'Destino', 'Demanda (kg)'],
  }
  const available = group === 'offers' ? s.products.length && s.suppliers.length :
    group === 'demands' ? s.products.length && s.destinations.length : true
  return <div className="stack">
    <header className="page-intro"><div className="eyebrow">Datos del supermercado</div><h1>Catálogo y demanda</h1>
      <p>Edita los datos semanales del escenario «{s.name}».</p></header>
    <section className="panel">
      <div className="segmented" aria-label="Colección">{groups.map(key => <button type="button" key={key} aria-pressed={key === group}
        onClick={() => { setGroup(key); close(); setDeleting(undefined) }}>{GROUPS[key]}</button>)}</div>
      <div className="section-head"><h2>{GROUPS[group]}</h2>
        <button className="primary" type="button" disabled={!available || s[group].length >= SCENARIO_LIMITS[group]}
          onClick={() => { setEditing(newId(group)); setDeleting(undefined) }}>Añadir registro</button></div>
      {!available && <p className="notice">Registra primero el producto y el proveedor o destino correspondiente.</p>}
      {group === 'offers' && <p>Registra las tarifas por destino en COP/kg. La oferta corresponde a un producto de un proveedor; las distancias son informativas.</p>}
      {editing && <div key={`${group}-${editing}`}>
        <h3>{selected(group) ? 'Editar registro' : 'Nuevo registro'}</h3>
        {group === 'products' && <EditForm<Product> initial={(selected(group) as Product | undefined) ??
          { id, name: '', cost: 0, price: 0, minimum: 0, capacityUse: 1 }} onSave={row => save(group, row)} onCancel={close}>
          {(p, edit) => <><Field label="Nombre de producto"><input value={p.name} maxLength={80} onChange={e => edit({ name: e.target.value })} /></Field>
            <Field label="Costo de referencia (COP/kg)"><NumberInput value={p.cost} min={0} onValue={cost => edit({ cost })} /></Field>
            <Field label="Precio de venta (COP/kg)"><NumberInput value={p.price} min={0} onValue={price => edit({ price })} /></Field>
            <Field label="Compra mínima para PL (kg)"><NumberInput value={p.minimum} min={0} onValue={minimum => edit({ minimum })} /></Field>
            <Field label="Uso de capacidad por kg"><NumberInput value={p.capacityUse} min={0} onValue={capacityUse => edit({ capacityUse })} /></Field></>}
        </EditForm>}
        {group === 'suppliers' && <EditForm<Supplier> initial={(selected(group) as Supplier | undefined) ??
          { id, name: '', distance: 0 }} onSave={row => save(group, row)} onCancel={close}>
          {(p, edit) => <><Field label="Nombre de proveedor"><input value={p.name} maxLength={80} onChange={e => edit({ name: e.target.value })} /></Field>
            <Field label="Distancia informativa (km)"><NumberInput value={p.distance} min={0} onValue={distance => edit({ distance })} /></Field></>}
        </EditForm>}
        {group === 'destinations' && <EditForm<Named> initial={(selected(group) as Named | undefined) ?? { id, name: '' }}
          onSave={row => save(group, row)} onCancel={close}>
          {(p, edit) => <Field label="Nombre de destino"><input value={p.name} maxLength={80} onChange={e => edit({ name: e.target.value })} /></Field>}
        </EditForm>}
        {group === 'offers' && <EditForm<Offer> initial={(selected(group) as Offer | undefined) ??
          { id, productId: '', supplierId: '', capacity: 0, price: 0, routes: [] }} onSave={row => save(group, row)} onCancel={close}>
          {(p, edit) => <>{referenceSelect('Producto de la oferta', s.products, p.productId, productId => edit({ productId }))}
            {referenceSelect('Proveedor de la oferta', s.suppliers, p.supplierId, supplierId => edit({ supplierId }))}
            <Field label="Precio de compra (COP/kg)"><NumberInput value={p.price} min={0} onValue={price => edit({ price })} /></Field>
            <Field label="Oferta semanal (kg)"><NumberInput value={p.capacity} min={0} onValue={capacity => edit({ capacity })} /></Field>
            {s.destinations.map(d => <Field key={d.id} label={`Tarifa hacia ${d.name} (COP/kg)`}>
              <NumberInput min={0} value={p.routes.find(route => route.destinationId === d.id)?.rate ?? null} onValue={rate => edit({
                routes: [...p.routes.filter(route => route.destinationId !== d.id), ...(Number.isNaN(rate) ? [] : [{ destinationId: d.id, rate }])],
              })} /></Field>)}</>}
        </EditForm>}
        {group === 'demands' && <EditForm<Demand> initial={(selected(group) as Demand | undefined) ??
          { id, productId: '', destinationId: '', quantity: 0 }} onSave={row => save(group, row)} onCancel={close}>
          {(p, edit) => <>{referenceSelect('Producto de la demanda', s.products, p.productId, productId => edit({ productId }))}
            {referenceSelect('Destino de la demanda', s.destinations, p.destinationId, destinationId => edit({ destinationId }))}
            <Field label="Demanda semanal (kg)"><NumberInput value={p.quantity} min={0} onValue={quantity => edit({ quantity })} /></Field></>}
        </EditForm>}
      </div>}
      {deleting && <form className="notice" onSubmit={(event: FormEvent) => {
        event.preventDefault()
        onChange(remove(s, group, deleting)); setDeleting(undefined); close()
      }}>
        <p>Confirma la eliminación del registro y de sus referencias dependientes.</p>
        <div className="row-actions"><button type="submit">Confirmar eliminación</button>
          <button type="button" onClick={() => setDeleting(undefined)}>Cancelar eliminación</button></div>
      </form>}
      {rows[group].length ? <ScrollTable label={GROUPS[group]}><thead><tr>{headers[group].map(header => <th key={header} scope="col">{header}</th>)}
        <th scope="col">Acciones</th></tr></thead><tbody>{rows[group].map(([id, first, ...cells]) => <tr key={id}>
          <th scope="row">{first}</th>{cells.map((value, i) => <td key={i}>{value}</td>)}
          <td><div className="row-actions"><button type="button" className="small" onClick={() => { setEditing(id); setDeleting(undefined) }}>Editar</button>
            <button type="button" className="small delete" onClick={() => { setDeleting(id); close() }}>Eliminar</button></div></td></tr>)}</tbody>
      </ScrollTable> : <p className="muted">Todavía no hay registros en esta colección.</p>}
    </section>
  </div>
}
