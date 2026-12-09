import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'

const Precision = createContext(4)
export function PrecisionProvider({ digits, children }: { digits: number; children: ReactNode }) {
  return <Precision.Provider value={digits}>{children}</Precision.Provider>
}
export const useFormat = () => {
  const digits = useContext(Precision)
  return useMemo(() => {
    const formatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: digits })
    return (value: number) => value !== 0 && Math.abs(value) < 10 ** -digits ? value.toExponential(Math.min(digits, 4)) : formatter.format(value === 0 ? 0 : value)
  }, [digits])
}
