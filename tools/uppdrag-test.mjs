// Dagens uppdrag (rapporten 17 dec, s3): tre mål per dag, puff när ett blir klart, kassan efter dagen.
//   node tools/uppdrag-test.mjs  →  shots/uppdrag-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8970);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `uppdrag-${n}.png`) });
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  // dag 1 har inga uppdrag
  const d1 = await page.evaluate(async () => { const G = window.__pp.G; G.newGame(); const m = await import('/js/uppdrag.js'); return m.questsFor(G.save).length; });
  ok(d1 === 0, 'dag 1 (guiden) har inga uppdrag');
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.save.day = 4; G.save.guideDone = true; G.save.guide = false; G.save.cash = 1000; G.persist = () => {}; G.goto('day'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  await page.evaluate(() => window.__pp.scene._debug.calm());
  await sleep(400);
  let q = await page.evaluate(() => window.__pp.scene._debug.quests());
  ok(q.length === 3 && new Set(q.map((x) => x.id)).size === 3, `tre olika uppdrag (${q.map((x) => x.txt).join(' · ')})`);
  await shot('start');
  // ett räknemål blir klart under dagen
  const live = q.find((x) => ['fries', 'take', 'happy', 'tips'].includes(x.id));
  await page.evaluate((x) => { const r = window.__pp.scene._debug.res; const f = { fries: 'fries', take: 'take', happy: 'happy', tips: 'tips' }[x.id]; r[f] = x.n; r.guests = Math.max(r.guests, 6); }, live);
  await sleep(300);
  q = await page.evaluate(() => window.__pp.scene._debug.quests());
  ok(q.find((x) => x.id === live.id).done, `«${live.txt}» blir klart under dagen`);
  await shot('klart');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((z) => z.id === 'paus'); window.__pp.scene.click(r); });
  await sleep(200);
  await shot('paus');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((z) => z.id === 'p_go'); window.__pp.scene.click(r); });
  // dagen slut: belöningen i kassan och på kvällen
  const before = await page.evaluate(() => window.__pp.G.save.cash);
  await page.evaluate(() => window.__pp.scene._debug.endNow());
  await page.waitForFunction(() => window.__pp?.scene?.name === 'evening', null, { timeout: 5000 });
  const row = await page.evaluate(() => window.__pp.G.save.last);
  ok(Array.isArray(row.quests) && row.quests.length === 3 && row.questKr >= 100, `kvällen: ${row.quests.filter((x) => x.ok).length}/3 uppdrag, +${row.questKr} kr`);
  const after = await page.evaluate(() => window.__pp.G.save.cash);
  ok(after - before === row.revenue + row.tips - row.rent - row.wages + row.questKr, `kassan fick uppdragens pengar (${before} → ${after})`);
  await sleep(3500);
  await shot('kvall');
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e.stack); }
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `UPPDRAGSTEST: ${fel.length} FEL` : 'UPPDRAGSTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
