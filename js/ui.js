// Gränssnittet ritat i canvas, i spelets eget formspråk: griffeltavla med träram, receptlappar,
// rutig duk, tomatröda knappar och mjöligt trä. Allt i spelpixlar (384×216), pixeltypsnitten
// från floor-pix.js. Knapparna registrerar en träffyta per bildruta (begin → btn → hit).
import { Pix, SMALL, BIG, textW, ctxText, mix, mul, css, hash, bayer } from './core/floor-pix.js';
import { grid, gset, outlined, gCanvas, cached } from './pizza-art.js';

export const INK = '#17151a', PAPER = '#f1ebe0', PAPER2 = '#e3dac9';
export const TOMATO = '#c9323a', TOMATO_DK = '#7a1a22', BASIL = '#2f8f46', BASIL_HI = '#45b964', GOLD = '#ffd23f';
export const CHALK = '#ece8dc', CHALK_DIM = '#a8b0a4';

// ---------- text ----------
export function txt(ctx, s, x, y, color, { font = SMALL, align = 'left', shadow = null, bold = false } = {}) {
  s = String(s);
  const w = textW(font, s) + (bold ? 1 : 0);
  let x0 = align === 'center' ? x - (w >> 1) : align === 'right' ? x - w : x;
  x0 = Math.round(x0); y = Math.round(y);
  if (shadow) { ctxText(ctx, font, s, x0 + 1, y + 1, shadow); if (bold) ctxText(ctx, font, s, x0 + 2, y + 1, shadow); }
  ctxText(ctx, font, s, x0, y, color);
  if (bold) ctxText(ctx, font, s, x0 + 1, y, color);
  return w;
}
export const tw = (s, font = SMALL) => textW(font, String(s));
// radbrytning på ord
export function wrap(s, maxW, font = SMALL) {
  const out = [];
  let line = '';
  for (const w of String(s).split(/\s+/)) {
    const cand = line ? line + ' ' + w : w;
    if (textW(font, cand) <= maxW || !line) line = cand; else { out.push(line); line = w; }
  }
  if (line) out.push(line);
  return out;
}
// kortar en text med "..." så att den får plats
export function fit(s, maxW, font = SMALL) {
  s = String(s);
  if (textW(font, s) <= maxW) return s;
  while (s.length > 1 && textW(font, s + '..') > maxW) s = s.slice(0, -1);
  return s + '..';
}

// ---------- träffytor ----------
let regions = [], pressed = null;
export const ui = {
  begin() { regions = []; },
  add(id, x, y, w, h, data) { regions.push({ id, x, y, w, h, data }); },
  hit(px, py) {
    for (let i = regions.length - 1; i >= 0; i--) { const r = regions[i]; if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return r; }
    return null;
  },
  press(id) { pressed = id; },
  release() { pressed = null; },
  get pressed() { return pressed; },
  all() { return regions.slice(); },   // testerna letar upp knappar med id (tools/kop-test.mjs)
};

// ---------- ikoner (ASCII-kartor + palett, kontur på) ----------
function mapIcon(key, rows, pal, outline = true) {
  return cached('ui|' + key, () => {
    const G = grid(rows[0].length, rows.length);
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') gset(G, x, y, pal[r[x]]); });
    return gCanvas(outline ? outlined(G) : G);
  });
}
export const ICONS = {
  get coin() { return mapIcon('coin', ['.aab.', 'abbbc', 'abdbc', 'abbbc', '.bcc.'], { a: 0xfff0a0, b: 0xf0c040, c: 0xb8801c, d: 0xa8701a }); },
  get slice() { return mapIcon('slice', ['aaaaaa', 'bcbbcb', '.bbdb.', '.bbb..', '..bd..', '..b...'], { a: 0xd68e3c, b: 0xfbecc4, c: 0xc0302e, d: 0xe85a3a }); },
  get smile() { return mapIcon('smile', ['.aaa.', 'abaca', 'aaaaa', 'daaad', '.ddd.'], { a: 0xffd040, b: 0x3a2414, d: 0x3a2414 }); },
  get star() { return mapIcon('star', ['..a..', '..a..', 'aabaa', '.bbb.', '.b.b.'], { a: 0xffe060, b: 0xf0b020 }); },
  get starOff() { return mapIcon('star0', ['..a..', '..a..', 'aaaaa', '.aaa.', '.a.a.'], { a: 0x6a6458 }, false); },
  get lock() { return mapIcon('lock', ['.aaa.', 'a...a', 'a...a', 'bbbbb', 'bbcbb', 'bbcbb', 'bbbbb'], { a: 0xaeb6c2, b: 0xe8b230, c: 0x6a4a10 }); },
  get clock() { return mapIcon('clock', ['.aaa.', 'abcba', 'abcca', 'abbba', '.aaa.'], { a: 0x3e434b, b: 0xfdfaf2, c: 0x17151a }); },
  get check() { return mapIcon('check', ['....a', '...a.', 'a.a..', '.a...'], { a: 0x45b964 }); },
  get cross() { return mapIcon('cross', ['a...a', '.a.a.', '..a..', '.a.a.', 'a...a'], { a: 0xd9433b }); },
  get person() { return mapIcon('person', ['.aa.', '.aa.', 'bbbb', 'bbbb', '.cc.', '.cc.'], { a: 0xeec3a0, b: 0x3a7bd5, c: 0x2d3a5c }); },
  get dice() { return mapIcon('dice', ['aaaaa', 'abaaa', 'aabaa', 'aaaba', 'aaaaa'], { a: 0xfdfaf2, b: 0x17151a }); },
  get pen() { return mapIcon('pen', ['....ab', '...ab.', '..ab..', '.ab...', 'cb....'], { a: 0xe8b230, b: 0x8a6010, c: 0x17151a }); },
  get plus() { return mapIcon('plus', ['.a.', 'aaa', '.a.'], { a: 0xffffff }, false); },
  get minus() { return mapIcon('minus', ['aaa'], { a: 0xffffff }, false); },
  get arrow() { return mapIcon('arrow', ['a...', 'aa..', 'aaa.', 'aaaa', 'aaa.', 'aa..', 'a...'], { a: 0xffffff }, false); },
  // ljudknappen: mörk högtalare med ljudvågor, eller med ett rött kryss när ljudet är av
  get sound() { return mapIcon('snd', ['...a.....', '..aa..b..', 'aaaa.b..b', 'aaaa.b..b', '..aa..b..', '...a.....'], { a: 0x3a2414, b: 0x3a7bd5 }, false); },
  get soundOff() { return mapIcon('sndoff', ['...a.....', '..aa.c.c.', 'aaaa..c..', 'aaaa..c..', '..aa.c.c.', '...a.....'], { a: 0x3a2414, c: 0xd9433b }, false); },
  get speaker() { return mapIcon('spk', ['...a', '..aa', 'aaaa', 'aaaa', '..aa', '...a'], { a: 0xfdfaf2 }); },
};
// grupp-ikoner (barn, studenter, familjer, pensionärer): små figurer 7×8
export function groupIcon(gid) {
  const maps = {
    barn: [['..a..', '.aaa.', '.bbb.', '.bbb.', '.c.c.'], { a: 0xeec3a0, b: 0xf0b429, c: 0x3f5f8f }],
    studenter: [['.dd..', '.aa..', 'bbbe.', 'bbbe.', '.cc..', '.cc..'], { a: 0xe0a97f, b: 0x8e5bd1, c: 0x2b2b30, d: 0x3b2619, e: 0x46a35a }],
    familjer: [['.a...a.', '.a..aaa', 'bbb.bbb', 'bbb.bbb', '.c...c.', '.c.....'], { a: 0xeec3a0, b: 0xd9433b, c: 0x2d3a5c }],
    pensionarer: [['.dd..', '.aa..', 'bbb..', 'bbbe.', '.cc.e', '.cc.e'], { a: 0xf6d7bf, b: 0x5f7f99, c: 0x6f7c8a, d: 0xe6e2da, e: 0x8a6a40 }],
  };
  const [rows, pal] = maps[gid];
  return mapIcon('grp-' + gid, rows, pal);
}
export function stars(ctx, x, y, n, max = 5) {
  for (let i = 0; i < max; i++) ctx.drawImage(i < n ? ICONS.star : ICONS.starOff, x + i * 7, y);
  return max * 7;
}

// ---------- ytor ----------
// Griffeltavlan med träram (målas en gång per storlek)
export function chalkboard(w, h) {
  return cached(`tavla|${w}x${h}`, () => {
    const P = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fr = Math.min(x, y, w - 1 - x, h - 1 - y);
      let c;
      if (fr < 5) {                                          // träramen
        const v = mix(0x8a5a34, 0x6a4428, hash(x >> 2, y >> 1, 3) * 0.8);
        c = fr === 0 ? 0x2e1c10 : fr === 1 ? (x < y + 4 && y < h - 2 ? 0xb88450 : 0x5a3a22) : fr === 4 ? 0x3a2414 : v;
        if (fr === 1 && (x === 1 || y === 1)) c = 0xb88450;
        if (fr === 1 && (x === w - 2 || y === h - 2)) c = 0x4a2e1a;
      } else {                                               // skiffret med kritdamm
        c = mix(0x1e2a24, 0x26342c, hash(x, y, 5) * 0.8);
        if (hash(x >> 2, y >> 1, 9) < 0.05) c = 0x33423a;
        const sm = Math.sin(x * 0.045 + Math.sin(y * 0.07) * 2) * Math.sin(y * 0.05 + 1.3);
        if (sm > 0.55 && bayer(x, y) < (sm - 0.55) * 1.6) c = 0x3a4a42;    // utsuddade svep
        if (fr === 5) c = mul(c, 0.7);
      }
      P.px(x, y, c);
    }
    // kritlåda nedtill
    return P.flush();
  });
}
// Receptlapp: krämvitt papper, röd linje överst, svaga blå linjer, liten tejp
export function card(ctx, x, y, w, h, { tape = true, tint = 0xfbf6ea, line = true } = {}) {
  const key = `kort|${w}x${h}|${tint}|${line}`;
  const img = cached(key, () => {
    const P = new Pix(w, h);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      let c = mix(tint, 0xe8dcc4, hash(xx >> 1, yy >> 1, 41) * 0.35);
      if (line && yy > 9 && (yy - 9) % 8 === 0) c = mix(c, 0x9ab4d4, 0.5);
      if (line && yy === 8) c = 0xd8605a;
      if (xx === 0 || yy === 0) c = mix(c, 0xffffff, 0.5);
      if (xx === w - 1 || yy === h - 1) c = mul(c, 0.82);
      P.px(xx, yy, c);
    }
    return P.flush();
  });
  ctx.fillStyle = 'rgba(20,12,30,.3)'; ctx.fillRect(x + 2, y + 2, w, h);
  ctx.drawImage(img, x, y);
  if (tape) { ctx.fillStyle = 'rgba(240,232,200,.85)'; ctx.fillRect(x + (w >> 1) - 7, y - 2, 14, 5); ctx.fillStyle = 'rgba(200,190,160,.6)'; ctx.fillRect(x + (w >> 1) - 7, y + 2, 14, 1); }
}
// Rutig duk (rött och vitt, 4×4-rutor med vävstruktur)
export function cloth(w, h, a = 0xd8342a, b = 0xf8f4ec) {
  return cached(`duk|${w}x${h}|${a}`, () => {
    const P = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const cx = (x >> 3) & 1, cy = (y >> 3) & 1;
      let c = cx && cy ? a : cx || cy ? mix(a, b, 0.55) : b;
      if (((x + y) & 1) && hash(x, y, 7) < 0.4) c = mul(c, 0.94);
      if ((x & 7) === 0 || (y & 7) === 0) c = mul(c, 0.97);
      P.px(x, y, c);
    }
    return P.flush();
  });
}
// Mjöligt trä (bakbänken i designern)
export function woodBench(w, h) {
  return cached(`bank|${w}x${h}`, () => {
    const P = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const plank = (y / 12) | 0;
      let c = [0xd8b680, 0xe4c690, 0xdcbc86, 0xe8cc98][plank % 4];
      if (hash(x >> 2, y, 7 + plank) < 0.12) c = mul(c, 0.93);
      const grain = Math.sin(x * 0.08 + plank * 5 + Math.sin(x * 0.02 + plank) * 3);
      if (grain > 0.92) c = mul(c, 0.92);
      if (y % 12 === 11) c = mul(c, 0.78); else if (y % 12 === 0) c = mix(c, 0xfff0d0, 0.25);
      if ((x + plank * 53) % 97 === 0) c = mul(c, 0.86);
      if (hash(x, y, 101) < 0.05) c = hash(x, y, 103) < 0.5 ? 0xfbf8f0 : 0xf0e8d8;   // mjöl
      P.px(x, y, c);
    }
    return P.flush();
  });
}
// Tegelvägg bakom tavlan (kvällsmenyn)
export function brickWall(w, h, dim = 1) {
  return cached(`tegel|${w}x${h}|${dim}`, () => {
    const P = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const row = (y / 6) | 0, ly = y % 6, off = row & 1 ? 7 : 0, lx = (x + off) % 14, bx = ((x + off) / 14) | 0;
      let c;
      if (ly === 5 || lx === 13) c = 0x5a4a40;
      else { c = [0x8e3a26, 0x9a4028, 0x7e3220, 0xa84a30][(hash(bx, row, 81) * 4) | 0]; if (ly === 0) c = mix(c, 0xffd0b0, 0.12); if (lx === 12) c = mul(c, 0.85); }
      c = mul(c, dim * (0.94 + hash(x, y, 3) * 0.08));
      P.px(x, y, c);
    }
    return P.flush();
  });
}

// ---------- knappar ----------
// style: 'tomato' (röd, huvudval), 'basil' (grön, bekräfta), 'paper' (lapp), 'chalk' (krita på tavlan),
// 'ghost' (avstängd). Returnerar true om knappen ritades nedtryckt.
export function btn(ctx, id, x, y, w, h, label, { style = 'tomato', font = BIG, disabled = false, icon = null, data = null, sel = false, sub = null } = {}) {
  const down = ui.pressed === id && !disabled;
  if (!disabled || style === 'chalk') ui.add(id, x, y, w, h, data);
  else ui.add('__disabled', x, y, w, h, { id });
  const o = down ? 1 : 0;
  let face, edge, text, tshadow;
  if (style === 'tomato') { face = disabled ? '#8a7a78' : TOMATO; edge = disabled ? '#5a4e4c' : TOMATO_DK; text = '#fff8ec'; tshadow = disabled ? '#3a3230' : '#5a1014'; }
  else if (style === 'basil') { face = disabled ? '#7a8a7c' : BASIL; edge = disabled ? '#4a564c' : '#1d5a2c'; text = '#fff8ec'; tshadow = '#12381c'; }
  else if (style === 'paper') { face = sel ? '#ffe9a8' : disabled ? '#cfc7ba' : PAPER; edge = sel ? '#c8962a' : '#b8ac98'; text = disabled ? '#8a8478' : INK; tshadow = null; }
  else if (style === 'dark') { face = sel ? '#3a4a42' : '#26342c'; edge = '#0e1612'; text = sel ? GOLD : CHALK; tshadow = null; }
  if (style === 'chalk') {
    // kritad ram direkt på tavlan
    const col = disabled ? CHALK_DIM : sel ? GOLD : CHALK;
    ctx.fillStyle = col;
    for (let i = 0; i < w; i++) { if (hash(x + i, y, 5) > 0.15) ctx.fillRect(x + i + o, y + o, 1, 1); if (hash(x + i, y + h, 5) > 0.15) ctx.fillRect(x + i + o, y + h - 1 + o, 1, 1); }
    for (let j = 0; j < h; j++) { if (hash(x, y + j, 6) > 0.15) ctx.fillRect(x + o, y + j + o, 1, 1); if (hash(x + w, y + j, 6) > 0.15) ctx.fillRect(x + w - 1 + o, y + j + o, 1, 1); }
    if (sel) { ctx.fillStyle = 'rgba(255,210,63,.12)'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); }
    drawLabel(ctx, x + o, y + o, w, h, label, col, null, font, icon, sub);
    return down;
  }
  // hård skugga + ram + yta (pixelknapp)
  if (!down) { ctx.fillStyle = INK; ctx.fillRect(x + 2, y + 2, w, h); }
  ctx.fillStyle = INK; ctx.fillRect(x + o, y + o, w, h);
  ctx.fillStyle = edge; ctx.fillRect(x + 1 + o, y + 1 + o, w - 2, h - 2);
  ctx.fillStyle = face; ctx.fillRect(x + 1 + o, y + 1 + o, w - 2, h - 3);
  if (style === 'tomato' || style === 'basil') {   // ljus kant uppe/vänster
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x + 1 + o, y + 1 + o, w - 2, 1); ctx.fillRect(x + 1 + o, y + 1 + o, 1, h - 3);
  }
  if (disabled && style !== 'paper') { ctx.drawImage(ICONS.lock, x + w - 9 + o, y + 1 + o); }
  drawLabel(ctx, x + o, y + o - 1, w, h, label, text, tshadow, font, icon, sub);
  return down;
}
function drawLabel(ctx, x, y, w, h, label, color, shadow, font, icon, sub) {
  const iw = icon ? icon.width + 3 : 0;
  const lw = label ? tw(label, font) : 0;
  const fh = font === BIG ? 7 : 5;
  const totH = sub ? fh + 7 : fh;
  const ty = y + ((h - totH) >> 1) + (sub ? 0 : 0);
  let x0 = x + ((w - iw - lw) >> 1);
  if (icon) { ctx.drawImage(icon, x0, y + ((h - icon.height) >> 1)); x0 += iw; }
  if (label) txt(ctx, label, x0, ty, color, { font, shadow });
  if (sub) txt(ctx, sub, x + (w >> 1), ty + fh + 2, color, { font: SMALL, align: 'center' });
}
// Mätare (anställ-knappen m.fl.): ram, fyllning, kvartsstreck
export function meter(ctx, x, y, w, h, frac, { col = '#45b964', bg = '#2a2428', full = '#ffd23f' } = {}) {
  frac = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * frac);
  ctx.fillStyle = frac >= 1 ? full : col; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, y, fw, 1);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  for (let q = 1; q < 4; q++) ctx.fillRect(x + Math.round(w * q / 4), y, 1, h);
}
// halvmörk hinna över allt (bakom en dialog)
export function dim(ctx, a = 0.55) { ctx.fillStyle = `rgba(14,10,20,${a})`; ctx.fillRect(0, 0, 384, 216); }
export { css, SMALL, BIG };
