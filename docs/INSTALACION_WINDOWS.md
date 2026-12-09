# Instalación en Windows

## Preparar el entorno

1. Instala Node.js **24 LTS** para la arquitectura de Windows que uses. El entorno de verificación tenía Node 24.22.1 y npm 11.19.1. [Descargas oficiales de Node.js](https://nodejs.org/en/download)
2. Abre una nueva ventana de PowerShell. Entra en la carpeta del proyecto que contiene `package.json` y `package-lock.json`.
3. Comprueba el entorno e instala las versiones bloqueadas.

```powershell
node --version
npm.cmd --version
npm.cmd ci
npm.cmd run dev
```

Vite imprime la dirección local. Abre esa dirección en el navegador. `Ctrl+C` detiene el servidor. El registro npm debe estar accesible durante la instalación.

## Verificar la compilación

```powershell
npm.cmd run test
npm.cmd run build
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:e2e
```

Playwright usa Chrome si lo encuentra en una de las ubicaciones habituales de Windows. Puedes indicar una instalación diferente mediante `$env:OPTIMERCADO_CHROME = 'C:\ruta\a\chrome.exe'`. Sin Chrome local, instala Chromium para Playwright con `npx.cmd playwright install chromium`.

La suite abre un servidor de previsualización en `127.0.0.1:4179` y usa el contenido de `dist/`. Si el puerto está ocupado, define otro puerto local antes de correr la prueba, por ejemplo `$env:OPTIMERCADO_E2E_PORT = '4180'`. En un entorno administrado, el proceso de Playwright necesita permiso para abrir y consultar ese puerto de loopback.

Para rehacer las capturas incluidas, define `$env:OPTIMERCADO_CAPTURAS = '1'` antes de ejecutar la suite E2E. Las imágenes se guardan en `docs/capturas/`.

Si PowerShell bloquea `npm.ps1` por su política de ejecución, usa `npm.cmd` como en los ejemplos. Si aparece `ENOTFOUND registry.npmjs.org`, verifica la conectividad o el registro npm configurado y vuelve a correr `npm.cmd ci`.
