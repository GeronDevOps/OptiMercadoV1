import { Field, newId, NumberInput, ScrollTable } from '../../components/fields'
import type { CommercialInput, CommercialProduct } from '../../data/examples'
import { LIMITS, validName, validNumber } from '../../lib/validation/problems'

const FIELDS = [
  ['cost', 'Costo (COP/kg)'], ['price', 'Precio (COP/kg)'], ['min', 'Mínimo (kg)'],
  ['max', 'Máximo (kg)'], ['capacityUse', 'Uso de capacidad/kg'],
] as const

export function commercialErrors(input: CommercialInput): string[] {
  const errors: string[] = []
  if (!validNumber(input.budget) || input.budget < 0 || !validNumber(input.capacity) || input.capacity < 0) {
    errors.push('Presupuesto y capacidad deben ser valores finitos y no negativos.')
  }
  if (input.sense === 'min' && input.products.some(p => p.min === null)) errors.push('Para minimizar costo, escribe un mínimo explícito para cada producto. Usa 0 si corresponde.')
  if (input.products.some(p => !validName(p.name) || FIELDS.some(([key]) => {
    const value = p[key]
    return key === 'min' && value === null ? false : !validNumber(value) || value < 0
  }) || (p.min !== null && p.min > p.max))) errors.push('Revisa el nombre, los valores no negativos y el intervalo de demanda de cada producto.')
  return errors
}

export function CommercialEditor({ input, onChange }: { input: CommercialInput; onChange: (value: CommercialInput) => void }) {
  const changeProduct = (index: number, changes: Partial<CommercialProduct>) =>
    onChange({ ...input, products: input.products.map((product, i) => i === index ? { ...product, ...changes } : product) })
  return <>
    <div className="section-head"><h2>Plan semanal de compras</h2><button type="button" disabled={input.products.length >= 19}
      onClick={() => onChange({ ...input, products: [...input.products, {
        id: newId('producto'), name: `Producto ${input.products.length + 1}`, cost: 0, price: 0, min: null, max: 0, capacityUse: 1,
      }] })}>Añadir producto</button></div>
    <div className="field-grid">
      <Field label="Objetivo comercial"><select value={input.sense} onChange={event => onChange({ ...input, sense: event.target.value as CommercialInput['sense'] })}>
        <option value="max">Maximizar utilidad</option><option value="min">Minimizar costo</option>
      </select></Field>
      <Field label="Presupuesto semanal (COP)"><NumberInput value={input.budget} min={0} onValue={budget => onChange({ ...input, budget })} /></Field>
      <Field label="Capacidad semanal (kg equivalentes)"><NumberInput value={input.capacity} min={0} onValue={capacity => onChange({ ...input, capacity })} /></Field>
    </div>
    <ScrollTable label="Datos comerciales">
      <thead><tr><th scope="col">Producto</th>{FIELDS.map(([key, label]) => <th key={key} scope="col">{label}</th>)}<th scope="col">Acción</th></tr></thead>
      <tbody>{input.products.map((p, i) => <tr key={p.id}>
        <th scope="row"><input aria-label={`Producto ${i + 1}`} value={p.name} maxLength={LIMITS.name}
          onChange={event => changeProduct(i, { name: event.target.value })} /></th>
        {FIELDS.map(([key, label]) => <td key={key}><NumberInput aria-label={`${label}, producto ${i + 1}`} min={0}
          value={p[key]} onValue={value => changeProduct(i, { [key]: key === 'min' && Number.isNaN(value) ? null : value })} /></td>)}
        <td><button className="small delete" type="button" aria-label={`Quitar producto ${i + 1}`} disabled={input.products.length === 1} onClick={() =>
          onChange({ ...input, products: input.products.filter((_, j) => i !== j) })}>Quitar</button></td>
      </tr>)}</tbody>
    </ScrollTable>
    <p className="muted">Se supone que se vende todo lo comprado dentro de los límites de demanda. La utilidad por kg es el precio de venta menos el costo de compra.</p>
  </>
}
