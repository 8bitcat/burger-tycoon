// Startskärmen med Game Center-knappen (låtsaspluginen window.__gcTest), sv och de: node tools/gc-knapp-skarm.mjs
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8979);
const srv = await startServer(PORT);
const b = await chromium.launch();
try {
  for (const lang of ['sv', 'de']) {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
    await p.addInitScript((l) => { localStorage.setItem('burgertycoon.lang', l); window.__gcTest = { login: async () => ({ authenticated: true }), showDashboard: async () => ({}) }; }, lang);
    await p.goto(`http://127.0.0.1:${PORT}/index.html`);
    await p.waitForFunction(() => window.__pp && window.__pp.scene);
    await new Promise((r) => setTimeout(r, 800));
    await p.screenshot({ path: path.join(ROOT, 'shots', `gc-knapp-${lang}.png`) });
  }
} finally { await b.close(); srv.close(); }
console.log('klart');
