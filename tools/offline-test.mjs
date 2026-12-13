// Riktlinje 2.1(a): appen får inte fastna på en stillastående startskärm utan nät. Första starten (tom lagring)
// med ALLT utanför appen blockerat (statistik, uppdateringar, pushservern, App Store-länkar): startskärmen ska
// svara på tryck, Spela ska starta dagen, dagen ska gå, kvällen ska kunna nås och butiken öppnas och stängas.
//   node tools/offline-test.mjs [--bild <fil.png>]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const PORT = +(process.env.PP_PORT || 8978);   // aldrig 8792
const BILD = process.argv.includes('--bild') ? process.argv[process.argv.indexOf('--bild') + 1] : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [], blocked = new Set();
let fel = 0;
const check = (ok, what) => { console.log((ok ? 'OK   ' : 'FEL  ') + what); if (!ok) fel++; };
const srv = await startServer(PORT);
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 812, height: 375 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  // «inget nät»: bara appens egna filer (det som ligger i appen) svarar, allt annat avbryts som utan uppkoppling
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.hostname === '127.0.0.1') return r.continue(); blocked.add(u.hostname); return r.abort('internetdisconnected'); });
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));   // statistiken försöker skicka (och misslyckas)
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text()); });
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}/index.html?ingenguide=1`);   // guiden har ett eget test (tools/guide-test.mjs)
  check(await page.evaluate(() => !localStorage.getItem('burgertycoon.save')), 'första starten: ingen sparfil');
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start', null, { timeout: 5000 });
  check(true, `startskärmen ritad efter ${Date.now() - t0} ms`);
  const tap = async (id) => {
    const r = await page.evaluate(async (i) => (await import('/js/ui.js')).ui.all().reverse().find((q) => q.id === i), id);
    if (!r) throw new Error('hittar inte ' + id);
    const [x, y] = await page.evaluate(([a, b]) => window.__pp.toClient(a, b), [r.x + (r.w >> 1), r.y + (r.h >> 1)]);
    await page.touchscreen.tap(x, y); await sleep(250);
  };
  await sleep(300);
  await tap('more');
  check(await page.evaluate(() => window.__pp.scene._debug && true), '«Fler spel» öppnas utan nät (ikonerna ligger i appen)');
  await tap('closemore');
  await tap('butik');
  check(await page.evaluate(() => window.__pp.G.shop.open), 'butiken öppnas utan nät');
  await tap('shop:close');
  await tap('play');
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day', null, { timeout: 3000 });
  check(true, 'Spela startar första dagen');
  const tm0 = await page.evaluate(() => window.__pp.scene._debug.time());
  await sleep(1500);
  const tm1 = await page.evaluate(() => window.__pp.scene._debug.time());
  check(tm1 > tm0, `dagen går (klockan ${tm0.toFixed(1)} → ${tm1.toFixed(1)} s)`);
  if (BILD) await page.screenshot({ path: BILD });
  await page.evaluate(() => { window.__pp.speed = 40; });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'evening', null, { timeout: 30000 });
  check(true, 'kvällsmenyn nås');
  await page.evaluate(() => { window.__pp.speed = 1; });
  await sleep(300);
  await tap('tab:meny');
  check(await page.evaluate(() => window.__pp.scene._debug.tab()) === 'meny', 'kvällsmenyns flikar svarar');
  await sleep(2500);   // statistiken försöker skicka i bakgrunden
  console.log('blockerat (utan nät): ' + [...blocked].join(', '));
  check(errors.length === 0, 'inga fel i sidan' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : ''));
} catch (e) { check(false, 'testet kraschade: ' + e.message); }
finally { await browser.close(); srv.close?.(); }
console.log(fel ? `OFFLINETEST UNDERKÄNT (${fel})` : 'OFFLINETEST GODKÄNT');
process.exit(fel ? 1 : 0);
