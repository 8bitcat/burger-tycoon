// Prov av delningen och «Fler spel» (Carl 15 dec, Kontrolltornet «Dela + Fler spel»):
//  1. Fler spel läser listan från https://appar.8bitcat.io/flerspel (riktiga servern), utan Burger Tycoon, Apples ikoner,
//     och ett tryck öppnar en apps.apple.com-länk. Sidorna bläddras.
//  2. «Tipsa en vän» (Fler spel-rutan) och «Bjud in» (Spela ihop, med vänkoden) delar https://apps.apple.com/app/id6846572060
//     via navigator.share, och kopierar länken när delningsrutan saknas.
//  3. Utan nät visas reservlistan med appens egna ikoner.
// node tools/dela-test.mjs [--en]   → skärmbilder shots/dela-*.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const PORT = +process.env.PORT || 8979;
const en = process.argv.includes('--en');
const L = en ? 'en-' : '';
const RATT = 'https://apps.apple.com/app/id6846572060';
fs.mkdirSync('shots', { recursive: true });
const srv = await startServer(PORT);
const br = await chromium.launch();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fel = 0;
const ok = (cond, text) => { console.log((cond ? '✓ ' : '✗ ') + text); if (!cond) fel++; };

async function oppna({ offline = false } = {}) {
  const ctx = await br.newContext({ viewport: { width: 1152, height: 648 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route('https://burgertycoon.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"oppna":[],"vanner":[],"fragor":[],"blockerade":[]}' }));
  if (offline) { await page.route('https://appar.8bitcat.io/**', (r) => r.abort()); await page.route('https://*.mzstatic.com/**', (r) => r.abort()); }
  // delningsrutan: fånga det som delas
  await page.addInitScript(() => {
    window.__delat = [];
    navigator.share = async (d) => { window.__delat.push(d); };
    try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => { window.__kopierat = s; } } }); } catch { /* ok */ }
  });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?ingenguide=1&lang=${en ? 'en' : 'sv'}`);
  await page.evaluate((en) => {
    localStorage.clear();
    localStorage.setItem('burgertycoon.van', JSON.stringify({ kod: 'ABCD2345', namn: 'Kim Pickles 42', nyckel: 'x' }));
    if (en) localStorage.setItem('burgertycoon.lang', 'en');
  }, en);
  await page.reload();
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  if (en) await page.evaluate(async () => { const m = await import('/js/i18n.js'); if (m.LANG !== 'en') m.setLang('en'); });
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await wait(400);
  return { ctx, page, errs };
}
const ev = (page, f, a) => page.evaluate(f, a);
const rutor = (page, pre) => ev(page, async (p) => (await import('/js/ui.js')).ui.all().filter((r) => r.id.startsWith(p)).map((r) => ({ id: r.id, url: r.data })), pre);

// ---------- 1. med nät
{
  const { ctx, page, errs } = await oppna();
  await ev(page, () => window.__pp.scene._debug.openMore());
  const lista = await ev(page, async () => (await import('/js/scenes/start.js')).hamtaFlerSpel());
  await wait(1800);
  await page.screenshot({ path: `shots/dela-${L}flerspel-1.png` });
  ok(lista.length > 12, `Fler spel: ${lista.length} spel från appar.8bitcat.io`);
  ok(!lista.some((a) => a.bundle === 'io.eightbitcat.burgertycoon' || a.id === '6846572060'), 'Burger Tycoon själv är inte med');
  ok(lista.every((a) => /^https:\/\/apps\.apple\.com\//.test(a.url)), 'alla länkar går till apps.apple.com');
  ok(lista.every((a) => /mzstatic\.com/.test(a.ikon || '')), 'Apples ikoner (mzstatic)');
  const r1 = await rutor(page, 'more:');
  ok(r1.length === 12 && r1.every((r) => r.url.startsWith('https://apps.apple.com/')), `sida 1: ${r1.length} rutor med App Store-länk`);
  const oppnat = [];
  await page.exposeFunction('__oppnat', (u) => oppnat.push(u));
  await ev(page, () => { window.open = (u) => { window.__oppnat(u); return null; }; });
  await ev(page, (a) => window.__pp.scene.click({ id: 'more:' + a.id, data: a.url }), lista[0]);
  await wait(100);
  ok(oppnat[0] === lista[0].url, `tryck öppnar ${oppnat[0]}`);
  await ev(page, () => window.__pp.scene.click({ id: 'moresida:1' }));
  await wait(1500);
  await page.screenshot({ path: `shots/dela-${L}flerspel-2.png` });

  // «Tipsa en vän» i Fler spel-rutan
  await ev(page, () => window.__pp.scene.click({ id: 'tipsa' }));
  await wait(200);
  let delat = await ev(page, () => window.__delat);
  ok(delat.length === 1 && delat[0].url === RATT, `Tipsa en vän delar ${delat[0]?.url} («${delat[0]?.text}»)`);
  await ev(page, () => window.__pp.scene.click({ id: 'closemore' }));

  // «Bjud in» i Spela ihop, med vänkoden i texten
  await ev(page, () => window.__pp.G.goto('flerspelare'));
  await wait(600);
  await page.screenshot({ path: `shots/dela-${L}spela-ihop.png` });
  await ev(page, () => window.__pp.scene.click({ id: 'bjudin' }));
  await wait(200);
  delat = await ev(page, () => window.__delat);
  ok(delat.length === 2 && delat[1].url === RATT && /ABCD-?2345/.test(delat[1].text), `Bjud in delar ${delat[1]?.url} («${delat[1]?.text}»)`);

  // utan delningsruta: länken kopieras
  await ev(page, () => { delete Navigator.prototype.share; navigator.share = undefined; });
  await ev(page, () => window.__pp.scene.click({ id: 'bjudin' }));
  await wait(200);
  const kop = await ev(page, () => window.__kopierat);
  ok(typeof kop === 'string' && kop.endsWith(RATT), `utan delningsruta kopieras «${kop}»`);
  await wait(300);
  await page.screenshot({ path: `shots/dela-${L}kopierad.png` });
  ok(!errs.length, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

// ---------- 2. utan nät: reservlistan
{
  const { ctx, page, errs } = await oppna({ offline: true });
  await ev(page, () => window.__pp.scene._debug.openMore());
  const lista = await ev(page, async () => (await import('/js/scenes/start.js')).hamtaFlerSpel());
  await wait(1200);
  await page.screenshot({ path: `shots/dela-${L}flerspel-utan-nat.png` });
  ok(lista.length >= 8 && lista.every((a) => a.ikon.startsWith('img/more/')), `utan nät: reservlistan (${lista.length} spel, egna ikoner)`);
  ok(lista.every((a) => a.url.startsWith('https://apps.apple.com/')), 'reservlistans länkar går till apps.apple.com');
  ok(!errs.length, 'inga sidfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

await br.close(); srv.close?.();
console.log(fel ? `${fel} FEL` : 'Allt godkänt.');
process.exit(fel ? 1 : 0);
