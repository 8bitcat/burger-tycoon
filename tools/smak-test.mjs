// Provsmakningen (rapporten 17 dec, del 21 och 26): gästerna tar ett bett och reagerar med hjärtan, frågetecken eller rök.
//   node tools/smak-test.mjs  →  shots/smak-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8968);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `smak-${n}.png`) });
const tap = async (id) => {
  const r = await page.evaluate((i) => window.__pp.ui.all().find((q) => q.id === i) || null, id); if (!r) return false;
  const [cx, cy] = await page.evaluate(([a, c]) => window.__pp.toClient(a, c), [r.x + r.w / 2, r.y + r.h / 2]); await page.mouse.click(cx, cy); await sleep(120); return true;
};
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 3; G.persist = () => {}; G.goto('designer', { slot: 0 }); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'designer');
  await sleep(250);   // första bildrutan ritar knapparna
  ok(await tap('panel'), 'Provsmaka finns');
  await sleep(250);
  await shot('lyfter');
  await sleep(350);
  await shot('bett');
  let pn = await page.evaluate(() => window.__pp.scene._debug.panel().map((q) => q.phase));
  ok(pn[0] >= 1 && pn[2] === 0, `första gästen har tagit ett bett, den tredje väntar (${pn.join(',')})`);
  await sleep(1800);
  pn = await page.evaluate(() => window.__pp.scene._debug.panel().map((q) => q.phase));
  ok(pn.every((x) => x === 2), `alla tre har reagerat (${pn.join(',')})`);
  await shot('reaktion');
  // dyrt pris: rök och frågetecken
  for (let i = 0; i < 30; i++) await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'pplus'); window.__pp.scene.click(r); });
  await tap('panel');
  await sleep(2900);
  const st = await page.evaluate(() => window.__pp.scene._debug.panel().map((q) => q.st));
  ok(st.some((x) => x <= 3), `för dyrt ger sämre betyg (${st.join(',')})`);
  await shot('dyr');
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e.stack); }
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `SMAKTEST: ${fel.length} FEL` : 'SMAKTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
