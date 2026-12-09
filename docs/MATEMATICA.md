# Matemática y verificación

## Programación lineal de compras

El modo comercial trabaja con una variable continua $x_j$ por producto en kg semanales. El margen es $p_j-c_j$, con precio de venta $p_j$ y costo de compra $c_j$ expresados en COP/kg. La utilidad supone venta de todo lo comprado dentro de su demanda. El lado derecho de presupuesto está en COP semanales. La capacidad representa kg equivalentes y cada $a_j$ indica cuántos kg equivalentes utiliza un kg comprado.

$$
\max\; \sum_j (p_j-c_j)x_j,\qquad
\sum_j c_jx_j\le P,\qquad
\sum_j a_jx_j\le K,\qquad m_j\le x_j\le M_j.
$$

Para minimizar costo se usa $\sum_j c_jx_j$ y se exige un mínimo explícito por producto. En el escenario del catálogo, $M_j$ se obtiene de la demanda semanal registrada para ese producto.

## Forma estándar y Simplex

1. El solver convierte el problema a maximización. Si el lado derecho es negativo, multiplica la fila por −1 e invierte la desigualdad. Añade holgura +1 a una fila ≤, exceso −1 y artificial +1 a una fila ≥, y artificial +1 a una igualdad.
2. Con artificiales, la fase I maximiza su suma negada y canonicaliza el objetivo con la base inicial. Una suma óptima positiva indica infactibilidad. En otro caso expulsa las artificiales de valor cero o retira sus filas redundantes. Después reconstruye el objetivo original.
3. En cada etapa el tableau guarda la fila objetivo con signo $-c$. Entra por Bland la primera columna no básica con coeficiente negativo admisible. Sale la básica de menor cociente no negativo $b_i/a_{ij}$ con $a_{ij}>0$. Los empates se resuelven por el orden de las columnas básicas.
4. Divide la fila pivote por $a_{ij}$ y elimina la columna en todas las otras filas, incluida la del objetivo. La traza guarda el factor y los valores de fila antes y después. La falta de fila elegible produce una dirección de no acotación, verificada en las restricciones originales.

Al terminar se verifica la solución primal y se recalcula el objetivo original. Una básica de valor cero indica degeneración. Para certificar un óptimo alternativo, el solver verifica un desplazamiento factible que conserva el objetivo y cambia al menos una variable de decisión. Un costo reducido cero puede quedar clasificado como candidato.

El gráfico enumera intersecciones de fronteras y conserva las que satisfacen los semiplanos. Usa un rectángulo configurable para mostrar la parte visible. La existencia de una dirección factible de recesión se evalúa con un problema geométrico homogéneo normalizado.

## Certificado dual y sensibilidad

Con base $B$, el solver calcula $B^{-1}$ por Gauss-Jordan, obtiene $y^T=c_B^T B^{-1}$ y comprueba $r=c-A^Ty\le 0$ en convención de maximización. Los precios sombra recuperan el sentido original del objetivo y el signo de cada fila normalizada. La brecha compara el objetivo primal recalculado con el objetivo dual.

Para un cambio individual de coeficiente, los rangos imponen $r_k(\delta)\le 0$ en cada columna no básica. Para un cambio individual de lado derecho, se impone $B^{-1}(b+\delta e_i)\ge 0$ en las coordenadas originales. Los rangos son locales, con la base fija. La degeneración puede producir precios sombra distintos según la base. Cuando se retira una ecuación redundante, se conserva la verificación primal y se omite el informe de sensibilidad asociado al mapeo original.

## Transporte y MODI

Una instancia usa una sola mercancía. Cada $x_{ij}$ representa kg semanales y cada $c_{ij}$ está en COP/kg. Se minimiza $\sum c_{ij}x_{ij}$ con sumas de filas dadas por la oferta y sumas de columnas dadas por la demanda. Se balancea con un nodo ficticio si es necesario. Un nodo ficticio de origen representa faltante y uno de destino representa oferta no despachada.

La esquina noroeste elige la primera celda activa por orden de filas y columnas. Costo mínimo elige la tarifa menor. Vogel compara la diferencia entre los dos menores costos de cada línea activa y da prioridad a las líneas de una sola celda; los desempates usan costo, cantidad y orden.

La base es un árbol bipartito de $m+n-1$ aristas, completado con celdas básicas de cero kg por unión y búsqueda de componentes. MODI fija $u_1=0$ y propaga $u_i+v_j=c_{ij}$ por la base. Una celda no básica con $\Delta_{ij}=c_{ij}-u_i-v_j<0$ entra por orden lexicográfico. El ciclo cerrado alterna signos. $\theta$ es el mínimo de las asignaciones en las celdas de signo negativo. La salida se elige por orden lexicográfico entre las celdas que alcanzan ese mínimo.

Después del pivote se verifican balance, árbol, no negatividad y costo no creciente. Al terminar se comprueba $\Delta\ge 0$ y el costo dual $\sum u_i s_i + \sum v_j d_j$. Un límite de iteraciones o una base repetida produce un diagnóstico sin certificado de optimalidad.

## Tolerancias

El umbral por defecto es $10^{-9}$ para pivotes, costos reducidos y limpieza de residuos pequeños. Las verificaciones de cantidades y objetivos emplean tolerancia relativa con escala mínima de uno. Los reportes de pantalla ajustan los decimales de visualización. Las compras y los envíos continúan siendo variables fraccionarias. Un modelo mal condicionado puede requerir reescalar las unidades.

## Cómo se verificaron los resultados

- Para PL en dos dimensiones se enumeraron intersecciones, se descartaron puntos infactibles y se evaluó el objetivo en los candidatos. La enumeración en pruebas es independiente de las trazas y de la implementación gráfica.
- Para transporte se enumeraron asignaciones enteras en problemas pequeños de márgenes enteros, lo que permite contrastar el óptimo de la formulación balanceada. Para instancias académicas grandes se usó un oráculo separado de flujo de costo mínimo mediante caminos aumentantes. Ambos oráculos se ejecutan solo en pruebas.
- Se comprobaron pivotes, filas transformadas, balances, árboles básicos, saldos, penalizaciones, signos del ciclo, $\theta$ y brecha dual. Los fixtures propios siguen [TESTS.md](../TESTS.md).

### Instancias académicas de programación lineal

| Fuente y sección | Óptimo verificado |
| --- | --- |
| [MIT 16.410/16.413, Recitación 10, problema 1A, LP 1](https://ocw.mit.edu/courses/16-410-principles-of-autonomy-and-decision-making-fall-2010/11151bb09fa4b0d8edf527257821a8bf_MIT16_410F10_rec10.pdf#page=1) | $(0,4)$, $Z=16$. |
| [MIT 16.410/16.413, Recitación 10, problema 1A, LP 2](https://ocw.mit.edu/courses/16-410-principles-of-autonomy-and-decision-making-fall-2010/11151bb09fa4b0d8edf527257821a8bf_MIT16_410F10_rec10.pdf#page=1) | $(4,0)$, $Z=-8$. |
| [MIT 6.046J, clase 15, Simplex Example](https://live.ocw.mit.edu/courses/6-046j-design-and-analysis-of-algorithms-spring-2015/0013aa51920e6d02da1e3630bdc678b3_MIT6_046JS15_writtenlec15.pdf#page=7) | $(8,4,0)$, $Z=28$. |
| [MIT 6.251J, clase 6, §3.1](https://ocw.mit.edu/courses/6-251j-introduction-to-mathematical-programming-fall-2009/2ef2f1dd7045b5f29e5faea299fb0798_MIT6_251JF09_lec06.pdf#page=4) | $(4,4,4)$, $Z=-136$. |
| [MIT 15.066J, sesión 7, Simplex Method Example](https://ocw.mit.edu/courses/15-066j-system-optimization-and-analysis-for-manufacturing-summer-2003/a9ef30845fcc0f94198971a8938c97ec_ses7_simplex_method.pdf#page=5) | $(9,4)$, $Z=560$. |

Para 6.046J, multiplicar la segunda restricción por $1/6$ y la tercera por $2/3$ da una cota superior de $28$, alcanzada por $(8,4,0)$. Para 6.251J, tras negar el objetivo, combinar las tres restricciones con pesos $(18/5,8/5,8/5)$ da una cota superior de $136$, alcanzada por $(4,4,4)$. Los otros tres óptimos se corroboran por enumeración de vértices.

### Instancias académicas de transporte

Cada problema se ejecuta con los tres métodos iniciales y con MODI. Las cifras se contrastan con el oráculo de flujo de la suite.

| Fuente y sección | Costo óptimo comprobado |
| --- | --- |
| [Hartl y Parragh, Universidad de Viena, Transportation Logistics II, diapositivas 34–41](https://prolog.univie.ac.at/teaching/LVAs/KFK-TL/WS%2012/TL-Part2-Loc-Transp-Pbs-Handout.pdf) | 445. |
| [Virtual University of Pakistan, MTH601, cap. 5, ejemplo A/B/C hacia P/Q/R](https://vupapers.com/wp-content/uploads/2022/08/MTH-601-Handouts-in-Pdf.pdf) | 830. |
| [Virtual University of Pakistan, MTH601, cap. 5, depósitos D/E/F y fábricas A/B/C](https://vupapers.com/wp-content/uploads/2022/08/MTH-601-Handouts-in-Pdf.pdf) | 515. |
| [Virtual University of Pakistan, MTH601, cap. 5, pregunta de revisión 6](https://vupapers.com/wp-content/uploads/2022/08/MTH-601-Handouts-in-Pdf.pdf) | 22.950 con cantidades en miles de barriles. |
| [Virtual University of Pakistan, MTH601, cap. 5, ejemplo de las tablas 61–62](https://vupapers.com/wp-content/uploads/2022/08/MTH-601-Handouts-in-Pdf.pdf) | 6.798. |

Las cifras académicas se conservan en las unidades de sus enunciados. Los ejemplos de la aplicación usan COP y kg y se identifican como ficticios. [Ficha oficial del curso MTH601](https://ocw.vu.edu.pk/CourseDetails.aspx?cat=Mathematics&course=MTH601)
