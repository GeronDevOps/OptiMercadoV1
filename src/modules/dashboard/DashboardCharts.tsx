import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ScrollTable } from '../../components/fields'
import { useFormat } from '../../components/format'
import type { transportMetrics } from '../../lib/scenarios/model'

type Metrics = NonNullable<ReturnType<typeof transportMetrics>>

export function DashboardCharts({ metrics, method }: { metrics: Metrics; method: string }) {
  const f = useFormat()
  const costs = [
    { label: 'Plan inicial', value: metrics.initial, fill: '#ba7040' },
    { label: 'Plan MODI', value: metrics.total, fill: '#3b8b68' },
  ]
  const coverage = [
    { label: 'Entrega real', value: metrics.delivered, color: '#3b8b68' },
    { label: 'Demanda no atendida', value: metrics.unmet, color: '#cf8653' },
  ]
  return <>
    <div className="charts-grid">
      <section className="panel chart-panel"><h2>Costo del plan</h2><p className="muted">Comparación en COP · {method} y MODI</p>
        <div className="chart-frame" role="img" aria-label="Costo inicial y costo con MODI">
          <ResponsiveContainer width="100%" height={226} initialDimension={{ width: 310, height: 226 }}>
            <BarChart data={costs} margin={{ top: 12, right: 14, left: 12, bottom: 4 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
              <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} tickFormatter={value => f(value)} axisLine={false} tickLine={false} />
              <Tooltip formatter={value => `${f(Number(value))} COP`} cursor={{ fill: 'var(--green-tint)' }} />
              <Bar dataKey="value" name="Costo" radius={[6, 6, 0, 0]} maxBarSize={76} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="panel chart-panel"><h2>Cobertura de demanda</h2><p className="muted">Entrega real frente a demanda semanal</p>
        <div className="chart-frame donut" role="img" aria-label="Entrega real y demanda no atendida">
          <ResponsiveContainer width="100%" height={208} initialDimension={{ width: 280, height: 208 }}>
            <PieChart><Pie data={coverage} dataKey="value" nameKey="label" innerRadius={55} outerRadius={80}
              isAnimationActive={false} stroke="var(--surface)">{coverage.map(item => <Cell key={item.label} fill={item.color} />)}</Pie>
              <Tooltip formatter={value => `${f(Number(value))} kg`} /></PieChart>
          </ResponsiveContainer>
          <div className="donut-label" aria-hidden="true"><strong>{metrics.delivered + metrics.unmet > 0 ? f(100 * metrics.delivered / (metrics.delivered + metrics.unmet)) : '—'}%</strong><small>Cubierto</small></div>
        </div>
        <ul className="chart-legend">{coverage.map(item => <li key={item.label}>
          <span style={{ background: item.color }} aria-hidden="true" /><span>{item.label}</span><strong>{f(item.value)} kg</strong>
        </li>)}</ul>
      </section>
    </div>
    <section className="panel"><h2>Utilización real por proveedor</h2><p className="muted">Las capacidades corresponden al producto seleccionado.</p>
      <ScrollTable label="Utilización real por proveedor"><thead><tr><th>Proveedor</th><th>Despachado (kg)</th><th>Oferta semanal (kg)</th><th>Utilización</th></tr></thead>
        <tbody>{metrics.providers.map(item => <tr key={item.id}><th scope="row">{item.name}</th><td>{f(item.used)}</td><td>{f(item.supply)}</td>
          <td>{item.utilization === null ? 'No aplicable' : <div className="utilization"><progress max={100} value={item.utilization}
            aria-label={`Utilización de ${item.name}`} /><span>{f(item.utilization)} %</span></div>}</td></tr>)}</tbody>
      </ScrollTable>
    </section>
  </>
}
