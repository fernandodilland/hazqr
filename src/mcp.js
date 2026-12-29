#!/usr/bin/env node
// Servidor MCP que hace códigos QR en el equipo de quien lo usa. No abre conexiones; solo escribe el archivo que se le pide.
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { extname, resolve } from 'node:path';
import { svg, link, content, warnings, schema } from './hazqr.js';

const texto = (description) => ({ type: 'string', description });
const de = (k) => ({ type: 'string', enum: schema.look[k].values });
const CAMPOS = {};
for (const [tipo, campos] of Object.entries(schema.types)) {
  for (const [k, c] of Object.entries(campos)) {
    const uso = `${tipo}${c.required ? ' (required)' : ''}`;
    if (CAMPOS[k]) CAMPOS[k].description += `, ${uso}`;
    else CAMPOS[k] = { type: c.type, ...(c.values ? { enum: c.values } : {}), description: `${c.format ? `${c.format}. ` : ''}For: ${uso}` };
  }
}
const ENTRADA = {
  type: { type: 'string', enum: Object.keys(schema.types), description: 'What the code contains' },
  ...CAMPOS,
  style: { ...de('style'), description: 'Ready-made look; the options below override it' },
  dots: de('dots'),
  corners: de('corners'),
  color: texto('#rrggbb'),
  gradient_color: texto('#rrggbb. Adds a gradient from color to this one'),
  corner_color: texto('#rrggbb'),
  background: texto('#rrggbb or transparent'),
  correction: { ...de('correction'), description: 'Error correction. M by default' },
  size: { type: 'number', description: 'Length of each side, quiet zone included. 1024 by default' },
  unit: { ...de('unit'), description: 'px by default' },
};
const HERRAMIENTAS = [
  {
    name: 'create_qr',
    description: 'Create a QR code on this computer, without any connection. Saves an SVG when `path` is given; otherwise returns the SVG text. It also returns a link that opens the same design on qr.fernandodilland.com, to download it as PNG or add a logo. The link contains the data (including a Wi-Fi password).',
    inputSchema: { type: 'object', properties: { ...ENTRADA, path: texto('File to create, ending in .svg. An existing file is not replaced') }, required: ['type'] },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'qr_link',
    description: 'Get only the link that opens a design on qr.fernandodilland.com, where the person can download it as PNG or SVG. The data goes after the #, which browsers do not send to the server.',
    inputSchema: { type: 'object', properties: { ...ENTRADA, language: texto('Language of the page: en by default, es, fr, pt-br, ja…') }, required: ['type'] },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const HACE = {
  async create_qr({ path, ...pedido }) {
    const dibujo = await svg(pedido);
    const partes = [`Content: ${content(pedido)}`, `Link: ${link(pedido)}`, ...warnings(pedido).map((a) => `Warning: ${a}`)];
    if (path) {
      if (extname(path).toLowerCase() !== '.svg') throw new Error('path must end in .svg');
      const donde = resolve(path);
      await writeFile(donde, dibujo, { flag: 'wx' }).catch((e) => { throw e.code === 'EEXIST' ? new Error(`${donde} already exists: choose another name`) : e; });
      partes.unshift(`Saved: ${donde}`);
    } else partes.push(dibujo);
    return partes.join('\n');
  },
  qr_link: ({ language, ...pedido }) => link(pedido, { language }),
};

async function responde(metodo, p = {}) {
  if (metodo === 'initialize') return { protocolVersion: p.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'hazqr', version: __VERSION__ } };
  if (metodo === 'ping') return {};
  if (metodo === 'tools/list') return { tools: HERRAMIENTAS };
  if (metodo === 'tools/call' && Object.hasOwn(HACE, p.name)) {
    try { return { content: [{ type: 'text', text: await HACE[p.name](p.arguments ?? {}) }] }; } catch (e) { return { content: [{ type: 'text', text: e.message }], isError: true }; }
  }
  return undefined;
}

const manda = (m) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
createInterface({ input: process.stdin }).on('line', async (linea) => {
  if (!linea.trim()) return;
  let q;
  try { q = JSON.parse(linea); } catch { manda({ id: null, error: { code: -32700, message: 'Parse error' } }); return; }
  if (q?.id === undefined) return; // aviso, no espera respuesta
  const r = await responde(q.method, q.params);
  manda(r ? { id: q.id, result: r } : { id: q.id, error: { code: -32601, message: 'Not available' } });
});
