// Skärmbilder per språk: startskärmen, språktavlan, guiden dag 1 och kvällens resultat.
//   node tools/sprak-skarm.mjs de cs fi tr   →  shots/sprak-<id>-*.png, exit 1 vid konsolfel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8962);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [];
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : ['de']) {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push(id + ': ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(id + ': ' + m.text()); });
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.removeItem('burgertycoon.save'); } } catch { /* */ } });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${id}`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await sleep(500); await page.screenshot({ path: path.join(OUT, `sprak-${id}-1-start.png`) });
  await page.evaluate(() => window.__pp.scene._debug.openLangs()); await sleep(200);
  await page.screenshot({ path: path.join(OUT, `sprak-${id}-2-sprak.png`) });
  await page.evaluate(() => window.__pp.scene._debug.closeLangs());
  await page.evaluate(() => { window.__pp.G.noGuide = false; window.__pp.G.startGame(); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  await sleep(300); await page.screenshot({ path: path.join(OUT, `sprak-${id}-3-kort.png`) });
  const [cx, cy] = await page.evaluate(() => window.__pp.toClient(192, 108)); await page.mouse.click(cx, cy);
  await sleep(2500); await page.screenshot({ path: path.join(OUT, `sprak-${id}-4-guide.png`) });
  await page.evaluate(() => window.__pp.G.goto('evening')); await sleep(400);
  await page.screenshot({ path: path.join(OUT, `sprak-${id}-5-kvall.png`) });
  for (const tab of ['grossist', 'meny', 'lokal']) { await page.evaluate((tb) => window.__pp.scene._debug.setTab(tb), tab); await sleep(250); await page.screenshot({ path: path.join(OUT, `sprak-${id}-6-${tab}.png`) }); }
  await page.evaluate(() => window.__pp.G.goto('designer', { slot: 0 })); await sleep(400);
  await page.screenshot({ path: path.join(OUT, `sprak-${id}-7-designer.png`) });
  await page.evaluate(() => window.__pp.G.openShop?.('start')); await sleep(400);
  await page.screenshot({ path: path.join(OUT, `sprak-${id}-8-butik.png`) });
  await page.close();
  console.log(id, 'klar');
}
await b.close();
if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
console.log('SPRÅKBILDER OK'); process.exit(0);
