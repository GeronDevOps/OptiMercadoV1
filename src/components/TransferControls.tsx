import { useEffect, useRef, useState } from 'react'
import { MAX_JSON_BYTES } from '../lib/storage/scenarios'
import { readTransfer, writeTransfer } from '../lib/export/json'
import type { Transfer } from '../lib/export/json'
import type { Report } from '../lib/export/report'
import { Errors, Field } from './fields'

function download(content: BlobPart, type: string, extension: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = `optimercado-${extension === 'json' ? 'datos' : 'informe'}.${extension}`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
export function ReportPanel({ build }: { build: () => Report }) {
  const [includeSteps, setIncludeSteps] = useState(true)
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const active = useRef(true)
  const latest = useRef(build)
  useEffect(() => { latest.current = build }, [build])
  useEffect(() => { active.current = true; return () => { active.current = false } }, [])
  const exportFile = async (format: 'pdf' | 'xlsx' | 'csv' | 'json') => {
    setWorking(true); setError(''); setMessage('')
    try {
      const report = build()
      let content: BlobPart
      let mime: string
      if (format === 'pdf') {
        const { makePdf } = await import('../lib/export/pdf')
        content = makePdf(report, includeSteps).output('arraybuffer')
        mime = 'application/pdf'
      } else if (format === 'xlsx') {
        const { toXlsx } = await import('../lib/export/xlsx')
        content = new Uint8Array(await toXlsx(report, includeSteps))
        mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      } else if (format === 'csv') {
        const { toCsv } = await import('../lib/export/csv')
        content = toCsv(report, includeSteps)
        mime = 'text/csv;charset=utf-8'
      } else {
        content = writeTransfer(report.transfer)
        mime = 'application/json;charset=utf-8'
      }
      if (active.current && latest.current === build) {
        download(content, mime, format)
        setMessage(`Descarga ${format.toUpperCase()} generada.`)
      } else if (active.current) setError('El modelo cambió durante la exportación. Genera el informe vigente.')
    } catch (error) {
      if (active.current) setError(error instanceof Error ? error.message : 'No se pudo generar la descarga.')
    } finally {
      if (active.current) setWorking(false)
    }
  }
  return <section className="panel"><div className="section-head"><h2>Exportar resultados vigentes</h2>
    <label className="check"><input type="checkbox" checked={includeSteps} onChange={e => setIncludeSteps(e.target.checked)} /> Incluir iteraciones</label></div>
    <div className="row-actions">{(['pdf', 'xlsx', 'csv', 'json'] as const).map(type =>
      <button type="button" key={type} disabled={working} onClick={() => void exportFile(type)}>Descargar {type.toUpperCase()}</button>)}</div>
    {working && <p role="status">Preparando el archivo…</p>}
    {message && <p role="status">{message}</p>}
    <Errors items={error ? [error] : []} />
  </section>
}

export function ImportControl({ current, onImport }: { current: Transfer; onImport: (value: Transfer) => void }) {
  const [pending, setPending] = useState<Transfer>()
  const [error, setError] = useState('')
  const revision = useRef(0)
  useEffect(() => () => { revision.current++ }, [])
  const selectFile = async (file?: File) => {
    const currentRevision = ++revision.current
    setError(''); setPending(undefined)
    if (!file) return
    try {
      if (file.size > MAX_JSON_BYTES) throw new Error('El archivo supera el límite de 2 MB.')
      const parsed = readTransfer(await file.text())
      if (revision.current === currentRevision) setPending(parsed)
    } catch (error) {
      if (revision.current === currentRevision) setError(error instanceof Error ? error.message : 'No se pudo leer el archivo.')
    }
  }
  return <section className="panel"><h2>Importación y copia de datos</h2>
    <p>Formato JSON OptiMercado v1. El archivo contiene las entradas del escenario o modelo.</p>
    <div className="row-actions">
      <Field label="Archivo JSON"><input type="file" accept="application/json,.json" onChange={event => {
        void selectFile(event.target.files?.[0])
        event.target.value = ''
      }} /></Field>
      <button type="button" onClick={() => download(writeTransfer(current), 'application/json;charset=utf-8', 'json')}>Descargar escenario JSON</button>
    </div>
    <Errors items={error ? [error] : []} />
    {pending && <div className="notice"><p>Archivo válido. {pending.kind === 'scenario' ? 'Reemplazará el escenario vigente.'
      : 'Abrirá el editor y reemplazará el modelo cargado en la sesión.'}</p><div className="row-actions">
      <button className="primary" type="button" onClick={() => { onImport(pending); setPending(undefined) }}>Confirmar importación</button>
      <button type="button" onClick={() => setPending(undefined)}>Cancelar importación</button>
    </div></div>}
  </section>
}
