import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export function Formula({ math, block = false }: { math: string; block?: boolean }) {
  const html = useMemo(() => katex.renderToString(math, { displayMode: block, throwOnError: false }), [math, block])
  return <span className={block ? 'formula-block' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
}
