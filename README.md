# Haz tu código QR

[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-brightgreen.svg)](LICENSE)

Generador gratuito de códigos QR: **https://qr.fernandodilland.com**

*Free QR code generator in 42 languages. Everything runs in your browser. [English version](https://qr.fernandodilland.com/en/) · [API](https://qr.fernandodilland.com/en/api/)*

## Qué hace

- **10 tipos de contenido:** enlace, texto, Wi-Fi, contacto, WhatsApp, teléfono, SMS, correo, ubicación y evento.
- **42 idiomas:** la portada abre en el idioma del navegador, y al cambiar de idioma se conserva lo que ya escribiste.
- **Aspecto:** 7 estilos de puntos, 3 de esquinas, colores, degradado, fondo transparente y logo al centro.
- **Comprobación:** después de dibujar cada código, la página lo lee para confirmar que funciona, y avisa si los colores contrastan poco.
- **Salida:** PNG y SVG a la medida que pidas (px, mm, cm, m o pulgadas), copiar la imagen o copiar un enlace que abre el mismo diseño (sin el logo).
- **API gratuita:** enlaces con parámetros, módulo de JavaScript y servidor MCP. Todo son archivos estáticos: el código se dibuja en el equipo de quien los usa. [Documentación](https://qr.fernandodilland.com/api/).
- **Para asistentes de IA:** [`llms.txt`](https://qr.fernandodilland.com/llms.txt), [`llms-full.txt`](https://qr.fernandodilland.com/llms-full.txt) y cada página en Markdown.
- **Privado:** lo que escribes no sale del navegador. No hay servidor, cookies ni recursos externos, y la política de seguridad de la página impide que su código haga conexiones.

Los códigos llevan el contenido escrito dentro: no caducan ni dependen de este sitio.

## Desarrollo

```bash
npm install
npm run build   # src/ -> public/
npm test        # necesita Google Chrome
```

En `public/` se editan a mano `css/`, `fuentes/`, `banderas/`, `404.html`, `_headers`, `licencias.txt`, `favicon.svg` y `social.png`. Lo demás lo genera `npm run build` y se guarda en el repositorio; `npm test` falla si no está al día.

Las pruebas usan la página en Chrome, en los 42 idiomas, descargan los códigos y los leen con ZXing y jsQR, dos lectores que la página no usa. Para probar el sitio en línea: `SITIO=https://qr.fernandodilland.com npm test`.

| Archivo | Contenido |
|---|---|
| `src/contenido.js` | Tipos de código: campos y texto que llevan dentro |
| `src/estilo.js` | Estilos, contraste y opciones de la librería |
| `src/medidas.js` | Unidades, resolución y medida física del PNG |
| `src/app.js`, `src/comun.js` | La página; el selector de idioma y el pie |
| `src/deteccion.js` | Abre la portada en el idioma del navegador |
| `src/api.js`, `src/mcp.js` | La API y el servidor MCP |
| `src/idiomas.js`, `src/idiomas/` | Lista de idiomas y sus textos |
| `scripts/genera.mjs` | Genera `public/` |

Para corregir una traducción, edita `src/idiomas/<idioma>.json`. Para agregar un idioma, crea su archivo con las mismas claves que `es.json`, ponlo en `src/idiomas.js` y agrega su bandera.

## Despliegue

Cada push a `main` se publica solo en [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) (Worker `qr-fernandodilland-com`, configuración en `wrangler.jsonc`).

## Librerías

- [@liquid-js/qr-code-styling](https://github.com/Liquid-JS/qr-code-styling) (MIT) dibuja el código. Sustituyó en 2026 a QRious.
- [qr](https://github.com/paulmillr/qr) (MIT o Apache-2.0) lo lee para comprobarlo.
- [@xmldom/xmldom](https://github.com/xmldom/xmldom) (MIT) permite dibujar fuera del navegador, en la API y el MCP.
- [circle-flags](https://github.com/HatScripts/circle-flags) (MIT): las banderas.

Textos completos en [`public/licencias.txt`](public/licencias.txt).

## Licencia

[MIT](LICENSE). Copyright (c) 2023 [Fernando Dilland](https://fernandodilland.com).
