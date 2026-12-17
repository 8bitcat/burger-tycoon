// Ljudtest för Burger Tycoon: node tools/ljud-test.mjs [--iphone] [--status0]   (port 8971 – aldrig 8792)
// --status0 låtsas vara Capacitors filserver på iPhone: ljudfilerna kommer med status 0 och ok = false (APPLE-FEL.md).
// Kontrollerar att alla ljudfiler i audio/ laddas utan 404 och avkodas, att musiken byter mellan meny, dag och kväll, att musiken ligger lägre än effekterna och går att stänga av för sig,
// att ljud av tystar allt, att ugnens slinga går och tystnar, att musikslingorna har en tät söm, och att konsolen är ren.
// Sedan 1.1.4 är «musiken» miljöljud (audio/miljo/): bara slingan som spelas laddas, den förra släpps ur minnet.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8971);
const PHONE = process.argv.includes('--iphone');
const STATUS0 = process.argv.includes('--status0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const files = ['sfx', 'miljo'].flatMap((d) => fs.readdirSync(path.join(ROOT, 'audio', d)).filter((f) => f.endsWith('.m4a')).map((f) => `${d}/${f}`));
const errors = [], bad = [], got = new Set();
const res = [];
const check = (ok, what) => { res.push([ok, what]); console.log(`${ok ? 'OK ' : 'FEL'}  ${what}`); };

const srv = await startServer(PORT);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const ctx = await browser.newContext(PHONE
    ? { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { const u = r.url(); if (u.includes('/audio/')) { if (r.status() >= 400) bad.push(`${r.status()} ${u}`); else got.add(u.split('/audio/')[1]); } });
  if (STATUS0) await page.addInitScript(() => {
    const f0 = window.fetch.bind(window);
    window.fetch = async (u, o) => {
      const r = await f0(u, o);
      if (!String(u?.url || u).includes('audio/')) return r;
      return { ok: false, status: 0, statusText: '', url: r.url, headers: r.headers, arrayBuffer: () => r.arrayBuffer(), blob: () => r.blob() };
    };
  });
  await page.addInitScript(() => { try { localStorage.removeItem('burgertycoon.save'); localStorage.setItem('burgertycoon.lang', 'sv'); localStorage.removeItem('burgertycoon.ljud'); localStorage.removeItem('burgertycoon.musik'); } catch { /* */ } });
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  // ett tryck på startskärmen (utanför knapparna) låser upp ljudet
  const [cx, cy] = await page.evaluate(() => window.__pp.toClient(6, 120));
  if (PHONE) await page.touchscreen.tap(cx, cy); else await page.mouse.click(cx, cy);
  const sfxN = files.filter((f) => f.startsWith('sfx/')).length, want = sfxN + 1;   // effekterna + startskärmens slinga
  await page.waitForFunction((n) => { const s = window.__ppSound.status(); return s.loaded.length + s.failed.length >= n; }, want, { timeout: 30000 }).catch(() => {});
  let st = await page.evaluate(() => window.__ppSound.status());
  check(bad.length === 0, `inga 404/fel på ljudfilerna (${bad.join(', ') || 'inga'})`);
  check(st.loaded.length === want && st.failed.length === 0, `alla ${sfxN} effekter och startskärmens slinga laddade och avkodade (${st.loaded.length} ok, misslyckade: ${st.failed.join(', ') || 'inga'})`);
  check(files.filter((f) => f.startsWith('sfx/')).every((f) => got.has(f)), 'varje effekt i audio/sfx hämtades av spelet');
  check(st.loaded.includes('m_kok-1') && st.loaded.filter((k) => k.startsWith('m_')).length === 1, `bara startskärmens slinga (köket, lågt) ligger i minnet (${st.loaded.filter((k) => k.startsWith('m_')).join(', ')})`);
  check(st.music === 'meny', `startskärmen spelar menymusiken (${st.music})`);
  // musiken ligger klart lägre än effekterna (filerna på −20 LUFS, effekterna runt −18 LUFS gånger effektbussen)
  check(st.musicVol * st.musicBus <= 0.5 * st.sfxBus, `musiken lägre än effekterna (musik ${st.musicVol} × ${st.musicBus}, effektbuss ${st.sfxBus})`);
  // musiken av med notknappen på startskärmen: musikbussen tystnar, effekterna låter, valet sparas
  const tapAt = async (x, y) => { const [a, b] = await page.evaluate(([x, y]) => window.__pp.toClient(x, y), [x, y]); if (PHONE) await page.touchscreen.tap(a, b); else await page.mouse.click(a, b); };
  // sedan rapportdel 1–9 ligger Musik under kugghjulet (inställningarna): tryck på de riktiga knapparna
  const tapId = async (id) => { const r = await page.evaluate((id) => window.__pp.ui.all().find((q) => q.id === id), id); if (!r) throw new Error('ingen knapp ' + id); await tapAt(r.x + r.w / 2, r.y + r.h / 2); await sleep(200); };
  await tapId('sett');
  await tapId('musik');
  await sleep(300);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.musicOff && st.musicBus < 0.01 && st.master > 0.5 && !st.muted, `notknappen stänger av musiken men inte effekterna (musikbuss ${st.musicBus}, huvudvolym ${st.master})`);
  check(await page.evaluate(() => localStorage.getItem('burgertycoon.musik')) === 'av', 'musik av sparas i telefonen');
  await tapId('musik');
  await sleep(300);
  st = await page.evaluate(() => window.__ppSound.status());
  check(!st.musicOff && st.musicBus > 0.99, `notknappen sätter på musiken igen (musikbuss ${st.musicBus})`);
  await tapId('s_close');

  // ugnens slinga (filen) på startskärmen, där ingen bildruta styr den
  await page.evaluate(async () => (await import('/js/sound.js')).loop('fras', 1));
  await sleep(600);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.loops.fras > 0.2 && !st.loopSynth.fras, `ugnens slinga (filen) går (${st.loops.fras}, ljudklockan ${st.state} ${(+st.t).toFixed(2)} s)`);
  // dagen: köksmusik; dagens bildruta stänger av slingan när ugnen är tom
  await page.evaluate(() => window.__pp.G.newGame());
  await sleep(600);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.music === 'dag', `köket spelar dagsmusiken (${st.music})`);
  await sleep(2800);
  st = await page.evaluate(() => window.__ppSound.status());
  const mil = st.loaded.filter((k) => k.startsWith('m_'));
  check(['kok-1', 'kok-2'].includes(st.miljo) && mil.length === 1 && mil[0] === 'm_' + st.miljo, `köket spelar (${st.miljo}) och bara den slingan ligger i minnet (${mil.join(', ')})`);
  // plåtvagnen (lokal 1): bara köket, inget sorl från matsalen
  await sleep(1500);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.crowd === null, `plåtvagnen: inget restaurangsorl (${JSON.stringify(st.crowd)})`);
  // spela alla effekter en gång (inga undantag, inga konsolfel)
  const names = await page.evaluate(async () => { const m = await import('/js/sound.js'); const n = ['click', 'tap', 'chalk', 'fel', 'tom', 'miss', 'happy', 'sad', 'dough', 'sauce', 'cheese', 'sprinkle', 'ovenin', 'ovenout', 'ok', 'burnt', 'trash', 'box', 'plate', 'bell', 'door', 'buzz', 'cash', 'coin', 'buy', 'happy', 'sad', 'fanfare']; n.forEach((x, i) => m.play(x, { delay: i * 0.05 })); return n.length; });
  await sleep(1500);
  // ljud av: allt tystnar och det sparas
  await page.evaluate(async () => (await import('/js/sound.js')).setMuted(true));
  await sleep(400);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.muted && st.master < 0.01, `ljud av tystar allt (huvudvolym ${st.master.toFixed(3)}, ljudklockan ${st.state} ${(+st.t).toFixed(2)} s)`);
  check(await page.evaluate(() => localStorage.getItem('burgertycoon.ljud')) === 'av', 'ljud av sparas i telefonen');
  await page.evaluate(async () => (await import('/js/sound.js')).setMuted(false));
  // kvällen: kvällsmusik, och ugnens slinga tystnar
  await page.evaluate(() => window.__pp.G.goto('evening'));
  await sleep(800);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.music === 'kvall', `kvällsmenyn spelar kvällsmusiken (${st.music})`);
  await sleep(2800);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.crowd === null && !st.loaded.some((k) => /^m_restaurang/.test(k)), `kvällen: sorlet har tystnat och släppts ur minnet (${st.loaded.filter((k) => k.startsWith('m_')).join(', ')})`);
  check(st.loops.fras === 0, 'ugnens slinga tystnar när köket stänger');
  // Hörndinern (lokal 2): matsalens sorl kommer när gästerna går in och växer med dem (Carl 16 dec)
  await page.evaluate(() => { const G = window.__pp.G; G.save.stage = 2; G.save.phase = 'day'; G.goto('day'); });
  let crowdMax = 0, crowdF = null;
  for (let i = 0; i < 20; i++) { await sleep(1000); const c = (await page.evaluate(() => window.__ppSound.status())).crowd; if (c) { crowdF = c.f; crowdMax = Math.max(crowdMax, c.lv); } }
  st = await page.evaluate(() => window.__ppSound.status());
  const inne = await page.evaluate(() => window.__pp.scene?.name);
  check(/^restaurang-[12]$/.test(crowdF || '') && crowdMax > 0.01 && st.loaded.includes('m_' + crowdF), `Hörndinern: restaurangsorlet ${crowdF} kommer med gästerna (högsta nivå ${crowdMax.toFixed(3)} av 0,09, scen ${inne})`);
  await page.evaluate(() => window.__pp.G.goto('evening'));
  await sleep(2800);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.crowd === null && !st.loaded.some((k) => /^m_restaurang/.test(k)), `efter dagen: sorlet har tystnat och släppts ur minnet (${st.loaded.filter((k) => k.startsWith('m_')).join(', ')})`);
  // glada och sura gäster: flera olika ljud, aldrig samma två gånger i rad
  const vari = await page.evaluate(async () => { const m = await import('/js/sound.js'); const o = []; for (let i = 0; i < 12; i++) { m.play(i % 2 ? 'sad' : 'happy'); o.push(window.__ppSound.lastVar()); await new Promise((r) => setTimeout(r, 60)); } return o; });
  const gl = vari.filter((v, i) => i % 2 === 0), su = vari.filter((v, i) => i % 2 === 1);
  check(new Set(gl).size >= 2 && new Set(su).size >= 2 && gl.every((v, i) => !i || v !== gl[i - 1]) && su.every((v, i) => !i || v !== su[i - 1]), `glada och sura gäster låter olika varje gång (${gl.join(' ')} | ${su.join(' ')})`);
  await page.evaluate(() => window.__pp.G.goto('start'));
  await sleep(2800);
  for (const f of ['miljo/kok-1.m4a', 'miljo/kok-2.m4a']) check(got.has(f) || f.includes(st.miljo), `köksslingan ${f} går att hämta`);
  // sömmen i musikslingorna: hoppet mellan sista och första provet (efter AAC-tystnaden) jämfört med vanliga steg
  const seams = await page.evaluate(async (MILJO) => {
    const out = {};
    for (const n of MILJO) {
      const ab = await (await fetch(`audio/miljo/${n}.m4a`)).arrayBuffer();
      const b = await new OfflineAudioContext(2, 44100, 44100).decodeAudioData(ab);
      const x = b.getChannelData(0); let a = 0, e = x.length - 1;
      while (a < e && Math.abs(x[a]) < 1e-4) a++; while (e > a && Math.abs(x[e]) < 1e-4) e--;
      let s = 0; for (let i = a + 1; i < e; i++) s += Math.abs(x[i] - x[i - 1]);
      out[n] = { sek: +((e - a) / b.sampleRate).toFixed(2), hopp: Math.abs(x[a] - x[e]), medel: s / (e - a), tyst_i_borjan_ms: +(a / b.sampleRate * 1000).toFixed(1) };
    }
    return out;
  }, files.filter((f) => f.startsWith('miljo/')).map((f) => f.slice(6, -4)));
  for (const [n, s] of Object.entries(seams)) check(s.hopp < 8 * s.medel + 0.01, `musiken ${n} slingar tätt: ${s.sek} s, hopp ${s.hopp.toFixed(4)} mot medelsteg ${s.medel.toFixed(4)}, AAC-tystnad ${s.tyst_i_borjan_ms} ms`);
  check(errors.length === 0, `inga konsolfel${errors.length ? ': ' + errors.join(' | ') : ''}`);
  console.log(`(${names} effekter spelade, ${files.length} filer, ${(files.reduce((a, f) => a + fs.statSync(path.join(ROOT, 'audio', f)).size, 0) / 1048576).toFixed(2)} MB)`);
} finally {
  await browser.close();
  srv.close();
}
const ok = res.every(([o]) => o);
console.log((ok ? 'LJUDTEST GODKÄNT' : 'LJUDTEST UNDERKÄNT') + (STATUS0 ? ' (status 0 som på iPhone)' : ''));
process.exit(ok ? 0 : 1);
