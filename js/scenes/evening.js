// KVÄLLSMENYN: griffeltavlan på tegelväggen. Flikar (kritade lappar) till vänster: dagens resultat,
// grossisten, menyn och lokalen. Under dem anställ-lappen med sina två mätare och den stora
// tomatröda knappen «Nästa dag». Allt ritas i canvas i spelets formspråk.
import { personSprite } from '../core/people.js';
import { BIG, SMALL } from '../core/floor-pix.js';
import { ui, btn, txt, tw, fit, wrap, card, chalkboard, brickWall, meter, stars, groupIcon, ICONS, dim, CHALK, CHALK_DIM, GOLD, INK } from '../ui.js';
import { pizzaSprite, perfect, ingIcon } from '../pizza-art.js';
import { INGREDIENTS, ING, GROUPS, STAGES, HIRE_RULE, costOf, PACK } from '../data.js';
import { owns } from '../kop.js';
import { stageOf, nextStage, stageReady, upgradeStage, buy, packPrice, restockAll, menuIngredients, menuSlots, removeMenuPizza, applicants, hireMeters, hire, weekWage, hireUnlockStage } from '../state.js';
import { ratingsOf } from '../taste.js';
import { drawHud } from '../hud.js';
import { waiterLook, nameOf } from './day.js';
import { play, music } from '../sound.js';
import { t, kr } from '../i18n.js';

const TABS = [['dagen', 'Dagen'], ['grossist', 'Grossisten'], ['meny', 'Menyn'], ['lokal', 'Lokalen']];
const X0 = 96, Y0 = 26;

export function makeEvening(G, opts = {}) {
  music('kvall');
  const s = G.save;
  let tab = opts.tab || 'dagen';
  let overlay = null;              // { kind: 'upgrade' | 'hired', ... }
  let flash = null, flashT = 0;    // kort kritmeddelande
  let tm = 0;
  const say = (m) => { flash = m; flashT = 2.2; };

  function bust(ctx, look, x, y) {
    const spr = personSprite(look, 'down', 0);
    ctx.fillStyle = '#d8cdb8'; ctx.fillRect(x, y, 40, 48);
    for (let yy = 0; yy < 48; yy += 4) for (let xx = 0; xx < 40; xx += 4) if (((xx + yy) / 4) % 2 === 0) { ctx.fillStyle = '#cfc2aa'; ctx.fillRect(x + xx, y + yy, 4, 4); }
    ctx.drawImage(spr, 2, 1, 20, 24, x, y, 40, 48);
    ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, 42, 1); ctx.fillRect(x - 1, y + 48, 42, 1); ctx.fillRect(x - 1, y, 1, 48); ctx.fillRect(x + 40, y, 1, 48);
  }
  // en rad om den sökande, efter vad hen är bra på
  function blurb(a) {
    if (a.speed >= 4 && a.friendly >= 4) return 'Snabb och alltid glad.';
    if (a.speed >= 4) return 'Snabb som en moped.';
    if (a.friendly >= 4) return 'Ler mot alla gäster.';
    if (a.speed <= 2 && a.friendly <= 2) return 'Ny i branschen.';
    return ['Har jobbat på café.', 'Pluggar på dagarna.', 'Har kört pizzabud.', 'Vill lära sig baka.'][a.nameIx % 4];
  }
  function pips(ctx, x, y, n, col = '#c9323a') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = INK; ctx.fillRect(x + i * 6, y, 5, 5); ctx.fillStyle = i < n ? col : '#d8d0c0'; ctx.fillRect(x + i * 6 + 1, y + 1, 3, 3); }
  }

  // ---------- flikarna ----------
  function drawDagen(ctx) {
    const r = s.last;
    if (!r) {
      txt(ctx, t('Välkommen till Hålet i väggen!'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
      const lines = wrap(t('Du har hyrt ett sunkigt hål i väggen med en gammal elugn. Baka varje pizza själv, håll kunderna nöjda och spara till nästa lokal. Kunderna beställer från din meny.'), 270);
      lines.forEach((l, i) => txt(ctx, l, X0 + 4, Y0 + 18 + i * 8, CHALK));
      txt(ctx, t('Tryck på Nästa dag för att öppna!'), X0 + 4, Y0 + 24 + lines.length * 8, '#8ee03c');
    } else {
      txt(ctx, t('Dag {0} - resultat', r.day), X0 + 4, Y0 + 4, GOLD, { font: BIG });
      const L = [[t('Gäster'), r.guests], [t('Nöjda gäster'), r.happy], [t('Gick hem'), r.left], [t('Fel pizza'), r.wrong]];
      L.forEach(([a, b], i) => { txt(ctx, a, X0 + 4, Y0 + 20 + i * 10, CHALK); txt(ctx, String(b), X0 + 100, Y0 + 20 + i * 10, CHALK, { align: 'right' }); });
      if (r.stars) { txt(ctx, t('Dagens betyg'), X0 + 4, Y0 + 64, GOLD); stars(ctx, X0 + 4, Y0 + 73, r.stars); }
      const R = [[t('Intäkt'), r.revenue, 1], [t('Dricks'), r.tips, 1], [t('Råvaror'), -r.used, 0], [t('Hyra'), -r.rent, 0], [t('Löner'), -r.wages, 0]];
      R.forEach(([a, b], i) => { txt(ctx, a, X0 + 140, Y0 + 20 + i * 10, CHALK); txt(ctx, (b > 0 ? '+' : '') + kr(b), X0 + 274, Y0 + 20 + i * 10, b < 0 ? '#ffb0a0' : '#c8f0a8', { align: 'right' }); });
      ctx.fillStyle = CHALK; ctx.fillRect(X0 + 140, Y0 + 71, 134, 1);
      txt(ctx, t('Vinst'), X0 + 140, Y0 + 75, GOLD, { font: BIG });
      txt(ctx, (r.profit > 0 ? '+' : '') + kr(r.profit), X0 + 274, Y0 + 75, r.profit >= 0 ? '#8ee03c' : '#ff6a6a', { font: BIG, align: 'right' });
    }
    // låga lager bland menyns råvaror
    const low = [...menuIngredients(s)].filter((id) => s.stock[id] < 6);
    const yb = Y0 + 94;
    if (low.length) {
      txt(ctx, t('Snart slut:'), X0 + 4, yb, '#ffb0a0');
      let x = X0 + 4 + tw(t('Snart slut:')) + 4;
      for (const id of low.slice(0, 6)) { ctx.drawImage(ingIcon(id), x, yb - 2); x += 14; txt(ctx, String(s.stock[id]), x, yb, s.stock[id] ? GOLD : '#ff6a6a'); x += 12; }
      btn(ctx, 'tab:grossist', X0 + 196, yb - 5, 80, 15, t('Till grossisten'), { style: 'chalk', font: SMALL });
    } else txt(ctx, t('Lagret räcker till menyn.'), X0 + 4, yb, '#c8f0a8');
    // nästa mål
    goalBlock(ctx, X0 + 4, yb + 14);
  }
  function goalBlock(ctx, x, y) {
    const rd = stageReady(s);
    if (rd) {
      txt(ctx, t('Nästa lokal: {0}', t(rd.stage.name)), x, y, GOLD);
      meterRow(ctx, x, y + 10, ICONS.smile, t('Nöjda gäster'), s.happyTotal, rd.stage.needHappy, `${s.happyTotal}/${rd.stage.needHappy}`);
      meterRow(ctx, x, y + 22, ICONS.coin, t('Kassa'), s.cash, rd.stage.cost, `${Math.round(s.cash)}/${rd.stage.cost}`);
      if (rd.cashOk && rd.happyOk) btn(ctx, 'tab:lokal', x + 190, y + 8, 82, 24, t('Bygg om!'), { style: 'tomato', font: BIG });
    } else {
      txt(ctx, t('Lokalen: {0}', t(stageOf(s).name)), x, y, GOLD);
      txt(ctx, t('Nästa lokal, Trattorian, kommer i en uppdatering.'), x, y + 10, CHALK_DIM);
    }
  }
  function meterRow(ctx, x, y, icon, label, have, need, num) {
    ctx.drawImage(icon, x, y - 1);
    txt(ctx, label, x + 10, y, CHALK);
    meter(ctx, x + 84, y, 70, 5, need ? have / need : 1);
    txt(ctx, num, x + 160, y, have >= need ? '#8ee03c' : CHALK);
  }

  function drawGrossist(ctx) {
    txt(ctx, t('Grossisten'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    txt(ctx, t('{0} portioner per förpackning', PACK), X0 + 100, Y0 + 6, CHALK_DIM);
    const used = menuIngredients(s);
    // gourmetpåläggen (köp i appen) står bara här när de är köpta; då blir raderna tätare (9 per kolumn)
    const list = INGREDIENTS.filter((ing) => !ing.gourmet || owns('gourmet') || s.stock[ing.id] > 0);
    const per = Math.ceil(list.length / 2), rh = per > 7 ? 16 : 21, bh = per > 7 ? 14 : 16;
    list.forEach((ing, i) => {
      const col = i < per ? 0 : 1, row = i % per, x = X0 + 2 + col * 140, y = Y0 + 18 + row * rh;
      const on = used.has(ing.id);
      ctx.drawImage(ingIcon(ing.id), x, y + 1);
      txt(ctx, fit(t(ing.name), 70), x + 15, y + 1, on ? '#fff4c0' : CHALK_DIM);
      const n = s.stock[ing.id];
      txt(ctx, t('I lager {0}', n), x + 15, y + 9, n <= 0 ? '#ff6a6a' : on && n < 6 ? GOLD : CHALK_DIM);
      const pr = packPrice(ing.id);
      btn(ctx, 'buy:' + ing.id, x + 88, y, 46, bh, '+' + PACK + ' ' + kr(pr), { style: 'paper', font: SMALL, disabled: s.cash < pr, data: ing.id });
    });
    // fyll på allt menyn behöver
    let est = 0;
    for (const id of used) est += Math.max(0, Math.ceil((20 - s.stock[id]) / PACK)) * packPrice(id);
    btn(ctx, 'restock', X0 + 4, Y0 + 168, 170, 18, est ? t('Fyll på menyns råvaror ({0})', kr(est)) : t('Menyns råvaror är påfyllda'), { style: 'basil', font: SMALL, disabled: !est || s.cash < Math.min(...[...used].map(packPrice)) });
  }

  function drawMeny(ctx) {
    const n = menuSlots(s);
    txt(ctx, t('Menyn'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    txt(ctx, t('{0} av {1} platser', s.menu.length, n), X0 + 50, Y0 + 6, CHALK_DIM);
    txt(ctx, t('Tryck på en pizza för att ändra den'), X0 + 276, Y0 + 6, CHALK_DIM, { align: 'right' });
    // fler än sex platser (köpet «Fler menyplatser» i Kvarterspizzerian): fyra smalare lappar per rad
    const cols = n > 6 ? 4 : 3, cw = n > 6 ? 66 : 86, pitch = n > 6 ? 69 : 92, half = cw >> 1;
    for (let i = 0; i < n; i++) {
      const col = i % cols, row = (i / cols) | 0, x = X0 + 4 + col * pitch, y = Y0 + 18 + row * 74;
      const p = s.menu[i];
      if (!p) {
        btn(ctx, 'new:' + i, x, y, cw, 68, t('+ Ny pizza'), { style: 'chalk', font: SMALL, data: i });
        continue;
      }
      ui.add('edit:' + i, x, y, cw, 68, i);
      const down = ui.pressed === 'edit:' + i ? 1 : 0;
      card(ctx, x + down, y + down, cw, 68, { tape: true, line: false });
      const cx = x + down, cy = y + down;
      txt(ctx, String(i + 1), cx + 4, cy + 4, '#b8281e', { font: BIG });
      const sp = pizzaSprite(perfect(p), 'C');
      ctx.drawImage(sp, cx + half - (sp.width >> 1), cy + 5);
      txt(ctx, fit(p.name, cw - 6), cx + half, cy + 22, INK, { align: 'center' });
      txt(ctx, kr(p.price), cx + half, cy + 30, '#b8281e', { font: BIG, align: 'center' });
      txt(ctx, fit(t('Råvaror {0}', kr(costOf(p))), cw - 4), cx + half, cy + 40, '#6a6050', { align: 'center' });
      const R = ratingsOf(p, p.price), gw = cols === 4 ? 31 : 41, sq = cols === 4 ? 4 : 5;
      GROUPS.forEach((g, gi) => {
        const gx = cx + 3 + (gi & 1) * gw, gy = cy + 48 + (gi >> 1) * 9;
        ctx.drawImage(groupIcon(g.id), gx, gy);
        for (let k = 0; k < 5; k++) { ctx.fillStyle = k < R[g.id] ? '#e8a020' : '#d8d0c0'; ctx.fillRect(gx + 10 + k * sq, gy + 2, sq - 1, sq - 1); }
      });
      if (s.menu.length > 1) btn(ctx, 'del:' + i, cx + cw - 12, cy + 2, 10, 10, '', { style: 'paper', icon: ICONS.cross, data: i });
    }
    const full = s.menu.length >= n;
    btn(ctx, 'newpizza', X0 + 4, Y0 + 166, 120, 20, t('Ny pizza'), { style: 'tomato', font: BIG, icon: ICONS.slice, disabled: full });
    if (full && !owns('menu')) btn(ctx, 'shop:meny', X0 + 130, Y0 + 166, 146, 20, t('Fler menyplatser i butiken'), { style: 'chalk', font: SMALL, icon: ICONS.coin });
    else if (full) wrap(t('Menyn är full - tryck på en pizza för att byta ut den'), 144).forEach((l, i) => txt(ctx, l, X0 + 130, Y0 + 168 + i * 8, CHALK_DIM));
  }

  function drawLokal(ctx) {
    const cur = stageOf(s), nx = nextStage(s);
    txt(ctx, t('Lokalen'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    const info = (st, x, y, w, head) => {
      card(ctx, x, y, w, 72, { tape: false });
      txt(ctx, head, x + 5, y + 2, '#b8281e');
      txt(ctx, fit(t(st.name), w - 8), x + 5, y + 12, INK, { font: BIG });
      [[t('Bord'), st.tables], [t('Ugnsplatser'), `${st.ovenSlots} (${t(st.oven === 'el' ? 'gammal elugn' : 'stenugn')})`], [t('Menyplatser'), st.menuSlots + (owns('menu') ? 2 : 0)], [t('Hyra per dag'), kr(st.rent)]]
        .forEach(([a, b], i) => { txt(ctx, a, x + 5, y + 26 + i * 9, '#4a4038'); txt(ctx, String(b), x + w - 5, y + 26 + i * 9, INK, { align: 'right' }); });
    };
    info(cur, X0 + 4, Y0 + 18, 130, t('Nu'));
    if (nx) {
      info(nx, X0 + 146, Y0 + 18, 130, t('Nästa'));
      const rd = stageReady(s);
      meterRow(ctx, X0 + 4, Y0 + 104, ICONS.smile, t('Nöjda gäster'), s.happyTotal, nx.needHappy, `${s.happyTotal}/${nx.needHappy}`);
      meterRow(ctx, X0 + 4, Y0 + 116, ICONS.coin, t('Kassa'), s.cash, nx.cost, `${Math.round(s.cash)}/${nx.cost}`);
      const lines = wrap(t('Skurat golv, rutiga dukar, fyra bord och en stenugn med två platser.'), 270);
      lines.forEach((l, i) => txt(ctx, l, X0 + 4, Y0 + 132 + i * 8, CHALK));
      btn(ctx, 'upgrade', X0 + 150, Y0 + 158, 126, 26, t('Bygg om ({0})', kr(nx.cost)), { style: 'tomato', font: SMALL, disabled: !(rd.cashOk && rd.happyOk) });
    } else {
      card(ctx, X0 + 146, Y0 + 18, 130, 72, { tape: false, tint: 0xd8d0c0 });
      ctx.drawImage(ICONS.lock, X0 + 152, Y0 + 24);
      txt(ctx, t('Trattorian'), X0 + 162, Y0 + 26, INK, { font: BIG });
      wrap(t('8 bord, uteservering och vedugn. Kommer i en uppdatering.'), 118).forEach((l, i) => txt(ctx, l, X0 + 152, Y0 + 42 + i * 8, '#4a4038'));
    }
  }

  // ---------- anställ: lappen till vänster och panelen ----------
  function drawHireCard(ctx, x, y) {
    const m = hireMeters(s);
    const id = 'hire';
    ui.add(id, x, y, 78, 54);
    const d = ui.pressed === id ? 1 : 0;
    card(ctx, x + d, y + d, 78, 54, { tape: true, line: false, tint: m.open && !m.full ? 0xfff2c0 : 0xf1ebe0 });
    txt(ctx, m.full ? t('Personal') : t('Anställ'), x + 6 + d, y + 5 + d, m.open || m.full ? '#1d5a2c' : '#7a1a22', { font: BIG });
    if (!m.open && !m.full) ctx.drawImage(ICONS.lock, x + 68 + d, y + 4 + d);
    if (m.locked) {
      // solo-lokalen: ingen mätare, bara var anställningen låses upp
      const un = hireUnlockStage(s);
      txt(ctx, t('Här gör du'), x + 6 + d, y + 18 + d, '#4a4038');
      txt(ctx, t('allt själv.'), x + 6 + d, y + 26 + d, '#4a4038');
      ctx.fillStyle = '#7a1a22'; ctx.fillRect(x + 4 + d, y + 35 + d, 70, 1);
      txt(ctx, t('Låses upp i'), x + 6 + d, y + 38 + d, '#7a1a22');
      txt(ctx, fit(t(un ? un.name : 'Kvarterspizzerian'), 68), x + 6 + d, y + 46 + d, '#7a1a22');
      return;
    }
    if (m.full) {
      const e = s.staff[0];
      txt(ctx, fit(nameOf(e.nameIx), 64), x + 6 + d, y + 18 + d, INK);
      txt(ctx, t('Servitör'), x + 6 + d, y + 27 + d, '#6a6050');
      txt(ctx, t('Lön {0}/dag', kr(e.wage)), x + 6 + d, y + 37 + d, '#6a6050');
      return;
    }
    ctx.drawImage(ICONS.coin, x + 5 + d, y + 18 + d);
    meter(ctx, x + 14 + d, y + 19 + d, 58, 4, m.cash / m.needCash);
    txt(ctx, `${Math.max(0, Math.round(m.cash))}/${m.needCash}`, x + 14 + d, y + 26 + d, m.cashOk ? '#1d5a2c' : '#6a6050');
    ctx.drawImage(ICONS.slice, x + 4 + d, y + 35 + d);
    meter(ctx, x + 14 + d, y + 36 + d, 58, 4, m.avg / m.needAvg);
    txt(ctx, `${m.avg.toFixed(1)}/${m.needAvg} ${t('per dag')}`, x + 14 + d, y + 43 + d, m.avgOk ? '#1d5a2c' : '#6a6050');
  }
  function drawHirePanel(ctx) {
    dim(ctx, 0.6);
    const x = 26, y = 24, w = 332, h = 186;
    ctx.drawImage(chalkboard(w, h), x, y);
    const m = hireMeters(s);
    txt(ctx, m.full ? t('Personalen') : m.locked ? t('Anställa?') : t('Anställ en servitör'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closehire', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    if (m.full) {
      const e = s.staff[0];
      card(ctx, x + 10, y + 26, 150, 100, { tape: true, line: false });
      bust(ctx, waiterLook(e.lookSeed), x + 16, y + 34);
      txt(ctx, nameOf(e.nameIx), x + 62, y + 34, INK, { font: BIG });
      txt(ctx, t('Servitör'), x + 62, y + 45, '#6a6050');
      txt(ctx, t('Snabbhet'), x + 62, y + 56, INK); pips(ctx, x + 62, y + 63, e.speed);
      txt(ctx, t('Vänlighet'), x + 62, y + 72, INK); pips(ctx, x + 62, y + 79, e.friendly, '#45b964');
      txt(ctx, t('Lön {0}/dag', kr(e.wage)), x + 16, y + 88, INK);
      wrap(t('Hen tar pizzorna från passet till rätt gäst och tar betalt. Du bakar. Fler roller kommer i en uppdatering.'), 150).forEach((l, i) => txt(ctx, l, x + 170, y + 30 + i * 8, CHALK));
      return;
    }
    if (m.locked) {
      const un = hireUnlockStage(s);
      const L = wrap(t('I Hålet i väggen gör du allt själv: bakar, tar betalt och serverar. Med en ny lokal kommer friheten.'), w - 24);
      L.forEach((l, i) => txt(ctx, l, x + 10, y + 26 + i * 8, CHALK));
      const yy = y + 34 + L.length * 8;
      card(ctx, x + 10, yy, w - 20, 26 + 8 * 2 + 6, { tape: true, line: false, tint: 0xfbf6ea });
      ctx.drawImage(ICONS.lock, x + 18, yy + 9);
      txt(ctx, t('Låses upp i {0}', t(un ? un.name : 'Kvarterspizzerian')), x + 30, yy + 10, '#7a1a22', { font: BIG });
      const L2 = wrap(t('Där kan du anställa en servitör när kassan räcker till {0} veckolöner och du har i snitt {1} gäster om dagen ({2} dagar).', HIRE_RULE.weeks, HIRE_RULE.guestsAvg, HIRE_RULE.days), w - 44);
      L2.forEach((l, i) => txt(ctx, l, x + 18, yy + 26 + i * 8, '#4a4038'));
      const rd = stageReady(s);
      if (rd) {
        const ym2 = yy + 60;
        txt(ctx, t('Nästa lokal: {0}', t(rd.stage.name)), x + 10, ym2, GOLD);
        meterRow(ctx, x + 10, ym2 + 11, ICONS.smile, t('Nöjda gäster'), s.happyTotal, rd.stage.needHappy, `${s.happyTotal}/${rd.stage.needHappy}`);
        meterRow(ctx, x + 10, ym2 + 23, ICONS.coin, t('Kassa'), s.cash, rd.stage.cost, `${Math.max(0, Math.round(s.cash))}/${rd.stage.cost}`);
      }
      return;
    }
    const intro = wrap(t('Man börjar alltid själv. När kassan och gästerna räcker kan du anställa en servitör som bär ut pizzorna och tar betalt medan du bakar.'), w - 24);
    intro.forEach((l, i) => txt(ctx, l, x + 10, y + 24 + i * 8, CHALK));
    const ym = y + 26 + intro.length * 8;
    meterRow(ctx, x + 10, ym, ICONS.coin, t('Kassa'), m.cash, m.needCash, `${Math.max(0, Math.round(m.cash))}/${m.needCash}`);
    txt(ctx, t('= {0} veckolöner', HIRE_RULE.weeks), x + 214, ym, CHALK_DIM);
    meterRow(ctx, x + 10, ym + 12, ICONS.slice, t('Gäster/dag'), m.avg, m.needAvg, `${m.avg.toFixed(1)}/${m.needAvg}`);
    txt(ctx, t('snitt {0} dagar', HIRE_RULE.days), x + 214, ym + 12, CHALK_DIM);
    const apps = applicants(s), yc = ym + 26;
    apps.forEach((a, i) => {
      const cx = x + 10 + i * 106, cw = 100, chh = y + h - yc - 8;
      card(ctx, cx, yc, cw, chh, { tape: true, line: false, tint: m.open ? 0xfbf6ea : 0xd8d0c4 });
      bust(ctx, waiterLook(a.lookSeed), cx + 5, yc + 6);
      txt(ctx, fit(nameOf(a.nameIx), 50), cx + 49, yc + 7, INK, { font: BIG });
      txt(ctx, t('Snabbhet'), cx + 49, yc + 18, '#4a4038'); pips(ctx, cx + 49, yc + 25, a.speed);
      txt(ctx, t('Vänlighet'), cx + 49, yc + 33, '#4a4038'); pips(ctx, cx + 49, yc + 40, a.friendly, '#45b964');
      txt(ctx, t('Lön {0}/dag', kr(a.wage)), cx + 5, yc + 57, INK);
      // receptlappens nedre halva: en rad om personen och vad anställningen kräver i kassan
      ctx.fillStyle = '#d8ccb4'; for (let xx = cx + 5; xx < cx + cw - 5; xx += 2) ctx.fillRect(xx, yc + 66, 1, 1);
      txt(ctx, fit(t(blurb(a)), cw - 10), cx + 5, yc + 70, '#6a5a48');
      const need = HIRE_RULE.weeks * weekWage(a.wage);
      txt(ctx, fit(t('Kräver {0} i kassan', kr(need)), cw - 10), cx + 5, yc + 79, s.cash >= need ? '#1d5a2c' : '#9a3a2a');
      const can = m.open && s.cash >= need;
      btn(ctx, 'hireapp:' + i, cx + 5, yc + chh - 20, cw - 10, 15, m.open ? t('Anställ') : t('Låst'), { style: 'basil', font: SMALL, disabled: !can, data: a });
    });
    if (!m.open) {
      ctx.fillStyle = 'rgba(14,10,20,.35)'; ctx.fillRect(x + 8, yc - 2, w - 16, y + h - yc - 4);
      const s2 = t('Fyll båda mätarna för att låsa upp'), ww = tw(s2) + 12;
      ctx.fillStyle = INK; ctx.fillRect(x + (w >> 1) - (ww >> 1), yc + 36, ww, 12);
      ctx.drawImage(ICONS.lock, x + (w >> 1) - (ww >> 1) - 10, yc + 35);
      txt(ctx, s2, x + (w >> 1), yc + 39, GOLD, { align: 'center' });
    }
  }
  function drawUpgradeOverlay(ctx) {
    dim(ctx, 0.65);
    const x = 62, y = 40, w = 260, h = 140;
    card(ctx, x, y, w, h, { tape: true, tint: 0xfff6dc });
    txt(ctx, t('Grattis!'), x + w / 2, y + 12, '#b8281e', { font: BIG, align: 'center' });
    txt(ctx, t(overlay.name), x + w / 2, y + 26, INK, { font: BIG, align: 'center' });
    const L = overlay.kind === 'upgrade'
      ? [t('Golvet är skurat och borden har rutiga dukar.'), t('Fyra bord i stället för två.'), t('Stenugn med två platser och jämn värme.'), owns('menu') ? t('Sju platser på menyn.') : t('Fem platser på menyn.')]
      : [t('{0} börjar i morgon.', overlay.name), t('Lämna pizzorna på passet - servitören tar dem.')];
    L.forEach((l, i) => txt(ctx, l, x + 16, y + 44 + i * 10, '#3a3028'));
    for (let i = 0; i < 18; i++) {   // konfetti i pizzafärger
      const a = tm * 2 + i, cx = x + 10 + ((i * 53) % (w - 20)), cy = y + 6 + ((i * 29 + tm * 30) % (h - 12));
      ctx.fillStyle = ['#c9323a', '#ffd23f', '#45b964', '#f1ebe0'][i % 4]; ctx.fillRect(Math.round(cx + Math.sin(a) * 3), Math.round(cy), 2, 2);
    }
    btn(ctx, 'closeov', x + w / 2 - 40, y + h - 28, 80, 20, t('Härligt!'), { style: 'basil', font: BIG });
  }

  return {
    name: 'evening',
    update(dt) { tm += dt; if (flashT > 0) flashT -= dt; },
    draw(ctx) {
      ctx.drawImage(brickWall(384, 216), 0, 0);
      ctx.drawImage(chalkboard(380, 194), 2, 20);
      // flikar
      TABS.forEach(([id, label], i) => btn(ctx, 'tab:' + id, 10, 28 + i * 17, 78, 15, t(label), { style: 'dark', font: SMALL, sel: tab === id && !overlay }));
      btn(ctx, 'shop:tab', 10, 96, 78, 15, t('Butiken'), { style: 'dark', font: SMALL, icon: ICONS.coin });   // köp i appen (js/butik.js)
      drawHireCard(ctx, 10, 116);
      btn(ctx, 'next', 10, 180, 78, 26, t('Nästa dag'), { style: 'tomato', font: SMALL, icon: ICONS.arrow });
      // skiljelinje av krita
      ctx.fillStyle = 'rgba(236,232,220,.25)'; for (let y = 26; y < 208; y += 2) ctx.fillRect(92, y, 1, 1);
      if (tab === 'dagen') drawDagen(ctx);
      else if (tab === 'grossist') drawGrossist(ctx);
      else if (tab === 'meny') drawMeny(ctx);
      else if (tab === 'lokal') drawLokal(ctx);
      if (flash && flashT > 0) { const w = tw(flash) + 10; ctx.fillStyle = INK; ctx.fillRect(236 - (w >> 1), 196, w, 11); txt(ctx, flash, 236, 199, GOLD, { align: 'center' }); }
      if (overlay?.kind === 'hire') drawHirePanel(ctx);
      else if (overlay) drawUpgradeOverlay(ctx);
      drawHud(ctx, s);
    },
    click(r) {
      const id = r.id;
      if (overlay) {
        if (id === 'closehire' || id === 'closeov') { overlay = null; play('click'); }
        else if (id.startsWith('hireapp:')) {
          if (hire(s, r.data)) {
            G.persist(); play('fanfare'); overlay = { kind: 'hired', name: nameOf(r.data.nameIx) };
            if (s.staff.length === 1) { G.st8?.('anstalld_1'); G.happy?.('anstalld'); }   // glatt ögonblick: första anställda
          }
        } else if (id === '__disabled') play('fel');
        return;
      }
      if (id.startsWith('tab:')) { tab = id.slice(4); play('chalk'); }
      else if (id.startsWith('shop:')) G.openShop?.(id === 'shop:meny' ? 'meny' : 'kvall');
      else if (id === 'next') { play('click'); G.goto('day'); }
      else if (id === 'hire') { overlay = { kind: 'hire' }; play('click'); }
      else if (id.startsWith('buy:')) { if (buy(s, r.data)) { play('buy'); G.persist(); } else play('fel'); }
      else if (id === 'restock') { const sp = restockAll(s); if (sp) { play('buy'); say(t('Köpt för {0}', kr(sp))); G.persist(); } }
      else if (id.startsWith('edit:')) { play('click'); G.goto('designer', { slot: r.data }); }
      else if (id.startsWith('new:') || id === 'newpizza') { play('click'); G.goto('designer', { slot: s.menu.length }); }
      else if (id.startsWith('del:')) { removeMenuPizza(s, r.data); G.persist(); play('chalk'); }
      else if (id === 'upgrade') { const nx = nextStage(s); if (upgradeStage(s)) { G.persist(); play('fanfare'); overlay = { kind: 'upgrade', name: nx.name }; G.st8?.('lokal_' + s.stage); } }
      else if (id === '__disabled') play('fel');
    },
    key(code) { if (code === 'Enter' && !overlay) G.goto('day'); if (code === 'Escape' && overlay) overlay = null; },
    _debug: { setTab(v) { tab = v; }, openHire() { overlay = { kind: 'hire' }; }, close() { overlay = null; }, tab: () => tab },
  };
}
export { STAGES, ING };
