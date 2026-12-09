import { useState } from 'react'
import { Field, NumberInput, ScrollTable } from '../../components/fields'
import { useFormat } from '../../components/format'
import { graphLinear } from '../../lib/solvers/geometry'
import type { Point } from '../../lib/solvers/geometry'
import type { LinearProblem, SimplexResult } from '../../lib/solvers/types'

export function LinearGraph({ problem, result }: { problem: LinearProblem; result: SimplexResult }) {
  const [xmax, setXmax] = useState<number>()
  const [ymax, setYmax] = useState<number>()
  const f = useFormat()
  const optimum = result.status === 'optimal' ? result : undefined
  const defaults = graphLinear(problem, optimum?.solution, optimum?.objective)
  if (!defaults) return null
  const graph = graphLinear(problem, optimum?.solution, optimum?.objective, {
    x: xmax && xmax > 0 ? xmax : defaults.frame.x, y: ymax && ymax > 0 ? ymax : defaults.frame.y,
  })!
  const x = (value: number) => 60 + 500 * value / graph.frame.x
  const y = (value: number) => 280 - 240 * value / graph.frame.y
  const point = ([a, b]: Point) => `${x(a)},${y(b)}`
  const colors = ['#167c83', '#9763ad', '#2679b8', '#9a581b', '#526d36']
  const solution = optimum?.solution && optimum.solution[0] <= graph.frame.x && optimum.solution[1] <= graph.frame.y
    ? [optimum.solution[0], optimum.solution[1]] as const : undefined
  return <section className="panel">
    <div className="section-head"><h2>Región factible</h2><span className="tag">{graph.unboundedRegion ? 'Región no acotada' : 'Vista en dos variables'}</span></div>
    <div className="field-grid">
      <Field label="Extremo horizontal"><NumberInput min={0} placeholder={String(defaults.frame.x)} value={xmax ?? null} onValue={setXmax} /></Field>
      <Field label="Extremo vertical"><NumberInput min={0} placeholder={String(defaults.frame.y)} value={ymax ?? null} onValue={setYmax} /></Field>
    </div>
    <p className="muted">Ventana de 0 a {f(graph.frame.x)} y de 0 a {f(graph.frame.y)}. Sus bordes pertenecen al recorte visual.</p>
    <svg className="linear-graph" viewBox="0 0 620 330" role="img" aria-label="Gráfico cartesiano de restricciones, región factible y solución">
      <rect x="60" y="40" width="500" height="240" fill="#f4f9f6" stroke="#a9bfb4" />
      {[0, 0.25, 0.5, 0.75, 1].map(t => <g key={t} fill="#314d43" fontSize="11" textAnchor="middle">
        <line x1={x(t * graph.frame.x)} x2={x(t * graph.frame.x)} y1="40" y2="280" stroke="#d0dad5" />
        <line x1="60" x2="560" y1={y(t * graph.frame.y)} y2={y(t * graph.frame.y)} stroke="#d0dad5" />
        <text x={x(t * graph.frame.x)} y="299">{f(t * graph.frame.x)}</text>
        <text x="29" y={y(t * graph.frame.y) + 4}>{f(t * graph.frame.y)}</text>
      </g>)}
      {graph.clipped.length >= 3 && <polygon points={graph.clipped.map(point).join(' ')} fill="#78bf8b" fillOpacity=".42" />}
      {graph.clipped.length === 2 && <polyline points={graph.clipped.map(point).join(' ')} fill="none" stroke="#1b8d60" strokeWidth="5" />}
      {graph.lines.map((line, i) => <polyline key={i} points={line.points.map(point).join(' ')} fill="none"
        stroke={line.id === 'Recta objetivo' ? '#b2461e' : colors[i % colors.length]}
        strokeWidth="2.4" strokeDasharray={line.id === 'Recta objetivo' ? '7 5' : undefined} />)}
      {graph.vertices.filter(([a, b]) => a <= graph.frame.x && b <= graph.frame.y).map(([a, b], i) =>
        <circle key={i} cx={x(a)} cy={y(b)} r="4.5" fill="#153f32" stroke="#fff"><title>{f(a)}, {f(b)}</title></circle>)}
      {solution && <circle cx={x(solution[0])} cy={y(solution[1])} r="8" fill="#b2461e" stroke="#fff" strokeWidth="2"><title>Solución óptima</title></circle>}
      <text x="570" y="284" fill="#314d43" fontSize="13">x₁</text><text x="48" y="28" fill="#314d43" fontSize="13">x₂</text>
    </svg>
    <p>Área verde: región factible recortada. Puntos oscuros: vértices. Círculo naranja y línea discontinua: solución y objetivo de un óptimo.</p>
    <ScrollTable label="Semiplanos y fronteras"><thead><tr><th>Restricción</th><th>Semiplano o recta</th></tr></thead>
      <tbody>{problem.constraints.map((row, i) => <tr key={row.id}><th scope="row">R{i + 1}</th>
        <td>{f(row.coefficients[0])} x₁ + ({f(row.coefficients[1])}) x₂ {row.relation} {f(row.rhs)}</td></tr>)}</tbody>
    </ScrollTable>
    {graph.vertices.length > 0 && <p>Vértices matemáticos: {graph.vertices.map(([a, b]) => `(${f(a)}; ${f(b)})`).join(' · ')}.</p>}
  </section>
}
