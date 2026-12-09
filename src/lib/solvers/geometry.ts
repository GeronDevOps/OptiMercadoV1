import { close, dot } from './numeric'
import { constraintViolation } from './simplex'
import type { LinearProblem, Relation } from './types'

export type Point = readonly [number, number]
export interface HalfPlane { readonly id: string; readonly coefficients: Point; readonly relation: Relation; readonly rhs: number }
export interface GraphWindow { readonly x: number; readonly y: number }

const EPS = 1e-9
const axes: readonly HalfPlane[] = [
  { id: 'Eje vertical', coefficients: [1, 0], relation: '>=', rhs: 0 },
  { id: 'Eje horizontal', coefficients: [0, 1], relation: '>=', rhs: 0 },
]
const feasible = (planes: readonly HalfPlane[], point: Point) => planes.every(plane => {
  const lhs = dot(plane.coefficients, point)
  return constraintViolation(plane.relation, lhs, plane.rhs) <= EPS * Math.max(1, Math.abs(lhs), Math.abs(plane.rhs))
})
function intersection(a: HalfPlane, b: HalfPlane): Point | undefined {
  const [ax, ay] = a.coefficients
  const [bx, by] = b.coefficients
  const determinant = ax * by - ay * bx
  if (Math.abs(determinant) <= Number.EPSILON * 8 * Math.max(Math.abs(ax * by), Math.abs(ay * bx))) return
  const point: Point = [(a.rhs * by - ay * b.rhs) / determinant, (ax * b.rhs - a.rhs * bx) / determinant]
  if (point.every(Number.isFinite)) return point
}
function vertices(planes: readonly HalfPlane[]): Point[] {
  const solutions: Point[] = []
  planes.forEach((plane, index) => {
    for (const other of planes.slice(index + 1)) {
      const point = intersection(plane, other)
      if (point && feasible(planes, point) && !solutions.some(p => close(p[0], point[0], EPS) && close(p[1], point[1], EPS))) {
        solutions.push(point)
      }
    }
  })
  if (solutions.length < 3) return solutions
  const center = solutions.reduce(([x, y], point) => [x + point[0] / solutions.length, y + point[1] / solutions.length], [0, 0])
  return solutions.sort((a, b) => Math.atan2(a[1] - center[1], a[0] - center[0]) - Math.atan2(b[1] - center[1], b[0] - center[0]))
}

export function graphLinear(problem: LinearProblem, solution?: readonly number[], objective?: number, window?: GraphWindow) {
  if (problem.variables.length !== 2) return undefined
  const constraints = problem.constraints.map(({ id, coefficients, relation, rhs }): HalfPlane =>
    ({ id, coefficients: [coefficients[0], coefficients[1]], relation, rhs }))
  const planes = [...axes, ...constraints]
  const corners = vertices(planes)
  const recession = vertices([...planes.map(plane => ({ ...plane, rhs: 0 })),
    { id: 'Normalización', coefficients: [1, 1], relation: '=', rhs: 1 }])
  const frame = window ?? {
    x: Math.max(1, ...corners.map(v => v[0]), solution?.[0] ?? 0) * 1.25,
    y: Math.max(1, ...corners.map(v => v[1]), solution?.[1] ?? 0) * 1.25,
  }
  const box: HalfPlane[] = [
    ...axes, { id: 'Ventana X', coefficients: [1, 0], relation: '<=', rhs: frame.x },
    { id: 'Ventana Y', coefficients: [0, 1], relation: '<=', rhs: frame.y },
  ]
  const objectiveLine: HalfPlane[] = objective === undefined ? [] : [{
    id: 'Recta objetivo', coefficients: [problem.objective[0], problem.objective[1]], relation: '=', rhs: objective,
  }]
  const visible = [...constraints, ...objectiveLine].filter(plane => plane.coefficients.some(value => value !== 0))
  return {
    vertices: corners, clipped: vertices([...box, ...constraints]), frame,
    unboundedRegion: corners.length > 0 && recession.length > 0,
    lines: visible.map(plane => ({ ...plane, points: vertices([...box, { ...plane, relation: '=' }]) })),
  }
}
