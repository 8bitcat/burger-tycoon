// Lokalen, målad en gång per dag och lokalsteg (Pix → canvas, cachas av day.js).
// Samma rumsvy, ljus (uppifrån vänster), skuggor och konturer som Pixel Pizzas rum, men nyritat:
// Steg 1 «Plåtvagnen»: genomskuren rostig matvagn på en grusplan vid landsvägen. Till vänster insidan
//   (målad plåt, rostfritt stänkskydd, nitar, ett litet fönster, en naken glödlampa, durkplåtsgolv),
//   bakdörren med fällsteg och markis vid x 254–278, ute till höger himmel, åkrar, grus och
//   ljusslinga. Under disken syns vagnens utsida med Benny Bun-loggan och hjulen.
// Steg 2 «Hörndinern»: vitt kakel med rött band och rostfri kåpa i köket, svartvitt rutgolv,
//   neonskylt med Benny, mintgrön matsal med kromlist, jukebox, formicabord och röda bås.
//
// RETURVÄRDEN (samma konventioner som Pixel Pizzas room.js):
//   paintRoom(stage, menu) → canvas 384×216, ritas på (0, 0).
//   paintBench(stage)      → canvas 384×216 (bara bänken + backarna är ritade, resten genomskinligt), ritas på
//                            (0, 0) med fy = ISL.base. Anropa setBench först. Backarnas innehåll = binArt(id).
//   paintTable(stage)      → canvas 28×22, ritas på (tb.x, tb.y - 22). Skivans ovansida är rad 2–9.
//                            Kryddställ/servettställ är redan ritade i spriten (x 19–26): ta bort ljuset i day.js.
//   paintChair(stage)      → canvas 16×26, ritas på (tb.sx - 8, tb.sy - 24) med fy = tb.sy - 0.5 (bakom gästen).
//   paintDecor(stage)      → { sign, signAt: [x, y], extra: [{ img, at: [x, y], fy }] } som förut.
//   lampGlow(stage)        → canvas 384×216 med mjukt ljus (värmelampan, glödlampan/ljusslingan, neon,
//                            jukeboxen). Rita den med ctx.globalCompositeOperation = 'lighter' och en lätt
//                            pulserande globalAlpha (0.7–1), efter bakgrunden. Ersätter ovenGlow().
//   drawLights(ctx, stage, tm, offIx = -1) → ritar det som lever varje bildruta: steg 1 glödlampan och
//                            ljusslingans lampor (TUBES; offIx = index som är släckt just nu, -1 = alla tända),
//                            steg 2 neonskyltens flimmer och jukeboxens bubbelrör. Anropa efter personerna
//                            (lamporna sitter högt och skyms inte av någon). Ersätter lysrörskoden i day.js.
// Skillnader mot Pixel Pizza: OV/EL/EL_GLASS/archTop/ovenGlow finns inte; GRS/FRS/WARM, TUBES (glödlampor)
// och drawLights/lampGlow är nya. I steg 1 är x < 262, y > 140 vagnens utsida (ingen golvyta) – spärra den
// för kocken i day.js (t.ex. block [0, 140, 262, 206]); dörren/fällsteget ligger vid x 254–276, y 96–110.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash, bayer } from './core/floor-pix.js';
import * as BA from './burger-art.js';
import { t, kr } from './i18n.js';
import { bennyPixels, BENNY_W, BENNY_H } from './ui.js';

export const FW = 384, FH = 216;
export const HUD_H = 18;
export const WALL_B = 84;                 // där bakväggen möter golvet
export const KX1 = 264;                   // köksväggen slutar här (pelaren/bakdörren 254–278)
// Stekhällen per steg; slots = biffarnas mitt (x), biffens mitt y = 80
export const GRS = [{ x0: 34, x1: 114, slots: [54, 94] }, { x0: 26, x1: 122, slots: [38, 62, 86, 110] }];
export const GR_TOP = 74, GR_FRONT = 86, GR_BOT = 96;
// Frityren per steg; korgarnas mitt (x). Oljans ovansida y 72–78, fronten 78–96, stången för korgarna y 54
export const FRS = [{ x0: 132, x1: 166, baskets: [149] }, { x0: 128, x1: 172, baskets: [139, 161] }];
export const FR_OIL = 72, FR_FRONT = 78, FR_RAIL = 54;
// Pommesvärmaren under värmelampan
export const WARM = { x0: 176, x1: 196, lamp: 40, tray: 76, front: 82, bot: 96 };
// Passet: brickstapeln vid trays, smörpapperet vid paper
export const PASS = { x0: 200, x1: 252, top: 68, front: 74, base: 92, trays: 212, paper: 238 };
export const RAIL = { x0: 201, x1: 251, y: 32 };          // lappskenan i vagnen (day.js klämmer lapparna 2 px under)
// I Hörndinern sitter skenan under det röda bandet, eftersom det höga fönstret ligger ovanför (regnet, 16 dec)
export const railY = (stage) => (stage >= 2 ? 43 : RAIL.y);
// Regndagar (js/regn.js): glaset där regnet syns, och pölarna på grusplanen i steg 1 ([cx, cy, rx, ry])
export const GLASS = { 1: [[139, 29, 160, 42], [268, 63, 274, 69]], 2: [[201, 24, 225, 34], [227, 24, 252, 34]] };
export const PUDDLES = [[300, 196, 9, 2], [342, 184, 7, 1.6], [372, 202, 8, 2], [318, 108, 6, 1.4], [150, 204, 10, 2], [100, 210, 8, 1.6], [232, 198, 6, 1.4]];
let WET = false;                          // paintRoom(…, { regn: true }): grå himmel, blött grus och pölar
export const TRASH = { x0: 1, x1: 23, y0: 78, y1: 99 };
export const ISL = { x0: 18, x1: 262, top: 108, front: 124, base: 140 };
export const WS = { x: 140, y: 115 };     // skärbrädans mitt (brädan x 128–152)
export const STAND_Y = 121;               // där kocken står bakom bänken
export const AISLE_Y = 168;
export const TABLES_ALL = [{ x: 290, y: 146 }, { x: 342, y: 146 }, { x: 44, y: 208 }, { x: 128, y: 208 }]
  .map((tb, i) => ({ ...tb, i, sx: tb.x + 11, sy: tb.y - 8 }));
export const TAKE = [{ x: 296, y: 212 }, { x: 360, y: 212 }];   // TA MED-kön
export const SIGN = { x: 244, y: 208 };
// Drive-in (lokal 3, rapporten 17 dec s1): körfältet längst ner till höger. Bilarna kommer från höger, beställer vid
// högtalaren (DRIVE[1]) och hämtar vid luckan (DRIVE[0]). Pelaren vid x 254–262 döljer bilarna som kör ut till vänster.
export const LANE = { x0: 262, top: 190, y: 212 };
export const DRIVE = [{ x: 300, y: 212 }, { x: 356, y: 212 }];
export const MENU = { x: 279, y: 24, w: 102, h: 52 };
export const grill = (stage) => GRS[stage >= 2 ? 1 : 0];
// Guldköket (köp): en korg till i frityren
export const FRS_EXTRA = [{ x0: 132, x1: 166, baskets: [141, 157] }, { x0: 128, x1: 172, baskets: [136, 150, 164] }];
export const fryer = (stage, extra = false) => (extra ? FRS_EXTRA : FRS)[stage >= 2 ? 1 : 0];
// fler än fem rätter: tätare rader och en lite längre tavla; fler än sex (köpta menyplatser, upp till 12): två
// spalter med bild och pris, utan namn (namnen står på receptkortet)
export const menuCols = (menu) => (menu.length > 6 ? 2 : 1);
export const menuPitch = (menu) => (menu.length > 6 ? 7 : menu.length > 5 ? 6 : 8);
export const menuH = (menu) => (menu.length > 5 ? 57 : MENU.h);
export function menuCell(menu, i) {
  const cols = menuCols(menu), rows = Math.ceil(menu.length / cols), col = (i / rows) | 0, row = i % rows;
  const cw = cols === 2 ? (MENU.w - 6) >> 1 : MENU.w;
  return { x: MENU.x + (cols === 2 ? 3 + col * cw : 0), y: MENU.y + 12 + row * menuPitch(menu), w: cw };
}
// vilken rätt på tavlan som är tryckt (-1 = ingen), för receptkortet i day.js
export function menuIndexAt(menu, x, y) {
  if (x < MENU.x || x >= MENU.x + MENU.w || y < MENU.y || y >= MENU.y + menuH(menu)) return -1;
  const cols = menuCols(menu), rows = Math.ceil(menu.length / cols);
  const row = Math.max(0, Math.min(rows - 1, Math.floor((y - MENU.y - 12) / menuPitch(menu))));
  const col = cols === 2 ? (x - MENU.x < MENU.w >> 1 ? 0 : 1) : 0;
  return Math.min(menu.length - 1, col * rows + row);
}

// Backarna i bänken. setBench(left, right): left = bröd och biffar (från x 120 åt vänster, steg 12),
// right = ost, såser och grönsaker (från x 160 åt höger, steg 11). Tar också en enda lista (delas då
// vid första id som inte ser ut som bröd/biff – men skicka helst två).
export const BINS = [];
export function setBench(left = [], right = []) {
  if (right.length === 0 && left.length > 2 && !Array.isArray(left[0])) {
    const k = left.findIndex((id, i) => i > 0 && !/brod|bröd|bun|biff|patty|kyckling|halloumi|brioche|sesam/i.test(id));
    if (k > 0) { right = left.slice(k); left = left.slice(0, k); }
  }
  BINS.length = 0;
  // så glest som bänken räcker till, högst 18 px (30 punkter på telefonen; rapporten 17 dec, u2), minst det gamla 12/11
  const sl = left.length > 1 ? Math.max(12, Math.min(18, Math.floor(96 / (left.length - 1)))) : 12;
  const sr = right.length > 1 ? Math.max(11, Math.min(18, Math.floor(95 / (right.length - 1)))) : 11;
  left.forEach((id, i) => { const x = 120 - i * sl; if (x >= 24) BINS.push({ id, x, side: 0, sp: sl }); });
  right.forEach((id, i) => { const x = 160 + i * sr; if (x <= 255) BINS.push({ id, x, side: 1, sp: sr }); });
}

const inEll = (x, y, cx, cy, rx, ry) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return dx * dx + dy * dy <= 1; };
// rostfritt (samma skala som Pixel Pizzas plåt)
const ST = [0xf6fafc, 0xeef3f6, 0xdde3e9, 0xc4ccd4, 0xaeb6c2, 0x9aa4ae, 0x8e98a4, 0x6a747e, 0x5a646e, 0x4a525c, 0x3e434b, 0x2a2d33];
const rivet = (P, x, y) => { P.px(x, y, 0xf6fafc); P.px(x + 1, y, 0xaeb6c2); P.px(x, y + 1, 0x9aa4ae); P.px(x + 1, y + 1, 0x5a646e); };
const brushed = (x, y, a, b, k) => mul(mix(a, b, k), 0.97 + hash(((x + hash(y, 3, 1) * 60) / 7) | 0, y, 3) * 0.05);
// vagnens lack
const RED = 0xc4523e, RED_HI = 0xdc7458, RED_DK = 0x8e3428, RED_DK2 = 0x6a2620, CREAM = 0xf0e2bc;

// ---------- väggarna ----------
function truckWall(x, y) {                                   // steg 1: målad plåt upptill, rostfritt stänkskydd
  if (y >= 82) return y === 82 ? 0x5a5650 : 0x3a3834;
  if (y < 47) {
    const px = x % 42;
    let c = mix(0xf2e4b6, 0xe0cc96, (y - 22) / 25 + (bayer(x, y) - 0.5) * 0.25);
    if (y < 26) c = mul(c, 0.8 + (y - 22) * 0.05);           // skugga under taket
    if (px === 0) c = 0xb8a270; else if (px === 1) c = 0xfaf0cc;
    if (hash(x >> 1, y >> 1, 11) < 0.04) c = mul(c, 0.95);
    // bucklor: ljus överkant, mörk underkant
    for (const [dx, dy] of [[20, 30], [104, 41], [178, 28], [236, 38]]) {
      const d = Math.hypot((x - dx) / 5, (y - dy) / 3);
      if (d < 1) c = y < dy ? mix(c, 0xffffff, 0.18) : mul(c, 0.9);
    }
    return c;
  }
  if (y === 47) return RED;
  if (y === 48) return RED_DK;
  const lx = x % 48;
  if (lx === 0) return 0x6a747e;
  let c = brushed(x, y, 0xd2d9df, 0xa8b1bb, (y - 49) / 33);
  if (lx === 1) c = 0xeef3f6;
  const gr = Math.hypot((x - 74) / 52, (y - 60) / 12);         // fettånga bakom stekhällen
  if (gr < 1) c = mix(c, 0xb09868, (1 - gr) * 0.3 * (bayer(x, y) < 0.7 ? 1 : 0.6));
  if (hash(x >> 1, y >> 1, 13) < 0.008) c = mix(c, 0x8a6a4a, 0.4);   // rostprickar
  return c;
}
function dinerKitchenWall(x, y) {                            // steg 2: vitt «subway»-kakel, rött band
  if (y >= 82) return y === 82 ? 0x8e1e1a : 0x3a1410;
  if (y === 36 || y === 42) return 0x1e1a1e;
  if (y > 36 && y < 42) {
    const lx = x % 8;
    if (lx === 7) return 0x7a1410;
    let c = y === 37 ? 0xf0645a : y === 41 ? 0xa8201a : 0xd8342c;
    if (hash((x / 8) | 0, 0, 5) < 0.25) c = mul(c, 0.94);
    return c;
  }
  const row = (y - 22) >> 2, ly = (y - 22) & 3, off = row & 1 ? 4 : 0, lx = (x + off) % 8, tx = ((x + off) / 8) | 0;
  if (ly === 3 || lx === 7) return 0xc8ccc6;
  let c = mix(0xfbfbf6, 0xeceee8, hash(tx, row, 9) * 0.8);
  if (ly === 0) c = 0xffffff; else if (ly === 2 || lx === 6) c = mul(c, 0.96);
  const gr = Math.hypot((x - 74) / 56, (y - 58) / 14);
  if (gr < 1) c = mix(c, 0xd8c8a0, (1 - gr) * 0.22 * (bayer(x, y) < 0.7 ? 1 : 0.6));
  return c;
}
function dinerWall(x, y) {                                   // steg 2: mint matsal, kromlist, teal panel
  if (y < 64) { let c = mix(0xb4e6d4, 0x98d6c2, (y - 22) / 42 + (bayer(x, y) - 0.5) * 0.22); if (hash(x >> 1, y >> 1, 21) < 0.04) c = mul(c, 0.96); return c; }
  if (y === 64) return 0xf6fafc; if (y === 65) return 0xaeb6c2; if (y === 66) return 0x4a525c;
  if (y >= 82) return y === 82 ? 0x1e4a44 : 0x14302c;
  const lx = (x - KX1) % 12;
  if (lx === 0 || y === 81) return 0x1e6a62; if (lx === 1 || y === 67) return 0x6ac4b6;
  return mix(0x3a9e92, 0x2e867c, bayer(x, y) * 0.6 + (y - 67) / 30);
}
// ute (steg 1): himmel, moln, åsar, landsvägen långt bort, åkerkant
function outside(x, y) {
  if (WET) return wetOutside(x, y);
  const hf = 62 + 3 * Math.sin(x * 0.045) + 2 * Math.sin(x * 0.11 + 1);
  const hn = 69 + 3 * Math.sin(x * 0.06 + 2) + 1.5 * Math.sin(x * 0.17);
  if (y >= 80) return y < 84 ? (y === 80 ? 0xa8c060 : mix(0x9ab450, 0xb8a87a, (y - 80) / 4)) : gravel(x, y);
  if (y >= 76) return y === 76 || y === 79 ? 0x9a9c94 : (y === 77 && (x % 9) < 4 ? 0xf0eee0 : 0x74767a);   // landsvägen
  if (y >= hn) return y < hn + 1.5 && bayer(x, y) < 0.6 ? 0x9cc86a : mix(0x7ab05a, 0x6a9a4a, (y - hn) / 8);
  if (y >= hf) return y < hf + 1 ? 0xa8ccc4 : 0x8ec0b4;
  let c = mix(0x6ec4f0, 0xc4ecf8, (y - 18) / 48 + (bayer(x, y) - 0.5) * 0.12);
  for (const [cx, cy, rx, ry] of [[300, 27, 13, 4], [311, 24, 8, 4], [366, 30, 12, 3], [357, 27, 7, 3], [272, 40, 9, 3], [280, 38, 6, 3]]) {
    if (inEll(x, y, cx, cy, rx, ry)) { c = y > cy + ry * 0.3 ? 0xdcecf6 : 0xfafcff; break; }
  }
  return c;
}

// samma utsikt en regndag: låga grå moln, grå åsar och en blöt landsväg
function wetOutside(x, y) {
  const hf = 62 + 3 * Math.sin(x * 0.045) + 2 * Math.sin(x * 0.11 + 1);
  const hn = 69 + 3 * Math.sin(x * 0.06 + 2) + 1.5 * Math.sin(x * 0.17);
  if (y >= 80) return y < 84 ? (y === 80 ? 0x7a8a5a : mix(0x6e7e4a, 0x8a8068, (y - 80) / 4)) : gravel(x, y);
  if (y >= 76) return y === 76 || y === 79 ? 0x7a7e80 : (y === 77 && (x % 9) < 4 ? 0xc8ccc8 : 0x5a5e64);
  if (y >= hn) return y < hn + 1.5 && bayer(x, y) < 0.6 ? 0x7a9a64 : mix(0x5e7e52, 0x506a46, (y - hn) / 8);
  if (y >= hf) return y < hf + 1 ? 0x9aaab0 : 0x84969c;
  let c = mix(0x7c8794, 0xaab4be, (y - 18) / 48 + (bayer(x, y) - 0.5) * 0.12);
  for (const [cx, cy, rx, ry] of [[300, 27, 16, 5], [316, 24, 10, 4], [362, 30, 15, 4], [350, 26, 9, 4], [272, 40, 11, 4], [284, 37, 7, 3], [334, 34, 10, 3]]) {
    if (inEll(x, y, cx, cy, rx, ry)) { c = y > cy + ry * 0.3 ? 0x6c7682 : 0x8e98a4; break; }
  }
  return c;
}

// ---------- golv ----------
function treadPlate(x, y) {                                  // durkplåt i vagnen
  const ly = (y - WALL_B) % 6, row = ((y - WALL_B) / 6) | 0, u = (x + (row & 1 ? 4 : 0)) % 8;
  let c = mul(0xa8aeb6, 0.95 + hash(x >> 4, row, 5) * 0.08);
  const up = row & 1 ? u - ly : u + ly - 4;                   // «/» och «\» varannan rad
  if (ly >= 1 && ly <= 3 && up === 0 && u >= 1 && u <= 4) c = 0xe2e8ee;
  else if (ly >= 1 && ly <= 3 && up === 1 && u >= 2 && u <= 5) c = 0x6a727c;
  if (x % 64 === 63) c = 0x5a626c;
  const s = hash(x >> 3, (y - WALL_B) >> 2, 44);
  if (s < 0.05 && hash(x >> 1, y >> 1, 45) < 0.7) c = mix(c, 0x5a4a34, 0.3);   // fett- och skosmuts
  return c;
}
function gravel(x, y) {                                      // grusplanen
  let c = mix(0xcab892, 0xbfab84, hash(x >> 3, y >> 2, 5) * 0.6 + (bayer(x, y) - 0.5) * 0.15);
  const cx = (x / 5) | 0, cy = (y / 4) | 0, h = hash(cx, cy, 21);
  if (h < 0.42) {
    const px = cx * 5 + ((hash(cx, cy, 22) * 3) | 0), py = cy * 4 + ((hash(cx, cy, 23) * 2) | 0), hh = h < 0.14 ? 2 : 1;
    const pc = [0xa8a294, 0xdcd0b2, 0x9c8a6c, 0xe8dec6][(hash(cx, cy, 24) * 4) | 0];
    if (x >= px && x < px + 2 && y >= py && y < py + hh) c = y === py && x === px ? mix(pc, 0xffffff, 0.25) : pc;
    else if (y === py + hh && x >= px && x <= px + 2) c = mul(c, 0.84);
  }
  if (y > 150 && y < 182 && bayer(x, y) < 0.3) c = mul(c, 0.94);   // upptrampad stig mot borden
  if (WET) {                                                 // regn: mörkare, blött grus och pölar som speglar den grå himlen
    c = mix(mul(c, 0.74), 0x4a5866, 0.16);
    for (const [cx, cy, rx, ry] of PUDDLES) {
      if (!inEll(x, y, cx, cy, rx, ry)) continue;
      const top = !inEll(x, y - 1, cx, cy, rx, ry), bot = !inEll(x, y + 1, cx, cy, rx, ry);
      c = top ? 0x56606a : bot ? 0xc4ccd2 : mix(0x8c98a4, 0xaab4bc, (y - cy + ry) / (2 * ry) + (bayer(x, y) - 0.5) * 0.2);
      break;
    }
  }
  return c;
}
// Kedjans golv (s7): rött och gräddvitt i stället för grått
function chainChecker(x, y) {
  const c = checker(x, y), T = 12, dark = (((x / T) | 0) + (((y - WALL_B) / T) | 0)) & 1;
  if (!dark) return mix(c, 0xfff8ec, 0.35);
  const l = (c >> 16 & 255) / 0x58;                       // ljusheten i den grå rutan
  return mul(0xb8322c, Math.max(0.7, Math.min(1.25, l)));
}
// vimpelgirlang under taket över hela rummet
function paintPennants(P) {
  const COL = [[0xd8342c, 0x9a1e1c], [0xffd23f, 0xc8962a], [0xfff8ec, 0xc8c0b0]];
  for (let x = 0; x < FW; x++) P.px(x, 23 + (Math.abs(((x % 24) - 12)) > 9 ? 0 : 1), 0x5a3a2a);
  for (let i = 0; i * 12 + 2 < FW; i++) {
    const x0 = i * 12 + 2, [a, b] = COL[i % 3];
    for (let r = 0; r < 6; r++) for (let k = r >> 1; k < 8 - (r >> 1); k++) P.px(x0 + k, 24 + r, k < 4 ? a : b);
    P.px(x0 + 3, 30, 0x2a1c1e); P.px(x0 + 4, 30, 0x2a1c1e);
  }
}
function checker(x, y) {                                     // dinerns rutgolv
  const T = 12, tx = (x / T) | 0, ty = ((y - WALL_B) / T) | 0, lx = x % T, ly = (y - WALL_B) % T;
  const dark = (tx + ty) & 1;
  let c = dark ? 0x585a66 : 0xe2ded2;
  c = mul(c, 0.97 + hash(tx, ty, 5) * 0.05);
  if (lx === 0 || ly === 0) c = dark ? 0x484a54 : 0xc8c4b8;
  else if (lx === 1 || ly === 1) c = dark ? mix(c, 0xffffff, 0.08) : mix(c, 0xffffff, 0.4);
  if (!dark && hash(x, y, 8) < 0.01) c = mul(c, 0.86);
  if (dark && (x + y * 2) % 37 === 0 && ly > 2) c = 0x6c6e7a;  // glansstreck
  if (y > 145 && y < 175 && bayer(x, y) < 0.3) c = mul(c, 0.95);
  return c;
}

// ---------- bänkens yta och front (delas av paintRoom och paintBench) ----------
function benchTopCol(x, y, s2) {
  const { top, front } = ISL;
  if (y === front - 1) return s2 ? 0xf6fafc : 0xdde3e9;
  let c = brushed(x, y, s2 ? 0xe2e8ee : 0xccd2d8, s2 ? 0xc4ccd4 : 0xaeb6c2, (y - top) / 16);
  if (!s2 && hash(x >> 2, y >> 1, 66) < 0.035) c = mul(c, 0.88);   // repor och bucklor
  if (s2 && (x + y * 3) % 41 < 2 && bayer(x, y) < 0.5) c = mix(c, 0xffffff, 0.4);
  return c;
}
function benchFrontCol(x, y, s2) {
  const { front } = ISL;
  if (y === front) return s2 ? 0x2a2d33 : 0x2a1810;
  if (!s2) {                                                 // vagnens sida: kromlist, krämband, röd lack
    if (y === front + 1) return 0xeef3f6;
    if (y === front + 2) return 0x8e98a4;
    if (y < front + 9) { let c = mix(CREAM, 0xe0cc9c, (y - front - 3) / 6); if (hash(x >> 1, y, 71) < 0.04) c = mul(c, 0.9); return c; }
    if (y === front + 9) return RED_DK;
    return truckPanel(x, y);
  }
  // dinerdisk: krom upptill, teal emalj med kromräfflor, mörk sockel
  const ly = y - front;
  if (ly === 1) return 0xf6fafc; if (ly === 2) return 0xaeb6c2;
  if (ly >= 14) return ly === 14 ? 0x5a646e : 0x2a2d33;
  if (ly === 6 || ly === 10) return 0xeef3f6; if (ly === 7 || ly === 11) return 0x6a747e;
  const lx = (x - ISL.x0) % 25;
  if (lx === 0) return 0x1e6a62; if (lx === 1) return 0x6ac4b6;
  return mix(0x3a9e92, 0x2e867c, (ly - 3) / 11 + (bayer(x, y) - 0.5) * 0.2);
}
// vagnens röda sidoplåt (y ≥ 134)
const ARCH = [54, 206];
function truckPanel(x, y) {
  if (y >= 188) return y === 188 ? 0x3a2420 : 0x2a2624;
  if (y === 176) return 0xf6ead0;
  if (y === 177) return RED_DK;
  let c;
  if (y > 177) { c = mix(0xeadaa8, 0xcdb98a, (y - 178) / 10); if (y === 187) c = 0x8e7a58; }
  else {
    c = mix(RED_HI, RED, Math.min(1, (y - 134) / 26 + (bayer(x, y) - 0.5) * 0.35));   // solblekt upptill
    if (y > 168) c = mul(c, 0.94);
  }
  const sx = x % 86;
  if (sx === 85) c = mul(c, 0.62); else if (sx === 0) c = mix(c, 0xffffff, 0.25);
  if (hash(x >> 1, y >> 1, 77) < 0.008) c = 0x8a4a2a;          // rostprickar
  for (const ax of ARCH) {                                   // rost runt hjulhusen
    const d = Math.hypot(x + 0.5 - ax, y + 0.5 - 190);
    if (d < 19 && d >= 16 && hash(x, y, 79) < 0.35) c = mix(c, 0x7a3a20, 0.6);
  }
  for (const [dx, dy] of [[30, 150], [232, 162]]) {         // bucklor
    const d = Math.hypot((x - dx) / 6, (y - dy) / 4);
    if (d < 1) c = y < dy ? mix(c, 0xffffff, 0.15) : mul(c, 0.86);
  }
  if (x >= 257) c = mul(c, 0.94 - (x - 257) * 0.08);          // det rundade bakre hörnet
  return c;
}

export function paintRoom(stage, menu = [], opt = {}) {
  WET = !!opt.regn;
  const P = new Pix(FW, FH);
  const s2 = stage >= 2;
  // taket
  for (let x = 0; x < FW; x++) {
    if (s2) { P.px(x, 18, 0xf6fafc); P.px(x, 19, 0xd8342c); P.px(x, 20, 0xeef0ec); P.px(x, 21, 0x8e98a4); }
    else if (x < 262) { P.px(x, 18, 0xf0e2bc); P.px(x, 19, RED); P.px(x, 20, x % 24 === 0 ? 0x5a2420 : RED_DK); P.px(x, 21, 0x2a1a16); }
  }
  // väggarna
  for (let y = s2 ? 22 : 18; y < WALL_B; y++) for (let x = 0; x < FW; x++) {
    if (s2) P.px(x, y, x < KX1 ? dinerKitchenWall(x, y) : dinerWall(x, y));
    else if (x >= 254) P.px(x, y, outside(x, y));
    else if (y >= 22) P.px(x, y, truckWall(x, y));
  }
  if (!s2) {                                                 // nitar i plåten
    for (let x = 0; x < 254; x += 42) for (let y = 27; y < 46; y += 6) if (x) rivet(P, x + 3, y);
    for (let x = 4; x < 254; x += 8) rivet(P, x, 50);
  }
  // golvet
  for (let y = WALL_B; y < FH; y++) for (let x = 0; x < FW; x++) {
    let c;
    if (stage >= 4) c = chainChecker(x, y);
    else if (s2) c = checker(x, y);
    else c = x < 254 && y < ISL.top ? treadPlate(x, y) : gravel(x, y);
    if (y < WALL_B + 4 && (s2 || x < 254)) c = mul(c, 0.72 + (y - WALL_B) * 0.07);
    P.px(x, y, c);
  }
  if (stage >= 3) paintDriveLane(P);
  if (stage >= 4) paintPennants(P);
  // bänkens vänstra stump (x 0–18) så att disken går ut ur bild
  for (let y = ISL.top; y < ISL.base; y++) for (let x = 0; x < ISL.x0; x++) P.px(x, y, y < ISL.front ? benchTopCol(x, y, s2) : benchFrontCol(x, y, s2));
  P.hl(0, ISL.top - 1, ISL.x0, s2 ? 0x3e434b : 0x5a3a22);
  if (!s2) paintTruckBody(P);
  else { P.darken(ISL.x0 + 2, ISL.base, ISL.x1 - ISL.x0, 1, 0.62); P.darken(ISL.x0 + 4, ISL.base + 1, ISL.x1 - ISL.x0 - 4, 1, 0.8); }
  P.darken(PASS.x0, PASS.base, PASS.x1 - PASS.x0, 1, 0.7);
  if (s2) { paintDinerLeft(P); paintNeon(P); paintPillar2(P); paintDinerWindow(P); } else { paintTruckLeft(P); paintWindow(P); paintBulb(P); paintDoor(P); }
  paintHood(P, s2);
  paintGriddle(P, s2);
  paintFryer(P, s2, !!opt.extraBasket);
  paintWarmer(P, s2);
  paintPass(P, s2);
  paintTrash(P, s2);
  paintMenu(P, s2, menu);
  if (s2) paintJukebox(P); else { paintLot(P, MENU.y + menuH(menu)); paintLights(P); }
  if (opt.decor) paintDecorItems(P, s2, opt.decor, menuH(menu));
  P.box(0, 0, FW, FH, 0x0e0d12);
  const cv = P.flush(), c2 = cv.getContext('2d');
  if (!s2) paintLogo(c2);
  WET = false;
  // burgarna på menytavlan (samma sprites som i spelet, om burger-art.js har dem)
  const pitch = menuPitch(menu);
  menu.forEach((r, i) => {
    let sp = null;
    try { sp = BA.burgerSprite && BA.perfect ? BA.burgerSprite(BA.perfect(r), 'M') : null; } catch { sp = null; }
    if (!sp) return;
    const { x: cx0, y: ry } = menuCell(menu, i), ix = menuCols(menu) === 2 ? cx0 + 1 : MENU.x + 3;
    c2.save(); c2.beginPath(); c2.rect(ix, ry - 3, 12, pitch + 1); c2.clip();
    c2.drawImage(sp, ix + 6 - (sp.width >> 1), ry + 2 - (sp.height >> 1));
    c2.restore();
  });
  return cv;
}

// ---------- steg 1: vagnen ----------
function paintTruckLeft(P) {
  // plåthylla med brödpåsar, saltgurksburk och ketchup
  P.darken(1, 39, 28, 2, 0.84);
  P.hl(1, 36, 28, 0xdde3e9); P.hl(1, 37, 28, 0x9aa4ae); P.hl(1, 38, 28, 0x5a646e);
  for (const bx of [4, 24]) { P.rect(bx, 39, 2, 1, 0x3e434b); P.px(bx, 40, 0x3e434b); }
  const bag = (x) => {
    P.rect(x, 27, 9, 9, 0xd8b07a); P.vl(x, 27, 9, 0xecca94); P.vl(x + 8, 27, 9, 0xa87c48);
    for (let i = 0; i < 9; i += 2) P.px(x + i, 26, 0xd8b07a);
    P.hl(x + 1, 30, 7, 0xc8302a); P.rect(x + 2, 32, 5, 2, 0xf6e6c0); P.px(x + 3, 32, 0xe8a040); P.px(x + 5, 33, 0xe8a040);
  };
  bag(2);
  P.rect(13, 29, 6, 7, 0xd8e4e0); P.rect(14, 30, 4, 5, 0x6a8a2a); P.vl(13, 29, 7, 0xf4fbf8); P.vl(18, 29, 7, 0x9aaaa8);
  P.rect(13, 28, 6, 1, 0xc8302a); P.px(15, 31, 0x9ab84a); P.px(16, 33, 0x9ab84a);
  P.rect(21, 27, 4, 9, 0xd8302a); P.vl(21, 27, 9, 0xf06a5a); P.vl(24, 27, 9, 0x8a1a18); P.rect(22, 25, 2, 2, 0xf6f6f0); P.px(22, 24, 0xf6f6f0);
  P.rect(21, 30, 4, 2, 0xfff2d0);
  // brandsläckaren
  P.rect(6, 50, 8, 2, 0x3e434b);
  P.rect(8, 52, 6, 20, 0xd8302a); P.vl(8, 53, 18, 0xf06a5a); P.vl(13, 53, 18, 0x8a1a18); P.hl(9, 52, 4, 0xf06a5a); P.hl(9, 71, 4, 0x8a1a18);
  P.rect(9, 58, 4, 4, 0xf4f0e0); P.hl(9, 59, 4, 0xc8302a);
  P.rect(9, 48, 4, 4, 0x2a2a2e); P.px(13, 48, 0x2a2a2e); P.px(14, 49, 0x2a2a2e);
  P.vl(15, 50, 14, 0x2a2a2e); P.px(14, 64, 0x2a2a2e);
  P.box(7, 51, 8, 22, 0x3a1410); P.erase(7, 51, 0, 0);
  P.ell(11, 74, 5, 1.5, 0x1e1418, 0.3);
}
function paintWindow(P) {
  const x0 = 136, y0 = 26, w = 27, h = 19;
  P.darken(x0 + 1, y0 + h, w, 2, 0.82);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const cr = Math.min(x - x0, x0 + w - 1 - x) + Math.min(y - y0, y0 + h - 1 - y);
    if (cr < 2) continue;
    const fr = Math.min(x - x0, x0 + w - 1 - x, y - y0, y0 + h - 1 - y);
    let c;
    if (fr === 0 || cr === 2) c = 0x2a2d33;
    else if (fr === 1) c = x - x0 === 1 || y - y0 === 1 ? 0xeef3f6 : 0x8e98a4;
    else if (fr === 2) c = 0x3e434b;
    else {
      c = outside(x + 150, y + 26);                          // utsikten: himmel och åsar
      if (y > y0 + 13) c = y === y0 + 14 ? 0x9cc86a : mix(0x7ab05a, 0x6a9a4a, (y - y0 - 14) / 3);
      const d = (x - x0) + (y - y0);                          // reflexer i glaset
      if (d === 9 || d === 10 || d === 14) c = mix(c, 0xffffff, 0.45);
    }
    P.px(x, y, c);
  }
}
export const TUBES = [{ x: 124, y: 34, w: 3, h: 4, bulb: true }];   // + ljusslingans lampor (fylls nedan)
function paintBulb(P) {
  P.vl(124, 22, 9, 0x2a2620); P.px(124, 21, 0x5a4a3a);
  P.rect(123, 31, 3, 3, 0x8a6a3a); P.hl(123, 31, 3, 0xc8a060); P.px(125, 33, 0x5a4024);
  P.rect(123, 34, 3, 3, 0xfff0c0); P.px(124, 37, 0xffd880); P.px(123, 34, 0xffffff);
  // varmt sken på väggen runt lampan
  for (let y = 24; y < 52; y++) for (let x = 104; x < 145; x++) {
    const d = Math.hypot((x - 124) / 20, (y - 36) / 14);
    if (d < 1 && bayer(x, y) < (1 - d) * 0.5 && !(x >= 136 && y >= 26 && y < 45)) P.px(x, y, 0xfff4c8, 0.22);
  }
}
function paintDoor(P) {
  // bakväggens kant (en pelare som i Pixel Pizza), dörröppningen, den uppslagna dörren och fällsteget
  for (let y = 18; y < 56; y++) for (let x = 254; x < 262; x++) {
    let c = x === 254 ? 0xeef3f6 : x === 255 ? 0x8e98a4 : x >= 260 ? (x === 261 ? 0x3e2420 : RED_DK) : mix(RED_HI, RED, (x - 256) / 4);
    if (y < 22) c = y === 18 ? 0xf0e2bc : mul(c, 0.9);
    if (hash(x, y >> 2, 31) < 0.06) c = mul(c, 0.82);
    P.px(x, y, c);
  }
  P.hl(254, 55, 8, 0x2a1a16);
  for (let y = 56; y < 104; y++) { P.px(254, y, 0x3e2420); P.px(255, y, mix(outside(255, y), 0x2a1a16, 0.3)); }
  // tröskeln
  P.rect(254, 100, 8, 4, 0xaeb6c2); P.hl(254, 100, 8, 0xeef3f6); P.hl(254, 103, 8, 0x5a646e);
  // markisen
  for (let x = 250; x < 280; x++) {
    const red = ((x - 250) >> 2) & 1;
    for (let y = 20; y < 31; y++) {
      if (y === 30 && (x - 250) % 4 !== 1 && (x - 250) % 4 !== 2) continue;
      let c = red ? 0xd8342c : 0xf6ecd4;
      if (y === 20) c = 0x5a646e;
      else if (y < 23) c = mix(c, 0xffffff, 0.2);
      else if (y >= 28) c = mul(c, 0.82);
      if ((x - 250) % 4 === 3) c = mul(c, 0.92);
      P.px(x, y, c);
    }
  }
  P.darken(250, 31, 12, 3, 0.82);
  P.line(278, 30, 266, 44, 0x5a646e);                        // markisstången
  // dörren, uppslagen mot vagnens bakkant
  P.ell(271, 106, 10, 2, 0x1e1418, 0.35);
  for (let y = 56; y < 104; y++) for (let x = 263; x < 278; x++) {
    let c;
    if (y < 80) c = mix(CREAM, 0xe0cc9c, (x - 263) / 15);
    else c = mix(RED, RED_DK, (x - 263) / 18);
    if (y === 80) c = 0xeef3f6; else if (y === 81) c = 0x8e98a4;
    if (y >= 97) c = y === 97 ? 0xeef3f6 : mix(0xc4ccd4, 0x8e98a4, (x - 263) / 15);
    if (x === 263) c = mix(c, 0xffffff, 0.2); else if (x === 277) c = mul(c, 0.7);
    if (hash(x >> 1, y >> 1, 77) < 0.03) c = 0x8a4a2a;
    P.px(x, y, c);
  }
  P.box(262, 55, 17, 50, 0x3e2420);
  for (let y = 59; y < 72; y++) for (let x = 265; x < 276; x++) {    // runt fönster
    const d = Math.hypot(x + 0.5 - 270.5, y + 0.5 - 65.5);
    if (d < 5.5) P.px(x, y, d > 4.5 ? 0x3e434b : d > 3.6 ? 0xdde3e9 : (x + y) % 5 === 0 ? (WET ? 0xc4ccd4 : 0xeaf6fc) : WET ? mix(0x8e98a4, 0x6a747e, (y - 61) / 9) : mix(0x8acbe8, 0x5a9ac0, (y - 61) / 9));
  }
  P.rect(274, 84, 2, 4, 0xeef3f6); P.px(275, 87, 0x5a646e);     // handtaget
  // fällsteget
  P.rect(255, 104, 21, 3, 0xc4ccd4); for (let x = 256; x < 275; x += 3) P.px(x, 105, 0xf6fafc);
  P.rect(255, 107, 21, 2, 0x5a646e); P.hl(255, 109, 21, 0x2a2d33);
  P.line(262, 92, 275, 104, 0x6a747e);
  P.darken(256, 110, 20, 2, 0.75);
}
function paintTruckBody(P) {
  // under bänken: vagnens sida, hjulhusen, hjulen och skuggan på gruset
  for (let y = ISL.base; y < 191; y++) for (let x = 0; x < 262; x++) {
    let c = truckPanel(x, y);
    for (const ax of ARCH) {
      const d = Math.hypot(x + 0.5 - ax, y + 0.5 - 191);
      if (d < 16) c = d > 15 ? 0x3a1a14 : 0x161214;
    }
    P.px(x, y, c);
  }
  P.darken(0, 191, 262, 3, 0.55); P.darken(0, 194, 266, 3, 0.75);
  for (const ax of ARCH) {
    P.ell(ax + 1, 204, 15, 2.5, 0x14101a, 0.45);
    for (let y = 179; y < 205; y++) for (let x = ax - 13; x <= ax + 13; x++) {
      const d = Math.hypot(x + 0.5 - ax, y + 0.5 - 192);
      if (d > 12.4) continue;
      let c;
      if (d > 11.4) c = 0x16161a;
      else if (d > 7) { c = 0x2a2a30; const a = Math.atan2(y + 0.5 - 192, x + 0.5 - ax); if (a < -1.2 && a > -2.9 && d > 9) c = 0x4a4a54; if ((Math.round(a * 8) & 1) && d > 10.4) c = 0x222228; }
      else if (d > 6.2) c = 0x3e434b;
      else {                                                   // navkapseln
        const l = -(x + 0.5 - ax) * 0.6 - (y + 0.5 - 192) * 0.8;
        c = l > 2.5 ? 0xf6fafc : l > 0.5 ? 0xdde3e9 : l > -1.8 ? 0xaeb6c2 : 0x7a848e;
        if (d < 1.6) c = 0x5a646e;
        if (Math.abs(d - 4) < 0.5 && ((x + y) & 3) === 0) c = 0x4a525c;
      }
      P.px(x, y, c);
    }
  }
  // bakljuset och stötfångaren
  P.rect(257, 142, 4, 9, 0xd8302a); P.vl(257, 142, 9, 0xff8a6a); P.px(258, 143, 0xffd0c0); P.box(256, 141, 6, 11, 0x3e2420);
  P.rect(250, 182, 16, 4, 0xc4ccd4); P.hl(250, 182, 16, 0xf6fafc); P.hl(250, 185, 16, 0x6a747e); P.box(249, 181, 18, 6, 0x2a2d33);
  P.vl(261, ISL.base, 51, 0x3e2420);
  // tofsar av gräs i gruset
  for (const [gx, gy] of [[272, 120], [300, 101], [352, 96], [376, 128], [326, 186], [282, 200], [372, 176], [8, 210], [96, 208], [178, 212], [240, 199]]) {
    for (const [dx, dy, c] of [[0, 0, 0x4a7a2a], [1, -1, 0x6a9a3a], [-1, -1, 0x5a8a32], [2, -2, 0x8ab84a], [-2, -2, 0x6a9a3a], [0, -2, 0x8ab84a], [0, -3, 0xa8d060], [1, 0, 0x3a6a22]]) P.px(gx + dx, gy + dy, c);
  }
}
// den målade loggan på vagnens sida: Benny Bun + BURGERS
function paintLogo(ctx) {
  const ox = 78, oy = 143;
  const m = new Set();
  bennyPixels((x, y) => m.add(x + ',' + y));
  const ring = (k) => { const out = []; for (let y = -k; y < BENNY_H + k; y++) for (let x = -k; x < BENNY_W + k; x++) { if (m.has(x + ',' + y)) continue; let near = false; for (let dy = -k; dy <= k && !near; dy++) for (let dx = -k; dx <= k; dx++) if (Math.abs(dx) + Math.abs(dy) <= k && m.has((x + dx) + ',' + (y + dy))) { near = true; break; } if (near) out.push([x, y]); } return out; };
  ctx.fillStyle = '#f6ead0'; for (const [x, y] of ring(2)) ctx.fillRect(ox + x, oy + y, 1, 1);
  ctx.fillStyle = '#3a1c10'; for (const [x, y] of ring(1)) ctx.fillRect(ox + x, oy + y, 1, 1);
  bennyPixels((x, y, c) => { ctx.fillStyle = '#' + c.toString(16).padStart(6, '0'); ctx.fillRect(ox + x, oy + y, 1, 1); });
  const draw = (s, F, x, y, col, sh) => { eachPx(F, s, x + 1, y + 1, sh, ctx); eachPx(F, s, x, y, col, ctx); };
  draw('BURGERS', BIG, 113, 147, '#fff2d0', '#5a1a14');
  draw('& FRIES', SMALL, 114, 157, '#ffd23f', '#5a1a14');
  draw('EST. 1958', SMALL, 114, 165, '#f6d8c0', '#6a2620');
}
function eachPx(F, s, x, y, col, ctx) {
  const P = { px: (px, py) => { ctx.fillStyle = col; ctx.fillRect(px, py, 1, 1); } };
  text(P, F, s, x, y, 0);
}
function paintLot(P, boardBot = MENU.y + MENU.h) {
  // menyskyltens stolpar och stolpen för ljusslingan
  for (const px of [289, 369]) { const h = 93 - boardBot; P.ell(px + 1, 93, 4, 1.5, 0x1e1418, 0.4); P.rect(px, boardBot, 3, h, 0x8a5a34); P.vl(px, boardBot, h, 0xb88450); P.vl(px + 2, boardBot, h, 0x5a3a20); }
  P.ell(382, 113, 4, 1.5, 0x1e1418, 0.4);
  P.rect(381, 20, 3, 93, 0x7a4e2a); P.vl(381, 20, 93, 0xa87444); P.vl(383, 20, 93, 0x4a2e18);
  for (let y = 26; y < 112; y += 7) P.px(382, y, 0x5a3a20);
}
function paintLights(P) {
  // ljusslingan från vagnens tak till stolpen; lamporna (TUBES) tänds av drawLights
  const x0 = 262, x1 = 382, sag = 3, wy = (x) => Math.round(21 + sag * (1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2));
  for (let x = x0; x <= x1; x++) P.px(x, wy(x), 0x2a2a30);
  TUBES.length = 1;
  for (let x = x0 + 6; x < x1 - 2; x += 10) {
    const y = wy(x) + 1;
    P.px(x, y, 0x3e434b);
    P.rect(x, y + 1, 2, 2, 0xfff0b0); P.px(x + 1, y + 2, 0xffd870); P.px(x, y + 1, 0xffffff);
    TUBES.push({ x, y: y + 1, w: 2, h: 2, bulb: false });
  }
  // inne: glödlampan (redan ritad) – index 0
}

// ---------- steg 2: dinern ----------
function paintDinerLeft(P) {
  // väggklocka
  for (let y = 24; y < 41; y++) for (let x = 2; x < 20; x++) {
    const d = Math.hypot(x + 0.5 - 11, y + 0.5 - 32.5);
    if (d > 8) continue;
    let c = d > 7.2 ? 0x3e434b : d > 6.2 ? ((x + y < 43) ? 0xf6fafc : 0x8e98a4) : 0xfdfbf4;
    if (d <= 6.2 && d > 5.2 && (Math.round(Math.atan2(y + 0.5 - 32.5, x + 0.5 - 11) / (Math.PI / 6)) % 3 === 0)) c = 0xd8342c;
    P.px(x, y, c);
  }
  P.vl(11, 28, 5, 0x17151a); P.line(11, 32, 14, 34, 0x17151a); P.px(11, 32, 0xd8342c);
  P.ell(12, 42, 7, 1.5, 0x1e1418, 0.2);
  // brandsläckare
  P.rect(6, 50, 8, 2, 0x3e434b);
  P.rect(8, 52, 6, 20, 0xd8302a); P.vl(8, 53, 18, 0xf06a5a); P.vl(13, 53, 18, 0x8a1a18);
  P.rect(9, 58, 4, 4, 0xf4f0e0); P.hl(9, 59, 4, 0xc8302a);
  P.rect(9, 48, 4, 4, 0x2a2a2e); P.vl(15, 50, 14, 0x2a2a2e);
  P.box(7, 51, 8, 22, 0x3a1410);
  P.ell(11, 74, 5, 1.5, 0x1e1418, 0.3);
}
function paintPillar2(P) {
  for (let y = 22; y < WALL_B; y++) for (let x = KX1 - 1; x < KX1 + 12; x++) {
    const cap = y < 25 || y >= 79;
    if (!cap && (x === KX1 - 1 || x === KX1 + 11)) continue;
    let c = x === KX1 - 1 || x === KX1 + 11 ? 0x5a646e : x === KX1 ? 0x8e98a4 : x === KX1 + 1 ? 0xffffff : x >= KX1 + 9 ? 0xc8ccc6 : mix(0xf6f6f2, 0xdcdcd4, (x - KX1 - 2) / 7);
    if (!cap && (y === 36 || y === 42)) c = 0x1e1a1e; else if (!cap && y > 36 && y < 42) c = x === KX1 + 1 ? 0xf0645a : x >= KX1 + 9 ? 0xa8201a : 0xd8342c;
    if (cap) { c = y === 22 || y === 79 ? 0xf6fafc : y === 24 || y === 83 ? 0x5a646e : mix(0xdde3e9, 0x9aa4ae, (x - KX1) / 12); if (x === KX1 - 1 || x === KX1 + 11) c = 0x4a525c; }
    P.px(x, y, c);
  }
}
// högt fönster ovanför passet (16 dec, Carl: «visa att det regnar i fönstren»): två rutor i kromram, utsikt mot
// grannhusens tak; en regndag grå himmel (regnet ritas av js/regn.js i GLASS[2])
function paintDinerWindow(P) {
  const x0 = 199, x1 = 254, y0 = 22, y1 = 36;
  P.darken(x0 + 1, y1, x1 - x0, 1, 0.8);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const fr = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y), mid = x === 226 || x === 225;
    let c;
    if (fr === 0) c = 0x3e434b;
    else if (fr === 1 || mid) c = x === 225 || y === y0 + 1 || x === x0 + 1 ? 0xf6fafc : x === 226 ? 0x9aa4ae : y === y1 - 2 ? 0x8e98a4 : 0xdde3e9;
    else {
      const roof = 32 - Math.round(2 * Math.abs(Math.sin(x * 0.19)) + ((x >> 3) & 1));   // grannhusens tak och skorstenar
      if (y >= roof) c = WET ? (y === roof ? 0x6a5a5e : 0x5a4a50) : (y === roof ? 0xa86a5a : 0x8a4e44);
      else if ((x % 17 === 3 || x % 17 === 4) && y >= roof - 2) c = WET ? 0x5a4a50 : 0x7a443c;
      else c = WET ? mix(0x7c8794, 0xa4aeb8, (y - y0) / 12 + (bayer(x, y) - 0.5) * 0.15) : mix(0x7ec8ee, 0xc8ecf8, (y - y0) / 12 + (bayer(x, y) - 0.5) * 0.15);
      const d = (x - x0) + (y - y0);                          // reflexer i glaset
      if (d % 23 === 9 || d % 23 === 10) c = mix(c, 0xffffff, 0.35);
    }
    P.px(x, y, c);
  }
}
// neonskylten med Benny (lysande läge; drawLights flimrar texten)
const NEON = { x0: 129, x1: 172, y0: 24, y1: 50 };
function neonParts() {
  const cx = 150.5, by = 40, dome = [], glass = [], grin = [], seed = [];
  const In = (x, y) => y < by && inEll(x, y, cx, by, 11, 11);
  for (let y = 28; y <= by; y++) for (let x = 138; x < 164; x++) {
    if (y === by && x >= 140 && x <= 161) { dome.push([x, y]); continue; }
    if (In(x, y) && (!In(x - 1, y) || !In(x + 1, y) || !In(x, y - 1))) dome.push([x, y]);
  }
  for (const lx of [143, 153]) for (let y = 34; y < 36; y++) for (let x = lx; x < lx + 5; x++) if (!(y === 35 && (x === lx || x === lx + 4))) glass.push([x, y]);
  for (let x = 148; x < 153; x++) glass.push([x, 34]);
  grin.push([145, 37], [155, 37]); for (let x = 146; x < 155; x++) grin.push([x, 38]);
  seed.push([146, 31], [150, 30], [155, 32]);
  return { dome, glass, grin, seed };
}
function neonText() { const out = []; text({ px: (x, y) => out.push([x, y]) }, SMALL, 'BURGERS', 137, 43, 0); return out; }
function tube(P, pts, core, glow) {
  for (const [x, y] of pts) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.px(x + dx, y + dy, glow, 0.45);
  for (const [x, y] of pts) P.px(x, y, core);
}
function paintNeon(P) {
  const { x0, x1, y0, y1 } = NEON;
  P.darken(x0 + 2, y1, x1 - x0, 2, 0.8);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const cr = Math.min(x - x0, x1 - 1 - x) + Math.min(y - y0, y1 - 1 - y);
    if (cr < 2) continue;
    let c = mix(0x22243a, 0x161828, (y - y0) / 26);
    if (x === x0 || y === y0 || cr === 2) c = 0x4a4e68; else if (x === x1 - 1 || y === y1 - 1) c = 0x0c0c16;
    P.px(x, y, c);
  }
  for (const [sx, sy] of [[x0 + 2, y0 + 2], [x1 - 3, y0 + 2], [x0 + 2, y1 - 3], [x1 - 3, y1 - 3]]) P.px(sx, sy, 0x8e98a4);
  P.vl(x0 + 8, 22, 2, 0x5a646e); P.vl(x1 - 9, 22, 2, 0x5a646e);
  const N = neonParts();
  tube(P, N.dome, 0xffe2a0, 0xff8a30);
  tube(P, N.glass, 0xc8faff, 0x30c0f0);
  tube(P, N.grin, 0xffd0e4, 0xff4a90);
  for (const [x, y] of N.seed) P.px(x, y, 0xfff6a0);
  tube(P, neonText(), 0xffd0e4, 0xff4a90);
}
function paintJukebox(P) {
  const x0 = 319, y0 = 80, w = 20, h = 24;
  P.ell(x0 + 10, y0 + h, 12, 2, 0x1e1418, 0.4);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const top = y < y0 + 7, inTop = inEll(x, y, x0 + 10, y0 + 7, 10, 7.5);
    if (top && !inTop) continue;
    let c;
    const k = (x - x0) / w;
    if (top) {
      const inner = inEll(x, y, x0 + 10, y0 + 7, 7, 5);
      c = inner ? [0xff5a4a, 0xffa040, 0xffe060, 0x6ad86a, 0x5ab8f0][((x - x0 + y) >> 1) % 5] : (k < 0.4 ? 0xf6fafc : 0xaeb6c2);
      if (inner && y >= y0 + 5) c = 0x3a1a10;
    } else if (x < x0 + 3 || x >= x0 + w - 3) {             // bubbelrören på sidorna
      c = x === x0 || x === x0 + w - 1 ? 0xaeb6c2 : y % 3 === 0 ? 0xffc060 : 0xf06a3a;
    } else if (y < y0 + 13) {                               // fönstret med skivan
      const d = Math.hypot(x + 0.5 - (x0 + 10), (y + 0.5 - (y0 + 10)) * 1.6);
      c = d < 1.6 ? 0xffd23f : d < 5 ? ((x + y) & 1 ? 0x1a1a1e : 0x2a2a30) : 0x3a2a40;
      if (y === y0 + 7) c = 0xeef3f6;
    } else if (y < y0 + 16) c = y === y0 + 14 && (x & 1) ? 0xfdfbf4 : 0x8a5a34;
    else if (y < y0 + h - 2) c = (x & 1) ? 0xc4ccd4 : 0x2a1a14;
    else c = 0x3e2a1a;
    P.px(x, y, c);
  }
  // kontur
  for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
    const inside = (xx, yy) => xx >= x0 && xx < x0 + w && yy >= y0 && yy < y0 + h && (yy >= y0 + 7 || inEll(xx, yy, x0 + 10, y0 + 7, 10, 7.5));
    if (!inside(x, y) && (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1))) P.px(x, y, 0x2a2026);
  }
}

// ---------- steg 3: drive-in-filen ----------
function paintDriveLane(P) {
  const { x0, top } = LANE;
  // asfalten med gula streck, trottoarkanten överst
  for (let y = top + 2; y < FH; y++) for (let x = x0; x < FW; x++) {
    let c = mix(0x4a4650, 0x3c3842, hash(x >> 1, y >> 1, 31) * 0.8);
    if (y === top + 2) c = 0x2e2a32;
    if (y === 203 && ((x - x0) % 12) < 6) c = 0xe8c040;
    P.px(x, y, c);
  }
  for (let x = x0 - 8; x < FW; x++) { P.px(x, top, 0xd8d0c0); P.px(x, top + 1, 0x9a9284); }
  // luckan: målad ruta vid kanten och en liten skylt med pil
  const L = DRIVE[0].x;
  for (let x = L - 12; x <= L + 12; x++) { P.px(x, top + 3, 0xfff8ec); P.px(x, FH - 1, 0xfff8ec); }
  P.vl(L - 12, top + 3, FH - top - 3, 0xfff8ec); P.vl(L + 12, top + 3, FH - top - 3, 0xfff8ec);
  P.rect(L - 9, top - 9, 19, 8, 0x2a2d33); P.rect(L - 8, top - 8, 17, 6, 0xc8302a); P.hl(L - 8, top - 8, 17, 0xe0443a);
  for (let i = 0; i < 4; i++) P.hl(L - 3 + i, top - 7 + i, 7 - i * 2, 0xffd23f);   // pil ner mot bilen
  // högtalaren: stolpe med röd låda och galler
  const S = DRIVE[1].x + 18;
  P.vl(S, top - 6, 10, 0x6a747e); P.vl(S + 1, top - 6, 10, 0x8e98a4);
  P.rect(S - 4, top - 20, 10, 14, 0x2a2d33); P.rect(S - 3, top - 19, 8, 12, 0xd8392c); P.vl(S - 3, top - 19, 12, 0xf06a5a);
  for (let y = top - 17; y < top - 10; y += 2) P.hl(S - 2, y, 6, 0x5a1a14);
  P.rect(S - 2, top - 9, 6, 1, 0xffd23f);
  // pelaren som bilarna kör in bakom
  for (let y = top - 14; y < FH; y++) for (let x = x0 - 8; x < x0; x++) {
    let c = ((y >> 2) + (x >= x0 - 4 ? 1 : 0)) % 2 ? 0xb8483c : 0xa83c32;
    if ((y & 3) === 3) c = 0x6a2a24;
    if (x === x0 - 8) c = 0xd8685a; else if (x === x0 - 1) c = 0x5a201a;
    P.px(x, y, c);
  }
  P.rect(x0 - 9, top - 16, 10, 2, 0xd8d0c0);
  P.hl(x0 - 9, top - 14, 10, 0x6a2a24);
}
// bilarna i drive-in-filen (sedda från sidan, nosen åt vänster): färgramp i tre toner, rutor, förare, hjul
const CAR_COLS = [[0xe0443a, 0xb82820, 0x7a1a14], [0x3aa8a0, 0x2a7e78, 0x1a4e4a], [0xf0c040, 0xc89428, 0x7a5a18], [0xf6ead0, 0xd8c8a0, 0x8a7a58], [0x5a8ac8, 0x3e64a0, 0x243c64]];
const carCache = {};
export function carSprite(ci, frame = 0, skin = 0xe8b890) {
  const key = ci + '|' + frame + '|' + skin;
  if (carCache[key]) return carCache[key];
  const [hi, mid, lo] = CAR_COLS[ci % CAR_COLS.length], W = 34, H = 18, P = new Pix(W, H);
  const OUT = 0x2a1c1e;
  // kaross: underdel 2–31 × 8–14, kupé 9–25 × 2–8
  for (let y = 8; y < 15; y++) for (let x = 1; x < 33; x++) P.px(x, y, y < 10 ? hi : y < 13 ? mid : lo);
  for (let y = 2; y < 8; y++) for (let x = 9 - (y < 4 ? 0 : 1); x < 26 + (y < 4 ? 0 : 1); x++) P.px(x, y, y < 3 ? hi : mid);
  // rutorna och föraren (ljusblått glas)
  for (let y = 3; y < 8; y++) { for (let x = 10; x < 17; x++) P.px(x, y, y === 3 ? 0xc8ecff : 0x8ad8ff); for (let x = 18; x < 25; x++) P.px(x, y, y === 3 ? 0xc8ecff : 0x6ab8e8); }
  P.rect(13, 4, 3, 3, skin); P.rect(13, 3, 3, 1, 0x3a2418); P.px(13, 5, OUT);
  // detaljer: strålkastare fram, baklykta bak, dörrlinje, handtag, stötfångare
  P.rect(1, 9, 2, 2, 0xfff8ec); P.rect(31, 9, 2, 2, 0xff5a4a);
  P.vl(17, 8, 5, lo); P.hl(19, 10, 3, lo);
  P.hl(0, 13, 4, 0xc4ccd4); P.hl(30, 13, 4, 0xc4ccd4);
  // hjulen (snurrar: navet flyttar sig)
  for (const wx of [8, 26]) {
    P.rect(wx - 3, 12, 7, 5, 0x2a2628); P.rect(wx - 2, 11, 5, 7, 0x2a2628);
    P.rect(wx - 1, 13, 3, 3, 0x8e98a4); P.px(wx + (frame ? 1 : -1), 14, 0xc4ccd4);
  }
  // kontur (sel-out: mörkare ton av grannfärgen) runt karossen
  const C = P.flush(), g = C.getContext('2d'), d = g.getImageData(0, 0, W, H), a = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d.data[(y * W + x) * 4 + 3]);
  const out = g.createImageData(W, H); out.data.set(d.data);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) { const o = (y * W + x) * 4; out.data[o] = 0x2a; out.data[o + 1] = 0x1c; out.data[o + 2] = 0x1e; out.data[o + 3] = 255; }
  g.putImageData(out, 0, 0);
  return (carCache[key] = C);
}
// ---------- kåpan över stekhällen ----------
function paintHood(P, s2) {
  const G = grill(s2 ? 2 : 1), L = G.x0 - 4, R = G.x1 + 4, mid = (L + R) >> 1;
  const top = s2 ? 26 : 28, lip = 40, bot = 46;
  // kanalen upp i taket
  for (let y = 22; y < top + 1; y++) for (let x = mid - 8; x < mid + 8; x++) {
    const k = (x - mid + 8) / 16;
    let c = k < 0.15 ? 0xeef3f6 : k > 0.8 ? 0x6a747e : mix(0xc4ccd4, 0x8e98a4, k);
    if (!s2 && (y - 22) % 3 === 2) c = mul(c, 0.86);
    P.px(x, y, c);
  }
  P.box(mid - 9, 22, 18, top - 21, 0x3e434b);
  for (let y = top; y < bot; y++) {
    const w = y < lip ? Math.round((y - top) / (lip - top) * 6) : 6;
    const a = L + 6 - w, b = R - 6 + w;
    for (let x = a; x < b; x++) {
      let c;
      if (y < lip) { c = mix(0xeef3f6, 0xb4bec8, (y - top) / (lip - top)); if (x - a < 2) c = 0xf6fafc; else if (b - x <= 2) c = 0x8e98a4; if (s2 && ((x - y * 2) % 29 + 29) % 29 < 3) c = 0xffffff; }
      else { c = y === lip ? 0xf6fafc : y === bot - 1 ? 0x4a525c : y === bot - 2 ? 0x8e98a4 : brushed(x, y, 0xc4ccd4, 0xa4aeb8, (y - lip) / 6); }
      if (!s2 && hash(x >> 1, y >> 1, 77) < 0.01) c = mix(c, 0x8a6a4a, 0.6);
      P.px(x, y, c);
    }
    P.px(a - 1, y, 0x3e434b); P.px(b, y, 0x3e434b);
  }
  P.hl(L + 6, top - 1, R - L - 12, 0x3e434b);
  for (let x = L + 4; x < R - 3; x += 8) rivet(P, x, 42);
  P.darken(L, bot, R - L, 3, 0.8);
  if (s2) { P.rect(mid + 22, 42, 7, 3, 0xffd23f); P.hl(mid + 22, 42, 7, 0xfff0a0); P.px(mid + 25, 43, 0x17151a); P.px(mid - 30, 43, 0xff7a30); P.px(mid - 29, 43, 0xffc060); }
  else { const d = Math.hypot; for (let y = 31; y < 37; y++) for (let x = L + 20; x < L + 28; x++) if (d((x - L - 24) / 4, (y - 34) / 3) < 1) P.px(x, y, y < 34 ? 0xffffff : 0x9aa4ae, 0.5); }
}
// ---------- stekhällen ----------
function paintGriddle(P, s2) {
  const { x0, x1, slots } = grill(s2 ? 2 : 1);
  P.ell((x0 + x1) / 2, GR_BOT + 2, (x1 - x0) / 2 + 3, 2.5, 0x1e1418, 0.45);
  // bakre stänkskärm
  for (let y = 69; y < GR_TOP; y++) for (let x = x0; x < x1; x++) P.px(x, y, y === 69 ? 0xf6fafc : y === GR_TOP - 1 ? 0x5a646e : brushed(x, y, 0xdde3e9, 0xaeb6c2, (y - 69) / 4));
  // stekytan (sedd ovanifrån), med inbrända stekfläckar där biffarna ligger
  for (let y = GR_TOP; y < GR_FRONT; y++) for (let x = x0; x < x1; x++) {
    let c = mix(0x4e535c, 0x34373e, (y - GR_TOP) / 12);
    c = mul(c, 0.96 + hash(((x + hash(y, 1, 4) * 30) / 6) | 0, y, 9) * 0.08);
    if (y === GR_TOP && bayer(x, y) < 0.6) c = 0x6a707a;
    for (const sx of slots) { const d = Math.hypot((x + 0.5 - sx) / 9, (y + 0.5 - 80) / 4); if (d < 1) c = mix(c, 0x5a4a3c, (1 - d) * 0.5); }
    const sh = (x - x0) - (y - GR_TOP) * 2;                   // glans uppe till vänster
    if (sh > 4 && sh < 9 && bayer(x, y) < 0.35) c = mix(c, 0xaab4c0, 0.5);
    if (y === GR_FRONT - 2) c = 0x22242a;                      // fettrännan
    if (y === GR_FRONT - 1) c = 0xdde3e9;
    if (x === x0) c = 0xc4ccd4; else if (x === x1 - 1) c = 0x6a747e;
    P.px(x, y, c);
  }
  // fronten med rattar och kontrollampa
  for (let y = GR_FRONT; y < GR_BOT; y++) for (let x = x0; x < x1; x++) {
    let c = y === GR_FRONT ? 0xf6fafc : y === GR_BOT - 1 ? 0x3e434b : brushed(x, y, 0xc4ccd4, 0x8e98a4, (y - GR_FRONT) / 10);
    if (x === x0) c = mix(c, 0xffffff, 0.3); else if (x === x1 - 1) c = 0x5a646e;
    if (!s2 && y > GR_FRONT + 3 && hash(x >> 1, y >> 1, 79) < 0.015) c = mix(c, 0x8a6a4a, 0.5);
    P.px(x, y, c);
  }
  for (const sx of slots) {
    for (let y = 88; y < 94; y++) for (let x = sx - 3; x < sx + 3; x++) { const d = Math.hypot(x + 0.5 - sx, y + 0.5 - 91); if (d < 2.9) P.px(x, y, d > 2 ? 0x17151a : (x < sx && y < 91 ? 0x5a5e68 : 0x2a2d33)); }
    P.px(sx, 89, 0xfdfbf4); P.px(sx - 1, 89, 0xfdfbf4);
  }
  P.rect(x1 - 6, 88, 2, 2, 0xff5040); P.px(x1 - 6, 88, 0xffb0a0);
  P.box(x0 - 1, 68, x1 - x0 + 2, GR_BOT - 67, 0x2a2d33);
  for (const lx of [x0 + 2, x1 - 4]) { P.rect(lx, GR_BOT, 2, 3, 0x4a525c); P.px(lx, GR_BOT, 0x8e98a4); }
}
// ---------- frityren ----------
function paintFryer(P, s2, extra = false) {
  const { x0, x1, baskets } = fryer(s2 ? 2 : 1, extra);
  const walls = baskets.slice(1).map((b, i) => (b + baskets[i]) >> 1);   // skiljeväggarna mellan brunnarna
  P.ell((x0 + x1) / 2, 98, (x1 - x0) / 2 + 3, 2.5, 0x1e1418, 0.45);
  // stången för korgarna
  P.rect(x0 - 3, FR_RAIL - 1, 2, 4, 0x3e434b); P.rect(x1 + 1, FR_RAIL - 1, 2, 4, 0x3e434b);
  P.hl(x0 - 2, FR_RAIL, x1 - x0 + 4, 0xf6fafc); P.hl(x0 - 2, FR_RAIL + 1, x1 - x0 + 4, 0x8e98a4); P.darken(x0 - 2, FR_RAIL + 2, x1 - x0 + 4, 1, 0.85);
  for (const bx of baskets) { P.px(bx, FR_RAIL + 2, 0x3e434b); P.px(bx, FR_RAIL + 3, 0x3e434b); }
  // bakpanelen med ånghuven
  for (let y = 62; y < FR_OIL; y++) for (let x = x0 + 1; x < x1 - 1; x++) {
    let c = y === 62 ? 0xf6fafc : brushed(x, y, 0xdde3e9, 0xaeb6c2, (y - 62) / 10);
    if ((y === 65 || y === 66) && (x - x0) % 4 !== 0 && x > x0 + 3 && x < x1 - 4) c = y === 65 ? 0x2a2d33 : 0x4a525c;
    P.px(x, y, c);
  }
  // oljebrunnen
  const mid = (x0 + x1) >> 1;
  for (let y = FR_OIL; y < FR_FRONT; y++) for (let x = x0; x < x1; x++) {
    let c;
    const rim = y === FR_OIL || x === x0 || x === x1 - 1 || walls.some((w) => x === w || x === w - 1);
    if (rim) c = y === FR_OIL ? 0xf6fafc : x === x1 - 1 ? 0x8e98a4 : 0xdde3e9;
    else { c = mix(0xd09a30, 0x8a5810, (y - FR_OIL) / 6); if (hash(x, y, 7) < 0.12) c = 0xf0c858; if (y === FR_OIL + 1) c = mul(c, 0.7); }
    P.px(x, y, c);
  }
  // fronten
  for (let y = FR_FRONT; y < 96; y++) for (let x = x0; x < x1; x++) {
    let c = y === FR_FRONT ? 0xf6fafc : y === 95 ? 0x3e434b : brushed(x, y, 0xd2d9df, 0x9aa4ae, (y - FR_FRONT) / 18);
    if (x === x0) c = mix(c, 0xffffff, 0.3); else if (x === x1 - 1) c = 0x5a646e;
    if (!s2 && hash(x >> 1, y >> 1, 81) < 0.015) c = mix(c, 0x8a6a4a, 0.45);
    if (y >= 88 && y < 94 && x > x0 + 3 && x < x1 - 4 && (y === 88 || y === 93 || x === x0 + 4 || x === x1 - 5)) c = y === 88 || x === x0 + 4 ? 0x6a747e : 0xeef3f6;
    P.px(x, y, c);
  }
  for (const bx of baskets) {                                // termostatratt per brunn
    for (let y = 80; y < 86; y++) for (let x = bx - 3; x < bx + 3; x++) { const d = Math.hypot(x + 0.5 - bx, y + 0.5 - 83); if (d < 2.9) P.px(x, y, d > 2 ? 0x3e434b : 0xfdfbf4); }
    P.px(bx, 82, 0xd8342c); P.px(bx, 81, 0xd8342c);
  }
  P.rect(x1 - 4, 80, 2, 1, 0x6ad86a); P.rect(x1 - 4, 82, 2, 1, 0xffa040);
  P.box(x0 - 1, 61, x1 - x0 + 2, 36, 0x2a2d33);
  for (const lx of [x0 + 2, x1 - 4]) { P.rect(lx, 96, 2, 3, 0x4a525c); P.px(lx, 96, 0x8e98a4); }
}
// ---------- pommesvärmaren under värmelampan ----------
function paintWarmer(P, s2) {
  const { x0, x1, lamp, tray, front, bot } = WARM;
  for (const rx of [x0 + 3, x1 - 4]) for (let y = 22; y < lamp; y++) P.px(rx, y, !s2 && (y & 1) ? 0x4a525c : 0x8e98a4);
  // varmt sken från lampan på väggen
  for (let y = lamp + 8; y < tray; y++) for (let x = x0 - 2; x < x1 + 2; x++) {
    const d = Math.abs(x + 0.5 - (x0 + x1) / 2) / (6 + (y - lamp) * 0.25);
    if (d < 1 && bayer(x, y) < (1 - d) * 0.55) P.px(x, y, 0xffb060, 0.2);
  }
  // lamphuset
  for (let y = lamp; y < lamp + 8; y++) for (let x = x0; x < x1; x++) {
    let c;
    const body = s2 ? mix(0xeef3f6, 0x9aa4ae, (x - x0) / 20) : mix(0xe0504a, 0xa82820, (x - x0) / 20);
    c = y === lamp ? (s2 ? 0xf6fafc : 0xf07a6a) : y === lamp + 6 ? 0x2a2d33 : y === lamp + 7 ? ((x & 1) ? 0xffd070 : 0xff9a3a) : body;
    P.px(x, y, c);
  }
  P.box(x0 - 1, lamp - 1, x1 - x0 + 2, 9, 0x2a2d33);
  // brickan (perforerad) och fronten
  P.ell((x0 + x1) / 2, bot + 2, 12, 2, 0x1e1418, 0.45);
  for (let y = tray; y < front; y++) for (let x = x0; x < x1; x++) {
    let c = y === tray ? 0xf6fafc : mix(0xcfd6dc, 0xaeb6c2, (y - tray) / 6);
    if (y > tray && ((x + y) & 1) === 0 && (y & 1)) c = 0x6a747e;
    c = mix(c, 0xffb060, 0.22);
    if (x === x0 || x === x1 - 1) c = 0x8e98a4;
    P.px(x, y, c);
  }
  for (let y = front; y < bot; y++) for (let x = x0; x < x1; x++) {
    let c = y === front ? 0xf6fafc : y === bot - 1 ? 0x3e434b : brushed(x, y, 0xd2d9df, 0x9aa4ae, (y - front) / 14);
    if (x === x0) c = mix(c, 0xffffff, 0.3); else if (x === x1 - 1) c = 0x5a646e;
    P.px(x, y, c);
  }
  // liten pommesskylt på fronten
  const fx = x0 + 6;
  P.rect(fx, 86, 8, 7, 0xfdfbf4); P.box(fx, 86, 8, 7, 0x6a747e);
  for (const [dx, dy] of [[2, 1], [4, 1], [3, 2], [5, 2]]) P.px(fx + dx, 86 + dy, 0xffcc2a);
  P.rect(fx + 2, 89, 4, 3, 0xc9323a);
  P.box(x0 - 1, tray - 1, x1 - x0 + 2, bot - tray + 2, 0x2a2d33);
  for (const lx of [x0 + 1, x1 - 3]) P.rect(lx, bot, 2, 2, 0x4a525c);
}
// ---------- passet: lappskenan, brickstapeln och smörpapperet ----------
function paintPass(P, s2) {
  const { x0, x1, top, front, base, trays, paper } = PASS;
  const ry = railY(s2 ? 2 : 1);
  P.hl(RAIL.x0, ry, RAIL.x1 - RAIL.x0, 0xeef3f6); P.hl(RAIL.x0, ry + 1, RAIL.x1 - RAIL.x0, 0x8e98a4); P.darken(RAIL.x0, ry + 2, RAIL.x1 - RAIL.x0, 1, 0.85);
  for (const ex of [RAIL.x0 - 1, RAIL.x1]) P.rect(ex, ry - 1, 1, 4, 0x3e434b);
  // skåpet
  for (let y = top; y < base; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (y === top) c = 0xf6fafc;
    else if (y < front) c = mix(0xdde3e9, 0xc4ccd4, (y - top) / (front - top));
    else if (y === front) c = 0xeef3f6;
    else if (y === front + 1) c = 0x8e98a4;
    else if (y >= base - 3) c = y === base - 1 ? 0x2a2d33 : 0x3e434b;
    else {
      c = brushed(x, y, s2 ? 0xd2d9df : 0xc4ccd4, 0x9aa4ae, (y - front - 2) / (base - front - 5));
      if (s2 && (y === front + 4 || y === front + 5)) c = y === front + 4 ? 0xd8342c : 0xa8201a;
      if (x === x0 + 26 || x === x0 + 27) c = x === x0 + 26 ? 0x6a747e : 0xdde3e9;
      if (!s2 && hash(x >> 1, y >> 1, 83) < 0.015) c = mix(c, 0x8a6a4a, 0.5);
    }
    if (x === x0 || x === x1 - 1) c = 0x4a525c;
    P.px(x, y, c);
  }
  for (const hx of [x0 + 20, x0 + 30]) { P.rect(hx, front + 8, 3, 1, 0xeef3f6); P.rect(hx, front + 9, 3, 1, 0x5a646e); }
  // brickstapeln
  const trayC = s2 ? [0xe0504a, 0xc0302e, 0x7a1a22] : [0xf0b040, 0xd08a20, 0x8a5810];
  P.ell(trays + 0.5, top + 5, 12, 2, 0x2a2d33, 0.3);
  for (let i = 0; i < 6; i++) {
    const y = top + 4 - i * 2, w = 20, bx0 = trays - 10 + (i & 1 ? 0 : 0);
    P.hl(bx0 + 1, y, w - 2, trayC[0]); P.hl(bx0, y + 1, w, trayC[2]); P.px(bx0, y, trayC[1]); P.px(bx0 + w - 1, y, trayC[1]);
  }
  const ty = top + 4 - 6 * 2 - 3;                             // översta brickan ovanifrån
  for (let y = ty; y < ty + 4; y++) for (let x = trays - 10; x < trays + 10; x++) {
    if ((y === ty || y === ty + 3) && (x === trays - 10 || x === trays + 9)) continue;
    P.px(x, y, y === ty || x === trays - 10 ? trayC[0] : x === trays + 9 ? trayC[2] : trayC[1]);
  }
  // smörpapperet: en bunt ark med rutigt tryck och en rulle bakom
  P.rect(paper - 9, top - 9, 18, 4, 0xf6f0e0); P.hl(paper - 9, top - 9, 18, 0xffffff); P.hl(paper - 9, top - 6, 18, 0xc8c0a8);
  P.rect(paper - 11, top - 8, 2, 2, 0x6a747e); P.rect(paper + 9, top - 8, 2, 2, 0x6a747e);
  P.ell(paper + 0.5, top + 5, 12, 2, 0x2a2d33, 0.3);
  for (let i = 0; i < 4; i++) { const y = top + 4 - i; P.hl(paper - 9 + (i & 1), y, 18, i & 1 ? 0xe6dcc4 : 0xf6f0e0); }
  for (let y = top - 3; y < top + 1; y++) for (let x = paper - 9; x < paper + 9; x++) {
    let c = (((x - paper) >> 1) + (y >> 1)) & 1 ? 0xf8f2e4 : (s2 ? 0xe86058 : 0xf0b0a0);
    if (y === top - 3) c = mix(c, 0xffffff, 0.4);
    if (x === paper + 8) c = mul(c, 0.85);
    P.px(x, y, c);
  }
  P.box(paper - 10, top - 4, 20, 9, 0x5a5048, 0.5);
  if (s2) {                                                  // pinglan
    const bx = x0 + 26;
    P.rect(bx - 2, top + 1, 6, 2, 0xe0b040); P.hl(bx - 1, top, 4, 0xffe080); P.px(bx, top - 1, 0x8a6a20); P.px(bx + 1, top - 1, 0x8a6a20);
    P.hl(bx - 3, top + 3, 8, 0x6a5020);
  }
}
function paintTrash(P, s2) {
  P.ell(12, 98, 10, 2, 0x1e1418, 0.35);
  const cols = [0x4a525c, 0x8e98a4, 0xc4ccd4, 0xeef3f6, 0xdde3e9, 0xc4ccd4, 0xb4bec8, 0xaeb6c2, 0xa4aeb8, 0x9aa4ae, 0x8e98a4, 0x7a848e, 0x6a747e, 0x5a646e, 0x4a525c, 0x3e434b];
  for (let y = 84; y < 98; y++) for (let i = 0; i < 16; i++) {
    let c = y === 97 ? 0x3a3e46 : cols[i];
    if (!s2 && (y === 88 || y === 93)) c = mul(c, 0.78);      // räfflad plåttunna
    if (!s2 && (y === 89 || y === 94)) c = mix(c, 0xffffff, 0.2);
    if (!s2 && hash(i, y, 13) < 0.05) c = mix(c, 0x8a6a4a, 0.5);
    P.px(4 + i, y, c);
  }
  if (s2) {                                                  // kromad pedalhink med rundat lock
    for (let y = 79; y < 84; y++) for (let i = 0; i < 16; i++) { if (!inEll(i, y - 79, 8, 5, 8.2, 5)) continue; P.px(4 + i, y, y === 79 ? 0xf6fafc : cols[i]); }
    P.rect(8, 97, 8, 2, 0x2a2d33); P.hl(8, 97, 8, 0x5a646e);
  } else {
    P.hl(3, 82, 18, 0x4a525c); P.hl(3, 83, 18, 0xdde3e9); P.hl(3, 84, 18, 0x8e98a4);
    P.rect(10, 80, 4, 2, 0x5a646e); P.hl(10, 80, 4, 0xaeb6c2);
    P.px(3, 88, 0x3e434b); P.px(20, 88, 0x3e434b);
  }
  P.box(3, s2 ? 83 : 82, 18, s2 ? 16 : 17, 0x2a2d33, 0.6);
}

// ---------- menytavlan ----------
function paintMenu(P, s2, menu) {
  const { x, y, w } = MENU, h = menuH(menu), pitch = menuPitch(menu);
  P.darken(x + 2, y + h, w - 2, 2, 0.8); P.darken(x + w, y + 2, 2, h, 0.82);
  let ink, num, price, title;
  if (s2) {
    // bokstavstavla: svart räfflad filt i kromram, röd rubrikremsa
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const fr = Math.min(xx - x, x + w - 1 - xx, yy - y, y + h - 1 - yy);
      let c;
      if (fr === 0) c = 0x2a2d33;
      else if (fr < 3) c = (xx - x === fr || yy - y === fr) && xx < x + w - fr - 1 && yy < y + h - fr - 1 ? (fr === 1 ? 0xf6fafc : 0xc4ccd4) : (fr === 1 ? 0x6a747e : 0x9aa4ae);
      else c = yy % 3 === 0 ? 0x141318 : yy % 3 === 1 ? 0x24232b : 0x1c1b21;
      if (fr >= 3 && yy < y + 11) c = yy === y + 10 ? 0x7a1410 : mix(0xe0443a, 0xc0281e, (yy - y - 3) / 7);
      P.px(xx, yy, c);
    }
    ink = 0xf4f2ec; num = 0xff8a7a; price = 0xffd23f; title = 0xfff6e8;
  } else {
    // handmålad plywoodskylt i träram
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const fr = Math.min(xx - x, x + w - 1 - xx, yy - y, y + h - 1 - yy);
      let c;
      if (fr === 0) c = 0x2e1c10;
      else if (fr < 3) { c = mix(0x8a5a34, 0x6a4428, hash(xx >> 2, yy >> 1, 3) * 0.8); if (fr === 1 && (xx === x + 1 || yy === y + 1)) c = 0xb88450; }
      else { c = mix(0xf6ead0, 0xe8d8b4, hash(xx >> 3, yy, 7) * 0.6); if (fr === 3) c = mul(c, 0.86); if (hash(xx >> 1, yy >> 1, 9) < 0.03) c = mul(c, 0.94); }
      P.px(xx, yy, c);
    }
    for (const [sx, sy] of [[x + 4, y + 4], [x + w - 6, y + 4], [x + 4, y + h - 6], [x + w - 6, y + h - 6]]) { P.px(sx, sy, 0x8e98a4); P.px(sx + 1, sy + 1, 0x4a525c); }
    ink = 0x3a2418; num = 0xc8302a; price = 0xc8302a; title = 0xc8302a;
  }
  const ttl = t('Meny'), mw = textW(SMALL, ttl);
  text(P, SMALL, ttl, x + (w >> 1) - (mw >> 1), y + 4, title);
  if (!s2) for (let xx = x + (w >> 1) - (mw >> 1) - 2; xx < x + (w >> 1) + (mw >> 1) + 3; xx++) P.px(xx, y + 10, 0xc8302a);
  const two = menuCols(menu) === 2;
  if (two) for (let yy = y + 13; yy < y + h - 4; yy++) P.px(x + (w >> 1), yy, s2 ? 0x3a3944 : 0xc8b490);   // mittlinjen
  menu.forEach((r, i) => {
    const pr = kr(r.price), pw = textW(SMALL, pr);
    if (two) {   // bild, nummer och pris i en halv rad
      const c = menuCell(menu, i);
      text(P, SMALL, String(i + 1), c.x + 14, c.y, num);
      text(P, SMALL, pr, c.x + c.w - 2 - pw, c.y, price);
      return;
    }
    const ry = y + 12 + i * pitch;
    text(P, SMALL, String(i + 1), x + 16, ry, num);
    let nm = t(String(r.name || '')).toUpperCase();
    while (textW(SMALL, nm) > w - 30 - pw && nm.length > 2) nm = nm.slice(0, -1);
    text(P, SMALL, nm, x + 22, ry, ink);
    text(P, SMALL, pr, x + w - 5 - pw, ry, price);
  });
}

// ---------- bänken: skiva, backar, skärbräda, flaskställ ----------
let binArtSafe = (id) => { try { return BA.binArt ? BA.binArt(id) : null; } catch { return null; } };
export function paintBench(stage) {
  const P = new Pix(FW, FH);
  const { x0, x1, top, front, base } = ISL;
  const s2 = stage >= 2;
  for (let y = top; y < base; y++) for (let x = x0; x < x1; x++) P.px(x, y, y < front ? benchTopCol(x, y, s2) : benchFrontCol(x, y, s2));
  P.hl(x0, top - 1, x1 - x0, s2 ? 0x3e434b : 0x5a3a22);
  P.vl(x1 - 1, top, base - top, 0x2a1810);
  // skärbrädan
  const bx0 = 128, bx1 = 152, by0 = 109, by1 = 122;
  P.darken(bx0 + 1, by1, bx1 - bx0, 1, 0.7); P.darken(bx1, by0 + 1, 1, by1 - by0, 0.75);
  for (let y = by0; y < by1; y++) for (let x = bx0; x < bx1; x++) {
    let c = [0xe8c48c, 0xdcb47a, 0xe4bc84][((y - by0) >> 2) % 3];
    if (hash(x >> 2, y, 17) < 0.12) c = mul(c, 0.94);
    if (y === by0 || x === bx0) c = 0xf6dcaa; else if (y === by1 - 1 || x === bx1 - 1) c = 0x9a6a34;
    if ((y === by0 + 2 || y === by1 - 3) && x > bx0 + 1 && x < bx1 - 2) c = mul(c, 0.86);
    P.px(x, y, c);
  }
  P.box(bx0 - 1, by0 - 1, bx1 - bx0 + 2, by1 - by0 + 2, 0x5a3a22, 0.6);
  // stekspaden bredvid brädan
  P.rect(154, 118, 4, 3, 0xdde3e9); P.hl(154, 118, 4, 0xf6fafc); P.hl(154, 120, 4, 0x8e98a4); P.box(153, 117, 6, 5, 0x3e434b);
  P.hl(159, 119, 8, 0x2a1a14); P.hl(159, 120, 8, 0x4a3024); P.px(166, 119, 0x8e98a4);
  // backarnas lägen (ritas klart efter flush, innehållet från burger-art.js)
  for (const b of BINS) {
    const bx = b.x - 5;
    P.ell(b.x + 1, 117, 6, 1.2, 0x2a2026, 0.35);
    P.rect(bx, 108, 11, 9, 0x3e434b);
    P.hl(bx + 1, 109, 9, 0xf6fafc); P.vl(bx + 1, 110, 5, 0xdde3e9); P.vl(bx + 9, 110, 5, 0x8e98a4);
    P.rect(bx + 2, 110, 7, 5, 0x6a747e);
    P.hl(bx + 1, 115, 9, 0xc4ccd4);
  }
  // flaskställ (ketchup, senap, dressing) där det finns plats
  const occ = BINS.map((b) => [b.x - 6, b.x + 6]).concat([[bx0 - 2, 168]]);
  const free = (a, b) => occ.every(([p, q]) => b <= p || a >= q);
  let cx = -1;
  for (const cand of [x1 - 17, x1 - 31, x0 + 3, x0 + 17, 172, 104]) if (free(cand, cand + 14)) { cx = cand; break; }
  if (cx >= 0) {
    P.ell(cx + 7, 121, 8, 1.5, 0x2a2026, 0.35);
    const bottle = (x, c, d, cap) => {
      P.rect(x, 108, 4, 12, c); P.vl(x, 108, 12, mix(c, 0xffffff, 0.35)); P.vl(x + 3, 108, 12, d);
      P.rect(x + 1, 105, 2, 3, cap); P.px(x + 1, 103, cap); P.px(x + 1, 104, cap);
      P.rect(x, 112, 4, 2, mix(c, 0xffffff, 0.55));
    };
    bottle(cx + 1, 0xd8302a, 0x8a1a18, 0xf6f6f0);
    bottle(cx + 5, 0xf0c020, 0xa87c10, 0xd8302a);
    bottle(cx + 9, 0xf6f0e0, 0xc8c0a8, 0x3a9e92);
    P.rect(cx, 117, 14, 3, 0x8e98a4); P.hl(cx, 117, 14, 0xdde3e9); P.box(cx - 1, 116, 16, 5, 0x3e434b);
  }
  const cv = P.flush(), ctx = cv.getContext('2d');
  for (const b of BINS) {
    const art = binArtSafe(b.id);
    if (!art) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(b.x - 3, 110, 7, 5); ctx.clip();
    ctx.drawImage(art, b.x - (art.width >> 1), 112 - (art.height >> 1));
    ctx.restore();
  }
  return cv;
}

// ---------- inredningen (rapporten 17 dec, s6) ----------
// ritar en liten pixelkarta med sel-out-kontur (mörkare ton av grannfärgen mot #2a1c1e)
function stampMap(P, x0, y0, rows, pal) {
  const at = (x, y) => (y >= 0 && y < rows.length && x >= 0 && x < rows[y].length && rows[y][x] !== '.' ? pal[rows[y][x]] : null);
  for (let y = -1; y <= rows.length; y++) for (let x = -1; x <= rows[0].length; x++) {
    const c = at(x, y);
    if (c != null) { P.px(x0 + x, y0 + y, c); continue; }
    const n = at(x + 1, y) ?? at(x - 1, y) ?? at(x, y + 1) ?? at(x, y - 1);
    if (n != null) P.px(x0 + x, y0 + y, mix(mul(n, 0.45), 0x2a1c1e, 0.5));
  }
}
const PLANT = [
  '....a.....', '...aab..a.', '.a.abbcaab', 'aab.bccab.', '.abbccbcc.', 'abbcbccdc.', '.bccdcbcd.', '..cdccdd..', '...cdddc..', '....dd....',
  '..rrrrrr..', '...pppq...', '...ppqq...', '...pqqs...', '....ss....',
];
const PLANT_PAL = { a: 0x9ee05a, b: 0x5ac46a, c: 0x2e8a44, d: 0x1d5a30, r: 0xe8905a, p: 0xd0703a, q: 0xa8542a, s: 0x7a3a1e };
const GOLD_BURGER = [
  '...aaaa...', '.aabbbbaa.', 'abbbbbbbbc', 'bbbbbbbbcc', 'dddddddddd', 'eeeeeeeeee', 'bbbbbbbbcc', '.cccccccc.',
  '...ffff...', '....ff....', '..gggggg..', '.gggggghh.',
];
const TREE = [
  '.....s.....', '....sys....', '.....a.....', '....aab....', '...aabbr...', '....abb....', '...aabbbc..', '..aaybbcc..', '...abbcc...',
  '..aabbrccd.', '.aabbbcccd.', '..abbccdd..', '.aaybbccrdd', 'aabbbcccddd', '....ttt....', '...uuuuu...',
];
const TREE_PAL = { s: 0xffe060, y: 0xffd23f, a: 0x7ad85a, b: 0x3ea84a, c: 0x2a7a3c, d: 0x1d5a30, r: 0xe8463c, t: 0x7a4a2a, u: 0xc8302a };
const GOLD_PAL = { a: 0xfff8c0, b: 0xf6d050, c: 0xc89a28, d: 0xa8701a, e: 0xffe680, f: 0xc89a28, g: 0x8a5a30, h: 0x5a3a20 };
function paintDecorItems(P, s2, d, mh) {
  const floor = s2 ? 104 : 112;
  if (d.vaxter) for (const cx of s2 ? [300, 372] : [274, 372]) { P.ell(cx, floor, 6, 1.6, 0x1e1418, 0.35); stampMap(P, cx - 5, floor - PLANT.length, PLANT, PLANT_PAL); }
  if (d.gran) { const cx = s2 ? 311 : 300; P.ell(cx, floor, 6, 1.6, 0x1e1418, 0.35); stampMap(P, cx - 5, floor - TREE.length, TREE, TREE_PAL); }
  if (d.guld) { const cx = s2 ? 353 : 330; P.ell(cx, floor, 6, 1.6, 0x1e1418, 0.35); stampMap(P, cx - 5, floor - GOLD_BURGER.length, GOLD_BURGER, GOLD_PAL); }
  if (d.neon) {
    // rosa neonrör runt menytavlan: ytterkant mörkare rosa, inre rad nästan vit
    const x0 = MENU.x - 3, x1 = MENU.x + MENU.w + 1, y0 = MENU.y - 3, y1 = MENU.y + mh + 1;
    for (let x = x0; x <= x1; x++) { P.px(x, y0, 0xff4a90); P.px(x, y0 + 1, 0xffd0e4); P.px(x, y1, 0xffd0e4); P.px(x, y1 + 1, 0xff4a90); }
    for (let y = y0; y <= y1 + 1; y++) { P.px(x0, y, 0xff4a90); P.px(x0 + 1, y, 0xffd0e4); P.px(x1, y, 0xffd0e4); P.px(x1 + 1, y, 0xff4a90); }
  }
}

// ---------- bord och stolar ----------
export function paintTable(stage, d = null) {
  const P = new Pix(28, 22);
  const s2 = stage >= 2;
  const gold = !!d?.guld;
  if (s2) {
    // formicabord med kromkant på en kromfot
    P.rect(12, 11, 4, 9, 0xaeb6c2); P.vl(12, 11, 9, 0xeef3f6); P.vl(15, 11, 9, 0x6a747e);
    P.rect(7, 19, 14, 2, 0x8e98a4); P.hl(7, 19, 14, 0xdde3e9); P.hl(6, 21, 16, 0x2a2d33);
    for (let y = 2; y < 9; y++) for (let x = 0; x < 27; x++) {
      let c = mix(0xfbf8f0, 0xeae4d6, (y - 2) / 7);
      if (hash(x, y, 17) < 0.07) c = (x + y) & 1 ? 0xf0a0a0 : 0x9ad8c8;   // formicaprickar
      if (y === 2) c = mix(c, 0xffffff, 0.5);
      P.px(x, y, c);
    }
    if (gold) { P.hl(0, 9, 27, 0xfff0a0); P.hl(0, 10, 27, 0xf0c040); P.hl(0, 11, 27, 0xb8801c); }
    else { P.hl(0, 9, 27, 0xf6fafc); P.hl(0, 10, 27, 0xaeb6c2); P.hl(0, 11, 27, 0x6a747e); }
    // servettställ och salt/peppar
    P.rect(20, 1, 5, 5, 0xc4ccd4); P.hl(20, 1, 5, 0xf6fafc); P.rect(21, 0, 3, 2, 0xffffff); P.box(19, 0, 7, 7, 0x2a2d33, 0.7);
    P.rect(2, 3, 2, 3, 0xf6f6f0); P.px(2, 2, 0x8e98a4); P.rect(4, 3, 2, 3, 0x3a3a40); P.px(4, 2, 0x8e98a4);
    P.box(0, 1, 27, 12, 0x2a2026);
  } else {
    // bord av staplade lastpallar
    for (let y = 2; y < 9; y++) for (let x = 0; x < 27; x++) {
      const pl = x % 7;
      let c = pl === 6 ? 0x5a3a20 : [0xdcb47a, 0xd0a86c, 0xe2bc84, 0xc89c60][((x / 7) | 0) % 4];
      if (pl !== 6 && hash(x >> 1, y, 21) < 0.1) c = mul(c, 0.92);
      if (y === 2 && pl !== 6) c = mix(c, 0xffffff, 0.25);
      P.px(x, y, c);
    }
    for (let y = 9; y < 21; y++) for (let x = 0; x < 27; x++) {
      const ly = (y - 9) % 4;
      let c;
      if (ly === 0) c = y === 9 ? 0xc89c60 : 0xb88a50;          // däckbräda
      else if (x < 4 || (x >= 11 && x < 16) || x >= 23) c = ly === 1 ? 0xa87a44 : 0x8a6234;   // klotsar
      else c = 0x2a1a12;
      if (hash(x, y, 23) < 0.06) c = mul(c, 0.88);
      P.px(x, y, c);
    }
    P.hl(0, 21, 27, 0x2a1a12);
    if (gold) { P.hl(0, 9, 27, 0xfff0a0); P.hl(0, 10, 27, 0xf0c040); }
    // ketchup och senap
    P.rect(21, 0, 2, 6, 0xd8302a); P.px(21, 0, 0xff7a6a); P.rect(24, 1, 2, 5, 0xf0c020); P.px(24, 1, 0xfff0a0);
    P.box(20, -1, 7, 8, 0x2a1a12, 0.5);
    P.box(0, 1, 27, 21, 0x2a1a12);
  }
  P.erase(0, 1, 1, 1); P.erase(26, 1, 1, 1);
  if (d?.blommor) {
    // en vas med två blommor mitt på bordet
    P.rect(12, 4, 3, 4, 0xa8d8e8); P.vl(12, 4, 4, 0xe0f4fa); P.hl(12, 7, 3, 0x6a9ab0);
    P.vl(12, 1, 3, 0x45b964); P.vl(14, 2, 2, 0x45b964);
    P.rect(11, 0, 2, 2, 0xff5a7a); P.px(11, 0, 0xffa0b4); P.rect(14, 1, 2, 2, 0xffd23f); P.px(14, 1, 0xfff0a0);
    P.vl(11, 4, 4, 0x4a6a7a); P.vl(15, 4, 4, 0x4a6a7a);
  }
  return P.flush();
}
export function paintChair(stage) {
  const P = new Pix(16, 26);
  if (stage >= 2) {
    // rött vinylbås med kromkant
    for (let y = 0; y < 16; y++) for (let x = 1; x < 15; x++) {
      if (y < 2 && (x === 1 || x === 14)) continue;
      let c = (x - 1) % 4 === 0 ? 0x9a1e1c : mix(0xf05a50, 0xc0302a, (y / 16) * 0.8 + ((x - 1) % 4 === 3 ? 0.25 : 0));
      if (y === 0) c = 0xff8a7a;
      P.px(x, y, c);
    }
    P.hl(0, 16, 16, 0xf6fafc); P.hl(0, 17, 16, 0xaeb6c2);
    P.rect(0, 18, 16, 3, 0xd8342c); P.hl(0, 18, 16, 0xff7a6a); P.hl(0, 20, 16, 0x8e1e1a);
    P.rect(1, 21, 14, 4, 0x3a2a2c); P.hl(1, 24, 14, 0x8e98a4);
    P.box(0, 0, 16, 26, 0x1e1418, 0.6);
  } else {
    // fruktlåda på högkant
    for (let y = 6; y < 26; y++) for (let x = 1; x < 15; x++) {
      const ly = (y - 6) % 5;
      let c = ly === 4 ? 0x3a2414 : x < 3 || x > 12 ? (x < 3 ? 0xc8a068 : 0x8a6234) : ly === 0 ? 0xe2bc84 : 0xd0a86c;
      if (hash(x >> 1, y, 31) < 0.08) c = mul(c, 0.9);
      P.px(x, y, c);
    }
    P.rect(5, 12, 6, 3, 0xc8302a); P.px(6, 13, 0xf6ead0); P.px(9, 13, 0xf6ead0);   // stämpel
    P.box(1, 6, 14, 20, 0x2a1a12);
  }
  return P.flush();
}

// ---------- dekor framför (sorteras med personerna) ----------
export function paintDecor(stage) {
  const s2 = stage >= 2;
  const S = new Pix(28, 24, SIGN.x - 14, SIGN.y - 22);
  S.ell(SIGN.x, SIGN.y, 12, 2, 0x1e1418, 0.35);
  const words = t('Ta med').toUpperCase().split(' ');
  const w0 = textW(SMALL, words[0]), l2 = words.slice(1).join(' '), w1 = textW(SMALL, l2);
  // 1.1: ryms inte ordet på skylten (MITNEHMEN, À EMPORTER …) ritas en påse i stället för texten
  const fits = w0 <= 17 && w1 <= 17;
  const bag = (cx, cy) => ['r.r.r.r', 'rrrrrrb', 'rrrrrrb', 'rwwwwrb', 'rrrrrrb', 'bbbbbbb'].forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] !== '.') S.px(cx - 3 + i, cy + j, row[i] === 'r' ? 0xd8b07a : row[i] === 'w' ? 0xc8302a : 0xa87c48); });
  if (s2) {
    // krom-A-skylt med röd emaljskiva
    S.line(SIGN.x - 11, SIGN.y - 1, SIGN.x - 9, SIGN.y - 19, 0x8e98a4); S.line(SIGN.x + 11, SIGN.y - 1, SIGN.x + 9, SIGN.y - 19, 0x6a747e);
    S.rect(SIGN.x - 10, SIGN.y - 19, 21, 16, 0xc4ccd4); S.hl(SIGN.x - 10, SIGN.y - 19, 21, 0xf6fafc); S.vl(SIGN.x - 10, SIGN.y - 19, 16, 0xeef3f6);
    for (let y = SIGN.y - 17; y < SIGN.y - 5; y++) for (let x = SIGN.x - 8; x < SIGN.x + 9; x++) S.px(x, y, mix(0xe0443a, 0xb82820, (y - SIGN.y + 17) / 12));
    S.box(SIGN.x - 11, SIGN.y - 20, 23, 18, 0x2a2d33);
    if (fits) { text(S, SMALL, words[0], SIGN.x - (w0 >> 1), SIGN.y - 16, 0xfff6e8); text(S, SMALL, l2, SIGN.x - (w1 >> 1), SIGN.y - 10, 0xffd23f); } else bag(SIGN.x, SIGN.y - 14);
  } else {
    // handmålad plywoodskylt lutad mot vagnen
    S.line(SIGN.x - 10, SIGN.y - 1, SIGN.x - 8, SIGN.y - 20, 0x5a3a20); S.line(SIGN.x + 10, SIGN.y - 1, SIGN.x + 8, SIGN.y - 20, 0x5a3a20);
    for (let y = SIGN.y - 20; y < SIGN.y - 3; y++) for (let x = SIGN.x - 10; x < SIGN.x + 11; x++) {
      let c = mix(0xf6ead0, 0xe2d0a8, hash(x >> 2, y, 7) * 0.6);
      if (y === SIGN.y - 20 || x === SIGN.x - 10) c = 0xfff6e0; else if (x === SIGN.x + 10 || y === SIGN.y - 4) c = 0xb8a070;
      P2(S, x, y, c);
    }
    S.box(SIGN.x - 11, SIGN.y - 21, 23, 19, 0x3a2414);
    for (let x = SIGN.x - 8; x < SIGN.x + 9; x++) { S.px(x, SIGN.y - 18, 0xc8302a); S.px(x, SIGN.y - 6, 0xc8302a); }
    if (fits) { text(S, SMALL, words[0], SIGN.x - (w0 >> 1), SIGN.y - 16, 0xc8302a); text(S, SMALL, l2, SIGN.x - (w1 >> 1), SIGN.y - 11, 0x3a2418); } else bag(SIGN.x, SIGN.y - 15);
  }
  const out = { sign: stage >= 3 ? null : S.flush(), signAt: [SIGN.x - 14, SIGN.y - 22], extra: [] };   // drive-in: bilarna tar med, ingen TA MED-skylt
  if (!s2) {
    // gasolflaskan vid vagnens bakhjul
    const GX = 270, GY = 206;
    const B = new Pix(14, 22, GX - 7, GY - 20);
    B.ell(GX, GY, 6, 1.5, 0x1e1418, 0.4);
    for (let y = GY - 15; y < GY; y++) for (let x = GX - 5; x < GX + 5; x++) {
      if ((y === GY - 15 || y === GY - 1) && (x === GX - 5 || x === GX + 4)) continue;
      const k = (x - GX + 5) / 10;
      B.px(x, y, y === GY - 10 ? 0xc8c0b0 : k < 0.2 ? 0x8ac0e8 : k > 0.75 ? 0x2a5a8a : 0x4a8ac8);
    }
    B.rect(GX - 2, GY - 19, 4, 4, 0x8e98a4); B.hl(GX - 2, GY - 19, 4, 0xdde3e9); B.px(GX + 2, GY - 18, 0x3e434b);
    B.box(GX - 6, GY - 16, 12, 17, 0x1e2a3a, 0.7);
    out.extra.push({ img: B.flush(), at: [GX - 7, GY - 20], fy: GY });
  } else {
    // tuggummiautomat
    const GX = 200, GY = 207;
    const B = new Pix(18, 34, GX - 9, GY - 33);
    B.ell(GX, GY, 7, 1.8, 0x1e1418, 0.4);
    B.rect(GX - 2, GY - 12, 4, 11, 0xc4ccd4); B.vl(GX - 2, GY - 12, 11, 0xf6fafc); B.vl(GX + 1, GY - 12, 11, 0x6a747e);
    B.rect(GX - 5, GY - 2, 10, 2, 0x8e98a4); B.hl(GX - 5, GY - 2, 10, 0xdde3e9);
    B.rect(GX - 5, GY - 18, 10, 6, 0xd8342c); B.vl(GX - 5, GY - 18, 6, 0xf0645a); B.vl(GX + 4, GY - 18, 6, 0x8e1e1a); B.rect(GX - 1, GY - 16, 3, 2, 0xc4ccd4);
    for (let y = GY - 31; y < GY - 18; y++) for (let x = GX - 7; x < GX + 7; x++) {
      const d = Math.hypot(x + 0.5 - GX, y + 0.5 - (GY - 24.5));
      if (d > 6.6) continue;
      let c = d > 5.8 ? 0x8ab0c0 : [0xff5a4a, 0xffd23f, 0x6ad86a, 0x5ab8f0, 0xf6f6f0, 0xff8ac0][(hash(x >> 1, y >> 1, 41) * 6) | 0];
      if (d < 5.8 && ((x + y) & 1) && hash(x, y, 42) < 0.3) c = mul(c, 0.8);
      B.px(x, y, c);
    }
    B.px(GX - 3, GY - 28, 0xffffff); B.px(GX - 4, GY - 27, 0xffffff);
    B.rect(GX - 2, GY - 32, 4, 2, 0xd8342c);
    out.extra.push({ img: B.flush(), at: [GX - 9, GY - 33], fy: GY });
  }
  return out;
}
const P2 = (S, x, y, c) => S.px(x, y, c);

// ---------- ljus ----------
export function lampGlow(stage) {
  const P = new Pix(FW, FH);
  const { x0, x1, lamp, tray } = WARM, wx = (x0 + x1) / 2;
  P.ell(wx, (lamp + tray) / 2 + 4, 12, 22, 0xff8a30, 0.14, 4);
  P.ell(wx, tray + 3, 12, 4, 0xffb060, 0.35, 4);
  if (stage >= 2) {
    P.ell(150, 37, 30, 18, 0xff6a50, 0.2, 4);
    P.ell(150, 52, 22, 6, 0xff4a90, 0.12, 3);
    P.ell(329, 94, 18, 15, 0xffb040, 0.18, 4);
  } else {
    P.ell(124, 38, 30, 22, 0xffe8a0, 0.2, 4);
    P.ell(124, 96, 40, 8, 0xffe0a0, 0.08, 3);
    for (const b of TUBES.slice(1)) P.ell(b.x + 1, b.y + 1, 4, 4, 0xfff0b0, 0.3, 3);
  }
  return P.flush();
}
let NEON_OFF = null;
export function drawLights(ctx, stage, tm, offIx = -1) {
  if (stage >= 2) {
    // neontexten flimrar ibland till
    const k = Math.floor(tm * 9);
    if (hash(k, 0, 77) < 0.035 || (hash(k >> 3, 1, 78) < 0.06 && (k & 1))) {
      if (!NEON_OFF) { const P = new Pix(FW, FH); for (const [x, y] of neonText()) P.px(x, y, 0x6a3a52); NEON_OFF = P.flush(); }
      ctx.drawImage(NEON_OFF, 0, 0);
    }
    // jukeboxens bubbelrör
    for (const sx of [320, 336]) for (let i = 0; i < 3; i++) {
      const y = 103 - (((tm * 9 + i * 5 + sx) % 15) | 0) - 2;
      ctx.fillStyle = '#fff4d0'; ctx.fillRect(sx + 1, y, 1, 1);
    }
    return;
  }
  TUBES.forEach((b, i) => {
    const off = i === offIx;
    if (b.bulb) {
      ctx.fillStyle = off ? '#8a8476' : '#fff4c8'; ctx.fillRect(b.x - 1, b.y, 3, 3);
      ctx.fillStyle = off ? '#6a665c' : '#ffd880'; ctx.fillRect(b.x, b.y + 3, 1, 1);
      if (!off) { ctx.fillStyle = '#ffffff'; ctx.fillRect(b.x - 1, b.y, 1, 1); }
      return;
    }
    const tw = hash(i, Math.floor(tm * 2.3), 91) > 0.88;
    ctx.fillStyle = off ? '#8a8476' : tw ? '#ffffff' : '#fff0b0'; ctx.fillRect(b.x, b.y, 2, 2);
    ctx.fillStyle = off ? '#6a665c' : '#ffd870'; ctx.fillRect(b.x + 1, b.y + 1, 1, 1);
  });
}
// ljusslingans lampor finns i TUBES först när steg 1 har målats; fyll dem direkt också
paintLights({ px() {}, rect() {} });
