// Dagen efter rapporten 17 dec: ⏸ och pausrutan (u1), kassan som räknar upp med flygande mynt (a1).
//   node tools/dag-test.mjs  →  shots/dag-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8966);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
const page = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const shot = (n) => page.screenshot({ path: path.join(OUT, `dag-${n}.png`) });
const click = async (x, y) => { const [cx, cy] = await page.evaluate(([a, c]) => window.__pp.toClient(a, c), [x, y]); await page.mouse.click(cx, cy); await sleep(120); };
const reg = (id) => page.evaluate((i) => window.__pp.ui.all().find((r) => r.id === i) || null, id);
const tap = async (id) => { const r = await reg(id); if (!r) return false; await click(r.x + r.w / 2, r.y + r.h / 2); return true; };
const P = () => page.evaluate(() => window.__pp.scene._debug.pause());
try {
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&regn=0`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(() => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = 2; G.save.guideDone = true; G.save.guide = false; G.save.cash = 700; G.persist = () => {}; G.goto('day'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
  await page.evaluate(() => window.__pp.scene._debug.calm());
  await sleep(300);
  await page.waitForFunction(() => window.__pp.ui.all().some((r) => r.id === 'paus'), null, { timeout: 5000 });

  // ---- ⏸
  const pb = await reg('paus');
  ok(pb && pb.w >= 26 && pb.h >= 24, `⏸ finns, ${pb ? pb.w + '×' + pb.h : '-'} spelpixlar (≥ 26×24 ≈ 43 punkter)`);
  ok(!(await reg('guide')), '«Guide på/av» ligger inte längre nere vid hemlinjen');
  await tap('paus');
  let p = await P();
  ok(p.paused, 'ett tryck på ⏸ pausar');
  const t0 = p.tm; await sleep(600); p = await P();
  ok(p.tm === t0, `klockan står still i pausen (${t0} → ${p.tm})`);
  for (const id of ['p_go', 'p_card', 'p_snd', 'p_mus', 'p_guide', 'p_home']) { const r = await reg(id); ok(r && r.h >= 18, `pausen har ${id} (${r ? r.w + '×' + r.h : 'saknas'})`); }
  await shot('paus');
  // ljud av och på
  const m0 = await page.evaluate(() => window.__pp.G.scene && import('/js/sound.js').then((s) => s.isMuted()));
  await tap('p_snd');
  const m1 = await page.evaluate(() => import('/js/sound.js').then((s) => s.isMuted()));
  ok(m0 !== m1, 'Ljud växlar');
  await tap('p_snd');
  // receptkortet ur pausen, sedan tillbaka till pausen
  await tap('p_card');
  ok(await page.evaluate(() => window.__pp.scene._debug.guide().card), 'Receptkortet öppnas ur pausen');
  await click(192, 120);
  p = await P();
  ok(p.paused && !(await page.evaluate(() => window.__pp.scene._debug.guide().card)), 'kortet stängs och pausen står kvar');
  // Till startskärmen kräver två tryck
  await tap('p_home');
  p = await P();
  ok(p.homeAsk && (await page.evaluate(() => window.__pp.scene.name)) === 'day', 'första trycket på Till startskärmen frågar');
  await shot('paus-hem');
  await tap('p_go');
  p = await P();
  ok(!p.paused, 'Fortsätt släpper pausen');
  await sleep(400); p = await P();
  ok(p.tm > t0, 'klockan går igen');
  // tryck i köket under pausen gör ingenting
  await tap('paus');
  await page.evaluate(() => window.__pp.scene._debug.place(120, 110));
  await click(60, 150);
  ok(await page.evaluate(() => window.__pp.scene._debug.idle()), 'tryck i köket under pausen flyttar inte kocken');
  await tap('p_go');
  // appen i bakgrunden pausar
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  p = await P();
  ok(p.paused, 'appen i bakgrunden pausar dagen');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); });
  await sleep(150); await tap('p_go');


  // ---- tryckytor i köket (u2): lådorna 18 px isär (30 punkter) när bänken räcker, namnet syns vid tryck, kocken bredvid hällen
  const bins = await page.evaluate(() => import('/js/room.js').then((m) => m.BINS.map((b) => ({ id: b.id, x: b.x, sp: b.sp }))));
  const minSp = Math.min(...bins.map((b) => b.sp));
  ok(minSp >= 18, `lådorna står ${minSp} px isär (${bins.length} lådor, minst 18 = 30 punkter)`);
  const b1 = bins.find((b) => b.side !== 0) || bins[0];
  await click(b1.x + 7, 104);
  const hv = await page.evaluate(() => window.__pp.scene._debug.hover());
  ok(hv && hv.k === 'bin' && hv.id === b1.id, `ett tryck 7 px bredvid lådan träffar den och visar namnet (${hv ? hv.name : '-'})`);
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.forceGrill(0, 'notbiff', 'a', 2); });
  const gs = await page.evaluate(() => window.__pp.scene._debug.spot('grill0'));
  await click(gs[0], gs[1]);
  await page.waitForFunction(() => window.__pp.scene._debug.idle(), null, { timeout: 8000 });
  const ck = await page.evaluate(() => window.__pp.scene._debug.cookPos());
  ok(Math.abs(ck.x - gs[0]) >= 8, `kocken står bredvid biffen (biff x ${gs[0]}, kock x ${ck.x})`);
  await shot('koket');

  // ---- kassan räknar upp
  const before = await P();
  await page.evaluate(() => { const d = window.__pp.scene._debug; const k = d.forceCustomer(0, false, false); d.forceCarry(0, 'bricka', false); window.__k = k.id; });
  await sleep(200);
  ok(await page.evaluate(() => window.__pp.scene._debug.serveNow(window.__k)), "gästen får sin burgare");
  await page.waitForFunction(() => window.__pp.scene._debug.res.guests >= 1, null, { timeout: 15000 });
  await sleep(250);
  const mid = await P();
  ok(mid.coins > 0 || mid.bank > 0, `mynten flyger mot kassan (${mid.coins} i luften)`);
  await shot('mynt');
  await sleep(2200);
  const after = await P();
  const res = await page.evaluate(() => { const r = window.__pp.scene._debug.res; return r.revenue + r.tips; });
  ok(after.bank === res && after.shown === 700 + res, `kassan räknade upp ${before.shown} → ${after.shown} (dagens intäkt ${res}, «I dag +${after.bank}»)`);
  await shot('kassa');
  // ---- fel burgare: bubblan visar vad som fattades och vad som inte skulle vara med (del 17)
  const ws = await page.evaluate(() => { const d = window.__pp.scene._debug; const k = d.forceCustomer(0, false, false); return d.serveWrong(k.id, 'jalapeno'); });
  ok(ws && ws.miss.length + ws.extra.length > 0, `fel burgare visar vad som var fel (saknas ${ws ? ws.miss.join(',') : '-'}, fel ${ws ? ws.extra.join(',') : '-'})`);
  await sleep(300);
  await shot('felburgare');
  // ---- gästen som går syns: stampar, moln, stolen rött, stort «Gick!» (del 18/27)
  const left0 = await page.evaluate(() => window.__pp.scene._debug.res.left);
  const aid = await page.evaluate(() => { const d = window.__pp.scene._debug; d.forceCustomer(0, false, false); return d.angerNow(); });
  await sleep(250);
  const an = await page.evaluate((id) => window.__pp.scene._debug.angry(id), aid);
  ok(an && an.state === 'leave' && an.stomp > 0 && an.angry > 0 && an.red > 0, `gästen som tröttnar stampar, får moln och stolen blinkar (${JSON.stringify(an)})`);
  ok((await page.evaluate(() => window.__pp.scene._debug.res.left)) === left0 + 1, 'räknas som en gäst som gick');
  await shot('gick');
  // Till startskärmen, andra trycket
  await tap('paus'); await tap('p_home'); await tap('p_home');
  await page.waitForFunction(() => window.__pp.scene.name === 'start', null, { timeout: 3000 }).catch(() => {});
  ok((await page.evaluate(() => window.__pp.scene.name)) === 'start', 'andra trycket går till startskärmen');
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e.stack); }
ok(errs.length === 0, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close();
console.log(fel.length ? `DAGTEST: ${fel.length} FEL` : 'DAGTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
