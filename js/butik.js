// BUTIKEN: köpen i appen på en griffeltavla med sex receptlappar (samma formspråk som kvällsmenyn).
// Öppnas från startskärmen, kvällsmenyn och designerns låsta gourmetpålägg. Ritas ovanpå scenen av main.js,
// som också skickar klicken hit medan den är öppen. Priserna kommer från StoreKit (shop.js), reservpriset i USD.
// Inget köp ger personal eller intäkter när appen är stängd; Plåtvagnen förblir solo.
import { ui, btn, txt, tw, wrap, fit, card, dim, chalkboard, ICONS, GOLD, INK, CHALK, CHALK_DIM, BIG, SMALL } from './ui.js';
const txtW = (s) => tw(s, SMALL);
import { grid, gset, outlined, gCanvas, cached, ingIcon, burgerSprite } from './burger-art.js';
import { PRODUCTS, ORDER, ORDER2, owns, kop, starterOfferOn } from './kop.js';
import { GOURMET } from './data.js';
import { buy, restore, priceText, canBuy, ready } from './shop.js';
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
const VAULT_PAL = { ...SAFE_PAL, a: 0x5a3a10, b: 0xf6d050, c: 0xc89a28, d: 0xa8701a, e: 0xfff0a0, h: 0x7a4a14 };
const GBURG = ['...aaaa...', '.aabbbbaa.', 'abbbbbbbbc', 'dddddddddd', 'eeeeeeeeee', 'bbbbbbbbcc', '.cccccccc.', '...ffff...', '..gggggg..'];
const GBURG_PAL = { a: 0xfff8c0, b: 0xf6d050, c: 0xc89a28, d: 0xa8701a, e: 0xffe680, f: 0xc89a28, g: 0x8a5a30 };
const SPADE = ['.aaaa.', 'abbbbc', 'abbbbc', 'abbbbc', '.cccc.', '..dd..', '..dd..', '..ff..', '..ff..', '..ff..'];
const BASKET = ['aaaaaaa', 'abababa', 'aaaaaaa', 'abababa', 'aaaaaaa', '.....cc', '......c'];
const BASKET_PAL = { a: 0x8e98a4, b: 0xf6d040, c: 0x3e434b };
const TREE = ['....s....', '...sys...', '....a....', '...aab...', '..aabbr..', '...abb...', '..aabbbc.', '.aaybbcc.', '..abbcc..', '.aabbrccd', 'aabbbcccd', '...ttt...'];
const TREE_PAL = { s: 0xffe060, y: 0xffd23f, a: 0x7ad85a, b: 0x3ea84a, c: 0x2a7a3c, d: 0x1d5a30, r: 0xe8463c, t: 0x7a4a2a };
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
  else if (k === 'dagskassa') { at(coin, -4, 1); at(coin, 3, -1); at(coin, 0, 4); }
  else if (k === 'kassavalv') { at(mapIcon('valv', SAFE, VAULT_PAL), -5, 0); at(coin, 11, 5); at(coin, 14, 1); at(coin, 17, 5); at(coin, 12, -3); }
  else if (k === 'inredning') at(mapIcon('guldburg', GBURG, GBURG_PAL), 0, 0);
  else if (k === 'guldkok') { at(mapIcon('guldspade', SPADE, GBURG_PAL), -6, 0); at(mapIcon('korg', BASKET, BASKET_PAL), 8, 2); }
  else if (k === 'vinterpass') at(mapIcon('gran', TREE, TREE_PAL), 0, 0);
}

export function makeButik(G) {
  let open = false, busy = false, flash = '', flashT = 0, from = '', page = 1;   // page 2 = de nya köpen
  const say = (m) => { flash = m; flashT = 3; };
  const B = {
    get open() { return open; },
    show(src = '') { open = true; from = src; page = ['inredning', 'guldkok', 'vinterpass'].includes(src) ? 2 : 1; flashT = 0; play('click'); G.st8?.('butik'); G.st8?.('butik_' + (src || 'okand')); },
    hide() { open = false; play('click'); G.scene?.onShopClosed?.(); },
    update(dt) { if (flashT > 0) flashT -= dt; },
    draw(ctx) {
      if (!open) return;
      dim(ctx, 0.6);
      ui.add('shop:block', 0, 0, 384, 216);
      const x = 12, y = 9, w = 360, h = 198;
      ctx.drawImage(chalkboard(w, h), x, y);
      txt(ctx, t('Butiken'), x + 10, y + 9, GOLD, { font: BIG });
      txt(ctx, fit(t('Köp i appen. Allt går också att spela sig till.'), w - 100), x + 62, y + 10, CHALK_DIM);
      btn(ctx, 'shop:close', x + w - 28, y + 5, 22, 20, '', { style: 'paper', icon: ICONS.cross });
      // rapporten 17 dec (u6): startpaketet stort överst med «Bästa köpet», resten i en rad, Kassapåsen märkt «Populärast»
      const hero = !owns('starter') ? 'starter' : 'kassa2';
      const buyBtn = (k, bx, by, bw, bh, font) => {
        const p = PRODUCTS[k];
        if (p.once && owns(k)) btn(ctx, 'shop:owned', bx, by, bw, bh, t('Köpt'), { style: 'paper', font: SMALL, icon: ICONS.check, disabled: true });
        else if (canBuy() && !ready(k)) btn(ctx, 'shop:soon', bx, by, bw, bh, t('Kommer snart'), { style: 'paper', font: SMALL, disabled: true });
        else if (!canBuy()) btn(ctx, 'shop:web', bx, by, bw, bh, t('Finns i appen'), { style: 'paper', font: SMALL, disabled: true });
        else btn(ctx, 'shop:buy:' + k, bx, by, bw, bh, busy ? '...' : priceText(k), { style: 'tomato', font, data: k, disabled: busy });
      };
      const ribbon = (rx, ry, label, col) => {
        const rw = Math.min(90, txtW(label) + 10);
        ctx.fillStyle = INK; ctx.fillRect(rx - 1, ry - 1, rw + 2, 11);
        ctx.fillStyle = col; ctx.fillRect(rx, ry, rw, 9);
        txt(ctx, fit(label, rw - 6), rx + (rw >> 1), ry + 2, col === GOLD ? INK : '#fff8ec', { align: 'center' });
      };
      {
        const k = hero, p = PRODUCTS[k], cx = x + 10, cy = y + 28, cw = w - 20, ch = 54;
        card(ctx, cx, cy, cw, ch, { tape: true, line: false, tint: 0xfbf0d8 });
        drawIcon(ctx, k, cx + 30, cy + 27);
        txt(ctx, fit(t(p.name), cw - 170), cx + 62, cy + 9, '#9e1b22', { font: BIG });
        wrap(t(p.desc), cw - 170).slice(0, 2).forEach((l, j) => txt(ctx, l, cx + 62, cy + 21 + j * 7, INK));
        if (k === 'starter' && starterOfferOn()) {
          const h2 = Math.max(1, Math.ceil(((kop.offerUntil || 0) - Date.now()) / 3600000));
          txt(ctx, t('Erbjudandet gäller i {0} h', h2), cx + 62, cy + 40, '#9e1b22');
        }
        ribbon(cx + cw - 100, cy - 4, k === 'starter' ? t('Bästa köpet') : t('Populärast'), k === 'starter' ? '#d9433b' : GOLD);
        buyBtn(k, cx + cw - 100, cy + 16, 90, 26, BIG);
      }
      (page === 2 ? ORDER2 : ORDER.filter((k) => k !== hero)).forEach((k, i) => {
        const p = PRODUCTS[k], cw = 64, ch = 88, cx = x + 10 + i * (cw + 5), cy = y + 90;
        card(ctx, cx, cy, cw, ch, { tape: true, line: false, tint: k === 'gourmet' ? 0xfbf0d8 : 0xfbf6ea });
        drawIcon(ctx, k, cx + (cw >> 1), cy + 13);
        wrap(t(p.name), cw - 6).slice(0, 2).forEach((l, j) => txt(ctx, l, cx + (cw >> 1), cy + 25 + j * 7, '#9e1b22', { align: 'center' }));
        wrap(t(p.desc), cw - 6).slice(0, 3).forEach((l, j) => txt(ctx, l, cx + (cw >> 1), cy + 41 + j * 7, INK, { align: 'center' }));
        if (k === 'kassa2') ribbon(cx + 4, cy - 4, t('Populärast'), GOLD);
        if (k === 'kassavalv') ribbon(cx + 4, cy - 4, t('Bäst värde'), '#d9433b');
        buyBtn(k, cx + 4, cy + ch - 24, cw - 8, 20, SMALL);
      });
      btn(ctx, 'shop:restore', x + 10, y + h - 18, 100, 14, t('Återställ köp'), { style: 'paper', font: SMALL, disabled: busy });
      btn(ctx, 'shop:page', x + 116, y + h - 18, 84, 14, page === 1 ? t('Fler köp') : t('Tillbaka'), { style: 'basil', font: SMALL, icon: page === 1 ? ICONS.arrow : null });
      if (G.save) txt(ctx, t('Kassa {0}', kr(G.save.cash)), x + w - 12, y + h - 13, CHALK, { align: 'right' });
      if (flash && flashT > 0) {
        ctx.fillStyle = INK; ctx.fillRect(x + 116, y + h - 18, 150, 14);
        txt(ctx, fit(flash, 144), x + 191, y + h - 13, GOLD, { align: "center" });
      }
    },
    async click(r) {
      const id = r.id;
      if (id === 'shop:close') { B.hide(); return; }
      if (id === 'shop:page') { page = page === 1 ? 2 : 1; play('click'); G.st8?.('butik_sida' + page); return; }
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
    _debug: { from: () => from, flash: () => flash, page: () => page },
  };
  return B;
}
