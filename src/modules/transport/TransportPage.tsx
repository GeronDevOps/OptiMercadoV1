import { useState } from 'react'
import type { ReactNode } from 'react'
import { Errors, Field } from '../../components/fields'
import { transportExample } from '../../data/examples'
import { METHODS, METHOD_NAMES } from '../../lib/solvers/types'
import type { Method, TransportProblem, TransportResult } from '../../lib/solvers/types'
import { validateTransport } from '../../lib/validation/problems'
import { useSolver } from '../../lib/workers/useSolver'
import { TransportEditor } from './TransportEditor'
import { TransportResults } from './TransportResults'

export function TransportPage({ initial, report }: {
  initial?: TransportProblem
  report?: (model: TransportProblem, results: readonly TransportResult[], selected: Method) => ReactNode
}) {
  const [problem, setProblem] = useState(initial ?? transportExample)
  const [selected, setSelected] = useState<Method>('northwest')
  const [optimize, setOptimize] = useState<readonly Method[]>(METHODS)
  const [errors, setErrors] = useState<string[]>([])
  const solver = useSolver()
  const result = solver.response?.kind === 'transport' ? solver.response.result : undefined
  const edit = (next: TransportProblem) => {
    solver.reset(); setErrors([]); setProblem(next)
  }
  const run = () => {
    const invalid = validateTransport(problem)
    setErrors(invalid)
    if (!invalid.length) solver.run({ kind: 'transport', problem, optimize })
  }
  return <div className="stack">
    <header className="page-intro"><div className="eyebrow">Distribución</div><h1>Transporte</h1>
      <p>Compara tres soluciones iniciales y optimiza los envíos con el método MODI.</p></header>
    <section className="panel">
      <TransportEditor problem={problem} onChange={edit} />
      <div className="field-grid"><Field label="Método para mostrar">
        <select value={selected} onChange={event => setSelected(event.target.value as Method)}>
          {METHODS.map(method => <option key={method} value={method}>{METHOD_NAMES[method]}</option>)}
        </select></Field>
        <fieldset><legend>Aplicar MODI a</legend>{METHODS.map(method => <label className="check transport-check" key={method}>
          <input type="checkbox" checked={optimize.includes(method)} onChange={event => {
            solver.reset()
            setOptimize(event.target.checked ? [...optimize, method] : optimize.filter(item => item !== method))
          }} /> {METHOD_NAMES[method]}</label>)}</fieldset>
      </div>
      <Errors items={[...errors, ...(solver.response?.kind === 'error' ? [solver.response.message] : [])]} />
      <div className="row-actions"><button className="primary" type="button" onClick={run} disabled={solver.state === 'running'}>Resolver transporte</button>
        <button type="button" onClick={() => edit(transportExample)}>Restaurar ejemplo de transporte</button>
        {solver.state === 'running' && <button type="button" onClick={solver.cancel}>Cancelar cálculo</button>}
      </div>
      {(solver.state === 'running' || solver.state === 'cancelled') && <p role="status">{solver.state === 'running' ? 'Calculando…' : 'Cálculo cancelado.'}</p>}
    </section>
    {result && <TransportResults results={result} selected={selected} onSelected={setSelected} />}
    {result && report?.(problem, result, selected)}
  </div>
}
