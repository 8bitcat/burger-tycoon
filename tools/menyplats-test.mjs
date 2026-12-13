// Menyplatserna: köp för kassan (2 500 kr de två första), taket 12, lapparna och tavlan med många burgare.
//   PP_PORT=89xx node tools/menyplats-test.mjs  →  shots/menyplats-*.png + OK/FEL per kontroll
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8986);
const srv = await startServer(PORT);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
let fail = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fail++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForFunction(() => window.__pp && window.__pp.scene);
async function setSave(src) {
  await page.evaluate(async (code) => {
    window.__pp.G.persist = () => {};
    const m = await import('/js/state.js');
    const s = m.newGame();
    new Function('s', code)(s);   // eslint-disable-line no-new-func
    m.save(s);
  }, src);
  await page.reload();
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
}
const MENU12 = 'const base = s.menu[0]; while (s.menu.length < 12) s.menu.push({ ...base, tops: [...base.tops], id: "m" + s.menu.length, name: "Burgare " + (s.menu.length + 1), price: 40 + s.menu.length * 5 });';

// 1. Plåtvagnen, 3 platser, 6 000 kr: köp två (2 500 + 2 500), sedan kostar nästa 4 000
await setSave('s.day = 3; s.phase = "evening"; s.cash = 6000;');
await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'meny' })); await wait(200);
const r1 = await page.evaluate(async () => {
  const mp = await import('/js/menyplats.js'), s = window.__pp.G.save, sc = window.__pp.scene, out = [];
  out.push([mp.menuSlots(s), mp.slotPrice(s), s.cash]);
  sc.click({ id: 'buyslot' }); out.push([mp.menuSlots(s), mp.slotPrice(s), s.cash]);
  sc.click({ id: 'buyslot' }); out.push([mp.menuSlots(s), mp.slotPrice(s), s.cash]);
  sc.click({ id: 'buyslot' }); out.push([mp.menuSlots(s), mp.slotPrice(s), s.cash]);   // 1 000 kr kvar räcker inte
  return out;
});
ok(r1[0][0] === 3 && r1[0][1] === 2500, `start: 3 platser, nästa 2 500 kr (${JSON.stringify(r1[0])})`);
ok(r1[1][0] === 4 && r1[1][2] === 3500 && r1[1][1] === 2500, `köp 1: 4 platser, 3 500 kr kvar, nästa 2 500 (${JSON.stringify(r1[1])})`);
ok(r1[2][0] === 5 && r1[2][2] === 1000 && r1[2][1] === 4000, `köp 2: 5 platser, 1 000 kr kvar, nästa 4 000 (${JSON.stringify(r1[2])})`);
ok(r1[3][0] === 5 && r1[3][2] === 1000, `för lite pengar: inget köp (${JSON.stringify(r1[3])})`);
await wait(150);
await page.screenshot({ path: path.join(OUT, 'menyplats-1-vagnen5.png') });

// 2. Hörndinern med två köpta platser (5 + 2 = 7) följer med: 7 platser, 8 lappar med köpkortet (4×2)
await setSave('s.day = 20; s.phase = "evening"; s.stage = 2; s.cash = 90000; s.slotsBought = 2;');
await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'meny' })); await wait(200);
ok(await page.evaluate(async () => (await import('/js/menyplats.js')).menuSlots(window.__pp.G.save)) === 7, 'köpta platser följer med till Hörndinern (5 + 2 = 7)');
await page.screenshot({ path: path.join(OUT, 'menyplats-2-diner7.png') });

// 3. Köp upp till taket: 12, sedan inget mer
const r3 = await page.evaluate(async () => {
  const mp = await import('/js/menyplats.js'), s = window.__pp.G.save, sc = window.__pp.scene;
  for (let i = 0; i < 10; i++) sc.click({ id: 'buyslot' });
  return [mp.menuSlots(s), mp.slotPrice(s), s.slotsBought, s.cash];
});
ok(r3[0] === 12 && r3[1] === 0 && r3[2] === 7, `taket: 12 platser, inget pris, 7 köpta (${JSON.stringify(r3)})`);
ok(r3[3] === 90000 - (4000 + 6000 + 8000 + 10000 + 12500), `rätt summa dragen (${r3[3]})`);
await wait(150);
await page.screenshot({ path: path.join(OUT, 'menyplats-3-diner12-tom.png') });

// 4. Tolv burgare på menyn: lapparna 4×3 och tavlan i två spalter, receptkortet från tavlan
await setSave('s.day = 20; s.phase = "evening"; s.stage = 2; s.cash = 900; s.slotsBought = 7; ' + MENU12);
await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'meny' })); await wait(200);
await page.screenshot({ path: path.join(OUT, 'menyplats-4-meny12.png') });
await page.evaluate(() => window.__pp.G.goto('day')); await wait(600);
await page.evaluate(() => { const d = window.__pp.scene._debug; d.calm?.(); });
await wait(300);
await page.screenshot({ path: path.join(OUT, 'menyplats-5-tavla12.png') });
const ix = await page.evaluate(async () => {
  const r = await import('/js/room.js'), m = window.__pp.G.save.menu;
  return [r.menuIndexAt(m, 290, 37), r.menuIndexAt(m, 370, 37), r.menuIndexAt(m, 370, 72), r.menuIndexAt(m, 10, 10)];
});
ok(ix[0] === 0 && ix[1] === 6 && ix[2] === 11 && ix[3] === -1, `menuIndexAt på tavlan med 12 (${JSON.stringify(ix)})`);
// receptkortet från tavlan: tryck på nr 9 (höger spalt, tredje raden), kortet ska få plats på skärmen
const sel = await page.evaluate(() => { const sc = window.__pp.scene; sc.down(370, 51); return sc._debug.guide?.().card; });
ok(sel === true, 'tryck på tavlan öppnar receptkortet');
await wait(200);
await page.screenshot({ path: path.join(OUT, 'menyplats-6-kort12.png') });

ok(!errs.length, 'inga konsolfel' + (errs.length ? ':\n' + errs.join('\n') : ''));
console.log(fail ? `MENYPLATSTEST: ${fail} FEL` : 'MENYPLATSTEST GODKÄNT');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
