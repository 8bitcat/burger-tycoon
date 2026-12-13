// Lokalen, målad en gång per dag och lokalsteg (Pix → canvas, cachas).
// Steg 1 «Hålet i väggen»: fläckig linoleum, gulnat kakel, blinkande lysrör, gammal elugn.
// Steg 2 «Kvarterspizzerian»: skurade terrakottaplattor, majolikabård, stenugn, rutiga dukar.
// Mycket är lyft från Pixelcitys pizzeria (D:\GamesProjects\snabbfilen\js\jobs\jobb-pizzeria.js:
// paintOven, paintShelves, paintPeels, paintPass, paintTrash, paintIsland, kitchenWall, diningWall),
// flyttat till den här lokalens mått och utan möbelatlasen (borden och stolarna ritas här i kod).
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from './core/floor-pix.js';
import { pizzaSprite, perfect, TOPS, TOP_IX, inEll, grid, outlined } from './pizza-art.js';
import { t } from './i18n.js';

export const FW = 384, FH = 216;
export const HUD_H = 18;
export const WALL_B = 84;                 // där bakväggen möter golvet
export const KX1 = 264;                   // köksväggen slutar här (pelaren 264–275)
// stenugnen (steg 2): mosaikkupol som i Pixelcity, flyttad 11 px åt höger
export const OV = { cx: 132, rx: 49, ry: 40, by: 62, mx0: 110, mx1: 154, mTop: 42, mSpring: 50, base: 68, bot: 94 };
// elugnen (steg 1): plåtlåda med glaslucka
export const EL = { x0: 100, x1: 164, top: 36, door0: 47, door1: 70, bot: 76, legs: 92 };
export const PASS = { x0: 196, x1: 252, top: 68, front: 74, base: 92, plates: 210, boxes: 237 };
export const ISL = { x0: 18, x1: 262, top: 108, front: 124, base: 140 };
export const WS = { x: 140, y: 115 };     // degens plats på bänken (pizzans mitt)
export const STAND_Y = 121;               // där bagaren står bakom bänken
// sakerna på bänken, från vänster: jäslådan, tre såser, två ostar, åtta pålägg.
// Påläggsbackarna sätts varje morgon (setBench): menyns pålägg först, resten fylls med de vanliga.
// Utan gourmetköpet blir det alltid de åtta vanliga i samma ordning som förut.
const FIXED_BINS = [
  { id: 'deg', x: 37 },
  { id: 'tomat', x: 62 }, { id: 'vit', x: 74 }, { id: 'bbq', x: 86 },
  { id: 'mozzarella', x: 100 }, { id: 'cheddar', x: 114 },
];
export const BINS = [];
export function setBench(tops) {
  BINS.length = 0;
  BINS.push(...FIXED_BINS, ...tops.slice(0, 8).map((id, i) => ({ id, x: 168 + i * 12 })));
}
setBench(['skinka', 'ananas', 'champinjoner', 'kebab', 'salami', 'oliver', 'paprika', 'lok']);
export const AISLE_Y = 168;
// borden: övre raden i matsalen (bubbla ovanför), nedre raden under bänken (bubbla vid sidan)
export const TABLES_ALL = [{ x: 290, y: 146 }, { x: 342, y: 146 }, { x: 44, y: 208 }, { x: 128, y: 208 }]
  .map((tb, i) => ({ ...tb, i, sx: tb.x + 11, sy: tb.y - 8 }));
export const TAKE = [{ x: 296, y: 212 }, { x: 360, y: 212 }];   // TA MED-luckans kö
export const SIGN = { x: 244, y: 208 };
export const MENU = { x: 279, y: 24, w: 102, h: 52 };
// fler än fem pizzor (köpet «Fler menyplatser»): tätare rader och en lite längre tavla
const menuPitch = (menu) => (menu.length > 5 ? 6 : 8);
const menuH = (menu) => (menu.length > 5 ? 57 : MENU.h);

// ---------- väggarna ----------
const MAJ = ['BwyywB', 'wyooyw', 'yobboy', 'yobboy', 'wyooyw', 'BwyywB'];
const MAJ_PAL = { B: 0x24488e, b: 0x3a6cc0, w: 0xf6f0e0, y: 0xf0c040, o: 0xd87a28 };
function kitchenWall2(x, y) {                                // steg 2: puts, majolikabård, vitt kakel
  if (y < 36) { let c = mix(0xf2e6cc, 0xe2d2b2, (y - 22) / 14 + (bayer(x, y) - 0.5) * 0.25); if (hash(x >> 1, y >> 1, 11) < 0.05) c = mul(c, 0.94); return c; }
  if (y === 36 || y === 45) return 0xfaf6ec;
  if (y === 37 || y === 44) return 0x1e3a78;
  if (y < 44) { const ch = MAJ[y - 38][x % 6]; let c = MAJ_PAL[ch]; if (ch === 'w' && hash((x / 6) | 0, 0, 5) < 0.35) c = 0xeee4cc; return c; }
  if (y >= 82) return y === 82 ? 0x7a6a58 : 0x4a3e32;
  const ly = (y - 46) % 4, lx = x % 6, tx = (x / 6) | 0, ty = ((y - 46) / 4) | 0;
  if (lx === 5 || ly === 3) return 0xcdc6b6;
  let c = mix(0xfaf8f2, 0xe6e2d8, hash(tx, ty, 9) * 0.8);
  if (lx === 0 && ly === 0) c = 0xffffff; else if (ly === 2) c = mul(c, 0.97);
  return c;
}
function kitchenWall1(x, y) {                                // steg 1: gulnat kakel ända upp, spruckna plattor, fettfläckar
  if (y >= 82) return y === 82 ? 0x5a5650 : 0x3a3834;
  const ly = (y - 22) % 6, lx = x % 7, tx = (x / 7) | 0, ty = ((y - 22) / 6) | 0;
  if (lx === 6 || ly === 5) return hash(tx, ty, 4) < 0.3 ? 0x8a8064 : 0xa8a08a;     // smutsiga fogar
  let c = mix(0xe8e2c8, 0xd8d0b0, hash(tx, ty, 9) * 0.9);
  if (hash(tx, ty, 12) < 0.05) c = 0xbcc4b8;                 // en lagad platta i fel färg
  if (lx === 0 && ly === 0) c = mix(c, 0xffffff, 0.4); else if (ly === 4) c = mul(c, 0.95);
  const gr = Math.hypot((x - 140) / 60, (y - 40) / 22);       // fettånga ovanför ugnen
  if (gr < 1) c = mix(c, 0xb8a070, (1 - gr) * 0.35 * (bayer(x, y) < 0.7 ? 1 : 0.6));
  if (hash(tx, ty, 13) < 0.04 && ((lx + ly * 2 + tx) % 5 === 0 || lx === ly)) c = 0x6a6450;   // spricka
  return c;
}
function diningWall2(x, y) {                                 // steg 2: varm ockraputs, grön panel
  if (y < 74) { let c = mix(0xeab87c, 0xd89e60, (y - 22) / 52 + (bayer(x, y) - 0.5) * 0.22); const n = hash(x >> 1, y >> 1, 21); if (n < 0.06) c = mul(c, 0.93); else if (n > 0.96) c = mix(c, 0xfff0d8, 0.25); return c; }
  if (y === 74) return 0xf4dcae; if (y === 75) return 0xb07c44; if (y === 76) return 0x5a3818;
  if (y >= 82) return y === 82 ? 0x3a2418 : 0x2a180e;
  const lx = (x - KX1) % 23;
  if (lx === 0 || y === 81) return 0x1a3a28; if (lx === 1 || y === 77) return 0x4a8a60;
  return mix(0x2e6446, 0x285a3e, bayer(x, y));
}
function diningWall1(x, y) {                                 // steg 1: blekt randig tapet med fuktfläck, slitet trälist
  if (y >= 80) return y === 80 ? 0x8a7a60 : y >= 82 ? 0x3a3428 : 0x6a5a44;
  let c = ((x >> 2) & 1) ? 0xd8ccb0 : 0xcabd9e;
  c = mix(c, 0xb8a888, (y - 22) / 70 + (bayer(x, y) - 0.5) * 0.15);
  const st = Math.hypot((x - 360) / 20, (y - 30) / 14);       // fuktfläcken
  if (st < 1) c = mix(c, 0x9a8a60, (st > 0.85 ? 0.5 : 0.22));
  if (hash(x >> 1, y >> 1, 21) < 0.04) c = mul(c, 0.92);
  return c;
}

// ---------- golv ----------
function floor1(x, y) {                                      // fläckig grågrön linoleum i plattor
  const TW = 24, TH = 12, tx = (x / TW) | 0, ty = ((y - WALL_B) / TH) | 0, lx = x % TW, ly = (y - WALL_B) % TH;
  let c = ((tx + ty) & 1) ? 0x9aa08e : 0xa6aa96;
  c = mul(c, 0.95 + hash(tx, ty, 5) * 0.08);
  if (lx === 0 || ly === 0) c = mul(c, 0.8);
  const h = hash(x, y, 6);
  if (h < 0.03) c = mul(c, 0.86); else if (h > 0.985) c = mix(c, 0xffffff, 0.15);
  // fläckar (kaffe, tomatsås, sotiga skoavtryck) – i 2×2-block
  const s = hash(x >> 3, (y - WALL_B) >> 2, 44);
  if (s < 0.05 && hash(x >> 1, y >> 1, 45) < 0.7) c = mix(c, s < 0.02 ? 0x8a4a30 : 0x5a5444, 0.35);
  // nött gångstråk framför bänken och mot dörren
  if (y > 145 && y < 175 && bayer(x, y) < 0.35) c = mul(c, 0.93);
  return c;
}
function floor2(x, y) {                                      // skurade terrakottaplattor (Pixelcity)
  const TW = 16, TH = 10, ty = ((y - WALL_B) / TH) | 0, ly = (y - WALL_B) % TH, tx = (x / TW) | 0, lx = x % TW;
  if (lx === 0 || ly === 0) return 0x8e4c30;
  const v = hash(tx, ty, 5);
  let c = v < 0.3 ? 0xc86c42 : v < 0.6 ? 0xbe6440 : v < 0.92 ? 0xd07a4a : 0xa85a3a;
  c = mul(c, 0.95 + hash(x, y, 6) * 0.08);
  if (ly === 1 || lx === 1) c = mix(c, 0xffe2c4, 0.14);
  if (ly === TH - 1 || lx === TW - 1) c = mul(c, 0.9);
  if (hash(x, y, 8) < 0.012) c = mul(c, 0.8);
  return c;
}

export function paintRoom(stage, menu) {
  const P = new Pix(FW, FH);
  const s2 = stage >= 2;
  // taket/bjälken
  for (let x = 0; x < FW; x++) {
    if (s2) { P.px(x, 18, 0x8a5a34); P.px(x, 19, (x & 7) < 5 && hash(x >> 3, 0, 3) < 0.4 ? 0x5a3820 : 0x6a4428); P.px(x, 20, 0x5a3820); P.px(x, 21, 0x2e1c10); }
    else { P.px(x, 18, 0x8a8a84); P.px(x, 19, hash(x >> 2, 0, 3) < 0.2 ? 0x5a5a54 : 0x74746e); P.px(x, 20, 0x5a5a54); P.px(x, 21, 0x2a2a28); }
  }
  for (let y = 22; y < WALL_B; y++) for (let x = 0; x < FW; x++) P.px(x, y, x < KX1 ? (s2 ? kitchenWall2 : kitchenWall1)(x, y) : (s2 ? diningWall2 : diningWall1)(x, y));
  // pelaren mellan köket och matsalen
  for (let y = 22; y < WALL_B; y++) for (let x = KX1 - 1; x < KX1 + 11; x++) {
    const cap = y < 26 || y >= 78;
    if (!cap && (x === KX1 - 1 || x === KX1 + 10)) continue;
    const base = s2 ? [0xf2e8d0, 0xdccca8] : [0xc8c4b8, 0xa8a498];
    let c = x === KX1 - 1 || x === KX1 + 10 ? 0x6a5a48 : x === KX1 ? 0x7a6a58 : x === KX1 + 1 ? mix(base[0], 0xffffff, 0.4) : x >= KX1 + 8 ? mul(base[1], 0.85) : mix(base[0], base[1], (x - KX1 - 2) / 6);
    if (cap) { c = y === 22 || y === 78 ? mix(base[0], 0xffffff, 0.4) : y === 25 || y === 83 ? 0x6a5a48 : mix(base[0], base[1], (x - KX1) / 11); if (x === KX1 - 1 || x === KX1 + 10) c = 0x6a5a48; }
    if (!s2 && hash(x, y >> 2, 31) < 0.06) c = mul(c, 0.8);     // avskavd färg
    P.px(x, y, c);
  }
  for (let y = WALL_B; y < FH; y++) for (let x = 0; x < FW; x++) {
    let c = (s2 ? floor2 : floor1)(x, y);
    if (y < WALL_B + 4) c = mul(c, 0.72 + (y - WALL_B) * 0.07);
    P.px(x, y, c);
  }
  // skuggor på golvet (bänken, passet, ugnsfoten)
  P.darken(ISL.x0 + 2, ISL.base, ISL.x1 - ISL.x0, 1, 0.62); P.darken(ISL.x0 + 4, ISL.base + 1, ISL.x1 - ISL.x0 - 4, 1, 0.8);
  P.darken(PASS.x0, PASS.base, PASS.x1 - PASS.x0, 1, 0.7);
  paintShelves(P, s2);
  if (s2) { paintPeels(P); paintStoneOven(P); } else { paintFuseBox(P); paintElOven(P); }
  paintPass(P);
  paintTrash(P);
  paintDining(P, s2, menu);
  if (!s2) paintTubes(P);
  P.box(0, 0, FW, FH, 0x0e0d12);
  const cv = P.flush(), c2 = cv.getContext('2d');
  // pizzorna på menytavlan (samma sprites som i spelet)
  const pitch = menuPitch(menu);
  menu.forEach((p, i) => { const s = pizzaSprite(perfect(p), 'M'); c2.drawImage(s, MENU.x + 4, MENU.y + 12 + i * pitch - 2); });
  return cv;
}

// ---------- hyllorna till vänster ----------
function paintShelves(P, s2) {
  const board = (y) => {
    P.darken(2, y + 3, 49, 2, 0.84);
    if (s2) { P.hl(2, y, 49, 0xb88450); P.hl(2, y + 1, 49, 0x8a5a34); P.hl(2, y + 2, 49, 0x5a3a22); }
    else { P.hl(2, y, 49, 0xc4ccd4); P.hl(2, y + 1, 49, 0x8e98a4); P.hl(2, y + 2, 49, 0x5a646e); }   // plåthylla
    for (const bx of [6, 44]) { P.rect(bx, y + 3, 2, 1, 0x3a3a3e); P.px(bx, y + 4, 0x3a3a3e); }
  };
  board(34); board(52);
  const can = (x, y0 = 44, c = 0xc8302a) => {
    P.rect(x, y0, 6, 8, c); P.hl(x, y0, 6, 0xd8dce0); P.hl(x, y0 + 7, 6, 0x8e98a4); P.vl(x, y0 + 1, 6, mix(c, 0xffffff, 0.3)); P.vl(x + 5, y0 + 1, 6, mul(c, 0.6));
    P.rect(x + 1, y0 + 3, 4, 2, 0xf4f0e0); P.px(x + 2, y0 + 3, 0xd8302a); P.px(x + 3, y0 + 3, 0x3a8a3a);
  };
  const jar = (x, fill, lid) => {
    P.rect(x, 46, 5, 6, 0xd8e4e0); P.rect(x + 1, 47, 3, 4, fill); P.vl(x, 46, 6, 0xf4fbf8); P.vl(x + 4, 46, 6, 0x9aaaa8);
    P.rect(x, 45, 5, 1, lid); P.px(x, 45, mix(lid, 0xffffff, 0.4)); P.rect(x + 1, 49, 3, 1, 0xf4ecd8);
  };
  if (s2) {
    const fiasco = (x, cap) => {
      for (let y = 27; y < 34; y++) for (let i = 0; i < 7; i++) {
        if (!inEll(i, y - 27, 3.5, 3.5, 3.6, 3.6)) continue;
        let c = ((y + (i >> 1)) & 1) ? 0xd8b060 : 0xb88c40;
        if (i === 1 && y < 31) c = 0xf0d488; if (i >= 5) c = mul(c, 0.8);
        P.px(x + i, y, c);
      }
      P.rect(x + 2, 24, 3, 3, 0x2a6a3a); P.px(x + 2, 24, 0x6ab080); P.rect(x + 3, 21, 1, 3, 0x2a6a3a); P.px(x + 3, 22, 0x6ab080);
      P.rect(x + 2, 22, 3, 2, cap); P.px(x + 2, 22, mix(cap, 0xffffff, 0.35));
    };
    fiasco(3, 0xc8302a);
    P.rect(12, 25, 4, 9, 0x9aa832); P.vl(12, 25, 9, 0xd8e070); P.vl(15, 25, 9, 0x5a6a14); P.rect(13, 22, 2, 3, 0x9aa832); P.px(13, 22, 0xd8e070); P.rect(13, 21, 2, 1, 0x8a6a40);
    P.rect(12, 28, 4, 3, 0xf0e6cc); P.px(13, 29, 0x3a7a3a); P.px(14, 29, 0x3a7a3a);
    P.rect(18, 25, 4, 9, 0x1e4a2e); P.vl(18, 26, 7, 0x4a8a5a); P.rect(19, 22, 2, 3, 0x1e4a2e); P.rect(19, 21, 2, 1, 0x8a1a22);
    fiasco(23, 0x2a3a8a);
    P.rect(32, 27, 7, 7, 0xcfe0d8); P.rect(33, 28, 5, 5, 0x6a7a2a);
    for (const [ox, oy] of [[33, 28], [35, 29], [37, 28], [34, 31], [36, 31]]) P.px(ox, oy, 0x9aaa3a);
    P.vl(32, 27, 7, 0xf4fbf8); P.rect(32, 26, 7, 1, 0xd8a830); P.rect(33, 25, 5, 1, 0xf0c848);
    P.rect(41, 27, 3, 7, 0x2a1418); P.vl(41, 27, 6, 0x5a3a3e); P.rect(42, 24, 1, 3, 0x2a1418); P.px(42, 23, 0xd8a830);
    jar(3, 0x6a8a3a, 0xc8302a); jar(9, 0xc8402a, 0x2a2a2e); jar(15, 0xf4f4f0, 0x9aa4ae); jar(21, 0x3a3430, 0x2a6a3a);
    can(28); can(35);
    P.rect(43, 47, 7, 5, 0xc0643a); P.hl(42, 47, 9, 0xe08a5a); P.vl(49, 48, 4, 0x8a4428);
    for (const [bx, by, c] of [[43, 44, 0x3a8a3a], [45, 42, 0x5ab04a], [47, 43, 0x3a8a3a], [44, 45, 0x2a6a2a], [46, 44, 0x6ac85a], [48, 45, 0x2a6a2a], [46, 41, 0x5ab04a]]) { P.px(bx, by, c); P.px(bx + 1, by, mul(c, 0.8)); P.px(bx, by + 1, mul(c, 0.7)); }
  } else {
    // steg 1: konservburkar, en ketchupflaska, en trasig radio
    can(4, 26); can(11, 26, 0x3a6ac0); can(18, 26);
    P.rect(28, 24, 4, 10, 0xc8302a); P.vl(28, 24, 10, 0xe86050); P.rect(29, 21, 2, 3, 0xf0f0f0);
    P.rect(36, 27, 13, 7, 0x4a4a4e); P.hl(36, 27, 13, 0x6a6a70); P.rect(38, 29, 5, 3, 0x2a2a2e); P.px(45, 30, 0xc8c8c8); P.px(47, 30, 0xc8c8c8); P.line(46, 27, 49, 22, 0x8e98a4);
    jar(4, 0xf4f4f0, 0x9aa4ae); jar(10, 0xc8402a, 0x2a2a2e);
    can(20); can(27, 44, 0x3a6ac0);
    P.rect(36, 44, 12, 8, 0xd8b078); P.hl(36, 44, 12, 0xf0d098); P.vl(47, 45, 7, 0x9a7040); P.hl(38, 47, 8, 0xc8302a);   // kartong med tomater
  }
}
function paintPeels(P) {
  P.rect(52, 24, 21, 3, 0x6a4428); P.hl(52, 24, 21, 0x8a5a34); P.darken(52, 27, 21, 1, 0.8);
  P.vl(56, 27, 21, 0xd0a060); P.vl(57, 27, 21, 0x9a7040); P.px(56, 26, 0x3a3a3e);
  for (let y = 47; y < 64; y++) for (let x = 52; x < 62; x++) {
    if (y > 60 && (x - 52 < y - 60 || 61 - x < y - 60)) continue;
    let c = mix(0xe4b878, 0xc89858, (y - 47) / 16);
    if (x === 52 || y === 47) c = 0xf4d49c; else if (x === 61) c = 0xa07444;
    if (hash(x, y >> 1, 3) < 0.1) c = mul(c, 0.9);
    P.px(x, y, c);
  }
  P.hl(53, 63, 8, 0x6a4424); P.vl(62, 48, 13, 0x6a4424); P.darken(62, 48, 2, 15, 0.86);
  P.vl(67, 27, 26, 0x9aa4ae); P.vl(68, 27, 26, 0x5a646e); P.px(67, 26, 0x3a3a3e);
  for (let y = 52; y < 65; y++) for (let x = 61; x < 74; x++) {
    const d = Math.hypot(x + 0.5 - 67.5, (y + 0.5 - 58.5) * 1.05);
    if (d > 6) continue;
    let c = d > 5.2 ? 0x5a646e : (x + y < 124 ? 0xe2e8ee : 0xb4bec8);
    if (d < 5 && ((x + y) & 1) === 0 && ((x - y) & 3) === 0) c = 0x6a747e;
    P.px(x, y, c);
  }
}
// steg 1: proppskåp och en gammal almanacka där spadarna hänger i steg 2
function paintFuseBox(P) {
  P.rect(56, 30, 16, 20, 0x8e98a4); P.box(56, 30, 16, 20, 0x3e434b); P.hl(57, 31, 14, 0xc4ccd4);
  for (let i = 0; i < 4; i++) { P.rect(59 + i * 3, 36, 2, 4, 0x2a2a2e); P.px(59 + i * 3, 36, i === 2 ? 0xd8302a : 0xe8e8e8); }
  P.rect(59, 43, 10, 3, 0xf0e8c8); P.hl(60, 44, 7, 0x8a8478);
  P.line(64, 50, 66, 82, 0x2a2a2e);                              // kabel ner längs väggen
  P.rect(58, 56, 14, 18, 0xf4f0e4); P.hl(58, 56, 14, 0xc8302a); P.hl(58, 57, 14, 0xc8302a); P.darken(72, 57, 1, 18, 0.8);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) P.px(60 + c * 3, 60 + r * 3, r === 1 && c === 2 ? 0xc8302a : 0x8a8478);
}

// ---------- elugnen (steg 1) ----------
function paintElOven(P) {
  const { x0, x1, top, door0, door1, bot, legs } = EL;
  // stativet: plåtbord med ben
  P.rect(x0 + 2, bot, x1 - x0 - 4, 2, 0x8e98a4); P.hl(x0 + 2, bot, x1 - x0 - 4, 0xc4ccd4);
  for (const lx of [x0 + 4, x1 - 7]) { P.rect(lx, bot + 2, 3, legs - bot - 2, 0x6a747e); P.vl(lx, bot + 2, legs - bot - 2, 0xaeb6c2); }
  P.hl(x0 + 6, bot + 10, x1 - x0 - 12, 0x6a747e);
  P.rect(x0 + 10, bot + 4, 18, 6, 0x6a4a2a); P.hl(x0 + 10, bot + 4, 18, 0x9a7040);   // en låda med kartonger under
  P.darken(x0 + 2, legs, x1 - x0 - 2, 2, 0.7);
  // lådan
  for (let y = top; y < bot; y++) for (let x = x0; x < x1; x++) {
    const k = (x - x0) / (x1 - x0);
    let c = k < 0.06 ? 0xd8dee4 : k > 0.94 ? 0x6a747e : mix(0xc4ccd4, 0x9aa4ae, k + (hash(x >> 3, y, 3) - 0.5) * 0.1);
    if (y === top) c = 0xeef3f6; else if (y === bot - 1) c = 0x4a525c;
    if (hash(x >> 1, y >> 1, 77) < 0.03) c = 0x8a6a4a;                 // rostprickar
    if (y > door1 && hash(x, y, 79) < 0.08) c = mul(c, 0.86);
    P.px(x, y, c);
  }
  P.box(x0, top, x1 - x0, bot - top, 0x3e434b);
  // kontrollpanelen överst: två rattar, en röd lampa, en lapp med tejp
  P.rect(x0 + 4, top + 3, x1 - x0 - 8, 7, 0x3a3e46); P.hl(x0 + 4, top + 3, x1 - x0 - 8, 0x5a5e66);
  for (const dx of [x0 + 10, x0 + 22]) { P.ell(dx + 0.5, top + 6.5, 2.6, 2.6, 0xe8e8e8, 1, 2); P.px(dx, top + 5, 0x2a2a2e); P.px(dx + 1, top + 6, 0x2a2a2e); }
  P.rect(x0 + 30, top + 5, 2, 2, 0xff4a3a); P.px(x0 + 30, top + 5, 0xffb0a0);
  text(P, SMALL, 'ELEKTRO', x0 + 36, top + 4, 0x9aa4ae);
  P.rect(x1 - 18, top - 4, 12, 7, 0xfff6c8); P.hl(x1 - 18, top - 4, 12, 0xffffff); P.line(x1 - 16, top - 2, x1 - 9, top - 2, 0x3a6ac0); P.line(x1 - 16, top, x1 - 11, top, 0x3a6ac0);   // gul lapp
  // luckan med glasfönster (insidan ritas levande i dagen)
  P.rect(x0 + 3, door0, x1 - x0 - 6, door1 - door0, 0x5a646e); P.box(x0 + 3, door0, x1 - x0 - 6, door1 - door0, 0x2a2d33);
  P.hl(x0 + 4, door0 + 1, x1 - x0 - 8, 0xaeb6c2);
  P.rect(x0 + 7, door0 + 3, x1 - x0 - 14, 15, 0x1a1210);           // glaset (mörkt, insidan ritas ovanpå)
  P.hl(x0 + 7, door0 + 3, x1 - x0 - 14, 0x0a0806);
  // handtaget
  P.rect(x0 + 10, door1 - 4, x1 - x0 - 20, 2, 0xeef3f6); P.hl(x0 + 10, door1 - 3, x1 - x0 - 20, 0x6a747e);
  P.px(x0 + 9, door1 - 4, 0x3e434b); P.px(x1 - 11, door1 - 4, 0x3e434b);
}
// glaset i elugnen (för klippning av det som ritas inne i ugnen)
export const EL_GLASS = { x0: EL.x0 + 7, y0: EL.door0 + 3, x1: EL.x1 - 7, y1: EL.door0 + 18 };

// ---------- stenugnen (steg 2) ----------
export function archTop(x) {
  const dx = (x + 0.5 - OV.cx) / 22;
  return Math.abs(dx) >= 1 ? OV.mSpring : Math.ceil(OV.mSpring - 8 * Math.sqrt(1 - dx * dx));
}
const inMouth = (x, y) => x >= OV.mx0 && x < OV.mx1 && y >= OV.mTop && y < OV.by && y >= archTop(x);
function paintStoneOven(P) {
  const { cx, rx, ry, by } = OV;
  P.darken(cx - 45, OV.bot, 90, 1, 0.7);
  const inDome = (x, y) => y < by && inEll(x, y, cx, by, rx, ry);
  for (let y = by - ry; y < by; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
    if (!inDome(x, y)) continue;
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - by) / ry, d = Math.hypot(dx, dy);
    const v = hash(x >> 1, y >> 1, 41);
    let c = [0xa8442c, 0x9a3c28, 0xb44c32, 0x8e3624][(v * 4) | 0];
    const l = -dx * 0.6 - dy * 0.55;
    c = mul(c, l > 0.5 ? 1.18 : l > 0.15 ? 1.02 : l > -0.25 ? 0.88 : 0.74);
    if ((x & 1) && (y & 1)) c = mul(c, 0.86);
    if (d > 0.93) c = mul(c, 0.72);
    if (d > 0.55 && d < 0.6) c = hash(x >> 1, 0, 43) < 0.5 ? 0xe0b048 : 0xc8943a;
    P.px(x, y, c);
  }
  for (let y = by - ry - 1; y < by; y++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
    if (!inDome(x, y) && (inDome(x + 1, y) || inDome(x - 1, y) || inDome(x, y + 1))) P.px(x, y, 0x3a1810);
  }
  for (let y = 22; y < 29; y++) for (let x = cx - 5; x < cx + 6; x++) {
    const k = x - (cx - 5);
    let c = k === 0 || k === 10 ? 0x5a2a12 : k === 2 ? 0xf0b070 : k < 4 ? 0xd88a4a : k < 8 ? 0xb8683a : 0x8a4a24;
    if (y === 24 || y === 27) c = mul(c, 0.72);
    P.px(x, y, c);
  }
  for (let x = cx - 7; x < cx + 8; x++) { P.px(x, 29, x === cx - 7 || x === cx + 7 ? 0x5a2a12 : x < cx - 3 ? 0xf0b070 : 0xb8683a); P.px(x, 30, 0x5a2a12); }
  const nm = 'PIZZA', nw = textW(SMALL, nm);
  text(P, SMALL, nm, cx - (nw >> 1), 33, 0x4a1a10);
  text(P, SMALL, nm, cx - (nw >> 1), 32, 0xfaf2e0);
  const inArch = (x, y, g) => x >= OV.mx0 - g && x < OV.mx1 + g && y < by && (y >= OV.mSpring || inEll(x, y, cx, OV.mSpring, 22 + g, 8 + g));
  for (let y = OV.mTop - 5; y < by; y++) for (let x = OV.mx0 - 5; x < OV.mx1 + 5; x++) {
    if (inMouth(x, y)) continue;
    if (inArch(x, y, 3)) {
      const seg = y < OV.mSpring ? Math.floor((Math.atan2(y + 0.5 - OV.mSpring, x + 0.5 - cx) + Math.PI) / (Math.PI / 9)) : 20 + ((y - OV.mSpring) >> 2) + (x < cx ? 0 : 7);
      let c = seg & 1 ? 0xe6d8ba : 0xcdbc9a;
      if (!inArch(x, y, 2)) c = mul(c, 0.8);
      if (inArch(x, y, 1) && !inMouth(x, y)) c = mix(c, 0xffb070, x < cx ? 0.4 : 0.25);
      P.px(x, y, c);
    } else if (inArch(x, y, 4)) P.px(x, y, hash(x, y, 47) < 0.5 ? 0xe8b850 : 0xc8943a);
    else if (inArch(x, y, 5)) P.px(x, y, 0x5a2014);
  }
  for (let y = OV.mTop; y < by; y++) for (let x = OV.mx0; x < OV.mx1; x++) {
    if (!inMouth(x, y)) continue;
    let c = y < 55 ? mix(0x1c0806, 0x3a1208, (y - OV.mTop) / 13) : mix(0x6a2a12, 0x8e3c1a, (y - 55) / 7);
    const fire = Math.hypot((x - (cx - 14)) / 11, (y - 52) / 7);
    if (fire < 1) c = mix(c, 0xd8601c, (1 - fire) * 0.55);
    if (y >= 55 && hash(x, y, 51) < 0.12) c = mul(c, 1.3);
    P.px(x, y, c);
  }
  const fx = cx - 21;
  P.line(fx, 56, fx + 14, 52, 0x2a1408); P.line(fx, 55, fx + 14, 51, 0x3e1e0c); P.line(fx + 2, 52, fx + 13, 56, 0x2a1408); P.line(fx + 2, 51, fx + 13, 55, 0x3e1e0c);
  for (const [lx, ly] of [[4, 54], [8, 53], [11, 52], [5, 52], [9, 55], [12, 54]]) P.px(fx + lx, ly, 0xff8a2a);
  for (let y = 62; y < OV.base; y++) for (let x = cx - 47; x < cx + 47; x++) {
    let c;
    if (y === 62) c = 0xece6da;
    else if (y < 65) { c = mix(0xd2cbbd, 0xc2baac, (y - 62) / 3); const h = hash(x, y, 71); if (h < 0.12) c = 0x9a9288; else if (h > 0.9) c = 0xf0eade; }
    else if (y < 67) c = y === 65 ? 0xa8a090 : 0x8a8276;
    else c = 0x3a3430;
    if (x === cx - 47 || x === cx + 46) c = 0x3a3430;
    P.px(x, y, c);
  }
  for (let y = OV.base; y < OV.bot; y++) for (let x = cx - 45; x < cx + 45; x++) {
    const row = ((y - OV.base) / 4) | 0, ly = (y - OV.base) % 4, off = row & 1 ? 4 : 0, lx = (x - cx + 45 + off) % 8, bx = ((x - cx + 45 + off) / 8) | 0;
    let c;
    if (ly === 3 || lx === 7) c = 0xc2aa88;
    else { c = [0xa84a30, 0x9a4028, 0xb45636, 0x8e3a26][(hash(bx, row, 81) * 4) | 0]; if (ly === 0) c = mix(c, 0xffd0b0, 0.16); if (lx === 6) c = mul(c, 0.85); }
    c = mul(c, 1.06 - (x - cx + 45) / 90 * 0.22);
    if (x === cx - 45 || x === cx + 44 || y === OV.bot - 1) c = 0x2e1810;
    P.px(x, y, c);
  }
  P.darken(cx - 44, OV.base, 88, 1, 0.7);
  const inNiche = (x, y) => x >= cx - 23 && x < cx + 23 && y < 92 && (y >= 78 || inEll(x, y, cx, 78, 23, 6));
  for (let y = 71; y < 93; y++) for (let x = cx - 25; x < cx + 25; x++) {
    if (inNiche(x, y)) P.px(x, y, 0x1e120c);
    else if (inNiche(x + 1, y) || inNiche(x - 1, y) || inNiche(x, y + 1) || inNiche(x + 2, y) || inNiche(x - 2, y) || inNiche(x, y + 2)) P.px(x, y, (x + y) & 2 ? 0x7a3420 : 0x6a2c1a);
  }
  const LOG = ['.bbbbb.', 'bhwwwwb', 'bwwrwwb', 'bwrcrwb', 'bwwrwwd', '.bdddd.'];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
    const lx = cx - 26 + i * 7 + (r & 1 ? 3 : 0), ly = 86 - r * 5;
    const v = hash(i, r, 91), tint = v < 0.25 ? 0.86 : v > 0.8 ? 1.08 : 1;
    LOG.forEach((row, yy) => { for (let xx = 0; xx < 7; xx++) {
      const ch = row[xx]; if (ch === '.' || !inNiche(lx + xx, ly + yy)) continue;
      const c = { b: 0x5a3a20, d: 0x3a2412, h: 0xf2d6a0, w: 0xdcb47a, r: 0xb88c56, c: 0x8a6034 }[ch];
      P.px(lx + xx, ly + yy, ch === 'b' || ch === 'd' ? c : mul(c, tint));
    } });
  }
}

// ---------- passet ----------
function paintPass(P) {
  const { x0, x1, top, front, base, plates, boxes } = PASS;
  P.hl(x0 + 1, 32, x1 - x0 - 2, 0xeef3f6); P.hl(x0 + 1, 33, x1 - x0 - 2, 0x8e98a4); P.darken(x0 + 1, 34, x1 - x0 - 2, 1, 0.85);
  P.px(x0, 32, 0x5a646e); P.px(x0, 33, 0x5a646e); P.px(x1 - 1, 32, 0x5a646e); P.px(x1 - 1, 33, 0x5a646e);
  for (const lx of [plates, boxes]) {
    P.vl(lx, 22, 26, 0x2a2430);
    P.rect(lx - 1, 48, 3, 1, 0x7a1a22);
    P.rect(lx - 2, 49, 5, 1, 0xc8323a); P.px(lx - 1, 49, 0xff6a6a);
    P.rect(lx - 4, 50, 9, 2, 0xc8323a); P.px(lx - 4, 50, 0xff6a6a); P.px(lx - 3, 50, 0xff8a8a); P.hl(lx - 4, 51, 9, 0x9a2028);
    P.rect(lx - 2, 52, 5, 1, 0xffb050); P.px(lx, 53, 0xffe07a);
    P.ell(lx + 0.5, 64, 13, 8, 0xffb060, 0.28);
  }
  for (let y = top; y < base; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (y === top) c = 0xf6fafc;
    else if (y < front) c = mix(0xdde3e9, 0xc4ccd4, (y - top) / (front - top));
    else if (y === front) c = 0xeef3f6;
    else if (y === front + 1) c = 0x8e98a4;
    else if (y >= base - 3) c = y === base - 1 ? 0x2a2d33 : 0x3e434b;
    else { c = mix(0xc4ccd4, 0x9aa4ae, (y - front - 2) / (base - front - 5) + (hash(x >> 3, y, 3) - 0.5) * 0.12); if (x === x0 + 27 || x === x0 + 28) c = x === x0 + 27 ? 0x6a747e : 0xdde3e9; }
    if (x === x0 || x === x1 - 1) c = 0x4a525c;
    P.px(x, y, c);
  }
  for (const hx of [x0 + 20, x0 + 33]) { P.rect(hx, front + 5, 4, 1, 0xeef3f6); P.rect(hx, front + 6, 4, 1, 0x5a646e); }
  P.ell(plates + 0.5, top + 3, 12, 3, 0xffd890, 0.3); P.ell(boxes + 0.5, top + 3, 12, 3, 0xffd890, 0.3);
  for (let i = 0; i < 6; i++) {
    const cy = top + 4 - i * 2;
    for (let y = cy - 2; y <= cy + 2; y++) for (let x = plates - 8; x < plates + 8; x++) {
      const d = Math.hypot((x + 0.5 - plates) / 8, (y + 0.5 - cy) / 2.4);
      if (d > 1) continue;
      let c = y > cy ? 0xaeb6c2 : 0xfdfcf8;
      if (i === 5 && d < 0.6) c = 0xeef1f4;
      if (y === cy && d > 0.8) c = 0xd6dce4;
      P.px(x, y, c);
    }
  }
  for (let x = plates - 8; x < plates + 8; x++) P.px(x, top + 7, 0x6e7684);
  P.ell(boxes + 0.5, top + 6, 13, 2, 0x2a2d33, 0.3);
  const offs = [0, 1, -1, 0, 1];
  for (let i = 0; i < 5; i++) {
    const y = top + 3 - i * 3, bx0 = boxes - 11 + offs[i];
    P.hl(bx0, y, 22, 0xe8c48a); P.hl(bx0, y + 1, 22, 0xc89a5a); P.hl(bx0, y + 2, 22, 0x8a6430);
    for (const yy of [y, y + 1, y + 2]) { P.px(bx0 - 1, yy, 0x5a3a1a); P.px(bx0 + 22, yy, 0x5a3a1a); }
    for (let x = bx0 + 2; x < bx0 + 20; x += 3) P.px(x, y + 1, 0xc8302a);
  }
  const ly = top + 3 - 5 * 3 - 5, lx0 = boxes - 11 + offs[4];
  for (let y = ly; y < ly + 5; y++) for (let x = lx0; x < lx0 + 22; x++) P.px(x, y, y === ly ? 0xf4dcaa : x === lx0 ? 0xecc890 : hash(x, y, 7) < 0.1 ? 0xd4a868 : 0xdcb478);
  for (let y = ly; y < ly + 5; y++) for (let x = lx0 + 2; x < lx0 + 10; x++) { const d = Math.hypot((x + 0.5 - (lx0 + 6)) / 3.6, (y + 0.5 - (ly + 2.5)) / 2.2); if (d <= 1 && d > 0.5) P.px(x, y, 0xc8302a); else if (d <= 0.5) P.px(x, y, 0xe8a060); }
  P.hl(lx0 + 12, ly + 1, 7, 0xc8302a); P.hl(lx0 + 12, ly + 3, 5, 0xc8302a);
  P.hl(lx0, ly - 1, 22, 0x5a3a1a); P.vl(lx0 - 1, ly, 5, 0x5a3a1a); P.vl(lx0 + 22, ly, 5, 0x5a3a1a);
  P.rect(x0 + 26, top + 1, 5, 2, 0xe0b040); P.hl(x0 + 27, top, 3, 0xffe080); P.px(x0 + 28, top - 1, 0x8a6a20); P.hl(x0 + 25, top + 3, 7, 0x6a5020);
}
function paintTrash(P) {
  const cols = [0x4a525c, 0x8e98a4, 0xc4ccd4, 0xeef3f6, 0xdde3e9, 0xc4ccd4, 0xb4bec8, 0xaeb6c2, 0xa4aeb8, 0x9aa4ae, 0x8e98a4, 0x7a848e, 0x6a747e, 0x5a646e, 0x4a525c];
  P.ell(12, 97, 9, 2, 0x1e1418, 0.35);
  for (let y = 86; y < 97; y++) for (let i = 0; i < 15; i++) P.px(4 + i, y, y === 96 ? 0x3a3e46 : cols[i]);
  P.hl(4, 83, 15, 0x4a525c); P.hl(4, 84, 15, 0xeef3f6); P.hl(4, 85, 15, 0xaeb6c2); P.px(4, 84, 0x8e98a4); P.px(18, 84, 0x6a747e);
  P.hl(4, 86, 15, 0x5a646e);
  P.rect(8, 95, 7, 2, 0x2a2d33); P.hl(8, 95, 7, 0x4a525c);
}
// steg 1: två lysrör i taket (det som blinkar ritas levande i dagen)
export const TUBES = [{ x: 60, w: 64 }, { x: 150, w: 64 }, { x: 300, w: 64 }];
function paintTubes(P) {
  for (const tb of TUBES) {
    P.vl(tb.x + 6, 18, 4, 0x3a3a3e); P.vl(tb.x + tb.w - 7, 18, 4, 0x3a3a3e);
    P.rect(tb.x, 22, tb.w, 3, 0xd8dce0); P.hl(tb.x, 24, tb.w, 0x8e98a4); P.px(tb.x, 22, 0x6a747e); P.px(tb.x + tb.w - 1, 22, 0x6a747e);
  }
}

// ---------- matsalen: menytavlan, vimplar, lampa ----------
function paintDining(P, s2, menu) {
  if (s2) {
    const cols = [[0x2a9a4a, 0x1e7a38], [0xf6f2ea, 0xd8d2c4], [0xd8342a, 0xa8241e]];
    for (let i = 0; i < 14; i++) {
      const x = KX1 + 12 + i * 8, [c, d] = cols[i % 3];
      if (x + 5 > FW) break;
      for (let y = 0; y < 4; y++) for (let k = y; k < 5 - y; k++) P.px(x + k, 22 + y, k === y ? mix(c, 0xffffff, 0.2) : k === 4 - y ? d : c);
    }
  }
  const { x, y, w } = MENU, h = menuH(menu), pitch = menuPitch(menu);
  P.darken(x + 2, y + h, w - 2, 2, 0.8); P.darken(x + w, y + 2, 2, h, 0.82);
  if (s2) { P.rect(x, y, w, h, 0x5a3a20); P.box(x, y, w, h, 0x2e1c10); P.hl(x + 1, y + 1, w - 2, 0x8a5a30); P.vl(x + 1, y + 1, h - 2, 0x7a4e2a); }
  else { P.rect(x, y, w, h, 0x9a9a94); P.box(x, y, w, h, 0x4a4a48); P.hl(x + 1, y + 1, w - 2, 0xc8c8c0); }   // steg 1: plastram
  for (let yy = y + 3; yy < y + h - 3; yy++) for (let xx = x + 3; xx < x + w - 3; xx++) {
    let c = mix(0x1e2a24, 0x26342c, hash(xx, yy, 5) * 0.8);
    if (hash(xx >> 2, yy >> 1, 9) < 0.05) c = 0x33423a;
    P.px(xx, yy, c);
  }
  P.box(x + 2, y + 2, w - 4, h - 4, s2 ? 0x3a2414 : 0x5a5a58);
  const ttl = t('Meny'), mw = textW(SMALL, ttl);
  text(P, SMALL, ttl, x + (w >> 1) - (mw >> 1), y + 4, s2 ? 0xffd23f : 0xf4f1ea);
  if (s2) for (const fx0 of [x + (w >> 1) - (mw >> 1) - 14, x + (w >> 1) + (mw >> 1) + 6]) {
    P.rect(fx0, y + 4, 3, 5, 0x2a9a4a); P.rect(fx0 + 3, y + 4, 3, 5, 0xf6f2ea); P.rect(fx0 + 6, y + 4, 3, 5, 0xd8342a);
  }
  for (let xx = x + 6; xx < x + w - 6; xx += 2) P.px(xx, y + 10, 0x5a6a60);
  menu.forEach((p, i) => {
    const ry = y + 12 + i * pitch;
    text(P, SMALL, String(i + 1), x + 16, ry, 0xffd23f);
    let nm = p.name.toUpperCase();
    while (textW(SMALL, nm) > w - 50 && nm.length > 2) nm = nm.slice(0, -1);
    text(P, SMALL, nm, x + 22, ry, 0xf4f1ea);
    const pr = String(p.price);
    text(P, SMALL, pr, x + w - 5 - textW(SMALL, pr), ry, 0xffd23f);
  });
}

// ---------- bänken: skiva, jäslåda, såskastruller, ostbackar, påläggsbackar ----------
function pan(P, cx, fill, w = 10, y0 = 110) {
  const x0 = cx - (w >> 1);
  P.ell(cx + 1, 121, (w >> 1) + 2, 2, 0x3a2414, 0.35);
  P.rect(x0, y0, w, 7, 0xeef3f6);
  P.hl(x0, y0, w, 0xf6fafc); P.vl(x0, y0, 7, 0xf6fafc); P.hl(x0, y0 + 6, w, 0x8e98a4); P.vl(x0 + w - 1, y0, 7, 0x8e98a4);
  for (let y = y0 + 1; y < y0 + 6; y++) for (let x = x0 + 1; x < x0 + w - 1; x++) P.px(x, y, fill(x - x0 - 1, y - y0 - 1));
  for (let y = y0 + 7; y < y0 + 11; y++) for (let x = x0; x < x0 + w; x++) P.px(x, y, x === x0 ? 0xdde3e9 : x === x0 + w - 1 ? 0x6a747e : y === y0 + 10 ? 0x6a747e : mix(0xc4ccd4, 0x9aa4ae, (x - x0) / w));
  P.box(x0 - 1, y0 - 1, w + 2, 13, 0x3e434b);
  P.erase(x0 - 1, y0 - 1, 1, 1); P.erase(x0 + w, y0 - 1, 1, 1);
}
const SAUCE_POT = { tomat: [0xf46c4a, 0xe04830, 0xc03424], vit: [0xfffaf0, 0xf2e4cc, 0xdcc8a8], bbq: [0xb8523a, 0x8e3420, 0x6a2416] };
function pot(P, sx, id) {
  const [a, b, c] = SAUCE_POT[id];
  P.ell(sx + 1, 121, 7, 2, 0x3a2414, 0.35);
  for (let y = 110; y < 121; y++) for (let x = sx - 5; x <= sx + 5; x++) {
    const inTop = inEll(x, y, sx + 0.5, 112.5, 5.4, 2.4);
    const inBody = y >= 112 && y < 120;
    if (!inTop && !inBody) continue;
    let col;
    if (inTop) { const inner = inEll(x, y, sx + 0.5, 112.8, 4.2, 1.6); col = inner ? (hash(x, y, 5) < 0.2 ? a : y < 112 ? b : c) : (y < 112 ? 0xf6fafc : 0xaeb6c2); }
    else { const k = (x - (sx - 5)) / 10; col = k < 0.12 ? 0x8e98a4 : k < 0.3 ? 0xeef3f6 : k < 0.6 ? 0xc4ccd4 : k < 0.85 ? 0x9aa4ae : 0x6a747e; if (y === 119) col = mul(col, 0.7); }
    P.px(x, y, col);
  }
  P.line(sx + 1, 112, sx + 4, 106, 0x8e98a4); P.px(sx + 4, 105, 0x5a646e);
}
export function paintBench(stage) {
  const P = new Pix(FW, FH);
  const { x0, x1, top, front, base } = ISL;
  const s2 = stage >= 2;
  for (let y = top; y < front; y++) for (let x = x0; x < x1; x++) {
    const plank = ((y - top) / 4) | 0;
    let c = s2 ? [0xe4c690, 0xdcbc86, 0xe8cc98, 0xd8b680][plank % 4] : [0xc8b494, 0xbca888, 0xd0bc9c, 0xb4a080][plank % 4];
    if (hash(x >> 2, y, 7 + plank) < 0.12) c = mul(c, 0.93);
    if ((y - top) % 4 === 3) c = mul(c, 0.88);
    if ((x + plank * 13) % 37 === 0) c = mul(c, 0.86);
    if (!s2 && hash(x >> 2, y >> 1, 66) < 0.03) c = mul(c, 0.8);   // brännmärken och knivskåror
    if (y === front - 1) c = s2 ? 0xf6e2b8 : 0xdccaa8;
    P.px(x, y, c);
  }
  P.hl(x0, top - 1, x1 - x0, 0x5a3a22);
  for (let y = top; y < front - 1; y++) for (let x = x0 + 1; x < x1 - 1; x++) {
    const d = Math.hypot((x - WS.x) / 24, (y - WS.y) / 7);
    const p = d < 1 ? 0.32 * (1 - d) + 0.05 : 0.025;
    if (hash(x, y, 101) < p) P.px(x, y, hash(x, y, 103) < 0.5 ? 0xfbf8f0 : 0xf0e8d8);
  }
  P.ell(WS.x + 19, WS.y + 6, 3, 1.5, 0xffffff, 0.9, 2);
  for (let y = front; y < base; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (y === front) c = 0x3a2414;
    else if (y >= base - 2) c = y === base - 1 ? 0x1e120a : 0x2e1c10;
    else {
      const lx = (x - x0) % 25, ly = y - front;
      const wood = s2 ? [0x6a4228, 0x8a5a34, 0x3e2616, 0x74482a, 0x7a4c2c, 0x5e3a22] : [0x7a7a72, 0x9a9a92, 0x4a4a46, 0x84847c, 0x8a8a82, 0x6a6a64];
      c = wood[0];
      if (ly <= 4) { c = ly === 1 ? wood[1] : ly === 4 ? wood[2] : wood[3]; if (lx === 0) c = wood[2]; else if (lx === 1) c = wood[1]; }
      else {
        const inPanel = lx >= 4 && lx <= 20 && ly >= 7 && ly <= 12;
        c = inPanel ? mix(wood[4], wood[0], (ly - 7) / 6) : wood[5];
        if (lx === 0) c = wood[2]; else if (lx === 1) c = wood[4];
        if (inPanel && (lx === 4 || ly === 7)) c = mul(wood[2], 1.2); else if (inPanel && (lx === 20 || ly === 12)) c = mix(wood[1], 0xffffff, 0.1);
      }
      if (hash(x, y >> 1, 3) < 0.06) c = mul(c, 0.9);
      if (!s2 && hash(x >> 2, y >> 2, 9) < 0.04) c = mix(c, 0x8a6a40, 0.4);   // rost/smuts på plåtfronten
    }
    if (x === x0 || x === x1 - 1) c = 0x2a1810;
    P.px(x, y, c);
  }
  for (let i = 0; i < 10; i++) { const kx = x0 + 12 + i * 25; if (kx < x1 - 4) { P.px(kx, front + 2, 0xf0c848); P.px(kx + 1, front + 2, 0xa8801c); P.px(kx, front + 3, 0x8a6a1c); } }
  if (s2) for (let y = front; y < front + 11; y++) for (let x = 150; x < 159; x++) {   // rutig handduk
    if (y > front + 8 && (x === 150 || x === 158)) continue;
    let c = ((((x - 150) >> 1) + ((y - front) >> 1)) & 1) ? 0xd8342a : 0xf8f4ec;
    if (x === 158) c = mul(c, 0.8); if (y === front) c = mul(c, 0.9);
    P.px(x, y, c);
  } else { P.rect(150, front + 1, 8, 7, 0xb8b0a0); P.hl(150, front + 1, 8, 0xd8d0c0); P.px(152, front + 4, 0x8a8070); }   // grå disktrasa
  // jäslådan med degbollar
  P.ell(38, 121, 16, 2, 0x3a2414, 0.35);
  P.rect(22, 109, 31, 12, 0x8a5a34); P.hl(22, 109, 31, 0xb88450); P.hl(22, 120, 31, 0x5a3a22); P.vl(22, 109, 12, 0xa87444); P.vl(52, 109, 12, 0x5a3a22);
  P.rect(24, 111, 27, 8, 0xe8dcc4);
  const BALL = outlined({ w: 6, h: 4, d: [
    -1, 0xfff4e2, 0xfff4e2, 0xf6e6c8, -1, -1,
    0xfff4e2, 0xffffff, 0xf6e6c8, 0xf6e6c8, 0xeed8b4, -1,
    0xf6e6c8, 0xf6e6c8, 0xf2e0c0, 0xeed8b4, 0xdcc49c, 0xdcc49c,
    -1, 0xdcc49c, 0xdcc49c, 0xd4b88e, 0xd4b88e, -1,
  ] });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
    const bx = 24 + i * 9 + r * 1, by = 109 + r * 4;
    P.hl(bx + 1, by + 6, 7, 0xc8b48e);
    for (let y = 0; y < BALL.h; y++) for (let x = 0; x < BALL.w; x++) { const v = BALL.d[y * BALL.w + x]; if (v !== -1) P.px(bx + x, by + y, v); }
  }
  P.box(21, 108, 33, 14, 0x3a2414); P.erase(21, 108, 1, 1); P.erase(53, 108, 1, 1);
  // såserna
  for (const id of ['tomat', 'vit', 'bbq']) pot(P, BINS.find((b) => b.id === id).x, id);
  // ostarna
  const shred = (cols) => (x, y) => (hash(x, y, 111) < 0.45 ? cols[0] : hash(x, y, 113) < 0.5 ? cols[1] : cols[2]);
  pan(P, 100, shred([0xfffcf4, 0xf2e2b8, 0xe8d49a]), 12);
  pan(P, 114, shred([0xffe8a0, 0xf8cc5c, 0xe8a83a]), 12);
  // påläggen
  const piece = (id) => {
    const tp = TOPS[TOP_IX[id]], pat = tp.big, pw = pat[0].length, ph = pat.length;
    return (x, y) => {
      const cx = Math.floor(x / (pw + 1)), cy = Math.floor(y / ph), ox = x - cx * (pw + 1) - (cy & 1), oy = y - cy * ph;
      const ch = ox >= 0 && ox < pw ? pat[oy]?.[ox] : '.';
      return ch && ch !== '.' ? tp.pal[ch] : tp.bin;
    };
  };
  for (const b of BINS) if (TOP_IX[b.id] !== undefined) pan(P, b.x, piece(b.id), 10);
  return P.flush();
}

// ---------- bord och stolar (ritas i kod, ingen atlas) ----------
export function paintTable(stage) {
  const P = new Pix(28, 22);
  const s2 = stage >= 2;
  // ben
  for (const lx of [3, 22]) { P.rect(lx, 12, 2, 9, s2 ? 0x5a3a20 : 0x9aa4ae); P.vl(lx, 12, 9, s2 ? 0x8a5a34 : 0xdde3e9); }
  P.rect(2, 20, 4, 1, 0x2a2a2e); P.rect(21, 20, 4, 1, 0x2a2a2e);
  if (s2) {
    // rutig duk som hänger ner med en tandad kant
    for (let y = 2; y < 15; y++) for (let x = 0; x < 27; x++) {
      if (y >= 9 && (y === 14 ? x % 3 !== 1 : false)) continue;
      const topFace = y < 9;
      const cx = (x >> 2) & 1, cy = ((topFace ? y * 2 : y) >> 2) & 1;
      let c = cx && cy ? 0xd8342a : cx || cy ? 0xec9a90 : 0xf8f4ec;
      if (!topFace) c = mul(c, 0.82);
      if (y === 2) c = mix(c, 0xffffff, 0.3);
      if (x === 26) c = mul(c, 0.8);
      P.px(x, y, c);
    }
    P.hl(1, 15, 25, 0x5a2a22);
  } else {
    // formica: blågrå skiva med kromkant
    for (let y = 2; y < 11; y++) for (let x = 0; x < 27; x++) {
      let c = y < 9 ? mix(0xb8c8cc, 0xa0b0b8, (y - 2) / 7) : y === 9 ? 0xeef3f6 : 0x6a747e;
      if (y < 9 && hash(x, y, 17) < 0.08) c = mul(c, 0.92);
      if (y < 9 && hash(x >> 1, y, 18) < 0.02) c = 0x8a6a4a;   // kaffering
      if (x === 0 || x === 26) c = mul(c, 0.8);
      P.px(x, y, c);
    }
  }
  P.box(0, 1, 27, s2 ? 15 : 11, 0x2a2026, 1);
  P.erase(0, 1, 1, 1); P.erase(26, 1, 1, 1);
  return P.flush();
}
export function paintChair(stage) {
  const P = new Pix(16, 26);
  const s2 = stage >= 2;
  const a = s2 ? 0x8a5a34 : 0x3a6ac0, b = s2 ? 0x5a3a20 : 0x2a4a8a, hi = s2 ? 0xb88450 : 0x6a9ae0;
  P.rect(1, 0, 14, 3, a); P.hl(1, 0, 14, hi); P.hl(1, 2, 14, b);
  for (const lx of [1, 13]) { P.rect(lx, 3, 2, 22, b); P.vl(lx, 3, 22, a); }
  if (!s2) { P.rect(3, 4, 10, 6, 0x3a6ac0); P.hl(3, 4, 10, 0x6a9ae0); P.px(6, 6, 0xc0c8d0); }   // plastsits med en reva
  P.rect(0, 15, 16, 3, a); P.hl(0, 15, 16, hi); P.hl(0, 17, 16, b);
  P.box(0, 0, 16, 26, 0x1e1418, 0.6);
  return P.flush();
}

// ---------- dekor nedtill ----------
export function paintDecor(stage) {
  const s2 = stage >= 2;
  // TA MED-skylten (trottoarpratare)
  const S = new Pix(28, 22, SIGN.x - 14, SIGN.y - 20);
  S.ell(SIGN.x, SIGN.y, 12, 2, 0x1e1418, 0.35);
  S.line(SIGN.x - 11, SIGN.y - 1, SIGN.x - 9, SIGN.y - 18, 0x5a3a20); S.line(SIGN.x + 11, SIGN.y - 1, SIGN.x + 9, SIGN.y - 18, 0x5a3a20);
  S.rect(SIGN.x - 10, SIGN.y - 18, 21, 15, 0x8a5a30); S.box(SIGN.x - 10, SIGN.y - 18, 21, 15, 0x3a2414); S.hl(SIGN.x - 9, SIGN.y - 17, 19, 0xb07a44);
  for (let y = SIGN.y - 16; y < SIGN.y - 5; y++) for (let x = SIGN.x - 8; x < SIGN.x + 9; x++) S.px(x, y, mix(0x1e2a24, 0x26342c, hash(x, y, 5)));
  const words = t('Ta med').toUpperCase().split(' ');
  const w0 = textW(SMALL, words[0]), w1 = textW(SMALL, words.slice(1).join(' '));
  text(S, SMALL, words[0], SIGN.x - (w0 >> 1), SIGN.y - 15, 0xf4f1ea);
  text(S, SMALL, words.slice(1).join(' '), SIGN.x - (w1 >> 1), SIGN.y - 9, 0xffd23f);
  const out = { sign: S.flush(), signAt: [SIGN.x - 14, SIGN.y - 20], extra: [] };
  if (!s2) {
    // städhink med mopp (steg 1)
    const B = new Pix(20, 34, 196 - 10, 207 - 32);
    B.ell(197, 207, 9, 2, 0x1e1418, 0.35);
    for (let y = 197; y < 207; y++) for (let x = 189; x < 205; x++) { const k = (x - 189) / 16; B.px(x, y, y === 197 ? 0xf0d860 : k < 0.2 ? 0xf0d040 : k > 0.8 ? 0xa88a10 : 0xd8b830); }
    B.rect(190, 198, 14, 2, 0x5a8aa8);
    B.line(194, 198, 202, 176, 0x8a6a40); B.line(195, 198, 203, 176, 0x5a4428);
    for (let i = 0; i < 6; i++) B.vl(191 + i * 2, 196, 4, 0xd8d0c0);
    out.extra.push({ img: B.flush(), at: [186, 175], fy: 207 });
  } else {
    // citronträd i terrakottakruka (steg 2)
    const TX = 200, TY = 207;
    const T = new Pix(28, 40, TX - 14, TY - 39);
    T.ell(TX + 1, TY, 9, 2, 0x1e1418, 0.35);
    for (let y = TY - 10; y < TY; y++) {
      const ins = Math.round((y - (TY - 10)) * 0.25);
      for (let x = TX - 6 + ins; x <= TX + 6 - ins; x++) { const k = (x - (TX - 6 + ins)) / (12 - ins * 2); T.px(x, y, y < TY - 8 ? (y === TY - 10 ? 0xf0a070 : 0xd87a4a) : k < 0.2 ? 0xe08a5a : k > 0.75 ? 0x8a4428 : 0xc0643a); }
    }
    T.vl(TX, TY - 24, 15, 0x6a4424); T.vl(TX + 1, TY - 22, 13, 0x4a2c18);
    for (const [bx, by, rx, ry] of [[0, -30, 8, 6], [-6, -26, 6, 5], [6, -26, 6, 5], [-3, -34, 5, 4], [4, -33, 5, 4], [0, -24, 6, 3]]) for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      if (!inEll(x, y, 0, 0, rx, ry)) continue;
      const X = TX + bx + x, Y = TY + by + y, l = (x + y * 1.4) / (rx + ry), h = hash(X, Y, 131);
      T.px(X, Y, l < -0.4 ? (h < 0.5 ? 0x7ac85a : 0x5aa84a) : l > 0.35 ? 0x1e5a2a : h < 0.2 ? 0x5aa84a : 0x3a8a3a);
    }
    for (const [lx, ly] of [[-5, -27], [3, -31], [6, -24], [-2, -34], [-7, -23], [2, -26]]) { const X = TX + lx, Y = TY + ly; T.rect(X, Y, 2, 2, 0xf8d830); T.px(X, Y, 0xfff6a0); T.px(X + 1, Y + 1, 0xc8a018); }
    out.extra.push({ img: T.flush(), at: [TX - 14, TY - 39], fy: TY });
  }
  return out;
}

// ugnens sken (stenugnen; ritas med fladdrande alfa)
export function ovenGlow() {
  const P = new Pix(FW, FH);
  P.ell(OV.cx, 66, 34, 5, 0xffa040, 0.55, 4);
  P.ell(OV.cx, 102, 58, 11, 0xffa850, 0.22, 4);
  P.ell(OV.cx - 10, 50, 20, 9, 0xff8a30, 0.18, 3);
  return P.flush();
}
export { grid };
