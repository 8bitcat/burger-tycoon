// Milkshakemaskinen (rapporten 17 dec, s4): Hörndinern har en maskin, gäster vill ha milkshake till, den ger +25 kr.
//   node tools/shake-test.mjs  →  shots/shake-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8972);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `shake-${n}.png`) });
const D = (f, a) => page.evaluate(([f2, a2]) => new Function('d', 'a', 'return ' + f2)(window.__pp.scene._debug, a2), [f, a]);
const click = async (x, y) => { const [cx, cy] = await page.evaluate(([a, c]) => window.__pp.toClient(a, c), [x, y]); await page.mouse.click(cx, cy); await sleep(120); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  // Plåtvagnen har ingen maskin
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 5; G.save.guideDone = true; G.save.guide = false; G.persist = () => {}; G.goto('day'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  ok(!(await D('d.shake()')).has, 'Plåtvagnen har ingen milkshakemaskin');
  await page.evaluate(() => { const s = window.__pp.G.save; s.stage = 2; window.__pp.G.goto('day'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day' && window.__pp.scene._debug.shake().has);
  await D('d.calm()'); await D('d.clearCustomers()');
  await sleep(300);
  // gör en milkshake
  await click(274, 92);
  await page.waitForFunction(() => window.__pp.scene._debug.shake().t >= 0, null, { timeout: 5000 });
  ok(true, 'ett tryck på maskinen börjar mixa');
  await sleep(1200); await shot('mixar');
  await page.waitForFunction(() => window.__pp.scene._debug.shake().ready === 1, null, { timeout: 6000 });
  ok(true, 'milkshaken blir klar');
  // gäst som vill ha milkshake, brickan till maskinen, sedan till gästen
  const k = await D('d.forceCustomer(0, false, false)');
  await D('d.setDrink(a)', k.id);
  await D('d.forceCarry(0, "bricka", false)');
  await click(274, 92);
  await page.waitForFunction(() => window.__pp.scene._debug.shake().ready === 0, null, { timeout: 6000 });
  ok(true, 'brickan får milkshaken vid maskinen');
  await sleep(300); await shot('bricka');
  const r0 = await D('d.res.revenue');
  ok(await D('d.serveNow(a)', k.id), 'gästen får burgare och milkshake');
  await sleep(200);
  const r1 = await D('d.res.revenue');
  ok(r1 - r0 === 45 + 25, `milkshaken ger +25 kr (${r1 - r0} kr)`);
  ok((await D('d.res.happy')) >= 1, 'gästen blir nöjd');
  // utan milkshake blir gästen inte nöjd
  const k2 = await D('d.forceCustomer(0, false, false)');
  await D('d.setDrink(a)', k2.id); await D('d.forceCarry(0, "bricka", false)');
  const h0 = await D('d.res.happy');
  await D('d.serveNow(a)', k2.id);
  ok((await D('d.res.happy')) === h0, 'utan milkshaken blir gästen inte nöjd');
  await shot('utan');
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e.stack); }
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `SHAKETEST: ${fel.length} FEL` : 'SHAKETEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
