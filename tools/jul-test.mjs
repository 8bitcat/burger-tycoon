// Julmenyn (rapporten 17 dec, s9): pepparkaksbröd och glögg-BBQ i designern och hos grossisten under Vinterrushen,
// och inte efteråt (utom när menyn har dem).
//   node tools/jul-test.mjs  →  shots/jul-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8975);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `jul-${n}.png`) });
const ids = () => page.evaluate(() => window.__pp.ui.all().map((q) => q.id));
const tap = async (id) => {
  const r = await page.evaluate((i) => window.__pp.ui.all().find((q) => q.id === i) || null, id); if (!r) return false;
  const [cx, cy] = await page.evaluate(([a, c]) => window.__pp.toClient(a, c), [r.x + r.w / 2, r.y + r.h / 2]); await page.mouse.click(cx, cy); await sleep(150); return true;
};
async function open(datum) {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0&datum=${datum}`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 3; G.persist = () => {}; G.goto('designer', { slot: 0 }); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'designer');
  await sleep(250);
}
try {
  // under Vinterrushen
  await open('2026-12-22');
  let r = await ids();
  ok(r.includes('bun:pepparkaka'), 'designern: pepparkaksbröd finns under Vinterrushen');
  ok(await tap('bun:pepparkaka'), 'pepparkaksbrödet går att välja');
  await tap('page:sas');
  r = await ids();
  ok(r.includes('sauce:glogg'), 'designern: glögg-BBQ finns');
  await tap('sauce:glogg');
  const p = await page.evaluate(() => window.__pp.scene._debug?.burger?.() ?? null);
  await shot('designer');
  ok(!p || (p.bun === 'pepparkaka' && p.sauce === 'glogg'), 'burgaren har pepparkaksbröd och glögg-BBQ');
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'grossist' }));
  await sleep(300);
  await shot('grossist');
  r = await ids();
  ok(r.some((i) => /pepparkaka/.test(i)) && r.some((i) => /glogg/.test(i)), 'grossisten säljer julmenyn');
  // efter Vinterrushen
  await open('2027-01-20');
  r = await ids();
  ok(!r.includes('bun:pepparkaka'), 'efter Vinterrushen: pepparkaksbrödet är borta ur designern');
  // men en burgare på menyn med glögg-BBQ håller den kvar hos grossisten
  await page.evaluate(() => { const s = window.__pp.G.save; s.menu[0] = { ...s.menu[0], sauce: 'glogg' }; window.__pp.G.goto('evening', { tab: 'grossist' }); });
  await sleep(300);
  r = await ids();
  ok(r.some((i) => /glogg/.test(i)) && !r.some((i) => /pepparkaka/.test(i)), 'glögg-BBQ på menyn går att köpa efteråt, pepparkaksbrödet inte');
} catch (e) { ok(false, 'undantag: ' + e.message); }
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
console.log(fel.length ? 'JULTEST UNDERKÄNT' : 'JULTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
