// KVÄLLEN: bokstavstavlan på dinerväggen. Flikar till vänster: dagens kvitto, grossisten, menyn och lokalen.
// Under dem anställ-kvittot med sina två mätare och den stora ketchupröda knappen «Nästa dag».
// Allt ritas i canvas i spelets formspråk (ui.js).
import { personSprite, drawPerson, makeLook } from '../core/people.js';
import { WALK_SEQ } from '../walker.js';
import { BIG, SMALL } from '../core/floor-pix.js';
import { ui, btn, txt, tw, fit, wrap, card, chalkboard, brickWall, meter, stars, groupIcon, ICONS, dim, CHALK, CHALK_DIM, GOLD, INK } from '../ui.js';
import { burgerSprite, perfect, ingIcon } from '../burger-art.js';
import { INGREDIENTS, ING, GROUPS, STAGES, HIRE_RULE, costOf, PACK, MENU_MAX, KITCHEN, DECOR } from '../data.js';
import { owns, maybeOffer, starterOfferOn, OFFER_H, PRODUCTS } from '../kop.js';
import { priceText, canBuy } from '../shop.js';
import { menuSlots, slotPrice, buySlot } from '../menyplats.js';
import { stageOf, nextStage, stageReady, upgradeStage, buy, packPrice, restockAll, menuIngredients, removeMenuBurger, applicants, hireMeters, hire, weekWage, hireUnlockStage, openRoles, ROLES, kitchenLevel, kitchenNext, buyKitchen, hasDecor, buyDecor, goldDecor, chainRows, chainKr } from '../state.js';
import { ratingsOf } from '../taste.js';
import { drawHud } from '../hud.js';
import { cashierLook as waiterLook, chefLook, nameOf } from './day.js';
import { play, music } from '../sound.js';
import { t, kr } from '../i18n.js';
import { ht, julOk } from '../handelse.js';
import { paintRoom, paintBench, paintTable, paintChair, paintDecor, lampGlow, drawLights, TABLES_ALL, AISLE_Y } from '../room.js';
// nästa lokal som en liten bild (rapporten 17 dec, u8): rummet målat en gång och nedskalat till en fjärdedel
const thumbs = {};
function roomThumb(stage, menu) {
  if (thumbs[stage]) return thumbs[stage];
  const big = paintRoom(stage, menu), c = document.createElement('canvas'); c.width = 96; c.height = 54;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(big, 0, 0, 384, 216, 0, 0, 96, 54);
  return (thumbs[stage] = c);
}

// hela lokalen som en bild (rummet, bänken, skylten, borden och stolarna) till avtäckningen av en ny lokal
const scenes = {};
function roomScene(stage, menu) {
  if (scenes[stage]) return scenes[stage];
  const c = document.createElement('canvas'); c.width = 384; c.height = 216;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(paintRoom(stage, menu), 0, 0);
  g.drawImage(paintBench(stage), 0, 0);
  const D = paintDecor(stage), ti = paintTable(stage), ch = paintChair(stage);
  const items = TABLES_ALL.slice(0, STAGES[stage - 1].tables).flatMap((tb) => [
    { fy: tb.sy - 0.5, f: () => g.drawImage(ch, tb.sx - 8, tb.sy - 24) }, { fy: tb.y, f: () => g.drawImage(ti, tb.x, tb.y - ti.height) }]);
  if (D?.sign) items.push({ fy: 208, f: () => g.drawImage(D.sign, D.signAt[0], D.signAt[1]) });
  for (const e of D?.extra || []) items.push({ fy: e.fy, f: () => g.drawImage(e.img, e.at[0], e.at[1]) });
  items.sort((a, b) => a.fy - b.fy).forEach((i) => i.f());
  return (scenes[stage] = c);
}
// Avtäckningen (rapporten 17 dec, del 22 och 28): kameran glider från den gamla lokalen till den nya, neonen tänds och
// de första gästerna kommer in. Sedan kortet med det nya. Ett tryck hoppar fram till kortet.
const REVEAL_END = 4.6;

const TABS = [['dagen', 'Dagen'], ['grossist', 'Grossisten'], ['meny', 'Menyn'], ['lokal', 'Lokalen'], ['koket', 'Köket']];
const X0 = 96, Y0 = 26;

export function makeEvening(G, opts = {}) {
  music('kvall');
  const s = G.save;
  let tab = opts.tab || 'dagen';
  let kpage = opts.kpage || 'kok';   // Köket-fliken: köket eller inredningen (s6)
  let overlay = opts.vinter ? { kind: 'vinter', ...opts.vinter } : null;
  // startpaketet som erbjudande (p3): en gång, kvällen efter en dag med vinst, från tredje sessionen
  if (!overlay && opts.row && canBuy() && maybeOffer(opts.row)) { overlay = { kind: 'offer' }; G.st8?.('erbjudande_visat'); }   // { kind: 'upgrade' | 'hired' | 'vinter', ... }
  let flash = null, flashT = 0;    // kort kritmeddelande
  let tm = 0;
  const say = (m) => { flash = m; flashT = 2.2; };
  // Kvällen räknar upp (rapporten 17 dec, del 19 och 29): tona in från dagen, siffrorna räknar, stjärnorna fylls en i
  // taget och dagens kassa flyger upp till kassan. Ett tryck hoppar till slutet.
  const R0 = opts.row || null;
  let it = R0 ? 0 : 99;
  const delta = R0 ? R0.revenue + R0.tips - R0.rent - R0.wages + (R0.questKr || 0) + (R0.chain || 0) : 0;   // + dagens uppdrag   // det som faktiskt gick in i kassan (råvarorna var redan betalda)
  const cash0 = s.cash - delta, FLY_AT = 2.0, FLY_T = 0.7, FLY_FROM = [X0 + 250, Y0 + 79], FLY_TO = [366, 6];
  let starsPlayed = 0, cashPlayed = false;
  const ramp = (start, dur = 0.35) => Math.max(0, Math.min(1, (it - start) / dur));
  const cnt = (v, start, dur) => Math.round(v * ramp(start, dur));

  function bust(ctx, look, x, y) {
    const spr = personSprite(look, 'down', 0);
    ctx.fillStyle = '#d8cdb8'; ctx.fillRect(x, y, 40, 48);
    for (let yy = 0; yy < 48; yy += 4) for (let xx = 0; xx < 40; xx += 4) if (((xx + yy) / 4) % 2 === 0) { ctx.fillStyle = '#cfc2aa'; ctx.fillRect(x + xx, y + yy, 4, 4); }
    ctx.drawImage(spr, 2, 1, 20, 24, x, y, 40, 48);
    ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, 42, 1); ctx.fillRect(x - 1, y + 48, 42, 1); ctx.fillRect(x - 1, y, 1, 48); ctx.fillRect(x + 40, y, 1, 48);
  }
  // en rad om den sökande, efter vad hen är bra på
  const isChef = (e) => e.role === 'kock';
  const lookOf = (e) => (isChef(e) ? chefLook(e.lookSeed) : waiterLook(e.lookSeed));
  const roleName = (r) => (r === 'kock' ? t('Kock') : t('Servitör'));
  const stat2 = (e) => (isChef(e) ? t('Noggrannhet') : t('Vänlighet'));
  let hireRole = null;
  function blurb(a) {
    if (isChef(a)) {
      if (a.speed >= 4 && a.friendly >= 4) return 'Snabb och bränner aldrig.';
      if (a.speed >= 4) return 'Vänder biffar blixtsnabbt.';
      if (a.friendly >= 4) return 'Noggrann vid hällen.';
      if (a.speed <= 2 && a.friendly <= 2) return 'Ny vid stekhällen.';
      return ['Har stekt på festival.', 'Lagar mat hemma.', 'Har jobbat på kebab.', 'Vill bli kökschef.'][a.nameIx % 4];
    }
    if (a.speed >= 4 && a.friendly >= 4) return 'Snabb och alltid glad.';
    if (a.speed >= 4) return 'Snabb som en moped.';
    if (a.friendly >= 4) return 'Ler mot alla gäster.';
    if (a.speed <= 2 && a.friendly <= 2) return 'Ny i branschen.';
    return ['Har jobbat på café.', 'Pluggar på dagarna.', 'Har kört matbud.', 'Vill lära sig steka.'][a.nameIx % 4];
  }
  function pips(ctx, x, y, n, col = '#c9323a') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = INK; ctx.fillRect(x + i * 6, y, 5, 5); ctx.fillStyle = i < n ? col : '#d8d0c0'; ctx.fillRect(x + i * 6 + 1, y + 1, 3, 3); }
  }

  // ---------- flikarna ----------
  function drawDagen(ctx) {
    const r = s.last;
    if (!r) {
      txt(ctx, t('Välkommen till Plåtvagnen!'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
      const lines = wrap(t('Du har köpt en rostig matvagn vid landsvägen. Stek varje biff själv, vänd den i rätt ögonblick, håll gästerna nöjda och spara till ett eget diner. Gästerna beställer från din meny.'), 270);
      lines.forEach((l, i) => txt(ctx, l, X0 + 4, Y0 + 18 + i * 8, CHALK));
      txt(ctx, t('Tryck på Nästa dag för att öppna!'), X0 + 4, Y0 + 24 + lines.length * 8, '#8ee03c');
    } else {
      txt(ctx, t('Dag {0} - resultat', r.day), X0 + 4, Y0 + 4, GOLD, { font: BIG });
      const L = [[t('Gäster'), r.guests], [t('Nöjda gäster'), r.happy], [t('Gick hem'), r.left], [t('Fel burgare'), r.wrong]];
      L.forEach(([a, b], i) => { txt(ctx, a, X0 + 4, Y0 + 20 + i * 10, CHALK); txt(ctx, String(cnt(b, 0.3 + i * 0.15)), X0 + 100, Y0 + 20 + i * 10, CHALK, { align: 'right' }); });
      if (r.stars) {
        txt(ctx, t('Dagens betyg'), X0 + 4, Y0 + 64, GOLD);
        const n = Math.max(0, Math.min(r.stars, Math.floor((it - 1.3) / 0.25) + 1));
        stars(ctx, X0 + 4, Y0 + 73, n);
        if (n > 0 && n <= r.stars && it < 50) { const k = n - 1, p = (it - 1.3 - k * 0.25) / 0.25; if (p < 1) { const sc = Math.round((1 - p) * 2); ctx.drawImage(ICONS.star, X0 + 4 + k * 7 - sc, Y0 + 73 - sc, 7 + sc * 2, 7 + sc * 2); } }   // stjärnan som just fylldes poppar
      }
      const R = [[t('Intäkt'), r.revenue, 1], [t('Dricks'), r.tips, 1], [t('Råvaror'), -r.used, 0], [t('Hyra'), -r.rent, 0], [t('Löner'), -r.wages, 0]];
      R.forEach(([a, b], i) => { const v = cnt(b, 0.5 + i * 0.15); txt(ctx, a, X0 + 140, Y0 + 20 + i * 10, CHALK); txt(ctx, (b > 0 ? '+' : '') + kr(v), X0 + 274, Y0 + 20 + i * 10, b < 0 ? '#ffb0a0' : '#c8f0a8', { align: 'right' }); });
      ctx.fillStyle = CHALK; ctx.fillRect(X0 + 140, Y0 + 71, 134, 1);
      txt(ctx, t('Vinst'), X0 + 140, Y0 + 75, GOLD, { font: BIG });
      txt(ctx, (r.profit > 0 ? '+' : '') + kr(cnt(r.profit, 1.3, 0.5)), X0 + 274, Y0 + 75, r.profit >= 0 ? '#8ee03c' : '#ff6a6a', { font: BIG, align: 'right' });
    }
    // dagens uppdrag (rapporten 17 dec, s3)
    if (r && r.quests?.length) {
      const yq = Y0 + 84;
      txt(ctx, t('Uppdrag'), X0 + 4, yq, GOLD);
      r.quests.forEach((q, i) => { const x = X0 + 50 + i * 10; ctx.drawImage(q.ok ? ICONS.check : ICONS.cross, x, yq - 1); });
      if (r.questKr) txt(ctx, '+' + kr(cnt(r.questKr, 1.0)), X0 + 100, yq, '#8ee03c', { align: 'right' });
    }
    // Kedjan: kassan från de lämnade lokalerna (s7)
    if (r && r.chain) { txt(ctx, t('Kedjan'), X0 + 140, Y0 + 86, GOLD); txt(ctx, '+' + kr(cnt(r.chain, 1.1)), X0 + 274, Y0 + 86, '#8ee03c', { align: 'right' }); }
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
      if (rd.stage.needStaff) meterRow(ctx, x, y + 34, ICONS.person, t('Anställda'), s.staff.length, rd.stage.needStaff, `${s.staff.length}/${rd.stage.needStaff}`);
      if (rd.ok) btn(ctx, 'tab:lokal', x + 190, y + 8, 82, 24, t('Bygg om!'), { style: 'tomato', font: BIG });
    } else {
      txt(ctx, t('Lokalen: {0}', t(stageOf(s).name)), x, y, GOLD);
      txt(ctx, stageOf(s).chain ? t('Kedjan ger {0} varje kväll.', kr(chainKr(s))) : t('Hela kedjan är din!'), x, y + 10, CHALK_DIM);
    }
  }
  function meterRow(ctx, x, y, icon, label, have, need, num) {
    ctx.drawImage(icon, x, y - 1);
    txt(ctx, label, x + 10, y, CHALK);
    meter(ctx, x + 84, y, 70, 5, need ? have / need : 1);
    txt(ctx, num, x + 160, y, have >= need ? '#8ee03c' : CHALK);
  }

  function drawGrossist(ctx) {
    // rapporten 17 dec (u5): menyns råvaror först och «Fyll på» överst; det som inte är på menyn grås ut i stället för rött
    txt(ctx, t('Grossisten'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    const used = menuIngredients(s);
    let est = 0;
    for (const id of used) est += Math.max(0, Math.ceil((20 - s.stock[id]) / PACK)) * packPrice(id);
    btn(ctx, 'restock', X0 + 4, Y0 + 16, 170, 18, est ? t('Fyll på menyns råvaror ({0})', kr(est)) : t('Menyns råvaror är påfyllda'), { style: 'basil', font: SMALL, disabled: !est || s.cash < Math.min(...[...used].map(packPrice)) });
    txt(ctx, t('+{0} portioner per köp', PACK), X0 + 182, Y0 + 22, CHALK_DIM);
    // gourmetpåläggen (köp i appen) står bara här när de är köpta; då blir raderna tätare
    const all = INGREDIENTS.filter((ing) => (!ing.gourmet || owns('gourmet') || s.stock[ing.id] > 0) && (!ing.jul || julOk() || used.has(ing.id) || s.stock[ing.id] > 0));
    const list = [...all.filter((ing) => used.has(ing.id)), ...all.filter((ing) => !used.has(ing.id))];
    const per = Math.ceil(list.length / 3), pitch = per > 8 ? 15 : 16;
    list.forEach((ing, i) => {
      const col = Math.floor(i / per), row = i % per, x = X0 + 2 + col * 93, y = Y0 + 40 + row * pitch;
      const on = used.has(ing.id), n = s.stock[ing.id];
      if (!on) ctx.globalAlpha = 0.5;
      ctx.drawImage(ingIcon(ing.id), x, y + 1);
      txt(ctx, fit(t(ing.name), 44), x + 14, y + 1, on ? '#fff4c0' : CHALK_DIM);
      if (on || n > 0) txt(ctx, t('I lager {0}', n), x + 14, y + 8, on ? (n <= 0 ? '#ff6a6a' : n < 6 ? GOLD : CHALK) : CHALK_DIM);
      ctx.globalAlpha = 1;
      const pr = packPrice(ing.id);
      btn(ctx, 'buy:' + ing.id, x + 58, y, 32, 14, kr(pr), { style: 'paper', font: SMALL, disabled: s.cash < pr, data: ing.id });
    });
  }

  function drawMeny(ctx) {
    const n = menuSlots(s);
    txt(ctx, t('Menyn'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    txt(ctx, t('{0} av {1} platser', s.menu.length, n), X0 + 50, Y0 + 6, CHALK_DIM);
    txt(ctx, t('Pommes'), X0 + 182, Y0 + 6, CHALK);
    ctx.drawImage(ICONS.fries, X0 + 172, Y0 + 3);
    btn(ctx, 'fminus', X0 + 210, Y0, 20, 17, '', { style: 'chalk', icon: ICONS.minus });   // större − och + (rapporten 17 dec, u7)
    txt(ctx, kr(s.fries), X0 + 241, Y0 + 6, GOLD, { align: 'center' });
    btn(ctx, 'fplus', X0 + 252, Y0, 20, 17, '', { style: 'chalk', icon: ICONS.plus });
    // lapparna krymper när platserna blir fler: 3×1, 3×2, 4×2 och sist 4×3 (utan smakprofilen, den visas i
    // designern). Sist ligger kortet «Köp menyplats», tills menyn har MENU_MAX platser.
    const pr = slotPrice(s), cells = n + (pr ? 1 : 0);
    const cols = cells > 6 ? 4 : 3, cw = cols === 4 ? 66 : 86, pitch = cols === 4 ? 69 : 92, half = cw >> 1;
    const small = cells > 8, ch = small ? 46 : 68, rpitch = small ? 49 : 74;
    for (let i = 0; i < cells; i++) {
      const col = i % cols, row = (i / cols) | 0, x = X0 + 4 + col * pitch, y = Y0 + 18 + row * rpitch;
      if (i === n) {   // köp en plats till
        btn(ctx, 'buyslot', x, y, cw, ch, '', { style: 'chalk', font: SMALL, disabled: s.cash < pr });
        const ok = s.cash >= pr, mid = y + (ch >> 1);
        txt(ctx, t('+ Menyplats'), x + half, mid - (small ? 9 : 12), ok ? CHALK : CHALK_DIM, { align: 'center' });
        txt(ctx, kr(pr), x + half, mid - (small ? 1 : 2), ok ? GOLD : CHALK_DIM, { align: 'center', font: BIG });
        txt(ctx, t('{0} av {1}', n, MENU_MAX), x + half, mid + (small ? 9 : 12), CHALK_DIM, { align: 'center' });
        continue;
      }
      const p = s.menu[i];
      if (!p) {
        btn(ctx, 'new:' + i, x, y, cw, ch, t('+ Ny burgare'), { style: 'chalk', font: SMALL, data: i });
        continue;
      }
      ui.add('edit:' + i, x, y, cw, ch, i);
      const down = ui.pressed === 'edit:' + i ? 1 : 0;
      card(ctx, x + down, y + down, cw, ch, { tape: !small, line: false });
      const cx = x + down, cy = y + down;
      txt(ctx, String(i + 1), cx + 4, cy + 4, '#b8281e', { font: BIG });
      const sp = burgerSprite(perfect(p), 'L');
      ctx.drawImage(sp, cx + half - (sp.width >> 1), cy + 20 - sp.height);
      txt(ctx, fit(p.name, cw - 6), cx + half, cy + 22, INK, { align: 'center' });
      txt(ctx, kr(p.price), cx + half, cy + 30, '#b8281e', { font: BIG, align: 'center' });
      if (small) continue;
      txt(ctx, fit(t('Råvaror {0}', kr(costOf(p))), cw - 4), cx + half, cy + 40, '#6a6050', { align: 'center' });
      const R = ratingsOf(p, p.price), gw = cols === 4 ? 31 : 41, sq = cols === 4 ? 4 : 5;
      GROUPS.forEach((g, gi) => {
        const gx = cx + 3 + (gi & 1) * gw, gy = cy + 48 + (gi >> 1) * 9;
        ctx.drawImage(groupIcon(g.id), gx, gy);
        for (let k = 0; k < 5; k++) { ctx.fillStyle = k < R[g.id] ? '#e8a020' : '#d8d0c0'; ctx.fillRect(gx + 10 + k * sq, gy + 2, sq - 1, sq - 1); }
      });
    }
    const full = s.menu.length >= n;
    btn(ctx, 'newburger', X0 + 4, Y0 + 166, 120, 20, t('Ny burgare'), { style: 'tomato', font: BIG, icon: ICONS.slice, disabled: full });
    if (full && !owns('menu') && n < MENU_MAX) btn(ctx, 'shop:meny', X0 + 130, Y0 + 166, 146, 20, t('Fler menyplatser i butiken'), { style: 'chalk', font: SMALL, icon: ICONS.coin });
    else if (full) wrap(pr ? t('Menyn är full - köp en plats till eller tryck på en burgare för att byta ut den') : t('Menyn är full - tryck på en burgare för att byta ut den'), 144).forEach((l, i) => txt(ctx, l, X0 + 130, Y0 + 168 + i * 8, CHALK_DIM));
  }

  function drawLokal(ctx) {
    const cur = stageOf(s), nx = nextStage(s);
    txt(ctx, t('Lokalen'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    const info = (st, x, y, w, head) => {
      card(ctx, x, y, w, 76, { tape: false });
      txt(ctx, head, x + 5, y + 2, '#b8281e');
      txt(ctx, fit(t(st.name), w - 8), x + 5, y + 12, INK, { font: BIG });
      [[t('Bord'), st.tables], [t('Stekhäll'), t('{0} biffar', st.grill)], [t('Frityr'), t('{0} korgar', st.fry)], [t('Menyplatser'), st === cur ? menuSlots(s) : Math.min(MENU_MAX, st.menuSlots + (owns('menu') ? 2 : 0) + (s.slotsBought || 0))], [t('Hyra per dag'), kr(st.rent)]]
        .forEach(([a, b], i) => { txt(ctx, a, x + 5, y + 26 + i * 9, '#4a4038'); txt(ctx, String(b), x + w - 5, y + 26 + i * 9, INK, { align: 'right' }); });
    };
    info(cur, X0 + 4, Y0 + 18, 130, t('Nu'));
    if (nx) {
      info(nx, X0 + 146, Y0 + 18, 130, t('Nästa'));
      const rd = stageReady(s);
      const my = nx.needStaff ? [98, 108, 118] : [104, 116];
      meterRow(ctx, X0 + 4, Y0 + my[0], ICONS.smile, t('Nöjda gäster'), s.happyTotal, nx.needHappy, `${s.happyTotal}/${nx.needHappy}`);
      meterRow(ctx, X0 + 4, Y0 + my[1], ICONS.coin, t('Kassa'), s.cash, nx.cost, `${Math.round(s.cash)}/${nx.cost}`);
      if (nx.needStaff) meterRow(ctx, X0 + 4, Y0 + my[2], ICONS.person, t('Anställda'), s.staff.length, nx.needStaff, `${s.staff.length}/${nx.needStaff}`);
      const lines = wrap(nx.chain ? t('Lokal 4. Vagnen, dinern och drive-in blir en kedja som ger kassa varje kväll.') : nx.drive ? t('Bilarna beställer i högtalaren och hämtar i luckan. Kräver en kock och en servitör.') : t('Svartvitt rutgolv, röda bås, fyra bord, en stor stekhäll för fyra biffar och dubbelfritös.'), 170);
      lines.slice(0, 3).forEach((l, i) => txt(ctx, l, X0 + 106, Y0 + 131 + i * 8, CHALK));
      const th = roomThumb(s.stage + 1, s.menu);
      ctx.fillStyle = INK; ctx.fillRect(X0 + 3, Y0 + 129, th.width + 2, th.height + 2); ctx.drawImage(th, X0 + 4, Y0 + 130);
      if (rd.happyOk && rd.staffOk && !rd.cashOk) {
        // bara kassan saknas: säg hur mycket och visa vägen till Kassapåsen (rapporten 17 dec, u8/p4)
        txt(ctx, t('Saknas {0}', kr(Math.ceil(nx.cost - s.cash))), X0 + 106, Y0 + 158, '#ffb0a0', { font: BIG });
        btn(ctx, 'kassapase', X0 + 106, Y0 + 168, 80, 18, t('Kassapåse'), { style: 'paper', font: SMALL, icon: ICONS.coin });
        btn(ctx, 'upgrade', X0 + 190, Y0 + 158, 86, 28, t('Bygg om'), { style: 'tomato', font: SMALL, disabled: true });
      } else btn(ctx, 'upgrade', X0 + 150, Y0 + 158, 126, 26, t('Bygg om ({0})', kr(nx.cost)), { style: 'tomato', font: SMALL, disabled: !rd.ok });
    } else {
      // Kedjan: lokalerna man lämnat och vad de ger per kväll (s7)
      card(ctx, X0 + 146, Y0 + 18, 130, 76, { tape: false, tint: 0xe8f0d8 });
      txt(ctx, t('Kedjan'), X0 + 151, Y0 + 20, '#b8281e');
      txt(ctx, t('Varje kväll'), X0 + 151, Y0 + 30, INK, { font: BIG });
      chainRows(s).forEach((c, i) => { txt(ctx, fit(t(c.name), 80), X0 + 151, Y0 + 46 + i * 9, '#4a4038'); txt(ctx, '+' + kr(c.kr), X0 + 271, Y0 + 46 + i * 9, '#1d5a2c', { align: 'right' }); });
      ctx.fillStyle = INK; ctx.fillRect(X0 + 151, Y0 + 74, 120, 1);
      txt(ctx, t('Totalt'), X0 + 151, Y0 + 78, INK); txt(ctx, '+' + kr(chainKr(s)), X0 + 271, Y0 + 78, '#1d5a2c', { align: 'right' });
    }
  }

  // ---------- köket: uppgraderingar för kassan (rapporten 17 dec, s2) ----------
  function kIcon(ctx, id, x, y) {
    if (id === 'grill') ctx.drawImage(ICONS.slice, x + 1, y + 2);
    else if (id === 'fry') ctx.drawImage(ICONS.fries, x + 1, y);
    else if (id === 'kassa') ctx.drawImage(ICONS.coin, x + 2, y + 2);
    else { ctx.fillStyle = INK; ctx.fillRect(x + 1, y + 1, 8, 5); ctx.fillStyle = '#c4ccd4'; ctx.fillRect(x + 2, y + 2, 6, 3); ctx.fillStyle = '#ffb040'; ctx.fillRect(x + 3, y + 6, 4, 2); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 4, y + 8, 2, 1); }
  }
  function dIcon(ctx, id, x, y) {
    if (id === 'vaxter') { ctx.fillStyle = '#2e8a44'; ctx.fillRect(x + 1, y, 8, 5); ctx.fillStyle = '#5ac46a'; ctx.fillRect(x + 2, y + 1, 4, 2); ctx.fillStyle = '#d0703a'; ctx.fillRect(x + 2, y + 5, 6, 4); ctx.fillStyle = '#a8542a'; ctx.fillRect(x + 6, y + 5, 2, 4); }
    else if (id === 'neon') { ctx.fillStyle = '#ff4a90'; ctx.fillRect(x, y, 10, 9); ctx.fillStyle = '#ffd0e4'; ctx.fillRect(x + 1, y + 1, 8, 7); ctx.fillStyle = '#26342c'; ctx.fillRect(x + 2, y + 2, 6, 5); }
    else if (id === 'blommor') { ctx.fillStyle = '#45b964'; ctx.fillRect(x + 4, y + 2, 1, 4); ctx.fillStyle = '#ff5a7a'; ctx.fillRect(x + 2, y, 3, 3); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 5, y + 1, 3, 3); ctx.fillStyle = '#a8d8e8'; ctx.fillRect(x + 3, y + 5, 4, 4); }
    else { ctx.fillStyle = '#c89a28'; ctx.fillRect(x, y + 1, 10, 7); ctx.fillStyle = '#f6d050'; ctx.fillRect(x + 1, y + 1, 8, 3); ctx.fillStyle = '#a8701a'; ctx.fillRect(x, y + 4, 10, 1); ctx.fillStyle = '#8a5a30'; ctx.fillRect(x + 2, y + 8, 6, 2); }
  }
  function drawInredning(ctx) {
    DECOR.forEach((d, i) => {
      const y = Y0 + 18 + i * 40, own = hasDecor(s, d.id);
      card(ctx, X0 + 4, y, 272, 36, { tape: false, line: false, tint: own ? 0xe8f0d8 : 0xfbf6ea });
      dIcon(ctx, d.id, X0 + 9, y + 5);
      txt(ctx, fit(t(d.name), 150), X0 + 24, y + 5, INK, { font: BIG });
      txt(ctx, fit(t(d.txt), 176), X0 + 24, y + 20, '#4a4038');
      if (!own) btn(ctx, 'dbuy:' + d.id, X0 + 204, y + 8, 68, 20, kr(d.cost), { style: s.cash >= d.cost ? 'tomato' : 'paper', font: SMALL, icon: ICONS.coin, disabled: s.cash < d.cost, data: d.id });
      else { ctx.drawImage(ICONS.check, X0 + 226, y + 13); txt(ctx, t('Klar'), X0 + 236, y + 13, '#1d5a2c'); }
    });
    // guldinredningen i butiken
    const y = Y0 + 18 + 3 * 40, gold = goldDecor();
    card(ctx, X0 + 4, y, 272, 36, { tape: false, line: false, tint: gold ? 0xe8f0d8 : 0xfbf0d8 });
    dIcon(ctx, 'guld', X0 + 9, y + 5);
    txt(ctx, fit(t('Guldinredning'), 150), X0 + 24, y + 5, '#9e1b22', { font: BIG });
    txt(ctx, fit(t('Allt ovan, guldkant och en guldburgare.'), 176), X0 + 24, y + 20, '#4a4038');
    if (!gold) btn(ctx, 'shop:inredning', X0 + 204, y + 8, 68, 20, t('Butiken'), { style: 'basil', font: SMALL, icon: ICONS.coin });
    else { ctx.drawImage(ICONS.check, X0 + 226, y + 13); txt(ctx, t('Klar'), X0 + 236, y + 13, '#1d5a2c'); }
  }
  function drawKoket(ctx) {
    btn(ctx, 'kpage:kok', X0 + 4, Y0 + 1, 64, 14, t('Köket'), { style: 'dark', font: SMALL, sel: kpage === 'kok' });
    btn(ctx, 'kpage:inr', X0 + 72, Y0 + 1, 76, 14, t('Inredning'), { style: 'dark', font: SMALL, sel: kpage === 'inr' });
    if (kpage === 'kok') {   // Guldköket (köp, p7)
      if (owns('guldkok')) { ctx.drawImage(ICONS.check, X0 + 196, Y0 + 5); txt(ctx, fit(t('Guldköket'), 66), X0 + 206, Y0 + 5, GOLD); }
      else btn(ctx, 'shop:guldkok', X0 + 196, Y0 + 1, 80, 14, t('Guldköket'), { style: 'basil', font: SMALL, icon: ICONS.star });
    }
    if (kpage === 'inr') { drawInredning(ctx); return; }
    KITCHEN.forEach((k, i) => {
      const y = Y0 + 18 + i * 40, lv = kitchenLevel(s, k.id), nx = kitchenNext(s, k.id);
      card(ctx, X0 + 4, y, 272, 36, { tape: false, line: false, tint: nx ? 0xfbf6ea : 0xe8f0d8 });
      kIcon(ctx, k.id, X0 + 9, y + 5);
      txt(ctx, fit(t(k.name), 120), X0 + 24, y + 5, INK, { font: BIG });
      for (let j = 0; j < k.lv.length; j++) { ctx.fillStyle = INK; ctx.fillRect(X0 + 150 + j * 8, y + 5, 6, 6); ctx.fillStyle = j < lv ? '#45b964' : '#d8d0c0'; ctx.fillRect(X0 + 151 + j * 8, y + 6, 4, 4); }
      const desc = nx ? nx.txt : k.lv[k.lv.length - 1].txt;
      txt(ctx, fit(t(desc), 176), X0 + 24, y + 20, '#4a4038');
      if (nx) btn(ctx, 'kbuy:' + k.id, X0 + 204, y + 8, 68, 20, kr(nx.cost), { style: s.cash >= nx.cost ? 'tomato' : 'paper', font: SMALL, icon: ICONS.coin, disabled: s.cash < nx.cost, data: k.id });
      else { ctx.drawImage(ICONS.check, X0 + 226, y + 13); txt(ctx, t('Klar'), X0 + 236, y + 13, '#1d5a2c'); }
    });
  }

  // ---------- anställ: lappen till vänster och panelen (kock + servitör) ----------
  function drawHireCard(ctx, x, y) {
    const m = hireMeters(s);
    const id = 'hire';
    ui.add(id, x, y, 78, 54);
    const d = ui.pressed === id ? 1 : 0;
    card(ctx, x + d, y + d, 78, 54, { tape: true, line: false, tint: m.open && !m.full ? 0xfff2c0 : 0xf1ebe0 });
    txt(ctx, m.full ? t('Personal') : m.locked ? t('Anställ') : fit(t('+ {0}', roleName(m.role)), 60), x + 6 + d, y + 5 + d, m.open || m.full ? '#1d5a2c' : '#7a1a22', { font: BIG });
    if (!m.open && !m.full) ctx.drawImage(ICONS.lock, x + 68 + d, y + 4 + d);
    if (m.locked) {
      // solo-lokalen: ingen mätare, bara var anställningen låses upp
      const un = hireUnlockStage(s);
      txt(ctx, t('Här gör du'), x + 6 + d, y + 18 + d, '#4a4038');
      txt(ctx, t('allt själv.'), x + 6 + d, y + 26 + d, '#4a4038');
      ctx.fillStyle = '#7a1a22'; ctx.fillRect(x + 4 + d, y + 35 + d, 70, 1);
      txt(ctx, t('Låses upp i'), x + 6 + d, y + 38 + d, '#7a1a22');
      txt(ctx, fit(t(un ? un.name : 'Hörndinern'), 68), x + 6 + d, y + 46 + d, '#7a1a22');
      return;
    }
    if (m.full) {
      s.staff.slice(0, 2).forEach((e, i) => {
        txt(ctx, fit(roleName(e.role === 'kassor' ? 'servitor' : e.role), 66), x + 6 + d, y + 17 + i * 16 + d, '#6a6050');
        txt(ctx, fit(nameOf(e.nameIx), 66), x + 6 + d, y + 24 + i * 16 + d, INK);
      });
      return;
    }
    ctx.drawImage(ICONS.coin, x + 5 + d, y + 18 + d);
    meter(ctx, x + 14 + d, y + 19 + d, 58, 4, m.cash / m.needCash);
    txt(ctx, `${Math.max(0, Math.round(m.cash))}/${m.needCash}`, x + 14 + d, y + 26 + d, m.cashOk ? '#1d5a2c' : '#6a6050');
    ctx.drawImage(ICONS.slice, x + 4 + d, y + 35 + d);
    meter(ctx, x + 14 + d, y + 36 + d, 58, 4, m.avg / m.needAvg);
    txt(ctx, `${m.avg.toFixed(1)}/${m.needAvg} ${t('per dag')}`, x + 14 + d, y + 43 + d, m.avgOk ? '#1d5a2c' : '#6a6050');
  }
  function staffCard(ctx, e, x, y) {
    card(ctx, x, y, 150, 100, { tape: true, line: false });
    bust(ctx, lookOf(e), x + 6, y + 8);
    txt(ctx, fit(nameOf(e.nameIx), 84), x + 52, y + 8, INK, { font: BIG });
    txt(ctx, roleName(isChef(e) ? 'kock' : 'servitor'), x + 52, y + 19, '#6a6050');
    txt(ctx, t('Snabbhet'), x + 52, y + 30, INK); pips(ctx, x + 52, y + 37, e.speed);
    txt(ctx, stat2(e), x + 52, y + 46, INK); pips(ctx, x + 52, y + 53, e.friendly, '#45b964');
    txt(ctx, t('Lön {0}/dag', kr(e.wage)), x + 6, y + 62, INK);
    const L = wrap(isChef(e) ? t('Steker, vänder och ställer färdiga biffar åt sidan. Friterar pommes.') : t('Tar maten från passet till rätt gäst och tar betalt.'), 136);
    L.slice(0, 3).forEach((l, i) => txt(ctx, l, x + 6, y + 73 + i * 8, '#6a5a48'));
  }
  function drawHirePanel(ctx) {
    dim(ctx, 0.6);
    const x = 26, y = 24, w = 332, h = 186;
    ctx.drawImage(chalkboard(w, h), x, y);
    const open = openRoles(s);
    if (!hireRole || (open.length && !ROLES.includes(hireRole))) hireRole = open[0] || 'kock';
    const m = hireMeters(s, hireRole);
    txt(ctx, m.full ? t('Personalen') : m.locked ? t('Anställa?') : t('Anställ personal'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closehire', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    if (m.full) {
      s.staff.slice(0, 2).forEach((e, i) => staffCard(ctx, e, x + 10 + i * 160, y + 28));
      wrap(t('Du gör det som ingen annan gör: bygger burgarna, lägger på pommes och packar.'), w - 24).forEach((l, i) => txt(ctx, l, x + 10, y + 136 + i * 8, CHALK));
      return;
    }
    if (m.locked) {
      const un = hireUnlockStage(s);
      const L = wrap(t('I Plåtvagnen gör du allt själv: steker, friterar, tar betalt och serverar. Med ett eget diner kommer hjälpen.'), w - 24);
      L.forEach((l, i) => txt(ctx, l, x + 10, y + 26 + i * 8, CHALK));
      const yy = y + 34 + L.length * 8;
      card(ctx, x + 10, yy, w - 20, 26 + 8 * 2 + 6, { tape: true, line: false, tint: 0xfbf6ea });
      ctx.drawImage(ICONS.lock, x + 18, yy + 9);
      txt(ctx, t('Låses upp i {0}', t(un ? un.name : 'Hörndinern')), x + 30, yy + 10, '#7a1a22', { font: BIG });
      const L2 = wrap(t('Där kan du anställa en kock och en servitör när kassan räcker till {0} veckolöner och du har i snitt {1} gäster om dagen ({2} dagar).', HIRE_RULE.weeks, HIRE_RULE.guestsAvg, HIRE_RULE.days), w - 44);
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
    // rollflikarna: Kock | Servitör (en anställd roll visar personen i stället)
    ROLES.forEach((r, i) => btn(ctx, 'role:' + r, x + 150 + i * 72, y + 6, 68, 14, roleName(r), { style: 'paper', font: SMALL, sel: hireRole === r }));
    if (m.roleFull) {
      const e = s.staff.find((e2) => (e2.role === 'kassor' ? 'servitor' : e2.role) === hireRole);
      staffCard(ctx, e, x + 10, y + 28);
      wrap(t('Anställ en {0} också, så sköter ni köket tillsammans.', roleName(open[0] || 'kock').toLowerCase()), 150).forEach((l, i) => txt(ctx, l, x + 170, y + 34 + i * 8, CHALK));
      return;
    }
    const intro = wrap(hireRole === 'kock'
      ? t('Kocken steker och vänder biffarna och friterar pommes. Du bygger burgarna och serverar.')
      : t('Servitören tar maten från passet till rätt gäst och tar betalt medan du står i köket.'), w - 24);
    intro.forEach((l, i) => txt(ctx, l, x + 10, y + 24 + i * 8, CHALK));
    const ym = y + 26 + intro.length * 8;
    meterRow(ctx, x + 10, ym, ICONS.coin, t('Kassa'), m.cash, m.needCash, `${Math.max(0, Math.round(m.cash))}/${m.needCash}`);
    txt(ctx, t('= {0} veckolöner', HIRE_RULE.weeks), x + 214, ym, CHALK_DIM);
    meterRow(ctx, x + 10, ym + 12, ICONS.slice, t('Gäster/dag'), m.avg, m.needAvg, `${m.avg.toFixed(1)}/${m.needAvg}`);
    txt(ctx, t('snitt {0} dagar', HIRE_RULE.days), x + 214, ym + 12, CHALK_DIM);
    const apps = applicants(s, hireRole), yc = ym + 26;
    apps.forEach((a, i) => {
      const cx = x + 10 + i * 106, cw = 100, chh = y + h - yc - 8;
      card(ctx, cx, yc, cw, chh, { tape: true, line: false, tint: m.open ? 0xfbf6ea : 0xd8d0c4 });
      bust(ctx, lookOf(a), cx + 5, yc + 6);
      txt(ctx, fit(nameOf(a.nameIx), 50), cx + 49, yc + 7, INK, { font: BIG });
      txt(ctx, t('Snabbhet'), cx + 49, yc + 18, '#4a4038'); pips(ctx, cx + 49, yc + 25, a.speed);
      txt(ctx, fit(stat2(a), 50), cx + 49, yc + 33, '#4a4038'); pips(ctx, cx + 49, yc + 40, a.friendly, '#45b964');
      txt(ctx, t('Lön {0}/dag', kr(a.wage)), cx + 5, yc + 57, INK);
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
  // Vinterrushen: dagens utmaning klarad (js/handelse.js, delas ut i day.js finish)
  function drawOfferOverlay(ctx) {
    dim(ctx, 0.65);
    const x = 72, y = 40, w = 240, h = 136;
    card(ctx, x, y, w, h, { tape: true, tint: 0xfff2c0 });
    txt(ctx, t('Erbjudande!'), x + w / 2, y + 10, '#9e1b22', { font: BIG, align: 'center' });
    const sp = burgerSprite({ bun: 'sesam', patty: 'notbiff', pq: { a: 2, b: 2 }, cheese: 'cheddar', sauce: 'ketchup', tops: ['sallad', 'tomat'], closed: true }, 'B');
    ctx.drawImage(sp, x + 28 - (sp.width >> 1), y + 48 - (sp.height >> 1));
    for (let i = 0; i < 3; i++) ctx.drawImage(ICONS.coin, x + 44 + i * 5, y + 50 - (i & 1) * 3);
    txt(ctx, fit(t(PRODUCTS.starter.name), 150), x + 72, y + 30, INK, { font: BIG });
    wrap(t(PRODUCTS.starter.desc), 156).slice(0, 2).forEach((l, i) => txt(ctx, l, x + 72, y + 44 + i * 8, '#3a3028'));
    txt(ctx, fit(t('Bra dag! Erbjudandet gäller i {0} h.', OFFER_H), w - 20), x + w / 2, y + 72, '#2f8f46', { align: 'center' });
    btn(ctx, 'offer:shop', x + 20, y + h - 46, w - 40, 22, t('Visa i butiken ({0})', priceText('starter')), { style: 'tomato', font: SMALL, icon: ICONS.coin });
    btn(ctx, 'closeov', x + w / 2 - 40, y + h - 20, 80, 14, t('Inte nu'), { style: 'paper', font: SMALL });
  }
  function drawVinterOverlay(ctx) {
    dim(ctx, 0.65);
    const x = 72, y = 46, w = 240, h = 124;
    card(ctx, x, y, w, h, { tape: true, tint: 0xeef4ff });
    txt(ctx, ht('rubrik'), x + w / 2, y + 12, '#1e5a9a', { font: BIG, align: 'center' });
    txt(ctx, ht('rad', overlay.happy), x + w / 2, y + 28, '#3a3028', { align: 'center' });
    txt(ctx, '+' + kr(overlay.kr), x + w / 2, y + 44, '#2f8f46', { font: BIG, align: 'center' });
    txt(ctx, t('+{0} pommes', overlay.fries), x + w / 2, y + 58, '#3a3028', { align: 'center' });
    for (let i = 0; i < 22; i++) {   // snö i stället för konfetti
      const cx = x + 8 + ((i * 47) % (w - 16)), cy = y + 6 + ((i * 29 + tm * 18) % (h - 12));
      ctx.fillStyle = i % 3 ? '#cfe0f4' : '#8ad8ff'; ctx.fillRect(Math.round(cx + Math.sin(tm + i) * 3), Math.round(cy), 2, 2);
    }
    btn(ctx, 'closeov', x + w / 2 - 40, y + h - 28, 80, 20, ht('ok'), { style: 'basil', font: BIG });
  }
  function drawReveal(ctx) {
    const r = tm - overlay.t0, A = roomScene(overlay.from, s.menu), B = roomScene(overlay.to, s.menu);
    const pan = Math.max(0, Math.min(1, (r - 0.6) / 1.2)), e = pan * pan * (3 - 2 * pan), off = Math.round(384 * e);
    if (off < 384) ctx.drawImage(A, -off, 0);
    if (off > 0) {   // den nya lokalen är mörk tills neonen tänds
      ctx.drawImage(B, 384 - off, 0);
      const dark = r < 2.1 ? 0.62 : Math.max(0, 0.62 * (1 - (r - 2.1) / 0.9));
      if (dark > 0) { ctx.fillStyle = `rgba(10,8,22,${dark.toFixed(3)})`; ctx.fillRect(384 - off, 0, off, 216); }
    }
    if (r >= 1.8) {
      const on = r >= 2.0 && !(r < 2.5 && (r * 14 | 0) % 3 === 0);   // neonen hackar till innan den tänds
      if (on) {
        const glow = lampGlow(overlay.to);
        if (glow) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85; ctx.drawImage(glow, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
        drawLights(ctx, overlay.to, tm, -1);
      }
      // de första gästerna går in till borden
      for (const q of overlay.guests) {
        const a = r - q.at; if (a < 0) continue;
        const tx = q.tb.x - 10, d1 = 384 + 12 - tx, d2 = AISLE_Y - q.tb.sy, sp = 60, w = a * sp;
        let x, y, dir;
        if (w < d1) { x = 384 + 12 - w; y = AISLE_Y; dir = 'left'; }
        else if (w < d1 + Math.abs(d2)) { x = tx; y = AISLE_Y - Math.sign(d2) * (w - d1); dir = d2 > 0 ? 'up' : 'down'; }
        else { x = Math.min(q.tb.sx, tx + (w - d1 - Math.abs(d2))); y = q.tb.sy; dir = x >= q.tb.sx ? 'down' : 'right'; }
        const moving = !(x >= q.tb.sx && y === q.tb.sy);
        drawPerson(ctx, x, y, q.look, dir, moving ? WALK_SEQ[Math.floor(tm * 8.5 + q.at) % 4] : 5);
      }
    }
    // namnet på den nya lokalen
    if (r > 0.3) {
      const label = t('Ny lokal: {0}', t(overlay.name)), w = tw(label, BIG) + 16, x = Math.max(2, 112 - (w >> 1));   // över fläkten, vid sidan av neonskylten
      ctx.fillStyle = INK; ctx.fillRect(x - 1, 23, w + 2, 15); ctx.fillStyle = '#7a1a22'; ctx.fillRect(x, 24, w, 13);
      txt(ctx, label, x + (w >> 1), 27, GOLD, { font: BIG, align: 'center' });
    }
    if (r >= REVEAL_END - 0.4) dim(ctx, Math.min(0.55, (r - REVEAL_END + 0.4) / 0.4 * 0.55));
    ui.add('skipreveal', 0, 0, 384, 216);
  }
  function drawUpgradeOverlay(ctx) {
    if (overlay.kind === 'upgrade' && overlay.t0 != null) {
      if (tm - overlay.t0 < REVEAL_END) { drawReveal(ctx); return; }
      ctx.drawImage(roomScene(overlay.to, s.menu), 0, 0);
      dim(ctx, 0.55);
    } else dim(ctx, 0.65);
    const x = 62, y = 40, w = 260, h = 140;
    card(ctx, x, y, w, h, { tape: true, tint: 0xfff6dc });
    txt(ctx, t('Grattis!'), x + w / 2, y + 12, '#b8281e', { font: BIG, align: 'center' });
    txt(ctx, t(overlay.name), x + w / 2, y + 26, INK, { font: BIG, align: 'center' });
    const L = overlay.kind === 'upgrade' && overlay.to >= 4
      ? [t('Vagnen, dinern och drive-in är nu en kedja.'), t('De ger {0} i kassan varje kväll.', kr(chainKr(s))), t('Sex platser på menyn och gästerna väntar längre.'), t('Hyra {0} per dag.', kr(STAGES[3].rent))]
      : overlay.kind === 'upgrade' && overlay.to >= 3
      ? [t('Bilar beställer i högtalaren och hämtar i luckan.'), t('Ge bilen påsen vid luckan.'), t('Hyra {0} per dag.', kr(STAGES[2].rent))]
      : overlay.kind === 'upgrade'
      ? [t('Neonskylt, röda bås och rutgolv.'), t('Fyra bord i stället för två.'), t('Stekhäll för fyra biffar och dubbelfritös.'), owns('menu') ? t('Sju platser på menyn.') : t('Fem platser på menyn.')]
      : [t('{0} börjar i morgon.', overlay.name), overlay.role === 'kock' ? t('Kocken steker och friterar - du bygger burgarna.') : t('Lämna maten på passet - servitören tar den.')];
    L.forEach((l, i) => txt(ctx, l, x + 16, y + 44 + i * 10, '#3a3028'));
    for (let i = 0; i < 18; i++) {   // konfetti i dinerfärger
      const a = tm * 2 + i, cx = x + 10 + ((i * 53) % (w - 20)), cy = y + 6 + ((i * 29 + tm * 30) % (h - 12));
      ctx.fillStyle = ['#c9323a', '#ffd23f', '#45b964', '#f1ebe0'][i % 4]; ctx.fillRect(Math.round(cx + Math.sin(a) * 3), Math.round(cy), 2, 2);
    }
    btn(ctx, 'closeov', x + w / 2 - 40, y + h - 28, 80, 20, t('Härligt!'), { style: 'basil', font: BIG });
  }

  return {
    name: 'evening',
    update(dt) {
      tm += dt; if (flashT > 0) flashT -= dt;
      if (it < 50) {
        it += dt;
        const n = R0?.stars ? Math.min(R0.stars, Math.floor((it - 1.3) / 0.25) + 1) : 0;
        if (n > starsPlayed && tab === 'dagen') { starsPlayed = n; play('ok'); }
        if (!cashPlayed && delta > 0 && it >= FLY_AT + FLY_T) { cashPlayed = true; play('cash'); }
        if (it > FLY_AT + FLY_T + 0.4) it = 99;
      }
      if (overlay?.kind === 'upgrade' && overlay.t0 != null) {
        const r = tm - overlay.t0;
        if (r >= 2.0 && !overlay.buzz) { overlay.buzz = true; play('buzz'); }
        if (r >= 2.5 && !overlay.door) { overlay.door = true; play('door'); }
      }
    },
    draw(ctx) {
      ctx.drawImage(brickWall(384, 216), 0, 0);
      ctx.drawImage(chalkboard(380, 194), 2, 20);
      // flikar
      TABS.forEach(([id, label], i) => btn(ctx, 'tab:' + id, 10, 26 + i * 16, 78, 15, t(label), { style: 'dark', font: SMALL, sel: tab === id && !overlay }));
      btn(ctx, 'shop:tab', 10, 107, 78, 15, t('Butiken'), { style: 'dark', font: SMALL, icon: ICONS.coin });   // köp i appen (js/butik.js)
      if (starterOfferOn()) { const bx = 80, by = 104; ctx.fillStyle = INK; ctx.fillRect(bx - 1, by - 1, 11, 9); ctx.fillStyle = '#d9433b'; ctx.fillRect(bx, by, 9, 7); txt(ctx, '!', bx + 5, by + 1, '#fff8ec', { align: 'center' }); }   // erbjudandet gäller (p3)
      drawHireCard(ctx, 10, 124);
      btn(ctx, 'next', 10, 180, 78, 26, t('Nästa dag'), { style: 'tomato', font: SMALL, icon: ICONS.arrow });
      // skiljelinje av krita
      ctx.fillStyle = 'rgba(236,232,220,.25)'; for (let y = 26; y < 208; y += 2) ctx.fillRect(92, y, 1, 1);
      if (tab === 'dagen') drawDagen(ctx);
      else if (tab === 'grossist') drawGrossist(ctx);
      else if (tab === 'meny') drawMeny(ctx);
      else if (tab === 'lokal') drawLokal(ctx);
      else if (tab === 'koket') drawKoket(ctx);
      if (flash && flashT > 0) { const w = tw(flash) + 10; ctx.fillStyle = INK; ctx.fillRect(236 - (w >> 1), 196, w, 11); txt(ctx, flash, 236, 199, GOLD, { align: 'center' }); }
      if (overlay?.kind === 'hire') drawHirePanel(ctx);
      else if (overlay?.kind === 'vinter') drawVinterOverlay(ctx);
      else if (overlay?.kind === 'offer') drawOfferOverlay(ctx);
      else if (overlay) drawUpgradeOverlay(ctx);
      // dagens kassa flyger upp till kassan
      const fp = delta > 0 && it < 50 ? (it - FLY_AT) / FLY_T : -1;
      if (fp > 0 && fp < 1) for (let i = 0; i < 7; i++) {
        const q = Math.max(0, Math.min(1, fp * 1.4 - i * 0.06)); if (q <= 0 || q >= 1) continue;
        const e = q * q * (3 - 2 * q), x = FLY_FROM[0] + (FLY_TO[0] - FLY_FROM[0]) * e + Math.sin(i * 2.1) * 10 * (1 - e), y = FLY_FROM[1] + (FLY_TO[1] - FLY_FROM[1]) * e - Math.sin(q * Math.PI) * 18;
        ctx.drawImage(ICONS.coin, Math.round(x) - 3, Math.round(y) - 3);
      }
      const shown = it >= 50 || delta <= 0 ? s.cash : Math.round(cash0 + delta * Math.max(0, Math.min(1, (it - FLY_AT - FLY_T * 0.5) / (FLY_T * 0.6))));
      drawHud(ctx, s, { cash: shown });
      if (R0 && it < 0.35) { ctx.fillStyle = `rgba(14,10,14,${(1 - it / 0.35).toFixed(3)})`; ctx.fillRect(0, 0, 384, 216); }   // tonar in från dagen
    },
    click(r) {
      const id = r.id;
      if (it < 50) { it = 99; starsPlayed = R0?.stars || 0; if (delta > 0 && !cashPlayed) { cashPlayed = true; play('cash'); } }
      if (overlay) {
        if (id === 'skipreveal') { overlay.t0 = tm - REVEAL_END; return; }
        if (id === 'closehire' || id === 'closeov') { overlay = null; play('click'); }
        else if (id === 'offer:shop') { overlay = null; G.st8?.('erbjudande_butik'); G.openShop?.('erbjudande'); }
        else if (id.startsWith('hireapp:')) {
          if (hire(s, r.data)) {
            G.persist(); play('fanfare'); overlay = { kind: 'hired', name: nameOf(r.data.nameIx), role: r.data.role }; hireRole = null;
            G.st8?.('anstalld_' + r.data.role); if (s.staff.length === 1) G.happy?.('anstalld');   // glatt ögonblick: första anställda
          }
        } else if (id.startsWith('role:')) { hireRole = id.slice(5); play('click'); }
        else if (id === '__disabled') play('fel');
        return;
      }
      if (id.startsWith('tab:')) { tab = id.slice(4); play('chalk'); }
      else if (id.startsWith('shop:')) G.openShop?.(id === 'shop:meny' ? 'meny' : id === 'shop:inredning' ? 'inredning' : id === 'shop:guldkok' ? 'guldkok' : 'kvall');
      else if (id.startsWith('kpage:')) { kpage = id.slice(6); play('click'); }
      else if (id.startsWith('dbuy:')) { if (buyDecor(s, r.data)) { G.persist(); play('buy'); say(t('Köpt! Gästerna väntar längre.')); G.st8?.('inredning_' + r.data); } else play('fel'); }
      else if (id === 'next') { play('click'); G.goto('day'); }
      else if (id === 'hire') { overlay = { kind: 'hire' }; play('click'); }
      else if (id.startsWith('buy:')) { if (buy(s, r.data)) { play('buy'); G.persist(); } else play('fel'); }
      else if (id === 'fminus') { s.fries = Math.max(5, s.fries - 5); G.persist(); play('tap'); }
      else if (id === 'fplus') { s.fries = Math.min(60, s.fries + 5); G.persist(); play('tap'); }
      else if (id === 'restock') { const sp = restockAll(s); if (sp) { play('buy'); say(t('Köpt för {0}', kr(sp))); G.persist(); } }
      else if (id.startsWith('edit:')) { play('click'); G.goto('designer', { slot: r.data }); }
      else if (id.startsWith('new:') || id === 'newburger') { play('click'); G.goto('designer', { slot: s.menu.length }); }
      else if (id.startsWith('del:')) { removeMenuBurger(s, r.data); G.persist(); play('chalk'); }
      else if (id === 'buyslot') { if (buySlot(s)) { G.persist(); play('cash'); say(t('Ny menyplats! {0} av {1}', menuSlots(s), MENU_MAX)); G.st8?.('menyplats_' + menuSlots(s)); } else play('fel'); }
      else if (id.startsWith('kbuy:')) { if (buyKitchen(s, r.data)) { G.persist(); play('buy'); say(t('Uppgraderat!')); G.st8?.('koket_' + r.data + '_' + kitchenLevel(s, r.data)); } else play('fel'); }
      else if (id === 'kassapase') { G.st8?.('lokal_kassapase'); G.openShop?.('lokal'); }
      else if (id === 'upgrade') { const nx = nextStage(s), from = s.stage; if (upgradeStage(s)) { G.persist(); play('fanfare'); overlay = { kind: 'upgrade', name: nx.name, from, to: s.stage, t0: tm, guests: [0, 1, 2].map((i) => ({ look: makeLook(Math.random), tb: TABLES_ALL[i % STAGES[s.stage - 1].tables], at: 2.5 + i * 0.45 })) }; G.st8?.('lokal_' + s.stage); } }
      else if (id === '__disabled') play('fel');
    },
    key(code) { if (code === 'Enter' && !overlay) G.goto('day'); if (code === 'Escape' && overlay) overlay = null; },
    _debug: { reveal: () => (overlay?.kind === 'upgrade' && overlay.t0 != null ? +(tm - overlay.t0).toFixed(2) : null), count: () => ({ it: +Math.min(it, 99).toFixed(2), delta, cash0, cash: s.cash }), skip() { it = 99; }, overlay: () => overlay?.kind || null, setTab(v) { tab = v; }, openHire(role) { overlay = { kind: 'hire' }; hireRole = role || null; }, close() { overlay = null; }, tab: () => tab },
  };
}
export { STAGES, ING };
