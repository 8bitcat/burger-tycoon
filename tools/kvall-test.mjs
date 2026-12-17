// Kvällen räknar upp (rapporten 17 dec, del 19 och 29): tona in, siffrorna räknar, stjärnorna en i taget,
// dagens kassa flyger till kassan, ett tryck hoppar till slutet.
//   node tools/kvall-test.mjs  →  shots/kvall-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8967);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `kvall-${n}.png`) });
const C = () => page.evaluate(() => window.__pp.scene._debug.count());
const evening = () => page.evaluate(() => {
  const G = window.__pp.G, s = G.save;
  const row = { day: s.day, guests: 14, happy: 11, left: 2, wrong: 1, closed: 0, stars: 4, revenue: 620, tips: 48, used: 210, rent: 150, wages: 0, fries: 3 };
  row.profit = row.revenue + row.tips - row.used - row.rent - row.wages;
  s.cash += row.revenue + row.tips - row.rent - row.wages; s.last = row; s.history.push(row); s.day++;
  G.goto('evening', { row });
});
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 3; G.save.guideDone = true; G.save.cash = 1000; G.persist = () => {}; });
  await evening();
  await sleep(150);
  let c = await C();
  ok(c.it < 0.6 && c.delta === 518 && c.cash0 === 1000, `kvällen börjar räkna (it ${c.it}, in i kassan ${c.delta}, från ${c.cash0})`);
  await shot('tona');
  await sleep(700);
  await shot('raknar');
  await sleep(900);
  await shot('stjarnor');
  await sleep(650);
  c = await C();
  ok(c.it > 2 && c.it < 50, `mynten flyger (it ${c.it})`);
  await shot('mynt');
  await sleep(1500);
  c = await C();
  ok(c.it === 99, 'uppräkningen är klar efter ~3 s');
  await shot('klar');
  // ett tryck hoppar till slutet
  await evening();
  await sleep(300);
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'tab:dagen'); window.__pp.scene.click(r); });
  c = await C();
  ok(c.it === 99, 'ett tryck hoppar till slutet');
  // kvällen utan ny dag (från designern) räknar inte
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'dagen' }));
  await sleep(100);
  ok((await C()).it === 99, 'kvällen från designern visar slutsiffrorna direkt');
  // ---- ny lokal: kameran glider, neonen tänds, gästerna kommer (del 22 och 28)
  await page.evaluate(() => { const s = window.__pp.G.save; s.happyTotal = 999; s.cash = 99999; window.__pp.scene._debug.setTab('lokal'); });
  await sleep(100);
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'upgrade'); window.__pp.scene.click(r); });
  const R = () => page.evaluate(() => window.__pp.scene._debug.reveal());
  ok((await R()) !== null && (await page.evaluate(() => window.__pp.G.save.stage)) === 2, 'Bygg om startar avtäckningen av Hörndinern');
  await sleep(1100); await shot('lokal-glider');
  await sleep(1100); await shot('lokal-neon');
  await sleep(1300); await shot('lokal-gaster');
  await sleep(1300);
  ok((await R()) > 4.6 && !!(await page.evaluate(() => window.__pp.ui.all().find((q) => q.id === 'closeov'))), 'kortet med det nya kommer efter avtäckningen');
  await shot('lokal-kort');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'closeov'); window.__pp.scene.click(r); });
  ok((await page.evaluate(() => window.__pp.scene._debug.overlay())) === null, 'Härligt! stänger');
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e.stack); }
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `KVÄLLSTEST: ${fel.length} FEL` : 'KVÄLLSTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
