// STARTSKÄRMEN: kvällsgatan utanför dinern – randig markis, varmt sken från stekhällen, neonskylt med
// Benny Bun. Spela / Fortsätt, dagens gåva med sviten, butiken, Fler spel och språkval (svenska/engelska).
import { Pix, BIG, SMALL, ctxText, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { ui, btn, txt, tw, wrap, dim, chalkboard, card, ICONS, GOLD, INK, CHALK, CHALK_DIM, bennySprite, grid, gset, outlined, gCanvas } from '../ui.js';
import { burgerSprite, cached, friesBox } from '../burger-art.js';
import { gift, claim, CARDS, bonusPct } from '../gava.js';
import { drawPerson } from '../core/people.js';
import { COOK_LOOK } from './day.js';
import { play, isMuted, setMuted, music } from '../sound.js';
import { t, kr, LANG, setLang } from '../i18n.js';
import { VERSION } from '../config.js';

// «Fler spel från 8bitcat»: allt som är ute i App Store (samma lista som Santa Surfer, 2026-12-12), namnen i App
// Store på svenska och engelska och ikonerna i img/more/<id>.jpg (ligger i appen, så rutan fungerar utan nät).
// bara = visas bara på det språket.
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
  { id: '6841989640', sv: 'Momiji: Lär dig japanska', en: 'Momiji: Learn Japanese' },
  { id: '6840662887', sv: 'Strength Stretching', en: 'Strength Stretching' },
  { id: '6821125548', sv: 'Pixelskolan: Matte & läxor', bara: 'sv' },
  { id: '6842198520', sv: 'Elprisprognos: Elpris idag', bara: 'sv' },
];
// ikonerna förminskas en gång till 24×24 spelpixlar (mjukt), sedan förstoras de med heltal som allt annat
const ICON_PX = 24, iconCache = {};
function moreIcon(id) {
  if (iconCache[id] !== undefined) return iconCache[id];
  iconCache[id] = null;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = ICON_PX; c.height = ICON_PX;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, ICON_PX, ICON_PX);
    iconCache[id] = c;
  };
  img.onerror = () => { iconCache[id] = false; };
  img.src = `img/more/${id}.jpg`;
  return null;
}
const storeUrl = (id) => `https://apps.apple.com/app/id${id}?pt=129555837&ct=burgertycoon-flerspel&mt=8`;

function paintStreet() {
  return cached('start-gata', () => {
    const P = new Pix(384, 216);
    // kvällshimmel med dither och stjärnor
    for (let y = 0; y < 120; y++) for (let x = 0; x < 384; x++) {
      let c = mix(0x14183a, 0x6a3a6a, y / 120 + (bayer(x, y) - 0.5) * 0.12);
      if (hash(x, y, 3) > 0.993 && y < 80) c = hash(x, y, 4) < 0.5 ? 0xfff6d8 : 0xb8c8f0;
      P.px(x, y, c);
    }
    // stadssiluett bakom
    for (let x = 0; x < 384; x++) {
      const h = 40 + Math.round(hash(x >> 4, 0, 9) * 34);
      for (let y = 120 - h; y < 120; y++) {
        let c = 0x221a34;
        if (((x & 7) === 3 || (x & 7) === 4) && ((y & 7) === 2 || (y & 7) === 3) && hash(x >> 3, y >> 3, 11) < 0.3) c = 0xf0c060;
        P.px(x, y, c);
      }
    }
    // huset: tegelfasad
    for (let y = 40; y < 184; y++) for (let x = 40; x < 344; x++) {
      const row = ((y - 40) / 5) | 0, ly = (y - 40) % 5, off = row & 1 ? 6 : 0, lx = (x - 40 + off) % 12, bx = ((x - 40 + off) / 12) | 0;
      let c;
      if (ly === 4 || lx === 11) c = 0x4a3a40;
      else { c = [0x8e3a26, 0x7e3220, 0x9a4028, 0x6e2a1c][(hash(bx, row, 81) * 4) | 0]; if (ly === 0) c = mix(c, 0xffd0b0, 0.1); }
      c = mul(c, 0.62 + (y - 40) / 144 * 0.2);
      P.px(x, y, c);
    }
    P.rect(36, 36, 312, 5, 0x3a2a30); P.hl(36, 36, 312, 0x6a5a60);
    // fönstret (varmt ljus inifrån, en stekhäll med biffar och en disk)
    const wx = 70, wy = 104, ww = 150, wh = 64;
    for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) {
      let c = mix(0xffd890, 0xf0a050, (y - wy) / wh + (bayer(x, y) - 0.5) * 0.15);
      const g = Math.hypot((x - 110) / 40, (y - 140) / 26);
      if (g < 1) c = mix(c, 0xff8a3a, (1 - g) * 0.5);
      P.px(x, y, c);
    }
    P.rect(84, 140, 56, 14, 0x9aa4ae); P.hl(84, 140, 56, 0xdde3e9); P.rect(86, 136, 52, 4, 0x2a2a30);   // stekhällen
    for (let i = 0; i < 4; i++) { P.rect(89 + i * 12, 133, 9, 3, 0x6a3418); P.hl(89 + i * 12, 133, 9, 0x9a5a30); }  // biffarna
    P.rect(178, 128, 30, 18, 0xc0c6ce); P.rect(180, 130, 26, 10, 0x3a2a18); P.hl(180, 134, 26, 0xffcc40);           // frityren
    P.rect(70, 154, 150, 14, 0x6a4a3a); P.hl(70, 154, 150, 0x9a7a5a);    // disken
    P.box(wx - 2, wy - 2, ww + 4, wh + 4, 0x2a1a14); P.box(wx - 1, wy - 1, ww + 2, wh + 2, 0x5a3a2a);
    P.vl(wx + 75, wy, wh, 0x2a1a14);
    // dörren
    P.rect(240, 100, 44, 84, 0x3a2418); P.rect(244, 104, 36, 46, 0xf0b060); P.box(244, 104, 36, 46, 0x2a1a10); P.vl(262, 104, 46, 0x2a1a10);
    P.rect(274, 146, 3, 6, 0xd8b24a);
    // markisen, röd och vit
    for (let y = 84; y < 100; y++) for (let x = 56; x < 300; x++) {
      const k = (y - 84) / 16, sx = x + Math.round(k * 0);
      let c = ((sx - 56) / 12 | 0) & 1 ? 0xf4ece0 : 0xc8302a;
      c = mul(c, 0.72 + k * 0.3);
      P.px(x, y, c);
    }
    for (let x = 56; x < 300; x++) { const sc = ((x - 56) % 12) < 6 ? 2 : 0; for (let y = 100; y < 102 + sc; y++) P.px(x, y, (((x - 56) / 12 | 0) & 1 ? 0xd8d0c4 : 0x9a2420)); }
    // trottoaren och gatan
    for (let y = 184; y < 216; y++) for (let x = 0; x < 384; x++) {
      let c = y < 196 ? mix(0x5a5660, 0x4a4650, ((x >> 4) + (y > 190 ? 1 : 0)) & 1 ? 0.3 : 0) : mix(0x2a2a32, 0x24242c, hash(x, y, 5));
      if (y === 184) c = 0x8a8690; else if (y === 196) c = 0x9a96a0;
      if (y > 196 && hash(x, y, 7) < 0.02) c = 0x3a3a44;
      P.px(x, y, c);
    }
    // ljuspöl från fönstret på trottoaren
    P.ell(150, 190, 90, 8, 0xffc070, 0.22, 4);
    // gatlykta
    P.rect(352, 90, 3, 106, 0x2a2a32); P.rect(346, 84, 15, 6, 0x3a3a44); P.rect(348, 90, 11, 3, 0xfff0b0);
    P.ell(353, 120, 24, 40, 0xffe8a0, 0.12, 4);
    return P.flush();
  });
}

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
  music('kvall');
  let tm = 0, confirmNew = 0, more = false;
  function drawMore(ctx) {
    dim(ctx, 0.6);
    ui.add('moreblock', 0, 0, 384, 216);   // inget under rutan går att trycka på
    const x = 12, y = 10, w = 360, h = 198;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Fler spel från 8bitcat'), x + 10, y + 9, GOLD, { font: BIG });
    txt(ctx, t('Tryck på ett spel för att öppna App Store'), x + 10, y + 20, CHALK_DIM);
    btn(ctx, 'closemore', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    const list = MORE.filter((g) => !g.bara || g.bara === LANG);
    list.forEach((g, i) => {
      const col = i % 4, row = (i / 4) | 0, cx = x + 10 + col * 86, cy = y + 32 + row * 40;
      const id = 'more:' + g.id;
      ui.add(id, cx, cy, 82, 36, g.id);
      const d = ui.pressed === id ? 1 : 0;
      ctx.fillStyle = 'rgba(236,232,220,.07)'; ctx.fillRect(cx + d, cy + d, 82, 36);
      const ic = moreIcon(g.id);
      ctx.fillStyle = INK; ctx.fillRect(cx + 2 + d, cy + 5 + d, ICON_PX + 2, ICON_PX + 2);
      if (ic) ctx.drawImage(ic, cx + 3 + d, cy + 6 + d);
      const name = g[LANG] || g.en;
      wrap(name, 50).slice(0, 3).forEach((l, j) => txt(ctx, l, cx + 30 + d, cy + 6 + j * 8 + d, CHALK));
    });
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
  return {
    name: 'start',
    update(dt) { tm += dt; gotT += dt; if (confirmNew > 0) confirmNew -= dt; },
    draw(ctx) {
      ctx.drawImage(paintStreet(), 0, 0);
      // neonskylten: BURGER TYCOON (BIG i 3×, heltalsskala) – flimrar lite
      const flick = Math.sin(tm * 13) > 0.97 ? 0.4 : 1;
      const title = 'BURGER', w3 = tw(title, BIG) * 3;
      ctx.globalAlpha = flick;
      ctx.fillStyle = '#17151a'; ctx.fillRect(192 - (w3 >> 1) - 8, 46, w3 + 16, 33);
      txt(ctx, 'TYCOON  ·  FAST FOOD', 192, 49, '#8ad8ff', { align: 'center' });
      // skylten: BIG-typsnittet i exakt 3× (heltalsskala), skugga + neonrött
      ctxText(ctx, BIG, title, 192 - (w3 >> 1) + 1, 58, '#5a1014', 3);
      ctxText(ctx, BIG, title, 192 - (w3 >> 1), 57, '#ff5a4a', 3);
      ctx.globalAlpha = 1;
      const sp = burgerSprite(hero, 'D');
      ctx.drawImage(sp, 76 - (sp.width >> 1), 80 - sp.height + Math.round(Math.sin(tm * 2) * 1));   // skyltburgaren på fasaden, Benny till höger
      const bn = bennySprite();   // maskoten på markisen
      ctx.drawImage(bn, 300 - (bn.width >> 1), 82 - bn.height + (Math.sin(tm * 3) > 0.6 ? -1 : 0));
      drawPerson(ctx, 262, 183, COOK_LOOK, 'down', Math.sin(tm * 2) > 0.9 ? 4 : 0);
      // knapparna
      const has = G.hasSave();
      // knapparna står på trottoaren framför pizzerian, så att skyltfönstret syns helt
      btn(ctx, 'play', 64, 187, 132, 24, has ? t('Fortsätt') : t('Spela'), { style: 'tomato', font: BIG, icon: ICONS.arrow, sub: has ? t('Dag {0}', G.save?.day ?? 1) : null });
      if (has) btn(ctx, 'new', 204, 192, 84, 15, confirmNew > 0 ? t('Säker? Tryck igen') : t('Börja om'), { style: 'paper', font: SMALL });
      btn(ctx, 'lang:sv', 300, 200, 36, 13, 'SVENSKA', { style: 'paper', font: SMALL, sel: LANG === 'sv' });
      btn(ctx, 'lang:en', 340, 200, 38, 13, 'ENGLISH', { style: 'paper', font: SMALL, sel: LANG === 'en' });
      txt(ctx, VERSION, 6, 206, '#8a8690');
      btn(ctx, 'more', 6, 6, 58, 14, t('Fler spel'), { style: 'paper', font: SMALL });
      btn(ctx, 'ljud', 68, 6, 18, 14, '', { style: 'paper', icon: isMuted() ? ICONS.soundOff : ICONS.sound });
      btn(ctx, 'butik', 90, 6, 48, 14, t('Butik'), { style: 'paper', font: SMALL, icon: ICONS.coin });
      if (has) {
        const g = gift();
        btn(ctx, 'gava', 142, 6, 62, 14, t('Dagens gåva'), { style: g.ready ? 'tomato' : 'paper', font: SMALL });
        if (g.ready && (tm * 2 | 0) % 2 === 0) { ctx.fillStyle = INK; ctx.fillRect(200, 4, 6, 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(201, 5, 4, 4); }   // pricken
        if (g.run > 0) { ctx.drawImage(flame(), 210, 7); txt(ctx, String(g.run), 219, 9, '#ffd23f', { font: BIG }); }
      }
      if (more) drawMore(ctx);
      if (gopen) drawGift(ctx);
    },
    click(r) {
      if (gopen) {
        if (r.id === 'closegava') { gopen = false; got = null; play('click'); }
        else if (r.id === 'takegava') {
          const res = claim(G.save);
          if (res) { got = res; gotT = 0; G.persist?.(); play('cash'); play('fanfare', { delay: 0.15 }); G.st8?.('gava_' + (res.card + 1)); if (res.run >= 3) G.st8?.('svit_' + res.run); }
        }
        return;
      }
      if (r.id === 'gava') { gopen = true; got = null; play('click'); G.st8?.('gava_oppnad'); return; }
      if (more) {
        if (r.id === 'closemore') { more = false; play('click'); }
        else if (r.id.startsWith('more:')) { play('click'); G.st8?.('fler_spel_oppnad'); try { window.open(storeUrl(r.data), '_blank'); } catch { /* ok */ } }
        return;
      }
      if (r.id === 'more') { more = true; play('click'); G.st8?.('fler_spel'); return; }
      if (r.id === 'ljud') { setMuted(!isMuted()); play('click'); return; }
      if (r.id === 'butik') { G.openShop?.('start'); return; }
      if (r.id === 'play') { play('click'); G.startGame(); }
      else if (r.id === 'new') {
        if (confirmNew > 0) { play('click'); G.newGame(); }
        else { confirmNew = 2.5; play('tap'); }
      } else if (r.id.startsWith('lang:')) { const l = r.id.slice(5); if (l !== LANG) setLang(l); }
    },
    key(code) { if (gopen) { if (code === 'Escape') gopen = false; return; } if (more) { if (code === 'Escape') more = false; return; } if (code === 'Enter' || code === 'Space') G.startGame(); },
    _debug: { openMore() { more = true; }, closeMore() { more = false; }, openGift() { gopen = true; got = null; }, closeGift() { gopen = false; }, muted: () => isMuted() },
  };
}
