// Kedjan, lokal 4 (rapporten 17 dec, s7): bygg om från Drive-in, de lämnade lokalerna ger kassa varje kväll.
//   node tools/kedjan-test.mjs  →  shots/kedjan-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8974);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `kedjan-${n}.png`) });
const reg = (id) => page.evaluate((id) => window.__pp.ui.all().find((q) => q.id === id) || null, id);
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  // Drive-in med kock och servitör, nöjda gäster och kassa → Lokalen-fliken visar Kedjan
  await page.evaluate(async () => {
    const G = window.__pp.G; G.noGuide = true; G.newGame(); const s = G.save; G.persist = () => {};
    const m = await import('/js/state.js');
    s.day = 40; s.stage = 3; s.happyTotal = 600; s.cash = 25000; s.guideDone = true; s.guide = false;
    s.staff = [{ ...m.applicants(s, 'kock')[0], id: 'x1' }, { ...m.applicants(s, 'servitor')[0], id: 'x2' }];
    G.goto('evening', { tab: 'lokal' });
  });
  await sleep(300);
  await shot('lokal-fore');
  const up = await reg('upgrade');
  ok(!!up, 'Bygg om till Kedjan går att trycka på');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'upgrade'); window.__pp.scene.click(r); });
  ok(await page.evaluate(() => window.__pp.G.save.stage) === 4, 'lokal 4: Kedjan');
  ok(await page.evaluate(() => window.__pp.G.save.cash) === 5000, 'ombyggnaden kostar 20 000 kr');
  await sleep(5200);
  await shot('grattis');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'closeov'); if (r) window.__pp.scene.click(r); });
  await sleep(200);
  // kvällskassan från de lämnade lokalerna
  const ch = await page.evaluate(async () => {
    const m = await import('/js/state.js'); const s = window.__pp.G.save;
    const rows = m.chainRows(s), before = s.cash;
    const row = m.endDay(s, { guests: 10, happy: 9, left: 1, wrong: 0, revenue: 600, tips: 40, used: 200, stock: s.stock });
    return { rows, kr: m.chainKr(s), chain: row.chain, gain: s.cash - before, expect: 600 + 40 - row.rent - row.wages + row.chain };
  });
  ok(ch.rows.length === 3 && ch.kr === 600, 'Plåtvagnen, Hörndinern och Drive-in ger 600 kr per kväll');
  ok(ch.chain === 600 && ch.gain === ch.expect, 'kvällen lägger kedjans kassa i kassan');
  const goal = await page.evaluate(async () => (await import('/js/hud.js')).nextGoal(window.__pp.G.save).title);
  ok(goal === 'Hela kedjan är din!', 'remsan: «Hela kedjan är din!»');
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'dagen' }));
  await sleep(3500);
  await shot('kvall');
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'lokal' }));
  await sleep(300);
  await shot('lokal');
  ok(!(await reg('upgrade')), 'ingen lokal efter Kedjan');
  // dagen i Kedjan: bilar som i Drive-in
  await page.evaluate(() => { const G = window.__pp.G; G.save.staff = []; G.goto('day'); });
  await page.waitForFunction(() => window.__pp.scene?.name === 'day');
  await sleep(600);
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.clearCustomers?.(); d.forceCustomer(0, true); });
  await sleep(3500);
  const cars = await page.evaluate(() => window.__pp.scene._debug.customers().filter((k) => k.car).length);
  ok(cars >= 1, 'take-away kommer med bil i Kedjan');
  await shot('dag');
} catch (e) { ok(false, 'undantag: ' + e.message); }
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fel.length ? 'KEDJANTEST UNDERKÄNT' : 'KEDJANTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
