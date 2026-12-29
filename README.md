# Haz tu código QR

[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-brightgreen.svg)](LICENSE)

Generador gratuito de códigos QR: **https://qr.fernandodilland.com**

*Free QR code generator in Spanish. Everything runs in your browser.*

## Qué hace

- **10 tipos de contenido:** enlace, texto, Wi-Fi, contacto, WhatsApp, teléfono, SMS, correo, ubicación y evento.
- **Aspecto:** 7 estilos de puntos, 3 de esquinas, colores, degradado, fondo transparente y logo al centro.
- **Comprobación:** después de dibujar cada código, la página lo lee para confirmar que funciona, y avisa si los colores contrastan poco.
- **Salida:** PNG y SVG a la medida que pidas (px, mm, cm, m o pulgadas), copiar la imagen o copiar un enlace que abre el mismo diseño (sin el logo).
- **Privado:** lo que escribes no sale del navegador. No hay servidor, cookies ni recursos externos, y la política de seguridad de la página impide que su código haga conexiones.

Los códigos llevan el contenido escrito dentro: no caducan ni dependen de este sitio.

## Desarrollo

```bash
npm install
npm run build   # src/ -> public/js/
npm test        # necesita Google Chrome
```

`public/js/` es generado y se guarda en el repositorio; no se edita a mano. Las pruebas usan la página en Chrome, descargan los códigos y los leen con ZXing y jsQR, dos lectores que la página no usa. Para probar el sitio en línea: `SITIO=https://qr.fernandodilland.com npm test`.

| Archivo | Contenido |
|---|---|
| `src/contenido.js` | Tipos de código: campos y texto que llevan dentro |
| `src/estilo.js` | Estilos, contraste y opciones de la librería |
| `src/medidas.js` | Unidades, resolución y medida física del PNG |
| `src/app.js` | La página |
| `public/_headers` | Cabeceras de seguridad |

## Despliegue

Cada push a `main` se publica solo en [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) (Worker `qr-fernandodilland-com`, configuración en `wrangler.jsonc`).

## Librerías

- [@liquid-js/qr-code-styling](https://github.com/Liquid-JS/qr-code-styling) (MIT) dibuja el código. Sustituyó en 2026 a QRious.
- [qr](https://github.com/paulmillr/qr) (MIT o Apache-2.0) lo lee para comprobarlo.

Textos completos en [`public/licencias.txt`](public/licencias.txt).

## Licencia

[MIT](LICENSE). Copyright (c) 2023 [Fernando Dilland](https://fernandodilland.com).
