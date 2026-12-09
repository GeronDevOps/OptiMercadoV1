# Guía de sustentación

## Guion de ocho minutos

| Tiempo | Demostración |
| --- | --- |
| 0:00–0:50 | Presentar el supermercado ficticio, unidades y decisiones semanales. Distinguir compras de distribución y mostrar el panel. |
| 0:50–2:00 | Formular el ejemplo PL académico y justificar los coeficientes de margen y las restricciones de capacidad. |
| 2:00–3:30 | Recorrer dos pivotes, escribir una operación de fila y verificar el resultado en la gráfica. Mostrar cuándo se utiliza la fase I. |
| 3:30–4:30 | Interpretar un precio sombra y el intervalo de un coeficiente. Usar la brecha como verificación numérica. |
| 4:30–6:30 | Ejecutar los tres métodos de transporte, seguir el ciclo MODI de noroeste e interpretar el caso con origen ficticio. |
| 6:30–7:20 | Mostrar el cálculo del ahorro y la utilización. Cambiar un dato, recalcular y explicar el alcance del modelo. |
| 7:20–8:00 | Descargar un informe, mostrar el certificado y mencionar las pruebas independientes. |

## Ejemplo resuelto de programación lineal

En **Programación lineal → Modo académico**, pulsa **Restaurar ejemplo PL**. Sean $x$ los kg de papa criolla y $y$ los kg de tomate chonto.

$$
\max Z=3000x+2000y,\qquad
x+y\le 400,\quad x\le 200,\quad y\le 300,\quad x,y\ge 0.
$$

1. Las tres holguras forman una base inicial, por lo que se entra directamente en fase II.
2. Entra $x$ por Bland. Los cocientes elegibles son 400 y 200. Sale $h_2$ de la segunda restricción. La fila pivote ya tiene coeficiente uno y se elimina $x$ de la primera fila y de la fila objetivo. La solución cambia a $(200,0)$ con $Z=600.000$ COP.
3. Entra $y$. Los cocientes son 200 y 300. Sale $h_1$ y se transforma la columna de $y$ en una columna unitaria. Se obtiene $(200,200)$ con $Z=1.000.000$ COP. Quedan 100 kg de holgura en la restricción de tomate.
4. La cota dual se obtiene de $2000(x+y)+1000x\le 2000(400)+1000(200)$. Como el plan alcanza esa cota, la brecha es cero. Los precios sombra son $(2000,1000,0)$. El rango del coeficiente de papa es $[2000,+\infty)$ y el de tomate $[0,3000]$, cambiando uno a la vez.

Para demostrar la fase I añade la restricción $x\ge 250$. La combinación con $x\le 200$ deja una suma artificial mínima de 50, por lo que el problema es infactible. Restaura el ejemplo para continuar.

## Ejemplo resuelto de transporte

En **Transporte**, pulsa **Restaurar ejemplo de transporte**. Los costos son COP/kg y los márgenes kg por semana.

| Proveedor | Tienda Norte | Tienda Centro | Oferta |
| --- | ---: | ---: | ---: |
| Agro Sopó | 800 | 350 | 120 |
| Huertas de Cota | 300 | 750 | 100 |
| Demanda | 100 | 120 | 220 |

1. Noroeste asigna $x_{11}=100$, $x_{12}=20$ y $x_{22}=100$. Costo inicial $100(800)+20(350)+100(750)=162.000$ COP.
2. Fijando $u_1=0$ en la base inicial se obtiene $v=(800,350)$ y $u_2=400$. La celda $(2,1)$ tiene costo reducido $300-400-800=-900$. Entra mediante $(2,1)^+,(1,1)^-,(1,2)^+,(2,2)^-$.
3. $\theta=\min(100,100)=100$. Sale $(1,1)$ por orden lexicográfico y $(2,2)$ permanece básica con cero kg. El plan envía 120 kg de Agro Sopó al Centro y 100 kg de Cota al Norte.
4. El costo es $120(350)+100(300)=72.000$ COP. Con $u=(0,400)$ y $v=(-100,350)$, los costos reducidos son no negativos y el valor dual también es $72.000$. El ahorro es $90.000$ COP, equivalente al $55,5556\%$ frente a noroeste. Costo mínimo y Vogel también alcanzan ese costo en su solución inicial.
5. Para mostrar desbalance, cambia la demanda del Centro de 120 a 140 kg. Con penalización cero aparece un origen ficticio de 20 kg. Explica en la tabla que esos kg corresponden a demanda sin atender.

## Preguntas del profesor

**¿Por qué las variables pueden contener decimales?** Se modelan kg continuos y el solver usa relaciones lineales sobre números reales.

**¿Qué representa el cociente cero?** Un pivote puede cambiar la base sin aumentar una variable de decisión. La base es degenerada cuando contiene una básica en cero.

**¿Cómo se distingue de un óptimo alternativo?** Un óptimo alternativo exige verificar un movimiento factible distinto con el mismo objetivo. Una variable básica cero describe la base que se está usando.

**¿Cómo se audita un tableau?** Se verifica la columna unitaria después del pivote, la ecuación equivalente de cada fila y el objetivo recalculado a partir de las variables de decisión.

**¿Por qué aparecen básicas de cero kg?** Mantienen un árbol con $m+n-1$ aristas y permiten determinar todos los potenciales incluso en una solución degenerada.

**¿Qué ocurre al cambiar simultáneamente precios y recursos?** Se debe volver a resolver. Los rangos publicados corresponden a cambios individuales con la base fija.

**¿Por qué el dashboard calcula un producto a la vez?** Cada matriz representa tarifas y flujos de una mercancía homogénea. Un modelo integrado con recursos compartidos requeriría restricciones adicionales.

**¿Cómo se comprobó la implementación?** Se contrastó contra enumeración de vértices y asignaciones pequeñas, se ejecutaron instancias académicas y se comprobaron los flujos de navegador sobre la compilación estática. [Evidencia por fase](../STATUS.md)
