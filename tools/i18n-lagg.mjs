// Lägger in nya texter i alla språkfiler på en gång (js/i18n-en.js och js/i18n/<id>.js).
//   node tools/i18n-lagg.mjs nya.json
// nya.json: { "Svensk text": { "en": "...", "cs": "...", "da": "...", ... }, ... }
// En nyckel som redan finns i en fil hoppas över där. Kör sedan: node tools/i18n-sprak.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nya = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const has = (src, k) => src.includes(JSON.stringify(k) + ':') || src.includes(`'${k.replace(/'/g, "\\'")}':`);
const files = { en: path.join(ROOT, 'js', 'i18n-en.js') };
for (const f of fs.readdirSync(path.join(ROOT, 'js', 'i18n'))) if (f.endsWith('.js')) files[f.slice(0, -3)] = path.join(ROOT, 'js', 'i18n', f);
let fel = 0;
for (const [id, file] of Object.entries(files)) {
  let src = fs.readFileSync(file, 'utf8');
  const rows = [];
  for (const [k, tr] of Object.entries(nya)) {
    if (has(src, k)) continue;
    if (!tr[id]) { console.log(`SAKNAS ${id}: ${k}`); fel++; continue; }
    rows.push(`${id === 'en' ? '  ' : '    '}${JSON.stringify(k)}: ${JSON.stringify(tr[id])},`);
  }
  if (!rows.length) continue;
  const end = id === 'en' ? src.lastIndexOf('\n};') : src.indexOf('\n  },\n', src.indexOf('  t: {'));
  if (end < 0) { console.log(`HITTAR INTE SLUTET i ${file}`); fel++; continue; }
  const before = src.slice(0, end).replace(/([^,\s{])\s*$/, '$1,');
  src = before + '\n' + rows.join('\n') + src.slice(end);
  fs.writeFileSync(file, src);
  console.log(`${id}: +${rows.length}`);
}
process.exit(fel ? 1 : 0);
