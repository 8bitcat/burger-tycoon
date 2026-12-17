// Vinterrushen (js/handelse.js): med ?datum=2026-12-20 syns snön, julbelysningen och knappen; dagens vintergåva ger
// +150 kr en gång; dagens utmaning (12 nöjda gäster i Plåtvagnen) ger +300 kr och 10 pommes i kvällen en gång per dag.
// Med ?datum=2026-12-10 syns ingenting av händelsen.
//   node tools/handelse-test.mjs [--sprak de]  →  shots/handelse-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8963);
const ai = process.argv.indexOf('--sprak'), lang = ai > 0 ? process.argv[ai + 1] : 'sv';
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
async function sida(datum) {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('h')) { sessionStorage.setItem('h', '1'); localStorage.removeItem('burgertycoon.save'); } } catch { /* */ } });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${lang}&datum=${datum}`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  return page;
}
const click = async (page, x, y) => { const [cx, cy] = await page.evaluate(([a, c]) => window.__pp.toClient(a, c), [x, y]); await page.mouse.click(cx, cy); };
const sfx = lang === 'sv' ? '' : '-' + lang;
try {
  // ---- under händelsen
  let page = await sida('2026-12-20');
  let v = await page.evaluate(() => window.__pp.scene._debug.vinter());
  ok(v.aktiv && v.snow > 0, `händelsen aktiv med snö (${v.snow} flingor)`);
  await sleep(600); await page.screenshot({ path: path.join(OUT, `handelse-1-start-ny${sfx}.png`) });
  // en sparfil (dag 2, kväll) och tillbaka till startskärmen
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 2; G.save.phase = 'evening'; G.save.guideDone = true; G.persist(); G.goto('start'); });
  await sleep(500); await page.screenshot({ path: path.join(OUT, `handelse-2-start${sfx}.png`) });
  const r = await page.evaluate(() => window.__pp.ui?.regions?.().find?.((x) => x.id === 'vinter') || null).catch(() => null);
  await click(page, 339, 191);   // knappen Vinterrushen
  await sleep(300);
  v = await page.evaluate(() => window.__pp.scene._debug.vinter());
  ok(v.open, 'knappen öppnar tavlan' + (r ? '' : ''));
  await page.screenshot({ path: path.join(OUT, `handelse-3-tavla${sfx}.png`) });
  const c0 = await page.evaluate(() => window.__pp.G.save.cash);
  await click(page, 162, 86);    // Ta emot +150 kr
  await sleep(300);
  const c1 = await page.evaluate(() => window.__pp.G.save.cash);
  ok(c1 - c0 === 150, `vintergåvan gav ${c1 - c0} kr (ska vara 150)`);
  await page.screenshot({ path: path.join(OUT, `handelse-4-gava${sfx}.png`) });
  await click(page, 162, 86); await sleep(200);
  const c2 = await page.evaluate(() => window.__pp.G.save.cash);
  ok(c2 === c1, 'gåvan går bara att ta en gång om dagen');
  // utmaningen: en dag med 12 nöjda gäster i Plåtvagnen
  await page.evaluate(() => { window.__pp.scene._debug.closeVinter(); window.__pp.G.goto('day'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  const f0 = await page.evaluate(() => ({ cash: window.__pp.G.save.cash }));
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.calm(); d.res.happy = 12; d.res.guests = 12; d.setTime(1e5); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'evening', null, { timeout: 15000 });
  await sleep(400);
  const e = await page.evaluate(() => ({ ov: window.__pp.scene._debug.overlay(), cash: window.__pp.G.save.cash, last: window.__pp.G.save.last, h: window.__pp.G.save.handelse, pot: window.__pp.G.save.stock.potatis, stock: window.__pp.scene && 0 }));
  const forv = e.last.revenue + e.last.tips - e.last.rent - e.last.wages + 300 + (e.last.questKr || 0);   // + dagens uppdrag (s3)
  ok(e.ov === 'vinter', 'kvällen visar rutan «Utmaningen klar!»');
  ok(e.cash - f0.cash === forv, `kassan ökade med dagens resultat + 300 kr (${e.cash - f0.cash} mot ${forv})`);
  ok(e.h?.utmaning === '2026-12-20', 'utmaningen sparad för dagen');
  await page.screenshot({ path: path.join(OUT, `handelse-5-utmaning${sfx}.png`) });
  // samma kalenderdag igen: inget nytt pris
  await page.evaluate(() => window.__pp.G.goto('day'));
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.calm(); d.res.happy = 30; d.res.guests = 30; d.setTime(1e5); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'evening', null, { timeout: 15000 });
  ok((await page.evaluate(() => window.__pp.scene._debug.overlay())) === null, 'utmaningen ger pris en gång per dag');
  // för få gäster: inget pris (nästa dag)
  await page.close();
  page = await sida('2026-12-21');
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 2; G.save.guideDone = true; G.persist(); G.goto('day'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.calm(); d.res.happy = 11; d.res.guests = 11; d.setTime(1e5); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'evening', null, { timeout: 15000 });
  ok((await page.evaluate(() => window.__pp.scene._debug.overlay())) === null, '11 nöjda gäster räcker inte (12 krävs)');
  await page.close();
  // ---- före händelsen
  page = await sida('2026-12-10');
  v = await page.evaluate(() => window.__pp.scene._debug.vinter());
  ok(!v.aktiv && v.snow === 0, 'den 10 december syns ingen händelse');
  await sleep(400); await page.screenshot({ path: path.join(OUT, `handelse-6-fore${sfx}.png`) });
  await page.close();
  page = await sida('2027-01-07');
  v = await page.evaluate(() => window.__pp.scene._debug.vinter());
  ok(!v.aktiv, 'den 7 januari är händelsen slut');
  await page.close();
} catch (e) { fel.push(String(e.message || e)); console.log('FEL  ' + e.message); }
await b.close();
if (errs.length) { console.log('konsolfel:\n' + errs.join('\n')); fel.push('konsolfel'); }
console.log(fel.length ? `\n${fel.length} fel` : '\nHÄNDELSETEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
