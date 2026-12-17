// Inredningen (rapporten 17 dec, s6): växter, neonram och blommor köps för kassan i kvällens Kök-flik och ger gästerna
// längre tålamod; Guldinredningen (köp i appen, butikens sida 2) ger allt och guldkant och guldburgare.
//   node tools/inredning-test.mjs  →  shots/inredning-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8973);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
await page.addInitScript(() => { try { if (!sessionStorage.getItem('it')) { sessionStorage.setItem('it', '1'); localStorage.clear(); } } catch { /* */ } });
const shot = (n) => page.screenshot({ path: path.join(OUT, `inredning-${n}.png`) });
const regions = () => page.evaluate(() => window.__pp.ui.all().map((r) => ({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, d: r.data?.id ?? r.data })));
async function tap(id) {
  await sleep(150);
  const rs = await regions();
  const r = [...rs].reverse().find((q) => q.id === id || (q.id === '__disabled' && q.d === id));
  if (!r) throw new Error('hittar inte ' + id + ' bland ' + rs.map((q) => q.id).join(' '));
  const [cx, cy] = await page.evaluate(([x, y]) => window.__pp.toClient(x, y), [r.x + (r.w >> 1), r.y + (r.h >> 1)]);
  await page.mouse.click(cx, cy);
  await sleep(150);
  return r;
}
const save = () => page.evaluate(() => { const s = window.__pp.G.save; return { cash: s.cash, decor: s.decor || {} }; });
const pat = () => page.evaluate(async () => (await import('/js/state.js')).decorPatience(window.__pp.G.save));
const day = async (st, n) => {
  await page.evaluate((st) => { const G = window.__pp.G; const s = G.save; s.stage = st; s.staff = []; G.goto('day'); }, st);
  await page.waitForFunction(() => window.__pp.scene?.name === 'day');
  await sleep(500);
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.clearCustomers?.(); });
  await sleep(200);
  await shot(n);
};
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0&testkop=1`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); const s = G.save; s.day = 9; s.stage = 2; s.cash = 5000; s.guideDone = true; s.guide = false; s.staff = []; G.goto('evening', { tab: 'koket' }); });
  await sleep(300);
  ok(await pat() === 0, 'utan inredning: inget extra tålamod');
  await tap('kpage:inr');
  await shot('kvall');
  const rs = await regions();
  ok(['dbuy:vaxter', 'dbuy:neon', 'dbuy:blommor', 'shop:inredning'].every((id) => rs.some((r) => r.id === id)), 'Inredning visar tre köp för kassan och Guldinredningen');
  await tap('dbuy:vaxter'); await tap('dbuy:neon');
  let sv = await save();
  ok(sv.cash === 5000 - 600 - 1500 && sv.decor.vaxter && sv.decor.neon, 'växter och neon köpta för 2 100 kr');
  ok(await pat() === 5, 'växter + neon: 5 s längre tålamod');
  ok((await regions()).some((r) => r.id === 'dbuy:blommor'), 'blommorna (2 500 kr) går att köpa med 2 900 kr');
  await day(2, 'dag2');
  // en gäst får 5 s längre tålamod än utan inredning
  const pm = await page.evaluate(() => { const d = window.__pp.scene._debug; d.forceCustomer?.(); const k = d.customers()[0]; return k ? k.patience : null; });
  ok(pm != null && pm >= 67, 'gästen får tålamodet med inredningen (' + pm + ' s)');
  await day(1, 'dag1');
  // Guldinredningen: butikens sida 2
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'koket', kpage: 'inr' }));
  await sleep(300);
  await tap('shop:inredning');
  ok(await page.evaluate(() => window.__pp.G.shop.open && window.__pp.G.shop._debug.page() === 2), 'knappen öppnar butikens sida 2');
  await shot('butik2');
  await tap('shop:buy:inredning');
  ok(await page.evaluate(async () => (await import('/js/kop.js')).owns('inredning')), 'Guldinredningen köpt (testkop)');
  ok(await pat() === 9, 'Guldinredningen ger alla tre: 9 s längre tålamod');
  await tap('shop:page');
  ok(await page.evaluate(() => window.__pp.G.shop._debug.page() === 1), '«Tillbaka» går till sida 1');
  await tap('shop:close');
  await day(2, 'guld2');
  await day(3, 'guld3');
} catch (e) { ok(false, 'undantag: ' + e.message); }
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fel.length ? 'INREDNINGSTEST UNDERKÄNT' : 'INREDNINGSTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
