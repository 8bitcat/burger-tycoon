// Drive-in, lokal 3 (rapporten 17 dec, s1): kräver kock och servitör, bilar beställer i högtalaren och hämtar i luckan.
//   node tools/drive-test.mjs  →  shots/drive-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8969);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `drive-${n}.png`) });
const D = (f, a) => page.evaluate(([f2, a2]) => { const d = window.__pp.scene._debug; return new Function('d', 'a', 'return ' + f2)(d, a2); }, [f, a]);
const cars = () => D('d.customers().filter((k) => k.car)');
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  // ---- kraven: Hörndinern + kock och servitör
  const req = await page.evaluate(async () => {
    const G = window.__pp.G; G.noGuide = true; G.newGame(); const s = G.save; G.persist = () => {};
    const m = await import('/js/state.js');
    s.day = 30; s.stage = 2; s.happyTotal = 999; s.cash = 50000; s.guideDone = true; s.guide = false;
    const a = m.stageReady(s); const before = { ok: a.ok, staffOk: a.staffOk, name: a.stage.name };
    s.staff = [{ ...m.applicants(s, 'kock')[0], id: 'x1' }, { ...m.applicants(s, 'servitor')[0], id: 'x2' }];
    const after = m.stageReady(s).ok, up = m.upgradeStage(s);
    s.staff = [];   // utan personal i dagen, så att bara spelaren serverar
    return { before, after, up, stage: s.stage };
  });
  ok(req.before.name === 'Drive-in' && !req.before.ok && !req.before.staffOk, 'Drive-in kräver kock och servitör');
  ok(req.after && req.up && req.stage === 3, 'med kock och servitör går det att bygga om till Drive-in');
  // Lokalen-fliken i Hörndinern: tre mätare, Bygg om låst utan personal
  await page.evaluate(async () => { const s = window.__pp.G.save; s.stage = 2; s.cash = 50000; const m = await import('/js/state.js'); s.staff = [{ ...m.applicants(s, 'kock')[0], id: 'x1' }]; window.__pp.G.goto('evening', { tab: 'lokal' }); });
  await sleep(250);
  const upd = await page.evaluate(() => window.__pp.ui.all().find((q) => q.id === 'upgrade'));
  ok(!upd, 'Bygg om är låst med bara en anställd');
  await shot('lokal-en');
  await page.evaluate(async () => { const s = window.__pp.G.save; const m = await import('/js/state.js'); s.staff.push({ ...m.applicants(s, 'servitor')[0], id: 'x2' }); });
  await sleep(150);
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'upgrade'); window.__pp.scene.click(r); });
  await sleep(2600); await shot('avtackning');
  await page.evaluate(() => { const r = window.__pp.ui.all().find((q) => q.id === 'skipreveal'); if (r) window.__pp.scene.click(r); });
  await sleep(200); await shot('kort');
  ok((await page.evaluate(() => window.__pp.G.save.stage)) === 3, 'Bygg om i Lokalen ger Drive-in');
  await page.evaluate(() => { window.__pp.G.save.staff = []; window.__pp.G.goto('day'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  await D('d.calm()'); await D('d.clearCustomers()');
  await sleep(300);
  await shot('tom');
  // ---- en bil kommer, beställer i högtalaren, kör fram till luckan
  await D('d.forceCustomer(0, true, false)');
  let c = await cars();
  ok(c.length === 1, `bilen kommer (${JSON.stringify(c)})`);
  await sleep(300);
  await shot('hogtalare');
  await page.waitForFunction(() => window.__pp.scene._debug.customers().some((k) => k.car && k.state === 'sit' && k.spot === 0), null, { timeout: 5000 });
  c = await cars();
  ok(c[0].x === 300 && c[0].state === 'sit', `bilen kör fram till luckan (${c[0].x}, ${c[0].state})`);
  // en till bil ställer sig vid högtalaren medan den första står vid luckan
  const c2 = await D('d.forceCustomer(1 % 3, true, false)');
  await sleep(1500);
  c = await cars();
  ok(c.length === 2 && c.some((k) => k.spot === 1 && k.state === 'order'), `nästa bil väntar vid högtalaren (${c.map((k) => k.spot + ':' + k.state).join(', ')})`);
  await shot('ko');
  // ---- påsen till bilen vid luckan
  const first = c.find((k) => k.spot === 0);
  await D('d.forceCarry(a, "pase", false)', first.wish);
  ok(await D('d.serveNow(a)', first.id), 'bilen vid luckan får sin påse');
  await sleep(400);
  await shot('kor-ut');
  await page.waitForFunction(() => window.__pp.scene._debug.customers().filter((k) => k.car).length === 1, null, { timeout: 6000 });
  await page.waitForFunction(() => window.__pp.scene._debug.customers().some((k) => k.car && k.spot === 0 && k.state === 'sit'), null, { timeout: 6000 });
  ok(true, 'den första bilen kör ut bakom pelaren och nästa kör fram till luckan');
  ok((await D('d.res.happy')) >= 1, 'bilen räknas som nöjd gäst');
  await shot('nasta');
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e.stack); }
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `DRIVETEST: ${fel.length} FEL` : 'DRIVETEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
