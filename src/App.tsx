import { lazy, Suspense, useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { PrecisionProvider } from './components/format'
import { ImportControl, ReportPanel } from './components/TransferControls'
import { linearReport, transportReport } from './lib/export/report'
import type { Transfer } from './lib/export/json'
import type { CommercialInput } from './data/examples'
import type { LinearProblem, TransportProblem } from './lib/solvers/types'
import { defaultWorkspace, readWorkspace, writeWorkspace } from './lib/storage/scenarios'
import { DashboardPage } from './modules/dashboard/DashboardPage'

const CatalogPage = lazy(() => import('./modules/dashboard/CatalogPage').then(module => ({ default: module.CatalogPage })))
const TheoryPage = lazy(() => import('./modules/theory/TheoryPage').then(module => ({ default: module.TheoryPage })))
const TransportPage = lazy(() => import('./modules/transport/TransportPage').then(module => ({ default: module.TransportPage })))
const ScenarioManager = lazy(() => import('./modules/dashboard/ScenarioManager').then(module => ({ default: module.ScenarioManager })))
const SimplexPage = lazy(() => import('./modules/simplex/SimplexPage').then(module => ({ default: module.SimplexPage })))
const routes = [
  { id: 'panel', label: 'Panel de operaciones', icon: '▦' },
  { id: 'simplex', label: 'Programación lineal', icon: '∿' },
  { id: 'transporte', label: 'Transporte', icon: '⇄' },
  { id: 'catalogo', label: 'Catálogo y demanda', icon: '▤' },
  { id: 'escenarios', label: 'Escenarios', icon: '◇' },
  { id: 'teoria', label: 'Guía de métodos', icon: '⊞' },
] as const
const getRoute = () => routes.find(({ id }) => location.hash === `#${id}`)?.id ?? 'panel'
const readTheme = () => {
  try { return localStorage.getItem('optimercado-theme') === 'dark' } catch { return false }
}
const loadWorkspace = () => {
  try { return readWorkspace(localStorage) } catch { return { workspace: defaultWorkspace(), message: 'El navegador restringe el almacenamiento local.' } }
}
export default function App() {
  const [route, setRoute] = useState(getRoute)
  const [dark, setDark] = useState(readTheme)
  const [digits, setDigits] = useState(4)
  const [loaded] = useState(loadWorkspace)
  const [workspace, setWorkspace] = useState(loaded.workspace)
  const [storageError, setStorageError] = useState<string>()
  const [importedPL, setImportedPL] = useState<LinearProblem>()
  const [generatedPL, setGeneratedPL] = useState<CommercialInput>()
  const [generatedTransport, setGeneratedTransport] = useState<TransportProblem>()
  useEffect(() => {
    const onHash = () => { setRoute(getRoute()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.setItem('optimercado-theme', dark ? 'dark' : 'light') } catch { /* El tema sigue activo en memoria. */ }
  }, [dark])
  useEffect(() => {
    try { setStorageError(writeWorkspace(localStorage, workspace)) } catch { setStorageError('No se pudo acceder al almacenamiento local.') }
  }, [workspace])
  const changeScenario = (active: typeof workspace.active) => setWorkspace({ ...workspace, active })
  const importTransfer = (value: Transfer) => {
    if (value.kind === 'scenario') {
      changeScenario(value.data)
      location.hash = 'panel'
    } else if (value.kind === 'linear') {
      setGeneratedPL(undefined)
      setImportedPL(value.data)
      location.hash = 'simplex'
    } else {
      setGeneratedTransport(value.data)
      location.hash = 'transporte'
    }
  }
  return <MotionConfig reducedMotion="user"><PrecisionProvider digits={digits}>
    <a className="skip" href="#contenido" onClick={event => { event.preventDefault(); document.getElementById('contenido')?.focus() }}>Saltar al contenido</a>
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#panel"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>OptiMercado<small>Laboratorio de operaciones</small></span></a>
        <nav aria-label="Navegación principal">{routes.map(item => <a href={`#${item.id}`} key={item.id} aria-current={route === item.id ? 'page' : undefined}>
          <span aria-hidden="true">{item.icon}</span>{item.label}</a>)}</nav>
        <div className="sidebar-note"><span className="sidebar-dot" /> Supermercado ficticio<br /><span className="sidebar-unit">Colombia · COP · kg semanales</span></div>
      </aside>
      <div className="workspace">
        <div className="topbar"><span>Espacio de trabajo <span aria-hidden="true">/</span> <strong>{routes.find(item => item.id === route)?.label}</strong></span>
          <div className="row-actions"><label className="precision">Decimales <select value={digits} onChange={event => setDigits(Number(event.target.value))}>
            {[0, 2, 4, 6, 8].map(value => <option key={value}>{value}</option>)}</select></label>
            <button type="button" aria-pressed={dark} onClick={() => setDark(!dark)}><span aria-hidden="true">{dark ? '☀' : '☾'} </span>{dark ? 'Modo claro' : 'Modo oscuro'}</button>
          </div>
        </div>
        <main id="contenido" tabIndex={-1}>
          {(storageError ?? loaded.message) && <p className="notice" role="status">{storageError ?? loaded.message}</p>}
          <Suspense fallback={<p role="status" className="notice">Cargando módulo…</p>}>
          {route === 'panel' && <DashboardPage scenario={workspace.active} onChange={changeScenario}
            openPL={model => { setImportedPL(undefined); setGeneratedPL(model); location.hash = 'simplex' }}
            openTransport={model => { setGeneratedTransport(model); location.hash = 'transporte' }}
            report={(scenario, model, results) => <ReportPanel build={() => transportReport(model, results, scenario.method, scenario)} />} />}
          {route === 'catalogo' && <CatalogPage scenario={workspace.active} onChange={changeScenario} />}
          {route === 'simplex' && <SimplexPage initial={generatedPL} imported={importedPL} report={(model, result) => <ReportPanel build={() => linearReport(model, result)} />} />}
          {route === 'transporte' && <TransportPage initial={generatedTransport} report={(model, results, selected) => <ReportPanel build={() => transportReport(model, results, selected)} />} />}
          {route === 'escenarios' && <div className="stack">
            <header className="page-intro"><div className="eyebrow">Datos del supermercado</div><h1>Escenarios</h1>
              <p>Guarda una copia, restaura los datos de ejemplo y compara los costos semanales.</p></header>
            <ScenarioManager key={JSON.stringify(workspace.active)} workspace={workspace} onChange={setWorkspace} />
            <ImportControl current={{ version: 1, kind: 'scenario', data: workspace.active }} onImport={importTransfer} />
          </div>}
          {route === 'teoria' && <TheoryPage />}
          </Suspense>
        </main>
      </div>
    </div>
  </PrecisionProvider></MotionConfig>
}
