// La API en Node y el paquete MCP tal como se descarga.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import * as api from '../public/api/v1/hazqr.js';
import { TIPOS, leerEnlace } from '../src/contenido.js';
import { sanear } from '../src/estilo.js';

test('rechaza lo que no entiende y dice qué corregir', async () => {
  for (const [pedido, dice] of [
    [{}, /Missing "url"/], [{ type: 'x' }, /Unknown type/], [{ url: 'a', foo: 1 }, /Unknown option "foo"/], [{ url: 'a', dots: 'x' }, /dots must be/],
    [{ url: 'a', color: 'red' }, /color must be/], [{ url: 'a', size: 0 }, /size must be/], [{ url: 'a', size: 'x' }, /size must be/], [{ url: 'a', size: 11, unit: 'm' }, /too large/],
    [{ type: 'event', title: 'a', start: 'mañana' }, /local date/], [{ type: 'event', title: 'a', start: '2027-01-05T10:00', end: '2027-01-05T09:00' }, /ends before/],
    [{ type: 'wifi', ssid: 'a', security: 'x' }, /security/], [{ type: 'text', text: 'x'.repeat(5000) }, /Too much/], [{ url: 'a', logo: 'data:image/png;base64,AA' }, /only works in a browser/], [{ type: 'constructor' }, /Unknown type/],
  ]) await assert.rejects(async () => api.svg(pedido), dice, JSON.stringify(pedido).slice(0, 80));
  assert.throws(() => api.link({ url: 'a' }, { language: 'xx' }), /language/);
});

test('el enlace abre el mismo contenido y el mismo aspecto, en los 10 tipos', () => {
  const valor = (k, c) => (c.type === 'boolean' ? true : c.values ? c.values[0] : /T/.test(c.format ?? '') ? (k === 'end' ? '2027-01-05T11:00' : '2027-01-05T10:00') : /phone/.test(k) ? '+15550100000' : `ñ &=#% ${k}`);
  for (const [type, campos] of Object.entries(api.schema.types)) {
    const pedido = { type, ...Object.fromEntries(Object.entries(campos).map(([k, c]) => [k, valor(k, c)])), style: 'ocean', corner_color: '#112233', background: 'transparent', size: 2, unit: 'in' };
    const l = leerEnlace(new URL(api.link(pedido, { language: 'pt-BR' })).hash);
    assert.equal(TIPOS[type].armar(l.valores), api.content(pedido), type);
    const e = sanear(l.datos);
    assert.deepEqual([e.puntos, e.color, e.degradado, e.color2, e.esquinas, e.colorEsquinas, e.transparente, e.medida, e.unidad], ['extra-rounded', '#0b3c6f', '1', '#0b7a75', '1', '#112233', '1', '2', 'in']);
  }
});

test('avisos de color', () => {
  assert.deepEqual(api.warnings({ url: 'a' }), []);
  assert.match(api.warnings({ url: 'a', color: '#ffee88' })[0], /contrast/);
});

test('el paquete MCP funciona recién desempacado, sin instalar nada', async () => {
  const d = mkdtempSync(join(tmpdir(), 'hazqr-'));
  try {
    execFileSync('tar', ['xzf', join(import.meta.dirname, '../public/mcp.tgz'), '-C', d]);
    assert.ok(statSync(join(d, 'package/mcp.js')).mode & 0o111);
    const p = spawn(process.execPath, [join(d, 'package/mcp.js')], { cwd: d });
    const lineas = createInterface({ input: p.stdout })[Symbol.asyncIterator]();
    let id = 0;
    const pide = async (method, params) => {
      p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params })}\n`);
      return JSON.parse((await lineas.next()).value);
    };
    assert.equal((await pide('initialize', { protocolVersion: '2025-06-18' })).result.serverInfo.name, 'hazqr');
    p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    const { tools } = (await pide('tools/list')).result;
    assert.deepEqual(tools.map((t) => t.name), ['create_qr', 'qr_link']);
    const usa = async (name, args) => (await pide('tools/call', { name, arguments: args })).result;
    const hecho = await usa('create_qr', { type: 'url', url: 'https://example.com', path: 'uno.svg' });
    assert.match(hecho.content[0].text, /Saved: .*uno\.svg\nContent: https:\/\/example\.com\nLink: https:\/\/qr/);
    assert.match(readFileSync(join(d, 'uno.svg'), 'utf8'), /^<svg /);
    const otra = await usa('create_qr', { type: 'url', url: 'https://example.com', path: 'uno.svg' });
    assert.ok(otra.isError && /already exists/.test(otra.content[0].text));
    assert.ok((await usa('create_qr', { type: 'url', url: 'a', path: 'uno.html' })).isError);
    assert.match((await usa('create_qr', { type: 'text', text: 'hola' })).content[0].text, /<svg /);
    assert.match((await usa('qr_link', { type: 'maps', location: 'CDMX', language: 'ja' })).content[0].text, /\/ja\/#maps&location=CDMX$/);
    assert.equal((await pide('nada')).error.code, -32601);
    p.stdin.end();
    assert.equal(await new Promise((s) => p.once('exit', s)), 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
