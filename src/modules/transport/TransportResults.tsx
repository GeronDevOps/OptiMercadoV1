import { useState } from 'react'
import { ScrollTable } from '../../components/fields'
import { useFormat } from '../../components/format'
import { Stepper } from '../../components/Stepper'
import { METHOD_NAMES, STATUS_NAMES } from '../../lib/solvers/types'
import type { BalancedTransport, Method, TransportResult, TransportStep } from '../../lib/solvers/types'
import { TransportGraph } from './TransportGraph'

function TransportTrace({ model, result }: { model: BalancedTransport; result: TransportResult }) {
  const [index, setIndex] = useState(0)
  const [student, setStudent] = useState(false)
  const f = useFormat()
  const steps = [...result.initialSteps, ...result.optimizationSteps]
  const step = steps[index]
  if (!step) return null
  const phase = index < result.initialSteps.length ? 'Solución inicial' : 'Optimización MODI'
  const cellName = ([i, j]: readonly [number, number]) => `${model.origins[i].name} → ${model.destinations[j].name}`
  return <section className="panel">
    <div className="section-head"><h2>{phase} · {METHOD_NAMES[result.method]}</h2>
      <label className="check"><input type="checkbox" checked={student} onChange={e => setStudent(e.target.checked)} /> Modo estudiante</label></div>
    <Stepper index={index} count={steps.length} onIndex={setIndex} />
    <p className="trace-note">{step.explanation}</p>
    <p><strong>Costo:</strong> {f(step.cost)} COP {step.previousCost !== undefined && <>· <strong>Antes:</strong> {f(step.previousCost)} COP</>}
      {step.selected && <> · <strong>Celda elegida:</strong> {cellName(step.selected)}</>}
      {step.quantity !== undefined && <> · <strong>Asignación:</strong> {f(step.quantity)} kg</>}</p>
    {step.cycle && <p><strong>θ = {f(step.theta!)} kg.</strong> {step.cycle.map(({ cell, sign }) => `${sign === 1 ? '+' : '−'} ${cellName(cell)}`).join(' · ')}.
      {step.leaving && <> Sale {cellName(step.leaving)}.</>}</p>}
    <Assignment model={model} step={step} />
    {step.penalties && <ScrollTable label="Penalizaciones de Vogel">
      <thead><tr><th>Línea activa</th><th>Penalización</th><th>Celda de menor costo</th></tr></thead><tbody>
        {step.penalties.map(p => <tr key={`${p.axis}-${p.index}`}><th scope="row">
          {(p.axis === 'origin' ? model.origins : model.destinations)[p.index].name}</th>
          <td>{p.value === null ? 'Prioridad única' : f(p.value)}</td><td>{cellName(p.best)}</td></tr>)}</tbody>
    </ScrollTable>}
    {step.potentials && <><p>Potenciales u = ({step.potentials.u.map(f).join('; ')}) · v = ({step.potentials.v.map(f).join('; ')})</p>
      <ScrollTable label="Costos reducidos MODI"><thead><tr><th>Origen</th>
        {model.destinations.map(d => <th key={d.id}>{d.name}</th>)}</tr></thead><tbody>
        {model.origins.map((o, i) => <tr key={o.id}><th scope="row">{o.name}</th>
          {step.reducedCosts![i].map((value, j) => <td key={j}>{f(value)}</td>)}</tr>)}</tbody></ScrollTable>
    </>}
    {student && <p className="notice">{step.potentials
      ? 'Las celdas básicas conectan todos los nodos en un árbol. La celda entrante cierra un ciclo; θ conserva los balances y la no negatividad.'
      : 'El saldo de cada fila y columna disminuye en la misma cantidad asignada. Una básica de valor cero puede completar el árbol sin añadir flujo.'}</p>}
  </section>
}

function Assignment({ model, step }: { model: BalancedTransport; step: TransportStep }) {
  const f = useFormat()
  const base = new Set(step.basis.map(cell => cell.join(':')))
  return <ScrollTable label="Asignaciones y saldos">
    <thead><tr><th>Origen</th>{model.destinations.map((d, j) => <th key={d.id} scope="col">{d.name}<br />{f(model.demand[j])} kg</th>)}
      <th scope="col">Oferta inicial</th><th scope="col">Saldo oferta</th></tr></thead>
    <tbody>{step.allocations.map((row, i) => <tr key={model.origins[i].id}><th scope="row">{model.origins[i].name}</th>
      {row.map((value, j) => <td key={j} className={step.selected?.[0] === i && step.selected[1] === j ? 'pivot-cell' : undefined}>
        {f(value)} kg {base.has(`${i}:${j}`) && <small title="Celda básica">· B</small>}
      </td>)}<td>{f(model.supply[i])}</td><td>{f(step.remainingSupply[i])}</td></tr>)}</tbody>
    <tfoot><tr><th scope="row">Saldo demanda</th>{step.remainingDemand.map((value, j) => <td key={j}>{f(value)}</td>)}<td colSpan={2} /></tr></tfoot>
  </ScrollTable>
}

export function TransportResults({ results, selected, onSelected }: {
  results: readonly TransportResult[]; selected: Method; onSelected: (method: Method) => void
}) {
  const f = useFormat()
  const result = results.find(item => item.method === selected)
  const model = result?.balanced
  const certificate = result?.certificate
  return <div className="stack">
    <section className="panel"><h2>Comparación de métodos</h2>
      <ScrollTable label="Comparación de métodos en la misma matriz"><thead><tr><th>Método</th><th>Costo inicial (COP)</th><th>Costo final (COP)</th><th>Estado</th></tr></thead>
        <tbody>{results.map(item => <tr key={item.method}><th scope="row"><button type="button" aria-pressed={selected === item.method}
          onClick={() => onSelected(item.method)}>{METHOD_NAMES[item.method]}</button></th>
          <td>{item.initialCost === undefined ? '—' : f(item.initialCost)}</td>
          <td>{item.optimizationSteps.length && item.totalCost !== undefined ? f(item.totalCost) : '—'}</td>
          <td>{STATUS_NAMES[item.status]}</td></tr>)}</tbody>
      </ScrollTable>
      {model?.dummy && <p className="notice"><strong>{model.dummy.axis === 'origin' ? 'Origen ficticio · demanda no atendida' : 'Destino ficticio · oferta excedente'}:</strong> {f(model.dummy.amount)} kg a {f(model.dummy.cost)} COP/kg.</p>}
      {model && !model.dummy && <p>Oferta y demanda balanceadas.</p>}
      {result?.degenerate && <p>La base contiene al menos una celda básica con cero kg.</p>}
      {result?.alternative === 'verified' && <p>Se verificó otro plan de distribución con el mismo costo.</p>}
      {result?.alternative === 'candidate' && <p>Hay un candidato de costo reducido cero. Falta verificar un plan de distribución distinto.</p>}
      {certificate && <p>Residual primal {f(certificate.primalResidual)} · Residual dual {f(certificate.dualResidual)} · Valor dual {f(certificate.dualObjective)} · Brecha {f(certificate.gap)}</p>}
      {result?.diagnostics.map((text, i) => <p className="notice" key={i}>{text}</p>)}
    </section>
    {result && model && <div className="stack" key={result.method}><TransportTrace model={model} result={result} />
      {result.allocations.length > 0 && <TransportGraph model={model} allocations={result.allocations} />}</div>}
  </div>
}
