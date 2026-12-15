// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), liggande, utan rubriker:
// exakt så som spelet ser ut på enheten (heltalsskala + spelets egen ram). Upplägget följer santa-surfer/tools/storebilder.mjs.
//   node tools/storebilder.mjs [en|sv] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<en|sv>/iphone69-N.png (2868×1320), iphone65-N.png (2688×1242), ipad-N.png (2752×2064)
// Laddas upp med: node app/tools/asc-app.mjs bilder [--om]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8973);
const URL = `http://127.0.0.1:${PORT}/index.html?testkop=1`;   // testkop: butiken visar priserna (på webben står annars «Finns i appen»)
const SPRAK = process.argv[2] ? [process.argv[2]] : ['en', 'sv'];
const ENHET = {
  iphone69: { vp: [956, 440], dpr: 3, mobil: true },    // 2868×1320 – iPhone 6,9"
  iphone65: { vp: [896, 414], dpr: 3, mobil: true },    // 2688×1242 – iPhone 6,5"
  ipad: { vp: [1376, 1032], dpr: 2, mobil: true },      // 2752×2064 – iPad 13"
};
const ENHETER = process.argv[3] ? [process.argv[3]] : Object.keys(ENHET);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function setSave(page, mod) {
  await page.evaluate(async (src) => {
    if (window.__pp) window.__pp.G.persist = () => {};
    const m = await import('/js/state.js');
    const s = m.newGame();
    // eslint-disable-next-line no-new-func
    new Function('s', 'm', src)(s, m);
    m.save(s);
  }, mod);
  await page.reload();
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
}
async function goto(page, scene, opts = {}) {
  await page.evaluate(([sc, o]) => window.__pp.G.goto(sc, o), [scene, opts]);
  await wait(150);
}
const MENY = 's.menu.push({id:"x4",name:"Kycklingburgare",bun:"brod",patty:"kyckling",cheese:null,sauce:"dressing",tops:["sallad"],price:60},{id:"x5",name:"BBQ Bacon",bun:"brioche",patty:"notbiff",cheese:"cheddar",sauce:"bbq",tops:["bacon","stektlok"],price:75}); for (const k in s.stock) s.stock[k] = 30; for (const id of ["kyckling","dressing","sallad","brioche","bbq","bacon","stektlok"]) s.stock[id] = 30;';
const PERSONAL = 's.staff.push({id:"st1",role:"kock",nameIx:5,lookSeed:991,speed:4,friendly:3,wage:180,hiredDay:11},{id:"st2",role:"servitor",nameIx:12,lookSeed:1771,speed:4,friendly:3,wage:170,hiredDay:12});';
// i den ordning de visas i App Store: det första som syns ska vara dinern i full gång
const SCENER = [
  async function diner(page) {
    await setSave(page, `s.day = 14; s.phase = "day"; s.stage = 2; s.cash = 3100; s.happyTotal = 140; ${MENY} ${PERSONAL}`);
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
  async function dag(page) {
    await setSave(page, 's.day = 2; s.phase = "day";');
    await goto(page, 'day');
    await page.evaluate(() => {
      const d = window.__pp.scene._debug;
      d.calm(); d.setTime(64);
      d.forceCustomer(2, true, true); d.forceCustomer(1, false, false);
      d.forceGrill(0, 'notbiff', 'b', 4.6); d.forceGrill(1, 'notbiff', 'a', 2.2);
      d.forceFry(0, 4); d.forceWarm(3); d.forceBoard(1, true);
      d.place(150, 121, 'down');
    });
    await wait(1200);
  },
  async function designer(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.stage = 2; s.cash = 900;');
    await goto(page, 'designer', { slot: 3 });
    await page.evaluate(() => { const sc = window.__pp.scene; sc.click({ id: 'bun:brioche', data: 'brioche' }); sc.click({ id: 'page:top' }); for (const id of ['bacon', 'sallad', 'tomat']) sc.click({ id: 'top:' + id, data: id }); });
    await wait(200);
  },
  async function kvall(page) {
    await setSave(page, 's.day = 3; s.phase = "evening"; s.cash = 1240; s.happyTotal = 17; s.stock.bacon = 2; s.history = [{day:1,guests:9,happy:7,left:2,wrong:1,revenue:540,tips:38,used:230,rent:150,wages:0,profit:198,stars:3},{day:2,guests:11,happy:10,left:0,wrong:0,revenue:655,tips:61,used:262,rent:150,wages:0,profit:304,stars:5}]; s.last = s.history[1];');
    await goto(page, 'evening');
    await wait(200);
  },
  async function anstall(page) {
    await setSave(page, 's.day = 12; s.phase = "evening"; s.stage = 2; s.cash = 5200; s.happyTotal = 120; s.history = [11,12,13].map((d) => ({day:d,stage:2,guests:14,happy:12,left:2,wrong:0,revenue:1000,tips:90,used:380,rent:300,wages:0,profit:410,stars:4})); s.last = s.history[2];');
    await goto(page, 'evening');
    await page.evaluate(() => window.__pp.scene._debug.openHire('kock'));
    await wait(200);
  },
  // butiken (köp i appen, 1.0) ovanpå kvällsmenyn, så att fliken Butiken syns i kanten
  async function butik(page) {
    await setSave(page, 's.day = 5; s.phase = "evening"; s.cash = 1460; s.happyTotal = 31;');
    await goto(page, 'evening', { tab: 'meny' });
    await page.evaluate(() => window.__pp.G.openShop('kvall'));
    await wait(300);
  },
];
// Produktsidetestet (PPO, app/tools/asc-ppo.mjs): samma bilder i en annan ordning, till app/store/ppo-<variant>/<språk>/
//   PPO=design node tools/storebilder.mjs en   (egen burgare först)   PPO=kvall …   (kvällen och affären först)
const PPO = { design: ['designer', 'diner', 'dag', 'kvall', 'anstall', 'butik'], kvall: ['kvall', 'anstall', 'diner', 'designer', 'dag', 'butik'] };
const VARIANT = process.env.PPO || '';
if (VARIANT && !PPO[VARIANT]) throw new Error(`okänd PPO-variant ${VARIANT}: ${Object.keys(PPO).join(' | ')}`);
if (VARIANT) SCENER.sort((a, b) => PPO[VARIANT].indexOf(a.name) - PPO[VARIANT].indexOf(b.name));
const fel = [];
const srv = await startServer(PORT);
const browser = await chromium.launch();
try {
  for (const lang of SPRAK) for (const id of ENHETER) {
    const E = ENHET[id];
    const ut = path.join(ROOT, 'app', 'store', VARIANT ? `ppo-${VARIANT}` : 'skarmbilder', lang);
    fs.mkdirSync(ut, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr, isMobile: E.mobil, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'sv-SE' });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fel.push(`[${lang}/${id}] ${m.text()}`); });
    page.on('pageerror', (e) => fel.push(`[${lang}/${id}] ${e.message}`));
    // stats8 får inte skicka något från bildtagningen
    await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
    await page.addInitScript((l) => { try { localStorage.setItem('burgertycoon.lang', l); } catch { /* */ } }, lang);
    await page.goto(URL);
    await page.waitForFunction(() => window.__pp && window.__pp.scene);
    let n = 0;
    for (const scen of SCENER) {
      await scen(page);
      const fil = path.join(ut, `${id}-${++n}.png`);
      await page.screenshot({ path: fil });
      console.log(`${lang}/${id}-${n} (${scen.name})`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  srv.close();
}
if (fel.length) { console.log('KONSOLFEL:\n' + fel.join('\n')); process.exitCode = 1; } else console.log('Inga konsolfel.');
