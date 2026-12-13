// Appikonen och startbilden till Xcode-projektet, ritade med spelets egen pizza (js/pizza-art.js, samma
// burgertycoon som i spelet) på en rödvit rutig duk. Ritas i 128×128 spelpixlar och förstoras 8× med heltal
// (pixelskarpt). Sparas som RGB-PNG utan alfakanal (Apple nekar ikoner med alfa) med en egen liten PNG-kodare.
//   node app/tools/ikon.mjs
//   - ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png   1024×1024 RGB
//   - Splash.imageset/splash-2732x2732*.png                               mörk startbild med pizzan i mitten
//   - app/out/ikon.png                                                    för granskning
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XC = path.join(APP, 'ios/App/App/Assets.xcassets'), OUT = path.join(APP, 'out');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8974;   // aldrig 8792

// ---------- RGB-PNG (färgtyp 2, ingen alfa) ----------
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function pngRGB(w, h, rgba) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2]; }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const srv = await startServer(PORT);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
  // ritar i sidan: returnerar RGBA för ikonen (128×128 → 1024) och startbilden (2732×2732)
  const out = await page.evaluate(async () => {
    const A = await import('/js/pizza-art.js');
    const F = await import('/js/core/floor-pix.js');
    const { pizzaGrid, outlined, gCanvas, newCanvas } = A;
    const { mix, mul, hash, bayer } = F;
    const css = (c) => '#' + c.toString(16).padStart(6, '0');
    const N = 128, c = newCanvas(N, N), x = c.getContext('2d');
    // rödvit rutig duk, ljusare i mitten (lampan över bordet) med dither
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      const cell = ((xx >> 4) + (yy >> 4)) & 1;
      const weave = ((xx >> 3) + (yy >> 3)) & 1;
      let col = cell ? 0xc8302a : 0xf4ece0;
      if (!cell && weave) col = mix(col, 0xe8b8a8, 0.25);
      if (cell && ((xx & 1) ^ (yy & 1)) && hash(xx, yy, 9) < 0.25) col = mul(col, 0.9);
      const d = Math.hypot((xx - 64) / 64, (yy - 60) / 64);
      col = mul(col, 1.06 - d * 0.34 + (bayer(xx, yy) - 0.5) * 0.06);
      x.fillStyle = css(col); x.fillRect(xx, yy, 1, 1);
    }
    // skugga under pizzan
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      const e = ((xx + 0.5 - 67) / 60) ** 2 + ((yy + 0.5 - 76) / 50) ** 2;
      if (e < 1) { x.fillStyle = `rgba(40,10,10,${(0.35 * (1 - e)).toFixed(3)})`; x.fillRect(xx, yy, 1, 1); }
    }
    // pizzan, handritad i ikonens storlek: kant med tjocklek, tomatsås i kanten, smält ost med bruna fläckar,
    // salami, champinjoner och basilika – samma färger som spelets pizza (pizza-art.js)
    const W2 = 116, H2 = 100, G = new Int32Array(W2 * H2).fill(-1);
    const set = (px, py, col) => { if (px >= 0 && py >= 0 && px < W2 && py < H2) G[py * W2 + px] = col; };
    const get = (px, py) => (px >= 0 && py >= 0 && px < W2 && py < H2 ? G[py * W2 + px] : -1);
    const cx = 57.5, cy = 46, RX = 55, RY = 44, TH = 6;
    const ell = (px, py, rx, ry, ox = cx, oy = cy) => ((px + 0.5 - ox) / rx) ** 2 + ((py + 0.5 - oy) / ry) ** 2;
    // osten: kanten vågig (brus på radien)
    const cheeseR = (px, py) => { const a = Math.atan2((py + 0.5 - cy) / RY, (px + 0.5 - cx) / RX); return 0.74 + 0.035 * Math.sin(a * 7) + 0.025 * Math.sin(a * 13 + 1); };
    for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) {
      const e = ell(px, py, RX, RY);
      if (e > 1) { for (let j = 1; j <= TH; j++) if (ell(px, py - j, RX, RY) <= 1) { set(px, py, j === TH ? 0x7a4a22 : j > TH - 2 ? 0x9a6030 : 0xb87838); break; } continue; }
      const dx = (px + 0.5 - cx) / RX, dy = (py + 0.5 - cy) / RY, lt = -dx * 0.55 - dy * 0.85;
      const r = Math.sqrt(e);
      let col;
      if (r > 0.86) {   // kanten (cornicione), ljus uppe till vänster, brända prickar
        col = lt > 0.35 ? 0xf6c878 : lt < -0.4 ? 0xc07a38 : 0xe0a050;
        if (r > 0.97) col = mul(col, 0.86);
        if (hash(px, py, 71) < 0.1) col = 0x8a4a20;
        else if (hash(px, py, 72) < 0.08) col = 0xffe0a0;
      } else if (r > cheeseR(px, py)) {   // såsen syns mellan osten och kanten
        col = lt > 0.3 ? 0xe85a3a : lt < -0.4 ? 0xa82a1a : 0xc83a24;
        if (hash(px, py, 17) < 0.12) col = 0x8a2014;
      } else {          // smält mozzarella
        col = lt > 0.45 ? 0xfff4cc : lt < -0.35 ? 0xf0cc78 : 0xf8e2a0;
        const h = hash(px >> 1, py >> 1, 31);
        if (h < 0.06) col = 0xe0a040; else if (h < 0.09) col = 0xc8802a;   // gyllene bubblor
        else if (hash(px, py, 33) > 0.96) col = 0xffffff;
      }
      set(px, py, col);
    }
    // snitten (sex bitar), bara på osten
    for (const a of [0.35, 0.35 + Math.PI / 3, 0.35 + 2 * Math.PI / 3]) for (let t = -1; t <= 1; t += 0.004) {
      const px = Math.round(cx + Math.cos(a) * t * RX * 0.86 - 0.5), py = Math.round(cy + Math.sin(a) * t * RY * 0.86 - 0.5);
      const v = get(px, py); if (v !== -1) set(px, py, mul(v, 0.86));
    }
    // salami: skivor med mörkare rand, fettprickar och ljus kant uppe till vänster
    const salami = [[38, 30], [66, 24], [86, 40], [30, 54], [58, 48], [76, 64], [46, 72]];
    for (const [sx, sy] of salami) for (let py = sy - 7; py <= sy + 7; py++) for (let px = sx - 8; px <= sx + 8; px++) {
      const e = ell(px, py, 7.6, 6.2, sx, sy);
      if (e > 1) { if (ell(px, py - 1, 7.6, 6.2, sx, sy) <= 1 && get(px, py) !== -1) set(px, py, mul(get(px, py), 0.62)); continue; }   // skugga under skivan
      const lt = -(px + 0.5 - sx) * 0.6 - (py + 0.5 - sy) * 0.8;
      let col = e > 0.72 ? 0x8a1e26 : lt > 3 ? 0xd84a48 : 0xb8303a;
      if (e <= 0.72 && hash(px, py, sx) < 0.13) col = 0xf4b8a8;
      set(px, py, col);
    }
    // champinjoner: hatt + fot i genomskärning
    const svamp = [[52, 20], [22, 42], [74, 46], [96, 54], [62, 76], [44, 52]];
    const SV = ['...aaaaa...', '.aabbbbbaa.', 'abbbbbbbbba', 'abbbbbbbbbc', '.cccccccccc', '....abc....', '....abc....', '....bcd....'];
    for (const [sx, sy] of svamp) SV.forEach((row, ry) => [...row].forEach((ch, rx) => {
      const pal = { a: 0xfaf2e4, b: 0xe8dcc8, c: 0xb8a088, d: 0x8a7058, 'а': 0xb8a088 };
      if (pal[ch] !== undefined) set(sx - 5 + rx, sy - 4 + ry, pal[ch]);
    }));
    // basilikablad
    const basil = [[44, 36], [80, 28], [22, 62], [66, 56], [90, 68], [32, 74]];
    const BL = ['..aab.', '.abbbc', 'abbbcc', '.bbcc.', '..c...'];
    for (const [sx, sy] of basil) BL.forEach((row, ry) => [...row].forEach((ch, rx) => {
      const pal = { a: 0x7ad85a, b: 0x3a9a3a, c: 0x1e6a28 };
      if (pal[ch] !== undefined) set(sx + rx, sy + ry, pal[ch]);
    }));
    // kontur: mörkare ton av grannpixeln (som spelets sel-out)
    const O = G.slice();
    for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) {
      if (G[py * W2 + px] !== -1) continue;
      for (const [ddx, ddy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) { const v = get(px + ddx, py + ddy); if (v !== -1) { O[py * W2 + px] = mix(mul(v, 0.42), 0x1c1418, 0.4); break; } }
    }
    const spr = newCanvas(W2, H2), sc = spr.getContext('2d');
    for (let py = 0; py < H2; py++) for (let px = 0; px < W2; px++) { const v = O[py * W2 + px]; if (v === -1) continue; sc.fillStyle = css(v); sc.fillRect(px, py, 1, 1); }
    x.drawImage(spr, 64 - (W2 >> 1), 70 - (H2 >> 1));
    void pizzaGrid; void outlined; void gCanvas;
    // ånga
    for (const [sx, sy, h] of [[44, 4, 9], [62, 1, 10], [80, 4, 8]]) for (let i = 0; i < h; i++) {
      const wx = sx + Math.round(Math.sin(i * 0.8 + sx) * 1.5);
      x.fillStyle = `rgba(255,255,255,${(0.75 * (1 - i / h)).toFixed(2)})`; x.fillRect(wx, sy + h - i, 2, 1);
    }
    return { icon: Array.from(x.getImageData(0, 0, N, N).data), spr: Array.from(spr.getContext('2d').getImageData(0, 0, spr.width, spr.height).data), sw: spr.width, sh: spr.height };
  });
  // förstora med heltal (8×) i Node: varje spelpixel blir 8×8
  const scaleUp = (src, w, h, k) => { const W = w * k, o = Buffer.alloc(W * h * k * 4); for (let y = 0; y < h * k; y++) for (let x2 = 0; x2 < W; x2++) { const i = (((y / k) | 0) * w + ((x2 / k) | 0)) * 4, j = (y * W + x2) * 4; o[j] = src[i]; o[j + 1] = src[i + 1]; o[j + 2] = src[i + 2]; o[j + 3] = 255; } return o; };
  const iconPng = pngRGB(1024, 1024, scaleUp(out.icon, 128, 128, 8));
  fs.writeFileSync(path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), iconPng);
  fs.writeFileSync(path.join(OUT, 'ikon.png'), iconPng);
  // startbilden: spelets mörka ram (#100e15) med pizzan i mitten, 8×
  const SP = 2732, sp = Buffer.alloc(SP * SP * 4);
  for (let i = 0; i < SP * SP; i++) { sp[i * 4] = 0x10; sp[i * 4 + 1] = 0x0e; sp[i * 4 + 2] = 0x15; sp[i * 4 + 3] = 255; }
  const ox = (SP >> 1) - out.sw * 4, oy = (SP >> 1) - out.sh * 4;
  for (let y = 0; y < out.sh * 8; y++) for (let x2 = 0; x2 < out.sw * 8; x2++) {
    const i = (((y / 8) | 0) * out.sw + ((x2 / 8) | 0)) * 4, a = out.spr[i + 3] / 255;
    if (!a) continue;
    const j = ((oy + y) * SP + ox + x2) * 4;
    for (let k = 0; k < 3; k++) sp[j + k] = Math.round(out.spr[i + k] * a + sp[j + k] * (1 - a));
  }
  const splashPng = pngRGB(SP, SP, sp);
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.writeFileSync(path.join(XC, 'Splash.imageset', f), splashPng);
  console.log(`✓ ikon 1024×1024 RGB (${(iconPng.length / 1e3).toFixed(0)} kB) och startbild 2732×2732`);
} finally {
  await browser.close();
  srv.close();
}
