// Pizzorna, tallrikarna, kartongerna, spaden och pratbubblorna.
// Pizzaritningen kommer från Pixelcity (D:\GamesProjects\snabbfilen\js\jobs\jobb-pizzeria.js:
// pizzaGrid, plateGrid, spadeSprite, boxGrid, bubble, bubbleSide, outlined …) och är utbyggd med
// tre såser (tomat, vit, BBQ), två ostar (mozzarella, cheddar), åtta pålägg (fyra nya: salami,
// oliver, paprika, lök) och en egen gräddningsgräns per pizza (elugnens ojämna värme).
// Samma funktion ritar pizzan i alla storlekar – designerns förhandsvisning är alltså samma
// sprite som på bänken, i bubblan och på bordet.
import { SMALL, eachTextPixel, mix, mul, css, hash } from './core/floor-pix.js';

export const T_OK = 4.5, T_BURN = 12;   // stenugnens fönster (jämn värme: 7,5 s gyllene – hinner servera en pizza medan nästa gräddas); elugnen varierar per pizza
// gräddningsgrad: 0 rå, 1 ljummen, 2 blek, 3 gyllene (klar), 4 bränd
export function stageOf(pz) {
  if (pz.st !== undefined) return pz.st;
  const b = pz.bake || 0, ok = pz.okT ?? T_OK, burn = pz.burnT ?? T_BURN;
  return b <= 0 ? 0 : b < ok * 0.5 ? 1 : b < ok ? 2 : b < burn ? 3 : 4;
}
const CRUST = [   // [ljus, mellan, mörk, fläck]
  [0xf8e8c8, 0xeacfa0, 0xc8a476, 0xc8a476],
  [0xf6e0b4, 0xe6c490, 0xc49c66, 0xbc9460],
  [0xf4d49c, 0xe0b474, 0xb88a50, 0xa87c48],
  [0xf6be66, 0xd68e3c, 0x9e5c26, 0x4a2a16],
  [0x7a4a2a, 0x54301c, 0x341c10, 0x1a0e08],
];
const SAUCE = {
  tomat: [[0xf46c4a, 0xe04830, 0xb42c20], [0xee6444, 0xd8422c, 0xac2a1e], [0xe45c3c, 0xd03e28, 0xa4281c], [0xdc5034, 0xc03424, 0x8e2218], [0x7a2a18, 0x5a1c10, 0x3a120a]],
  vit: [[0xfffaf0, 0xf4ead6, 0xdccbb0], [0xfff6e8, 0xf0e2c8, 0xd8c4a4], [0xfcf0dc, 0xecdcbc, 0xd4bc98], [0xf8e4c0, 0xe8cc9c, 0xc8a070], [0x8a6a48, 0x6a4c30, 0x4a321e]],
  bbq: [[0xc0583c, 0x9a3a24, 0x6e2416], [0xb85238, 0x923620, 0x682214], [0xb04c32, 0x8a321c, 0x601e12], [0xa04026, 0x7a2a16, 0x521a0e], [0x5a2212, 0x40180c, 0x2a0e06]],
};
const CHEESE = {   // [ljus, bas, gyllene, brun fläck]
  mozzarella: [[0xfffcf4, 0xf0e2c2, 0xf0e2c2, 0xf0e2c2], [0xfff8e6, 0xf6e8c6, 0xf0dcb0, 0xf0dcb0], [0xfff6dc, 0xfbeac2, 0xf4da9c, 0xeac88a], [0xfff8e4, 0xfbecc4, 0xf0c878, 0xb4723a], [0x9a6a3a, 0x7a4e28, 0x5a381c, 0x2a180c]],
  cheddar: [[0xffe8a0, 0xf8cc5c, 0xf8cc5c, 0xf8cc5c], [0xffe496, 0xf6c454, 0xf0b444, 0xf0b444], [0xffe08a, 0xf6bc48, 0xeca83a, 0xdc9430], [0xffd878, 0xf2a838, 0xd8882a, 0xa05a1a], [0x9a5a24, 0x7a4418, 0x5a3010, 0x2a1808]],
};
// bitarnas pixelmönster i tre storlekar (a = ljus, b = bas, c = mörk, w = vitt fett)
export const TOPS = [
  { id: 'skinka', pal: { a: 0xfaaabb, b: 0xe8708a, c: 0xa43e58 }, big: ['aab', 'bbc'], mid: ['ab', 'bc'], tiny: ['b'], bin: 0xc86a80 },
  { id: 'ananas', pal: { a: 0xfff4a0, b: 0xffd21e, c: 0xc07a0c }, big: ['ab.', 'bbc'], mid: ['ab', 'bc'], tiny: ['b'], bin: 0xd8a828 },
  { id: 'champinjoner', pal: { a: 0x8a6a4e, b: 0xd8c8b0, c: 0x523824 }, big: ['aba', '.c.'], mid: ['ba', 'c.'], tiny: ['a'], bin: 0x8a6e52 },
  { id: 'kebab', pal: { a: 0xb8703c, b: 0x7c3e1e, c: 0x4a220e }, big: ['ab.', '.bc'], mid: ['ab', '.c'], tiny: ['c'], bin: 0x5a2c14 },
  { id: 'salami', pal: { a: 0xf0706a, b: 0xc0302e, c: 0x801c1c, w: 0xfbe2d6 }, big: ['awb', 'bbc'], mid: ['ab', 'wc'], tiny: ['b'], bin: 0x9a2424 },
  { id: 'oliver', pal: { a: 0x7a6a8a, b: 0x2e2438, c: 0x18121e }, big: ['ab', 'bc'], mid: ['ab'], tiny: ['b'], bin: 0x4a3e52 },
  { id: 'paprika', pal: { a: 0x9ae86a, b: 0x3aa83a, c: 0x1e6a28 }, big: ['abb', '..c'], mid: ['ab', '.c'], tiny: ['b'], bin: 0x2e7a30 },
  { id: 'lok', pal: { a: 0xfaf0fa, b: 0xd8b0e0, c: 0x9a64a8 }, big: ['aba', 'c.c'], mid: ['ba', 'c.'], tiny: ['a'], bin: 0xb48ac0 },
  // gourmetpåläggen: tryffelspån (mörka flagor), nduja (röda klickar), ruccola (blad), fikon (halvor med kärnor)
  { id: 'tryffel', pal: { a: 0x8a7462, b: 0x4a382a, c: 0x221812 }, big: ['ab.', '.bc'], mid: ['ab', 'bc'], tiny: ['b'], bin: 0x3a2c22 },
  { id: 'nduja', pal: { a: 0xff8a52, b: 0xd8441e, c: 0x8a2010 }, big: ['.a.', 'bbc'], mid: ['ab', 'bc'], tiny: ['b'], bin: 0xb03418 },
  { id: 'rucola', pal: { a: 0x9ad860, b: 0x4c9a2a, c: 0x2a5e18 }, big: ['a.b', 'bbc'], mid: ['ab', 'c.'], tiny: ['b'], bin: 0x3c7a22 },
  { id: 'fikon', pal: { a: 0xf4a8b8, b: 0xa83a6a, c: 0x5a1a3c }, big: ['bab', '.c.'], mid: ['ab', 'c.'], tiny: ['b'], bin: 0x7a2a52 },
];
export const TOP_IX = Object.fromEntries(TOPS.map((tp, i) => [tp.id, i]));
export const SIZES = {
  D: { rx: 30, ry: 13, cw: 3, th: 3, k: 9, piece: 'big' },  // designerns förhandsvisning
  L: { rx: 15, ry: 6, cw: 2, th: 2, k: 4, piece: 'big' },   // på bänken
  C: { rx: 11, ry: 5, cw: 2, th: 1, k: 3, piece: 'big' },   // på spaden, tallriken, menykortet
  B: { rx: 9, ry: 6, cw: 1, th: 1, k: 3, piece: 'big' },    // i pratbubblan
  O: { rx: 9, ry: 3, cw: 1, th: 1, k: 2, piece: 'tiny' },   // inne i stenugnen
  E: { rx: 14, ry: 4, cw: 2, th: 1, k: 3, piece: 'mid' },   // bakom elugnens glas (bredare lucka)
  T: { rx: 7, ry: 3, cw: 1, th: 1, k: 2, piece: 'tiny' },   // på bordet
  M: { rx: 5, ry: 3, cw: 1, th: 0, k: 1, piece: 'tiny' },   // på menytavlan
};

// ---------- pixelrutnät (sprites byggs som rutnät, konturen läggs på sist) ----------
export const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const grid = (w, h) => ({ w, h, d: new Array(w * h).fill(-1) });
export const gget = (G, x, y) => (x < 0 || y < 0 || x >= G.w || y >= G.h ? -1 : G.d[y * G.w + x]);
export function gset(G, x, y, c) { if (x >= 0 && y >= 0 && x < G.w && y < G.h) G.d[y * G.w + x] = c; }
export function gblit(G, S, ox, oy) { for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const v = S.d[y * S.w + x]; if (v !== -1) gset(G, x + ox, y + oy, v); } }
// 1 px "sel-out"-kontur: mörkare ton av grannpixeln
export function outlined(G) {
  const O = grid(G.w + 2, G.h + 2);
  gblit(O, G, 1, 1);
  const src = O.d.slice();
  for (let y = 0; y < O.h; y++) for (let x = 0; x < O.w; x++) {
    if (src[y * O.w + x] !== -1) continue;
    for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= O.w || yy >= O.h || src[yy * O.w + xx] === -1) continue;
      O.d[y * O.w + x] = mix(mul(src[yy * O.w + xx], 0.42), 0x1c1418, 0.4);
      break;
    }
  }
  return O;
}
export function gCanvas(G) {
  const c = newCanvas(G.w, G.h), x2 = c.getContext('2d');
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    const v = G.d[y * G.w + x];
    if (v === -1) continue;
    x2.fillStyle = css(v); x2.fillRect(x, y, 1, 1);
  }
  return c;
}
export const inEll = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };

// Varje pålägg har en egen, fast ordning över spiralens platser. Påläggen tar sina platser i
// TOPS-ordning – lägger man till ett pålägg blir det färre bitar av de andra, men ingen bit hoppar.
const PERM = new Map();
function permFor(N, ti) {
  const key = N * 16 + ti;
  let p = PERM.get(key);
  if (!p) { p = [...Array(N).keys()].sort((a, b) => hash(a, ti, 77) - hash(b, ti, 77)); PERM.set(key, p); }
  return p;
}

// Pizzan som rutnät (utan kontur). Tjockleken (kanten) syns som mörkare rader nedtill.
export function pizzaGrid(pz, S) {
  const { rx, ry, cw, th } = S, W = rx * 2, H = ry * 2 + th, G = grid(W, H);
  const st = stageOf(pz), CR = CRUST[st];
  const inE = (x, y) => y < ry * 2 && inEll(x, y, rx, ry, rx, ry);
  const inI = (x, y) => inEll(x, y, rx, ry, rx - cw, Math.max(1, ry - 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (inE(x, y)) continue;
    for (let j = 1; j <= th; j++) if (y - j >= 0 && inE(x, y - j)) { gset(G, x, y, j === th ? mul(CR[2], 0.78) : CR[2]); break; }
  }
  const iry = Math.max(1, ry - 1);
  for (let y = 0; y < ry * 2; y++) for (let x = 0; x < W; x++) {
    if (!inE(x, y)) continue;
    const dx = (x + 0.5 - rx) / rx, dy = (y + 0.5 - ry) / ry;
    const lt = -dx * 0.5 - dy * 0.8;                      // ljuset faller uppifrån vänster
    let c;
    if (!inI(x, y)) {                                     // kanten
      c = lt > 0.3 ? CR[0] : lt < -0.45 ? CR[2] : CR[1];
      if (st >= 3 && hash(x, y, 71) < (st === 4 ? 0.4 : 0.14)) c = CR[3];
    } else {
      const di = Math.hypot((x + 0.5 - rx) / (rx - cw), (y + 0.5 - ry) / iry);
      if (!pz.sauce) {                                    // bara deg (mjölig)
        c = mix(CR[0], 0xfff6e0, st ? 0.1 : 0.35);
        if (lt < -0.4) c = mix(c, CR[1], 0.5);
        if (hash(x, y, 23) < 0.12) c = st ? CR[1] : 0xfffcf4;
      } else {
        const sp = SAUCE[pz.sauce][st];
        c = lt > 0.35 ? sp[0] : lt < -0.4 ? sp[2] : sp[1];
        if (hash(x, y, 17) < 0.1) c = sp[2];
        if (pz.sauce === 'bbq' && st >= 2 && hash(x >> 1, y, 19) < 0.08) c = mul(sp[0], 1.1);   // blank glasyr
      }
      if (pz.cheese) {
        const ch = CHEESE[pz.cheese][st];
        if (st <= 1) {                                    // riven ost: korta strimlor
          if (hash((x + (y & 1)) >> 1, y, 13) < (st ? 0.72 : 0.62)) c = (((x + (y & 1)) >> 1) + y) & 1 ? ch[0] : ch[1];
        } else if (di < 0.84 || rx <= 6) {                // smält – en tunn såsring syns innanför kanten
          c = lt > 0.35 ? ch[0] : lt < -0.45 ? ch[2] : ch[1];
          const h = hash(x, y, 31);
          if (h < (st === 4 ? 0.45 : st === 3 ? 0.07 : 0.02)) c = ch[3];
          else if (h > 0.94) c = ch[2];
        }
      }
    }
    gset(G, x, y, c);
  }
  // basilika på en färdig margherita (tomat + mozzarella utan pålägg)
  if (pz.sauce === 'tomat' && pz.cheese === 'mozzarella' && !pz.tops.length && st >= 2 && st < 4 && ry >= 3) {
    const leaves = ry >= 10 ? [[-9, -3], [6, -2], [-3, 4], [10, 3], [0, -5]] : ry >= 5 ? [[-3, -1], [2, 0], [-1, 2]] : [[-1, 0], [2, 0]];
    for (const [lx, ly] of leaves) { gset(G, rx + lx, ry + ly, 0x3a9a3a); gset(G, rx + lx + 1, ry + ly, 0x1e6a28); if (ry >= 5) gset(G, rx + lx, ry + ly - 1, 0x6ac85a); }
  }
  // påläggen på spiralens platser (se permFor). Varje bit får en liten skugga under sig.
  const N = S.k * 4, sel = TOPS.map((tp, i) => [tp, i]).filter(([tp]) => pz.tops.includes(tp.id));
  const tone = (c) => (st === 4 ? mix(c, 0x2a1810, 0.6) : st === 3 ? mul(c, 0.93) : c);
  const pieces = [];
  if (sel.length) {
    const total = Math.round(N * (sel.length === 1 ? 0.5 : sel.length === 2 ? 0.75 : 1));
    const per = Math.max(1, Math.floor(total / sel.length));
    const used = new Set();
    for (const [tp, ti] of sel) {
      let n = 0;
      for (const i of permFor(N, ti)) {
        if (n >= per) break;
        if (used.has(i)) continue;
        used.add(i); n++;
        const r = Math.sqrt((i + 0.6) / N) * 0.9, a = i * 2.39996 + 0.5;
        const cx = rx + Math.cos(a) * r * (rx - cw - 1), cy = ry + Math.sin(a) * r * Math.max(0.5, ry - 1.6);
        const pat = tp[S.piece], pw = pat[0].length, ph = pat.length;
        const x0 = Math.round(cx - pw / 2), y0 = Math.round(cy - ph / 2);
        for (let yy = 0; yy < ph; yy++) for (let xx = 0; xx < pw; xx++) {
          const ch = pat[yy][xx];
          if (ch !== '.' && inI(x0 + xx, y0 + yy)) pieces.push([x0 + xx, y0 + yy, tone(tp.pal[ch])]);
        }
      }
    }
  }
  const taken = new Set(pieces.map(([x, y]) => y * W + x));
  if (S.piece !== 'tiny') for (const [x, y] of pieces) if (!taken.has((y + 1) * W + x) && inI(x, y + 1)) { const u = gget(G, x, y + 1); if (u !== -1) gset(G, x, y + 1, mul(u, 0.7)); }
  for (const [x, y, c] of pieces) gset(G, x, y, c);
  // kebabsås: en vit sicksack över köttet
  if (pz.tops.includes('kebab')) {
    const L = rx - cw - 2, amp = Math.max(0, ry - 3);
    for (let x = rx - L; x < rx + L; x++) {
      const y = Math.round(ry - 0.5 + ((((x >> 1) & 1) ? 1 : -1) * amp) * 0.5);
      if (inI(x, y) && (S.piece !== 'tiny' || (x & 1))) gset(G, x, y, st === 4 ? 0x8a7a60 : 0xfff6e6);
    }
  }
  return G;
}
const SPR = new Map();
export function cached(key, make) { let c = SPR.get(key); if (!c) { c = make(); SPR.set(key, c); } return c; }
export const pzKey = (pz) => `${pz.sauce || '-'}${pz.cheese || '-'}|${[...pz.tops].sort().join(',')}|${stageOf(pz)}`;
export function pizzaSprite(pz, size) { return cached(`pz${size}|${pzKey(pz)}`, () => gCanvas(outlined(pizzaGrid(pz, SIZES[size])))); }
// en färdig, gyllene pizza efter ett recept
export const perfect = (r) => ({ sauce: r.sauce, cheese: r.cheese, tops: [...r.tops], st: 3 });

// tallrik (ovanifrån, snett): kant + fördjupning + tjocklek
export function plateGrid(rx, ry) {
  const G = grid(rx * 2, ry * 2 + 1);
  for (let y = 0; y < ry * 2 + 1; y++) for (let x = 0; x < rx * 2; x++) {
    const top = y < ry * 2 && inEll(x, y, rx, ry, rx, ry);
    if (!top) { if (y > 0 && inEll(x, y - 1, rx, ry, rx, ry)) gset(G, x, y, 0xaeb6c2); continue; }
    const well = inEll(x, y, rx, ry, rx - 2, ry - 1);
    const dx = (x + 0.5 - rx) / rx, dy = (y + 0.5 - ry) / ry;
    let c = well ? 0xeef1f4 : (dy < -0.2 || dx < -0.5 ? 0xffffff : 0xdfe4ea);
    if (!well && inEll(x, y, rx, ry, rx - 1, ry - 0.5) && dy > 0) c = 0xd6dce4;
    gset(G, x, y, c);
  }
  return G;
}
// spaden (träblad) med pizzan; gold = guldspaden ur Startpaketet (köp i appen, bara utseende)
export function spadeSprite(pz, gold = false) {
  return cached('spade|' + (gold ? 'g|' : '') + pzKey(pz), () => {
    const G = grid(26, 13);
    const C = gold ? [0xfff2a8, 0xc8901c, 0xe8b830, 0xf4c848, 0x8a5a10] : [0xf0cc90, 0xb88848, 0xd0a060, 0xdcae6c, 0x8a6030];
    for (let y = 0; y < 13; y++) for (let x = 0; x < 26; x++) {
      if (y < 12 && inEll(x, y, 13, 6, 13, 6)) { const l = (x - 13) / 13 + (y - 6) / 6; gset(G, x, y, l < -0.6 ? C[0] : l > 0.6 ? C[1] : hash(x, y, 5) < 0.2 ? C[2] : C[3]); }
      else if (y > 0 && inEll(x, y - 1, 13, 6, 13, 6)) gset(G, x, y, C[4]);
    }
    if (gold) for (const [x, y] of [[4, 3], [5, 2], [21, 9]]) gset(G, x, y, 0xffffff);   // glimtar
    gblit(G, pizzaGrid(pz, SIZES.C), 2, 0);
    return gCanvas(outlined(G));
  });
}
export function plateSprite(pz) {
  return cached('tallrik|' + pzKey(pz), () => {
    const G = plateGrid(14, 6);
    gblit(G, pizzaGrid(pz, SIZES.C), 3, 1);
    return gCanvas(outlined(G));
  });
}
// kartongen: lock (kraftpapp med tryck) + framkant, handskrivet nummer på en lapp
function boxGrid(mark) {
  const G = grid(24, 11);
  for (let y = 0; y < 11; y++) for (let x = 0; x < 24; x++) {
    let c;
    if (y === 0) c = 0xf0d49c;
    else if (y < 8) c = hash(x, y, 7) < 0.1 ? 0xd4a868 : x === 0 ? 0xe8c890 : 0xdcb478;
    else if (y === 8) c = 0xecca90;
    else c = y === 10 ? 0x8a6430 : 0xb88a4c;
    gset(G, x, y, c);
  }
  for (let y = 1; y < 8; y++) for (let x = 2; x < 11; x++) {
    const d = Math.hypot((x + 0.5 - 6.5) / 4.2, (y + 0.5 - 4.5) / 3.2);
    if (d > 0.72 && d <= 1) gset(G, x, y, 0xc8302a);
    else if (d <= 0.45) gset(G, x, y, 0xe05a3a);
  }
  for (let x = 1; x < 23; x += 2) gset(G, x, 9, 0xc8302a);
  for (let y = 1; y < 7; y++) for (let x = 14; x < 21; x++) gset(G, x, y, y === 6 ? 0xd8d2c4 : 0xfdfaf2);
  eachTextPixel(SMALL, mark, 16, 1, 1, (px, py) => gset(G, px, py, 0x2a2a3a));
  return G;
}
export function boxSprite(mark) { return cached('box|' + mark, () => gCanvas(outlined(boxGrid(String(mark))))); }
// pizzan på bordet (och kanterna som blir kvar)
export function tablePlate(pz, eaten) {
  return cached(`bord|${eaten ? 'x' : pzKey(pz)}`, () => {
    const G = plateGrid(9, 4);
    if (!eaten) gblit(G, pizzaGrid(pz, SIZES.T), 2, 1);
    else {
      const CR = CRUST[3];
      for (const [x, y, c] of [[4, 3, CR[1]], [5, 3, CR[0]], [6, 4, CR[2]], [11, 2, CR[1]], [12, 2, CR[0]], [13, 3, CR[2]], [9, 5, CR[1]], [10, 5, CR[2]], [7, 2, 0xc03424]]) gset(G, x, y, c);
      for (const [x, y, c] of [[13, 5, 0xf4f1ea], [14, 5, 0xdcd6ca], [14, 4, 0xffffff], [15, 5, 0xb8b0a0]]) gset(G, x, y, c);
    }
    return gCanvas(outlined(G));
  });
}
// små ikoner i pratbubblan: tallrik (äter här) och kartong (ta med)
export const ICON = {
  get plate() { return cached('ikon-tallrik', () => gCanvas(outlined(plateGrid(4, 2)))); },
  get box() {
    return cached('ikon-kartong', () => {
      const G = grid(8, 6);
      for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) gset(G, x, y, y === 0 ? 0xf0d49c : y < 4 ? 0xdcb478 : y === 4 ? 0xb88a4c : 0x8a6430);
      gset(G, 2, 2, 0xc8302a); gset(G, 3, 2, 0xc8302a); gset(G, 2, 1, 0xe05a3a); gset(G, 5, 2, 0xfdfaf2); gset(G, 6, 2, 0xfdfaf2);
      return gCanvas(outlined(G));
    });
  },
};
// Råvarans ikon (11×8 med kontur): en liten skål med innehållet – samma färger som backarna i köket
export function ingIcon(id) {
  return cached('ing|' + id, () => {
    const G = grid(11, 8);
    const ti = TOP_IX[id];
    const fill = (x, y) => {
      if (id === 'deg') return inEll(x, y, 5.5, 3.5, 4.6, 3) ? (y < 3 && x < 6 ? 0xfff6e6 : y > 4 ? 0xdcc49c : 0xf4e4c4) : -1;
      if (id === 'tomat' || id === 'vit' || id === 'bbq') { const sp = SAUCE[id][1]; return y < 2 ? -1 : y === 2 ? 0xd8dce0 : (y === 3 ? (x < 3 ? sp[0] : sp[1]) : (x < 2 ? 0xeef3f6 : x > 8 ? 0x6a747e : 0xaeb6c2)); }
      if (id === 'mozzarella' || id === 'cheddar') { const ch = CHEESE[id][0]; return y < 1 || x < 1 || x > 9 ? -1 : y > 5 ? 0xaeb6c2 : hash(x, y, 111) < 0.5 ? ch[0] : ch[1]; }
      if (ti !== undefined) {
        const tp = TOPS[ti]; if (y < 1 || x < 1 || x > 9) return -1;
        if (y > 5) return 0xaeb6c2;
        const pat = tp.big, pw = pat[0].length, ph = pat.length;
        const cx = Math.floor((x - 1) / (pw + 1)), cy = Math.floor((y - 1) / ph), ox = (x - 1) - cx * (pw + 1) - (cy & 1), oy = (y - 1) - cy * ph;
        const ch = ox >= 0 && ox < pw ? pat[oy]?.[ox] : '.';
        return ch && ch !== '.' ? tp.pal[ch] : tp.bin;
      }
      return -1;
    };
    for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++) { const c = fill(x, y); if (c !== -1) gset(G, x, y, c); }
    return gCanvas(outlined(G));
  });
}

// Pratbubbla med rundade hörn och spets nedåt i (cx, tip) – samma som i Pixelcitys burgarbar.
export function bubble(ctx, cx, tip, iw, ih, hot = false) {
  const w = iw + 2, h = ih + 2, x0 = cx - (w >> 1), y0 = tip - 2 - h;
  ctx.fillStyle = hot ? '#e8b230' : '#17151a';
  ctx.fillRect(x0 + 1, y0, w - 2, h); ctx.fillRect(x0, y0 + 1, w, h - 2);
  ctx.fillRect(cx - 1, tip - 2, 3, 2); ctx.fillRect(cx, tip, 1, 1);
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  ctx.fillRect(cx, tip - 2, 1, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 2, y0 + 1, w - 5, 1);
  ctx.fillStyle = '#d9d0bc'; ctx.fillRect(x0 + 1, y0 + h - 2, w - 2, 1);
  if (hot) { ctx.fillStyle = '#ffe07a'; ctx.fillRect(x0 + 1, y0 + 1, 1, h - 3); }
  return [x0 + 1, y0 + 1];
}
// Samma bubbla med spetsen åt höger (nedre raden: bubblan står vid sidan av kunden i brösthöjd).
export function bubbleSide(ctx, x0, y0, iw, ih, hot = false) {
  const w = iw + 2, h = ih + 2, ty = y0 + 10;
  ctx.fillStyle = hot ? '#e8b230' : '#17151a';
  ctx.fillRect(x0 + 1, y0, w - 2, h); ctx.fillRect(x0, y0 + 1, w, h - 2);
  ctx.fillRect(x0 + w, ty - 1, 2, 3); ctx.fillRect(x0 + w + 2, ty, 1, 1);
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  ctx.fillRect(x0 + w - 1, ty, 3, 1);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 2, y0 + 1, w - 5, 1);
  ctx.fillStyle = '#d9d0bc'; ctx.fillRect(x0 + 1, y0 + h - 2, w - 2, 1);
  if (hot) { ctx.fillStyle = '#ffe07a'; ctx.fillRect(x0 + 1, y0 + 1, 1, h - 3); }
  return [x0 + 1, y0 + 1];
}
