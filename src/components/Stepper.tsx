import { useEffect, useState } from 'react'

export function Stepper({ index, count, onIndex }: { index: number; count: number; onIndex: (index: number) => void }) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing || index >= count - 1) return
    const timer = setTimeout(() => onIndex(index + 1), 1050)
    return () => clearTimeout(timer)
  }, [playing, index, count, onIndex])
  if (count < 1) return null
  const go = (to: number) => { setPlaying(false); onIndex(to) }
  const active = playing && index < count - 1
  return <div className="stepper" aria-label="Navegación de iteraciones">
    <div className="row-actions">
      <button type="button" onClick={() => go(0)} disabled={index === 0}>Inicio</button>
      <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>Anterior</button>
      <button type="button" onClick={() => go(index + 1)} disabled={index === count - 1}>Siguiente</button>
      <button type="button" onClick={() => go(count - 1)} disabled={index === count - 1}>Final</button>
      <button type="button" onClick={() => {
        if (active) setPlaying(false)
        else {
          if (index === count - 1) onIndex(0)
          setPlaying(true)
        }
      }} disabled={count === 1}>{active ? 'Pausar' : 'Reproducir'}</button>
    </div>
    <strong aria-live="polite">Paso {index + 1} de {count}</strong>
  </div>
}
