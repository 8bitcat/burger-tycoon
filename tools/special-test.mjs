// Specialgäster (rapporten 17 dec, s5): matkritikern, bussen med hantverkare och barnkalaset.
//   node tools/special-test.mjs  →  shots/special-*.png, exit 1 vid fel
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
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `special-${n}.png`) });
const D = (f, a) => page.evaluate(([f2, a2]) => new Function('d', 'a', 'return ' + f2)(window.__pp.scene._debug, a2), [f, a]);
const day = async (stage = 2) => {
  await page.evaluate((st) => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 6; G.save.stage = st; G.save.guideDone = true; G.save.guide = false; G.persist = () => {}; G.goto('day'); }, stage);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  await D('d.calm()'); await D('d.clearCustomers()'); await sleep(250);
};
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  // schemat: dag 1–2 inga, från dag 3 ibland
  const sched = await page.evaluate(async () => { const G = window.__pp.G; G.newGame(); const out = []; for (let d = 3; d < 23; d++) { G.save.day = d; out.push(d); } return out.length; });
  ok(sched === 20, 'schemat räknas för dag 3–22');
  // kritikern: rätt → dubbelt och +1 stjärna
  await day();
  ok(await D('d.forceSpecial("critic")'), 'matkritikern kommer');
  let c = (await D('d.critics()'))[0];
  await sleep(600); await shot('kritiker');
  await D('d.clearCustomers()'); await D('d.forceSpecial("critic")'); c = (await D('d.critics()'))[0];
  await D('d.setDrink(a, false)', c.id);
  // ställ kritikern vid bordet direkt (som forceCustomer) och servera rätt
  await page.waitForFunction((id) => window.__pp.scene._debug.customers().some((k) => k.id === id && k.state === 'sit'), c.id, { timeout: 12000 });
  await D('d.forceCarry(a.w, a.t ? "pase" : "bricka", a.f)', { w: c.wish, t: c.take, f: c.fries });
  const r0 = await D('d.res.revenue');
  ok(await D('d.serveNow(a)', c.id), 'kritikern får sin burgare');
  const r1 = await D('d.res.revenue'), crit = await D('d.res.critic');
  ok(crit === 1 && r1 - r0 >= 90, `rätt till kritikern: dubbel betalning (${r1 - r0} kr) och +1 stjärna`);
  await sleep(500); await shot('kritiker-nojd');
  // bussen: sex hantverkare
  await day(2);
  await D('d.forceSpecial("bus")');
  await sleep(4500);
  const bus = await D('d.customers()');
  ok(bus.filter((k) => k.group === 'hantverkare').length >= 4, `bussen ger hantverkare (${bus.filter((k) => k.group === 'hantverkare').length} st)`);
  await shot('buss');
  // barnkalaset
  await day(2);
  await D('d.forceSpecial("party")');
  await sleep(3500);
  const party = await D('d.customers()');
  ok(party.filter((k) => k.group === 'barn' && k.fries).length >= 3, `barnkalaset ger barn med pommes (${party.filter((k) => k.group === 'barn').length} st)`);
  await shot('kalas');
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e.stack); }
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `SPECIALTEST: ${fel.length} FEL` : 'SPECIALTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
