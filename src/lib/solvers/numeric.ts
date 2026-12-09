export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
export const dot = (a: readonly number[], b: readonly number[]) =>
  a.reduce((total, value, index) => total + value * b[index], 0)
export const clean = (value: number, epsilon: number) => Math.abs(value) <= epsilon ? 0 : value
export const close = (a: number, b: number, epsilon: number) =>
  Math.abs(a - b) <= epsilon * Math.max(1, Math.abs(a), Math.abs(b))
export const copyMatrix = (matrix: readonly (readonly number[])[]) => matrix.map(row => [...row])
export const zeros = (m: number, n: number) => Array.from({ length: m }, () => Array<number>(n).fill(0))
export const finiteMatrix = (matrix: readonly (readonly number[])[]) => matrix.every(row => row.every(Number.isFinite))
