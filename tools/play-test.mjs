// Speltest: spelar hela dagar i Burger Tycoon med riktiga klick (mus på dator, tryck på iPhone).
// Nytt spel → Spela → boten steker biffar (vänder och tar av dem gyllene), friterar, bygger burgaren lager för lager,
// lägger på pommes, packar på bricka eller i påse och klickar på gästen. Dagen får gå till stängning, sedan
// kollas att kvällsmenyn kommer, att kassan har ökat och att konsolen är tom.
//   node tools/play-test.mjs [--iphone] [--fart 2] [--personal] [--diner] [--dagar 3] [--stats] [--film F]
// --personal: sparat läge i Hörndinern med kock och servitör anställda.
// --diner:    sparat läge i Hörndinern utan personal (fyra platser på hällen, två korgar, fem burgare).
// --dagar N:  spela N dagar i rad (kvällsmenyn → Nästa dag), för att se snittet som anställningen kräver.
// --film F:   granskningsfilmen till App Review (engelska, 1334×616): startskärmen, en hel dag, kvällsmenyns flikar,
//             designern, butiken. Spelas in med Playwright och sparas som F (mp4, ffmpeg).
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = +(process.env.PP_PORT || 8971);   // aldrig 8792
const STATS = process.argv.includes('--stats');   // ?stats8=1 + fånga anropen till stats.8bitcat.io/p (släpps aldrig igenom)
const FILM = process.argv.includes('--film') ? path.resolve(process.argv[process.argv.indexOf('--film') + 1]) : null;
const FILMDIR = FILM ? fs.mkdtempSync(path.join(os.tmpdir(), 'ppfilm-')) : null;
const QS = ['ingenguide=1', STATS && 'stats8=1', FILM && 'testkop=1&lang=en'].filter(Boolean).join('&');
const URL = `http://127.0.0.1:${PORT}/index.html${QS ? '?' + QS : ''}`;
const statsH = [];
const PHONE = process.argv.includes('--iphone') || process.argv.includes('--film');
const SPEED = process.argv.includes('--fart') ? +process.argv[process.argv.indexOf('--fart') + 1] : 2;
const MIN_SERVED = 3;
const WAITER = process.argv.includes('--personal');
const KVARTER = process.argv.includes('--diner');
const SKILLED = true;
const DAYS = process.argv.includes('--dagar') ? +process.argv[process.argv.indexOf('--dagar') + 1] : 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const errors = [];
const log = (...a) => console.log(...a);
const srv = await startServer(PORT);
const browser = await chromium.launch();
let ok = false;
try {
  const ctx = await browser.newContext(FILM
    ? { viewport: { width: 1334, height: 616 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir: FILMDIR, size: { width: 1334, height: 616 } } }
    : PHONE
    ? { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });   // vilken fil som saknas
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.removeItem('burgertycoon.save'); } if (!location.search.includes('lang=')) localStorage.setItem('burgertycoon.lang', 'sv'); } catch { /* */ } });
  if (STATS) await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));   // stats8 tiger annars i automatiska tester
  if (STATS) await page.route('https://stats.8bitcat.io/**', (r) => { try { const b = JSON.parse(r.request().postData() || '{}'); for (const h of b.h || b.handelser || []) statsH.push(typeof h === 'string' ? h : h.n || h.namn || JSON.stringify(h)); statsH.push('#' + Object.keys(b).join(',')); } catch { /* */ } r.fulfill({ status: 204, body: '' }); });
  await page.goto(URL);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  if (WAITER || KVARTER) {
    // sparat läge: dag 12 i Hörndinern (Plåtvagnen är solo), med kock och servitör (--personal) eller ensam (--diner)
    await page.evaluate(async (pers) => {
      window.__pp.G.persist = () => {};
      const m = await import('/js/state.js');
      const s = m.newGame();
      s.day = 12; s.phase = 'day'; s.stage = 2; s.cash = 1500; s.happyTotal = 90;
      s.menu.push({ id: 'k4', name: 'Kycklingburgare', bun: 'brod', patty: 'kyckling', cheese: null, sauce: 'dressing', tops: ['sallad'], price: 60 },
        { id: 'k5', name: 'Halloumi', bun: 'sesam', patty: 'halloumi', cheese: null, sauce: 'ketchup', tops: ['sallad', 'tomat'], price: 60 });
      for (const k in s.stock) s.stock[k] = 60;
      for (const id of ['kyckling', 'halloumi', 'dressing', 'sallad', 'tomat', 'sesam', 'brod']) s.stock[id] = 60;
      if (pers) {
        s.staff.push({ id: 'st1', role: 'kock', nameIx: 5, lookSeed: 991, speed: 3, friendly: 3, wage: 160, hiredDay: 4 });
        s.staff.push({ id: 'st2', role: 'servitor', nameIx: 9, lookSeed: 1991, speed: 3, friendly: 3, wage: 150, hiredDay: 6 });
      }
      m.save(s);
    }, WAITER);
    await page.reload();
    await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  }
  await sleep(500);   // låt startskärmen rita sina knappar en gång

  // klick i spelpixlar → riktig mus/touch i fönstret
  async function tapGame(x, y) {
    const [cx, cy] = await page.evaluate(([gx, gy]) => window.__pp.toClient(gx, gy), [x, y]);
    if (PHONE) await page.touchscreen.tap(cx, cy); else await page.mouse.click(cx, cy);
  }
  const D = (fn, arg) => page.evaluate(([src, a]) => { const sc = window.__pp.scene; if (!sc || sc.name !== 'day') return undefined; return new Function('d', 'a', 'return ' + src)(sc._debug, a); }, [fn, arg]);
  async function until(src, arg, ms = 15000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const v = await page.evaluate(([s, a]) => { const sc = window.__pp.scene; if (!sc || sc.name !== 'day') return '__notday'; return new Function('d', 'a', 'return ' + s)(sc._debug, a); }, [src, arg]);
      if (v === '__notday') return false;
      if (v) return v;
      await sleep(40);
    }
    return false;
  }

  if (FILM) await sleep(3000);   // filmen: startskärmen syns en stund
  // startskärmen: Spela (knappen ligger på trottoaren, x 64–196, y 187–211 i spelpixlar)
  await tapGame(130, 199);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day', null, { timeout: 5000 });
  const cash0 = await page.evaluate(() => window.__pp.G.save.cash);
  const day0 = await page.evaluate(() => window.__pp.G.save.day);
  log(`${WAITER ? 'Sparat läge i Hörndinern med kock och servitör' : KVARTER ? 'Sparat läge i Hörndinern, ensam' : 'Nytt spel'}, dag ${day0}, kassa ${cash0} kr. Klick med ${PHONE ? 'touch (iPhone 13 mini 812×375)' : 'mus (1280×720)'}, spelets fart ${SPEED}×.`);
  await page.evaluate((s) => { window.__pp.speed = s; }, SPEED);

  // Boten spelar som en spelare med riktiga klick: lägger biffar, vänder och tar av dem gyllene, friterar,
  // bygger burgaren lager för lager, lägger på pommes, packar på bricka/i påse och klickar på gästen.
  // Med kock tar den bara de färdiga biffarna; med servitör ställs packningen på passet.
  const golden = (t, ok, burn) => t >= ok + 0.05 && t < burn - 0.1;
  async function tapSpot(id) { const sp = await D('d.spot(a)', id); if (!sp) return false; await tapGame(sp[0], sp[1]); return true; }
  async function settle(ms = 6000) { await until('d.idle()', null, ms); await sleep(60); }
  async function burgerDay() {
    let served = 0, target = null;
    const hasCook = await D('!!d.cook()'), hasWaiter = await D('!!d.waiter()');
    while (true) {
      const tm = await D('d.time()');
      if (tm === undefined || tm > 178) break;
      const st = await D('({ g: d.grill(), b: d.baskets(), w: d.warm(), board: d.board(), c: d.carrying(), ks: d.customers(), stock: d.stock })');
      if (!st) break;
      const sitting = st.ks.filter((k) => k.state === 'sit' || k.state === 'walk').sort((a, b) => a.patience - b.patience);
      if (target && !st.ks.some((k) => k.id === target.id && (k.state === 'sit' || k.state === 'walk'))) target = null;
      // 0) biffar och korgar som är gyllene först (annars bränns de)
      if (!hasCook) {
        const gi = st.g.findIndex((g) => g && !g.parked && g.side === 'a' && golden(g.ta, g.okA, g.burnA));
        if (gi >= 0) { await tapSpot('grill' + gi); await settle(); continue; }
        const bi = st.b.findIndex((b) => b.down && golden(b.t, 5, 12));
        if (bi >= 0 && !st.c) { await tapSpot('fry' + bi); await settle(); continue; }
      }
      // 1) i handen: packad → till gästen; opackad → pommes/förpackning
      if (st.c && st.c.k === 'burger') {
        const k = (target && sitting.find((x) => x.id === target.id && x.wish === st.c.kind)) || sitting.find((x) => x.wish === st.c.kind && x.state === 'sit');
        if (!st.c.on) {
          const kk = k || target;
          if (kk && kk.fries && !st.c.fries && st.w > 0) { await tapSpot('warm'); await settle(); continue; }
          await tapSpot(kk && kk.take ? 'pase' : 'bricka'); await settle(); continue;
        }
        if (k && k.state === 'sit') {
          const sp = await D('d.customerSpot(a)', k.id); if (sp) { await tapGame(sp[0], sp[1]); await settle(8000); const c2 = await D('d.carrying()'); if (!c2) { served++; target = null; } }
          continue;
        }
        await sleep(60); continue;   // gästen sitter inte än
      }
      if (st.c && st.c.k !== 'burger') { await tapSpot('sopor'); await settle(); continue; }
      // 2) välj gäst att laga åt
      if (!target) {
        target = sitting.find((k) => { const r = st.stock; return k.patience > 8 && r; }) || null;
        if (!target) { await sleep(80); continue; }
      }
      const r = await D('d.recipe(a)', target.wish);
      const board = st.board;
      if (board && board.bun !== r.bun) { await tapSpot('sopor'); await settle(); continue; }
      // 3) biffen: ligger en färdig av rätt sort på hällen och brädan har bröd → ta den
      if (board && !board.patty) {
        const gi = st.g.findIndex((g) => g && g.id === r.patty && g.side === 'b' && (g.parked || golden(g.tb, g.okB, g.burnB)));
        if (gi >= 0) { await tapSpot('grill' + gi); await settle(); continue; }
      }
      // 4) fritera om gästen vill ha pommes och värmelådan är tom (utan kock)
      if (!hasCook && target.fries && st.w === 0 && !st.b.some((b) => b.down) && st.stock.potatis > 0) { await tapSpot('fry0'); await settle(); continue; }
      // 5) lägg på en biff om ingen av rätt sort steker
      if (!st.g.some((g) => g && g.id === r.patty) && !(board && board.patty) && st.g.some((g) => !g) && (!hasCook)) {
        if (st.stock[r.patty] > 0) { await tapSpot(r.patty); await settle(); continue; }
      }
      // 6) bygg: bröd, sås, ost, pålägg
      if (!board) { await tapSpot(r.bun); await settle(); continue; }
      const next = [r.sauce && !board.sauce && r.sauce, r.cheese && !board.cheese && r.cheese, ...r.tops.filter((x) => !board.tops.includes(x))].filter(Boolean)[0];
      if (next) { await tapSpot(next); await settle(); continue; }
      // 7) klar burgare på brädan: pommes först om gästen vill ha (med servitör går den till passet direkt)
      if (board.patty) {
        if (target.fries && st.w > 0) { await tapSpot('warm'); await settle(); continue; }
        if (target.fries && (hasCook || st.b.some((b) => b.down))) { await sleep(80); continue; }
        await tapSpot(target.take ? 'pase' : 'bricka'); await settle();
        if (hasWaiter) { served++; target = null; }
        continue;
      }
      await sleep(50);
    }
    return served;
  }

  let served = 0;
  const dayRows = [];
  let restocked = 0;   // det som köpts hos grossisten mellan dagarna räknas inte som förlust
  for (let day = 0; day < DAYS; day++) {
    if (day > 0) {
      // kvällsmenyn → fyll på råvarorna → Nästa dag
      restocked += await page.evaluate(async () => { const m = await import('/js/state.js'); const sp = m.restockAll(window.__pp.G.save, 40); window.__pp.G.goto('day'); return sp; });
      await page.waitForFunction(() => window.__pp?.scene?.name === 'day', null, { timeout: 5000 });
    }
    served += await burgerDay();
    log(`Serverade ${served} burgare hittills. Låter dagen gå till stängning …`);
    await page.waitForFunction(() => window.__pp?.scene?.name === 'evening', null, { timeout: 240000 });
    const row = await page.evaluate(() => { const s = window.__pp.G.save; return s.history[s.history.length - 1]; });
    dayRows.push(row);
    log(`  dag ${row.day}: gäster ${row.guests}, nöjda ${row.happy}, gick hem ${row.left}, kvar vid stängning ${row.closed}, fel ${row.wrong}, dricks ${row.tips} kr`);
  }
  if (FILM) {
    // rundtur i kvällsmenyn: flikarna, designern (med de låsta gourmetpåläggen) och butiken
    const tapId = async (id, wait = 1800) => {
      const r = await page.evaluate(async (i) => (await import('/js/ui.js')).ui.all().reverse().find((q) => q.id === i), id);
      if (!r) { log('  filmen: hittar inte ' + id); return; }
      await tapGame(r.x + (r.w >> 1), r.y + (r.h >> 1));
      await sleep(wait);
    };
    await sleep(3000);
    await tapId('tab:grossist', 2500);
    await tapId('tab:meny', 2500);
    await tapId('edit:1', 2500);
    await tapId('page:top', 2500);
    await tapId('page:bas', 1500);
    await tapId('cancel', 1500);
    await tapId('tab:lokal', 2500);
    await tapId('shop:tab', 3500);
    await tapId('shop:close', 1500);
    await tapId('tab:dagen', 2000);
  }
  if (DAYS > 1) log(`Snitt gäster/dag över ${DAYS} dagar: ${(dayRows.reduce((a, r) => a + r.guests, 0) / DAYS).toFixed(1)}`);
  const res = await page.evaluate(() => { const s = window.__pp.G.save; return { cash: s.cash, day: s.day, phase: s.phase, row: s.history[s.history.length - 1] }; });
  log(`Kvällen: dag ${res.row.day} – gäster ${res.row.guests}, nöjda ${res.row.happy}, gick hem ${res.row.left}, kvar vid stängning ${res.row.closed}, fel burgare ${res.row.wrong}`);
  log(`  intäkt ${res.row.revenue} + dricks ${res.row.tips} − hyra ${res.row.rent} − löner ${res.row.wages} (råvaror förbrukade ${res.row.used})`);
  log(`  kassa ${cash0} → ${res.cash} kr (${res.cash - cash0 >= 0 ? '+' : ''}${res.cash - cash0}); sparat läge: ${res.phase}, dag ${res.day}`);
  const checks = [
    [`minst ${MIN_SERVED} rätt serverade`, served >= MIN_SERVED],
    ['kvällsmenyn visas', true],
    ['kassan har ökat', res.cash + restocked > cash0],
    ['inga konsolfel', errors.length === 0],
  ];
  if (STATS) {
    await page.waitForTimeout(2500);   // stats8 skickar 1,5 s efter senaste händelsen
    log(`stats8 (fångat, inte skickat): ${statsH.filter((h) => !h.startsWith('#')).join(', ') || 'inget'}  fält: ${[...new Set(statsH.filter((h) => h.startsWith('#')))].join(' ')}`);
    log(`  vinst dag 1: ${res.row.profit} kr`);
    checks.push(['stats8: intro_klar', statsH.includes('intro_klar')]);
    if (res.row.profit > 0) checks.push(['stats8: forsta_vinst', statsH.includes('forsta_vinst')]);
  }
  for (const [n, v] of checks) log(`${v ? 'OK  ' : 'FEL '} ${n}`);
  ok = checks.every(([, v]) => v);
  const video = page.video();
  await ctx.close();
  if (FILM && video) {
    const webm = await video.path();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-movflags', '+faststart', FILM]);
    log(`Filmen: ${FILM} (${(fs.statSync(FILM).size / 1e6).toFixed(1)} MB)`);
  }
} catch (e) {
  console.log('Testet avbröts:', e.message);
} finally {
  await browser.close();
  srv.close();
}
if (errors.length) console.log('KONSOLFEL:\n' + errors.join('\n'));
console.log(ok ? 'SPELTEST GODKÄNT' : 'SPELTEST UNDERKÄNT');
process.exitCode = ok ? 0 : 1;
