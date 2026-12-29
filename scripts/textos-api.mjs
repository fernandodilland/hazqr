// La documentación de la API, en español e inglés. Las tablas salen de `schema`, para que siempre coincidan con el código.
import { MCP_CONFIG } from './pagina.mjs';
import { schema } from '../src/api.js';

const SITIO = 'https://qr.fernandodilland.com';
const tabla = (cabezas, filas) => [cabezas, cabezas.map(() => '---'), ...filas].map((f) => `| ${f.join(' | ')} |`).join('\n');
const c = (s) => `\`${s}\``;

const tipos = (cabezas) => tabla(cabezas, Object.entries(schema.types).map(([k, campos]) => {
  const de = (si) => Object.entries(campos).filter(([, x]) => !!x.required === si).map(([n]) => c(n)).join(', ');
  return [c(k), de(true), de(false)];
}));
const aspecto = (cabezas, notas) => tabla(cabezas, Object.entries(schema.look).map(([k, x]) => [
  c(k), x.values ? x.values.map(c).join(', ') : x.format ? x.format.replace('#rrggbb', c('#rrggbb')) : `${x.minimum ?? '> 0'}${x.maximum ? `–${x.maximum}` : ''}`,
  [notas[k], x.default !== undefined ? `${notas.inicial} ${/ /.test(x.default) ? x.default : c(x.default)}` : ''].filter(Boolean).join('. '),
]));

const EJEMPLO_JS = `import { svg, png, link } from '${SITIO}/api/v1/hazqr.js';

const code = await svg({ type: 'wifi', ssid: 'Cafe', password: 'hello1234', style: 'ocean', size: 5, unit: 'cm' });
document.querySelector('#qr').innerHTML = code;`;
const EJEMPLO_NODE = `import { writeFile } from 'node:fs/promises';
import { svg } from 'hazqr';

await writeFile('qr.svg', await svg({ url: 'https://example.com', dots: 'rounded' }));`;
const ENLACE = `${SITIO}/en/#wifi&ssid=Cafe&password=hello1234&style=ocean`;

export const API = {
  es: {
    titulo: 'API gratuita de códigos QR, sin llave ni límites',
    descripcion: 'Crea códigos QR desde tu programa, un enlace o un asistente de IA. Sin llave, sin registro y sin servidor: el código se dibuja en tu equipo.',
    md: `# API gratuita de códigos QR

> Sin llave, sin registro y sin límite de uso. El código se dibuja en el equipo de quien lo usa: tus datos no pasan por ningún servidor.

Hay tres formas de usarla: con un enlace, desde JavaScript o desde un asistente de IA. Los nombres van en inglés en las tres.

## Con un enlace

Abre la página con el diseño ya hecho, listo para descargar en PNG o SVG. Después de \`#\` va el tipo y luego cada dato, separados con \`&\`. Los acentos, espacios y símbolos se escriben como en cualquier dirección web (\`%20\` es un espacio).

\`\`\`
${ENLACE}
\`\`\`

Para abrirla en español, quita \`/en\`. Lo que va después de \`#\` no se manda al servidor, pero quien tenga el enlace puede leerlo, incluida una contraseña de Wi-Fi.

## Desde JavaScript

En una página web, importa el módulo:

\`\`\`js
${EJEMPLO_JS}
\`\`\`

En Node, instala el paquete:

\`\`\`bash
npm install ${SITIO}/mcp.tgz
\`\`\`

\`\`\`js
${EJEMPLO_NODE}
\`\`\`

Funciones, todas con las mismas opciones:

- \`svg(opciones)\`: el código en SVG, como texto.
- \`png(opciones)\`: el código en PNG, como Blob. Solo en el navegador.
- \`link(opciones, { language: 'es' })\`: el enlace que abre ese diseño en la página.
- \`content(opciones)\`: el texto que lleva dentro el código.
- \`warnings(opciones)\`: avisos si los colores harían difícil leerlo.

Si algo falta o está mal escrito, lanzan un error que dice qué corregir.

## Desde un asistente de IA

Es un servidor MCP que funciona sin conexión después de instalarse. Necesita Node 18 o más nuevo. Agrega esto a la configuración de tu asistente:

\`\`\`json
${MCP_CONFIG.trim()}
\`\`\`

Tiene dos herramientas: \`create_qr\` guarda el código en SVG y \`qr_link\` da el enlace para abrirlo en la página.

## Tipos de contenido

\`type\` dice qué lleva el código. Si no se pone, es \`url\`.

${tipos(['type', 'Indispensable', 'Opcional'])}

- \`phone\` en \`whatsapp\` lleva la lada del país: \`+52 81 1234 5678\`.
- \`security\` es \`WPA\` (también para WPA2 y WPA3), \`WEP\` o \`none\`. \`hidden\` es \`true\` si la red está oculta.
- \`start\` y \`end\` van en hora local: \`2027-01-05T10:00\`.

## Aspecto

${aspecto(['Opción', 'Valores', 'Notas'], { inicial: 'Inicial:', style: 'Estilo listo; las demás opciones lo ajustan', dots: 'Forma de los puntos', corners: 'Forma de las esquinas', gradient_color: 'Agrega un degradado', corner_color: 'Esquinas de otro color', correction: 'Corrección de errores', size: 'Cada lado, con el margen blanco incluido', unit: 'De 64 a 4096 px, o de 5 mm a 10 m', logo: 'Imagen al centro. No funciona en los enlaces', logo_size: 'Porcentaje del ancho' })}

La misma lista, para programas: [schema.json](${SITIO}/api/v1/schema.json).

## Lo que no hace

No hay una dirección como \`/qr?data=…\` que devuelva la imagen. Para eso haría falta un servidor que recibiera tus datos, y esta página no lo tiene.

La dirección \`/api/v1/\` no cambiará de forma que rompa lo que ya funciona; si algún día hace falta, habrá una \`v2\` aparte.

## Licencia

MIT. El código está en [GitHub](https://github.com/fernandodilland/hazqr).
`,
  },
  en: {
    titulo: 'Free QR code API, no key and no limits',
    descripcion: 'Create QR codes from your program, a link or an AI assistant. No key, no sign-up, no server: the code is drawn on your own computer.',
    md: `# Free QR code API

> No key, no sign-up, no usage limit. The code is drawn on the computer of whoever uses it: your data does not go through any server.

There are three ways to use it: with a link, from JavaScript or from an AI assistant. All three use the same names.

## With a link

It opens the site with the design already made, ready to download as PNG or SVG. After \`#\` comes the type and then each field, separated by \`&\`. Encode spaces and symbols as in any web address (\`%20\` is a space).

\`\`\`
${ENLACE}
\`\`\`

To open it in another language, replace \`/en/\` with its code, such as \`/fr/\` or \`/pt-br/\`; Spanish is \`/\`. What comes after \`#\` is not sent to the server, but anyone who has the link can read it, including a Wi-Fi password.

## From JavaScript

On a web page, import the module:

\`\`\`js
${EJEMPLO_JS}
\`\`\`

In Node, install the package:

\`\`\`bash
npm install ${SITIO}/mcp.tgz
\`\`\`

\`\`\`js
${EJEMPLO_NODE}
\`\`\`

Functions, all with the same options:

- \`svg(options)\`: the code as SVG text.
- \`png(options)\`: the code as a PNG Blob. Browsers only.
- \`link(options, { language: 'en' })\`: the link that opens that design on the site.
- \`content(options)\`: the text inside the code.
- \`warnings(options)\`: a notice when the colors would make it hard to read.

If something is missing or misspelled, they throw an error that says what to fix.

## From an AI assistant

It is an MCP server that works offline once installed. It needs Node 18 or newer. Add this to your assistant's settings:

\`\`\`json
${MCP_CONFIG.trim()}
\`\`\`

It has two tools: \`create_qr\` saves the code as SVG and \`qr_link\` gives the link that opens it on the site.

## Types of content

\`type\` says what the code carries. If it is left out, it is \`url\`.

${tipos(['type', 'Required', 'Optional'])}

- \`phone\` in \`whatsapp\` includes the country code: \`+1 555 010 0000\`.
- \`security\` is \`WPA\` (also for WPA2 and WPA3), \`WEP\` or \`none\`. \`hidden\` is \`true\` if the network is hidden.
- \`start\` and \`end\` are in local time: \`2027-01-05T10:00\`.

## Look

${aspecto(['Option', 'Values', 'Notes'], { inicial: 'Default:', style: 'Ready-made look; the other options adjust it', dots: 'Shape of the dots', corners: 'Shape of the corners', gradient_color: 'Adds a gradient', corner_color: 'Corners in another color', correction: 'Error correction', size: 'Each side, white margin included', unit: 'From 64 to 4096 px, or from 5 mm to 10 m', logo: 'Image in the center. It does not work in links', logo_size: 'Percent of the width' })}

The same list, for programs: [schema.json](${SITIO}/api/v1/schema.json).

## What it does not do

There is no address like \`/qr?data=…\` that returns the image. That would need a server that receives your data, and this site does not have one.

The \`/api/v1/\` address will not change in a way that breaks what already works; if that is ever needed, there will be a separate \`v2\`.

## License

MIT. The code is on [GitHub](https://github.com/fernandodilland/hazqr).
`,
  },
};

export const LLMS = `# HazQR

> Free QR code generator at ${SITIO}. No sign-up, no server and no key: codes are drawn in the visitor's browser. Open source (MIT).

## To make a QR code for someone

Give them a link. It opens the site with the design ready, and they download it as PNG or SVG:

\`${SITIO}/en/#<type>&<field>=<value>&<option>=<value>\`

- Percent-encode every value (space is \`%20\`, \`&\` is \`%26\`, \`#\` is \`%23\`).
- Use the person's language: \`/\` is Spanish, and the others go with their code, such as \`/en/\`, \`/fr/\`, \`/pt-br/\`, \`/ja/\`.
- The link carries the data. If it has a Wi-Fi password, tell the person that whoever gets the link can read it.
- There is no address that returns the image. Do not invent one like \`/qr?data=\`.

Examples:

- ${SITIO}/en/#url&url=https%3A%2F%2Fexample.com
- ${ENLACE}
- ${SITIO}/en/#whatsapp&phone=%2B15550100000&message=Hello
- ${SITIO}/en/#event&title=Dinner&start=2027-01-05T19:00&location=Main%20Street%2012&color=%230b3c6f

## Types and their fields

${Object.entries(schema.types).map(([k, f]) => `- \`${k}\`: ${Object.entries(f).map(([n, x]) => `\`${n}\`${x.required ? ' (required)' : ''}${x.values ? ` = ${x.values.join(' | ')}` : ''}${x.format ? `, ${x.format}` : ''}`).join('; ')}`).join('\n')}

## Options for the look

${Object.entries(schema.look).filter(([k]) => k !== 'logo' && k !== 'logo_size').map(([k, x]) => `- \`${k}\`: ${x.values ? x.values.join(' | ') : x.format ?? x.description}${x.default !== undefined ? ` (default ${x.default})` : ''}`).join('\n')}

Use dark colors on a light background, or many phones will not read the code.

## From a program

- [API documentation](${SITIO}/en/api/index.md): JavaScript module for browsers and Node, and MCP server.
- [schema.json](${SITIO}/api/v1/schema.json): types, fields and options.
- [mcp.json](${SITIO}/mcp.json): settings of the MCP server, \`npx -y ${SITIO}/mcp.tgz\`. It works offline.
- [llms-full.txt](${SITIO}/llms-full.txt): this file, the API and the questions, in one.

`;
