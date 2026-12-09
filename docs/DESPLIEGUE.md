# Despliegue estático

Desde la carpeta de OptiMercado, genera los archivos de producción.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview
```

Prueba la URL de previsualización, abre Programación lineal y Transporte, ejecuta un modelo, recarga la página y descarga un reporte. La prueba E2E automatiza esos recorridos contra `dist/`.

Para publicar, configura el directorio raíz del proyecto donde está `package.json`, el comando `npm ci && npm run build` y el directorio publicado `dist`. Si el proveedor de alojamiento solo recibe archivos, sube el **contenido completo** de `dist/`: el HTML, el favicon y la carpeta `assets/`.

Vite genera referencias relativas mediante `base: './'`. El mismo resultado se puede servir desde la raíz o una subcarpeta. Las rutas usan fragmentos como `#simplex`, `#transporte` y `#catalogo`, por lo que el servidor entrega `index.html` en la entrada y deja el fragmento al cliente. Conserva las extensiones y los tipos MIME de JavaScript, CSS y fuentes. Usa HTTP(S); abrir el HTML directamente con `file://` puede impedir la carga de módulos y workers.

Cada origen web conserva su propio almacenamiento local. Para mover un escenario a otra URL o navegador, exporta su JSON e impórtalo desde Escenarios. Para publicar una nueva versión, sustituye todos los activos junto con `index.html` y conserva el `package-lock.json` para reproducir la compilación. No se efectuó un despliegue externo en esta entrega.
