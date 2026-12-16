// Regndagar (js/regn.js, Carl 16 dec): ?regn=1 ger blöt bakgrund, regn ute och i fönstren, blöta gäster som skakar av
// sig och säger «Brrr!», repliker om regnet; ?regn=0 ger inget regn. Dag 1–2 regnar aldrig, dag 3 alltid.
// Kollar också att alla repliker går att rita med pixeltypsnittet på alla 15 språk.
//   node tools/regn-test.mjs  →  shots/regn-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8964);
await startServer(PORT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const errs = [], fel = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FEL  ') + m); if (!c) fel.push(m); };
async function sida(q) {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=sv&${q}`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  return page;
}
async function dag(page, stage, day) {
  await page.evaluate(([st, d]) => { const G = window.__pp.G; G.noGuide = true; G.newGame(); G.save.day = d; G.save.stage = st; G.save.guideDone = true; G.save.guide = false; for (const k in G.save.stock) G.save.stock[k] = 30; G.persist = () => {}; G.goto('day'); }, [stage, day]);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
}
const shot = (page, n) => page.screenshot({ path: path.join(OUT, `regn-${n}.png`) });
try {
  // ---- tecknen
  let page = await sida('regn=1');
  const saknas = await page.evaluate(async () => {
    const { REGN_TEXTER } = await import('/js/regn.js'); const { SMALL } = await import('/js/core/floor-pix.js');
    const ALIAS = "’‘´“”„«»–—";
    const out = [];
    for (const [lang, T] of Object.entries(REGN_TEXTER)) for (const s of Object.values(T).flat())
      for (const ch of s.replace(/…/g, '...').toUpperCase()) if (!SMALL[ch] && !SMALL[ch.toUpperCase()] && !ALIAS.includes(ch)) out.push(`${lang}:${ch} (${s})`);
    return { out, n: Object.keys(REGN_TEXTER).length };
  });
  ok(saknas.n === 15 && saknas.out.length === 0, `repliker på ${saknas.n} språk, tecken som saknas: ${saknas.out.join(', ') || 'inga'}`);

  // ---- Plåtvagnen i regn
  await dag(page, 1, 5);
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.calm(); d.setTime(50); d.forceCustomer(0, false, false); d.walkIn(1, true); });
  let r = await page.evaluate(() => window.__pp.scene._debug.regn());
  ok(r.regn && r.n.drops > 100, `plåtvagnen: regndag med ${r.n.drops} regnstrimmor ute`);
  await page.waitForFunction(() => window.__pp.scene._debug.regn().shake > 0, null, { timeout: 8000 }).catch(() => {});
  r = await page.evaluate(() => window.__pp.scene._debug.regn());
  ok(r.shake > 0 && r.say.length > 0, `gästen skakar av sig innanför dörren och säger «${r.say.join(' / ')}»`);
  await sleep(250); await shot(page, '1-vagnen-brrr');
  await sleep(2500);
  r = await page.evaluate(() => window.__pp.scene._debug.regn());
  ok(r.wet >= 2 && r.n.drips + r.n.rings > 0, `blöta gäster: ${r.wet}, droppar i luften ${r.n.drips}, ringar i pölarna ${r.n.rings}, på rutan ${r.n.beads}`);
  const say = await page.evaluate(() => window.__pp.scene._debug.regnSay('mitt'));
  ok(!!say, `en gäst pratar om regnet: «${say}»`);
  await sleep(300); await shot(page, '2-vagnen-prat');
  // ---- Hörndinern i regn
  await dag(page, 2, 9);
  await page.evaluate(() => { const d = window.__pp.scene._debug; d.calm(); d.setTime(60); d.forceCustomer(0, false, false); d.forceCustomer(1, true, false); d.forceCustomer(2, false, false); d.walkIn(0, false); });
  await page.waitForFunction(() => window.__pp.scene._debug.regn().shake > 0, null, { timeout: 8000 }).catch(() => {});
  await sleep(500); await shot(page, '3-diner-brrr');
  await sleep(3000);
  r = await page.evaluate(() => window.__pp.scene._debug.regn());
  ok(r.regn && r.n.spots > 0, `dinern: blöta fläckar på golvet (${r.n.spots}), droppar på fönstret (${r.n.beads})`);
  await page.evaluate(() => window.__pp.scene._debug.regnSay('mitt'));
  await sleep(300); await shot(page, '4-diner-prat');
  await page.close();

  // ---- inget regn med ?regn=0, och dag 1–2 aldrig / dag 3 alltid
  page = await sida('regn=0');
  await dag(page, 1, 5);
  r = await page.evaluate(() => window.__pp.scene._debug.regn());
  ok(!r.regn && r.wet === 0, '?regn=0: inget regn och torra gäster');
  await shot(page, '5-uppehall');
  await page.close();
  page = await sida('x=1');
  const dagar = await page.evaluate(async () => { const { regnDag } = await import('/js/regn.js'); return Array.from({ length: 30 }, (_, i) => regnDag({ day: i + 1 })); });
  const n = dagar.filter(Boolean).length;
  ok(!dagar[0] && !dagar[1] && dagar[2], `dag 1–2 torrt, dag 3 regn (${dagar.map((x) => (x ? 'R' : '.')).join('')})`);
  ok(n >= 6 && n <= 14, `${n} regndagar av 30`);
  await page.close();
} catch (e) { fel.push(String(e)); console.log('FEL  ' + e); }
ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await b.close();
console.log(fel.length ? `REGNTEST UNDERKÄNT (${fel.length})` : 'REGNTEST GODKÄNT');
process.exit(fel.length ? 1 : 0);
