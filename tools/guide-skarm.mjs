// Skärmbild av guidens första steg med nedtoningen: node tools/guide-skarm.mjs <språk> [fil.png]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 8961; await startServer(PORT);
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => { localStorage.removeItem('burgertycoon.save');  });
await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=${process.argv[2] || 'sv'}`);
await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
await page.evaluate(() => { window.__pp.G.noGuide = false; window.__pp.G.startGame(); });
await page.waitForFunction(() => window.__pp?.scene?.name === 'day');
const [cx, cy] = await page.evaluate(() => window.__pp.toClient(192, 108)); await page.mouse.click(cx, cy);
await new Promise((r) => setTimeout(r, 2500));
console.log(JSON.stringify(await page.evaluate(() => window.__pp.scene._debug.guide())));
await page.screenshot({ path: process.argv[3] || 'C:/Users/palss/AppData/Local/Temp/claude/s/716866535457/scratchpad/spot.png' });
await b.close(); process.exit(0);
