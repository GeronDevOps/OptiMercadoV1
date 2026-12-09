import { Formula } from '../../components/Formula'

const math = String.raw
export function TheoryPage() {
  return <article className="stack">
    <header className="page-intro"><div className="eyebrow">Fundamentos</div><h1>Guía de métodos</h1>
      <p>Fundamentos para interpretar el modelo, verificar los pivotes y defender una solución.</p></header>
    <section className="panel"><h2>Programación lineal y forma estándar</h2>
      <p>La programación lineal elige cantidades continuas para optimizar una función lineal bajo restricciones lineales. En compras, cada variable representa los kg semanales de un producto.</p>
      <Formula block math={math`\max\; c^{\mathsf T} x\qquad A x=b,\quad x\ge 0`} />
      <p>Para minimizar se trabaja con el objetivo negado y se recupera el signo original. Si un lado derecho es negativo se multiplica toda la fila por −1 y se invierte la desigualdad. Una restricción ≤ recibe holgura; una ≥ recibe exceso y artificial; una igualdad recibe artificial.</p>
      <h3>Tableau y Gauss-Jordan</h3>
      <p>En maximización, una entrada negativa de la fila objetivo indica mejora elegible. Bland elige la primera columna elegible y desempata la salida por el orden de las básicas. El cociente mínimo se calcula con coeficientes positivos y admite cero. Se divide la fila pivote y se anula su columna en todas las demás, incluida la fila objetivo.</p>
      <Formula block math={math`F_p\gets F_p/a_{pj},\qquad F_i\gets F_i-a_{ij}F_p\ (i\ne p)`} />
      <h3>Dos fases</h3>
      <p>La fase I maximiza el negativo de la suma de artificiales. Una suma mínima positiva certifica infactibilidad. Con suma cero se expulsa cada artificial básica o se retira su ecuación redundante. Después se remueven las columnas artificiales y se reconstruye la fila del objetivo original.</p>
      <h3>Sensibilidad</h3>
      <Formula block math={math`y^{\mathsf T}=c_B^{\mathsf T}B^{-1},\qquad r=c-A^{\mathsf T}y`} />
      <p>El precio sombra mide el cambio marginal local del objetivo por unidad adicional de lado derecho. Los intervalos describen cambios individuales compatibles con la base fija. Bajo degeneración puede haber varios vectores duales; si una fila fue retirada, la aplicación omite los rangos cuyo mapeo original es ambiguo.</p>
    </section>
    <section className="panel"><h2>Transporte y balance</h2>
      <Formula block math={math`\min\sum_{i,j}c_{ij}x_{ij},\quad \sum_jx_{ij}=s_i,\quad \sum_ix_{ij}=d_j,\quad x_{ij}\ge 0`} />
      <p>Una matriz representa mercancía homogénea. Si la demanda supera la oferta se agrega un origen ficticio que representa faltante. Un destino ficticio representa excedente. El costo configurable de esta celda modela una penalización.</p>
      <h3>Soluciones iniciales</h3>
      <dl className="glossary"><dt>Esquina noroeste</dt><dd>Asigna en la primera celda activa por orden de índices.</dd>
        <dt>Costo mínimo</dt><dd>Elige la celda activa más barata y asigna la mayor cantidad compatible con ambos saldos.</dd>
        <dt>Vogel</dt><dd>Calcula la diferencia entre los dos menores costos de cada fila y columna activa. Elige la penalización mayor, dando prioridad a una línea con una sola celda disponible.</dd></dl>
      <h3>Optimización MODI</h3>
      <Formula block math={math`u_i+v_j=c_{ij}\;\text{en la base},\qquad \Delta_{ij}=c_{ij}-u_i-v_j`} />
      <p>La base es un árbol bipartito con m+n−1 aristas e incluye celdas básicas de valor cero. Se fija un potencial en cero. Una celda no básica con Δ negativo cierra un ciclo. Se alternan signos y se ajusta por θ, la menor asignación de las celdas negativas. El óptimo se verifica con costos reducidos no negativos y una brecha primal-dual dentro de la tolerancia.</p>
    </section>
    <section className="panel"><h2>Glosario</h2><dl className="glossary">
      <dt>Base</dt><dd>Variables que forman la identidad del tableau, o las aristas del árbol de transporte.</dd>
      <dt>Degeneración</dt><dd>Una solución básica tiene al menos una variable básica igual a cero.</dd>
      <dt>Factibilidad</dt><dd>Una solución satisface sus restricciones originales dentro de la tolerancia.</dd>
      <dt>No acotación</dt><dd>Existe una dirección factible que mejora el objetivo indefinidamente.</dd>
      <dt>Óptimos alternativos</dt><dd>Distintas soluciones factibles alcanzan el mismo valor óptimo.</dd>
      <dt>Brecha dual</dt><dd>Diferencia entre los valores objetivo primal y dual que se comparan en el certificado.</dd>
    </dl></section>
    <section className="panel"><h2>Referencias académicas</h2><ul className="operations">
      <li>Dimitris Bertsimas, 6.251J, clase 6 (otoño de 2009). <a href="https://ocw.mit.edu/courses/6-251j-introduction-to-mathematical-programming-fall-2009/resources/mit6_251jf09_lec06/">MIT OpenCourseWare · Simplex Method II</a></li>
      <li>R. F. Hartl y S. N. Parragh, Transportation Logistics, parte 2. <a href="https://prolog.univie.ac.at/teaching/LVAs/KFK-TL/WS%2012/TL-Part2-Loc-Transp-Pbs-Handout.pdf">Universidad de Viena · Modelo de transporte y MODI</a></li>
      <li>Virtual University of Pakistan, Operations Research (MTH601), capítulo 5. <a href="https://ocw.vu.edu.pk/CourseDetails.aspx?cat=Mathematics&course=MTH601">Programa del curso MTH601</a></li>
    </ul></section>
  </article>
}
