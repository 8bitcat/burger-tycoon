// Speltest: spelar en hel dag i Burger Tycoon med riktiga klick (mus på dator, tryck på iPhone).
// Nytt spel → Spela → för varje gäst: deg, sås, ost, pålägg enligt menyn → ugnen → ta ut när
// pizzan är gyllene → tallrik eller kartong → klicka på gästen. Dagen får gå till stängning,
// sedan kollas att kvällsmenyn kommer, att kassan har ökat och att konsolen är tom.
//   node tools/play-test.mjs [--iphone] [--fart 2] [--servitor] [--kvarter] [--skicklig] [--dagar 3]
// --servitor: sparat läge med en anställd servitör; pizzorna ställs på passet och servitören bär ut dem.
// --kvarter:  sparat läge i Kvarterspizzerian (stenugn med två platser, 4 bord, 5 pizzor på menyn), ensam bagare.
// --skicklig: bagaren spelar som en van spelare – bygger nästa pizza medan den förra gräddas, tar ut den
//             gyllene direkt och serverar den som väntat längst. (--kvarter slår på det.)
// --dagar N:  spela N dagar i rad (kvällsmenyn → Nästa dag), för att se snittet som anställningen kräver.
// --film F:   granskningsfilmen till App Review (engelska, iPhone-format 1334×616): startskärmen, en hel dag,
//             kvällsmenyns flikar, designern, butiken. Spelas in med Playwright och sparas som F (mp4, ffmpeg).
// Spelets klocka kan snabbas upp med __pp.speed (allt i spelet går fortare, även ugnen och gästernas
// tålamod); klicken och väntandet sker som för en spelare.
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
const QS = [STATS && 'stats8=1', FILM && 'testkop=1&lang=en'].filter(Boolean).join('&');
const URL = `http://127.0.0.1:${PORT}/index.html${QS ? '?' + QS : ''}`;
const statsH = [];
const PHONE = process.argv.includes('--iphone') || process.argv.includes('--film');
const SPEED = process.argv.includes('--fart') ? +process.argv[process.argv.indexOf('--fart') + 1] : 2;
const MIN_SERVED = 3;
const WAITER = process.argv.includes('--servitor');
const KVARTER = process.argv.includes('--kvarter');
const SKILLED = KVARTER || process.argv.includes('--skicklig');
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
  if (WAITER) {
    // sparat läge: dag 12 i Kvarterspizzerian (Hålet i väggen är solo), en servitör anställd i går
    await page.evaluate(async () => {
      window.__pp.G.persist = () => {};
      const m = await import('/js/state.js');
      const s = m.newGame();
      s.day = 12; s.phase = 'day'; s.stage = 2; s.cash = 900; s.happyTotal = 90;
      s.staff.push({ id: 'st1', role: 'servitor', nameIx: 5, lookSeed: 991, speed: 3, friendly: 3, wage: 150, hiredDay: 4 });
      m.save(s);
    });
    await page.reload();
    await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  }
  if (KVARTER) {
    // sparat läge: dag 10 i Kvarterspizzerian, ingen personal, fullt lager och fem pizzor på menyn
    await page.evaluate(async () => {
      window.__pp.G.persist = () => {};
      const m = await import('/js/state.js');
      const s = m.newGame();
      s.day = 10; s.phase = 'day'; s.stage = 2; s.cash = 1500; s.happyTotal = 80;
      s.menu.push({ id: 'k4', name: 'Funghi', sauce: 'tomat', cheese: 'mozzarella', tops: ['champinjoner'], price: 55 },
        { id: 'k5', name: 'Diavola', sauce: 'tomat', cheese: 'mozzarella', tops: ['salami', 'paprika'], price: 70 });
      for (const k in s.stock) s.stock[k] = 60;
      m.save(s);
    });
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
  log(`${WAITER ? 'Sparat läge med servitör' : KVARTER ? 'Sparat läge i Kvarterspizzerian, ensam bagare' : 'Nytt spel'}${SKILLED ? ' (skicklig bagare)' : ''}, dag ${day0}, kassa ${cash0} kr. Klick med ${PHONE ? 'touch (iPhone 13 mini 812×375)' : 'mus (1280×720)'}, spelets fart ${SPEED}×.`);
  await page.evaluate((s) => { window.__pp.speed = s; }, SPEED);

  async function sequentialDay() {
    let served = 0, tries = 0;
    while (tries < 40) {
      const tm = await D('d.time()');
      if (tm === undefined || tm > 170) break;
      // står bagaren kvar med en pizza (gästen gick)? släng den i soptunnan
      if (await D('d.carrying()')) {
        const bin = await D('d.spot("sopor")');
        await tapGame(bin[0], bin[1]);
        await until('d.idle() && !d.carrying()');
        log('  slängde en pizza som ingen väntade på');
      }
      // gästen som har väntat längst (minst tålamod kvar) och vars pizza går att baka
      const pick = await D(`(() => {
        const ks = d.customers().filter((k) => k.state === 'sit').sort((a, b) => a.patience - b.patience);
        for (const k of ks) { const r = d.recipe(k.wish); const need = ['deg', r.sauce, r.cheese, ...r.tops].filter(Boolean); if (need.every((i) => d.stock[i] > 0) && k.patience > 12) return { k, r }; }
        return null; })()`);
      if (!pick) { await sleep(150); continue; }
      tries++;
      const { k, r } = pick;
      const t0 = Date.now();
      // deg
      let sp = await D('d.spot("deg")');
      await tapGame(sp[0], sp[1]);
      if (!await until('d.idle() && d.bench()')) { log('  deg kom inte på bänken'); continue; }
      // sås, ost, pålägg
      let fail = false;
      for (const ing of [r.sauce, r.cheese, ...r.tops].filter(Boolean)) {
        sp = await D('d.spot(a)', ing);
        await tapGame(sp[0], sp[1]);
        const okIng = await until('d.idle() && d.bench() && (d.bench().sauce === a || d.bench().cheese === a || d.bench().tops.includes(a))', ing);
        if (!okIng) { log(`  ${ing} kom inte på pizzan`); fail = true; break; }
      }
      if (fail) continue;
      // in i ugnen (bagaren hämtar pizzan på bänken och går till ugnen)
      sp = await D('d.spot("ugn")');
      await tapGame(sp[0], sp[1]);
      if (!await until('d.oven()[0]')) { log('  pizzan kom inte in i ugnen'); continue; }
      const ov = await D('d.oven()[0]');
      // vänta på gyllene och ta ut
      if (!await until('d.oven()[0] && d.oven()[0].stage === 3', null, 20000)) { log('  blev aldrig gyllene'); continue; }
      await tapGame(sp[0], sp[1]);
      const got = await until('d.idle() && d.carrying()');
      if (!got) { log('  fick inte ut pizzan'); continue; }
      // rätt gäst: samma pizza, helst samma (ta med/äta här)
      const target = await D(`(() => { const ks = d.customers().filter((c) => c.state === 'sit' && c.wish === a.wish); return ks.find((c) => c.id === a.id) || ks[0] || null; })()`, k);
      if (!target) { log('  gästen hann gå'); continue; }
      const vessel = target.take ? 'kartong' : 'tallrik';
      sp = await D('d.spot(a)', vessel);
      await tapGame(sp[0], sp[1]);
      const before = await D('({ g: d.res.guests, h: d.res.happy, rev: d.res.revenue, tips: d.res.tips })');
      let after;
      if (WAITER) {
        // med servitör: pizzan ställs på passet, servitören hämtar den och bär ut den
        if (!await until('d.idle() && !d.carrying() && d.passItems().some((x) => x !== null)')) { log('  pizzan kom inte till passet'); continue; }
        const seen = await until('d.waiter() && d.waiter().item', null, 15000);
        after = await until('d.res.guests > a.g && ({ g: d.res.guests, h: d.res.happy, rev: d.res.revenue, tips: d.res.tips })', before, 25000);
        if (after && !seen) log('  (servitören sågs inte bära pizzan)');
      } else {
        if (!await until('d.idle() && d.carrying() && d.carrying().on === a', vessel)) { log('  kunde inte packa pizzan'); continue; }
        sp = await D('d.customerSpot(a)', target.id);
        if (!sp) { log('  gästen hann gå'); continue; }
        await tapGame(sp[0], sp[1]);
        after = await until('d.res.guests > a.g && ({ g: d.res.guests, h: d.res.happy, rev: d.res.revenue, tips: d.res.tips })', before);
      }
      if (!after) { log(`  serveringen gick inte igenom (gäst ${target.id}: ${JSON.stringify(await D('d.customers().find((c) => c.id === a) || "borta"', target.id))})`); continue; }
      served++;
      const name = r.name;
      log(`  #${served} ${name} (${[r.sauce, r.cheese, ...r.tops].filter(Boolean).join(', ')}) → ${vessel}${WAITER ? ' → passet → servitören' : ''}, gyllene, ugnsfönster ${ov.okT}–${ov.burnT} s; betalt ${after.rev - before.rev} kr + dricks ${after.tips - before.tips} kr; nöjd: ${after.h > before.h ? 'ja' : 'nej'}; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    }
    return served;
  }

  // ---------- den skickliga bagaren: två saker samtidigt ----------
  async function skilledDay() {
    let served = 0;
    const stamp = {};   // kund-id → när bagaren började på hens pizza (för loggen)
    const slots = await D('d.oven().length');
    const ovenSpot = (i) => D('d.spot(a)', i ? 'ugn1' : 'ugn');
    const recipeNeeds = (r) => ['deg', r.sauce, r.cheese, ...r.tops].filter(Boolean);
    // vilka kunder har redan en pizza på gång (bänken, ugnen, i handen)?
    const assigned = new Map();   // kund-id → var (bench | oven | carry)
    const VERB = process.argv.includes('--tider');
    const slow = (what, t0) => { const sec = (Date.now() - t0) / 1000 * SPEED; if (VERB && sec > 3) log(`    (${what} tog ${sec.toFixed(1)} s)`); };
    async function serveCarry() {
      const c = await D('d.carrying()');
      if (!c) return false;
      // vilken kund? den som väntat längst och vill ha den här pizzan
      const target = await D(`(() => { const ks = d.customers().filter((k) => k.state === 'sit' && k.wish === a).sort((x, y) => x.patience - y.patience); return ks[0] || null; })()`, c.kind);
      if (!target || c.stage !== 3) {
        const bin = await D('d.spot("sopor")'); await tapGame(bin[0], bin[1]); await until('d.idle() && !d.carrying()');
        log(`  slängde en pizza (${!target ? 'ingen väntade på den' : c.stage === 4 ? 'bränd' : 'blek'})`); return true;
      }
      if (c.on === 'spade') {
        const vessel = target.take ? 'kartong' : 'tallrik';
        const sp = await D('d.spot(a)', vessel); await tapGame(sp[0], sp[1]);
        if (!await until('d.idle() && d.carrying() && d.carrying().on === a', vessel)) return true;
      }
      const before = await D('({ g: d.res.guests, rev: d.res.revenue, tips: d.res.tips, h: d.res.happy })');
      const sp = await D('d.customerSpot(a)', target.id);
      if (!sp) return true;
      await tapGame(sp[0], sp[1]);
      const after = await until('d.res.guests > a.g && ({ g: d.res.guests, rev: d.res.revenue, tips: d.res.tips, h: d.res.happy })', before, 8000);
      if (after) {
        served++;
        const t0 = stamp[target.id];
        log(`  #${served} kund ${target.id} (${target.take ? 'ta med' : 'äter här'}, tålamod kvar ${target.patience.toFixed(0)} s): ${after.rev - before.rev} kr + dricks ${after.tips - before.tips} kr${t0 ? `, ${((Date.now() - t0) / 1000 * SPEED).toFixed(1)} s speltid` : ''}`);
      }
      return true;
    }
    async function takeGolden() {
      const ov = await D('d.oven()');
      const i = ov.findIndex((o) => o && o.stage === 3 && o.bake > o.okT + 0.2);
      if (i < 0) return false;
      if (await D('d.carrying()')) return false;
      const sp = await ovenSpot(i); await tapGame(sp[0], sp[1]);
      await until('d.idle() && d.carrying()', null, 6000);
      return true;
    }
    async function addNext() {
      // bänken: lägg nästa sak på pizzan, eller in i ugnen när den är klar
      const b = await D('d.bench()');
      const ks = await D('d.customers().filter((k) => k.state === "sit" || k.state === "walk").sort((x, y) => x.patience - y.patience)');
      const ov = await D('d.oven()');
      const inOven = ov.filter(Boolean).map((o) => o.kind);
      if (!b) {
        if (await D('d.carrying()')) return false;
        if (!ov.some((o) => !o)) return false;
        // nästa kund som inte redan har en pizza i ugnen
        const want = ks.map((k) => k.wish);
        for (const k of inOven) { const j = want.indexOf(k); if (j >= 0) want.splice(j, 1); }
        if (!want.length) return false;
        const k = ks.find((c) => c.wish === want[0]);
        if (k && !stamp[k.id]) stamp[k.id] = Date.now();
        assigned.set('bench', want[0]);
        const sp = await D('d.spot("deg")'); await tapGame(sp[0], sp[1]);
        await until('d.idle() && d.bench()', null, 5000);
        return true;
      }
      const r = await D('d.recipe(a)', assigned.get('bench') ?? 0);
      for (const ing of [r.sauce, r.cheese, ...r.tops].filter(Boolean)) {
        if (b.sauce === ing || b.cheese === ing || b.tops.includes(ing)) continue;
        const sp = await D('d.spot(a)', ing); await tapGame(sp[0], sp[1]);
        await until('d.idle() && d.bench() && (d.bench().sauce === a || d.bench().cheese === a || d.bench().tops.includes(a))', ing, 5000);
        return true;
      }
      // klar: in i en ledig ugnsplats
      if (await D('d.carrying()')) return false;
      const free = ov.findIndex((o) => !o);
      if (free < 0) return false;
      const sp = await ovenSpot(free); await tapGame(sp[0], sp[1]);
      await until('d.idle() && !d.bench()', null, 6000);
      return true;
    }
    while (true) {
      const tm = await D('d.time()');
      if (tm === undefined || tm > 178) break;
      // 1) en pizza i handen: servera den  2) en gyllene pizza i ugnen: ta ut den  3) bygg nästa
      const t0 = Date.now();
      if (await D('d.carrying()')) { await serveCarry(); slow('servering', t0); continue; }
      if (await takeGolden()) { slow('ta ut', t0); continue; }
      // ska en pizza i ugnen bli gyllene alldeles strax? vänta hellre än att gå iväg
      const ov = await D('d.oven()');
      const soon = ov.some((o) => o && o.stage < 3 && o.okT - o.bake < 0.6);
      if (!soon && await addNext()) { slow('bänken/ugnen', t0); continue; }
      await sleep(30);
    }
    void slots; void recipeNeeds;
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
    served += SKILLED ? await skilledDay() : await sequentialDay();
    log(`Serverade rätt pizza till ${served} gäster hittills. Låter dagen gå till stängning …`);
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
    await tapId('page:gourmet', 2500);
    await tapId('page:bas', 1500);
    await tapId('cancel', 1500);
    await tapId('tab:lokal', 2500);
    await tapId('shop:tab', 3500);
    await tapId('shop:close', 1500);
    await tapId('tab:dagen', 2000);
  }
  if (DAYS > 1) log(`Snitt gäster/dag över ${DAYS} dagar: ${(dayRows.reduce((a, r) => a + r.guests, 0) / DAYS).toFixed(1)}`);
  const res = await page.evaluate(() => { const s = window.__pp.G.save; return { cash: s.cash, day: s.day, phase: s.phase, row: s.history[s.history.length - 1] }; });
  log(`Kvällen: dag ${res.row.day} – gäster ${res.row.guests}, nöjda ${res.row.happy}, gick hem ${res.row.left}, kvar vid stängning ${res.row.closed}, fel pizza ${res.row.wrong}`);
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
