// Köptest: butiken, köpen (?testkop=1 låtsas köpa), gourmetpåläggen och de extra menyplatserna med riktiga klick.
//   node tools/kop-test.mjs [--bilder <mapp>] [--iphone]
// 1. Webben utan testkop: butiken visar «Finns i appen» och inget går att köpa.
// 2. Första starten med testkop: köp alla sex från startskärmen (ingen sparfil än → kassan väntar till nytt spel).
// 3. Nytt spel: kassan = 800 + 1 500 + 1 000 + 2 500 + 8 000. Köpen ligger kvar efter «Börja om».
// 4. Designern: Gourmet-sidan, tryffel på en ny pizza, sparad på menyn; dagen visar tryffelbacken på bänken.
// 5. Kvarterspizzerian med köpet: 7 menyplatser, menytavlan i rummet, grossisten med gourmetraderna.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from './serve.mjs';

const PORT = +(process.env.PP_PORT || 8975);   // aldrig 8792
const PHONE = process.argv.includes('--iphone');
const SHOTS = process.argv.includes('--bilder') ? process.argv[process.argv.indexOf('--bilder') + 1] : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [], checks = [];
const check = (ok, what) => { checks.push([ok, what]); console.log((ok ? 'OK   ' : 'FEL  ') + what); };

const srv = await startServer(PORT);
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext(PHONE
    ? { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && !/\/audio\//.test(r.url())) errors.push(`${r.status()} ${r.url()}`); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('kt')) { sessionStorage.setItem('kt', '1'); localStorage.clear(); } localStorage.setItem('burgertycoon.lang', 'sv'); } catch { /* */ } });
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  const regions = () => page.evaluate(async () => (await import('/js/ui.js')).ui.all().map((r) => ({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, d: r.data?.id })));
  async function tap(id) {
    await sleep(120);
    const rs = await regions();
    const r = [...rs].reverse().find((q) => q.id === id || (q.id === '__disabled' && q.d === id));
    if (!r) throw new Error('hittar inte knappen ' + id + ' bland ' + rs.map((q) => q.id).join(' '));
    const [cx, cy] = await page.evaluate(([x, y]) => window.__pp.toClient(x, y), [r.x + (r.w >> 1), r.y + (r.h >> 1)]);
    if (PHONE) await page.touchscreen.tap(cx, cy); else await page.mouse.click(cx, cy);
    await sleep(150);
    return r;
  }
  const kop = () => page.evaluate(() => JSON.parse(localStorage.getItem('burgertycoon.kop') || '{}'));

  // 1. webben utan testkop
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await tap('butik');
  check(await page.evaluate(() => window.__pp.G.shop.open), 'butiken öppnas från startskärmen');
  const rs = await regions();
  check(rs.some((r) => r.id === '__disabled' && r.d === 'shop:web') && !rs.some((r) => r.id.startsWith('shop:buy:')), 'webben: «Finns i appen», inga köpknappar');
  await shot('1-butik-webb');
  await tap('shop:close');
  check(!(await page.evaluate(() => window.__pp.G.shop.open)), 'butiken stängs');

  // 2. testkop: köp allt från startskärmen, utan sparfil
  await page.goto(`http://127.0.0.1:${PORT}/index.html?testkop=1`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await tap('butik');
  await shot('2-butik');
  for (const k of ['starter', 'gourmet', 'menu', 'kassa1', 'kassa2', 'kassa3']) await tap('shop:buy:' + k);
  const K = await kop();
  check(K.own?.starter && K.own?.gourmet && K.own?.menu, 'engångsköpen sparade (starter, gourmet, menu)');
  check(K.cash === 1500 + 1000 + 2500 + 8000, `kassan väntar på nytt spel (${K.cash})`);
  const owned = (await regions()).filter((r) => r.id === '__disabled' && r.d === 'shop:owned').length;
  check(owned === 3, `tre lappar visar «Köpt» (${owned})`);
  await shot('3-butik-kopt');
  await tap('shop:close');

  // 3. nytt spel får kassan
  await tap('play');
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  const cash = await page.evaluate(() => window.__pp.G.save.cash);
  check(cash === 700 + 13000, `nytt spel: kassa ${cash}`);
  check((await kop()).cash === 0, 'väntande kassa nollad');

  // 4. designern: gourmetlagret (wagyu + karamelliserad lök)
  await page.evaluate(() => { const G = window.__pp.G; G.save.phase = 'evening'; G.goto('evening', { tab: 'meny' }); });
  await sleep(200);
  const slots = (await regions()).filter((r) => r.id.startsWith('new:') || r.id.startsWith('edit:')).length;
  check(slots === 5, `Plåtvagnen med köpet: 5 menyplatser (${slots})`);
  await shot('4-meny-vagnen');
  await tap('newburger');
  await page.waitForFunction(() => window.__pp?.scene?.name === 'designer');
  await tap('patty:wagyu');
  await tap('page:top');
  await shot('5-designer-gourmet');
  await tap('top:karamell');
  const bz = await page.evaluate(() => window.__pp.scene._debug.burger());
  check(bz.patty === 'wagyu' && bz.tops.includes('karamell'), 'wagyu och karamelliserad lök på burgaren');
  await tap('save');
  await page.waitForFunction(() => window.__pp?.scene?.name === 'evening');
  check(await page.evaluate(() => window.__pp.G.save.menu.some((p) => p.patty === 'wagyu')), 'gourmetburgaren sparad på menyn');
  await tap('tab:grossist');
  await shot('6-grossist-gourmet');
  check((await regions()).some((r) => r.id === 'buy:wagyu'), 'grossisten säljer wagyu');
  await tap('buy:wagyu'); await tap('buy:karamell');
  await tap('next');
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  const bins = await page.evaluate(async () => (await import('/js/room.js')).BINS.map((b) => b.id));
  check(bins.includes('wagyu') && bins.includes('karamell'), 'disken har wagyu- och karamellöksbackar: ' + bins.join(','));
  await sleep(400);
  await shot('7-dag-gourmetbackar');

  // 5. Hörndinern: 7 platser
  await page.evaluate(() => {
    const G = window.__pp.G, s = G.save;
    s.stage = 2; s.phase = 'evening';
    const extra = [['Kyckling', 'kyckling', 'dressing', ['sallad']], ['BBQ', 'notbiff', 'bbq', ['bacon']], ['Halloumi', 'halloumi', 'ketchup', ['tomat']], ['Hawaii', 'notbiff', 'bbq', ['ananas']], ['Het', 'notbiff', 'chipotle', ['jalapeno', 'rodlok']]];
    for (const [name, patty, sauce, tops] of extra) if (s.menu.length < 7) s.menu.push({ id: 'x' + name, name, bun: 'brod', patty, cheese: 'cheddar', sauce, tops, price: 80 });
    for (const k in s.stock) s.stock[k] = 30;
    G.persist(); G.goto('evening', { tab: 'meny' });
  });
  await sleep(200);
  const n7 = (await regions()).filter((r) => r.id.startsWith('edit:')).length;
  check(n7 === 7, `Hörndinern med köpet: 7 burgare på menyn (${n7})`);
  await shot('8-meny-diner-7');
  const bench = await page.evaluate(async () => (await import('/js/state.js')).benchIds(window.__pp.G.save.menu));
  check(bench.ok && new Set(bench.right).size === bench.right.length, 'disken: ' + bench.left.join(',') + ' | ' + bench.right.join(','));
  const tooMany = await page.evaluate(async () => { const m = await import('/js/state.js'); return m.setMenuBurger(window.__pp.G.save, 0, { name: 'X', bun: 'brioche', patty: 'notbiff', cheese: 'gouda', sauce: 'dressing', tops: ['sallad', 'tomat', 'rodlok', 'gurka'], price: 80 }); });
  check(tooMany === 'bench', `för många sorter på disken nekas (${tooMany})`);
  await page.evaluate(() => window.__pp.G.goto('day'));
  await sleep(500);
  await shot('9-dag-diner-menytavla');

  // köpen överlever «Börja om»
  await page.evaluate(() => { window.__pp.G.save.day = 3; window.__pp.G.persist(); window.__pp.G.goto('start'); });
  await tap('sett'); await tap('new'); await tap('new');   // Börja om ligger i ⚙ sedan rapporten 17 dec
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  const K2 = await kop();
  check(K2.own?.gourmet && K2.own?.menu && K2.own?.starter, 'köpen ligger kvar efter «Börja om»');
  check(await page.evaluate(() => window.__pp.G.save.cash) === 700, 'nytt spel efter Börja om: 700 kr (kassapåsarna gavs bara en gång)');
  check(errors.length === 0, 'inga konsolfel' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
} catch (e) {
  check(false, 'testet kraschade: ' + (e?.stack || e));
} finally {
  await browser.close();
  srv.close?.();
}
const bad = checks.filter(([ok]) => !ok).length;
console.log(bad ? `KÖPTEST UNDERKÄNT (${bad} fel)` : 'KÖPTEST GODKÄNT');
process.exit(bad ? 1 : 0);
