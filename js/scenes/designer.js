// BURGARDESIGNERN («Ny burgare»): den rostfria prepbänken. Välj bröd, biff, ost, sås och upp till fyra
// pålägg (tre flikar), döp burgaren och sätt priset. Förhandsvisningen är samma burgarsprite som i spelet
// (burgerGrid), i designerns storlek och i bubblans storlek. Smakprofilen ger betyg per kundgrupp, och en
// provpanel på tre gäster säger vad de tycker.
import { personSprite, makeLook } from '../core/people.js';
import { BIG, SMALL } from '../core/floor-pix.js';
import { ui, btn, txt, tw, fit, wrap, card, woodBench, cloth, stars, groupIcon, ICONS, CHALK, GOLD, INK, TOMATO } from '../ui.js';
import { burgerSprite, perfect, ingIcon, bubble, ICON } from '../burger-art.js';
import { BUNS, PATTIES, SAUCES, CHEESES, TOPPINGS, BENCH_LEFT, BENCH_RIGHT, MAX_TOPS, GROUPS, ING, TASTE_AXES, TASTE_NAME, costOf, suggestPrice } from '../data.js';
import { setMenuBurger, removeMenuBurger, menuIngredients } from '../state.js';
import { aktiv as vinterAktiv } from '../handelse.js';
import { owns } from '../kop.js';
import { profileOf, ratingsOf, starsFor, commentFor, nameIdeas } from '../taste.js';
import { drawHud } from '../hud.js';
import { play, music } from '../sound.js';
import { t, kr, ideaText } from '../i18n.js';

const COMMENT = {
  k_trakig: 'Lite tråkig.', k_formycket: 'För mycket grejer!', k_ingenost: 'Var är osten?', k_ingensas: 'Torr utan sås.',
  k_ananasjala: 'Ananas OCH jalapeño?!', k_halloumibacon: 'Halloumi med bacon? Nja.', k_liten: 'Mättar inte.',
  k_usch_jalapeno: 'Usch, det bränns!', k_usch_rodlok: 'Usch, lök!', k_usch_gurka: 'Usch, gurka!',
  k_salt: 'För salt.', k_fet: 'För fet för mig.', k_stark: 'För stark!', k_frasch: 'Fräsch!', k_dyr: 'För dyr.', k_billig: 'Billig och god!',
  k_barnen: 'Perfekt till barnen!', k_basta: 'Bästa på länge!', k_mums: 'Mums!', k_god: 'God!', k_godig: 'Riktigt god.', k_okej: 'Helt okej.', k_nej: 'Nej tack.',
};
export { COMMENT };

export function makeDesigner(G, { slot = 0 } = {}) {
  music('kvall');
  const s = G.save;
  const old = s.menu[slot];
  const p = old ? { name: old.name, bun: old.bun, patty: old.patty, sauce: old.sauce, cheese: old.cheese, tops: [...old.tops], price: old.price }
    : { name: '', bun: 'brod', patty: 'notbiff', sauce: 'ketchup', cheese: 'cheddar', tops: [], price: 0 };
  let ideas = nameIdeas(p), ideaIx = 0, named = !!old, priced = !!old;
  if (!named) p.name = ideaText(ideas[0]);
  if (!priced) p.price = suggestPrice(p);
  let panelT = 0;   // tiden sedan provsmakningen började: gästerna tar ett bett och reagerar (rapporten 17 dec, del 21 och 26)
  let panel = null, flash = null, flashT = 0, tm = 0, editing = false, page = 'bas', delAsk = 0;
  const locked = (id) => ING[id]?.gourmet && !owns('gourmet');
  // julmenyn (s9): bara under Vinterrushen, eller om menyn eller burgaren redan har den
  const julSyns = (id, cur) => !id || !ING[id]?.jul || vinterAktiv() || cur === id || menuIngredients(s).has(id);
  const say = (m) => { flash = m; flashT = 2.4; };
  function changed() {
    ideas = nameIdeas(p);
    if (!named) { ideaIx = 0; p.name = ideaText(ideas[0]); }
    if (!priced) p.price = suggestPrice(p);
    panel = null;
  }
  function tasterLook(gid, seed) {
    let n = seed;
    const L = makeLook(() => { n = (n * 16807) % 2147483647; return n / 2147483647; });
    if (gid === 'barn') return { ...L, kid: true, build: 4, beard: false };
    if (gid === 'hantverkare') return { ...L, kid: false, hat: 'hardhat', cap: '#f0b429', shirt: '#f08a2a', build: 6 };
    if (gid === 'studenter') return { ...L, kid: false, bag: 'backpack' };
    return { ...L, kid: false };
  }
  function runPanel() {
    const gs = [...GROUPS].sort(() => Math.random() - 0.5).slice(0, 3);
    panel = gs.map((g, i) => ({ gid: g.id, st: starsFor(p, g.id, p.price), c: COMMENT[commentFor(p, g.id, p.price)] || '', look: tasterLook(g.id, 1 + ((Math.random() * 1e6) | 0)), at: i * 0.7, phase: 0 }));
    panelT = 0;
    play('chalk');
  }

  const BITE = 0.75;   // sekunder från att gästen tar burgaren till att den reagerar
  // reaktionen ovanför gästen: hjärtan (4–5 stjärnor), frågetecken (3) eller rök (1–2)
  function reaction(ctx, q, x, y, a) {
    const rise = Math.min(6, Math.round(a * 8)), big = a < 1.6;
    if (q.st >= 4) {
      const heart = (hx, hy) => {
        ctx.fillStyle = INK; ctx.fillRect(hx, hy, 3, 1); ctx.fillRect(hx + 4, hy, 3, 1); ctx.fillRect(hx - 1, hy + 1, 9, 3); ctx.fillRect(hx, hy + 4, 7, 1); ctx.fillRect(hx + 1, hy + 5, 5, 1); ctx.fillRect(hx + 2, hy + 6, 3, 1); ctx.fillRect(hx + 3, hy + 7, 1, 1);
        ctx.fillStyle = '#e8344a'; ctx.fillRect(hx, hy + 1, 3, 1); ctx.fillRect(hx + 4, hy + 1, 3, 1); ctx.fillRect(hx, hy + 2, 7, 2); ctx.fillRect(hx + 1, hy + 4, 5, 1); ctx.fillRect(hx + 2, hy + 5, 3, 1); ctx.fillRect(hx + 3, hy + 6, 1, 1);
        ctx.fillStyle = '#ff9aa8'; ctx.fillRect(hx + 1, hy + 1, 1, 1);
      };
      heart(x + 13, y - rise);
      if (big) { heart(x + 3, y + 4 - Math.round(rise * 1.4)); if (q.st >= 5) heart(x + 17, y + 6 - Math.round(rise * 1.8)); }
    } else if (q.st >= 3) {
      txt(ctx, '?', x + 15, y - rise, '#7a4ac8', { font: BIG, shadow: '#f4f1ea' });
      if (big) txt(ctx, '?', x + 6, y + 3 - Math.round(rise * 1.3), '#9a6ae0', { font: BIG, shadow: '#f4f1ea' });
    } else {
      const puffs = big ? 4 : 2;
      for (let i = 0; i < puffs; i++) {
        const py = y + 8 - ((a * 10 + i * 4) % 14), px = x + 12 + Math.round(Math.sin(a * 5 + i * 1.7) * 3), r = 2 + (i % 2);
        ctx.fillStyle = '#5a5258'; ctx.fillRect(px - r, py - r + 1, r * 2 + 1, r * 2 - 1); ctx.fillRect(px - r + 1, py - r, r * 2 - 1, r * 2 + 1);
        ctx.fillStyle = '#9a929c'; ctx.fillRect(px - r + 1, py - r + 1, r * 2 - 1, r * 2 - 1);
      }
    }
  }
  function chip(ctx, id, x, y, w, h, label, on, { icon = null, data = null, disabled = false } = {}) {
    btn(ctx, id, x, y, w, h, label, { style: 'paper', font: SMALL, sel: on, icon, data, disabled });
  }

  return {
    name: 'designer',
    update(dt) {
      tm += dt; if (flashT > 0) flashT -= dt; if (delAsk > 0) delAsk -= dt;
      if (panel) {
        panelT += dt;
        for (const q of panel) {
          const a = panelT - q.at;
          if (q.phase === 0 && a >= 0.3) { q.phase = 1; play('bun'); }                                        // bettet
          if (q.phase === 1 && a >= BITE) { q.phase = 2; play(q.st >= 4 ? 'happy' : q.st >= 3 ? 'ok' : 'sad'); }   // reaktionen
        }
      }
    },
    draw(ctx) {
      ctx.drawImage(woodBench(384, 216), 0, 0);
      // ---------- vänster: förhandsvisningen ----------
      // en skärbräda under burgaren
      ctx.fillStyle = 'rgba(20,16,20,.35)'; ctx.fillRect(14, 64, 128, 2);
      for (let y = 0; y < 8; y++) { ctx.fillStyle = y === 0 ? '#e8b878' : y === 7 ? '#7a4a24' : y % 3 === 0 ? '#b07a44' : '#c08a50'; ctx.fillRect(16, 56 + y, 124, 1); }
      const big = burgerSprite(perfect(p), 'D');
      ctx.drawImage(big, 78 - (big.width >> 1), 58 - big.height);
      // bubblan: så ser kunden beställa den
      const [bx, by] = bubble(ctx, 143, 52, 30, 21);
      const bs = burgerSprite(perfect(p), 'B'); ctx.drawImage(bs, bx, by + 17 - bs.height);
      ctx.drawImage(ICON.tray, bx + 30 - ICON.tray.width, by + 17 - ICON.tray.height);
      // namnet
      ui.add('name', 6, 70, 130, 17);
      card(ctx, 6, 70, 130, 17, { tape: false, line: false });
      const caret = editing && (tm * 2 | 0) % 2 ? '_' : '';
      txt(ctx, fit(p.name.toUpperCase(), 112) + caret, 11, 75, INK, { font: BIG });
      ctx.drawImage(ICONS.pen, 125, 75);
      btn(ctx, 'dice', 140, 70, 17, 17, '', { style: 'paper', icon: ICONS.dice });
      // priset
      txt(ctx, t('Pris'), 8, 98, INK);
      btn(ctx, 'pminus', 30, 92, 16, 16, '', { style: 'tomato', icon: ICONS.minus });
      card(ctx, 49, 92, 50, 16, { tape: false, line: false });
      txt(ctx, kr(p.price), 74, 97, '#9e1b22', { font: BIG, align: 'center' });
      btn(ctx, 'pplus', 102, 92, 16, 16, '', { style: 'tomato', icon: ICONS.plus });
      const sug = suggestPrice(p);
      btn(ctx, 'psug', 122, 92, 36, 16, t('Förslag'), { style: 'paper', font: SMALL, sel: p.price === sug });
      const cost = costOf(p);
      txt(ctx, t('Råvaror {0} · förslag {1}', kr(cost), kr(sug)), 8, 113, INK);
      txt(ctx, t('Vinst per burgare {0}', kr(p.price - cost)), 8, 121, p.price - cost > 0 ? '#1d6a30' : '#b01e1e');
      // smakprofilen
      card(ctx, 6, 131, 152, 52, { tape: false, line: false, tint: 0xf6efe0 });
      txt(ctx, t('Smakprofil'), 11, 134, '#9e1b22');
      const P = profileOf(p);
      const cols = ['#e07ab0', '#5a8ac8', '#e0502a', '#e8b030', '#45b964'];
      TASTE_AXES.forEach((ax, i) => {
        const y = 143 + i * 8;
        txt(ctx, t(TASTE_NAME[ax]), 11, y, INK);
        const w = Math.min(96, Math.round(P[i] / 6 * 96));
        ctx.fillStyle = '#d8ccb4'; ctx.fillRect(56, y, 96, 5);
        ctx.fillStyle = cols[i]; ctx.fillRect(56, y, w, 5);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(56, y, w, 1);
      });
      btn(ctx, 'panel', 6, 188, 152, 22, t('Provsmaka (3 gäster)'), { style: 'basil', font: SMALL });

      // ---------- höger: valen ----------
      // tre flikar: bröd och biff, ost och sås, pålägg. Gourmetlagret (köp i appen) har lås och öppnar butiken.
      [['bas', t('Bröd & biff')], ['sas', t('Ost & sås')], ['top', t('Pålägg {0}/{1}', p.tops.length, MAX_TOPS)]].forEach(([k, l], i) =>
        btn(ctx, 'page:' + k, 166 + i * 71, 20, 69, 13, l, { style: 'paper', font: SMALL, sel: page === k }));
      const row = (label, y, ids, cur, kind, cols, w) => {
        txt(ctx, label, 166, y, INK);
        ids.forEach((id, i) => {
          const x = 166 + (i % cols) * (w + 3), yy = y + 8 + Math.floor(i / cols) * 16;
          if (id && locked(id)) { btn(ctx, 'golock', x, yy, w, 14, fit(t(ING[id].name), w - 18), { style: 'paper', font: SMALL, icon: ICONS.lock }); return; }
          chip(ctx, kind + ':' + (id || '-'), x, yy, w, 14, id ? fit(t(ING[id].name), w - 18) : t('Ingen'), cur === id, { data: id, icon: id ? ingIcon(id) : null });
        });
      };
      if (page === 'bas') {
        { const b = BUNS.filter((id) => julSyns(id, p.bun)); row(t('Bröd'), 38, b, p.bun, 'bun', b.length > 3 ? 4 : 3, b.length > 3 ? 50 : 68); }
        row(t('Biff'), 64, PATTIES, p.patty, 'patty', 3, 68);
      } else if (page === 'sas') {
        row(t('Ost'), 38, [...CHEESES, null], p.cheese, 'cheese', 4, 50);
        { const sa = [...SAUCES.filter((id) => julSyns(id, p.sauce)), null]; row(t('Sås'), 64, sa, p.sauce, 'sauce', sa.length > 6 ? 4 : 3, sa.length > 6 ? 50 : 68); }
      } else {
        TOPPINGS.forEach((id, i) => {
          const x = 166 + (i % 3) * 71, y = 38 + Math.floor(i / 3) * 16, on = p.tops.includes(id);
          if (locked(id)) { btn(ctx, 'golock', x, y, 68, 14, fit(t(ING[id].name), 50), { style: 'paper', font: SMALL, icon: ICONS.lock }); return; }
          chip(ctx, 'top:' + id, x, y, 68, 14, fit(t(ING[id].name), 50), on, { data: id, icon: ingIcon(id), disabled: !on && p.tops.length >= MAX_TOPS });
        });
      }
      // betyget per kundgrupp eller provpanelen
      if (!panel) {
        card(ctx, 164, 114, 214, 76, { tape: false, line: false, tint: 0xfbf6ea });
        txt(ctx, t('Betyg per kundgrupp'), 170, 117, '#9e1b22');
        const R = ratingsOf(p, p.price);
        GROUPS.forEach((g, i) => {
          const y = 127 + i * 15;
          ctx.drawImage(groupIcon(g.id), 170, y);
          txt(ctx, t(g.name), 182, y + 2, INK);
          stars(ctx, 250, y, R[g.id]);
          const why = commentFor(p, g.id, p.price, () => 0.99);
          txt(ctx, fit(t(COMMENT[why] || ''), 84), 290, y + 2, '#6a6050');
        });
      } else {
        ctx.drawImage(cloth(214, 76), 164, 114);
        ctx.fillStyle = INK; ctx.fillRect(164, 114, 214, 1); ctx.fillRect(164, 189, 214, 1); ctx.fillRect(164, 114, 1, 76); ctx.fillRect(377, 114, 1, 76);
        panel.forEach((q, i) => {
          const y = 116 + i * 25, a = panelT - q.at;
          const spr = personSprite(q.look, 'down', 0);
          ctx.fillStyle = '#f1ebe0'; ctx.fillRect(167, y, 22, 23);
          ctx.drawImage(spr, 2, 1, 20, 22, 168, y + 1, 20, 22);
          // gästen tar burgaren till munnen och tar ett bett
          ctx.save(); ctx.beginPath(); ctx.rect(167, y, 22, 23); ctx.clip();   // burgaren och reaktionen stannar i gästens ruta
          if (a >= 0 && a < BITE + 0.25) {
            const bs = burgerSprite(perfect(p), 'B'), lift = a < 0.3 ? Math.round((0.3 - a) * 30) : 0, bx2 = 181 - (bs.width >> 1), by2 = y + 14 + lift;
            ctx.drawImage(bs, bx2, by2);
            if (a >= 0.3) { ctx.fillStyle = '#f1ebe0'; ctx.fillRect(bx2 + bs.width - 5, by2, 5, 2); ctx.fillRect(bx2 + bs.width - 3, by2 + 2, 3, 1); }   // bettet
            if (a >= 0.3 && a < 0.55) { ctx.fillStyle = '#e8b878'; ctx.fillRect(bx2 + bs.width + 1, by2 - 2, 1, 1); ctx.fillRect(bx2 + bs.width + 3, by2, 1, 1); }   // smulor
          }
          if (a >= BITE) reaction(ctx, q, 168, y + 9, a - BITE);
          ctx.restore();
          ctx.fillStyle = INK; ctx.fillRect(166, y - 1, 24, 1); ctx.fillRect(166, y + 23, 24, 1); ctx.fillRect(166, y, 1, 23); ctx.fillRect(189, y, 1, 23);
          if (a < BITE) return;   // bubblan med betyget kommer när gästen har smakat
          // pratbubbla med kommentaren
          const w = 182;
          ctx.fillStyle = INK; ctx.fillRect(193, y + 1, w, 21); ctx.fillRect(191, y + 9, 2, 3);
          ctx.fillStyle = '#f4f1ea'; ctx.fillRect(194, y + 2, w - 2, 19); ctx.fillRect(192, y + 10, 2, 1);
          ctx.drawImage(groupIcon(q.gid), 197, y + 4);
          stars(ctx, 209, y + 4, Math.min(q.st, Math.floor((a - BITE) / 0.1) + 1));
          txt(ctx, t(GROUPS.find((g) => g.id === q.gid).name), 247, y + 5, '#6a6050');
          txt(ctx, fit(t(q.c), w - 10), 198, y + 14, INK);
        });
        btn(ctx, 'closepanel', 362, 116, 13, 12, '', { style: 'paper', icon: ICONS.cross });
      }
      // Ta bort från menyn ligger här i stället för ett ✕ på 17 punkter på menykortet (rapporten 17 dec, u7)
      const del = old && s.menu.length > 1, bw = del ? 44 : 70;
      btn(ctx, 'cancel', 166, 194, bw, 18, fit(t('Avbryt'), bw - 6), { style: 'paper', font: SMALL });
      if (del) btn(ctx, 'delburger', 214, 194, 80, 18, fit(delAsk > 0 ? t('Säker? Tryck igen') : t('Ta bort från menyn'), 76), { style: delAsk > 0 ? 'tomato' : 'paper', font: SMALL });
      btn(ctx, 'save', del ? 298 : 252, 194, del ? 80 : 126, 18, fit(t('Spara på menyn'), (del ? 80 : 126) - 4), { style: 'tomato', font: SMALL });
      if (flash && flashT > 0) { const w = tw(flash) + 10; ctx.fillStyle = INK; ctx.fillRect(192 - (w >> 1), 176, w, 11); txt(ctx, flash, 192, 179, GOLD, { align: 'center' }); }
      drawHud(ctx, s);
      // rubriken (vad vi gör just nu) uppe till vänster, ovanför skärbrädan
      const title = old ? t('Ändra burgare {0}', slot + 1) : t('Ny burgare');
      txt(ctx, title, 7, 20, TOMATO, { font: BIG, shadow: '#3a2414' });
    },
    click(r) {
      const id = r.id;
      if (id === '__disabled') { play('fel'); say(t('Högst {0} pålägg', MAX_TOPS)); return; }
      if (id.startsWith('sauce:')) { p.sauce = r.data; changed(); play('sauce'); }
      else if (id.startsWith('cheese:')) { p.cheese = r.data; changed(); play('cheese'); }
      else if (id.startsWith('bun:')) { p.bun = r.data; changed(); play('bun'); }
      else if (id.startsWith('patty:')) { p.patty = r.data; changed(); play('pattyon'); }
      else if (id.startsWith('page:')) { page = id.slice(5); play('tap'); }
      else if (id === 'golock') G.openShop?.('designer');
      else if (id.startsWith('top:')) {
        const i = p.tops.indexOf(r.data);
        if (i >= 0) p.tops.splice(i, 1); else if (p.tops.length < MAX_TOPS) p.tops.push(r.data);
        changed(); play('veg');
      } else if (id === 'dice') { ideaIx = (ideaIx + 1) % ideas.length; p.name = ideaText(ideas[ideaIx]); named = true; play('tap'); }
      else if (id === 'name') {
        play('tap'); editing = true;
        G.editText(p.name, 14, (v) => { p.name = v; named = true; }, () => { editing = false; if (!p.name.trim()) { named = false; changed(); } });
      } else if (id === 'pminus') { p.price = Math.max(10, p.price - 5); priced = true; panel = null; play('tap'); }
      else if (id === 'pplus') { p.price = Math.min(300, p.price + 5); priced = true; panel = null; play('tap'); }
      else if (id === 'psug') { p.price = suggestPrice(p); priced = false; panel = null; play('tap'); }
      else if (id === 'panel') runPanel();
      else if (id === 'closepanel') panel = null;
      else if (id === 'cancel') { play('click'); G.goto('evening', { tab: 'meny' }); }
      else if (id === 'delburger') {
        if (delAsk > 0) { removeMenuBurger(s, slot); G.persist(); play('chalk'); G.goto('evening', { tab: 'meny' }); }
        else { delAsk = 2.5; play('tap'); }
      }
      else if (id === 'save') {
        if (!p.name.trim()) p.name = ideaText(ideas[0]);
        const ok = setMenuBurger(s, slot, p);
        if (ok === 'dup') { play('fel'); say(t('Den burgaren finns redan på menyn')); return; }
        if (ok === 'bench') { play('fel'); say(t('Disken rymmer {0} bröd/biffar och {1} pålägg', BENCH_LEFT, BENCH_RIGHT)); return; }
        s.designed = true;   // Game Center: egen_burgare (js/gamecenter.js gcMal)
        G.persist(); play('buy');
        G.goto('evening', { tab: 'meny' });
      }
    },
    key(code) { if (code === 'Escape') G.goto('evening', { tab: 'meny' }); },
    _debug: { burger: () => ({ ...p, tops: [...p.tops] }), panel: () => panel, panelT: () => panelT, runPanel },
  };
}
