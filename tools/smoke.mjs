// Röktest: laddar spelet, går igenom start → dag (spelar lite) → kväll → designer → anställ → gåva och samlar
// alla fel i konsolen. node tools/smoke.mjs  →  shots/smoke-*.png, exit 1 vid fel.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = 8975;
const srv = startServer(PORT);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errs = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const shot = async (n) => { await page.screenshot({ path: path.join(OUT, `smoke-${n}.png`) }); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction(() => window.__pp && window.__pp.scene, null, { timeout: 8000 });
  await wait(400); await shot('1-start');
  await page.evaluate(() => window.__pp.G.newGame());
  await wait(600);
  // hoppa över introt om det finns
  await page.evaluate(() => { const sc = window.__pp.scene; sc?._debug?.skipIntro?.(); });
  await wait(300); await shot('2-dag');
  // spela: lägg biffar, frityr
  const r = await page.evaluate(async () => {
    const d = window.__pp.scene._debug; const out = {};
    out.slots = d.slots?.(); out.grill = d.grill?.();
    return out;
  });
  console.log('dag:', JSON.stringify(r).slice(0, 400));
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.forceGrill?.(0, 'notbiff'); d.forceFry?.(0); });
  await wait(3000); await shot('3-dag-stek');
  await page.evaluate(() => window.__pp.G.goto('evening'));
  await wait(400); await shot('4-kvall');
  for (const tab of ['grossist', 'meny', 'lokal']) { await page.evaluate((tb) => window.__pp.scene._debug.setTab(tb), tab); await wait(200); await shot('5-kvall-' + tab); }
  await page.evaluate(() => window.__pp.scene._debug.openHire()); await wait(200); await shot('6-anstall-solo');
  await page.evaluate(() => { const s = window.__pp.G.save; s.stage = 2; s.cash = 9000; s.history = [{ guests: 20 }, { guests: 20 }, { guests: 20 }]; window.__pp.G.goto('evening'); });
  await wait(300);
  await page.evaluate(() => window.__pp.scene._debug.openHire('kock')); await wait(200); await shot('7-anstall-kock');
  await page.evaluate(async () => { const m = await import('/js/state.js'); const s = window.__pp.G.save; m.hire(s, m.applicants(s, 'kock')[0]); m.hire(s, m.applicants(s, 'servitor')[0]); window.__pp.G.goto('evening'); });
  await wait(300); await page.evaluate(() => window.__pp.scene._debug.openHire()); await wait(200); await shot('8-personal');
  await page.evaluate(() => window.__pp.G.goto('designer', { slot: 0 })); await wait(400); await shot('9-designer');
  await page.evaluate(() => window.__pp.G.goto('day')); await wait(600);
  await page.evaluate(() => window.__pp.scene._debug.skipIntro?.());
  await wait(12000); await shot('10-dag-personal');
  console.log('kock:', JSON.stringify(await page.evaluate(() => [window.__pp.scene._debug.cook?.(), window.__pp.scene._debug.grill?.(), window.__pp.scene._debug.baskets?.()])));
  await page.evaluate(() => window.__pp.G.goto('start')); await wait(300); await shot('11-start-sparad');
  await page.evaluate(() => window.__pp.scene._debug.openGift()); await wait(200); await shot('12-gava');
} catch (e) { errs.push('test: ' + e.message); }
await browser.close(); srv.close?.();
if (errs.length) { console.log('FEL:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log('RÖKTEST OK');
process.exit(0);
