// STARTSKÄRMEN: kvällsgatan snett uppifrån (gata.js, som Pixel Pizza 0.2.1) – burgarhålet med lucka, stekare,
// kö och en pyttliten uteservering, folk på stan och bilar. Neonskylten med Benny Bun står på taket.
// Spela / Fortsätt, dagens gåva med sviten, butiken, Fler spel och språkval (15 språk, tavlan langs).
import { BIG, SMALL, ctxText } from '../core/floor-pix.js';
import { ui, btn, txt, tw, wrap, fit, dim, chalkboard, card, ICONS, GOLD, INK, CHALK, CHALK_DIM, bennySprite, grid, gset, outlined, gCanvas } from '../ui.js';
import { burgerSprite, cached } from '../burger-art.js';
import { makeStreet } from './gata.js';
import { aktiv as vinterAktiv, dagarKvar, mal as vinterMal, gavaTagen, utmaningTagen, taGava, ht, gavaKr, prisKr, pass as vinterPass } from '../handelse.js';
import { gift, claim, CARDS, bonusPct } from '../gava.js';
import { COOK_LOOK } from './day.js';
import { play, isMuted, setMuted, isMusicOff, setMusicOff, music } from '../sound.js';
import { t, kr, LANG, LANGS, setLang, langName } from '../i18n.js';
import { VERSION, APP_STORE_ID } from '../config.js';
import { gcState, gcShow } from '../gamecenter.js';
import { starterOfferOn as offerOn } from '../kop.js';
// kugghjulet på ⚙ Inställningar (11×11)
const gearIcon = () => cached('ikon-kugg', () => {
  const G = grid(11, 11), c = 5;
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const dx = x - c, dy = y - c, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const tooth = Math.cos(a * 6) > 0.35 ? 5.4 : 4.1;
    if (r <= tooth && r > 1.6) gset(G, x, y, r < 2.6 ? 0x6a5a48 : dx + dy < 0 ? 0x8a7a68 : 0x5a4a3a);
  }
  return gCanvas(outlined(G));
});

// «Fler spel från 8bitcat» (Carl 15 dec, Kontrolltornet «Dela + Fler spel»): listan kommer från
// https://appar.8bitcat.io/flerspel via js/flerspel8.js (App Store direkt, bara våra spel som är ute, uppdateras av sig
// själv, Apples ikoner, utan appen själv). MORE nedan är bara reserven utan nät: namnen på svenska och engelska och
// ikonerna i img/more/<id>.jpg (ligger i appen). bara = visas bara på det språket.
export const BUNDLE = 'io.eightbitcat.burgertycoon';
const MORE = [
  { id: '6818844405', sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim' },
  { id: '6844266864', sv: 'Add & Conquer', en: 'Add & Conquer' },
  { id: '6845627013', sv: 'Kurvkungen', en: 'Kurvkungen' },
  { id: '6845551031', sv: 'Survive the Sea', en: 'Survive the Sea' },
  { id: '6843474604', sv: 'Moon Dust Inc', en: 'Moon Dust Inc' },
  { id: '6843512242', sv: 'Last Fire: Survive the Night', en: 'Last Fire: Survive the Night' },
  { id: '6839119728', sv: 'Mobilfabriken: Tycoon', en: 'Smartphone Empire: Tycoon' },
  { id: '6840295031', sv: 'Imperium: Lagar & Nationer', en: 'Imperium: Laws & Nations' },
  { id: '6843678986', sv: '2011 Jupiter Incident Lite', en: '2011 Jupiter Incident Lite' },
].filter((g) => g.id !== APP_STORE_ID);
const storeUrl = (id) => `https://apps.apple.com/app/id${id}?pt=129555837&ct=burgertycoon-flerspel&mt=8`;
// reservlistan i samma form som flerspel8 ger ({ id, namn, ikon, url }), med appens egna ikoner
const reservLista = () => MORE.filter((g) => !g.bara || g.bara === LANG)
  .map((g) => ({ id: g.id, bundle: '', namn: g[LANG] || g.en, ikon: `img/more/${g.id}.jpg`, url: storeUrl(g.id) }));
let moreList = null, moreHamtar = null;
export function hamtaFlerSpel() {
  if (moreHamtar) return moreHamtar;
  const f8 = typeof window !== 'undefined' ? window.flerspel8 : null;
  if (!f8) { moreList = reservLista(); return Promise.resolve(moreList); }
  moreHamtar = f8.hamta({ app: 'burgertycoon', bundle: BUNDLE, reserv: reservLista() })
    .then((l) => { moreList = (l || []).filter((a) => a && a.id !== APP_STORE_ID && a.url); return moreList; })
    .catch(() => { moreList = reservLista(); return moreList; })
    .finally(() => { moreHamtar = null; });
  return moreHamtar;
}
// Delar appens riktiga App Store-länk (https://apps.apple.com/app/id6846572060) med iOS delningsruta (SMS, Messenger …),
// eller kopierar den. Aldrig en webbsida. Ger 'delad' | 'kopierad' | 'avbruten'.
export function delaSpelet(text) {
  const f8 = typeof window !== 'undefined' ? window.flerspel8 : null;
  if (!f8) return Promise.resolve('avbruten');
  return f8.dela({ id: APP_STORE_ID, text, titel: 'Burger Tycoon' });
}
// ikonerna förminskas en gång till 24×24 spelpixlar (mjukt), sedan förstoras de med heltal som allt annat.
// moreIcon(src): canvas när bilden finns, null medan den laddas, false om den inte gick att hämta.
const ICON_PX = 24, iconCache = {};
function moreIcon(src) {
  if (iconCache[src] !== undefined) return iconCache[src];
  iconCache[src] = null;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = ICON_PX; c.height = ICON_PX;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, ICON_PX, ICON_PX);
    iconCache[src] = c;
  };
  img.onerror = () => { iconCache[src] = false; };
  img.src = src;
  return null;
}
// Apples ikon (mzstatic); utan nät appens egen ikon för spel i reservlistan, annars bara namnet
function ikonFor(a) {
  let ic = a.ikon ? moreIcon(a.ikon) : false;
  if (ic === false && MORE.some((g) => g.id === a.id)) ic = moreIcon(`img/more/${a.id}.jpg`);
  return ic || null;
}

// snöflingan till Vinterrushens knapp och tavla (7×7)
const flake = () => cached('snoflinga', () => {
  const rows = ['...a...', '.a.a.a.', '..aba..', 'aabbbaa', '..aba..', '.a.a.a.', '...a...'], pal = { a: 0xeef4ff, b: 0x8ad8ff };
  const G = grid(7, 7); rows.forEach((r, y) => { for (let x = 0; x < 7; x++) if (r[x] !== '.') gset(G, x, y, pal[r[x]]); });
  return gCanvas(outlined(G));
});
// sviten: en liten låga i spelets pixelstil
const flame = () => cached('flamma', () => {
  const rows = ['..a...', '.ab.a.', '.abba.', 'abbcba', 'abccba', '.bccb.'], pal = { a: 0xd8392c, b: 0xf08a2a, c: 0xffd23f };
  const G = grid(6, 6); rows.forEach((r, y) => { for (let x = 0; x < 6; x++) if (r[x] !== '.') gset(G, x, y, pal[r[x]]); });
  return gCanvas(outlined(G));
});
const coinStack = (n) => cached('mynthog' + n, () => {
  const G = grid(13, 4 + n * 2);
  for (let i = 0; i < n; i++) for (let x = 0; x < 13; x++) { const y = 2 + (n - 1 - i) * 2; gset(G, x, y, 0xf0c040); gset(G, x, y + 1, x < 2 || x > 10 ? 0xb8801c : 0xd8a030); }
  for (let x = 1; x < 12; x++) gset(G, x, 1, 0xfff0a0);
  return gCanvas(outlined(G));
});
const mysteryBox = () => cached('lada', () => {
  const G = grid(14, 12);
  for (let y = 3; y < 12; y++) for (let x = 0; x < 14; x++) gset(G, x, y, x === 6 || x === 7 ? 0xffd23f : y === 3 ? 0xe0504a : 0xc9323a);
  for (let x = 0; x < 14; x++) { gset(G, x, 2, 0xe0504a); gset(G, x, 3, 0x7a1a22); }
  [[4, 0], [5, 1], [9, 0], [8, 1], [6, 2], [7, 2]].forEach(([x, y]) => gset(G, x, y, 0xffd23f));
  for (let y = 5; y < 10; y++) gset(G, 3, y, y === 7 ? 0xffffff : -1);
  return gCanvas(outlined(G));
});

export function makeStart(G) {
  music('meny');
  let tm = 0, confirmNew = 0, more = false, morePage = 0, moreMsg = '', moreMsgT = 0, langs = false, vopen = false, vMsgT = 0, sett = false;
  const vinter = vinterAktiv();   // Vinterrushen pågår (js/handelse.js): snö, julbelysning och knappen
  const openMore = () => { more = true; morePage = 0; moreMsgT = 0; hamtaFlerSpel(); };
  const street = makeStreet(COOK_LOOK, { vinter });
  function drawMore(ctx) {
    dim(ctx, 0.6);
    ui.add('moreblock', 0, 0, 384, 216);   // inget under rutan går att trycka på
    const x = 12, y = 10, w = 360, h = 198;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Fler spel från 8bitcat'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closemore', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    const list = moreList || reservLista();
    const PER = 12, sidor = Math.max(1, Math.ceil(list.length / PER));
    morePage = Math.min(morePage, sidor - 1);
    txt(ctx, moreList ? t('Tryck på ett spel för att öppna App Store') : t('Hämtar listan …'), x + 10, y + 20, CHALK_DIM);
    if (sidor > 1) {
      txt(ctx, `${morePage + 1}/${sidor}`, x + 296, y + 20, CHALK_DIM, { align: 'center' });
      btn(ctx, 'moresida:-1', x + 266, y + 16, 18, 13, '', { style: 'paper', icon: ICONS.arrowL, disabled: morePage === 0 });
      btn(ctx, 'moresida:1', x + 308, y + 16, 18, 13, '', { style: 'paper', icon: ICONS.arrow, disabled: morePage >= sidor - 1 });
    }
    list.slice(morePage * PER, morePage * PER + PER).forEach((a, i) => {
      const col = i % 4, row = (i / 4) | 0, cx = x + 10 + col * 86, cy = y + 34 + row * 40;
      const id = 'more:' + a.id;
      ui.add(id, cx, cy, 82, 36, a.url);
      const d = ui.pressed === id ? 1 : 0;
      ctx.fillStyle = 'rgba(236,232,220,.07)'; ctx.fillRect(cx + d, cy + d, 82, 36);
      const ic = ikonFor(a);
      ctx.fillStyle = INK; ctx.fillRect(cx + 2 + d, cy + 5 + d, ICON_PX + 2, ICON_PX + 2);
      if (ic) ctx.drawImage(ic, cx + 3 + d, cy + 6 + d);
      wrap(a.namn || '', 50).slice(0, 3).forEach((l, j) => txt(ctx, l, cx + 30 + d, cy + 6 + j * 8 + d, CHALK));
    });
    // tipsa en vän: appens riktiga App Store-länk (flerspel8.dela), aldrig en webbsida
    btn(ctx, 'tipsa', x + 10, y + h - 26, 110, 18, t('Tipsa en vän'), { style: 'basil', font: SMALL, icon: ICONS.person });
    txt(ctx, t('Skicka Burger Tycoon till en kompis'), x + 126, y + h - 21, CHALK_DIM);
    if (moreMsgT > 0) txt(ctx, moreMsg, x + w - 10, y + h - 21, '#fff4c0', { align: 'right' });
  }

  // språktavlan: alla 15 språk på egna namn, tre spalter. Ett tryck byter och laddar om.
  // Vinterrushens tavla: dagar kvar, dagens vintergåva och dagens utmaning
  function drawVinter(ctx) {
    dim(ctx, 0.6);
    ui.add('vinterblock', 0, 0, 384, 216);
    const x = 62, y = 22, w = 260, h = 172, s = G.hasSave() ? G.save : null;
    ctx.drawImage(chalkboard(w, h), x, y);
    for (let i = 0; i < 16; i++) {   // snö som faller över tavlan
      const fx = x + 6 + ((i * 47) % (w - 12)), fy = y + 4 + ((i * 31 + tm * 12) % (h - 8));
      ctx.fillStyle = 'rgba(244,246,251,.55)'; ctx.fillRect(Math.round(fx + Math.sin(tm + i) * 2), Math.round(fy), 1, 1);
    }
    ctx.drawImage(flake(), x + 10, y + 9);
    txt(ctx, ht('namn'), x + 22, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closevinter', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    const kvar = dagarKvar();
    txt(ctx, kvar <= 1 ? ht('sista') : ht('kvar', kvar), x + 10, y + 22, '#8ad8ff');
    // dagens vintergåva
    const gy = y + 36;
    card(ctx, x + 10, gy, w - 20, 50, { tape: false, line: false, tint: 0xfbf6ea });
    ctx.drawImage(mysteryBox(), x + 18, gy + 10);
    txt(ctx, ht('gava'), x + 40, gy + 6, '#9e1b22', { font: BIG });
    if (!s) txt(ctx, ht('spela'), x + 40, gy + 20, '#6a6050');
    else if (gavaTagen(s)) { ctx.drawImage(ICONS.check, x + 40, gy + 21); txt(ctx, ht('tagen'), x + 50, gy + 20, '#1d5a2c'); }
    else btn(ctx, 'vgava', x + 40, gy + 19, 120, 18, ht('ta', kr(gavaKr())), { style: 'tomato', font: SMALL, icon: ICONS.coin });
    // Vinterpasset (p8): dubbla gåvor och priser
    if (vinterPass()) txt(ctx, t('Vinterpass x2'), x + w - 16, gy + 6, '#2f8f46', { align: 'right' });
    else btn(ctx, 'vpass', x + w - 84, gy + 4, 70, 13, t('Vinterpass'), { style: 'basil', font: SMALL, icon: ICONS.star });
    if (vMsgT > 0) txt(ctx, '+' + kr(gavaKr()), x + w - 18, gy + 24, '#2f8f46', { font: BIG, align: 'right' });
    // dagens utmaning
    const uy = gy + 58;
    card(ctx, x + 10, uy, w - 20, 62, { tape: false, line: false, tint: 0xfbf6ea });
    ctx.drawImage(ICONS.smile, x + 20, uy + 8);
    txt(ctx, ht('utm'), x + 40, uy + 6, '#9e1b22', { font: BIG });
    wrap(ht('utmText', vinterMal(s)), w - 60).slice(0, 2).forEach((l, i) => txt(ctx, l, x + 40, uy + 20 + i * 8, INK));
    txt(ctx, ht('pris', kr(prisKr())), x + 40, uy + 38, '#6a6050');
    if (s && utmaningTagen(s)) { ctx.drawImage(ICONS.check, x + 40, uy + 49); txt(ctx, ht('klar'), x + 50, uy + 48, '#1d5a2c'); }
    txt(ctx, fit(ht('jul'), w - 20), x + w / 2, uy + 67, '#8ad8ff', { align: 'center' });   // julmenyn i designern (s9)
  }
  function drawLangs(ctx) {
    dim(ctx, 0.6);
    ui.add('langblock', 0, 0, 384, 216);
    const x = 72, y = 26, w = 240, h = 164;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Språk'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closelangs', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    LANGS.forEach(([id, namn], i) => {
      const col = i % 3, row = (i / 3) | 0;
      btn(ctx, 'lang:' + id, x + 10 + col * 74, y + 30 + row * 25, 70, 19, namn.toUpperCase(), { style: id === LANG ? 'basil' : 'paper', font: SMALL, sel: id === LANG });
    });
  }

  // ⚙ Inställningar (rapporten 17 dec, u4): ljud, musik, språk, Game Center och Börja om
  function drawSett(ctx) {
    dim(ctx, 0.6);
    ui.add('settblock', 0, 0, 384, 216);
    const has = G.hasSave(), gc = gcState().available;
    const n = 2 + (gc ? 1 : 0) + (has ? 1 : 0), w = 200, h = 40 + n * 25 + 8, x = (384 - w) >> 1, y = Math.max(8, (216 - h) >> 1), bw = w - 20, hw = (bw - 4) >> 1;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Inställningar'), x + 10, y + 10, GOLD, { font: BIG });
    btn(ctx, 's_close', x + w - 28, y + 5, 22, 20, '', { style: 'paper', icon: ICONS.cross });
    let yy = y + 32;
    btn(ctx, 'ljud', x + 10, yy, hw, 20, t('Ljud'), { style: 'paper', font: SMALL, icon: isMuted() ? ICONS.soundOff : ICONS.sound, sel: !isMuted() });
    btn(ctx, 'musik', x + 14 + hw, yy, hw, 20, t('Musik'), { style: 'paper', font: SMALL, icon: isMusicOff() ? ICONS.noteOff : ICONS.note, sel: !isMusicOff() });
    yy += 25;
    btn(ctx, 'langs', x + 10, yy, bw, 20, t('Språk') + ': ' + langName().toUpperCase(), { style: 'paper', font: SMALL, icon: ICONS.globe });
    yy += 25;
    if (gc) { btn(ctx, 'gamecenter', x + 10, yy, bw, 20, 'Game Center', { style: 'paper', font: SMALL, icon: ICONS.trophy }); yy += 25; }
    if (has) btn(ctx, 'new', x + 10, yy, bw, 20, confirmNew > 0 ? t('Säker? Tryck igen') : t('Börja om'), { style: confirmNew > 0 ? 'tomato' : 'paper', font: SMALL });
  }

  function drawGift(ctx) {
    dim(ctx, 0.6);
    ui.add('gavablock', 0, 0, 384, 216);
    const x = 12, y = 22, w = 360, h = 172;
    ctx.drawImage(chalkboard(w, h), x, y);
    const g = gift();
    txt(ctx, t('Dagens gåva'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closegava', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    ctx.drawImage(flame(), x + 10, y + 22);
    const run = got ? got.run : g.run;
    txt(ctx, run > 0 ? t('Svit: {0} dagar i rad', run) : t('Öppna en gåva varje dag för att bygga en svit'), x + 20, y + 23, CHALK);
    const pct = got ? got.pct : (g.ready ? bonusPct(g.nextRun) : bonusPct(g.run));
    if (pct > 0) txt(ctx, t('+{0} % på gåvan', pct), x + w - 12, y + 23, '#ffd23f', { align: 'right' });
    const cur = got ? got.card : g.card;
    CARDS.forEach((c, i) => {
      const cx = x + 10 + i * 49, cy = y + 36, cw = 46, ch = 78;
      const done = got ? i <= got.card : i < g.card, now = i === cur && !done;
      card(ctx, cx, cy, cw, ch, { tape: false, line: false, tint: now ? 0xfff2c0 : done ? 0xd8d0c4 : 0xfbf6ea });
      txt(ctx, t('Dag {0}', i + 1), cx + (cw >> 1), cy + 5, c.big ? '#9e1b22' : '#4a4038', { align: 'center', font: c.big ? BIG : SMALL });
      const ic = c.kind === 'box' ? mysteryBox() : c.big ? coinStack(6) : coinStack(Math.min(5, 1 + i));
      ctx.drawImage(ic, cx + (cw >> 1) - (ic.width >> 1), cy + 44 - ic.height);
      const val = c.kind === 'box' ? '?' : String(c.n);
      txt(ctx, val, cx + (cw >> 1), cy + 50, INK, { font: BIG, align: 'center' });
      txt(ctx, c.kind === 'box' ? t('Mysterium') : 'kr', cx + (cw >> 1), cy + 61, '#6a6050', { align: 'center' });
      if (done) { ctx.drawImage(ICONS.check, cx + cw - 9, cy + 3); }
      if (now && g.ready && (tm * 3 | 0) % 2 === 0) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx, cy - 2, cw, 1); ctx.fillRect(cx, cy + ch + 1, cw, 1); }
    });
    if (got) {
      const s2 = t('+{0} i kassan', kr(got.kr)) + (got.fries ? '  ' + t('+{0} pommes', got.fries) : '');
      txt(ctx, s2, x + (w >> 1), y + 122, '#8ee03c', { font: BIG, align: 'center' });
      txt(ctx, t('Kom tillbaka i morgon för nästa kort.'), x + (w >> 1), y + 134, CHALK_DIM, { align: 'center' });
      for (let i = 0; i < 24; i++) {   // konfetti
        const a = gotT * 2 + i, cx = x + 10 + ((i * 53) % (w - 20)), cy = y + 6 + ((i * 29 + gotT * 40) % (h - 12));
        ctx.fillStyle = ['#c9323a', '#ffd23f', '#45b964', '#f1ebe0'][i % 4]; ctx.fillRect(Math.round(cx + Math.sin(a) * 3), Math.round(cy), 2, 2);
      }
      btn(ctx, 'closegava', x + (w >> 1) - 40, y + h - 24, 80, 18, t('Härligt!'), { style: 'basil', font: BIG });
    } else if (g.ready) {
      txt(ctx, t('Missar du en dag behåller du korten. Bara bonusen börjar om.'), x + (w >> 1), y + 124, CHALK_DIM, { align: 'center' });
      btn(ctx, 'takegava', x + (w >> 1) - 50, y + h - 28, 100, 22, t('Ta emot'), { style: 'tomato', font: BIG });
    } else {
      txt(ctx, t('Dagens gåva är öppnad. Nästa kort kommer i morgon.'), x + (w >> 1), y + 130, CHALK, { align: 'center' });
    }
  }
  const hero = { bun: 'sesam', patty: 'notbiff', pq: { a: 2, b: 2 }, cheese: 'cheddar', sauce: 'ketchup', tops: ['sallad', 'tomat', 'rodlok'], closed: true };
  let gopen = false, got = null, gotT = 0;
  // Mynten flyger från gåvan till kassan, som räknar upp (rapporten 17 dec, del 30). Startskärmen har ingen kassa,
  // så en liten kassa visas uppe till vänster medan mynten landar.
  let fx = null;
  const FX_FLY = 0.8, PILL = { x: 4, y: 4, w: 90, h: 15 };   // över Butik, ovanför gåvans ruta
  function startFx(r, amt) { if (amt > 0) fx = { x0: r.x + (r.w >> 1), y0: r.y + (r.h >> 1), amt, base: G.save.cash - amt, t: 0, coin: false }; }
  function drawFx(ctx) {
    if (!fx) return;
    const tx = PILL.x + 8, ty = PILL.y + 7;
    for (let i = 0; i < 9; i++) {
      const q = (fx.t - i * 0.05) / (FX_FLY - 0.4); if (q <= 0 || q >= 1) continue;
      const e = q * q * (3 - 2 * q), x = fx.x0 + (tx - fx.x0) * e + Math.sin(i * 2.3) * 14 * (1 - e), y = fx.y0 + (ty - fx.y0) * e - Math.sin(q * Math.PI) * 24;
      ctx.drawImage(ICONS.coin, Math.round(x) - 3, Math.round(y) - 3);
    }
    const p = Math.max(0, Math.min(1, (fx.t - FX_FLY * 0.6) / 0.6)), val = Math.round(fx.base + fx.amt * p);
    const pop = fx.t >= FX_FLY && fx.t < FX_FLY + 0.15 ? 1 : 0;
    ctx.fillStyle = INK; ctx.fillRect(PILL.x - pop, PILL.y - pop, PILL.w + pop * 2, PILL.h + pop * 2);
    ctx.fillStyle = '#3a2a1e'; ctx.fillRect(PILL.x + 1, PILL.y + 1, PILL.w - 2, PILL.h - 2);
    ctx.drawImage(ICONS.coin, PILL.x + 4, PILL.y + 4);
    txt(ctx, kr(val), PILL.x + PILL.w - 4, PILL.y + 4, GOLD, { font: BIG, align: 'right' });
    if (p > 0) txt(ctx, '+' + kr(fx.amt), PILL.x + PILL.w - 4, PILL.y + PILL.h + 2 - Math.round(p * 3), '#8ee03c', { align: 'right', shadow: INK });
  }
  return {
    name: 'start',
    update(dt) { if (fx) { fx.t += dt; if (!fx.coin && fx.t >= FX_FLY) { fx.coin = true; play('coin'); } if (fx.t > FX_FLY + 1.8) fx = null; } tm += dt; if (vMsgT > 0) vMsgT -= dt; gotT += dt; if (moreMsgT > 0) moreMsgT -= dt; street.update(Math.min(dt, 0.1)); if (confirmNew > 0) confirmNew -= dt; },
    draw(ctx) {
      street.draw(ctx);
      // neonskylten på taket: BURGER (BIG i 3×, heltalsskala) – flimrar lite. Skyltburgaren till vänster och
      // Benny Bun till höger står på samma stag.
      const flick = Math.sin(tm * 13) > 0.97 ? 0.4 : 1;
      const title = 'BURGER', w3 = tw(title, BIG) * 3, bx = 192 - (w3 >> 1) - 8, bw = w3 + 16;
      ctx.fillStyle = '#2a2a32'; for (const lx of [bx + 14, bx + bw - 16]) ctx.fillRect(lx, 36, 2, 6);   // stagen ner till taket
      ctx.fillStyle = '#17151a'; ctx.fillRect(bx, 4, bw, 33);
      ctx.fillStyle = '#3a3440'; ctx.fillRect(bx, 4, bw, 1); ctx.fillRect(bx, 36, bw, 1);
      ctx.globalAlpha = flick;
      txt(ctx, 'TYCOON  ·  FAST FOOD', 192, 7, '#8ad8ff', { align: 'center' });
      ctxText(ctx, BIG, title, 192 - (w3 >> 1) + 1, 16, '#5a1014', 3);
      ctxText(ctx, BIG, title, 192 - (w3 >> 1), 15, '#ff5a4a', 3);
      ctx.globalAlpha = 1;
      const sp = burgerSprite(hero, 'L');
      ctx.drawImage(sp, bx - 4 - sp.width, 34 - sp.height + Math.round(Math.sin(tm * 2) * 1));
      const bn = bennySprite();
      ctx.drawImage(bn, bx + bw + 3, 36 - bn.height + (Math.sin(tm * 3) > 0.6 ? -1 : 0));
      // knapparna
      const has = G.hasSave();
      // knapparna står på trottoaren framför pizzerian, så att skyltfönstret syns helt
      btn(ctx, 'play', 64, 187, 132, 24, has ? t('Fortsätt') : t('Spela'), { style: 'tomato', font: BIG, icon: ICONS.arrow, sub: has ? t('Dag {0}', G.save?.day ?? 1) : null });
      // spela ihop (vänner, besök och öppna ställen: js/scenes/flerspelare.js)
      // rapporten 17 dec (u4): knapparna 24–26 spelpixlar höga (≈ 44 punkter); ljud, musik, språk, Game Center och
      // Börja om ligger i ⚙ Inställningar
      btn(ctx, 'flerspelare', 204, 187, 84, 24, t('Spela ihop'), { style: 'basil', font: SMALL, icon: ICONS.person });
      if (vinter) {
        // Vinterrushen: pricken när dagens vintergåva väntar
        btn(ctx, 'vinter', 296, 187, 82, 24, fit(ht('namn'), 66), { style: 'basil', font: SMALL, icon: flake() });
        if (has && !gavaTagen(G.save) && (tm * 2 | 0) % 2 === 0) { ctx.fillStyle = INK; ctx.fillRect(374, 185, 6, 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(375, 186, 4, 4); }
      }
      txt(ctx, VERSION, 6, 205, '#8a8690');
      btn(ctx, 'butik', 4, 4, 60, 26, t('Butik'), { style: 'paper', font: SMALL, icon: ICONS.coin });
      if (offerOn()) {   // startpaketet gäller just nu: ett märke på Butik
        ctx.fillStyle = INK; ctx.fillRect(55, 1, 12, 10); ctx.fillStyle = '#d9433b'; ctx.fillRect(56, 2, 10, 8);
        ctx.fillStyle = '#fff8ec'; ctx.fillRect(60, 3, 2, 4); ctx.fillRect(60, 8, 2, 1);
      }
      btn(ctx, 'sett', 68, 4, 26, 26, '', { style: 'paper', icon: gearIcon() });
      btn(ctx, 'more', 4, 34, 90, 18, t('Fler spel'), { style: 'paper', font: SMALL });
      if (has) {
        const g = gift();
        // högra hörnet, så att neonskylten på taket står fri; sviten med lågan under knappen
        btn(ctx, 'gava', 298, 4, 80, 26, t('Dagens gåva'), { style: g.ready ? 'tomato' : 'paper', font: SMALL });
        if (g.ready && (tm * 2 | 0) % 2 === 0) { ctx.fillStyle = INK; ctx.fillRect(374, 2, 6, 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(375, 3, 4, 4); }   // pricken
        if (g.run > 0) { ctx.drawImage(flame(), 300, 34); txt(ctx, String(g.run), 309, 36, '#ffd23f', { font: BIG }); }
      }
      if (more) drawMore(ctx);
      if (gopen) drawGift(ctx);
      if (langs) drawLangs(ctx);
      if (vopen) drawVinter(ctx);
      if (sett) drawSett(ctx);
      drawFx(ctx);
    },
    click(r) {
      if (fx && r.id !== 'takegava' && r.id !== 'vgava') fx.t = Math.max(fx.t, FX_FLY);   // ett tryck låter mynten landa direkt
      if (sett) {
        if (r.id === 's_close') { sett = false; play('click'); }
        else if (r.id === 'ljud') { setMuted(!isMuted()); play('click'); }
        else if (r.id === 'musik') { setMusicOff(!isMusicOff()); play('click'); }
        else if (r.id === 'langs') { sett = false; langs = true; play('click'); }
        else if (r.id === 'gamecenter') { play('click'); G.st8?.('gamecenter'); gcShow('dashboard'); }
        else if (r.id === 'new') { if (confirmNew > 0) { play('click'); sett = false; G.newGame(); } else { confirmNew = 2.5; play('tap'); } }
        return;
      }
      if (r.id === 'sett') { sett = true; confirmNew = 0; play('click'); G.st8?.('installningar'); return; }
      if (vopen) {
        if (r.id === 'closevinter') { vopen = false; play('click'); }
        else if (r.id === 'vgava') {
          const n = taGava(G.save);
          if (n) { startFx(r, n); G.persist?.(); play('cash'); play('fanfare', { delay: 0.15 }); vMsgT = 2.5; G.st8?.('handelse_gava'); }
        }
        return;
      }
      if (r.id === 'vpass') { G.st8?.('vinterpass_tavla'); G.openShop?.('vinterpass'); return; }
      if (r.id === 'vinter') { vopen = true; play('click'); G.st8?.('handelse_oppnad'); return; }
      if (langs) {
        if (r.id === 'closelangs') { langs = false; play('click'); }
        else if (r.id.startsWith('lang:')) { const l = r.id.slice(5); play('click'); if (l !== LANG) { G.st8?.('sprak_' + l); setLang(l); } else langs = false; }
        return;
      }
      if (r.id === 'langs') { langs = true; play('click'); return; }
      if (gopen) {
        if (r.id === 'closegava') { gopen = false; got = null; play('click'); }
        else if (r.id === 'takegava') {
          const res = claim(G.save);
          if (res) { startFx(r, res.kr); got = res; gotT = 0; G.persist?.(); play('cash'); play('fanfare', { delay: 0.15 }); G.st8?.('gava_' + (res.card + 1)); if (res.run >= 3) G.st8?.('svit_' + res.run); }
        }
        return;
      }
      if (r.id === 'gava') { gopen = true; got = null; play('click'); G.st8?.('gava_oppnad'); return; }
      if (more) {
        if (r.id === 'closemore') { more = false; play('click'); }
        else if (r.id.startsWith('more:')) { play('click'); G.st8?.('fler_spel_oppnad'); try { window.open(r.data, '_blank'); } catch { /* ok */ } }
        else if (r.id.startsWith('moresida:')) { play('tap'); morePage = Math.max(0, morePage + Number(r.id.slice(9))); }
        else if (r.id === 'tipsa') {
          play('click'); G.st8?.('dela');
          delaSpelet(t('Stek burgare och driv ditt eget diner i Burger Tycoon!')).then((res) => { if (res === 'kopierad') { moreMsg = t('Länken till App Store är kopierad'); moreMsgT = 3; } });
        }
        return;
      }
      if (r.id === 'more') { openMore(); play('click'); G.st8?.('fler_spel'); return; }
      if (r.id === 'flerspelare') { play('click'); G.st8?.('flerspelare'); G.goto('flerspelare'); return; }
      if (r.id === 'ljud') { setMuted(!isMuted()); play('click'); return; }
      if (r.id === 'musik') { setMusicOff(!isMusicOff()); play('click'); return; }
      if (r.id === 'butik') { G.openShop?.('start'); return; }
      if (r.id === 'gamecenter') { play('click'); G.st8?.('gamecenter'); gcShow('dashboard'); return; }
      if (r.id === 'play') { play('click'); G.startGame(); }
      else if (r.id === 'new') {
        if (confirmNew > 0) { play('click'); G.newGame(); }
        else { confirmNew = 2.5; play('tap'); }
      }
    },
    key(code) { if (sett) { if (code === 'Escape') sett = false; return; } if (vopen) { if (code === 'Escape') vopen = false; return; } if (langs) { if (code === 'Escape') langs = false; return; } if (gopen) { if (code === 'Escape') gopen = false; return; } if (more) { if (code === 'Escape') more = false; return; } if (code === 'Enter' || code === 'Space') G.startGame(); },
    _debug: { fx: () => (fx ? { t: +fx.t.toFixed(2), amt: fx.amt, base: fx.base } : null), openSett() { sett = true; }, closeSett() { sett = false; }, openMore, moreList: () => moreList, dela: () => delaSpelet(t('Stek burgare och driv ditt eget diner i Burger Tycoon!')), closeMore() { more = false; }, openLangs() { langs = true; }, closeLangs() { langs = false; }, openVinter() { vopen = true; }, closeVinter() { vopen = false; }, vinter: () => ({ aktiv: vinter, open: vopen, snow: street._debug.flakes.length }), openGift() { gopen = true; got = null; }, closeGift() { gopen = false; }, muted: () => isMuted(), musicOff: () => isMusicOff() },
  };
}
