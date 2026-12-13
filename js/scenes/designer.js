// PIZZADESIGNERN («Ny pizza»): bakbänken i mjöligt trä. Välj sås, ost och upp till fem pålägg,
// döp pizzan och sätt priset. Förhandsvisningen är samma pizzasprite som i spelet (pizzaGrid),
// i designerns storlek och i bubblans storlek. Smakprofilen ger betyg per kundgrupp, och en
// provpanel på tre gäster säger vad de tycker.
import { personSprite, makeLook } from '../core/people.js';
import { BIG, SMALL } from '../core/floor-pix.js';
import { ui, btn, txt, tw, fit, wrap, card, woodBench, cloth, stars, groupIcon, ICONS, CHALK, GOLD, INK, TOMATO } from '../ui.js';
import { pizzaSprite, perfect, ingIcon, bubble, ICON } from '../pizza-art.js';
import { SAUCES, CHEESES, BASE_TOPS, GOURMET_TOPS, BENCH_TOPS, MAX_TOPS, GROUPS, ING, TASTE_AXES, TASTE_NAME, costOf, suggestPrice } from '../data.js';
import { setMenuPizza } from '../state.js';
import { owns } from '../kop.js';
import { profileOf, ratingsOf, starsFor, commentFor, nameIdeas } from '../taste.js';
import { drawHud } from '../hud.js';
import { play, music } from '../sound.js';
import { t, kr, ideaText } from '../i18n.js';

const COMMENT = {
  k_trakig: 'Lite tråkig.', k_formycket: 'För mycket grejer!', k_ingenost: 'Var är osten?', k_ingensas: 'Torr utan sås.',
  k_ananaskebab: 'Ananas OCH kebab?!', k_ananasoliver: 'Ananas med oliver? Nej.', k_usch_oliver: 'Usch, oliver!', k_usch_lok: 'Usch, lök!',
  k_salt: 'För salt.', k_fet: 'För fet för mig.', k_stark: 'För stark!', k_frasch: 'Fräsch!', k_dyr: 'För dyr.', k_billig: 'Billig och god!',
  k_barnen: 'Perfekt till barnen!', k_basta: 'Bästa på länge!', k_mums: 'Mums!', k_god: 'God!', k_godig: 'Riktigt god.', k_okej: 'Helt okej.', k_nej: 'Nej tack.',
};
export { COMMENT };

export function makeDesigner(G, { slot = 0 } = {}) {
  music('kvall');
  const s = G.save;
  const old = s.menu[slot];
  const p = old ? { name: old.name, sauce: old.sauce, cheese: old.cheese, tops: [...old.tops], price: old.price }
    : { name: '', sauce: 'tomat', cheese: 'mozzarella', tops: [], price: 0 };
  let ideas = nameIdeas(p), ideaIx = 0, named = !!old, priced = !!old;
  if (!named) p.name = ideaText(ideas[0]);
  if (!priced) p.price = suggestPrice(p);
  let panel = null, flash = null, flashT = 0, tm = 0, editing = false, page = 'bas';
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
    if (gid === 'pensionarer') return { ...L, kid: false, hair: '#e6e2da', glasses: 'round' };
    if (gid === 'studenter') return { ...L, kid: false, bag: 'backpack' };
    return { ...L, kid: false };
  }
  function runPanel() {
    const gs = [...GROUPS].sort(() => Math.random() - 0.5).slice(0, 3);
    panel = gs.map((g, i) => ({ gid: g.id, st: starsFor(p, g.id, p.price), c: COMMENT[commentFor(p, g.id, p.price)] || '', look: tasterLook(g.id, 1 + ((Math.random() * 1e6) | 0)), at: i * 0.35 }));
    play('chalk');
  }

  function chip(ctx, id, x, y, w, h, label, on, { icon = null, data = null, disabled = false } = {}) {
    btn(ctx, id, x, y, w, h, label, { style: 'paper', font: SMALL, sel: on, icon, data, disabled });
  }

  return {
    name: 'designer',
    update(dt) { tm += dt; if (flashT > 0) flashT -= dt; },
    draw(ctx) {
      ctx.drawImage(woodBench(384, 216), 0, 0);
      // ---------- vänster: förhandsvisningen ----------
      // en rund träskärbräda under pizzan
      ctx.fillStyle = 'rgba(40,20,10,.35)'; ctx.fillRect(16, 63, 124, 2);
      for (let y = 0; y < 36; y++) {
        const hw = Math.round(Math.sqrt(1 - ((y - 17.5) / 18) ** 2) * 62);
        ctx.fillStyle = y < 3 ? '#e8b878' : y > 31 ? '#7a4a24' : y % 5 === 0 ? '#b07a44' : '#c08a50';
        ctx.fillRect(78 - hw, 28 + y, hw * 2, 1);
      }
      const big = pizzaSprite(perfect(p), 'D');
      ctx.drawImage(big, 78 - (big.width >> 1), 46 - (big.height >> 1));
      // bubblan: så ser kunden beställa den
      const [bx, by] = bubble(ctx, 143, 62, 30, 21);
      ctx.drawImage(pizzaSprite(perfect(p), 'B'), bx, by + 1);
      ctx.drawImage(ICON.plate, bx + 20, by + 6);
      // namnet
      ui.add('name', 6, 70, 130, 17);
      card(ctx, 6, 70, 130, 17, { tape: false, line: false });
      const caret = editing && (tm * 2 | 0) % 2 ? '_' : '';
      txt(ctx, fit(p.name.toUpperCase(), 112) + caret, 11, 75, INK, { font: BIG });
      ctx.drawImage(ICONS.pen, 125, 75);
      btn(ctx, 'dice', 140, 70, 17, 17, '', { style: 'paper', icon: ICONS.dice });
      // priset
      txt(ctx, t('Pris'), 8, 98, '#3a2414');
      btn(ctx, 'pminus', 30, 92, 16, 16, '', { style: 'tomato', icon: ICONS.minus });
      card(ctx, 49, 92, 50, 16, { tape: false, line: false });
      txt(ctx, kr(p.price), 74, 97, '#9e1b22', { font: BIG, align: 'center' });
      btn(ctx, 'pplus', 102, 92, 16, 16, '', { style: 'tomato', icon: ICONS.plus });
      const sug = suggestPrice(p);
      btn(ctx, 'psug', 122, 92, 36, 16, t('Förslag'), { style: 'paper', font: SMALL, sel: p.price === sug });
      const cost = costOf(p);
      txt(ctx, t('Råvaror {0} · förslag {1}', kr(cost), kr(sug)), 8, 113, '#4a2e18');
      txt(ctx, t('Vinst per pizza {0}', kr(p.price - cost)), 8, 121, p.price - cost > 0 ? '#1d5a2c' : '#9e1b22');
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
      txt(ctx, t('Sås'), 166, 22, '#3a2414');
      [...SAUCES, null].forEach((id, i) => chip(ctx, 'sauce:' + i, 166 + i * 60, 29, id ? 57 : 32, 14, id ? fit(t(ING[id].name), 38) : t('Ingen'), p.sauce === id, { data: id, icon: id ? ingIcon(id) : null }));   // tre såser + «ingen» (smalare)
      txt(ctx, t('Ost'), 166, 47, '#3a2414');
      [...CHEESES, null].forEach((id, i) => chip(ctx, 'cheese:' + i, 166 + i * 72, 54, 69, 14, id ? t(ING[id].name) : t('Ingen'), p.cheese === id, { data: id, icon: id ? ingIcon(id) : null }));
      txt(ctx, t('Pålägg ({0}/{1})', p.tops.length, MAX_TOPS), 166, 72, '#3a2414');
      // två sidor pålägg: de vanliga och gourmetpåläggen (köp i appen); de låsta öppnar butiken
      btn(ctx, 'page:bas', 268, 68, 52, 12, t('Vanliga'), { style: 'paper', font: SMALL, sel: page === 'bas' });
      btn(ctx, 'page:gourmet', 324, 68, 54, 12, t('Gourmet'), { style: 'paper', font: SMALL, sel: page === 'gourmet', icon: owns('gourmet') ? null : ICONS.lock });
      if (page === 'bas') {
        BASE_TOPS.forEach((id, i) => {
          const on = p.tops.includes(id);
          chip(ctx, 'top:' + id, 166 + (i % 4) * 54, 81 + (i >> 2) * 16, 51, 14, fit(t(ING[id].name), 32), on, { data: id, icon: ingIcon(id), disabled: !on && p.tops.length >= MAX_TOPS });
        });
      } else if (owns('gourmet')) {
        GOURMET_TOPS.forEach((id, i) => {
          const on = p.tops.includes(id);
          chip(ctx, 'top:' + id, 166 + (i % 4) * 54, 81, 51, 14, fit(t(ING[id].name), 32), on, { data: id, icon: ingIcon(id), disabled: !on && p.tops.length >= MAX_TOPS });
        });
        txt(ctx, t('Bänken rymmer {0} sorters pålägg', BENCH_TOPS), 166, 100, '#4a2e18');
      } else {
        GOURMET_TOPS.forEach((id, i) => btn(ctx, 'golock', 166 + (i % 4) * 54, 81, 51, 14, fit(t(ING[id].name), 32), { style: 'paper', font: SMALL, icon: ingIcon(id) }));
        btn(ctx, 'golock', 166, 97, 212, 14, t('Lås upp i butiken'), { style: 'tomato', font: SMALL, icon: ICONS.lock });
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
          const y = 116 + i * 25;
          const spr = personSprite(q.look, 'down', 0);
          ctx.fillStyle = '#f1ebe0'; ctx.fillRect(167, y, 22, 23);
          ctx.drawImage(spr, 2, 1, 20, 22, 168, y + 1, 20, 22);
          ctx.fillStyle = INK; ctx.fillRect(166, y - 1, 24, 1); ctx.fillRect(166, y + 23, 24, 1); ctx.fillRect(166, y, 1, 23); ctx.fillRect(189, y, 1, 23);
          // pratbubbla med kommentaren
          const w = 182;
          ctx.fillStyle = INK; ctx.fillRect(193, y + 1, w, 21); ctx.fillRect(191, y + 9, 2, 3);
          ctx.fillStyle = '#f4f1ea'; ctx.fillRect(194, y + 2, w - 2, 19); ctx.fillRect(192, y + 10, 2, 1);
          ctx.drawImage(groupIcon(q.gid), 197, y + 4);
          stars(ctx, 209, y + 4, q.st);
          txt(ctx, t(GROUPS.find((g) => g.id === q.gid).name), 247, y + 5, '#6a6050');
          txt(ctx, fit(t(q.c), w - 10), 198, y + 14, INK);
        });
        btn(ctx, 'closepanel', 362, 116, 13, 12, '', { style: 'paper', icon: ICONS.cross });
      }
      btn(ctx, 'cancel', 166, 194, 70, 18, t('Avbryt'), { style: 'paper', font: SMALL });
      btn(ctx, 'save', 252, 194, 126, 18, t('Spara på menyn'), { style: 'tomato', font: SMALL });
      if (flash && flashT > 0) { const w = tw(flash) + 10; ctx.fillStyle = INK; ctx.fillRect(192 - (w >> 1), 176, w, 11); txt(ctx, flash, 192, 179, GOLD, { align: 'center' }); }
      drawHud(ctx, s);
      // rubriken (vad vi gör just nu) uppe till vänster, ovanför skärbrädan
      const title = old ? t('Ändra pizza {0}', slot + 1) : t('Ny pizza');
      txt(ctx, title, 7, 20, TOMATO, { font: BIG, shadow: '#3a2414' });
    },
    click(r) {
      const id = r.id;
      if (id === '__disabled') { play('fel'); say(t('Högst {0} pålägg', MAX_TOPS)); return; }
      if (id.startsWith('sauce:')) { p.sauce = r.data; changed(); play('tap'); }
      else if (id.startsWith('cheese:')) { p.cheese = r.data; changed(); play('tap'); }
      else if (id.startsWith('page:')) { page = id.slice(5); play('tap'); }
      else if (id === 'golock') G.openShop?.('designer');
      else if (id.startsWith('top:')) {
        const i = p.tops.indexOf(r.data);
        if (i >= 0) p.tops.splice(i, 1); else if (p.tops.length < MAX_TOPS) p.tops.push(r.data);
        changed(); play('sprinkle');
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
      else if (id === 'save') {
        if (!p.name.trim()) p.name = ideaText(ideas[0]);
        const ok = setMenuPizza(s, slot, p);
        if (ok === 'dup') { play('fel'); say(t('Den pizzan finns redan på menyn')); return; }
        if (ok === 'bench') { play('fel'); say(t('Menyn får ha högst {0} sorters pålägg', BENCH_TOPS)); return; }
        G.persist(); play('buy');
        G.goto('evening', { tab: 'meny' });
      }
    },
    key(code) { if (code === 'Escape') G.goto('evening', { tab: 'meny' }); },
    _debug: { pizza: () => ({ ...p, tops: [...p.tops] }), panel: () => panel, runPanel },
  };
}
