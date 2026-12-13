// Skärmbilder av Burger Tycoon i två storlekar: iPhone 13 mini liggande (812×375, 3×) och dator
// (1280×720). node tools/shot.mjs [--only namn]  →  shots/<storlek>-<namn>.png
// Scenerna ställs upp via sparfiler och spelets testkrokar (window.__pp), inte via en egen ritning.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8971);
const URL = `http://127.0.0.1:${PORT}/index.html`;
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const lang = process.argv.includes('--en') ? 'en' : 'sv';

const SIZES = [
  { id: 'iphone', viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { id: 'dator', viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
];

// sparfil byggd i sidan med spelets egna funktioner
async function setSave(page, mod) {
  await page.evaluate(async (src) => {
    if (window.__pp) window.__pp.G.persist = () => {};   // annars skriver sidan över sparfilen när den laddas om
    const m = await import('/js/state.js');
    const s = m.newGame();
    // eslint-disable-next-line no-new-func
    new Function('s', 'm', src)(s, m);
    m.save(s);
  }, mod);
  await page.reload();
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function goto(page, scene, opts = {}) {
  await page.evaluate(([sc, o]) => window.__pp.G.goto(sc, o), [scene, opts]);
  await wait(150);
}

const HIST = (n, g) => `s.history = Array.from({length:${n}}, (_, i) => ({day:i+1,guests:${g},happy:${g}-1,left:1,wrong:0,revenue:${g}*55,tips:40,used:${g}*16,rent:150,wages:0,profit:${g}*30,stars:4})); s.last = s.history[s.history.length-1];`;
const DINER_MENU = 's.menu.push({id:"x4",name:"Kycklingburgare",bun:"brod",patty:"kyckling",cheese:null,sauce:"dressing",tops:["sallad"],price:60},{id:"x5",name:"BBQ Bacon",bun:"brioche",patty:"notbiff",cheese:"cheddar",sauce:"bbq",tops:["bacon","stektlok"],price:75}); for (const k in s.stock) s.stock[k] = 30; for (const id of ["kyckling","dressing","sallad","brioche","bbq","bacon","stektlok"]) s.stock[id] = 30;';
const SCENES = {
  async start(page) {
    await page.evaluate(() => { window.__pp.G.persist = () => {}; localStorage.removeItem('burgertycoon.save'); });
    await page.reload(); await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
    await wait(400);
  },
  async dag(page) {
    await setSave(page, 's.day = 2; s.phase = "day";');
    await goto(page, 'day');
    await page.evaluate(() => {
      const d = window.__pp.scene._debug;
      d.calm(); d.setTime(64);
      d.forceCustomer(2, true, true);
      d.forceCustomer(1, false, false);
      d.forceGrill(0, 'notbiff', 'b', 4.6); d.forceGrill(1, 'notbiff', 'a', 2.2);
      d.forceFry(0, 4); d.forceWarm(3);
      d.forceBoard(1, false);
      d.place(150, 121, 'down');
    });
    await wait(1200);
  },
  async diner(page) {
    await setSave(page, 's.day = 14; s.phase = "day"; s.stage = 2; s.cash = 3100; s.happyTotal = 140; ' + DINER_MENU + ' s.staff.push({id:"st1",role:"kock",nameIx:5,lookSeed:991,speed:4,friendly:3,wage:180,hiredDay:11},{id:"st2",role:"servitor",nameIx:12,lookSeed:1771,speed:4,friendly:3,wage:170,hiredDay:12});');
    await goto(page, 'day');
    await page.evaluate(() => {
      const d = window.__pp.scene._debug;
      d.calm(); d.setTime(80);
      d.forceCustomer(3, false, true); d.forceCustomer(4, false, false); d.forceCustomer(0, true, true); d.forceCustomer(1, false, true);
      d.forceGrill(0, 'notbiff', 'b', 4.4); d.forceGrill(1, 'kyckling', 'a', 2); d.forceGrill(2, 'notbiff', 'a', 3.5);
      d.forceFry(0, 3); d.forceWarm(5); d.forceBoard(4, true, 1); d.place(140, 121);
    });
    await wait(1500);
  },
  async kvall(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.cash = 1240; s.happyTotal = 17; s.stock.bacon = 2; s.history = [{day:1,guests:9,happy:7,left:2,wrong:1,revenue:540,tips:38,used:230,rent:150,wages:0,profit:198},{day:2,guests:11,happy:10,left:0,wrong:0,revenue:655,tips:61,used:262,rent:150,wages:0,profit:304,stars:5}]; s.last = s.history[1];');
    await goto(page, 'evening');
  },
  async start_sparad(page) {
    await setSave(page, 's.day = 6; s.phase = "evening";');
    await page.evaluate(async () => { const g = await import('/js/gava.js'); const d = new Date(); d.setDate(d.getDate() - 1); g._gavaDebug.set({ card: 3, run: 3, last: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }); });
    await goto(page, 'start');
    await wait(300);
  },
  async gava(page) {
    await page.evaluate(() => window.__pp.scene._debug?.openGift());
    await wait(500);
  },
  async fler_spel(page) {
    await page.evaluate(() => { window.__pp.scene._debug?.closeGift(); window.__pp.scene._debug?.openMore(); });
    await wait(900);
  },
  async grossist(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.cash = 1240; s.stock.bacon = 2;');
    await goto(page, 'evening', { tab: 'grossist' });
  },
  async meny(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.cash = 1240;');
    await goto(page, 'evening', { tab: 'meny' });
  },
  async designer(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.stage = 2; s.cash = 900;');
    await goto(page, 'designer', { slot: 3 });
    await page.evaluate(() => { const sc = window.__pp.scene; sc.click({ id: 'bun:brioche', data: 'brioche' }); sc.click({ id: 'page:top' }); for (const id of ['bacon', 'sallad', 'tomat']) sc.click({ id: 'top:' + id, data: id }); });
    await wait(150);
  },
  async provpanel(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.stage = 2;');
    await goto(page, 'designer', { slot: 3 });
    await page.evaluate(() => { const sc = window.__pp.scene; sc.click({ id: 'page:top' }); for (const id of ['jalapeno', 'ananas']) sc.click({ id: 'top:' + id, data: id }); sc._debug.runPanel(); });
    await wait(150);
  },
  async anstall_last(page) {
    await setSave(page, 's.day = 4; s.phase = "evening"; s.cash = 1300; ' + HIST(3, 10));
    await goto(page, 'evening');
    await page.evaluate(() => window.__pp.scene._debug.openHire());
    await wait(150);
  },
  async anstall_oppen(page) {
    await setSave(page, 's.day = 12; s.phase = "evening"; s.stage = 2; s.cash = 5200; s.happyTotal = 120; ' + HIST(3, 14));
    await goto(page, 'evening');
    await page.evaluate(() => window.__pp.scene._debug.openHire('kock'));
    await wait(150);
  },
  async personal(page) {
    await setSave(page, 's.day = 16; s.phase = "evening"; s.stage = 2; s.cash = 4200; s.happyTotal = 160; ' + HIST(3, 16) + ' s.staff.push({id:"st1",role:"kock",nameIx:5,lookSeed:991,speed:4,friendly:3,wage:180,hiredDay:11},{id:"st2",role:"servitor",nameIx:12,lookSeed:1771,speed:4,friendly:3,wage:170,hiredDay:12});');
    await goto(page, 'evening');
    await page.evaluate(() => window.__pp.scene._debug.openHire());
    await wait(150);
  },
  async butik(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.cash = 1240;');
    await goto(page, 'evening', { tab: 'dagen' });
    await page.evaluate(() => window.__pp.G.openShop('kvall'));
    await wait(300);
  },
};

const errors = [];
const srv = await startServer(PORT);
const browser = await chromium.launch();
try {
  for (const size of SIZES) {
    const ctx = await browser.newContext({ viewport: size.viewport, deviceScaleFactor: size.deviceScaleFactor, isMobile: size.isMobile, hasTouch: size.hasTouch });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${size.id}] ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`[${size.id}] ${e.message}`));
    await page.addInitScript((l) => { try { localStorage.setItem('burgertycoon.lang', l); } catch { /* */ } }, lang);
    await page.goto(URL);
    await page.waitForFunction(() => window.__pp && window.__pp.scene);
    for (const [name, fn] of Object.entries(SCENES)) {
      if (only && name !== only) continue;
      await fn(page);
      const file = path.join(OUT, `${size.id}-${name}${lang === 'en' ? '-en' : ''}.png`);
      await page.screenshot({ path: file });
      console.log('bild:', path.relative(ROOT, file));
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  srv.close();
}
if (errors.length) { console.log('KONSOLFEL:\n' + errors.join('\n')); process.exitCode = 1; } else console.log('Inga konsolfel.');
