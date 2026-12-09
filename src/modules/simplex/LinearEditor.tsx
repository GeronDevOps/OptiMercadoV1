import { Field, newId, NumberInput, ScrollTable } from '../../components/fields'
import { LIMITS } from '../../lib/validation/problems'
import type { LinearProblem, Relation } from '../../lib/solvers/types'

export function LinearEditor({ model, onChange }: { model: LinearProblem; onChange: (model: LinearProblem) => void }) {
  const updateRow = (index: number, changes: Partial<LinearProblem['constraints'][number]>) =>
    onChange({ ...model, constraints: model.constraints.map((row, i) => i === index ? { ...row, ...changes } : row) })
  return <>
    <div className="section-head">
      <h2>Variables y restricciones</h2>
      <div className="row-actions">
        <button type="button" disabled={model.variables.length >= LIMITS.variables} onClick={() => onChange({
          ...model, variables: [...model.variables, { id: newId('x'), name: `x${model.variables.length + 1}` }],
          objective: [...model.objective, 0],
          constraints: model.constraints.map(row => ({ ...row, coefficients: [...row.coefficients, 0] })),
        })}>Añadir variable</button>
        <button type="button" disabled={model.constraints.length >= LIMITS.constraints} onClick={() => onChange({
          ...model, constraints: [...model.constraints, {
            id: newId('r'), relation: '<=', coefficients: model.variables.map(() => 0), rhs: 0,
          }],
        })}>Añadir restricción</button>
      </div>
    </div>
    <Field label="Sentido del objetivo"><select value={model.sense} onChange={event => onChange({ ...model, sense: event.target.value as LinearProblem['sense'] })}>
      <option value="max">Maximizar</option><option value="min">Minimizar</option>
    </select></Field>
    <ScrollTable label="Modelo lineal editable">
      <thead><tr><th scope="col">Fila</th>{model.variables.map((variable, i) => <th key={variable.id} scope="col">
        <input aria-label={`Nombre de variable ${i + 1}`} value={variable.name} maxLength={LIMITS.name}
          onChange={event => onChange({ ...model, variables: model.variables.map((v, j) => i === j ? { ...v, name: event.target.value } : v) })} />
        <button className="small delete" type="button" aria-label={`Eliminar variable ${i + 1}`} disabled={model.variables.length === 1}
          onClick={() => onChange({ ...model, variables: model.variables.filter((_, j) => j !== i),
            objective: model.objective.filter((_, j) => j !== i),
            constraints: model.constraints.map(row => ({ ...row, coefficients: row.coefficients.filter((_, j) => j !== i) })) })}>Quitar</button>
      </th>)}<th scope="col">Relación</th><th scope="col">Lado derecho</th><th scope="col">Acción</th></tr></thead>
      <tbody><tr><th scope="row">Objetivo</th>{model.variables.map((variable, i) => <td key={variable.id}>
        <NumberInput aria-label={`Coeficiente objetivo ${i + 1}`} value={model.objective[i]}
          onValue={value => onChange({ ...model, objective: model.objective.map((c, j) => i === j ? value : c) })} />
      </td>)}<td colSpan={3}>COP/semana en el ejemplo</td></tr>
      {model.constraints.map((row, i) => <tr key={row.id}><th scope="row">R{i + 1}</th>
        {model.variables.map((variable, j) => <td key={variable.id}><NumberInput aria-label={`Coeficiente R${i + 1}, variable ${j + 1}`}
          value={row.coefficients[j]} onValue={value => updateRow(i, { coefficients: row.coefficients.map((c, k) => k === j ? value : c) })} /></td>)}
        <td><select aria-label={`Relación R${i + 1}`} value={row.relation} onChange={e => updateRow(i, { relation: e.target.value as Relation })}>
          <option value="<=">≤</option><option value=">=">≥</option><option value="=">=</option>
        </select></td>
        <td><NumberInput aria-label={`Lado derecho R${i + 1}`} value={row.rhs} onValue={rhs => updateRow(i, { rhs })} /></td>
        <td><button className="small delete" type="button" aria-label={`Eliminar restricción ${i + 1}`} onClick={() =>
          onChange({ ...model, constraints: model.constraints.filter((_, j) => j !== i) })}>Quitar</button></td>
      </tr>)}</tbody>
    </ScrollTable>
  </>
}
