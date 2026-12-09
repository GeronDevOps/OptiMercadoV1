# Arquitectura
SPA estática, sin servidor. Separar dominio, aplicación y presentación. Solvers funciones puras, sin React, DOM ni localStorage. UI consume resultados tipados y trazas. Worker Web para cálculos si necesario, cancelación terminando worker; pruebas directas de funciones puras. Estado React/context o reducer, persistencia mediante adaptador con esquema versionado. Evitar duplicar fórmulas en componentes.

src/
  components/ (layout, tablas, campos, fórmulas, stepper, errores)
  modules/simplex/ (editor, tableau, gráfica, sensibilidad)
  modules/transport/ (editor, trazas, grafo)
  modules/dashboard/ (CRUD, escenarios, KPIs)
  modules/theory/
  lib/solvers/ (types.ts, simplex.ts, gaussJordan.ts, transporte.ts, vogel.ts, modi.ts, sensitivity.ts, geometry.ts)
  lib/validation/ (esquemas y límites)
  lib/export/ (pdf, csv, xlsx, json)
  lib/storage/
  lib/workers/
  data/ (fixtures ficticios)
  tests/ (unitarios e integración)
  App.tsx
  main.tsx
 e2e/ (Playwright)
 docs/ (matemática, manual, sustentación, capturas reales si disponibles)

Contratos orientativos: LinearProblem {sense, variables, objective, constraints}; Constraint {id, coefficients, relation, rhs}; SimplexResult {status, steps, solution?, objective?, diagnostics, sensitivity?}; TableauStep {phase, basis, columns, matrix, entering?, leaving?, pivot?, ratios?, rowOperations, explanation}; TransportProblem {origins, destinations, costs, supply, demand}; TransportStep {allocations, basis, remainingSupply, remainingDemand, penalties?, potentials?, reducedCosts?, cycle?, theta?, cost, explanation}; TransportResult {status, initialSteps, optimizationSteps, allocations, totalCost, diagnostics}. Definir tipos exactos y readonly donde corresponda. Mantener IDs estables. Trazas serializables sin Infinity (representar prioridad especial como etiqueta o null). Usar hash routing o navegación compatible con hosting estático; documentar base path. Exportaciones cargadas bajo demanda. No exigir red en ejecución después de cargar activos.
