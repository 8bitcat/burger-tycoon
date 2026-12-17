// Burgarna, biffarna på hällen, pommesen, brickorna, påsarna och pratbubblorna – allt ritat i kod.
// En burgare ritas från sidan, lager för lager (underbröd → sås → sallad → tomat → biff → ost → bacon →
// övriga grönsaker → toppbröd). Samma funktion ritar den i alla storlekar, så designerns förhandsvisning är
// samma burgare som på skärbrädan, i bubblan, på brickan och på menyn.
// Grundfunktionerna (grid, outlined, gCanvas, cached …) är desamma som i Pixel Pizza – de är spelmotorn, inte utseendet.
import { SMALL, eachTextPixel, mix, mul, hash } from './core/floor-pix.js';

// ---------- rutnät ----------
export const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const grid = (w, h) => ({ w, h, d: new Array(w * h).fill(-1) });
export const gget = (G, x, y) => (x < 0 || y < 0 || x >= G.w || y >= G.h ? -1 : G.d[y * G.w + x]);
export function gset(G, x, y, c) { if (x >= 0 && y >= 0 && x < G.w && y < G.h) G.d[y * G.w + x] = c; }
export function gblit(G, S, ox, oy) { for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const v = S.d[y * S.w + x]; if (v !== -1) gset(G, x + ox, y + oy, v); } }
// mörk kontur runt allt som är ritat (1 px), som resten av spelets figurer
export function outlined(G, col = 0x1e1418) {
  const O = grid(G.w + 2, G.h + 2);
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    if (G.d[y * G.w + x] === -1) continue;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (gget(G, x + dx, y + dy) === -1) gset(O, x + 1 + dx, y + 1 + dy, col);
  }
  gblit(O, G, 1, 1);
  return O;
}
export function gCanvas(G) {
  const c = newCanvas(G.w, G.h), x = c.getContext('2d'), im = x.createImageData(G.w, G.h);
  for (let i = 0; i < G.d.length; i++) {
    const v = G.d[i]; if (v === -1) continue;
    im.data[i * 4] = (v >> 16) & 255; im.data[i * 4 + 1] = (v >> 8) & 255; im.data[i * 4 + 2] = v & 255; im.data[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}
export const inEll = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };
const SPR = new Map();
export function cached(key, make) { let c = SPR.get(key); if (!c) { c = make(); SPR.set(key, c); } return c; }

// ---------- färgerna ----------
// bröd: [ljus topp, bas, mörk kant, snittyta]
const BUN = {
  brod: [0xf4c070, 0xd8944a, 0x9a5a24, 0xf6e2b8],
  sesam: [0xf2bc6a, 0xd48e44, 0x965622, 0xf6e2b8],
  brioche: [0xf0a050, 0xc0661e, 0x7e3a10, 0xf8dcaa],
  pepparkaka: [0xc8763a, 0x9a4e22, 0x5e2a10, 0xe8b87a],
};
// biffar: [rå, blek, gyllene, bränd] × [ljus, bas, mörk]
const PATTY = {
  notbiff: [[0xe8909a, 0xd0646e, 0xa84650], [0xb8907e, 0x9a7262, 0x76564a], [0x9a5a34, 0x6e3a1e, 0x4a2412], [0x3a2a24, 0x241812, 0x140c08]],
  kyckling: [[0xf6dcc8, 0xecc4a8, 0xcca084], [0xf0d8a0, 0xe0bc78, 0xc09858], [0xf0b850, 0xd08a2a, 0x9a5a14], [0x5a3a1a, 0x3a2410, 0x22140a]],
  halloumi: [[0xfbf6e8, 0xf0e8d0, 0xd8ccb0], [0xf6eed2, 0xeadcb8, 0xd0c098], [0xf6e2b0, 0xe8c890, 0xa87a48], [0x6a5a40, 0x4a3e2a, 0x2a2218]],
  wagyu: [[0xf0a0a8, 0xd86e7a, 0xb04a58], [0xc09a8a, 0xa07a6a, 0x7e5c50], [0x8a4a2e, 0x5e2e18, 0x3e1a0c], [0x3a2a24, 0x241812, 0x140c08]],
};
const CHEESE = { cheddar: [0xffd060, 0xf4a828, 0xc87c14], gouda: [0xfff0a0, 0xf6d860, 0xc8a838], blamogel: [0xf4f6f0, 0xdce4e4, 0x7a96b8] };
const SAUCE = { ketchup: [0xf05040, 0xc82818], dressing: [0xffb890, 0xe88a60], bbq: [0x9a3a1e, 0x6a200e], chipotle: [0xffa060, 0xe06a28], tryffelmajo: [0xf6eed4, 0xd8c8a0], glogg: [0xb02848, 0x7a1430] };
// grönsaker och tillbehör: [ljus, bas, mörk]
const TOP = {
  sallad: [0xa8e870, 0x5cb83a, 0x2e7a24], tomat: [0xff7a6a, 0xe03a2a, 0xa01e18], rodlok: [0xf0d0f0, 0xb070b8, 0x7a3e86],
  gurka: [0xb8d870, 0x6a9a34, 0x3e6a1e], bacon: [0xf4a0a0, 0xc0443a, 0x7a2018], jalapeno: [0x8ad860, 0x3c9a30, 0x1e5e1a],
  stektlok: [0xf4cc70, 0xd09a3a, 0x8e5e1c], ananas: [0xfff07a, 0xf2c41e, 0xb88a10], karamell: [0xd89a50, 0xa0602a, 0x6a3a14],
};
export const ING_COL = { ...Object.fromEntries(Object.entries(TOP).map(([k, v]) => [k, v[1]])), ketchup: SAUCE.ketchup[1], dressing: SAUCE.dressing[1],
  bbq: SAUCE.bbq[1], chipotle: SAUCE.chipotle[1], tryffelmajo: SAUCE.tryffelmajo[1], cheddar: CHEESE.cheddar[1], gouda: CHEESE.gouda[1],
  blamogel: CHEESE.blamogel[1], brod: BUN.brod[1], sesam: BUN.sesam[1], brioche: BUN.brioche[1], pepparkaka: BUN.pepparkaka[1], glogg: SAUCE.glogg[1], notbiff: PATTY.notbiff[2][1],
  kyckling: PATTY.kyckling[2][1], halloumi: PATTY.halloumi[2][1], wagyu: PATTY.wagyu[2][1], potatis: 0xf6d040 };

// ---------- stekningen ----------
// En sida: 0 rå, 1 blek (för tidigt), 2 gyllene, 3 bränd. side = sekunder på hällen, ok/burn = fönstret.
export function sideState(t, ok, burn) { return t <= 0.15 ? 0 : t < ok ? 1 : t < burn ? 2 : 3; }
// Biffens samlade kvalitet: 2 = perfekt (båda sidorna gyllene), 3 = bränd, 1 = rå/blek
export function pattyQuality(p) {
  if (!p) return 0;
  const a = p.a ?? 2, b = p.b ?? 2;
  if (a === 3 || b === 3) return 3;
  if (a < 2 || b < 2) return 1;
  return 2;
}

// ---------- burgaren från sidan ----------
// storlekarna: W = brödets bredd, k = skala för lagrens höjd
export const SIZES = {
  D: { W: 46, k: 1 },      // designerns förhandsvisning
  L: { W: 22, k: 0.5 },    // på skärbrädan och i handen
  B: { W: 16, k: 0.36 },   // i pratbubblan
  T: { W: 13, k: 0.3 },    // på brickan / bordet
  M: { W: 9, k: 0.2 },     // på menytavlan
};
// lagrens grundhöjd (D-storleken)
const LH = { botBun: 6, sauce: 2, sallad: 3, tomat: 3, patty: 6, cheese: 2, bacon: 2, rodlok: 2, gurka: 2, jalapeno: 2, stektlok: 2, ananas: 3, karamell: 2, topBun: 12 };
const ORDER_BEFORE = ['sallad', 'tomat'];        // under biffen
const ORDER_AFTER = ['bacon', 'rodlok', 'gurka', 'jalapeno', 'stektlok', 'ananas', 'karamell'];   // ovanpå osten
const hOf = (key, k) => Math.max(1, Math.round(LH[key] * k));

// b = { bun, patty, pq: {a,b} | null (stekningen), cheese, sauce, tops, closed, hasPatty }
function layersOf(b) {
  const L = [];
  if (b.bun) L.push(['botBun']);
  if (b.sauce) L.push(['sauce', b.sauce]);
  for (const t of ORDER_BEFORE) if (b.tops.includes(t)) L.push([t]);
  if (b.patty && b.hasPatty !== false) L.push(['patty', b.patty, pattyQuality(b.pq)]);
  if (b.cheese) L.push(['cheese', b.cheese]);
  for (const t of ORDER_AFTER) if (b.tops.includes(t)) L.push([t]);
  if (b.closed) L.push(['topBun']);
  return L;
}
export function burgerGrid(b, S) {
  const { W, k } = S, L = layersOf(b);
  const tiny = k < 0.25;
  const hs = L.map(([key]) => hOf(key === 'patty' || key === 'cheese' || key === 'sauce' ? key : key, k) + (tiny && key !== 'botBun' && key !== 'topBun' && key !== 'patty' ? -1 : 0)).map((h) => Math.max(tiny ? 0 : 1, h));
  const over = Math.max(2, Math.round(W * 0.08));               // grönsaker och ost sticker ut lite på sidorna
  const GW = W + over * 2, GH = Math.max(1, hs.reduce((a, h) => a + h, 0)) + 1;
  const G = grid(GW, GH);
  const x0 = over;
  let y = GH;   // ritar nerifrån och upp
  L.forEach(([key, id, q], i) => {
    const h = hs[i]; if (h <= 0) return;
    y -= h;
    paintLayer(G, key, id, q, x0, y, W, h, k, b.bun);
  });
  return G;
}
function rowWidth(W, yy, h, kind) {
  // hur mycket kanten dras in: rundade bröd, raka biffar
  if (kind === 'topBun') { const f = (yy + 0.5) / h; const r = Math.sqrt(Math.max(0, 1 - (1 - f) * (1 - f))); return Math.round(W * (1 - r) / 2 * 0.95); }
  if (kind === 'botBun') return yy === h - 1 ? 1 : 0;
  return 0;
}
function paintLayer(G, key, id, q, x0, y0, W, h, k, bunId) {
  const seed = (x, yy, s) => hash(x, yy + y0, s);
  if (key === 'botBun' || key === 'topBun') {
    const C = BUN[bunId] || BUN.brod;
    for (let yy = 0; yy < h; yy++) {
      const ins = rowWidth(W, yy, h, key);
      for (let x = ins; x < W - ins; x++) {
        let c;
        if (key === 'botBun') c = yy === 0 ? C[3] : yy === h - 1 ? C[2] : C[1];
        else {
          const lx = (x - W * 0.3) / W, ly = yy / h;
          c = ly < 0.45 && lx < 0.1 && lx > -0.35 ? C[0] : yy === h - 1 ? C[3] : x === ins || x === W - ins - 1 ? C[2] : C[1];
          if (yy === h - 1 && h > 3) c = C[3];                     // snittytan under kupolen
          if (bunId === 'sesam' && yy < h - 1 && seed(x, yy, 31) < (k >= 0.5 ? 0.09 : 0.14) && x > ins && x < W - ins - 1) c = 0xfff6d8;
          if (bunId === 'pepparkaka' && yy === 1 && x > ins && x < W - ins - 1 && (x % 4 === 1 || x % 4 === 2)) c = 0xfff8ec;   // glasyrsicksack
          if (bunId === 'brioche' && ly < 0.3 && lx > -0.25 && lx < 0.05 && k >= 0.3) c = mix(C[0], 0xffffff, 0.3);   // blankt
        }
        gset(G, x0 + x, y0 + yy, c);
      }
    }
    return;
  }
  if (key === 'patty') {
    const P = (PATTY[id] || PATTY.notbiff)[q || 2];
    for (let yy = 0; yy < h; yy++) for (let x = -1; x < W + 1; x++) {
      if ((x < 0 || x >= W) && (yy === 0 || yy === h - 1)) continue;
      let c = yy === 0 ? P[0] : yy === h - 1 ? P[2] : P[1];
      if (yy > 0 && yy < h - 1 && seed(x, yy, 7) < 0.18) c = P[2];
      if (id === 'kyckling' && seed(x, yy, 9) < 0.25) c = P[0];   // panering
      if ((id === 'halloumi' || id === 'notbiff' || id === 'wagyu') && q === 2 && yy === 0 && k >= 0.5 && (x % 5) === 2) c = P[2];   // grillränder
      if (id === 'wagyu' && yy > 0 && seed(x, yy, 13) < 0.12) c = 0xf0d0c8;   // marmorering
      gset(G, x0 + x, y0 + yy, c);
    }
    return;
  }
  if (key === 'cheese') {
    const C = CHEESE[id] || CHEESE.cheddar;
    for (let x = -1; x < W + 1; x++) {
      gset(G, x0 + x, y0, C[0]);
      for (let yy = 1; yy < h; yy++) gset(G, x0 + x, y0 + yy, C[1]);
      if (id === 'blamogel' && seed(x, 0, 17) < 0.25) gset(G, x0 + x, y0 + Math.min(h - 1, 1), C[2]);
    }
    // smälta flikar som hänger över kanten
    const drip = Math.max(1, Math.round(3 * k));
    for (const fx of [-1, Math.round(W * 0.35), W]) for (let d = 0; d < drip; d++) gset(G, x0 + fx + (fx < 0 ? 0 : 0), y0 + h + d, C[d === drip - 1 ? 2 : 1]);
    return;
  }
  if (key === 'sauce') {
    const C = SAUCE[id] || SAUCE.ketchup;
    for (let x = 0; x < W; x++) for (let yy = 0; yy < h; yy++) gset(G, x0 + x, y0 + yy, yy === 0 ? C[0] : C[1]);
    // droppar vid kanterna
    if (k >= 0.3) { gset(G, x0 - 1, y0 + h - 1, C[1]); gset(G, x0 + W, y0 + h - 1, C[1]); if (k >= 0.5) gset(G, x0 + W, y0 + h, C[1]); }
    return;
  }
  const C = TOP[key];
  if (!C) return;
  for (let yy = 0; yy < h; yy++) for (let x = -2; x < W + 2; x++) {
    let c = -1;
    const edge = x < 0 || x >= W;
    switch (key) {
      case 'sallad': {   // vågig kant som sticker ut
        const wave = Math.sin(x * 1.3 + yy) > 0.2;
        if (edge) { if (yy === h - 1 && wave) c = C[1]; break; }
        c = yy === 0 ? (wave ? C[0] : -1) : yy === h - 1 ? C[2] : C[1];
        if (c === -1 && yy === 0) c = -1;
        break;
      }
      case 'tomat': if (!edge || (x === -1 || x === W)) c = yy === 0 ? C[0] : yy === h - 1 ? C[2] : ((x & 3) === 1 && h > 2 ? 0xffc0a0 : C[1]); break;
      case 'bacon': if (x >= -2 && x < W + 2) c = (Math.floor((x + yy * 2) / 3) & 1) ? C[1] : C[0]; if (yy === h - 1) c = C[2]; break;
      case 'ananas': if (!edge || x === -1) c = yy === 0 ? C[0] : yy === h - 1 ? C[2] : C[1]; break;
      case 'stektlok': case 'karamell': if (!edge && seed(x, yy, 21) < 0.85) c = seed(x, yy, 23) < 0.4 ? C[0] : seed(x, yy, 25) < 0.5 ? C[1] : C[2]; else if (x === -1 && yy === h - 1) c = C[1]; break;
      default: {   // ringar och skivor: rödlök, gurka, jalapeño – runda bitar bredvid varandra
        if (edge) break;
        const seg = Math.max(3, Math.round(W / 4)), lx = x % seg;
        c = lx === seg - 1 ? -1 : yy === 0 ? C[0] : yy === h - 1 ? C[2] : (lx === 0 || lx === seg - 2 ? C[1] : mix(C[1], C[0], 0.5));
      }
    }
    if (c !== -1) gset(G, x0 + x, y0 + yy, c);
  }
}
// en burgare (eller ett halvfärdigt bygge) → sprite med kontur
export const bgKey = (b) => `${b.bun || '-'}|${b.patty && b.hasPatty !== false ? b.patty + pattyQuality(b.pq) : '-'}|${b.cheese || '-'}|${b.sauce || '-'}|${[...b.tops].sort().join(',')}|${b.closed ? 1 : 0}`;
export function burgerSprite(b, size) { return cached(`bg${size}|${bgKey(b)}`, () => gCanvas(outlined(burgerGrid(b, SIZES[size])))); }
// en färdig, perfekt burgare efter ett recept
export const perfect = (r) => ({ bun: r.bun, patty: r.patty, pq: { a: 2, b: 2 }, cheese: r.cheese, sauce: r.sauce, tops: [...r.tops], closed: true });

// ---------- biffen på hällen (snett ovanifrån) ----------
// up = sidan som syns (0–3), down = sidan mot hällen (0–3); w×h = 14×6 (dubbelt så stor i designern)
export function pattyTop(id, up, down, big = false) {
  return cached(`hall|${id}|${up}|${down}|${big ? 1 : 0}`, () => {
    const rx = big ? 12 : 7, ry = big ? 5 : 3, G = grid(rx * 2, ry * 2 + 2);
    const U = (PATTY[id] || PATTY.notbiff)[up], D = (PATTY[id] || PATTY.notbiff)[down];
    for (let y = 0; y < ry * 2 + 2; y++) for (let x = 0; x < rx * 2; x++) {
      const top = inEll(x, y, rx, ry, rx, ry);
      const side = !top && y >= 1 && inEll(x, y - 2, rx, ry, rx, ry);
      if (!top && !side) continue;
      let c;
      if (side) c = y === ry * 2 + 1 ? D[2] : D[1];   // kanten visar sidan som steks
      else {
        const dy = (y + 0.5 - ry) / ry;
        c = dy < -0.4 ? U[0] : hash(x, y, 5) < 0.15 ? U[2] : U[1];
        if (id === 'kyckling' && hash(x, y, 9) < 0.25) c = U[0];
        if (up === 2 && id !== 'kyckling' && (x + y) % 4 === 0) c = U[2];   // grillränder
        if (id === 'wagyu' && up < 3 && hash(x, y, 13) < 0.1) c = 0xf0d0c8;
      }
      gset(G, x, y, c);
    }
    return gCanvas(outlined(G));
  });
}

// ---------- pommes ----------
// korgen: trådkorg med handtag; fries = 0 rå, 1 blek, 2 gyllene, 3 bränd, -1 tom
export function basketSprite(fries) {
  return cached('korg|' + fries, () => {
    const G = grid(16, 9);
    const F = [[0xfff4c8, 0xf0e0a0], [0xfff0a8, 0xf0d878], [0xffe070, 0xf0b828], [0x8a5a20, 0x5a3810]][Math.max(0, fries)];
    for (let y = 2; y < 9; y++) for (let x = 0; x < 12; x++) {
      const wire = y === 8 || x === 0 || x === 11 || ((x + y) % 3 === 0);
      gset(G, x, y, wire ? (y === 8 ? 0x6a7078 : 0xaeb6c0) : 0x4a4e56);
    }
    if (fries >= 0) for (let x = 1; x < 11; x++) { const top = 1 + ((hash(x, 0, 3) * 3) | 0); for (let y = top; y < 8; y++) if (y < 3 || ((x + y) % 3 !== 0)) gset(G, x, y, (x + y) & 1 ? F[0] : F[1]); }
    for (let x = 11; x < 16; x++) gset(G, x, 3, 0x2a2a30);   // handtaget
    gset(G, 15, 2, 0xc8302a); gset(G, 15, 3, 0xc8302a); gset(G, 14, 3, 0xc8302a);
    return gCanvas(outlined(G));
  });
}
// en portion i röd kartong
export function friesBox(small = false) {
  return cached('pommes|' + (small ? 1 : 0), () => {
    const w = small ? 5 : 7, h = small ? 6 : 8, G = grid(w, h);
    for (let x = 0; x < w; x++) {
      const top = (hash(x, 1, 7) * 2.5) | 0;
      for (let y = top; y < (small ? 3 : 4); y++) gset(G, x, y, (x + y) & 1 ? 0xffe070 : 0xf0b828);
    }
    for (let y = small ? 2 : 3; y < h; y++) for (let x = 0; x < w; x++) {
      const ins = y === h - 1 ? 1 : 0; if (x < ins || x >= w - ins) continue;
      gset(G, x, y, y === (small ? 2 : 3) ? 0xff5a4a : x === 0 ? 0xe03a2a : 0xc8281e);
    }
    if (!small) { gset(G, 3, 5, 0xffd040); gset(G, 2, 5, 0xffd040); gset(G, 4, 5, 0xffd040); }   // en liten gul båge på kartongen
    return gCanvas(outlined(G));
  });
}

// ---------- brickan (äter här) och påsen (ta med) ----------
export function traySprite(b, fries) {
  return cached(`bricka|${b ? bgKey(b) : '-'}|${fries ? 1 : 0}`, () => {
    const G = grid(26, 14);
    for (let y = 9; y < 14; y++) for (let x = 0; x < 26; x++) {
      const ins = y === 13 ? 1 : 0; if (x < ins || x >= 26 - ins) continue;
      gset(G, x, y, y === 9 ? 0xf06a5a : y === 13 ? 0x8a1e18 : y === 12 ? 0xb02a20 : 0xd8392c);
    }
    for (let x = 2; x < 24; x++) gset(G, x, 10, (x & 3) === 0 ? 0xf6efe0 : 0xfdf8ec);   // papper på brickan
    if (b) gblit(G, burgerGrid(b, SIZES.T), 1, 10 - burgerGrid(b, SIZES.T).h);
    if (fries) { const F = grid(7, 8); gblit(G, F, 0, 0); }
    const out = gCanvas(outlined(G));
    if (fries) { const ctx = out.getContext('2d'); ctx.drawImage(friesBox(), 18, 2); }
    return out;
  });
}
// kraftpappspåse med nummerlapp (ta med); pommes sticker upp om de är med
export function bagSprite(mark, fries) {
  return cached(`pase|${mark}|${fries ? 1 : 0}`, () => {
    const G = grid(14, 15);
    for (let y = 3; y < 15; y++) for (let x = 0; x < 14; x++) {
      let c = hash(x, y, 9) < 0.08 ? 0xc8945a : 0xd8a868;
      if (y === 3 || y === 4) c = (x & 1) ? 0xe8bc80 : 0xc8945a;   // vikt kant
      if (x === 0) c = 0xe8bc80; if (x === 13 || y === 14) c = 0x9a6a38;
      gset(G, x, y, c);
    }
    if (fries) for (let x = 3; x < 8; x++) for (let y = (hash(x, 2, 5) * 2) | 0; y < 3; y++) gset(G, x, y, (x + y) & 1 ? 0xffe070 : 0xf0b828);
    for (let y = 7; y < 13; y++) for (let x = 5; x < 12; x++) gset(G, x, y, y === 12 ? 0xd8d2c4 : 0xfdfaf2);
    eachTextPixel(SMALL, String(mark), 6, 7, 1, (px, py) => gset(G, px, py, 0x2a2a3a));
    // en liten röd biffstämpel
    gset(G, 2, 9, 0xc8302a); gset(G, 3, 9, 0xc8302a); gset(G, 2, 10, 0x6e3a1e); gset(G, 3, 10, 0x6e3a1e);
    return gCanvas(outlined(G));
  });
}
// burgaren på bordet (och det som blir kvar)
export function tableTray(b, fries, eaten) {
  return cached(`bord|${eaten ? 'x' : bgKey(b)}|${fries ? 1 : 0}`, () => {
    const G = grid(22, 9);
    for (let y = 6; y < 9; y++) for (let x = 0; x < 22; x++) gset(G, x, y, y === 6 ? 0xf06a5a : y === 8 ? 0x8a1e18 : 0xd8392c);
    if (!eaten) { const B = burgerGrid(b, SIZES.M); gblit(G, B, 2, 7 - B.h); }
    else for (const [x, y, c] of [[4, 5, 0xd8944a], [5, 5, 0xf6e2b8], [7, 6, 0xfdf8ec], [8, 6, 0xf0e8d8]]) gset(G, x, y, c);
    if (fries && !eaten) for (let x = 14; x < 19; x++) { gset(G, x, 3, 0xffe070); gset(G, x, 4, 0xc8281e); gset(G, x, 5, 0xc8281e); }
    return gCanvas(outlined(G));
  });
}

// ---------- ikoner ----------
export const ICON = {
  get tray() { return cached('ikon-bricka', () => { const G = grid(9, 4); for (let y = 0; y < 4; y++) for (let x = 0; x < 9; x++) gset(G, x, y, y === 0 ? 0xf06a5a : y === 3 ? 0x8a1e18 : 0xd8392c); return gCanvas(outlined(G)); }); },
  get bag() {
    return cached('ikon-pase', () => {
      const G = grid(7, 8);
      for (let y = 1; y < 8; y++) for (let x = 0; x < 7; x++) gset(G, x, y, y === 1 ? 0xe8bc80 : x === 6 || y === 7 ? 0x9a6a38 : 0xd8a868);
      gset(G, 3, 4, 0xfdfaf2); gset(G, 4, 4, 0xfdfaf2); gset(G, 3, 5, 0xfdfaf2); gset(G, 4, 5, 0xfdfaf2);
      return gCanvas(outlined(G));
    });
  },
  get fries() { return friesBox(true); },
  // större bricka och påse i gästens pratbubbla (rapporten 17 dec, a-bubblan): samma pixelstorlek, fler pixlar
  get bigTray() {
    return cached('ikon-bricka-stor', () => {
      const G = grid(14, 5);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 14; x++) gset(G, x, y, y === 0 ? 0xf06a5a : y === 4 ? 0x8a1e18 : (x === 1 || x === 12) && y === 2 ? 0x5a1010 : 0xd8392c);
      return gCanvas(outlined(G));
    });
  },
  get bigBag() {
    return cached('ikon-pase-stor', () => {
      const G = grid(10, 12);
      for (let y = 1; y < 12; y++) for (let x = 0; x < 10; x++) gset(G, x, y, y === 1 ? 0xe8bc80 : y === 2 ? 0xc89858 : x === 9 || y === 11 ? 0x9a6a38 : x === 0 ? 0xe8c890 : 0xd8a868);
      for (let y = 5; y < 9; y++) for (let x = 3; x < 7; x++) gset(G, x, y, (x === 3 || x === 6) && (y === 5 || y === 8) ? 0xd8a868 : 0xd9433b);
      gset(G, 4, 0, 0x9a6a38); gset(G, 5, 0, 0x9a6a38);
      return gCanvas(outlined(G));
    });
  },
};
// Råvarans ikon (11×8 med kontur) – i designern och hos grossisten
export function ingIcon(id) {
  return cached('ing|' + id, () => {
    const G = grid(11, 8);
    const put = (x, y, c) => gset(G, x, y, c);
    if (BUN[id]) {
      const C = BUN[id];
      for (let y = 1; y < 8; y++) for (let x = 0; x < 11; x++) {
        if (y < 6 && !inEll(x, y, 5.5, 5.5, 5.5, 4.8)) continue;
        let c = y >= 6 ? (y === 6 ? C[3] : C[2]) : y < 3 && x < 6 ? C[0] : C[1];
        if (id === 'sesam' && y < 5 && hash(x, y, 31) < 0.2) c = 0xfff6d8;
        if (id === 'pepparkaka' && y === 1 && (x % 3 === 1)) c = 0xfff8ec;
        put(x, y, c);
      }
    } else if (PATTY[id]) {
      const P = PATTY[id][2];
      for (let y = 2; y < 7; y++) for (let x = 0; x < 11; x++) if (inEll(x, y, 5.5, 4.5, 5.5, 2.6)) put(x, y, y === 2 || (y === 3 && x < 5) ? P[0] : y === 6 ? P[2] : (x + y) % 4 === 0 && id !== 'kyckling' ? P[2] : P[1]);
    } else if (CHEESE[id]) {
      const C = CHEESE[id];
      for (let y = 1; y < 7; y++) for (let x = 1; x < 10; x++) put(x, y, y === 1 ? C[0] : (id === 'blamogel' && hash(x, y, 3) < 0.2) || (id !== 'blamogel' && hash(x, y, 3) < 0.08) ? C[2] : C[1]);
      put(9, 7, C[1]); put(2, 7, C[2]);
    } else if (SAUCE[id]) {
      const C = SAUCE[id];   // tubflaska
      for (let y = 2; y < 8; y++) for (let x = 3; x < 8; x++) put(x, y, x === 3 ? C[0] : C[1]);
      put(5, 1, 0xf4f1ea); put(5, 0, 0xf4f1ea); put(4, 1, 0xf4f1ea); put(6, 1, 0xf4f1ea);
      for (let x = 4; x < 7; x++) put(x, 4, 0xfdfaf2);
    } else if (TOP[id]) {
      const C = TOP[id];
      for (let y = 2; y < 8; y++) for (let x = 0; x < 11; x++) {
        if (!inEll(x, y, 5.5, 5, 5.5, 3)) continue;
        let c = y < 4 ? C[0] : y > 6 ? C[2] : C[1];
        if (id === 'tomat' && y === 5 && (x & 2)) c = 0xffc0a0;
        if ((id === 'rodlok' || id === 'gurka' || id === 'jalapeno' || id === 'ananas') && inEll(x, y, 5.5, 5, 2, 1.2)) c = id === 'ananas' ? C[2] : C[0];
        if (id === 'bacon' && ((x + y) & 2)) c = C[0];
        put(x, y, c);
      }
    } else if (id === 'potatis') {
      for (let x = 1; x < 10; x++) for (let y = 1 + ((hash(x, 1, 3) * 2) | 0); y < 5; y++) put(x, y, (x + y) & 1 ? 0xffe070 : 0xf0b828);
      for (let y = 4; y < 8; y++) for (let x = 2; x < 9; x++) put(x, y, y === 4 ? 0xff5a4a : 0xc8281e);
    }
    return gCanvas(outlined(G));
  });
}
// Innehållet i en back på disken (10×5, ovanifrån) – room.js målar backarna, det här är det som ligger i dem
export function binArt(id) {
  return cached('back|' + id, () => {
    const G = grid(10, 5), base = ING_COL[id] ?? 0x888888;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 10; x++) {
      let c = mix(base, 0xffffff, hash(x, y, 3) < 0.3 ? 0.25 : 0);
      if (hash(x, y, 7) < 0.15) c = mul(base, 0.78);
      if (BUN[id]) { c = (x % 5 === 0 || y === 4) ? BUN[id][2] : y < 2 ? BUN[id][0] : BUN[id][1]; if (id === 'sesam' && hash(x, y, 31) < 0.15) c = 0xfff6d8; }
      if (PATTY[id]) c = (x % 5 === 4) ? 0xf4f1ea : y === 0 ? PATTY[id][0][0] : PATTY[id][0][1];   // råa biffar med papper emellan
      if (SAUCE[id]) c = y === 0 ? SAUCE[id][0] : SAUCE[id][1];
      if (id === 'sallad' && (x + y) % 3 === 0) c = TOP.sallad[0];
      if ((id === 'gurka' || id === 'rodlok' || id === 'jalapeno') && (x % 3 === 1 && y % 2 === 1)) c = TOP[id][0];
      gset(G, x, y, c);
    }
    return gCanvas(G);
  });
}

// Pratbubbla med rundade hörn och spets nedåt i (cx, tip). hot = gästen väntar på just det du håller i.
export function bubble(ctx, cx, tip, iw, ih, hot = false) {
  const w = iw + 2, h = ih + 2, x0 = cx - (w >> 1), y0 = tip - 2 - h;
  ctx.fillStyle = hot ? '#f2b630' : '#1e1418';
  ctx.fillRect(x0 + 1, y0, w - 2, h); ctx.fillRect(x0, y0 + 1, w, h - 2);
  ctx.fillRect(cx - 1, tip - 2, 3, 2); ctx.fillRect(cx, tip, 1, 1);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  ctx.fillRect(cx, tip - 2, 1, 2);
  ctx.fillStyle = '#dfe8ea'; ctx.fillRect(x0 + 1, y0 + h - 2, w - 2, 1);
  if (hot) { ctx.fillStyle = '#ffe07a'; ctx.fillRect(x0 + 1, y0 + 1, 1, h - 3); }
  return [x0 + 1, y0 + 1];
}
// Samma bubbla med spetsen åt höger (nedre raden).
export function bubbleSide(ctx, x0, y0, iw, ih, hot = false) {
  const w = iw + 2, h = ih + 2, ty = y0 + 10;
  ctx.fillStyle = hot ? '#f2b630' : '#1e1418';
  ctx.fillRect(x0 + 1, y0, w - 2, h); ctx.fillRect(x0, y0 + 1, w, h - 2);
  ctx.fillRect(x0 + w, ty - 1, 2, 3); ctx.fillRect(x0 + w + 2, ty, 1, 1);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  ctx.fillRect(x0 + w - 1, ty, 3, 1);
  ctx.fillStyle = '#dfe8ea'; ctx.fillRect(x0 + 1, y0 + h - 2, w - 2, 1);
  if (hot) { ctx.fillStyle = '#ffe07a'; ctx.fillRect(x0 + 1, y0 + 1, 1, h - 3); }
  return [x0 + 1, y0 + 1];
}
