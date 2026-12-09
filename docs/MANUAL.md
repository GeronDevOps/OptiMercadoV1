# Manual de usuario

## Panel de operaciones

Elige un producto y el método inicial que servirá de referencia. Pulsa **Resolver escenario**. El panel muestra el costo del plan optimizado, el ahorro absoluto y porcentual, el faltante, la cobertura y la utilización por proveedor. El porcentaje se marca como no aplicable cuando el costo inicial es cero.

El costo del plan incluye la penalización ficticia si configuraste una. La utilización cuenta solo los kg realmente enviados y usa como denominador la oferta de cada proveedor para ese producto. Los gráficos y la tabla repiten los valores relevantes en texto.

**Abrir modelo PL** genera un plan semanal de compra con costos de referencia. **Abrir modelo de transporte** abre la matriz de tarifas explícitas del producto seleccionado. Los dos modelos se resuelven de forma independiente.

## Programación lineal

1. En **Modo académico**, elige maximizar o minimizar. Escribe nombres y coeficientes, añade o quita variables y fija la relación y el lado derecho de cada restricción. Las variables son continuas y no negativas.
2. En **Modo comercial**, indica costo y precio por kg, mínimos, máximos, consumo de capacidad, presupuesto y capacidad global. Para minimizar costo, ingresa un mínimo explícito por producto. Si corresponde, escribe cero. **Editar modelo generado** permite modificar los coeficientes directamente.
3. Pulsa **Resolver paso a paso** para abrir la primera tabla o **Resolver todo** para abrir la última. Usa Inicio, Anterior, Siguiente, Final o Reproducir. Durante la reproducción puedes pulsar Pausar. Al modificar un dato vuelve a resolver.
4. Abre **Normalización y variables auxiliares** para ver la transformación. En cada pivote consulta el cociente previo y las operaciones de Gauss-Jordan. El modo estudiante amplía la explicación.
5. Con dos variables, cambia los extremos de la ventana para explorar la gráfica. El área coloreada representa la porción que se ve en esa ventana. Consulta los vértices y la etiqueta de no acotación debajo o junto a la figura.
6. Interpreta sensibilidad como un cambio individual compatible con la base actual. Un precio sombra corresponde al valor marginal de un lado derecho. En caso de redundancia se documenta la limitación.

## Transporte

1. Cada fila representa un proveedor y cada columna una ubicación. Escribe tarifas por kg, ofertas y demandas semanales. Usa una matriz por producto. Si son necesarios, los costos ficticios representan penalización por excedente o faltante.
2. Selecciona para cuáles métodos se ejecuta MODI y pulsa **Resolver transporte**. Los tres métodos iniciales se comparan sobre la misma matriz balanceada. Un método sin MODI se presenta como factible inicial.
3. En la tabla de comparación elige el método cuya traza quieres examinar. Recorre asignaciones, saldos y penalizaciones de Vogel. En MODI revisa potenciales, costos reducidos, el ciclo alternante, θ y el costo antes y después.
4. El grafo muestra rutas positivas. Arrastra nodos o usa los controles de zoom y ajuste. Las líneas discontinuas son asignaciones ficticias. Activa **Animar rutas** si lo deseas. La tabla de rutas es la referencia textual, con tarifa y cantidad para cada arista.
5. Un origen ficticio señala demanda que no se atiende. Un destino ficticio señala oferta que queda sin despachar. Las asignaciones aparecen con su etiqueta y su penalización por separado.

## Catálogo y escenarios

- En **Catálogo y demanda** agrega, edita o elimina productos, proveedores y ubicaciones. Define después las ofertas por producto/productor y las demandas por producto/destino.
- Cada oferta guarda su precio y su disponibilidad. Escribe las tarifas de cada ruta requerida. La distancia del proveedor es informativa. Los costos de referencia del producto alimentan PL y las tarifas de ruta alimentan transporte.
- En **Escenarios**, pulsa **Aplicar configuración** para guardar el nombre y parámetros. **Guardar copia del escenario vigente** toma una instantánea. Puedes cargar una copia o compararla con el escenario vigente. Una advertencia indica si cambian los supuestos relevantes para la comparación.
- El navegador conserva catálogo y escenarios en almacenamiento local. **Restaurar ejemplos** reemplaza el escenario activo. **Borrar datos locales** vacía el catálogo activo y las copias. Los editores de PL y transporte trabajan sobre sus propios modelos de sesión. Descarga su JSON para conservar sus entradas.

## Exportar e importar

Con un resultado vigente puedes descargar PDF, XLSX, CSV o JSON. El PDF incluye el resumen, las tablas y un gráfico cuando hay datos para dibujarlo. La casilla **Incluir iteraciones** incorpora una traza resumida al PDF y las matrices a XLSX/CSV. La hoja XLSX contiene Entradas, Resultados, Iteraciones y Comparación. JSON conserva las entradas del escenario o modelo y usa un esquema versionado.

Desde **Escenarios** puedes descargar el JSON del escenario vigente sin resolver. Para importar, elige un archivo JSON, revisa la descripción del cambio y pulsa **Confirmar importación**. El JSON de un modelo abre su editor; el JSON de escenario reemplaza el escenario activo. El límite del archivo es de 2 MB.
