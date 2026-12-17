// Startskärmen efter rapporten 17 dec (u4): knapparna ≥ 18 spelpixlar höga (de övre 26 ≈ 44 punkter), ⚙ Inställningar med
// ljud, musik, språk, Game Center och Börja om, inga knappar som ligger på varandra.
//   node tools/start-test.mjs  →  shots/start-*.png, exit 1 vid fel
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
for (const [W, H] of [[844, 390], [932, 430]]) {
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const click = async (x, y) => { const [cx, cy] = await page.evaluate(([a, c]) => window.__pp.toClient(a, c), [x, y]); await page.mouse.click(cx, cy); await sleep(150); };
  const all = () => page.evaluate(() => window.__pp.ui.all().map((r) => ({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h })));
  const tap = async (id) => { const r = (await all()).find((q) => q.id === id); if (!r) return false; await click(r.x + r.w / 2, r.y + r.h / 2); return true; };
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { const G = window.__pp.G; G.newGame(); G.save.day = 4; G.persist(); G.goto('start'); });
  await sleep(400);
  const R = (await all()).filter((r) => !r.id.startsWith('__'));
  const ids = R.map((r) => r.id).join(', ');
  for (const r of R) ok(r.h >= 18, `${W}: ${r.id} är ${r.w}×${r.h} spelpixlar`);
  for (const id of ['butik', 'sett', 'gava']) { const r = R.find((q) => q.id === id); ok(r && r.h >= 26, `${W}: ${id} högst upp är minst 26 högt (44 punkter)`); }
  for (const id of ['ljud', 'musik', 'langs', 'new', 'gamecenter']) ok(!R.find((q) => q.id === id), `${W}: ${id} ligger inte längre på startskärmen`);
  const over = [];
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], c = R[j]; if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) over.push(a.id + '/' + c.id); }
  ok(over.length === 0, `${W}: inga knappar på varandra (${ids}) ${over.join(' ')}`);
  ok(R.every((r) => r.y + r.h <= 212), `${W}: inget under hemlinjen (nedersta kant ${Math.max(...R.map((r) => r.y + r.h))})`);
  await page.screenshot({ path: path.join(OUT, `start-${H}.png`) });
  // ⚙
  await tap('sett');
  const S = await all();
  for (const id of ['s_close', 'ljud', 'musik', 'langs', 'new']) { const r = S.find((q) => q.id === id); ok(r && r.h >= 20, `${W}: Inställningar har ${id} ${r ? r.w + '×' + r.h : 'saknas'}`); }
  await page.screenshot({ path: path.join(OUT, `start-installningar-${H}.png`) });
  const m0 = await page.evaluate(() => window.__pp.scene._debug.muted());
  await tap('ljud');
  ok((await page.evaluate(() => window.__pp.scene._debug.muted())) !== m0, `${W}: Ljud växlar i Inställningar`);
  await tap('ljud');
  await tap('langs');
  ok((await all()).some((r) => r.id.startsWith('lang:')), `${W}: Språk öppnar språkrutan`);
  await tap('closelangs');
  await tap('sett'); await tap('new');
  ok((await page.evaluate(() => window.__pp.scene.name)) === 'start', `${W}: Börja om frågar först`);
  await tap('s_close');
  ok(!(await all()).some((r) => r.id === 's_close'), `${W}: ✕ stänger Inställningar`);
  // dagens gåva: mynten flyger till kassan (del 30)
  if (W === 844) {
    await tap('gava'); await page.waitForTimeout(200);
    if (await tap('takegava')) {
      const f0 = await page.evaluate(() => window.__pp.scene._debug.fx());
      ok(f0 && f0.amt > 0, `${W}: mynten flyger från gåvan (${f0 ? f0.amt + ' kr' : 'inga'})`);
      await page.waitForTimeout(650);
      await page.screenshot({ path: path.join(OUT, `start-gava-mynt.png`) });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, `start-gava-kassa.png`) });
      await page.waitForTimeout(2200);
      ok(!(await page.evaluate(() => window.__pp.scene._debug.fx())), `${W}: mynten har landat och kassan försvinner`);
      await tap('closegava');
    } else ok(false, `${W}: dagens gåva gick inte att ta emot`);
  }
  await page.close();
}
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `STARTTEST: ${fel.length} FEL` : 'STARTTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
