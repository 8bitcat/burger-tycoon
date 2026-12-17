// Veckotävlingen (rapporten 17 dec, s8) mot den riktiga servern (burgertycoon.8bitcat.io): två testspelare blir
// vänner, dagarna räknar veckans nöjda gäster, och Spela ihop → «Veckotävling» visar båda i rätt ordning.
// Till sist tas testspelarna bort (/van/glom).
//   node tools/vecka-test.mjs  →  shots/vecka-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8976);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const pages = [];
async function spelare() {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await p.waitForFunction(() => window.__pp?.scene?.name === 'start');
  pages.push(p);
  return p;
}
try {
  const A = await spelare(), B = await spelare();
  const ka = await A.evaluate(() => window.__pp.G.V.registrera('Test Vecka A'));
  const kb = await B.evaluate(() => window.__pp.G.V.registrera('Test Vecka B'));
  ok(!!ka && !!kb, 'två testspelare registrerade');
  const l = await A.evaluate((k) => window.__pp.G.V.lagg(k), kb);
  ok(l.ok, 'A och B är vänner');
  // dagarna: endDay lägger nöjda gäster på veckan
  const wa = await A.evaluate(async () => {
    const G = window.__pp.G; G.noGuide = true; G.newGame(); const s = G.save; G.persist = () => {};
    const m = await import('/js/state.js');
    for (const h of [7, 5]) m.endDay(s, { guests: h + 1, happy: h, left: 1, wrong: 0, revenue: 400, tips: 20, used: 100, stock: s.stock });
    return { v: s.vecka, wk: m.isoWeek(), score: m.weekScore(s) };
  });
  ok(wa.v && wa.v.k === wa.wk && wa.v.p === 12 && wa.score === 12, `veckans nöjda gäster räknas (${wa.wk}: ${wa.v?.p})`);
  await B.evaluate(async () => {
    const G = window.__pp.G; G.noGuide = true; G.newGame(); const s = G.save; G.persist = () => {};
    const m = await import('/js/state.js');
    m.endDay(s, { guests: 21, happy: 20, left: 0, wrong: 0, revenue: 900, tips: 50, used: 200, stock: s.stock });
  });
  const sb = await B.evaluate(() => window.__pp.G.veckaSkicka());
  ok(sb?.ok && sb.lista.length === 2, 'B skickar veckan och ser två i listan');
  // A öppnar Spela ihop → Veckotävling
  await A.evaluate(() => window.__pp.G.goto('flerspelare'));
  await A.waitForFunction(() => window.__pp.scene?.name === 'flerspelare');
  await sleep(400);
  const r = await A.evaluate(() => window.__pp.ui.all().find((q) => q.id === 'vecka'));
  ok(!!r, 'knappen Veckotävling finns');
  await A.evaluate(() => { const q = window.__pp.ui.all().find((x) => x.id === 'vecka'); window.__pp.scene.click(q); });
  await A.waitForFunction(() => window.__pp.scene._debug.vecka() && !window.__pp.scene._debug.vecka().laddar, null, { timeout: 15000 });
  const v = await A.evaluate(() => window.__pp.scene._debug.vecka());
  ok(v.lista?.length === 2 && v.lista[0].namn === 'Test Vecka B' && v.lista[0].poang === 20 && v.lista[1].jag && v.lista[1].poang === 12, 'listan: B 20 först, A (du) 12');
  await sleep(200);
  await A.screenshot({ path: path.join(OUT, 'vecka-lista.png') });
  await A.evaluate(() => { const q = window.__pp.ui.all().find((x) => x.id === 'v:stang'); window.__pp.scene.click(q); });
  ok(!(await A.evaluate(() => window.__pp.scene._debug.vecka())), 'rutan stängs');
} catch (e) { ok(false, 'undantag: ' + e.message); }
for (const p of pages) await p.evaluate(() => window.__pp.G.V.glom()).catch(() => {});
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close();
console.log(fel.length ? 'VECKATEST UNDERKÄNT' : 'VECKATEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
