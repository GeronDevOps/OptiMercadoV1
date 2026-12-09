import { executeTask } from './tasks'
import type { Task } from './tasks'

self.onmessage = (event: MessageEvent<Task>) => {
  try {
    self.postMessage(executeTask(event.data))
  } catch (error) {
    self.postMessage({ kind: 'error', message: error instanceof Error ? error.message : 'Error de cálculo.' })
  }
}
