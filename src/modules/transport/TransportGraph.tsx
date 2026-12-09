import { useEffect, useMemo, useState } from 'react'
import { Background, BaseEdge, Controls, getBezierPath, MarkerType, Position, ReactFlow, useNodesState } from '@xyflow/react'
import type { Edge, EdgeProps, Node } from '@xyflow/react'
import { useReducedMotion } from 'framer-motion'
import '@xyflow/react/dist/style.css'
import { ScrollTable } from '../../components/fields'
import { useFormat } from '../../components/format'
import type { BalancedTransport } from '../../lib/solvers/types'

type Route = Edge<{ labelSlot: number }, 'transportRoute'>

function RouteEdge(props: EdgeProps<Route>) {
  const [path, labelX, labelY] = getBezierPath(props)
  const offset = (props.data?.labelSlot ?? 1) - 1
  return <BaseEdge id={props.id} path={path} style={props.style} markerEnd={props.markerEnd}
    label={props.label} labelStyle={props.labelStyle} labelBgStyle={props.labelBgStyle}
    labelX={labelX + offset * 40} labelY={labelY + offset * 23} />
}
const edgeTypes = { transportRoute: RouteEdge }

export function allocationRoutes(p: BalancedTransport, allocations: readonly (readonly number[])[]) {
  return allocations.flatMap((row, i) => row.flatMap((quantity, j) => quantity > 0 ? [{
    i, j, quantity, cost: p.costs[i][j],
    kind: p.dummy?.axis === 'origin' && p.dummy.index === i ? 'Faltante' :
      p.dummy?.axis === 'destination' && p.dummy.index === j ? 'Excedente' : 'Envío real',
  }] : []))
}

export function TransportGraph({ model, allocations }: { model: BalancedTransport; allocations: readonly (readonly number[])[] }) {
  const f = useFormat()
  const [animate, setAnimate] = useState(false)
  const reduced = useReducedMotion()
  const routes = allocationRoutes(model, allocations)
  const maximum = Math.max(1, ...routes.map(route => route.quantity))
  const positions = useMemo<Node[]>(() => [
    ...model.origins.map((origin, i) => ({
      id: `o-${i}`, type: 'input', data: { label: origin.name }, position: { x: 0, y: i * 91 },
      sourcePosition: Position.Right, className: 'flow-node',
    })),
    ...model.destinations.map((destination, j) => ({
      id: `d-${j}`, type: 'output', data: { label: destination.name }, position: { x: 500, y: j * 91 },
      targetPosition: Position.Left, className: 'flow-node',
    })),
  ], [model])
  const [nodes, setNodes, onNodesChange] = useNodesState(positions)
  useEffect(() => setNodes(positions), [positions, setNodes])
  const edges: Route[] = routes.map(({ i, j, quantity, cost, kind }) => ({
    id: `r-${i}-${j}`, type: 'transportRoute', data: { labelSlot: (i + 2 * j) % 3 }, source: `o-${i}`, target: `d-${j}`,
    label: `${f(quantity)} kg · ${f(cost)} COP/kg`,
    ariaLabel: `${model.origins[i].name} → ${model.destinations[j].name}, ${f(quantity)} kg, ${f(cost)} COP/kg, ${kind}`,
    markerEnd: { type: MarkerType.ArrowClosed, color: kind === 'Envío real' ? '#298066' : '#b16029' },
    animated: animate && !reduced, labelStyle: { fill: '#172e27', fontSize: 12 },
    labelBgStyle: { fill: '#f3f7f3', fillOpacity: .94 },
    style: { stroke: kind === 'Envío real' ? '#298066' : '#b16029',
      strokeDasharray: kind !== 'Envío real' ? '6 5' : undefined, strokeWidth: 1.5 + 4 * quantity / maximum },
  }))
  return <section className="panel">
    <div className="section-head"><h2>Red de distribución</h2>
      <label className="check"><input type="checkbox" disabled={Boolean(reduced)} checked={animate && !reduced}
        onChange={event => setAnimate(event.target.checked)} /> Animar rutas</label></div>
    <p className="muted">Arrastra los nodos para reorganizar el grafo. El grosor representa kg; las líneas discontinuas representan faltantes o excedentes.</p>
    <div className="flow" role="region" aria-label="Grafo de transporte">
      <ReactFlow nodes={nodes} edges={edges} edgeTypes={edgeTypes} onNodesChange={onNodesChange} fitView
        minZoom={0.08} nodesConnectable={false} deleteKeyCode={null} proOptions={{ hideAttribution: true }}
        ariaLabelConfig={{
          'node.a11yDescription.default': 'Selecciona el nodo y usa las flechas para moverlo.',
          'controls.ariaLabel': 'Controles del grafo', 'controls.zoomIn.ariaLabel': 'Acercar',
          'controls.zoomOut.ariaLabel': 'Alejar', 'controls.fitView.ariaLabel': 'Ajustar vista',
          'controls.interactive.ariaLabel': 'Cambiar interacción',
        }}>
        <Background gap={18} color="#a5b7af" /><Controls showInteractive={false} />
      </ReactFlow>
    </div>
    <ScrollTable label="Rutas positivas"><thead><tr><th>Origen</th><th>Destino</th><th>Tipo</th><th>kg</th><th>COP/kg</th></tr></thead>
      <tbody>{routes.map(route => <tr key={`${route.i}-${route.j}`}><th scope="row">{model.origins[route.i].name}</th>
        <td>{model.destinations[route.j].name}</td><td>{route.kind}</td><td>{f(route.quantity)}</td><td>{f(route.cost)}</td>
      </tr>)}</tbody>
    </ScrollTable>
    {!routes.length && <p>La asignación no contiene cantidades positivas.</p>}
  </section>
}
