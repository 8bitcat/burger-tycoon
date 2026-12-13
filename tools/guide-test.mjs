// Guiden första dagen: receptkortet öppnas, tre gäster (en per burgare, den andra tar med), och genom att bara
// trycka där pilen pekar blir alla tre serverade. Klockan ska stå still under guiden och gå efteråt.
//   node tools/guide-test.mjs [--en]  →  shots/guide-*.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8993), lang = process.argv.includes('--en') ? 'en' : 'sv';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await startServer(PORT);
const browser = await chromium.launch();
const errs = [];
let ok = false;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript((l) => { try { if (!sessionStorage.getItem('gt')) { sessionStorage.setItem('gt', '1'); localStorage.removeItem('burgertycoon.save'); } localStorage.setItem('burgertycoon.lang', l); } catch { /* */ } }, lang);
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { window.__pp.G.noGuide = false; window.__pp.G.startGame(); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  const dbg = (f) => page.evaluate(f);
  const g0 = await dbg(() => window.__pp.scene._debug.guide());
  if (!g0.tut || !g0.card) throw new Error('guiden startade inte med receptkortet: ' + JSON.stringify(g0));
  await sleep(300); await page.screenshot({ path: path.join(OUT, `guide-kort${lang === 'en' ? '-en' : ''}.png`) });
  const click = async (x, y) => { const [cx, cy] = await page.evaluate(([a, b]) => window.__pp.toClient(a, b), [x, y]); await page.mouse.click(cx, cy); };
  await click(192, 108);   // stänger kortet
  await sleep(200);
  if ((await dbg(() => window.__pp.scene._debug.guide())).card) throw new Error('kortet stängdes inte');
  await dbg(() => { window.__pp.speed = 2; });
  const t0 = await dbg(() => window.__pp.scene._debug.time());
  let shots = 0, last = '', same = 0;
  for (let i = 0; i < 400; i++) {
    const g = await dbg(() => window.__pp.scene._debug.guide());
    if (!g.tut) break;
    if (!g.step) { await sleep(250); continue; }
    if (shots < 4 && g.step.msg !== last && /Ta ett bröd|Take a bun|Tryck på|Tap /.test(g.step.msg)) { await page.screenshot({ path: path.join(OUT, `guide-steg${++shots}${lang === 'en' ? '-en' : ''}.png`) }); }
    if (g.step.msg === last) same++; else { same = 0; last = g.step.msg; console.log('  ' + g.step.msg); }
    if (/Vänta|Wait/.test(g.step.msg)) { await sleep(300); continue; }
    if (same > 12) throw new Error('fastnade på: ' + g.step.msg);
    await click(g.step.x, g.step.y + 8);   // pilen pekar på det man ska trycka på, strax under spetsen
    await page.waitForFunction(() => window.__pp.scene._debug.idle(), null, { timeout: 8000 }).catch(() => {});
    await sleep(350);
  }
  const g = await dbg(() => window.__pp.scene._debug.guide());
  if (g.tut || g.tutServed < 3) throw new Error('guiden blev inte klar: ' + JSON.stringify(g));
  const clockAt = await dbg(() => window.__pp.scene._debug.time());
  const res = await dbg(() => ({ ...window.__pp.scene._debug.res }));
  console.log(`guiden klar: ${g.tutServed} gäster serverade, nöjda ${res.happy}, fel ${res.wrong}, animationstid ${(clockAt - t0).toFixed(0)} s`);
  await sleep(1500);
  const saved = await dbg(() => window.__pp.G.save.guideDone);
  if (!saved) throw new Error('guideDone sparades inte');
  await page.screenshot({ path: path.join(OUT, `guide-klar${lang === 'en' ? '-en' : ''}.png`) });
  // menytavlan öppnar receptkortet mitt på dagen
  await click(330, 44); await sleep(200);
  if (!(await dbg(() => window.__pp.scene._debug.guide())).card) throw new Error('menytavlan öppnade inte receptkortet');
  await page.screenshot({ path: path.join(OUT, `guide-meny${lang === 'en' ? '-en' : ''}.png`) });
  ok = errs.length === 0;
} catch (e) { console.log('FEL:', e.message); }
console.log(errs.length ? 'konsolfel:\n' + errs.join('\n') : 'inga konsolfel');
console.log(ok ? 'GUIDE-TEST OK' : 'GUIDE-TEST MISSLYCKADES');
await browser.close(); srv.close();
process.exit(ok ? 0 : 1);
