// BUTIKEN: köpen i appen på en griffeltavla med sex receptlappar (samma formspråk som kvällsmenyn).
// Öppnas från startskärmen, kvällsmenyn och designerns låsta gourmetpålägg. Ritas ovanpå scenen av main.js,
// som också skickar klicken hit medan den är öppen. Priserna kommer från StoreKit (shop.js), reservpriset i USD.
// Inget köp ger personal eller intäkter när appen är stängd; Plåtvagnen förblir solo.
import { ui, btn, txt, wrap, fit, card, dim, chalkboard, ICONS, GOLD, INK, CHALK, CHALK_DIM, BIG, SMALL } from './ui.js';
import { grid, gset, outlined, gCanvas, cached, ingIcon, burgerSprite } from './burger-art.js';
import { PRODUCTS, ORDER, owns } from './kop.js';
import { GOURMET } from './data.js';
import { buy, restore, priceText, canBuy } from './shop.js';
import { play } from './sound.js';
import { t, kr } from './i18n.js';

// små pixelbilder per köp (ritas en gång)
function mapIcon(key, rows, pal) {
  return cached('butik|' + key, () => {
    const G = grid(rows[0].length, rows.length);
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') gset(G, x, y, pal[r[x]]); });
    return gCanvas(outlined(G));
  });
}
const BAG_PAL = { a: 0x8a5a30, b: 0xe0c48a, c: 0xc8a466, d: 0xa8844a, e: 0xffd23f, f: 0xb8801c };
const BAG = ['..a.a..', '...a...', '..bbb..', '.bbbbc.', 'bbbebbc', 'bbeeebc', 'bbbebbd', 'bbeeebd', '.bbbbd.', '..ddd..'];
const BIGBAG = ['...a.a...', '....a....', '...bbb...', '..bbbbc..', '.bbbbbbc.', 'bbbbebbbc', 'bbbeeebbc', 'bbbbebbbd', 'bbbeeebbd', 'bbbbebbbd', '.bbbbbbd.', '..dddd...'];
const SAFE = [
  'aaaaaaaaaaaaaa', 'abbbbbbbbbbbba', 'abccccccccccda', 'abc........cda', 'abc..eeee..cda', 'abc.eff.fe.cda', 'abc.ef.g.e.cda',
  'abc.eff.fe.cda', 'abc..eeee..cda', 'abc........cda', 'abddddddddddda', 'aaaaaaaaaaaaaa', '.hh........hh.',
];
const SAFE_PAL = { a: 0x2a2e36, b: 0x8a94a4, c: 0x6a7484, d: 0x4a525e, e: 0xd8dce4, f: 0xffd23f, g: 0x17151a, h: 0x3a3e46 };
const COINS = ['.aab.', 'abbbc', 'abdbc', 'abbbc', '.bcc.'];
const COIN_PAL = { a: 0xfff0a0, b: 0xf0c040, c: 0xb8801c, d: 0xa8701a };

function drawIcon(ctx, k, cx, cy) {
  const coin = mapIcon('mynt', COINS, COIN_PAL);
  const at = (img, dx, dy) => ctx.drawImage(img, Math.round(cx + dx - img.width / 2), Math.round(cy + dy - img.height / 2));
  if (k === 'starter') {
    at(burgerSprite({ bun: 'sesam', patty: 'notbiff', pq: { a: 2, b: 2 }, cheese: 'cheddar', sauce: 'ketchup', tops: ['sallad', 'tomat'], closed: true }, 'B'), -6, 0);
    at(coin, 14, 3); at(coin, 18, -2); at(coin, 21, 4);
  } else if (k === 'gourmet') {
    GOURMET.forEach((id, i) => at(ingIcon(id), -19 + i * 13, (i & 1) ? 2 : -1));
  } else if (k === 'menu') {
    // en liten menytavla med «+2»
    ctx.fillStyle = INK; ctx.fillRect(cx - 15, cy - 9, 30, 19);
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(cx - 14, cy - 8, 28, 17);
    ctx.fillStyle = '#26342c'; ctx.fillRect(cx - 12, cy - 6, 24, 13);
    ctx.fillStyle = '#a8b0a4'; for (let i = 0; i < 3; i++) ctx.fillRect(cx - 10, cy - 4 + i * 4, 9, 1);
    txt(ctx, '+2', cx + 6, cy - 3, GOLD, { font: BIG, align: 'center' });
  } else if (k === 'kassa1') at(mapIcon('pase1', BAG, BAG_PAL), 0, 0);
  else if (k === 'kassa2') { at(mapIcon('pase1', BAG, BAG_PAL), -7, 1); at(mapIcon('pase2', BIGBAG, BAG_PAL), 5, -1); }
  else if (k === 'kassa3') { at(mapIcon('skap', SAFE, SAFE_PAL), -4, 0); at(coin, 12, 5); at(coin, 15, 1); }
}

export function makeButik(G) {
  let open = false, busy = false, flash = '', flashT = 0, from = '';
  const say = (m) => { flash = m; flashT = 3; };
  const B = {
    get open() { return open; },
    show(src = '') { open = true; from = src; flashT = 0; play('click'); G.st8?.('butik'); G.st8?.('butik_' + (src || 'okand')); },
    hide() { open = false; play('click'); G.scene?.onShopClosed?.(); },
    update(dt) { if (flashT > 0) flashT -= dt; },
    draw(ctx) {
      if (!open) return;
      dim(ctx, 0.6);
      ui.add('shop:block', 0, 0, 384, 216);
      const x = 12, y = 9, w = 360, h = 198;
      ctx.drawImage(chalkboard(w, h), x, y);
      txt(ctx, t('Butiken'), x + 10, y + 9, GOLD, { font: BIG });
      txt(ctx, fit(t('Köp i appen. Allt går också att spela sig till.'), w - 96), x + 62, y + 10, CHALK_DIM);
      btn(ctx, 'shop:close', x + w - 22, y + 6, 14, 13, '', { style: 'paper', icon: ICONS.cross });
      ORDER.forEach((k, i) => {
        const p = PRODUCTS[k], cx = x + 10 + (i % 3) * 115, cy = y + 28 + ((i / 3) | 0) * 74, cw = 109, ch = 68;
        card(ctx, cx, cy, cw, ch, { tape: true, line: false, tint: k === 'gourmet' || k === 'starter' ? 0xfbf0d8 : 0xfbf6ea });
        drawIcon(ctx, k, cx + (cw >> 1), cy + 13);
        txt(ctx, fit(t(p.name), cw - 8), cx + (cw >> 1), cy + 25, '#9e1b22', { font: BIG, align: 'center' });
        wrap(t(p.desc), cw - 10).slice(0, 2).forEach((l, j) => txt(ctx, l, cx + (cw >> 1), cy + 35 + j * 7, INK, { align: 'center' }));
        const have = p.once && owns(k);
        if (have) btn(ctx, 'shop:owned', cx + 6, cy + 50, cw - 12, 14, t('Köpt'), { style: 'paper', font: SMALL, icon: ICONS.check, disabled: true });
        else if (!canBuy()) btn(ctx, 'shop:web', cx + 6, cy + 50, cw - 12, 14, t('Finns i appen'), { style: 'paper', font: SMALL, disabled: true });
        else btn(ctx, 'shop:buy:' + k, cx + 6, cy + 50, cw - 12, 14, busy ? '...' : priceText(k), { style: 'tomato', font: BIG, data: k, disabled: busy });
      });
      btn(ctx, 'shop:restore', x + 10, y + h - 21, 100, 14, t('Återställ köp'), { style: 'paper', font: SMALL, disabled: busy });
      if (G.save) txt(ctx, t('Kassa {0}', kr(G.save.cash)), x + w - 12, y + h - 16, CHALK, { align: 'right' });
      if (flash && flashT > 0) {
        ctx.fillStyle = INK; ctx.fillRect(x + 116, y + h - 21, 150, 14);
        txt(ctx, fit(flash, 144), x + 191, y + h - 16, GOLD, { align: 'center' });
      }
    },
    async click(r) {
      const id = r.id;
      if (id === 'shop:close') { B.hide(); return; }
      if (id === '__disabled') { if (r.data?.id === 'shop:web') { play('fel'); say(t('Köpen finns i appen i App Store')); } return; }
      if (busy) return;
      if (id.startsWith('shop:buy:')) {
        const k = r.data;
        busy = true; play('click');
        const res = await buy(k);
        busy = false;
        if (res === 'ok') {
          play('buy');
          const p = PRODUCTS[k];
          say(p.cash ? t('Tack! {0} i kassan', kr(p.cash)) : t('Tack! {0} är upplåst', t(p.name)));
          G.onPurchase?.(k);
        } else if (res === 'pending') say(t('Köpet väntar på godkännande'));
        else if (res === 'cancel') say(t('Köpet avbröts'));
        else if (res === 'owned') say(t('Du har redan köpt det'));
        else if (res === 'web') say(t('Köpen finns i appen i App Store'));
        else say(t('Något gick fel. Försök igen.'));
      } else if (id === 'shop:restore') {
        busy = true; play('click');
        const n = await restore(false);
        busy = false;
        if (n === 'web') say(t('Köpen finns i appen i App Store'));
        else if (n === 'error') say(t('Något gick fel. Försök igen.'));
        else if (n > 0) { say(t('{0} köp återställda', n)); G.onPurchase?.(null); }
        else say(t('Inga köp att återställa'));
      }
    },
    key(code) { if (code === 'Escape') B.hide(); },
    _debug: { from: () => from, flash: () => flash },
  };
  return B;
}
