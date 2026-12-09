# Documentación técnica

OptiMercado es una SPA estática desarrollada con React 19, TypeScript estricto y Vite 7. Usa Tailwind CSS y estilos propios, Framer Motion, Recharts, React Flow y KaTeX. Las fuentes y librerías se sirven desde la compilación.

| Ubicación | Responsabilidad |
| --- | --- |
| `src/lib/solvers/` | Tipos y funciones puras de Simplex, Gauss-Jordan, sensibilidad, geometría y transporte. |
| `src/lib/validation/` | Validación de dimensiones, magnitudes y opciones numéricas. |
| `src/lib/scenarios/` | Catálogo, construcción de instancias, comparación de supuestos y KPIs. |
| `src/lib/workers/` | Ejecución de tareas tipadas, transporte de resultados y cancelación. |
| `src/lib/storage/` | Lectura, escritura y recuperación de un espacio de trabajo v1. |
| `src/lib/export/` | Tablas de informes y serializadores PDF, XLSX, CSV y JSON. |
| `src/components/` y `src/modules/` | Componentes de interfaz y pantallas. |
| `src/data/` | Ejemplos ficticios. |
| `src/tests/` y `e2e/` | Pruebas de dominio, integración, formatos y navegador. |

## Flujo de cálculo

1. El editor valida su borrador. El dashboard convierte el escenario en una matriz para el producto seleccionado usando ofertas y tarifas explícitas.
2. El hook de la pantalla lanza un Web Worker. El worker ejecuta el solver de TypeScript y entrega una respuesta serializable con estado, trazas, asignaciones y certificado cuando corresponde. Un entorno sin API Worker usa un cálculo diferido de respaldo en el hilo principal.
3. La UI conserva las instantáneas de la ejecución y renderiza las tablas. Un cambio de entrada invalida el resultado anterior. La cancelación termina el worker y descarta su respuesta.
4. Las rutas y las gráficas cargan bajo demanda. Los exportadores de PDF, XLSX y CSV se cargan al solicitarse. El reporte se construye desde la ejecución vigente y sus entradas.
5. El espacio de trabajo de escenario se guarda bajo `optimercado.workspace.v1`. La carga valida el esquema y recupera los ejemplos si el contenido es ilegible. La preferencia de tema tiene su propia clave.

## Contratos de intercambio

El JSON de descarga contiene `version: 1`, un `kind` que puede ser `scenario`, `linear` o `transport`, y `data` con las entradas. La importación limita el tamaño, valida tipos, dimensiones y referencias, y espera confirmación antes de aplicar los datos. Los resultados se recalculan a partir de las entradas importadas.

- **PDF** usa jsPDF/autotable. Aplica paginación, encabezados y un gráfico generado a partir de datos del reporte. La opción de iteraciones incorpora la traza resumida.
- **XLSX** usa ExcelJS para las hojas Entradas, Resultados, Iteraciones y Comparación. Conserva los números como celdas numéricas. Los resultados se calcularon en TypeScript.
- **CSV** usa UTF-8 con BOM, comas y CRLF. Escapa comillas y neutraliza texto que puede activar una fórmula en una hoja de cálculo.
- **JSON** conserva únicamente las entradas vigentes. Las copias de otros escenarios quedan en el navegador.

## Alcance y límites

| Área | Límite o criterio |
| --- | --- |
| PL académica | 1–20 variables y hasta 40 restricciones. |
| PL comercial | Hasta 19 productos para reservar presupuesto y capacidad dentro de 40 restricciones. |
| Transporte | 1–20 orígenes y destinos reales. El balance puede añadir una fila o columna. |
| Números | Finitos, con magnitud de entrada máxima de 10⁹. Los precios de catálogo, cantidades y distancias son no negativos. |
| Opciones internas | Tolerancia por defecto de 10⁻⁹, 300 pivotes por ejecución. Las opciones del dominio admiten tolerancias entre 10⁻¹⁴ y 10⁻³ y hasta 1.000 pivotes. |
| Almacenamiento | Hasta 12 escenarios guardados. JSON de intercambio de hasta 2 MB. Nombres de hasta 80 caracteres. |

La aritmética usa coma flotante IEEE 754. Si una base resulta mal condicionada o falla la verificación se expone el estado de límite numérico. Las licencias e inventarios reales, la planificación multiproducto conjunta, las ventanas de entrega y las capacidades compartidas están fuera del modelo matemático. El archivo XLSX tiene un coste inicial de descarga superior al umbral de aviso de Vite y se carga bajo demanda. La pauta de verificación y los entornos probados están en [STATUS.md](../STATUS.md).
