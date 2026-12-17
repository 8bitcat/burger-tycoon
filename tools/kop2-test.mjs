// De nya köpen (rapporten 17 dec, p6–p8 + s6): butikens sida 2 med Guldinredning, Guldköket, Vinterpasset,
// Dagskassan och Kassavalvet. ?testkop=1 låtsas köpa.
//   node tools/kop2-test.mjs  →  shots/kop2-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8978);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `kop2-${n}${process.env.KLANG ? "-" + process.env.KLANG : ""}.png`) });
const cash = () => page.evaluate(() => window.__pp.G.save.cash);
const buy = (k) => page.evaluate((k) => { const r = window.__pp.ui.all().find((q) => q.id === 'shop:buy:' + k); if (!r) return false; window.__pp.G.shop.click(r); return true; }, k);
const day = async (st, n) => {
  await page.evaluate((st) => { const G = window.__pp.G; G.save.stage = st; G.save.staff = []; G.goto('day'); }, st);
  await page.waitForFunction(() => window.__pp.scene?.name === 'day');
  await sleep(500);
  await page.evaluate(() => window.__pp.scene._debug.clearCustomers?.());
  await sleep(150);
  if (n) await shot(n);
  return page.evaluate(() => window.__pp.scene._debug.baskets().length);
};
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${process.env.KLANG || "sv"}&regn=0&testkop=1&datum=2026-12-22`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { localStorage.removeItem('burgertycoon.kop'); const G = window.__pp.G; G.noGuide = true; G.newGame(); const s = G.save; s.day = 9; s.stage = 2; s.cash = 1000; s.guideDone = true; s.guide = false; G.persist = () => {}; });
  ok(await day(2) === 2 && await day(1) === 1, 'utan Guldköket: 2 korgar i dinern, 1 i vagnen');
  await page.evaluate(() => window.__pp.G.goto('start'));
  await page.waitForFunction(() => window.__pp.scene?.name === 'start');
  await sleep(300);
  await page.evaluate(() => window.__pp.scene._debug.openVinter());
  await sleep(300);
  ok(await page.evaluate(() => window.__pp.ui.all().some((q) => q.id === 'vpass')), 'vintertavlan har knappen «Vinterpass» före köpet');
  await shot('vintertavla-fore');
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'koket' }));
  await sleep(250);
  await shot('koket');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'shop:guldkok'); window.__pp.scene.click(r); });
  await sleep(250);
  ok(await page.evaluate(() => window.__pp.G.shop.open && window.__pp.G.shop._debug.page() === 2), 'Köket → «Guldköket» öppnar butikens sida 2');
  const ids = await page.evaluate(() => window.__pp.ui.all().map((q) => q.id));
  ok(['inredning', 'guldkok', 'vinterpass', 'dagskassa', 'kassavalv'].every((k) => ids.includes('shop:buy:' + k)), 'sida 2 har alla fem nya köp');
  await shot('butik2');
  let c0 = await cash(); await buy('dagskassa'); await sleep(300);
  ok(await cash() === c0 + 400, 'Dagskassan: +400 kr');
  c0 = await cash(); await buy('kassavalv'); await sleep(300);
  ok(await cash() === c0 + 20000, 'Kassavalvet: +20 000 kr');
  await buy('guldkok'); await sleep(300);
  const fx = await page.evaluate(async () => (await import('/js/state.js')).kitchenFx(window.__pp.G.save));
  ok(Math.abs(fx.heat - 1.2) < 1e-9 && fx.extraBasket === 1, 'Guldköket: hällen 20 % snabbare och en extra korg');
  await buy('vinterpass'); await sleep(300);
  await page.evaluate(() => window.__pp.G.shop.hide());
  ok(await day(2, 'diner') === 3, 'Guldköket: 3 korgar i dinern');
  ok(await day(1, 'vagn') === 2, 'Guldköket: 2 korgar i vagnen');
  // Vinterpasset
  const vp = await page.evaluate(async () => {
    const h = await import('/js/handelse.js'), m = await import('/js/state.js'), s = window.__pp.G.save;
    const c = s.cash, got = h.taGava(s);
    return { got, diff: s.cash - c, pris: h.prisKr(), julEfter: h.julOk('2027-02-01'), pat: m.decorPatience(s) };
  });
  ok(vp.got === 300 && vp.diff === 300 && vp.pris === 600, 'Vinterpasset: dubbel vintergåva (300) och dubbelt pris (600)');
  ok(vp.julEfter, 'Vinterpasset: julmenyn finns kvar efter Vinterrushen');
  ok(vp.pat === 2, 'Vinterpasset: julgranen ger 2 s tålamod');
  await page.evaluate(() => window.__pp.G.goto('start'));
  await page.waitForFunction(() => window.__pp.scene?.name === 'start');
  await sleep(300);
  await page.evaluate(() => window.__pp.scene._debug.openVinter());
  await sleep(300);
  await shot('vintertavla');
} catch (e) { ok(false, 'undantag: ' + e.message); }
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fel.length ? 'KÖPTEST 2 UNDERKÄNT' : 'KÖPTEST 2 GODKÄNT');
process.exit(fel.length ? 1 : 0);
