import type { ComponentProps, ReactNode } from 'react'

export function NumberInput({ value, onValue, ...props }:
  Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & { value: number | null; onValue: (value: number) => void }) {
  return <input {...props} type="number" step="any" value={value !== null && Number.isFinite(value) ? value : ''}
    onChange={event => onValue(event.currentTarget.valueAsNumber)} />
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}
export function Errors({ items }: { items: readonly string[] }) {
  if (!items.length) return null
  return <div className="notice error" role="alert"><ul>{items.map((text, i) => <li key={i}>{text}</li>)}</ul></div>
}
export function ScrollTable({ children, label }: { children: ReactNode; label: string }) {
  return <div className="table-scroll" role="region" tabIndex={0} aria-label={label}><table>
    <caption className="sr-only">{label}</caption>{children}
  </table></div>
}
let sequence = 0
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${sequence++}`
