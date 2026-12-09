# Estado de OptiMercado

## Registro inicial

- Se leyeron íntegros los siete documentos oficiales. La raíz de la aplicación es esta carpeta, entregada sin metadatos Git.
- Entorno Windows con PowerShell, Node v24.22.1 y npm 11.19.1.
- Arquitectura elegida: SPA de Vite con React, dominio TypeScript puro, workers dedicados para permitir cancelación, persistencia local versionada y exportadores diferidos. Base relativa para alojamiento estático.
- En este punto se programaron la instalación y las comprobaciones de compilación, lint y tipos.
## Fase 0 · Verificada

- Archivos: package.json, package-lock.json, index.html, configuración de Vite/Vitest/ESLint/TypeScript y arranque React.
- `npm install` en el entorno restringido devolvió `ENOTFOUND registry.npmjs.org`. `npm install --no-audit --no-fund --fetch-retries=1 --fetch-timeout=15000` con acceso al registro autorizó la descarga y agregó 552 paquetes. npm informó dependencias transitivas obsoletas; la instalación concluyó con código 0.
- `npm run build`, `npm run lint` y `npm run typecheck` completados con código 0; Vite 7.3.8 generó el arranque en `dist/`.
- Chrome y Edge instalados en Windows. Siguiente fase: dominio y pruebas independientes.
## Fase 1 · Verificada

- Archivos: `src/lib/solvers/`, `src/lib/validation/problems.ts`, `src/data/examples.ts` y `src/tests/{oracles,solvers.test}.ts`.
- Gauss-Jordan, Simplex de dos fases, sensibilidad con RHS, geometría 2D, tres métodos de arranque y MODI con árbol y certificado. Se distingue el estado factible inicial del óptimo certificado.
- `npm run typecheck` pasó. `npm run test` pasó 57/57 casos tras corregir una expectativa de alternativas: con costos cero y márgenes positivos se pueden intercambiar ambas asignaciones con el mismo costo.
- Verificación independiente: enumeración de vértices y de asignaciones enteras pequeñas. Las instancias académicas grandes de transporte se contrastaron mediante flujo de costo mínimo por caminos aumentantes, solo en pruebas.
- Siguiente fase: editor PL y visualizaciones interactivas.
## Fase 2 · Verificada

- Archivos: `src/modules/simplex/`, `src/components/`, `src/lib/workers/` y `src/tests/simplex-ui.test.tsx`.
- Editores académico/comercial, modelo KaTeX, tableau con cocientes y operaciones, navegador/reproducción, gráfica con ventana y sensibilidad. Las ediciones invalidan los resultados. El worker dedicado permite cancelar el cálculo.
- `npm run typecheck` pasó. `npm run test` pasó 59/59. Dos pruebas de interacción excedieron inicialmente los 5 s de jsdom; se conservaron las aserciones usando eventos DOM para el nivel de integración. La interacción real con navegador queda programada para fase 6.
- Siguiente fase: matriz, comparación y grafo de transporte.
## Fase 3 · Verificada

- Archivos: `src/modules/transport/`, navegación en `src/App.tsx`, y `src/tests/transport-ui.test.tsx`.
- Matriz rectangular, costos ficticios, comparación inicial/MODI por método, trazas con saldos, potenciales, ciclo y θ, red arrastrable con tabla de rutas.
- `npm run typecheck` pasó. `npm run test` pasó 60/60. La prueba detectó claves React duplicadas al cambiar de método; se corrigió la identidad del grupo de traza y grafo.
- Siguiente fase: catálogo, persistencia, dashboard y teoría.
## Fase 4 · Verificada

- Archivos: `src/lib/scenarios/`, `src/lib/storage/`, `src/modules/dashboard/`, `src/modules/theory/`, `src/data/scenario.ts`, pruebas de escenarios y catálogo.
- Catálogo CRUD con referencias, demanda y costos por ruta explícitos; dashboard calculado, gráficos, escenarios guardados y comparación de supuestos; teoría en KaTeX.
- `npm run test` pasó 64/64, incluida creación, edición, remontaje y eliminación de un destino, y recuperación de almacenamiento corrupto. `npm run typecheck` y `npm run lint` pasaron durante la fase (los comandos se repetirán con todos los archivos al final).
- Ejemplo certificado de papa criolla: 285 kg entregados, 15 kg de faltante y costo 102.250 COP. Los resultados de catálogo y panel derivan del escenario activo.
- Siguiente fase: exportación e importación versionada.
## Fase 5 · Verificada en pruebas de archivo

- Archivos: `src/lib/export/`, `src/components/TransferControls.tsx`, `src/tests/export.test.ts` e integración en `src/App.tsx`.
- PDF con tablas y gráfico, CSV UTF-8 con neutralización de fórmulas, XLSX con cuatro hojas y JSON v1 validado con confirmación. PDF resume la traza; XLSX y CSV incluyen matrices cuando se seleccionan iteraciones.
- `npm run test` pasó 68/68. Se corrigieron dos expectativas de la prueba XLSX: la esquina noroeste cuesta 162.000 COP y el óptimo de 72.000 COP figura en una fila separada. Se verificó la integridad de libros reabiertos y el PDF multipágina.
- Siguiente fase: ejecución de producción en navegador, descargas reales, inspección visual del PDF y pulido.
## Fase 6 · Verificada en producción local

- Archivos: `playwright.config.ts`, `e2e/workflows.spec.ts`, `src/styles.css`, módulos con carga diferida, `public/favicon.png` y capturas en `docs/capturas/`.
- El primer arranque de Playwright encontró restricción de sockets locales. La ejecución autorizada migró de 4173 a 4179 para evitar un conflicto de puerto. La primera corrida en Chrome detectó un 404 del icono del sitio; se agregó el icono local y se recompiló.
- `npm run test` pasó 68/68. `npm run lint` y `npm run typecheck` pasaron. `npm run build` pasó con Vite 7.3.8; permanece un aviso de tamaño para ExcelJS, que se descarga solo al exportar XLSX.
- `npm run test:e2e` pasó 6/6 en Chrome 158.0.8127.108 y Playwright 1.65.2 contra `vite preview`, sin errores de consola. Se verificaron worker PL, MODI y arrastre, CRUD tras recarga, confirmación de JSON, PDF multipágina, relectura de XLSX, CSV/JSON, modo oscuro, teclado y ancho de 390 px.
- Siguiente fase: documentación definitiva y auditoría de criterios.
## Fase 7 · Entrega y aceptación

- Archivos de entrega: `README.md`, `docs/INSTALACION_WINDOWS.md`, `docs/MANUAL.md`, `docs/DESPLIEGUE.md`, `docs/TECNICA.md`, `docs/MATEMATICA.md`, `docs/SUSTENTACION.md` y cuatro capturas reales.
- La inspección visual detectó etiquetas de rutas cruzadas superpuestas y un enlace de salto visible en algunas capturas de página completa. Se escalonaron las etiquetas, se ajustó la visibilidad del enlace sin quitar su foco por teclado y se normalizó `-0` en pantalla. Se recompiló y repitieron las cinco comprobaciones finales.
- Se inspeccionaron las tres páginas del PDF exportado desde Chrome con Poppler 26.11.0. Se verificaron acentos, tablas, gráfica, saltos y paginación. El entorno de Poppler informó fuentes de respaldo ausentes para Symbol/ArialUnicode; las páginas del informe en español se renderizaron legibles.
- Los ejemplos resueltos y las cinco referencias académicas de PL y las cinco de transporte están en `docs/MATEMATICA.md` y `docs/SUSTENTACION.md`.

### Comandos finales

| Comando | Resultado |
| --- | --- |
| `npm run test` | 68 pruebas Vitest aprobadas en 6 archivos. |
| `npm run build` | Compilación estática en `dist/`, salida 0. Referencias relativas verificadas en `dist/index.html`. |
| `npm run lint` | Salida 0. |
| `npm run typecheck` | Salida 0. |
| `npm run test:e2e` | 6 flujos aprobados, sin errores de consola, en Chrome de Windows contra la compilación. |

### Criterios revisados

| Requisito | Entrega comprobada |
| --- | --- |
| Programación lineal | Modos académico/comercial, trazas Gauss-Jordan, dos fases, estados, gráfica 2D y sensibilidad. Pruebas con vértices independientes y recorridos E2E. |
| Transporte | Tres bases iniciales, MODI, degeneración, faltante/excedente, potenciales, ciclos y red con tabla. Oráculos y E2E de edición y arrastre. |
| Dashboard y escenarios | CRUD, recuperación, guardado local, generación de modelos, KPIs certificados y comparación. Pruebas de catálogo, oráculos, métricas y recarga. |
| Teoría | Guía en español con KaTeX, glosario, explicaciones por paso y fuentes. Navegación por teclado verificada. |
| Importación y exportación | Validación y confirmación JSON, CSV seguro, XLSX reabierto y PDF multipágina. Descargas verificadas desde Chrome. |
| Instalación y entrega | Lockfile, scripts, documentación técnica, manual, instalación Windows, despliegue estático y guion de ocho minutos. |

### Límites y alcance de verificación

- Se verificó Chrome de escritorio y 390 px emulados en Windows. Firefox, Safari, dispositivos físicos y la apertura en Microsoft Excel de escritorio quedaron fuera de la ejecución. El formato XLSX se reabrió con ExcelJS.
- El alojamiento se verificó en previsualización local. No se publicó en un servicio externo. Sin metadatos Git en el paquete inicial.
- La sensibilidad se omite cuando se eliminan filas redundantes; en ese caso se conserva la comprobación primal. Los modelos de compra y transporte son independientes. Los editores individuales usan borradores en sesión; la persistencia de catálogo y copias corresponde a Escenarios.
- El PDF resume las iteraciones, mientras XLSX y CSV incluyen matrices cuando se habilitan. En redes densas las etiquetas del grafo pueden requerir zoom o consultar la tabla de rutas. ExcelJS mantiene el aviso de tamaño como módulo de carga diferida.

Fecha de verificación local: 8 de diciembre de 2026 (America/Bogota). Fases 0–7 entregadas.
