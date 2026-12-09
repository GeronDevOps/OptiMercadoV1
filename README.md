# OptiMercado

Aplicación académica para planificar las compras y la distribución semanal de un supermercado colombiano ficticio. Resuelve programación lineal continua mediante Simplex de dos fases y problemas de transporte mediante tres métodos iniciales y MODI. Interfaz en español, cantidades en kg semanales y moneda en COP.

## Arrancar en Windows

Abre PowerShell en la carpeta `OptiMercado`, donde está `package.json`, con Node.js 24 LTS y npm.

```powershell
npm.cmd ci
npm.cmd run dev
```

Abre la URL que imprime Vite. El panel carga un escenario ficticio con papa criolla y tomate chonto. Para distribuir papa criolla, el escenario de ejemplo entrega 285 de 300 kg y reduce el costo de $187.250 a $102.250 COP frente a esquina noroeste.

## Documentación

| Documento | Contenido |
| --- | --- |
| [Instalación en Windows](docs/INSTALACION_WINDOWS.md) | Preparación, instalación, ejecución y pruebas en Chrome/Chromium. |
| [Manual de usuario](docs/MANUAL.md) | Casos de uso, interpretación y exportaciones. |
| [Arquitectura técnica](docs/TECNICA.md) | Capas, estado, workers, formatos y límites. |
| [Matemática y verificación](docs/MATEMATICA.md) | Derivaciones, certificados, oráculos y fuentes de los casos académicos. |
| [Despliegue estático](docs/DESPLIEGUE.md) | Compilación, publicación y verificación local. |
| [Sustentación](docs/SUSTENTACION.md) | Guion de ocho minutos, dos ejemplos resueltos y preguntas. |
| [Estado y resultados](STATUS.md) | Evidencia por fase, comandos, versiones y limitaciones. |

## Verificar

```powershell
npm.cmd run test
npm.cmd run build
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:e2e
```

Playwright sirve la compilación con `vite preview`. Vite genera `dist/` con rutas relativas. El navegador conserva el escenario vigente y sus copias localmente. El cálculo se ejecuta en TypeScript sin motores de optimización externos.

## Capturas reales

[Panel del escenario](docs/capturas/panel.png) · [Simplex y sensibilidad](docs/capturas/simplex.png) · [Matriz, MODI y grafo](docs/capturas/transporte.png) · [Vista móvil oscura](docs/capturas/movil-oscuro.png)
# OptiMercadoV1
