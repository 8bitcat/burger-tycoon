// Appikonen och startbilden till Xcode-projektet: en stor, saftig pixelburgare (sesambröd, sallad, tomat, smält
// cheddar, två biffar) framför en röd neonring på en turkos dinervägg, stående på en krämvit diskbänk med kromkant
// och rött vinyl. Egen bild, ingen text, inget varumärke. Ritas i 128×128 spelpixlar i Node (inget beroende av
// spelets js/) och förstoras 8× med heltal (pixelskarpt). Sparas som RGB-PNG utan alfakanal (Apple nekar ikoner med
// alfa) med en egen liten PNG-kodare.
//   node app/tools/ikon.mjs
//   - ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png   1024×1024 RGB
//   - Splash.imageset/splash-2732x2732*.png                               mörk startbild med burgaren i mitten
//   - app/out/ikon.png                                                    för granskning
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XC = path.join(APP, 'ios/App/App/Assets.xcassets'), OUT = path.join(APP, 'out');
fs.mkdirSync(OUT, { recursive: true });

// ---------- RGB-PNG (färgtyp 2, ingen alfa) ----------
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function pngRGB(w, h, rgb) {   // rgb: Int32Array med 0xRRGGBB per pixel
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) { const v = rgb[y * w + x], o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = (v >> 16) & 255; raw[o + 1] = (v >> 8) & 255; raw[o + 2] = v & 255; }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- färghjälp ----------
const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
const rgb = (r, g, b) => (cl(r) << 16) | (cl(g) << 8) | cl(b);
const R = (c) => (c >> 16) & 255, Gc = (c) => (c >> 8) & 255, B = (c) => c & 255;
const mix = (a, b, t) => rgb(R(a) + (R(b) - R(a)) * t, Gc(a) + (Gc(b) - Gc(a)) * t, B(a) + (B(b) - B(a)) * t);
const mul = (c, k) => rgb(R(c) * k, Gc(c) * k, B(c) * k);
const add = (c, d, k) => rgb(R(c) + R(d) * k, Gc(c) + Gc(d) * k, B(c) + B(d) * k);
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
// tre toner med ordnad dither mellan dem (ljus 0..1)
const ton = (x, y, lt, [mork, mitt, ljus]) => { const t = lt + (bayer(x, y) - 0.5) * 0.18; return t > 0.68 ? ljus : t < 0.3 ? mork : mitt; };

const N = 128;
const CX = 64;   // burgarens mitt

// ---------- burgaren som sprite (genomskinlig = -1) ----------
const SW = 108, SH = 86, SOX = CX - SW / 2;   // spritens ruta i ikonen: x 10..117
const S = new Int32Array(SW * SH).fill(-1);
const sset = (x, y, c) => { if (x >= 0 && y >= 0 && x < SW && y < SH) S[y * SW + x] = c; };
const sget = (x, y) => (x >= 0 && y >= 0 && x < SW && y < SH ? S[y * SW + x] : -1);
const sc = SW / 2;   // spritens mitt-x

// lagren uppifrån och ned (y i spriten). Varje lager: topp, höjd, halvbredd
const L = {
  bun: { y: 3, h: 30, hw: 44 },
  sallad: { y: 31, h: 6 },
  tomat: { y: 36, h: 5 },
  ost1: { y: 40, h: 4 },
  biff1: { y: 43, h: 12, hw: 43 },
  ost2: { y: 54, h: 4 },
  biff2: { y: 57, h: 12, hw: 43 },
  botten: { y: 68, h: 14, hw: 42 },
};

// biffar: rundade sidor, grillränder, saftglans, knaprig kant
function biff({ y: y0, h, hw }, seed) {
  for (let yy = 0; yy < h; yy++) {
    const v = (yy + 0.5) / h * 2 - 1;                 // -1 topp .. 1 botten
    const w = hw * Math.sqrt(1 - Math.pow(Math.abs(v), 3.2));
    for (let x = Math.floor(sc - w); x < Math.ceil(sc + w); x++) {
      const u = (x + 0.5 - sc) / w;
      const lt = 0.62 - v * 0.42 - u * 0.18;
      let c = ton(x, yy + y0, lt, [0x3e1c10, 0x6a3418, 0x8e4a24]);
      const n = hash(x, yy, seed);
      if (n < 0.035) c = 0x2a120a;                       // knaprigt
      else if (n > 0.965 && v < 0.2) c = 0xb06a38;      // ljusa korn
      if (v < -0.55 && Math.abs(u) < 0.9 && hash(x >> 1, yy, seed + 3) < 0.35) c = 0xa8603a;   // stekskorpan överst
      if (v > -0.2 && v < 0.35 && Math.abs(u) < 0.75 && ((x + yy * 2) % 9 === 0)) c = 0x2a120a;   // grillränder
      if (Math.abs(u) > 0.94) c = mul(c, 0.78);
      sset(x, yy + y0, c);
    }
  }
  // saftglans
  for (const [dx, dy] of [[-27, 3], [-26, 3], [-25, 3], [-12, 2], [-11, 2], [10, 3], [23, 3], [24, 3]]) sset(Math.round(sc + dx), y0 + dy, 0xd9905a);
}

// smält cheddar: platta som sticker ut lite, med droppar som rinner ned över biffen under
function ost({ y: y0, h }, hw, droppar) {
  for (let yy = 0; yy < h; yy++) {
    const ww = hw + (yy === 0 ? -2 : 0);
    for (let x = Math.floor(sc - ww); x < Math.ceil(sc + ww); x++) {
      const u = (x + 0.5 - sc) / ww;
      const c = yy === 0 ? 0xffe46a : yy >= h - 1 ? 0xe8901a : (u < -0.6 ? 0xffd23a : 0xffc21e);
      sset(x, y0 + yy, c);
    }
  }
  // hörnen hänger ned över biffkanten som en smält skiva (trekant som blir smalare nedåt)
  for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {
    const bredd = 5 - Math.floor(k * 0.8);
    for (let j = 0; j < bredd; j++) {
      const x = Math.round(sc + sd * (hw - 1 - j)) - (sd > 0 ? 1 : 0);
      sset(x, y0 + h + k, j === bredd - 1 || k === 5 ? 0xe8901a : (sd < 0 ? 0xffd23a : 0xffc21e));
    }
  }
  for (const [dx, len] of droppar) for (let k = 0; k < len; k++) {
    const x = Math.round(sc + dx);
    sset(x, y0 + h + k, k === len - 1 ? 0xe8901a : 0xffc21e);
    sset(x + 1, y0 + h + k, k >= len - 2 ? 0xd8801a : 0xf0a81a);
    if (k < len - 2) sset(x - 1, y0 + h + k, 0xffd84a);
  }
}

// --- bottenbrödet
{
  const { y: y0, h, hw } = L.botten;
  for (let yy = 0; yy < h; yy++) {
    const v = (yy + 0.5) / h;                                       // 0 topp .. 1 botten
    const w = hw * Math.pow(1 - Math.pow(Math.abs(v * 2 - 1), 3.5), 1 / 3.5) * (1 - v * 0.04);
    for (let x = Math.floor(sc - w); x < Math.ceil(sc + w); x++) {
      const u = (x + 0.5 - sc) / w;
      let c;
      if (v < 0.28) c = ton(x, yy, 0.75 - u * 0.2, [0xd8a060, 0xeec080, 0xf8d8a0]);   // snittytan (ljus inuti)
      else c = ton(x, yy, 0.78 - v * 0.5 - u * 0.25, [0x9a4e18, 0xc06a24, 0xdc8a36]);
      sset(x, y0 + yy, c);
    }
  }
}
biff(L.biff2, 11);
ost(L.ost2, 44, [[-24, 6], [-6, 4], [17, 7], [30, 3]]);
biff(L.biff1, 23);
ost(L.ost1, 45, [[-31, 4], [-15, 7], [4, 3], [24, 6]]);

// --- tomatskivor: röda skivor som syns i kanten
{
  const { y: y0, h } = L.tomat;
  for (let yy = 0; yy < h; yy++) for (let x = Math.round(sc - 46); x < Math.round(sc + 46); x++) {
    const u = (x - sc) / 46;
    const edge = Math.abs(u) > 0.97 && (yy === 0 || yy === h - 1);
    if (edge) continue;
    let c = yy <= 1 ? 0xf0584a : yy >= h - 2 ? 0xa81c1c : 0xd8302a;
    if (yy >= 2 && yy <= 3 && hash(x, yy, 5) < 0.18) c = 0xf8c070;   // kärnor
    sset(x, y0 + yy, c);
  }
}

// --- sallad: krusig grön kant som sticker ut under brödet
{
  const { y: y0, h } = L.sallad;
  for (let x = Math.round(sc - 49); x < Math.round(sc + 49); x++) {
    const u = (x - sc) / 49;
    const vag = Math.round(1.2 + 1.3 * Math.sin(x * 0.95) + 0.8 * Math.sin(x * 0.37 + 1));
    const ned = h - 2 + vag - (Math.abs(u) > 0.93 ? 2 : Math.abs(u) > 0.86 ? 1 : 0);
    for (let yy = 0; yy < ned; yy++) {
      let c = yy >= ned - 1 ? 0x2a7a22 : yy >= ned - 2 ? 0x46a832 : hash(x, yy, 7) < 0.2 ? 0x9ae860 : 0x62c63c;
      if ((x + 3) % 11 === 0 && yy > 1) c = 0xb8f088;   // ljusa nerver
      sset(x, y0 + yy, c);
    }
  }
}

// --- toppbrödet: kupol med glans och sesamfrön
{
  const { y: y0, h, hw } = L.bun;
  for (let yy = 0; yy < h; yy++) {
    const v = (h - yy - 0.5) / h;                 // 1 topp .. 0 underkant
    let w = hw * Math.pow(1 - Math.pow(v, 2.3), 1 / 2.3);
    if (yy >= h - 3) w -= (yy - (h - 4)) * 1.2;   // rundad underkant
    for (let x = Math.floor(sc - w); x < Math.ceil(sc + w); x++) {
      const u = (x + 0.5 - sc) / Math.max(w, 1);
      const lt = 0.42 + v * 0.55 - u * 0.32 - (yy >= h - 4 ? 0.3 : 0);
      let c = ton(x, yy, lt, [0xb0581a, 0xd8802c, 0xf0a648]);
      if (lt > 0.92) c = 0xfcc870;                             // glansen uppe till vänster
      if (Math.abs(u) > 0.96) c = mul(c, 0.82);
      sset(x, y0 + yy, c);
    }
  }
  // stor glansfläck
  for (let yy = 6; yy < 13; yy++) for (let x = Math.round(sc - 30); x < Math.round(sc - 12); x++) {
    const e = ((x - (sc - 21)) / 9) ** 2 + ((yy - 9) / 3.2) ** 2;
    if (e < 1 && sget(x, y0 + yy) !== -1) sset(x, y0 + yy, e < 0.45 ? 0xffe0a0 : 0xfcc870);
  }
  // sesamfrön: små ovaler med skugga, glesare mot kanterna
  const fron = [[-26, 7], [-13, 4], [0, 2], [13, 4], [25, 7], [-33, 14], [-19, 11], [-6, 9], [7, 10], [20, 12], [32, 15], [-25, 19], [-11, 17], [2, 16], [15, 18], [28, 20], [-37, 22], [-16, 24], [8, 23], [22, 25]];
  for (const [dx, dy] of fron) {
    const x = Math.round(sc + dx), y = y0 + dy;
    const lut = dx < 0 ? 1 : -1;
    sset(x, y, 0xfff6dc); sset(x + 1, y, 0xfff0cc); sset(x + 2, y, 0xf0dcae);
    sset(x + (lut > 0 ? 0 : 1), y - 1, 0xfffaf0);
    sset(x + 1, y + 1, 0x9a4a16); sset(x + 2, y + 1, 0x9a4a16);   // skugga
  }
}

// kontur: mörk ton av grannpixeln (som spelets sel-out)
const SO = S.slice();
for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
  if (S[y * SW + x] !== -1) continue;
  for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) { const v = sget(x + dx, y + dy); if (v !== -1) { SO[y * SW + x] = mix(mul(v, 0.38), 0x1a1016, 0.45); break; } }
}

// ---------- bakgrunden ----------
const IMG = new Int32Array(N * N);
const RING = { x: 64, y: 58, r: 52 };   // neonringen bakom burgaren
const DISK = 104;                         // diskbänkens överkant
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  let c;
  if (y < DISK) {
    // turkos vägg med solfjäder (diner) och ljuskägla i mitten
    const a = Math.atan2(y - RING.y, x - RING.x), d = Math.hypot(x - RING.x, y - RING.y);
    const stråle = Math.floor((a + Math.PI) / (Math.PI / 9)) & 1;
    c = stråle ? 0x168a8a : 0x0f7276;
    c = mul(c, 1.12 - Math.min(d, 90) / 90 * 0.55 + (bayer(x, y) - 0.5) * 0.08);
    // neonens röda sken på väggen
    const nd = Math.abs(d - RING.r);
    if (nd < 14) c = add(c, 0xff2a4a, 0.42 * Math.pow(1 - nd / 14, 2));
    // neonröret: vit kärna, rosa-rött rör
    if (nd < 1.1) c = 0xfff0f2; else if (nd < 2.1) c = 0xff7a8c; else if (nd < 2.9) c = 0xe8203e;
  } else if (y < DISK + 2) c = y === DISK ? 0xf4fbff : 0xc8d6de;            // krom överkant
  else if (y < DISK + 12) {                                                  // krämvit bänkskiva med boomerangprickar
    const v = (y - DISK - 2) / 10;
    c = mix(0xf6ead0, 0xe2cfa8, v);
    if (y === DISK + 5 || y === DISK + 9) { const k = (x + (y === DISK + 9 ? 9 : 0)) % 18; if (k < 2) c = 0x2aa8a8; else if (k >= 9 && k < 11) c = 0xe8484a; }
    c = mul(c, 1 - (bayer(x, y) - 0.5) * 0.05);
  } else if (y < DISK + 14) c = y === DISK + 12 ? 0xe8f2f8 : 0x8a9aa4;     // krom framkant
  else {                                                                     // rött vinyl med sömmar
    c = (x % 8 === 0) ? 0x8a1420 : ((x % 8) < 3 ? 0xd8343c : 0xc02830);
    if (y === DISK + 14) c = mul(c, 0.7);
  }
  IMG[y * N + x] = c;
}
// skugga under burgaren på bänken
for (let y = DISK + 1; y < DISK + 10; y++) for (let x = 0; x < N; x++) {
  const e = ((x + 0.5 - CX) / 48) ** 2 + ((y + 0.5 - (DISK + 3)) / 5) ** 2;
  if (e < 1) IMG[y * N + x] = mix(IMG[y * N + x], 0x4a2a1a, 0.55 * (1 - e));
}
// små neonstjärnor i hörnen (gnistor)
const STJ = [[16, 16, 0xfff27a], [112, 18, 0x7af8ff], [118, 98, 0xfff27a], [9, 96, 0x7af8ff]];
for (const [sx, sy, col] of STJ) {
  for (let k = -3; k <= 3; k++) { const t = Math.abs(k) === 3 ? 0.45 : 1; IMG[sy * N + sx + k] = mix(IMG[sy * N + sx + k], col, t); IMG[(sy + k) * N + sx] = mix(IMG[(sy + k) * N + sx], col, t); }
  IMG[sy * N + sx] = 0xffffff;
}
// burgaren ovanpå
const BY = DISK + 3 - SH;   // brödets underkant står på bänken
for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
  const v = SO[y * SW + x]; if (v === -1) continue;
  const ix = SOX + x, iy = BY + y;
  if (ix >= 0 && iy >= 0 && ix < N && iy < N) IMG[iy * N + ix] = v;
}

// ---------- utdata ----------
const scaleUp = (src, w, h, k, bg = 0) => { const W = w * k, o = new Int32Array(W * h * k); for (let y = 0; y < h * k; y++) for (let x = 0; x < W; x++) { const v = src[((y / k) | 0) * w + ((x / k) | 0)]; o[y * W + x] = v === -1 ? bg : v; } return o; };
const iconPng = pngRGB(1024, 1024, scaleUp(IMG, N, N, 8));
fs.writeFileSync(path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), iconPng);
fs.writeFileSync(path.join(OUT, 'ikon.png'), iconPng);
// liten förhandsvisning i hemskärmsstorlek (60 pt @3 = 180 px), bara för granskning
const small = new Int32Array(180 * 180);
for (let y = 0; y < 180; y++) for (let x = 0; x < 180; x++) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let yy = Math.floor(y * N / 180); yy < Math.ceil((y + 1) * N / 180); yy++) for (let xx = Math.floor(x * N / 180); xx < Math.ceil((x + 1) * N / 180); xx++) { const v = IMG[yy * N + xx]; r += R(v); g += Gc(v); b += B(v); n++; }
  small[y * 180 + x] = rgb(r / n, g / n, b / n);
}
fs.writeFileSync(path.join(OUT, 'ikon-180.png'), pngRGB(180, 180, small));

// startbilden: spelets mörka ram (#100e15) med burgaren i mitten, 8×
const SP = 2732, sp = new Int32Array(SP * SP).fill(0x100e15);
const ox = (SP >> 1) - SW * 4, oy = (SP >> 1) - SH * 4;
for (let y = 0; y < SH * 8; y++) for (let x = 0; x < SW * 8; x++) {
  const v = SO[((y / 8) | 0) * SW + ((x / 8) | 0)];
  if (v !== -1) sp[(oy + y) * SP + ox + x] = v;
}
const splashPng = pngRGB(SP, SP, sp);
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.writeFileSync(path.join(XC, 'Splash.imageset', f), splashPng);
console.log(`✓ ikon 1024×1024 RGB (${(iconPng.length / 1e3).toFixed(0)} kB) och startbild 2732×2732`);
