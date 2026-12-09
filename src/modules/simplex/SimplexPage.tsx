import { useState } from 'react'
import type { ReactNode } from 'react'
import { Errors } from '../../components/fields'
import { Formula } from '../../components/Formula'
import { academicExample, commercialExample, commercialModel } from '../../data/examples'
import type { CommercialInput } from '../../data/examples'
import { validateLinear } from '../../lib/validation/problems'
import { useSolver } from '../../lib/workers/useSolver'
import type { LinearProblem, SimplexResult } from '../../lib/solvers/types'
import { CommercialEditor, commercialErrors } from './CommercialEditor'
import { LinearEditor } from './LinearEditor'
import { LinearResults } from './LinearResults'

function terms(coefficients: readonly number[]) {
  return coefficients.map((c, j) => `${c < 0 ? '-' : j ? '+' : ''}${Math.abs(c)}x_{${j + 1}}`).join(' ')
}
export function SimplexPage({ initial, imported, report }: {
  initial?: CommercialInput
  imported?: LinearProblem
  report?: (model: LinearProblem, result: SimplexResult, commercial: CommercialInput | undefined) => ReactNode
}) {
  const [mode, setMode] = useState<'academic' | 'commercial'>(initial ? 'commercial' : 'academic')
  const [academic, setAcademic] = useState<LinearProblem>(imported ?? academicExample)
  const [commercial, setCommercial] = useState(initial ?? commercialExample)
  const [custom, setCustom] = useState<LinearProblem>()
  const [attempted, setAttempted] = useState(false)
  const [startAtEnd, setStartAtEnd] = useState(false)
  const solver = useSolver()
  const model = mode === 'academic' ? academic : custom ?? commercialModel(commercial)
  const errors = [...(mode === 'commercial' ? commercialErrors(commercial) : []), ...validateLinear(model)]
  const result = solver.response?.kind === 'linear' ? solver.response.result : undefined
  const reset = () => { solver.reset(); setAttempted(false) }
  const run = (finish: boolean) => {
    setAttempted(true)
    setStartAtEnd(finish)
    if (errors.length) return
    solver.run({ kind: 'linear', problem: model })
  }
  return <div className="stack">
    <header className="page-intro"><div className="eyebrow">Abastecimiento</div><h1>Programación lineal</h1>
      <p>Define cuánto comprar por semana y sigue los pivotes del método Simplex.</p></header>
    <section className="panel">
      <div className="segmented" aria-label="Modo del editor">{(['academic', 'commercial'] as const).map(item =>
        <button type="button" key={item} aria-pressed={mode === item} onClick={() => { reset(); setMode(item) }}>
          {item === 'academic' ? 'Modo académico' : 'Modo comercial'}
        </button>)}</div>
      {mode === 'academic' ? <LinearEditor model={academic} onChange={value => { reset(); setAcademic(value) }} />
        : <><CommercialEditor input={commercial} onChange={value => { reset(); setCommercial(value); setCustom(undefined) }} />
          <details><summary>Editar modelo generado</summary>
            <LinearEditor model={model} onChange={value => { reset(); setCustom(value) }} /></details></>}
      <details open><summary>Formulación matemática</summary>
        <p>Cantidades continuas y no negativas. En el ejemplo, las variables se expresan en kg/semana.</p>
        {errors.length ? <p className="muted">Completa los datos para visualizar el modelo.</p> : <>
          <Formula block math={`\\operatorname{${model.sense}}\\; Z = ${terms(model.objective)}`} />
          {model.constraints.map(row => <Formula key={row.id} block math={`${terms(row.coefficients)} ${row.relation === '<=' ? '\\le' : row.relation === '>=' ? '\\ge' : '='} ${row.rhs}`} />)}
          <Formula block math="x_j \ge 0" />
        </>}
      </details>
      <Errors items={attempted ? errors : []} />
      <div className="row-actions">
        <button className="primary" type="button" disabled={solver.state === 'running'} onClick={() => run(true)}>Resolver todo</button>
        <button type="button" disabled={solver.state === 'running'} onClick={() => run(false)}>Resolver paso a paso</button>
        <button type="button" onClick={reset}>Reiniciar recorrido</button>
        <button type="button" onClick={() => { reset(); setAcademic(academicExample); setCommercial(commercialExample); setCustom(undefined) }}>Restaurar ejemplo PL</button>
        {solver.state === 'running' && <button type="button" onClick={solver.cancel}>Cancelar cálculo</button>}
      </div>
      {(solver.state === 'running' || solver.state === 'cancelled') && <p role="status">{solver.state === 'running' ? 'Calculando…' : 'Cálculo cancelado.'}</p>}
      <Errors items={solver.response?.kind === 'error' ? [solver.response.message] : []} />
    </section>
    {result && <LinearResults model={model} result={result} startAtEnd={startAtEnd} />}
    {result && report?.(model, result, mode === 'commercial' && !custom ? commercial : undefined)}
  </div>
}
