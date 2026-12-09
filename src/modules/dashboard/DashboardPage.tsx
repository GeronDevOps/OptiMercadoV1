import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Errors, Field } from '../../components/fields'
import { useFormat } from '../../components/format'
import type { CommercialInput } from '../../data/examples'
import { scenarioCommercial, scenarioTransport, transportMetrics } from '../../lib/scenarios/model'
import type { Scenario } from '../../lib/scenarios/model'
import { METHODS, METHOD_NAMES, STATUS_NAMES } from '../../lib/solvers/types'
import type { Method, TransportProblem, TransportResult } from '../../lib/solvers/types'
import { useSolver } from '../../lib/workers/useSolver'

const DashboardCharts = lazy(() => import('./DashboardCharts').then(module => ({ default: module.DashboardCharts })))

export function DashboardPage({ scenario, onChange, openPL, openTransport, report }: {
  scenario: Scenario; onChange: (value: Scenario) => void
  openPL: (model: CommercialInput) => void; openTransport: (model: TransportProblem) => void
  report?: (scenario: Scenario, model: TransportProblem, results: readonly TransportResult[]) => ReactNode
}) {
  const built = scenarioTransport(scenario)
  const [calculatedFor, setCalculatedFor] = useState<Scenario>()
  const f = useFormat()
  const reducedMotion = useReducedMotion()
  const solver = useSolver()
  const { run } = solver
  const first = useRef(scenario)
  useEffect(() => {
    const initial = scenarioTransport(first.current).model
    if (initial) {
      setCalculatedFor(first.current)
      run({ kind: 'transport', problem: initial, optimize: [first.current.method] })
    }
  }, [run])
  const results = calculatedFor === scenario && solver.response?.kind === 'transport' ? solver.response.result : undefined
  const selected = results?.find(item => item.method === scenario.method)
  const metrics = selected && transportMetrics(selected)
  const product = scenario.products.find(item => item.id === scenario.productId)
  const recalculate = () => {
    if (!built.model) return
    setCalculatedFor(scenario)
    run({ kind: 'transport', problem: built.model, optimize: [scenario.method] })
  }
  const edit = (next: Scenario) => {
    solver.reset()
    onChange(next)
  }
  return <div className="stack">
    <header className="dashboard-hero">
      <div className="hero-content"><div className="eyebrow">Planificación semanal</div><h1>Panel de operaciones</h1>
        <p>Planifica las compras y la distribución de tu supermercado.</p>
        <div className="hero-meta"><span className="hero-dot" /> {scenario.name} <span aria-hidden="true">·</span> Datos ficticios</div>
      </div>
      <div className="hero-art" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    </header>
    <section className="panel scenario-toolbar" aria-label="Configuración del cálculo">
      <div className="scenario-fields">
        <Field label="Producto para distribuir"><select value={scenario.productId} onChange={e => edit({ ...scenario, productId: e.target.value })}>
          <option value="">Selecciona un producto</option>{scenario.products.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></Field>
        <Field label="Método inicial de referencia"><select value={scenario.method} onChange={e => edit({ ...scenario, method: e.target.value as Method })}>
          {METHODS.map(method => <option key={method} value={method}>{METHOD_NAMES[method]}</option>)}
        </select></Field>
        <button type="button" className="primary" onClick={recalculate} disabled={!built.model || solver.state === 'running'}>Resolver escenario</button>
      </div>
      <div className="row-actions">
        {solver.state === 'running' && <><span role="status">Calculando…</span><button type="button" onClick={solver.cancel}>Cancelar cálculo</button></>}
        {solver.state === 'cancelled' && <span role="status">Cálculo cancelado.</span>}
      </div>
      <Errors items={[...(built.error ? [built.error] : []), ...(solver.response?.kind === 'error' ? [solver.response.message] : [])]} />
    </section>
    {metrics ? <motion.div className="stack" initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .22 }}>
      <div className="kpi-grid" aria-label="Indicadores del escenario resuelto">
        {[
          { title: 'Costo optimizado', value: `$${f(metrics.total)}`, detail: metrics.fictitiousCost === 0 ? 'COP · distribución semanal' : `COP · incluye $${f(metrics.fictitiousCost)} ficticio`, icon: '$' },
          { title: 'Ahorro frente al inicial', value: `$${f(metrics.savings)}`, detail: METHOD_NAMES[scenario.method], icon: '↘' },
          { title: 'Ahorro porcentual', value: metrics.percentage === null ? '—' : `${f(metrics.percentage)} %`, detail: metrics.percentage === null ? 'No aplicable con base cero' : 'Sobre el costo inicial', icon: '%' },
          { title: 'Demanda no atendida', value: `${f(metrics.unmet)} kg`, detail: metrics.surplus > 0 ? `${f(metrics.surplus)} kg de oferta excedente` : 'Faltante semanal', icon: '◎' },
        ].map((item, i) => <section className="panel kpi" key={item.title}>
          <div className={`kpi-icon ${i === 3 ? 'kpi-warning' : ''}`} aria-hidden="true">{item.icon}</div>
          <h2>{item.title}</h2><strong>{item.value}</strong><p>{item.detail}</p>
        </section>)}
      </div>
      <Suspense fallback={<p role="status">Cargando gráficas…</p>}><DashboardCharts metrics={metrics} method={METHOD_NAMES[scenario.method]} /></Suspense>
    </motion.div> : selected && <p className="notice" role="status">{STATUS_NAMES[selected.status]}. Los indicadores requieren un óptimo certificado. {selected.diagnostics.join(' ')}</p>}
    {!selected && solver.state !== 'running' && !built.error && <p className="notice">Resuelve el escenario vigente para actualizar los indicadores.</p>}
    <section className="panel model-panel"><div><h2>Modelos del escenario</h2>
      <p>La programación lineal usa los costos de compra de referencia, el presupuesto y las demandas. Transporte usa tarifas por destino y la oferta de {product?.name ?? 'un producto'}.</p>
      <p className="muted">Los resultados corresponden a dos modelos independientes. La oferta por producto se usa por separado y nunca se suma para representar una capacidad compartida.</p></div>
      <div className="row-actions">
        <button type="button" disabled={!scenario.products.length} onClick={() => openPL(scenarioCommercial(scenario))}>Abrir modelo PL</button>
        <button type="button" disabled={!built.model} onClick={() => { if (built.model) openTransport(built.model) }}>Abrir modelo de transporte</button>
      </div>
    </section>
    {built.model && results && report?.(scenario, built.model, results)}
  </div>
}
