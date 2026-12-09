import { Field, newId, NumberInput, ScrollTable } from '../../components/fields'
import type { TransportProblem } from '../../lib/solvers/types'
import { LIMITS } from '../../lib/validation/problems'

export function TransportEditor({ problem, onChange }: { problem: TransportProblem; onChange: (p: TransportProblem) => void }) {
  const { costs, origins, destinations, supply, demand } = problem
  return <>
    <div className="section-head"><h2>Costos y cantidades</h2><div className="row-actions">
      <button type="button" disabled={origins.length >= LIMITS.origins} onClick={() => onChange({ ...problem,
        origins: [...origins, { id: newId('o'), name: `Proveedor ${origins.length + 1}` }],
        costs: [...costs, destinations.map(() => 0)], supply: [...supply, 0],
      })}>Añadir origen</button>
      <button type="button" disabled={destinations.length >= LIMITS.destinations} onClick={() => onChange({ ...problem,
        destinations: [...destinations, { id: newId('d'), name: `Tienda ${destinations.length + 1}` }],
        costs: costs.map(row => [...row, 0]), demand: [...demand, 0],
      })}>Añadir destino</button>
    </div></div>
    <ScrollTable label="Matriz de costos editable"><thead><tr><th scope="col">Origen / destino</th>
      {destinations.map((destination, j) => <th key={destination.id} scope="col">
        <input maxLength={LIMITS.name} aria-label={`Nombre destino ${j + 1}`} value={destination.name} onChange={event => onChange({ ...problem,
          destinations: destinations.map((d, b) => j === b ? { ...d, name: event.target.value } : d),
        })} />
        <button type="button" className="small delete" aria-label={`Quitar destino ${j + 1}`} disabled={destinations.length === 1}
          onClick={() => onChange({ ...problem, destinations: destinations.filter((_, b) => b !== j),
            costs: costs.map(row => row.filter((_, b) => b !== j)), demand: demand.filter((_, b) => b !== j) })}>Quitar</button>
      </th>)}<th scope="col">Oferta (kg)</th><th scope="col">Acción</th></tr></thead>
      <tbody>{origins.map((origin, i) => <tr key={origin.id}>
        <th scope="row"><input maxLength={LIMITS.name} aria-label={`Nombre origen ${i + 1}`} value={origin.name}
          onChange={event => onChange({ ...problem, origins: origins.map((o, a) => i === a ? { ...o, name: event.target.value } : o) })} /></th>
        {destinations.map((destination, j) => <td key={destination.id}>
          <NumberInput aria-label={`Costo origen ${i + 1}, destino ${j + 1}`} value={costs[i][j]} onValue={value =>
            onChange({ ...problem, costs: costs.map((row, a) => a === i ? row.map((c, b) => j === b ? value : c) : row) })} />
        </td>)}
        <td><NumberInput aria-label={`Oferta origen ${i + 1}`} min={0} value={supply[i]}
          onValue={value => onChange({ ...problem, supply: supply.map((s, a) => a === i ? value : s) })} /></td>
        <td><button type="button" className="small delete" aria-label={`Quitar origen ${i + 1}`} disabled={origins.length === 1}
          onClick={() => onChange({ ...problem, origins: origins.filter((_, a) => a !== i),
            costs: costs.filter((_, a) => a !== i), supply: supply.filter((_, a) => a !== i) })}>Quitar</button></td>
      </tr>)}</tbody>
      <tfoot><tr><th scope="row">Demanda (kg)</th>{destinations.map((destination, j) => <td key={destination.id}>
        <NumberInput aria-label={`Demanda destino ${j + 1}`} min={0} value={demand[j]}
          onValue={value => onChange({ ...problem, demand: demand.map((d, b) => b === j ? value : d) })} /></td>)}
      <td colSpan={2} /></tr></tfoot>
    </ScrollTable>
    <Field label="Costo ficticio (COP/kg)"><NumberInput value={problem.dummyCost ?? 0}
      onValue={dummyCost => onChange({ ...problem, dummyCost })} /></Field>
    <p className="muted">Costos en COP/kg. Modela un solo producto homogéneo por matriz con destinos geográficos. El costo ficticio representa una penalización por faltante o excedente.</p>
  </>
}
