// Bilderna till In-App Eventet «Vinterrushen» (app/tools/asc-event.mjs bilder): ritas ur spelets egen gata med snö och
// julbelysning (js/scenes/gata.js, opts.vinter), utan text, förstorade med heltal och utan utjämning.
//   kort.jpg 1920×1080 = hela gatan 384×216 × 5
//   sida.jpg 1080×1920 = utsnitt 120×213 runt dinern × 9
//   node tools/event-bilder.mjs  →  app/store/event/vinterrush/
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'app', 'store', 'event', 'vinterrush'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8964);
await startServer(PORT);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=en&datum=2026-12-20`);
await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
const bilder = await page.evaluate(async () => {
  const { makeStreet } = await import('/js/scenes/gata.js');
  const { COOK_LOOK } = await import('/js/scenes/day.js');
  const st = makeStreet(COOK_LOOK, { vinter: true });
  for (let i = 0; i < 420; i++) st.update(0.05);   // 21 s: kö vid luckan, gäster vid borden, snön utspridd
  const src = document.createElement('canvas'); src.width = 384; src.height = 216;
  const sctx = src.getContext('2d'); sctx.imageSmoothingEnabled = false; st.draw(sctx);
  const ut = (w, h, k, x0, y0) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, -x0 * k, -y0 * k, 384 * k, 216 * k);
    return c.toDataURL('image/jpeg', 0.95).split(',')[1];
  };
  return { kort: ut(1920, 1080, 5, 0, 0), sida: ut(1080, 1920, 9, 122, 1) };
});
for (const [n, d] of Object.entries(bilder)) fs.writeFileSync(path.join(OUT, `${n}.jpg`), Buffer.from(d, 'base64'));
await b.close();
if (errs.length) { console.log('FEL I SIDAN:\n' + errs.join('\n')); process.exit(1); }
console.log('kort.jpg och sida.jpg i ' + path.relative(ROOT, OUT));
process.exit(0);
