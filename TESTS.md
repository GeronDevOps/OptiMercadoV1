# Pruebas y criterios verificables
Los siguientes son casos de referencia propios, no atribuidos falsamente a libros. Añadir al menos cinco casos por algoritmo procedentes de textos o recursos académicos identificables si se dispone de acceso; documentar fuente, edición/sección y resultado, sin inventar citas. Si no hay acceso, conservar casos propios y declarar pendiente la procedencia bibliográfica. Usar oráculos independientes pequeños: enumeración de vértices para PL 2D y enumeración exhaustiva de asignaciones enteras pequeñas para transporte (integralidad del modelo balanceado con datos enteros). No usar esos oráculos como solver de producción.

## PL: resultados esperados
1. max 3x+2y, x+y<=4,x<=2,y<=3: (2,2), Z=10.
2. min 2x+3y, x+y>=4,x>=1: (4,0), Z=8.
3. max x+2y, x+y=3,x<=2: (0,3), Z=6.
4. x>=3,x<=2: infactible.
5. max x+y, x-y>=0: no acotado.
6. max x+y, x+y<=4: óptimos múltiples, Z=4.
7. max x+y, x<=1,y<=1,x+y<=2: degeneración en óptimo, Z=2.
8. max x, -x>=-2: Z=2.
9. max x+y, x+y=2,2x+2y=4: redundancia, Z=2.
10. max 3x+2y, x+y<=4,x<=2,y<=3: precios sombra (2,1,0), rango coeficiente x [2,+infinito), coeficiente y [0,3]. Verificar tolerancias y extremos.
Gauss-Jordan: al menos cinco pivotes/matrices, identidad, fracciones, pivote negativo, eliminación objetivo, singularidad o pivote cero rechazado. Verificar cada operación y columna unitaria.

## Transporte: ejecutar cada fixture con los tres métodos y MODI
1. costos [[2,3],[4,1]], oferta [20,30], demanda [25,25], óptimo 85.
2. [[8,1],[1,8]], [10,10], [10,10], óptimo 20; Noroeste 160.
3. [[3,1,7],[2,6,5]], [5,5], [3,4,3], óptimo 26.
4. [[2,5]], [7], [3,2], destino ficticio 2, óptimo 16.
5. [[4],[1]], [2,3], [7], origen ficticio 2, óptimo 11.
6. [[0,0],[0,0]], [1,1], [1,1], óptimo 0, degeneración y alternativas.
7. [[1,2],[3,4]], [0,5], [2,3], óptimo 18.
8. Generar matrices pequeñas deterministas y comparar con oráculo exhaustivo; comprobar factibilidad y costo inicial >= óptimo.
Para cada método inicial comprobar también decisiones esperadas (Noroeste esquina, Costo Mínimo mínimo activo, Vogel penalizaciones), saldos y árbol. Para MODI verificar ciclo, theta, potenciales, costos reducidos y brecha. Probar casos de empate y bases cero. Verificar cifras de fixtures con oráculo antes de fijar expectativas.

## Integración/E2E
Editar ejemplo PL y recalcular, recorrer pasos y volver atrás sin mutación; caso infactible; transporte desbalanceado y grafo actualizado; CRUD y persistencia tras recarga; importación inválida no destruye datos; exportaciones descargables y relectura XLSX/JSON; dashboard coherente con escenario; modo oscuro y móvil 390px; navegación teclado. Probar PDF multipágina. Sin errores de consola. Scripts npm run dev, build, test (no watch), lint, typecheck, test:e2e. Registrar comandos, versiones y resultados reales en STATUS.md. No afirmar ejecución si no ocurrió.
