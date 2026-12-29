# API gratuita de códigos QR

> Sin llave, sin registro y sin límite de uso. El código se dibuja en el equipo de quien lo usa: tus datos no pasan por ningún servidor.

Hay tres formas de usarla: con un enlace, desde JavaScript o desde un asistente de IA. Los nombres van en inglés en las tres.

## Con un enlace

Abre la página con el diseño ya hecho, listo para descargar en PNG o SVG. Después de `#` va el tipo y luego cada dato, separados con `&`. Los acentos, espacios y símbolos se escriben como en cualquier dirección web (`%20` es un espacio).

```
https://qr.fernandodilland.com/en/#wifi&ssid=Cafe&password=hello1234&style=ocean
```

Para abrirla en español, quita `/en`. Lo que va después de `#` no se manda al servidor, pero quien tenga el enlace puede leerlo, incluida una contraseña de Wi-Fi.

## Desde JavaScript

En una página web, importa el módulo:

```js
import { svg, png, link } from 'https://qr.fernandodilland.com/api/v1/hazqr.js';

const code = await svg({ type: 'wifi', ssid: 'Cafe', password: 'hello1234', style: 'ocean', size: 5, unit: 'cm' });
document.querySelector('#qr').innerHTML = code;
```

En Node, instala el paquete:

```bash
npm install https://qr.fernandodilland.com/mcp.tgz
```

```js
import { writeFile } from 'node:fs/promises';
import { svg } from 'hazqr';

await writeFile('qr.svg', await svg({ url: 'https://example.com', dots: 'rounded' }));
```

Funciones, todas con las mismas opciones:

- `svg(opciones)`: el código en SVG, como texto.
- `png(opciones)`: el código en PNG, como Blob. Solo en el navegador.
- `link(opciones, { language: 'es' })`: el enlace que abre ese diseño en la página.
- `content(opciones)`: el texto que lleva dentro el código.
- `warnings(opciones)`: avisos si los colores harían difícil leerlo.

Si algo falta o está mal escrito, lanzan un error que dice qué corregir.

## Desde un asistente de IA

Es un servidor MCP que funciona sin conexión después de instalarse. Necesita Node 18 o más nuevo. Agrega esto a la configuración de tu asistente:

```json
{
  "mcpServers": {
    "hazqr": {
      "command": "npx",
      "args": [
        "-y",
        "https://qr.fernandodilland.com/mcp.tgz"
      ]
    }
  }
}
```

Tiene dos herramientas: `create_qr` guarda el código en SVG y `qr_link` da el enlace para abrirlo en la página.

## Tipos de contenido

`type` dice qué lleva el código. Si no se pone, es `url`.

| type | Indispensable | Opcional |
| --- | --- | --- |
| `url` | `url` |  |
| `text` | `text` |  |
| `wifi` | `ssid` | `password`, `security`, `hidden` |
| `contact` | `first_name` | `last_name`, `phone`, `email`, `company`, `job_title`, `website` |
| `whatsapp` | `phone` | `message` |
| `phone` | `phone` |  |
| `sms` | `phone` | `message` |
| `email` | `email` | `subject`, `message` |
| `maps` | `location` |  |
| `event` | `title`, `start` | `end`, `location`, `notes` |

- `phone` en `whatsapp` lleva la lada del país: `+52 81 1234 5678`.
- `security` es `WPA` (también para WPA2 y WPA3), `WEP` o `none`. `hidden` es `true` si la red está oculta.
- `start` y `end` van en hora local: `2027-01-05T10:00`.

## Aspecto

| Opción | Valores | Notas |
| --- | --- | --- |
| `style` | `classic`, `terracotta`, `ocean`, `forest`, `grape` | Estilo listo; las demás opciones lo ajustan |
| `dots` | `square`, `rounded`, `extra-rounded`, `dot`, `classy`, `classy-rounded`, `vertical-line` | Forma de los puntos. Inicial: `square` |
| `corners` | `square`, `extra-rounded`, `dot` | Forma de las esquinas. Inicial: `square` |
| `color` | `#rrggbb` | Inicial: `#1f1a17` |
| `gradient_color` | `#rrggbb` | Agrega un degradado |
| `corner_color` | `#rrggbb` | Esquinas de otro color |
| `background` | `#rrggbb` or transparent | Inicial: `#ffffff` |
| `correction` | `L`, `M`, `Q`, `H` | Corrección de errores. Inicial: M, or H with a logo |
| `size` | > 0 | Cada lado, con el margen blanco incluido. Inicial: `1024` |
| `unit` | `px`, `mm`, `cm`, `m`, `in` | De 64 a 4096 px, o de 5 mm a 10 m. Inicial: `px` |
| `logo` | data: URL of an image, browsers only | Imagen al centro. No funciona en los enlaces |
| `logo_size` | 15–35 | Porcentaje del ancho. Inicial: `25` |

La misma lista, para programas: [schema.json](https://qr.fernandodilland.com/api/v1/schema.json).

## Lo que no hace

No hay una dirección como `/qr?data=…` que devuelva la imagen. Para eso haría falta un servidor que recibiera tus datos, y esta página no lo tiene.

La dirección `/api/v1/` no cambiará de forma que rompa lo que ya funciona; si algún día hace falta, habrá una `v2` aparte.

## Licencia

MIT. El código está en [GitHub](https://github.com/fernandodilland/hazqr).
