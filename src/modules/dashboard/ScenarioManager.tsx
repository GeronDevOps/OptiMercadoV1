import { useState } from 'react'
import { Errors, Field, newId, NumberInput, ScrollTable } from '../../components/fields'
import { useFormat } from '../../components/format'
import { comparisonWarning, isScenario, scenarioTransport, SCENARIO_LIMITS, transportMetrics } from '../../lib/scenarios/model'
import type { Scenario } from '../../lib/scenarios/model'
import { useSolver } from '../../lib/workers/useSolver'
import type { Workspace } from '../../lib/storage/scenarios'
import { emptyScenario, exampleScenario } from '../../data/scenario'

export function ScenarioManager({ workspace, onChange }: { workspace: Workspace; onChange: (workspace: Workspace) => void }) {
  const { active, saved } = workspace
  const [draft, setDraft] = useState(active)
  const [error, setError] = useState('')
  const [choice, setChoice] = useState('')
  const [pending, setPending] = useState<'clear' | 'restore' | 'load' | 'delete'>()
  const candidate = saved.find(item => item.id === choice)
  const f = useFormat()
  const solver = useSolver()
  const results = solver.response?.kind === 'scenarios' ? solver.response.result.map(transportMetrics) : undefined
  const warning = candidate && comparisonWarning(active, candidate.data)
  const replace = (scenario: Scenario) => {
    setDraft(scenario)
    solver.reset()
    setError('')
    onChange({ ...workspace, active: scenario })
  }
  return <section className="panel">
    <h2>Escenarios guardados</h2>
    <form noValidate onSubmit={event => {
      event.preventDefault()
      const next = { ...active, name: draft.name, budget: draft.budget, capacity: draft.capacity, dummyCost: draft.dummyCost }
      if (!isScenario(next)) { setError('Completa el nombre y los parámetros válidos del escenario.'); return }
      replace(next)
    }}>
      <div className="field-grid">
        <Field label="Nombre del escenario"><input value={draft.name} maxLength={80} onChange={event => setDraft({ ...draft, name: event.target.value })} /></Field>
        <Field label="Presupuesto PL (COP)"><NumberInput value={draft.budget} onValue={budget => setDraft({ ...draft, budget })} /></Field>
        <Field label="Capacidad PL (kg equivalentes)"><NumberInput value={draft.capacity} onValue={capacity => setDraft({ ...draft, capacity })} /></Field>
        <Field label="Penalización ficticia (COP/kg)"><NumberInput value={draft.dummyCost} onValue={dummyCost => setDraft({ ...draft, dummyCost })} /></Field>
      </div>
      <div className="row-actions"><button type="submit">Aplicar configuración</button><button type="button" disabled={saved.length >= SCENARIO_LIMITS.saved}
        onClick={() => { setError(''); onChange({ ...workspace, saved: [...saved, { id: newId('escenario'), data: active }] }) }}>Guardar copia del escenario vigente</button></div>
    </form>
    <div className="field-grid">
      <Field label="Escenario guardado"><select value={choice} onChange={event => { setChoice(event.target.value); setPending(undefined); solver.reset(); setError('') }}>
        <option value="">Selecciona una copia…</option>{saved.map((item, i) => <option key={item.id} value={item.id}>{item.data.name} · copia {i + 1}</option>)}
      </select></Field>
    </div>
    <div className="row-actions">
      <button type="button" disabled={!candidate} onClick={() => setPending('load')}>Cargar copia</button>
      <button type="button" disabled={!candidate} onClick={() => setPending('delete')}>Eliminar copia</button>
      <button type="button" disabled={!candidate || solver.state === 'running'} onClick={() => {
        if (!candidate) return
        const current = scenarioTransport(active)
        const stored = scenarioTransport(candidate.data)
        if (!current.model || !stored.model) {
          setError([current.error, stored.error].filter(Boolean).join(' ')); return
        }
        setError('')
        solver.run({ kind: 'scenarios', comparisons: [{ problem: current.model, method: active.method },
          { problem: stored.model, method: candidate.data.method }] })
      }}>Comparar con escenario vigente</button>
      {solver.state === 'running' && <button type="button" onClick={solver.cancel}>Cancelar comparación</button>}
      <button type="button" onClick={() => setPending('restore')}>Restaurar ejemplos</button>
      <button className="delete" type="button" onClick={() => setPending('clear')}>Borrar datos locales</button>
    </div>
    {pending && <div className="notice"><p>{({
      clear: 'Se borrarán el escenario vigente y las copias guardadas en este navegador.',
      restore: 'El escenario de ejemplo reemplazará los datos vigentes.',
      load: 'La copia elegida reemplazará el escenario vigente.',
      delete: 'Se eliminará la copia seleccionada.',
    })[pending]}</p>
      <div className="row-actions"><button type="button" onClick={() => {
        if (pending === 'restore') replace(exampleScenario)
        if (pending === 'load' && candidate) replace(candidate.data)
        if (pending === 'delete') {
          onChange({ ...workspace, saved: saved.filter(item => item.id !== choice) })
          solver.reset(); setChoice('')
        }
        if (pending === 'clear') {
          onChange({ version: 1, active: emptyScenario, saved: [] })
          setDraft(emptyScenario); solver.reset(); setChoice('')
        }
        setPending(undefined)
      }}>Confirmar cambio de escenario</button><button type="button" onClick={() => setPending(undefined)}>Cancelar cambio</button></div>
    </div>}
    <Errors items={[...(error ? [error] : []), ...(solver.response?.kind === 'error' ? [solver.response.message] : [])]} />
    {results && (!results.every(Boolean) ? <p className="notice">La comparación requiere dos soluciones con certificado óptimo.</p>
      : <>{warning && <p className="notice">Supuestos diferentes. {warning} Interpreta las cifras por separado.</p>}
        <ScrollTable label="Comparación de escenarios"><thead><tr><th>Escenario</th><th>Costo (COP)</th><th>Ahorro (COP)</th><th>Faltante (kg)</th></tr></thead>
          <tbody>{results.map((metric, index) => <tr key={index}><th scope="row">{index === 0 ? active.name : candidate?.data.name}</th>
            <td>{f(metric!.total)}</td><td>{f(metric!.savings)}</td><td>{f(metric!.unmet)}</td></tr>)}</tbody></ScrollTable>
      </>)}
  </section>
}
