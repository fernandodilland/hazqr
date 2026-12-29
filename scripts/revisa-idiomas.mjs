// Compara cada traducción con es.json: mismas claves, mismos {datos}, nada vacío.
// Uso: node scripts/revisa-idiomas.mjs [código…]
import { readFileSync, readdirSync } from 'node:fs';

const carpeta = new URL('../src/idiomas/', import.meta.url);
const lee = (c) => JSON.parse(readFileSync(new URL(`${c}.json`, carpeta), 'utf8'));
const datos = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();

export function revisa(codigo, base = lee('es')) {
  const t = lee(codigo);
  const mal = [];
  for (const [k, v] of Object.entries(base)) {
    if (typeof t[k] !== 'string' || !t[k].trim()) mal.push(`${k}: falta`);
    else if (datos(t[k]) !== datos(v)) mal.push(`${k}: debe llevar ${datos(v) || 'ningún dato'}`);
    else if (/[<>]/.test(t[k])) mal.push(`${k}: lleva < o >`);
  }
  for (const k of Object.keys(t)) if (!(k in base)) mal.push(`${k}: sobra`);
  if ((t.encabezado?.match(/\*/g) ?? []).length !== 2) mal.push('encabezado: una parte va entre *asteriscos*');
  return mal;
}

if (process.argv[1] === import.meta.filename) {
  const codigos = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(carpeta).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  let fallas = 0;
  for (const c of codigos) {
    let mal;
    try { mal = revisa(c); } catch (e) { mal = [e.message]; }
    if (mal.length) { fallas++; console.log(`✖ ${c}\n  ${mal.join('\n  ')}`); }
  }
  console.log(`${codigos.length - fallas} de ${codigos.length} bien`);
  process.exitCode = fallas ? 1 : 0;
}
