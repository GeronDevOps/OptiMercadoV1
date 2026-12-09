import { useState } from 'react'
import { ScrollTable } from '../../components/fields'
import { useFormat } from '../../components/format'
import { Stepper } from '../../components/Stepper'
import { STATUS_NAMES } from '../../lib/solvers/types'
import type { LinearProblem, SimplexResult, TableauStep } from '../../lib/solvers/types'
import { LinearGraph } from './LinearGraph'

const auxiliary = { slack: 'holgura +1', surplus: 'exceso −1', artificial: 'artificial +1', decision: 'decisión' }
function Tableau({ step, sense, student }: { step: TableauStep; sense: LinearProblem['sense']; student: boolean }) {
  const f = useFormat()
  const objective = step.matrix.at(-1)!.at(-1)!
  return <>
    <p className="trace-note">{step.explanation}</p>
    <p><strong>{step.phase === 1 ? 'Z auxiliar' : 'Z original'}:</strong> {f(step.phase === 2 && sense === 'min' ? -objective : objective)}
      {step.pivot && <> · <strong>Pivote:</strong> {f(step.pivot.value)} (fila {step.pivot.row + 1}, columna {step.columns[step.pivot.column].name})</>}
      {step.entering !== undefined && <> · <strong>Entra:</strong> {step.columns[step.entering].name}</>}
      {step.leaving !== undefined && <> · <strong>Sale:</strong> {step.columns[step.leaving].name}</>}
    </p>
    <ScrollTable label="Tabla simplex">
      <thead><tr><th scope="col">Base</th>{step.columns.map((column, j) => <th key={j} scope="col"
        title={auxiliary[column.kind]}>{column.name}</th>)}
        <th scope="col">LD</th>{step.ratios && <th scope="col">Cociente previo</th>}</tr></thead>
      <tbody>{step.matrix.map((row, i) => <tr key={i}><th scope="row">{i === step.basis.length ? 'Z' : step.columns[step.basis[i]].name}</th>
        {row.map((value, j) => {
          const pivot = step.pivot?.row === i && step.pivot.column === j
          return <td className={pivot ? 'pivot-cell' : undefined} key={j}>{f(value)}{pivot && <span className="sr-only"> (celda pivote)</span>}</td>
        })}
        {step.ratios && <td>{step.ratios[i] == null ? '—' : f(step.ratios[i]!)}</td>}
      </tr>)}</tbody>
    </ScrollTable>
    {step.rowOperations.length > 0 && <details key={String(student)} open={student || undefined}><summary>Operaciones de Gauss-Jordan</summary>
      <ol className="operations">{step.rowOperations.map((operation, i) => <li key={i}>
        <strong>F{operation.row + 1} ← {operation.kind === 'divide'
          ? `F${operation.row + 1} / ${f(operation.factor)}`
          : `F${operation.row + 1} − (${f(operation.factor)}) F${operation.source! + 1}`}</strong>
        <div>[{operation.before.map(f).join('; ')}] → [{operation.after.map(f).join('; ')}]</div>
      </li>)}</ol></details>}
    {student && <p className="notice">Durante la optimización, el cociente no negativo más pequeño mantiene factible la base al subir la variable entrante. Bland desempata por el orden de las columnas.</p>}
  </>
}

export function LinearResults({ model, result, startAtEnd }: { model: LinearProblem; result: SimplexResult; startAtEnd: boolean }) {
  const [index, setIndex] = useState(startAtEnd ? Math.max(0, result.steps.length - 1) : 0)
  const [student, setStudent] = useState(false)
  const f = useFormat()
  const certificate = result.certificate
  const sensitivity = result.sensitivity
  const step = result.steps[index]
  return <div id="resultado-pl" className="stack">
    <section className="panel">
      <div className="section-head"><h2>Resultado de programación lineal</h2><span className="tag" role="status">{STATUS_NAMES[result.status]}</span></div>
      {result.objective !== undefined && <p className="big-value">Z = {f(result.objective)}</p>}
      {result.solution && <dl className="metric-list">{model.variables.map((variable, i) => <div key={variable.id}>
        <dt>{variable.name}</dt><dd>{f(result.solution![i])} kg</dd></div>)}</dl>}
      {result.artificialSum !== undefined && <p>Suma mínima de artificiales: <strong>{f(result.artificialSum)}</strong>.</p>}
      {result.ray && <p>Dirección factible de mejora ilimitada: ({result.ray.map(f).join('; ')}).</p>}
      {result.degenerate && <p>Base degenerada: al menos una variable básica vale cero.</p>}
      {result.alternative === 'verified' && <p>Se verificó otra solución factible con el mismo objetivo.</p>}
      {result.alternative === 'candidate' && <p>Hay una columna candidata de costo reducido cero. Queda por verificar un desplazamiento factible distinto.</p>}
      {result.diagnostics.map((diagnostic, i) => <p key={i} className="notice">{diagnostic}</p>)}
      {certificate ? <p>Residual primal {f(certificate.primalResidual)} · Residual dual {f(certificate.dualResidual)} · Valor dual {f(certificate.dualObjective)} · Brecha {f(certificate.gap)}</p>
        : result.primalResidual !== undefined && <p>Residual primal: {f(result.primalResidual)}.</p>}
    </section>
    {step && <section className="panel">
      <div className="section-head"><h2>Iteraciones · Fase {step.phase === 1 ? 'I' : 'II'}</h2>
        <label className="check"><input type="checkbox" checked={student} onChange={e => setStudent(e.target.checked)} /> Modo estudiante</label></div>
      <details><summary>Normalización y variables auxiliares</summary>
        <ul className="operations">{result.normalized.map((row, i) => <li key={row.id}>R{i + 1}: ({row.coefficients.map(f).join('; ')}) {row.relation} {f(row.rhs)}
          {row.multiplier < 0 ? ' · multiplicada por −1' : ''}
          {result.steps[0].columns.filter(col => col.constraint === row.id).map(col => ` · ${col.name} (${auxiliary[col.kind]})`)}</li>)}</ul>
      </details>
      <Stepper index={index} count={result.steps.length} onIndex={setIndex} />
      <Tableau step={step} sense={model.sense} student={student} />
    </section>}
    <LinearGraph problem={model} result={result} />
    {sensitivity && <section className="panel"><h2>Sensibilidad de la base óptima</h2>
      <p>Los intervalos permiten cambiar un dato a la vez, manteniendo la base. En degeneración los precios sombra pueden no ser únicos.</p>
      <ScrollTable label="Rangos de coeficientes objetivo"><thead><tr><th>Variable</th><th>Costo reducido</th><th>Coeficiente mínimo</th><th>Coeficiente máximo</th></tr></thead>
        <tbody>{model.variables.map((v, i) => <tr key={v.id}><th scope="row">{v.name}</th>
          <td>{f(sensitivity.reducedCosts[i])}</td>
          <td>{sensitivity.objectiveRanges[i].lower === null ? '−∞' : f(sensitivity.objectiveRanges[i].lower!)}</td>
          <td>{sensitivity.objectiveRanges[i].upper === null ? '+∞' : f(sensitivity.objectiveRanges[i].upper!)}</td></tr>)}</tbody>
      </ScrollTable>
      <ScrollTable label="Precios sombra y rangos RHS"><thead><tr><th>Restricción</th><th>Precio sombra</th><th>LD mínimo</th><th>LD máximo</th></tr></thead>
        <tbody>{model.constraints.map((row, i) => <tr key={row.id}><th scope="row">R{i + 1}</th>
          <td>{f(sensitivity.shadowPrices[i])}</td>
          <td>{sensitivity.rhsRanges[i].lower === null ? '−∞' : f(sensitivity.rhsRanges[i].lower!)}</td>
          <td>{sensitivity.rhsRanges[i].upper === null ? '+∞' : f(sensitivity.rhsRanges[i].upper!)}</td></tr>)}</tbody>
      </ScrollTable>
    </section>}
  </div>
}
