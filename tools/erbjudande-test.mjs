// Startpaketet som erbjudande (rapporten 17 dec, p3) och köpmätningen (p4).
//   node tools/erbjudande-test.mjs  →  shots/erbjudande-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8977);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `erbjudande-${n}.png`) });
const kop = () => page.evaluate(() => JSON.parse(localStorage.getItem('burgertycoon.kop') || '{}'));
const overlay = () => page.evaluate(() => window.__pp.scene._debug?.overlay?.() ?? null);
async function start(sess) {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0&testkop=1`);
  await page.evaluate((sess) => { localStorage.clear(); localStorage.setItem('burgertycoon.kop', JSON.stringify({ own: {}, tx: [], cash: 0, sess, lastT: 1 })); }, sess);
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0&testkop=1`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
}
// en spelad dag med vinst (eller förlust) → kvällen, som day.js gör
const kvall = (profit) => page.evaluate(async (profit) => {
  const G = window.__pp.G; if (!G.save) { G.noGuide = true; G.newGame(); G.save.guideDone = true; G.save.guide = false; }
  const s = G.save; G.persist = () => {}; s.day = 5;
  const m = await import('/js/state.js');
  const row = m.endDay(s, { guests: 8, happy: 7, left: 1, wrong: 0, revenue: profit > 0 ? 600 : 50, tips: 10, used: 100, stock: s.stock });
  G.goto('evening', { row });
}, profit);
try {
  // session 2: inget erbjudande
  await start(1);
  ok((await kop()).sess === 2, 'starten räknas som session 2');
  await kvall(1); await sleep(300);
  ok(await overlay() === null, 'session 2: inget erbjudande');
  // session 3, dag med förlust: inget; dag med vinst: erbjudandet
  await start(2);
  ok((await kop()).sess === 3, 'session 3');
  await kvall(-1); await sleep(300);
  ok(await overlay() === null, 'dag utan vinst: inget erbjudande');
  await kvall(1); await sleep(400);
  ok(await overlay() === 'offer', 'kvällen efter en vinstdag: erbjudandet visas');
  const k1 = await kop();
  const h = (k1.offerUntil - Date.now()) / 3600000;
  ok(h > 71.5 && h <= 72, `erbjudandet gäller 72 h (${h.toFixed(2)})`);
  await shot('ruta');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'offer:shop'); window.__pp.scene.click(r); });
  await sleep(300);
  ok(await page.evaluate(() => window.__pp.G.shop.open && window.__pp.G.shop._debug.from() === 'erbjudande'), '«Visa i butiken» öppnar butiken');
  await shot('butik');
  await page.evaluate(() => window.__pp.G.shop.hide());
  await sleep(200);
  ok(await page.evaluate(() => window.__pp.ui.all().some((q) => q.id === 'shop:tab')), 'kvällen visar Butik (med märket)');
  await shot('marke');
  // köpet loggas med produkt, pris och speldag
  await page.evaluate(() => window.__pp.G.openShop('kvall'));
  await sleep(200);
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'shop:buy:starter'); window.__pp.G.shop.click(r); });
  await sleep(400);
  const k2 = await kop();
  const lg = (k2.log || []).at(-1);
  ok(lg && lg.k === 'starter' && lg.pris && lg.dag === 6 && lg.erb === 1, `köploggen: ${JSON.stringify(lg)}`);
  // bara en gång
  await page.evaluate(() => window.__pp.G.shop.hide());
  await kvall(1); await sleep(300);
  ok(await overlay() === null, 'erbjudandet visas bara en gång');
} catch (e) { ok(false, 'undantag: ' + e.message); }
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fel.length ? 'ERBJUDANDETEST UNDERKÄNT' : 'ERBJUDANDETEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
