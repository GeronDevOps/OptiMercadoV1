import { useCallback, useEffect, useRef, useState } from 'react'
import { executeTask } from './tasks'
import type { Response, Task } from './tasks'

export function useSolver() {
  const worker = useRef<Worker | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [state, setState] = useState<'idle' | 'running' | 'done' | 'cancelled'>('idle')
  const [response, setResponse] = useState<Response>()
  const stop = useCallback(() => {
    worker.current?.terminate()
    worker.current = null
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
  }, [])
  useEffect(() => stop, [stop])
  const reset = () => {
    stop()
    setResponse(undefined)
    setState('idle')
  }
  const cancel = () => { stop(); setState('cancelled') }
  const run = useCallback((task: Task) => {
    stop()
    setResponse(undefined)
    setState('running')
    const finish = (response: Response) => { stop(); setResponse(response); setState('done') }
    if (typeof Worker === 'undefined') {
      timer.current = setTimeout(() => finish(executeTask(task)), 0)
      return
    }
    try {
      const next = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' })
      worker.current = next
      next.onmessage = (event: MessageEvent<Response>) => finish(event.data)
      next.onerror = () => finish({ kind: 'error', message: 'El worker de cálculo no pudo ejecutarse.' })
      next.postMessage(task)
    } catch {
      finish({ kind: 'error', message: 'El navegador no pudo iniciar el worker de cálculo.' })
    }
  }, [stop])
  return { state, response, run, reset, cancel }
}
