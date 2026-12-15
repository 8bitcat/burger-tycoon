// Bilderna till Game Center-prestationerna (app/gamecenter.json → app/gc/<id>.png, 512×512 utan genomskinlighet).
// Ritas i webbläsaren med spelets egna figurer (burgare, ikoner, Benny Bun) på en medalj i spelets formspråk:
// 64×64 spelpixlar, förstorade 8× utan utjämning. Ringens färg visar nivån (brons, silver, guld).
//   node tools/gc-bilder.mjs   →  app/gc/*.png och shots/gc-bilder.png (alla på ett ark)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.join(ROOT, 'app', 'gc'); fs.mkdirSync(UT, { recursive: true });
const GCJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'gamecenter.json'), 'utf8'));
const PORT = +(process.env.PP_PORT || 8964);
await startServer(PORT);
const b = await chromium.launch();
const page = await b.newPage();
await page.goto(`http://127.0.0.1:${PORT}/index.html?ingenguide`);
await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
const ids = GCJ.achievements.map((a) => a.id);
const bilder = await page.evaluate(async (ids) => {
  const { ICONS, bennySprite, groupIcon } = await import('/js/ui.js');
  const { burgerSprite } = await import('/js/burger-art.js');
  const N = 64, S = 8;
  const NIVA = { brons: [0xe0a060, 0xb8743a, 0x7a4a20], silver: [0xeef2f6, 0xb8c2cc, 0x6e7a86], guld: [0xfff0a0, 0xf0c040, 0xa8701a] };
  const hero = { bun: 'sesam', patty: 'notbiff', pq: { a: 2, b: 2 }, cheese: 'cheddar', sauce: 'ketchup', tops: ['sallad', 'tomat'], closed: true };
  const fries = ICONS.fries, star = ICONS.star, smile = ICONS.smile, coin = ICONS.coin, person = ICONS.person;
  const flame = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 8; const x = c.getContext('2d');
    ['..a.....', '.ab.a...', '.abba...', 'abcbba..', 'abccba..', '.bccb...'].forEach((r, y) => { for (let i = 0; i < 8; i++) { const ch = r[i]; if (ch === '.') continue; x.fillStyle = { a: '#d8392c', b: '#f08a2a', c: '#ffd23f' }[ch]; x.fillRect(i, y + 1, 1, 1); } }); return c; })();
  // vad varje prestation visar: [nivå, [bild, skala, dx, dy]…]
  const MOTIV = {
    forsta_dagen: ['brons', [burgerSprite(hero, 'L'), 1, 0, 0]],
    nojda_50: ['brons', [smile, 4, 0, 0]],
    nojda_250: ['silver', [smile, 3, -9, 2], [smile, 3, 9, 2], [smile, 2, 0, -12]],
    nojda_1000: ['guld', [smile, 3, -10, 4], [smile, 3, 10, 4], [smile, 3, 0, -8]],
    fem_stjarnor: ['silver', [star, 4, 0, 0]],
    fem_stjarnor_10: ['guld', [star, 3, -10, 3], [star, 3, 10, 3], [star, 4, 0, -6]],
    horndinern: ['guld', [bennySprite(), 1, 0, 0]],
    personal: ['silver', [person, 4, -9, 0], [person, 4, 9, 0]],
    egen_burgare: ['brons', [burgerSprite({ ...hero, cheese: 'cheddar', tops: ['sallad', 'rodlok', 'tomat'] }, 'L'), 1, -4, 3], [ICONS.pen, 3, 12, -10]],
    pommes_500: ['silver', [fries, 4, 0, 0]],
    vinst_1000: ['guld', [coin, 4, -6, 4], [coin, 4, 6, -4]],
    kassa_10000: ['guld', [coin, 3, -12, 6], [coin, 3, 0, 6], [coin, 3, 12, 6], [coin, 3, -6, -6], [coin, 3, 6, -6]],
    svit_7: ['silver', [flame, 4, 0, 0]],
  };
  const hex = (v) => '#' + v.toString(16).padStart(6, '0');
  const ut = {};
  for (const id of ids) {
    const [niva, ...lager] = MOTIV[id] || ['brons', [burgerSprite(hero, 'L'), 1, 0, 0]];
    const R = NIVA[niva];
    const c = document.createElement('canvas'); c.width = N; c.height = N;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    // bakgrund: dinerns turkosa vägg med rutor, som appikonen
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) { x.fillStyle = ((xx >> 3) + (yy >> 3)) % 2 ? '#1f6f74' : '#24797e'; x.fillRect(xx, yy, 1, 1); }
    // medaljen: ring i tre toner (ljus uppe till vänster), mörk insida
    const cx = 31.5, cy = 31.5;
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      const d = Math.hypot(xx - cx, yy - cy);
      if (d > 29.5) continue;
      let f;
      if (d > 28.5) f = 0x2a1c1e;
      else if (d > 24.5) f = (xx + yy < 58) ? R[0] : (xx + yy < 70 ? R[1] : R[2]);
      else if (d > 23.5) f = 0x2a1c1e;
      else f = d < 20 && xx + yy < 50 ? 0x3a2830 : 0x31222a;
      x.fillStyle = hex(f); x.fillRect(xx, yy, 1, 1);
    }
    for (const [img, k, dx, dy] of lager) {
      const w = img.width * k, h = img.height * k;
      x.drawImage(img, Math.round(32 - w / 2 + dx), Math.round(32 - h / 2 + dy), w, h);
    }
    const big = document.createElement('canvas'); big.width = N * S; big.height = N * S;
    const bx = big.getContext('2d'); bx.imageSmoothingEnabled = false; bx.drawImage(c, 0, 0, N * S, N * S);
    ut[id] = big.toDataURL('image/png');
  }
  return ut;
}, ids);
for (const [id, url] of Object.entries(bilder)) fs.writeFileSync(path.join(UT, id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
// ett ark med alla, för att titta
await page.setContent(`<body style="margin:0;background:#222;display:flex;flex-wrap:wrap;width:1040px">${ids.map((id) => `<img src="data:image/png;base64,${bilder[id].split(',')[1]}" style="width:200px;height:200px;margin:4px">`).join('')}</body>`);
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
await page.setViewportSize({ width: 1040, height: 640 });
await page.screenshot({ path: path.join(ROOT, 'shots', 'gc-bilder.png'), fullPage: true });
await b.close();
console.log(`${ids.length} bilder i app/gc/`); process.exit(0);
