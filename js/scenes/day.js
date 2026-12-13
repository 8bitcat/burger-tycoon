// DAGEN: serveringen (~3 min). Du bakar själv – deg → sås → ost → pålägg → ugnen → tallrik eller
// kartong → rätt kund. Kunderna beställer från din meny (bubblan visar receptet), betalar menypriset
// och ger dricks för snabb och perfekt service. Råvarorna tas från lagret.
// Baksteget är Pixelcitys pizzeria (D:\GamesProjects\snabbfilen\js\jobs\jobb-pizzeria.js) utan
// kompisläget: samma stationer, bubblor, tålamod, ugnstimer och soptunna – utbyggt med menyn,
// lagret, elugnens ojämna värme, betalning/dricks och servitören.
import { drawPerson, makeLook, FIRST_NAMES } from '../core/people.js';
import { SMALL, BIG, ctxText, textW, css, hash } from '../core/floor-pix.js';
import { createWalker, makePops, WALK_SEQ } from '../walker.js';
import { pizzaSprite, spadeSprite, plateSprite, boxSprite, tablePlate, ICON, perfect, stageOf, bubble, bubbleSide, TOPS, TOP_IX, T_OK, T_BURN } from '../pizza-art.js';
import {
  FW, FH, WALL_B, OV, EL, EL_GLASS, PASS, ISL, WS, STAND_Y, BINS, AISLE_Y, TABLES_ALL, TAKE, SIGN, TUBES,
  paintRoom, paintBench, setBench, paintTable, paintChair, paintDecor, ovenGlow, archTop,
} from '../room.js';
import { ING, GROUPS, DAY_SECONDS, OPEN_H, CLOSE_H, MAX_TOPS, recipeKey } from '../data.js';
import { stageOf as stageInfo, endDay, seedRng, benchTops } from '../state.js';
import { starsFor } from '../taste.js';
import { owns } from '../kop.js';
import { drawHud } from '../hud.js';
import { play, loop, music } from '../sound.js';
import { t, kr } from '../i18n.js';
import { txt, BIG as UBIG } from '../ui.js';

const BUBBLE_W = 32, BUBBLE_H = 23, SIDE_BUBBLE_Y = 30;
const LAST_ORDER = 20;   // sekunder före stängning då dörren slutar släppa in nya gäster
const WHY = { wrong: 'Fel pizza!', burnt: 'Bränd! Halva priset', pale: 'Blek! Halva priset' };

export const BAKER_LOOK = (() => {
  const L = makeLook(seedRng(4242));
  return { ...L, kid: false, top: 'chef', shirt: '#f4f1ea', accent: '#c9323a', hat: 'chef', cap: '#f4f1ea', glasses: false, bag: null, phones: false, beard: false, build: 5, pants: '#2b2b30', shoes: '#1c1c1c' };
})();
export function waiterLook(seed) {
  const L = makeLook(seedRng(seed));
  return { ...L, kid: false, top: 'shirt', shirt: '#f4f1ea', accent: '#2f3440', hat: null, bag: null, phones: false, apron: true, pants: '#2b2b30' };
}
export const nameOf = (ix) => FIRST_NAMES[ix % FIRST_NAMES.length];

export function makeDay(G) {
  music('dag');
  const s = G.save, st = stageInfo(s), stageN = s.stage;
  const menu = s.menu.map((p, i) => ({ ...p, i, key: recipeKey(p) }));
  const stock = { ...s.stock };
  setBench(benchTops(s));   // dagens påläggsbackar (gourmetpålägg på menyn tar en vanlig backe)
  const res = { guests: 0, happy: 0, left: 0, wrong: 0, closed: 0, revenue: 0, tips: 0, used: 0 };
  const tables = TABLES_ALL.slice(0, st.tables);
  const slots = st.ovenSlots;
  const SLOT_X = slots === 1 ? [132] : [121, 143];
  const SLOT_TOP = slots === 1 ? 54 : 53;
  const OVEN_STAND = slots === 1 ? [94] : [OV.mx0 - 8, OV.mx1 + 8];
  const OVEN_POP_Y = slots === 1 ? 44 : 56;
  const walker = createWalker({ top: 96, bottom: FH - 5, spawn: [WS.x, STAND_Y] });
  const ovenBox = slots === 1 ? [EL.x0 - 2, 84, EL.x1 + 2, 95] : [OV.cx - 47, 84, OV.cx + 47, 95];
  const obstacles = [
    [2, 84, 21, 97], ovenBox, [PASS.x0, 84, PASS.x1, 93], [ISL.x0, ISL.front + 1, ISL.x1, ISL.base],
    ...tables.map((tb) => [tb.x - 2, tb.y > AISLE_Y ? tb.y - 16 : WALL_B, tb.x + 26, tb.y + 1]),
    [SIGN.x - 12, SIGN.y - 5, SIGN.x + 12, SIGN.y + 1],
    [186, 200, 208, 208],
    ...tables.filter((tb) => tb.y > AISLE_Y).map((tb) => [tb.x - BUBBLE_W - 4, AISLE_Y, tb.x - 1, FH]),
    ...TAKE.map((sp) => [sp.x - BUBBLE_W - 10, AISLE_Y + 12, sp.x - 7, FH]),
  ];
  walker.setObstacles(obstacles);
  const pops = makePops();
  let customers = [], tm = 0, seq = 0, custIn = 2.5, carry = null, bench = null, parts = [];
  const oven = new Array(slots).fill(null);
  let workT = 0, trashT = 0, hover = null, closing = false, doneT = 0, finished = false, outOfStockT = 0;
  let flick = 0, flickT = 3, tubeOff = -1;
  const cache = {};
  const bg = () => (cache.bg ||= paintRoom(stageN, s.menu));
  const benchImg = () => (cache.bench ||= paintBench(stageN));
  const tableImg = () => (cache.table ||= paintTable(stageN));
  const chairImg = () => (cache.chair ||= paintChair(stageN));
  const decor = () => (cache.decor ||= paintDecor(stageN));
  const glow = () => (cache.glow ||= ovenGlow());

  // ---------- servitören ----------
  const staff = s.staff.find((e) => e.role === 'servitor');
  const PASS_SPOTS = [PASS.x0 + 16, PASS.x0 + 40];
  const passItems = [null, null];     // packade pizzor som väntar på servitören
  let waiter = null;
  if (staff) {
    const W = createWalker({ top: 96, bottom: FH - 5, spawn: [258, 100], speed: 46 + staff.speed * 6 });
    W.setObstacles(obstacles);
    waiter = { w: W, look: waiterLook(staff.lookSeed), name: nameOf(staff.nameIx), st: 'idle', item: null, target: null, wait: 0 };
  }
  const friendly = staff ? staff.friendly : 0;

  // ---------- menyn och lagret ----------
  const kindOf = (pz) => (pz && pz.sauce !== undefined ? menu.findIndex((m) => m.key === recipeKey(pz)) : -1);
  const needs = (r) => ['deg', r.sauce, r.cheese, ...r.tops].filter(Boolean);
  function reserved() {
    const R = {};
    for (const k of customers) if (k.state === 'walk' || k.state === 'sit') for (const id of needs(menu[k.wish])) R[id] = (R[id] || 0) + 1;
    return R;
  }
  const bakeable = (r, R = {}) => needs(r).every((id) => stock[id] > (R[id] || 0));
  function take(id) {
    if (stock[id] <= 0) return false;
    stock[id]--; res.used += ING[id].cost;
    return true;
  }

  // ---------- kunder ----------
  const freeTables = () => tables.filter((tb) => !customers.some((k) => k.table === tb));
  const freeSpots = () => [0, 1].filter((i) => !customers.some((k) => k.take && k.spot === i));
  function walkPath(k) {
    if (k.take) { const sp = TAKE[k.spot]; return [[sp.x, AISLE_Y], [sp.x, sp.y]]; }
    return [[k.table.x - 10, AISLE_Y], [k.table.x - 10, k.table.sy], [k.table.sx, k.table.sy]];
  }
  function leavePath(k) {
    return k.take ? [[k.x, AISLE_Y], [FW + 16, AISLE_Y]] : [[k.table.x - 10, k.table.sy], [k.table.x - 10, AISLE_Y], [FW + 16, AISLE_Y]];
  }
  function pickGroup() {
    let r = Math.random(), acc = 0;
    for (const g of GROUPS) { acc += g.share; if (r < acc) return g.id; }
    return GROUPS[0].id;
  }
  function lookFor(gid) {
    const L = makeLook(Math.random);
    if (gid === 'barn') return { ...L, kid: true, build: 4, beard: false };
    if (gid === 'pensionarer') return { ...L, kid: false, hair: Math.random() < 0.5 ? '#b9b3ab' : '#e6e2da', style: Math.random() < 0.4 ? 'bald' : L.style, glasses: Math.random() < 0.6 ? 'round' : L.glasses, bag: null, phones: false };
    if (gid === 'studenter') return { ...L, kid: false, bag: 'backpack', phones: Math.random() < 0.4 };
    return { ...L, kid: false };
  }
  // Kunden väljer pizza från menyn, viktat efter betyget för sin grupp (stjärnor²)
  function choosePizza(gid) {
    const R = reserved();
    const ok = menu.filter((m) => bakeable(m, R));
    if (!ok.length) return -1;
    const w = ok.map((m) => starsFor(m, gid, m.price) ** 2);
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ok.length; i++) { r -= w[i]; if (r <= 0) return ok[i].i; }
    return ok[ok.length - 1].i;
  }
  function spawn(now = false, wish, takeAway) {
    const tbs = freeTables(), sps = freeSpots();
    if (!tbs.length && !sps.length) return null;
    const group = pickGroup();
    const kind = wish ?? choosePizza(group);
    if (kind < 0) { if (outOfStockT <= 0) { pops.add(300, 150, t('Slut i lagret!'), '#ff6a6a'); outOfStockT = 12; } return null; }
    let tk = takeAway ?? (sps.length > 0 && (!tbs.length || Math.random() < 0.34));
    if (tk && !sps.length) tk = false;
    if (!tk && !tbs.length) tk = true;
    const pat = (tk ? 50 : 56) + (st.patience || 0) - 6 * Math.min(1, tm / DAY_SECONDS);
    const k = { look: lookFor(group), group, take: tk, wish: kind, patience: pat, pmax: pat, eat: 0, id: seq++, dir: 'left', state: 'walk', x: FW + 12, y: AISLE_Y };
    if (tk) k.spot = sps[(Math.random() * sps.length) | 0]; else k.table = tbs[(Math.random() * tbs.length) | 0];
    k.path = walkPath(k);
    if (now) { const [x, y] = k.path[k.path.length - 1]; k.x = x; k.y = y; k.path = []; k.state = 'sit'; k.dir = 'down'; }
    customers.push(k);
    if (!now) play('door');
    return k;
  }
  const leave = (k) => { k.state = 'leave'; k.path = leavePath(k); };
  const lowRow = (k) => k.take || k.table.y > AISLE_Y;
  const tipOf = (k) => Math.round(k.y) - (k.take ? 40 : 36);
  function bubbleRect(k) {
    if (!lowRow(k)) { const cx = Math.round(k.x), tip = tipOf(k); return [cx - (BUBBLE_W >> 1), tip - 2 - BUBBLE_H, cx + (BUBBLE_W >> 1), tip]; }
    const x1 = k.take ? Math.round(k.x) - 8 : k.table.x - 2, y0 = Math.round(k.y) - SIDE_BUBBLE_Y;
    return [x1 - BUBBLE_W, y0, x1 + 2, y0 + BUBBLE_H];
  }
  const popY = (k) => (lowRow(k) ? Math.round(k.y) - 50 : tipOf(k) - 32);
  function customerAt(x, y) {
    return customers.find((k) => {
      if (k.state !== 'sit') return false;
      const [bx0, by0, bx1, by1] = bubbleRect(k);
      if (x >= bx0 - 1 && x <= bx1 + 1 && y >= by0 - 1 && y <= by1 + 1) return true;
      if (Math.abs(x - k.x) <= 8 && y >= k.y - 39 && y <= k.y + 3) return true;
      return !k.take && x >= k.table.x - 2 && x <= k.table.x + 26 && y >= k.table.y - 20 && y <= k.table.y + 2;
    });
  }
  const servePoint = (k) => (k.take ? [k.x + 16, k.y] : [k.table.x + 31, k.table.y + 1]);

  // ---------- hjälpare ----------
  function hint(s2, x, y) { pops.add(x, y, s2, '#ffd23f'); play('click'); }
  function sprinkle(fromX, fromY, cols, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      parts.push({ k: 'arc', x0: fromX + (Math.random() * 4 - 2), y0: fromY, x1: WS.x + Math.cos(a) * r * 11, y1: WS.y + Math.sin(a) * r * 3.5, t: -i * 0.018, dur: 0.3, h: 7 + Math.random() * 6, c: cols[i % cols.length] });
    }
  }
  function puff(x, y, cols, n = 10, spread = 12) {
    for (let i = 0; i < n; i++) parts.push({ k: 'puff', x: x + (Math.random() * 2 - 1) * spread, y: y + (Math.random() * 2 - 1) * 3, vx: (Math.random() * 2 - 1) * 10, vy: -4 - Math.random() * 8, life: 0.5 + Math.random() * 0.3, age: 0, c: cols[i % cols.length] });
  }
  const smoke = (x, y) => parts.push({ k: 'smoke', x: x + Math.random() * 8 - 4, y, vx: Math.random() * 6 - 3, vy: -10 - Math.random() * 6, life: 1.6, age: 0 });
  function updParts(dt) {
    for (const p of parts) { if (p.k === 'arc') p.t += dt; else { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'puff') p.vy += 18 * dt; } }
    parts = parts.filter((p) => (p.k === 'arc' ? p.t < p.dur : p.age < p.life));
  }
  function drawParts(ctx) {
    for (const p of parts) {
      if (p.k === 'arc') {
        if (p.t < 0) continue;
        const q = p.t / p.dur, x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q - p.h * 4 * q * (1 - q);
        ctx.fillStyle = css(p.c); ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      } else if (p.k === 'puff') {
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillStyle = css(p.c); ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        ctx.globalAlpha = 1;
      } else if (p.k === 'smoke') {
        const q = p.age / p.life, sz = q < 0.35 ? 2 : 3;
        ctx.fillStyle = `rgba(${q < 0.3 ? '96,90,88' : '168,162,160'},${(0.85 * (1 - q)).toFixed(2)})`;
        ctx.fillRect(Math.round(p.x) - (sz >> 1), Math.round(p.y), sz, sz - 1);
      } else if (p.k === 'spark') {
        ctx.fillStyle = p.age < p.life * 0.5 ? '#ffe28a' : '#ff8a2a';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
    }
  }

  // ---------- stationerna ----------
  const work = () => { workT = 0.3; };
  const binById = (id) => BINS.find((b) => b.id === id);
  const binName = (id) => t(ING[id].name);
  function actDough() {
    if (bench) { hint(t('Bänken är upptagen'), WS.x, 96); return; }
    if (!take('deg')) { hint(t('Slut på deg!'), WS.x, 96); return; }
    bench = { sauce: null, cheese: null, tops: [], bake: 0 };
    work(); play('dough');
    puff(WS.x, WS.y - 1, [0xfffcf4, 0xf4ecdc, 0xffffff], 14, 13);
  }
  function actBin(id) {
    if (id === 'deg') { actDough(); return; }
    const b = binById(id), kind = ING[id].kind;
    if (!bench) { hint(t('Lägg en deg först'), b.x, 98); return; }
    if (kind === 'sas' && bench.sauce) { hint(t('Det finns redan sås'), WS.x, 98); return; }
    if (kind === 'ost' && bench.cheese) { hint(t('Det finns redan ost'), WS.x, 98); return; }
    if (kind === 'top') {
      if (bench.tops.includes(id)) { hint(t('{0} finns redan', binName(id)), WS.x, 98); return; }
      if (bench.tops.length >= MAX_TOPS) { hint(t('Högst {0} pålägg', MAX_TOPS), WS.x, 98); return; }
    }
    if (!take(id)) { hint(t('Slut på {0}!', binName(id).toLowerCase()), b.x, 98); play('fel'); return; }
    if (kind === 'sas') { bench.sauce = id; sprinkle(b.x, 110, id === 'tomat' ? [0xe04830, 0xf46c4a, 0xb42c20] : id === 'vit' ? [0xfffaf0, 0xf2e4cc, 0xdcc8a8] : [0x9a3a24, 0xc0583c, 0x6e2416], 14); }
    else if (kind === 'ost') { bench.cheese = id; sprinkle(b.x, 110, id === 'mozzarella' ? [0xfffcf4, 0xf0e2c2, 0xf6e8c6] : [0xffe8a0, 0xf8cc5c, 0xe8a83a], 16); }
    else { bench.tops.push(id); const pal = TOPS[TOP_IX[id]].pal; sprinkle(b.x, 110, [pal.b, pal.a, pal.c], 10); }
    pops.add(WS.x, 96, '+' + binName(id), '#f4f1ea');
    work(); play(kind === 'sas' ? 'sauce' : kind === 'ost' ? 'cheese' : 'sprinkle');
  }
  function actBench() {
    if (!carry && bench) { carry = { pz: bench, on: 'spade' }; bench = null; work(); play('click'); return; }
    if (!carry && !bench) { actDough(); return; }
    if (carry && !bench && carry.on === 'spade' && carry.pz.bake === 0) { bench = carry.pz; carry = null; work(); play('click'); return; }
    hint(carry && !bench && carry.pz.bake > 0 ? t('Den är redan gräddad') : t('Händerna är fulla'), WS.x, 96);
  }
  function ovenIn(slot) {
    if (!carry || carry.on !== 'spade') return false;
    if (carry.pz.bake > 0) { hint(t('Den är redan gräddad'), SLOT_X[0], OVEN_POP_Y); return true; }
    let sIx = !oven[slot] ? slot : oven.findIndex((o) => !o);
    if (sIx < 0) { hint(t('Ugnen är full'), SLOT_X[0], OVEN_POP_Y); return true; }
    const pz = carry.pz;
    if (slots === 1) {   // elugnens ojämna värme: fönstret flyttar sig och är smalare än stenugnens
      pz.okT = 3.6 + Math.random() * 2;
      pz.burnT = pz.okT + 3.4 + Math.random() * 1.2;
    } else { pz.okT = T_OK; pz.burnT = T_BURN; }
    oven[sIx] = pz; carry = null; play('ovenin'); work();
    puff(SLOT_X[sIx], 58, [0xffc040, 0xff7a1c, 0xfff0a0], 6, 6);
    return true;
  }
  function ovenPop(sIx, pz) {
    const g = stageOf(pz);
    pops.add(SLOT_X[sIx], OVEN_POP_Y, g === 3 ? t('Gyllene!') : g === 4 ? t('Bränd!') : t('Blek!'), g === 3 ? '#8ee03c' : '#ffd23f');
  }
  function ovenOut(slot) {
    const sIx = oven[slot] ? slot : oven.findIndex((o) => o);
    if (sIx < 0) return false;
    const pz = oven[sIx];
    carry = { pz, on: 'spade' }; oven[sIx] = null; play('ovenout'); work();
    ovenPop(sIx, pz);
    return true;
  }
  function actOven(slot) {
    walker.dir = slots === 1 || slot === 0 ? 'right' : 'left';
    if (carry) { if (carry.on !== 'spade') { hint(t('Den är redan packad'), SLOT_X[0], OVEN_POP_Y); return; } ovenIn(slot); return; }
    if (!ovenOut(slot)) hint(t('Ugnen är tom'), SLOT_X[0], OVEN_POP_Y);
  }
  function actVessel(kind) {
    walker.dir = 'up';
    const x = kind === 'tallrik' ? PASS.plates : PASS.boxes;
    if (!carry) {
      // tomma händer vid passet: ta tillbaka en pizza som står och väntar (för att slänga den)
      const i = passItems.findIndex((p) => p);
      if (i >= 0) { carry = passItems[i]; passItems[i] = null; play('click'); return; }
      hint(t('Hämta en pizza först'), x, 50); return;
    }
    if (carry.on !== 'spade') { if (!toPass()) hint(t('Den är redan packad'), x, 50); return; }
    if (carry.pz.bake <= 0) { hint(t('Grädda den först!'), x, 50); return; }
    carry.on = kind; carry.mark = kindOf(carry.pz) + 1 || '?'; work(); play(kind === 'kartong' ? 'box' : 'plate');
    toPass();
  }
  // med servitör: den packade pizzan ställs på passet och pingklockan ringer
  function toPass() {
    if (!waiter || !carry || carry.on === 'spade') return false;
    const i = passItems.findIndex((p) => !p);
    if (i < 0) return false;
    passItems[i] = carry; carry = null; play('bell');
    pops.add(PASS_SPOTS[i], 58, t('Passet!'), '#8ee03c');
    return true;
  }
  function actTrash() {
    if (!carry) { hint(t('Inget att slänga'), 12, 72); return; }
    carry = null; trashT = 0.6; play('trash');
    pops.add(14, 72, t('Slängd'), '#d8d2c0');
  }
  function stationAt(x, y) {
    if (slots === 1 && y >= 30 && y < 96 && x >= EL.x0 && x < EL.x1) return { k: 'ugn', slot: 0, name: t('Elugnen') };
    if (slots === 2 && y >= 22 && y < 96 && x >= OV.cx - 44 && x < OV.cx + 44) return { k: 'ugn', slot: x < OV.cx ? 0 : 1, name: t('Stenugnen') };
    if (y >= 40 && y < 94 && x >= PASS.x0 && x < PASS.x1) return x < PASS.x0 + 28 ? { k: 'tallrik', name: t('Tallrikar') } : { k: 'kartong', name: t('Kartonger') };
    if (y >= 78 && y < 99 && x >= 1 && x < 23) return { k: 'sopor', name: t('Soptunnan') };
    if (y >= 100 && y < ISL.base + 1 && x >= ISL.x0 && x < ISL.x1) {
      if (Math.abs(x - WS.x) <= 14) return { k: 'bank', name: bench ? t('Pizzan') : t('Bänken') };
      let best = null, bd = 8;
      for (const b of BINS) { const d = Math.abs(b.x - x) - (b.id === 'deg' ? 10 : 0); if (d < bd) { best = b; bd = d; } }
      if (best) return { k: 'bin', bin: best, name: `${binName(best.id)} (${stock[best.id]})` };
    }
    return null;
  }
  const standX = (b) => (b.id === 'deg' ? b.x + 14 : Math.max(b.x - 8, Math.min(b.x + 8, Math.round((b.x + WS.x) / 2))));
  function doStation(sn) {
    if (sn.k === 'ugn') {
      if (!carry && !oven[sn.slot] && bench) {
        walker.walkTo(WS.x, STAND_Y, () => { if (carry || !bench) return; actBench(); walker.walkTo(OVEN_STAND[sn.slot], 97, () => actOven(sn.slot)); });
        return;
      }
      walker.walkTo(OVEN_STAND[sn.slot], 97, () => actOven(sn.slot));
    } else if (sn.k === 'tallrik' || sn.k === 'kartong') walker.walkTo(sn.k === 'tallrik' ? PASS.plates : PASS.boxes, 97, () => actVessel(sn.k));
    else if (sn.k === 'sopor') walker.walkTo(26, 100, actTrash);
    else if (sn.k === 'bank') walker.walkTo(WS.x, STAND_Y, actBench);
    else if (sn.k === 'bin') walker.walkTo(standX(sn.bin), STAND_Y, () => actBin(sn.bin.id));
  }
  // tangenten E/mellanslag: närmaste station eller kund inom räckhåll
  function interactNearest() {
    const px = walker.px, py = walker.py, cands = [];
    for (const k of customers) if (k.state === 'sit') { const [sx, sy] = servePoint(k); cands.push([Math.hypot(sx - px, sy - py), () => serveWalk(k)]); }
    for (let i = 0; i < slots; i++) cands.push([Math.hypot(OVEN_STAND[i] - px, 97 - py), () => doStation({ k: 'ugn', slot: i })]);
    cands.push([Math.hypot(PASS.plates - px, 97 - py), () => doStation({ k: 'tallrik' })]);
    cands.push([Math.hypot(PASS.boxes - px, 97 - py), () => doStation({ k: 'kartong' })]);
    cands.push([Math.hypot(26 - px, 100 - py), () => doStation({ k: 'sopor' })]);
    if (Math.abs(py - STAND_Y) < 12) {
      cands.push([Math.abs(WS.x - px) + 2, () => doStation({ k: 'bank' })]);
      for (const b of BINS) cands.push([Math.abs(standX(b) - px) + 4, () => doStation({ k: 'bin', bin: b })]);
    }
    cands.sort((a, b) => a[0] - b[0]);
    if (cands.length && cands[0][0] < 26) cands[0][1]();
    else hint(t('Gå närmare'), px, py - 48);
  }

  // ---------- servera ----------
  function serveWalk(k) { const [sx, sy] = servePoint(k); walker.walkTo(sx, sy, () => { if (k.state === 'sit') tryServe(k); }); }
  function tryServe(k) {
    if (!carry) { hint(t('Hämta pizzan först'), k.x, popY(k)); return; }
    if (carry.on === 'spade') { hint(k.take ? t('I en kartong först') : t('På en tallrik först'), k.x, popY(k)); return; }
    serveTo(k, carry, false);
    carry = null;
  }
  // Domen: rätt pizza och gyllene = nöjd gäst, full betalning (+ dricks om snabbt och rätt
  // förpackning). Rätt pizza men blek/bränd = halva priset. Fel pizza = ingen betalning.
  function serveTo(k, item, byWaiter) {
    const pz = item.pz, kind = kindOf(pz), g = stageOf(pz), m = menu[k.wish];
    if (kind !== k.wish) {
      res.wrong++; k.patience = Math.max(3, k.patience - 8);
      play('fel'); play('sad', { delay: 0.15 }); pops.add(k.x, popY(k), t(WHY.wrong), '#ff6a6a');
      return false;
    }
    const boxOk = (item.on === 'kartong') === k.take;
    let pay = m.price, tip = 0, happy = false, msg;
    if (g === 3) {
      happy = true;
      if (!boxOk) { pay = Math.round(pay * 0.8); msg = k.take ? t('I kartong, tack! -20%') : t('På tallrik, tack! -20%'); }
      else {
        // dricks för varje perfekt pizza i rätt förpackning: mer ju snabbare (förut bara över 45 % tålamod kvar,
        // och då blev det nästan aldrig dricks för den som bakar själv och har kö)
        const frac = Math.max(0, k.patience / k.pmax);
        tip = Math.max(2, Math.round(m.price * (0.06 + 0.16 * frac + (byWaiter ? friendly * 0.02 : 0))));
      }
    } else { pay = Math.round(pay / 2); msg = t(g === 4 ? WHY.burnt : WHY.pale); }
    res.guests++; res.revenue += pay; res.tips += tip;
    if (happy) res.happy++;
    play('cash'); if (happy) play('happy', { delay: 0.35 });
    pops.add(k.x, popY(k), (happy ? t('Grazie!') + ' ' : '') + '+' + kr(pay), happy ? '#8ee03c' : '#ffd23f');
    if (tip) setTimeout(() => { pops.add(k.x, popY(k) + 10, t('+{0} dricks', tip), '#ffd23f'); play('coin'); }, 250);
    if (msg) pops.add(k.x, popY(k) + 10, msg, '#ffb0a0');
    if (k.take) { k.box = item.mark || k.wish + 1; leave(k); } else { k.state = 'eat'; k.eat = 5; k.served = pz; }
    return true;
  }

  // ---------- servitörens arbete ----------
  function updWaiter(dt) {
    if (!waiter) return;
    const W = waiter.w;
    W.update(dt);
    if (W.path.length) return;
    if (waiter.st === 'idle') {
      // en pizza på passet som någon väntar på?
      for (let i = 0; i < 2; i++) {
        const it = passItems[i];
        if (!it) continue;
        const k = matchFor(it);
        if (k) { waiter.st = 'fetch'; waiter.target = k; W.walkTo(PASS_SPOTS[i], 97, () => pickUp(i)); return; }
      }
      if (Math.hypot(W.px - 258, W.py - 100) > 3) W.walkTo(258, 100);
    }
  }
  function matchFor(it) {
    const kind = kindOf(it.pz);
    return customers.find((k) => k.state === 'sit' && k.wish === kind && k.take === (it.on === 'kartong') && !k.claimed)
      || customers.find((k) => k.state === 'sit' && k.wish === kind && !k.claimed);
  }
  function pickUp(i) {
    const it = passItems[i];
    if (!it) { waiter.st = 'idle'; return; }
    let k = waiter.target;
    if (!k || k.state !== 'sit') k = matchFor(it);
    if (!k) { waiter.st = 'idle'; return; }
    passItems[i] = null; waiter.item = it; waiter.st = 'carry'; k.claimed = true; waiter.target = k;
    const [sx, sy] = servePoint(k);
    waiter.w.walkTo(sx, sy, () => deliver());
  }
  function deliver() {
    const k = waiter.target, it = waiter.item;
    if (k) k.claimed = false;
    if (k && k.state === 'sit') { serveTo(k, it, true); waiter.item = null; waiter.st = 'idle'; return; }
    // kunden gick: hitta en annan, annars tillbaka till passet
    const k2 = matchFor(it);
    if (k2) { k2.claimed = true; waiter.target = k2; const [sx, sy] = servePoint(k2); waiter.w.walkTo(sx, sy, () => deliver()); return; }
    const free = passItems.findIndex((p) => !p);
    waiter.st = 'back';
    waiter.w.walkTo(PASS_SPOTS[Math.max(0, free)], 97, () => { const f = passItems.findIndex((p) => !p); if (f >= 0) passItems[f] = waiter.item; waiter.item = null; waiter.st = 'idle'; });
  }

  // ---------- rita ----------
  function drawFire(ctx) {
    const fx = OV.cx - 21;
    for (let i = 0; i < 8; i++) {
      const bx = fx + i * 2;
      const h = 3 + Math.round(3 * Math.abs(Math.sin(tm * 6.1 + i * 1.7)) + 2.5 * Math.abs(Math.sin(tm * 10.3 + i * 0.9))) + (i > 1 && i < 6 ? 2 : 0);
      const top = Math.max(archTop(bx) + 1, archTop(bx + 1) + 1, 55 - h);
      for (let y = top; y < 56; y++) {
        const f = (y - top) / Math.max(1, 56 - top);
        ctx.fillStyle = f < 0.25 ? '#b8301a' : f < 0.55 ? '#ff741c' : f < 0.82 ? '#ffc23e' : '#fff2a8';
        ctx.fillRect(bx, y, 2, 1);
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = OV.cx + 4 + ((hash(i, 1, 61) * 16) | 0), y = 54 + ((hash(i, 2, 61) * 3) | 0), sn = Math.sin(tm * 3.4 + i * 1.3);
      ctx.fillStyle = sn > 0.45 ? '#ffb048' : sn > -0.3 ? '#ff6a20' : '#a8301a';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // elugnens insida: glödande värmeslingor (ojämnt), ugnsgallret och pizzan bakom glaset
  function drawElInside(ctx) {
    const { x0, y0, x1, y1 } = EL_GLASS;
    ctx.fillStyle = '#2a1610'; ctx.fillRect(x0, y0 + 1, x1 - x0, y1 - y0 - 1);
    const heat = oven[0] ? 1 : 0.45;
    for (const cy of [y0 + 2, y1 - 2]) for (let x = x0 + 2; x < x1 - 2; x++) {
      const v = (0.55 + 0.45 * Math.sin(tm * 2.3 + x * 0.21 + cy)) * heat;
      ctx.fillStyle = v > 0.75 ? '#ff9a3a' : v > 0.45 ? '#d8401a' : '#6a1e10';
      if (((x + (cy & 1)) & 3) !== 3) ctx.fillRect(x, cy, 1, 1);
    }
    ctx.fillStyle = '#5a4a44'; ctx.fillRect(x0 + 3, y1 - 5, x1 - x0 - 6, 1);
    if (oven[0]) { const sp = pizzaSprite(oven[0], 'E'); ctx.drawImage(sp, SLOT_X[0] - (sp.width >> 1), y1 - sp.height - 1); }
    // glaset: smutsiga strimmor
    ctx.fillStyle = 'rgba(255,240,200,.10)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x0 + 6 + i * 11, y0 + 1, 2, y1 - y0 - 1);
    if (oven[0] && stageOf(oven[0]) === 4 && Math.random() < 0.3) smoke(SLOT_X[0], EL.top - 2);
  }
  function drawGauge(ctx, sIx) {
    const pz = oven[sIx], x = SLOT_X[sIx] - 9, y = slots === 1 ? EL.door1 + 1 : 64;
    const TMAX = (pz?.burnT ?? T_BURN) + 2;
    ctx.fillStyle = '#2a1812'; ctx.fillRect(x - 1, y - 1, 20, 4);
    if (!pz) { ctx.fillStyle = '#4a3a30'; ctx.fillRect(x, y, 18, 2); return; }
    const ok = Math.round(18 * pz.okT / TMAX), burn = Math.round(18 * pz.burnT / TMAX);
    ctx.fillStyle = '#5a4a24'; ctx.fillRect(x, y, ok, 2);
    ctx.fillStyle = '#28502c'; ctx.fillRect(x + ok, y, burn - ok, 2);
    ctx.fillStyle = '#5a2620'; ctx.fillRect(x + burn, y, 18 - burn, 2);
    const g = stageOf(pz), p = Math.min(18, Math.round(18 * pz.bake / TMAX));
    const blink = g === 3 && (tm * 4 | 0) % 2;
    ctx.fillStyle = g < 3 ? '#f0c040' : g === 3 ? (blink ? '#b8ffb0' : '#5ee06a') : '#ff5a3a';
    ctx.fillRect(x, y, p, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + Math.min(17, p), y - 1, 1, 4);
  }
  function drawSteam(ctx, x, y, seed) {
    for (let i = 0; i < 3; i++) {
      const ph = (tm * 0.8 + i * 0.33 + seed * 0.17) % 1;
      const sx = x - 4 + i * 4 + Math.round(Math.sin(tm * 2.3 + i * 1.7 + seed) * 1.5), sy = y - Math.round(ph * 9);
      ctx.fillStyle = `rgba(255,255,255,${(0.55 * (1 - ph)).toFixed(2)})`;
      ctx.fillRect(sx, sy, 1, 1 + (ph > 0.4 ? 1 : 0));
    }
  }
  function drawCandle(ctx, x, y, seed) {
    ctx.fillStyle = '#5a3a14'; ctx.fillRect(x - 2, y - 3, 5, 4);
    ctx.fillStyle = '#d8b060'; ctx.fillRect(x - 1, y - 3, 3, 3);
    ctx.fillStyle = '#2a6a3a'; ctx.fillRect(x, y - 5, 1, 2);
    ctx.fillStyle = '#f6f0e0'; ctx.fillRect(x, y - 8, 1, 3);
    const f = Math.sin(tm * 9 + seed * 2.1) > -0.2;
    ctx.fillStyle = '#ffd860'; ctx.fillRect(x, y - 10, 1, 2);
    ctx.fillStyle = f ? '#fff4c0' : '#ff9a30'; ctx.fillRect(x, y - 9, 1, 1);
  }
  function drawTickets(ctx) {
    customers.filter((k) => k.state === 'sit').slice(0, 5).forEach((k, i) => {
      const x = PASS.x0 + 3 + i * 10, y = 34, left = k.patience / k.pmax;
      ctx.fillStyle = 'rgba(40,30,20,0.25)'; ctx.fillRect(x + 1, y + 1, 9, 11);
      ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, y, 9, 11);
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(x, y + 10, 9, 1);
      ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b'; ctx.fillRect(x, y, 9, 1);
      ctx.fillStyle = '#3e434b'; ctx.fillRect(x + 4, y - 2, 1, 2);
      const m = String(k.wish + 1);
      ctxText(ctx, SMALL, m, x + ((9 - textW(SMALL, m)) >> 1), y + 2, '#b8281e');
      if (k.take) { ctx.fillStyle = '#c89a5a'; ctx.fillRect(x + 2, y + 8, 5, 2); ctx.fillStyle = '#8a6430'; ctx.fillRect(x + 2, y + 9, 5, 1); }
      else { ctx.fillStyle = '#aeb6c2'; ctx.fillRect(x + 2, y + 9, 5, 1); ctx.fillStyle = '#6e7684'; ctx.fillRect(x + 3, y + 8, 3, 1); }
    });
  }
  function drawOrderBubble(ctx, k) {
    const hold = carry || waiter?.item;
    const hot = !!carry && carry.on !== 'spade' && kindOf(carry.pz) === k.wish && (carry.on === 'kartong') === k.take && stageOf(carry.pz) === 3;
    const nudge = hot && (tm * 4 | 0) % 2 ? 1 : 0;
    let ix, iy;
    if (lowRow(k)) { const [bx0, by0] = bubbleRect(k); [ix, iy] = bubbleSide(ctx, bx0 - nudge, by0, 30, 21, hot); }
    else [ix, iy] = bubble(ctx, Math.round(k.x), tipOf(k) - nudge, 30, 21, hot);
    ctx.drawImage(pizzaSprite(perfect(menu[k.wish]), 'B'), ix, iy + 1);
    ctx.drawImage(k.take ? ICON.box : ICON.plate, ix + 20, iy + 6);
    ctxText(ctx, SMALL, String(k.wish + 1), ix + 23, iy, '#b8281e');
    const left = Math.max(0, Math.min(1, k.patience / k.pmax));
    ctx.fillStyle = '#cfc6b2'; ctx.fillRect(ix + 2, iy + 18, 26, 2);
    ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b';
    ctx.fillRect(ix + 2, iy + 18, Math.max(1, Math.round(26 * left)), 2);
    if (k.patience < 9 && Math.sin(tm * 6) > 0) {
      const mx = lowRow(k) ? ix - 4 : ix + 29;
      ctx.fillStyle = '#17151a'; ctx.fillRect(mx, iy - 4, 5, 10);
      ctx.fillStyle = '#d9433b'; ctx.fillRect(mx + 1, iy - 3, 3, 5); ctx.fillRect(mx + 1, iy + 3, 3, 2);
    }
    void hold;
  }
  const carrySprite = (c) => (c.on === 'spade' ? spadeSprite(c.pz, owns('starter')) : c.on === 'tallrik' ? plateSprite(c.pz) : boxSprite(c.mark || '?'));
  function personDrawable(ctx, W, look, carrying, list) {
    const walking = W.path.length > 0 || W.keyMove;
    const frame = carrying ? (walking ? [7, 9, 8, 9][Math.floor(tm * 8.5) % 4] : 9) : walking ? WALK_SEQ[Math.floor(tm * 8.5) % 4] : (Math.sin(tm * 2) > 0.9 ? 4 : 0);
    list.push({ fy: W.py, draw: () => drawPerson(ctx, W.px, W.py, look, W.dir, frame) });
  }
  function drawCarry(ctx, W, item, list) {
    const sp = carrySprite(item), dir = W.dir;
    const ox = dir === 'left' ? -9 : dir === 'right' ? 9 : 0;
    const x = Math.round(W.px) + ox - (sp.width >> 1), y = Math.round(W.py) - 12 - (sp.height - 1);
    list.push({ fy: W.py + (dir === 'up' ? -0.01 : 0.01), draw: () => { ctx.drawImage(sp, x, y); if (item.on !== 'kartong' && item.pz.bake > 0) drawSteam(ctx, x + (sp.width >> 1), y + 2, 1); } });
  }
  const clockText = () => {
    const mins = Math.min(1, tm / DAY_SECONDS) * (CLOSE_H - OPEN_H) * 60;
    const h = OPEN_H + Math.floor(mins / 60), m = Math.floor(mins % 60);
    return `${h}:${String(m).padStart(2, '0')}`;
  };

  // ---------- dagens slut ----------
  function finish() {
    if (finished) return;
    finished = true;
    const row = endDay(s, { ...res, stock });
    G.persist();
    // statistik: första dagen är introduktionen (intro_klar), första dagen med vinst är första vinsten (forsta_vinst)
    if (s.day === 2) { G.st8?.('intro_klar'); G.st8?.('dag_1_klar'); }
    if (row.profit > 0 && !s.wonOnce) { if (s.history.filter((r) => r.profit > 0).length === 1) G.st8?.('forsta_vinst'); s.wonOnce = true; G.persist(); }
    if (row.stars === 5 && s.fiveStarDays === 1) { G.st8?.('fem_stjarnor'); G.happy?.('5stjarnor'); }   // glatt ögonblick: första 5-stjärniga dagen
    G.dayDone?.(row);   // notiserna: dagar i rad, och lov att skicka notiser efter första dagen med vinst (js/notify.js)
    G.goto('evening', { row });
  }

  const api = {
    name: 'day',
    update(dt) {
      pops.update(dt); updParts(dt);
      loop('fras', !closing && oven.some((o) => o) ? 1 : 0);   // ugnen fräser medan något gräddas
      if (closing) {
        doneT += dt;
        for (const k of customers) if (k.state === 'walk' || k.state === 'leave') stepCust(k, dt);
        if (doneT > 2.2) finish();
        return;
      }
      tm += dt;
      if (outOfStockT > 0) outOfStockT -= dt;
      if (tm >= DAY_SECONDS) {
        closing = true;
        // gäster som satt kvar när det stängde räknas för sig – de gick inte hem av sig själva
        for (const k of customers) if (k.state === 'sit' || k.state === 'walk') { res.closed++; leave(k); }
        play('bell');
        return;
      }
      // tangentstyrning
      const kx = (G.keys.right ? 1 : 0) - (G.keys.left ? 1 : 0), ky = (G.keys.down ? 1 : 0) - (G.keys.up ? 1 : 0);
      if (kx || ky) walker.step(kx, ky, dt); else walker.keyMove = false;
      walker.update(dt);
      updWaiter(dt);
      if (workT > 0) workT -= dt;
      if (trashT > 0) trashT -= dt;
      // ugnen gräddar
      for (let i = 0; i < slots; i++) {
        const pz = oven[i];
        if (!pz) continue;
        const a = stageOf(pz);
        pz.bake += dt;
        const b = stageOf(pz);
        if (a < 3 && b === 3) { play('ok'); pops.add(SLOT_X[i], OVEN_POP_Y, t('Klar!'), '#8ee03c'); }
        if (a < 4 && b === 4) { play('burnt'); pops.add(SLOT_X[i], OVEN_POP_Y, t('Bränns!'), '#ff6a6a'); }
        if (slots === 2 && b === 4 && Math.random() < dt * 10) smoke(SLOT_X[i], archTop(SLOT_X[i]) + 1);
      }
      if (slots === 2 && Math.random() < dt * 2.5) parts.push({ k: 'spark', x: OV.cx - 18 + Math.random() * 10, y: 52, vx: Math.random() * 8 - 2, vy: -10 - Math.random() * 6, life: 0.6, age: 0 });
      for (const p of parts) if (p.k === 'spark' && p.y < archTop(Math.round(p.x)) + 1) p.age = p.life;
      // lysröret blinkar (steg 1)
      if (stageN === 1) {
        flickT -= dt;
        if (flickT <= 0) { flick = 0.08 + Math.random() * 0.25; tubeOff = (Math.random() * TUBES.length) | 0; flickT = 2.5 + Math.random() * 6; play('buzz'); }
        if (flick > 0) flick -= dt;
      }
      // nya kunder: tätare mot lunchen, och tätare med bättre meny och större lokal
      custIn -= dt;
      // sista beställningen 20 s före stängning: ingen ny gäst som ändå inte hinner få sin pizza
      if (custIn <= 0 && tm > DAY_SECONDS - LAST_ORDER) custIn = 1e9;
      if (custIn <= 0) {
        const avgStars = menu.reduce((a, m) => a + GROUPS.reduce((b, g) => b + starsFor(m, g.id, m.price) * g.share, 0), 0) / menu.length;
        const busy = Math.sin(Math.min(1, tm / DAY_SECONDS) * Math.PI);   // lunchrusningen mitt på dagen
        custIn = (10.5 - 3.5 * busy + Math.random() * 3) * (1.25 - 0.1 * (avgStars - 3)) * (stageN >= 2 ? 0.82 : 1);
        spawn(false);
      }
      const pf = 1 - friendly * 0.04;
      for (const k of customers) {
        if (k.state === 'walk' || k.state === 'leave') stepCust(k, dt);
        else if (k.state === 'sit') {
          k.patience -= dt * pf;
          if (k.patience <= 0) { leave(k); res.left++; play('sad'); pops.add(k.x, popY(k) + 12, t('Gick hem!'), '#d8d2c0'); }
        } else if (k.state === 'eat') { k.eat -= dt; if (k.eat <= 0) leave(k); }
      }
      customers = customers.filter((k) => k.state !== 'gone');
    },
    move(x, y) { hover = closing ? null : stationAt(x, y); },
    down(x, y) {
      if (closing) return;
      const k = customerAt(x, y);
      if (k) { serveWalk(k); return; }
      const sn = stationAt(x, y);
      if (sn) { doStation(sn); return; }
      if (y > 20) walker.walkTo(x, y);
    },
    key(code) {
      if (closing) return;
      if (code === 'Space' || code === 'KeyE' || code === 'Enter') interactNearest();
    },
    draw(ctx) {
      ctx.drawImage(bg(), 0, 0);
      if (slots === 2) {
        const fl = 0.55 + 0.25 * Math.sin(tm * 7.3) * Math.sin(tm * 3.1) + 0.1 * Math.sin(tm * 17);
        ctx.globalAlpha = Math.max(0, Math.min(1, fl)); ctx.drawImage(glow(), 0, 0); ctx.globalAlpha = 1;
        drawFire(ctx);
        for (let i = 0; i < 2; i++) { if (oven[i]) ctx.drawImage(pizzaSprite(oven[i], 'O'), SLOT_X[i] - 10, SLOT_TOP); drawGauge(ctx, i); }
      } else { drawElInside(ctx); drawGauge(ctx, 0); }
      drawTickets(ctx);
      // pizzor som väntar på passet (servitören tar dem)
      passItems.forEach((it, i) => { if (it) { const sp = carrySprite(it); ctx.drawImage(sp, PASS_SPOTS[i] - (sp.width >> 1), PASS.top - sp.height + 4); } });
      if (trashT > 0) {
        ctx.fillStyle = '#2a2d33'; ctx.fillRect(5, 83, 14, 2);
        ctx.fillStyle = '#8e98a4'; ctx.fillRect(4, 72, 16, 10);
        ctx.fillStyle = '#c4ccd4'; ctx.fillRect(5, 73, 14, 8);
        ctx.fillStyle = '#5a646e'; ctx.fillRect(4, 81, 16, 1);
      }
      const list = [];
      personDrawable(ctx, walker, BAKER_LOOK, !!carry || workT > 0, list);
      if (carry) drawCarry(ctx, walker, carry, list);
      if (waiter) { personDrawable(ctx, waiter.w, waiter.look, !!waiter.item, list); if (waiter.item) drawCarry(ctx, waiter.w, waiter.item, list); }
      list.push({ fy: ISL.base, draw: () => {
        ctx.drawImage(benchImg(), 0, 0);
        if (bench) { const sp = pizzaSprite(bench, 'L'); ctx.drawImage(sp, WS.x - (sp.width >> 1), WS.y - 7); }
        // lagret syns på bänkfronten: siffran under varje back, rött kryss när det är slut
        for (const b of BINS) {
          const n = stock[b.id], col = n <= 0 ? '#ff6a6a' : n < 4 ? '#ffd23f' : '#e8dcc0';
          const sN = String(Math.min(99, n)), w = textW(SMALL, sN);
          ctx.fillStyle = 'rgba(20,12,10,.55)'; ctx.fillRect(b.x - (w >> 1) - 1, ISL.front + 2, w + 2, 7);
          ctxText(ctx, SMALL, sN, b.x - (w >> 1), ISL.front + 3, col);
          if (n <= 0) { ctx.fillStyle = 'rgba(200,40,40,.85)'; for (let d = 0; d < 7; d++) { ctx.fillRect(b.x - 3 + d, 111 + d, 1, 1); ctx.fillRect(b.x + 3 - d, 111 + d, 1, 1); } }
        }
      } });
      const D = decor();
      list.push({ fy: SIGN.y, draw: () => ctx.drawImage(D.sign, D.signAt[0], D.signAt[1]) });
      for (const e of D.extra) list.push({ fy: e.fy, draw: () => ctx.drawImage(e.img, e.at[0], e.at[1]) });
      for (const tb of tables) {
        const k = customers.find((c) => c.table === tb);
        list.push({ fy: tb.sy - 0.5, draw: () => ctx.drawImage(chairImg(), tb.sx - 8, tb.sy - 24) });
        list.push({ fy: tb.y, draw: () => {
          const ti = tableImg(); ctx.drawImage(ti, tb.x, tb.y - ti.height);
          if (stageN >= 2) drawCandle(ctx, tb.x + 20, tb.y - 13, tb.x);
          if (k && k.state === 'eat') { const sp = tablePlate(k.served, k.eat < 2); ctx.drawImage(sp, tb.x + 10 - (sp.width >> 1), tb.y - 20); if (k.eat > 3) drawSteam(ctx, tb.x + 10, tb.y - 20, tb.x); }
        } });
      }
      for (const k of customers) list.push({ fy: k.y, draw: () => {
        const moving = k.state === 'walk' || k.state === 'leave';
        const withBox = !!k.box && k.state === 'leave';
        const frame = withBox ? [7, 9, 8, 9][Math.floor(tm * 8.5 + k.id * 0.37) % 4] : moving ? WALK_SEQ[Math.floor(tm * 8.5 + k.id * 0.37) % 4] : k.take ? (Math.sin(tm * 1.7 + k.id) > 0.93 ? 4 : 0) : k.state === 'eat' ? 6 : 5;
        const box = withBox && (() => { const sp = boxSprite(k.box); ctx.drawImage(sp, Math.round(k.x) - (sp.width >> 1) + (k.dir === 'right' ? 6 : k.dir === 'left' ? -6 : 0), Math.round(k.y) - 12 - (sp.height - 1)); });
        if (box && k.dir === 'up') box();
        drawPerson(ctx, k.x, k.y, k.look, moving ? k.dir : 'down', frame);
        if (box && k.dir !== 'up') box();
      } });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
      drawParts(ctx);
      for (const k of customers) if (k.state === 'sit') drawOrderBubble(ctx, k);
      // lysrören: tända (med ett blink då och då) – steg 1
      if (stageN === 1) {
        TUBES.forEach((tb, i) => {
          const off = flick > 0 && i === tubeOff;
          ctx.fillStyle = off ? '#8a9098' : '#f4fbff'; ctx.fillRect(tb.x + 2, 22, tb.w - 4, 2);
          if (!off) { ctx.fillStyle = 'rgba(230,245,255,.10)'; ctx.fillRect(tb.x - 6, 25, tb.w + 12, 6); }
        });
        if (flick > 0) { ctx.fillStyle = 'rgba(16,20,40,.16)'; ctx.fillRect(0, 18, FW, FH - 18); }
      }
      if (hover && !closing) {
        const w = textW(SMALL, hover.name) + 4;
        const hx = hover.k === 'bin' ? hover.bin.x : hover.k === 'bank' ? WS.x : hover.k === 'ugn' ? SLOT_X[hover.slot] : hover.k === 'tallrik' ? PASS.plates : hover.k === 'kartong' ? PASS.boxes : 14;
        const hy = hover.k === 'bin' || hover.k === 'bank' ? 99 : hover.k === 'ugn' ? 28 : hover.k === 'sopor' ? 74 : 52;
        const x0 = Math.max(1, Math.min(FW - w - 1, Math.round(hx - w / 2)));
        ctx.fillStyle = 'rgba(23,21,26,0.88)'; ctx.fillRect(x0, hy, w, 9);
        ctxText(ctx, SMALL, hover.name, x0 + 2, hy + 2, '#ffd23f');
      }
      pops.draw(ctx);
      if (tm < 9 && !closing) {
        const s2 = t('Deg, sås, ost, pålägg - in i ugnen - tallrik eller kartong!'), w = textW(SMALL, s2) + 8;
        ctx.globalAlpha = tm > 8 ? 9 - tm : 1;
        ctx.fillStyle = 'rgba(23,21,26,0.88)'; ctx.fillRect((FW - w) >> 1, 160, w, 10);
        ctxText(ctx, SMALL, s2, ((FW - w) >> 1) + 4, 163, '#ffd23f');
        ctx.globalAlpha = 1;
      }
      drawHud(ctx, s, { clock: clockText() });
      // tidsremsan under remsan
      const f = Math.min(1, tm / DAY_SECONDS);
      ctx.fillStyle = '#3a2a20'; ctx.fillRect(0, 18, FW, 1);
      ctx.fillStyle = f > 0.85 ? '#ff6a4a' : '#ffd23f'; ctx.fillRect(0, 18, Math.round(FW * f), 1);
      if (closing) {
        ctx.fillStyle = 'rgba(23,21,26,0.55)'; ctx.fillRect(0, 19, FW, FH - 19);
        const s3 = t('Stängt!'), w = textW(BIG, s3, 3);
        ctx.fillStyle = '#17151a'; ctx.fillRect((FW >> 1) - (w >> 1) - 8, 84, w + 16, 37);
        ctx.fillStyle = '#c9323a'; ctx.fillRect((FW >> 1) - (w >> 1) - 6, 86, w + 12, 33);
        ctxText(ctx, BIG, s3, (FW >> 1) - (w >> 1), 92, '#fff4c0', 3);
        txt(ctx, t('Gäster {0} · Nöjda {1} · Kassa +{2}', res.guests, res.happy, kr(res.revenue + res.tips)), FW >> 1, 126, '#fff4c0', { align: 'center', shadow: '#17151a' });
      }
    },
    _debug: null,
  };
  function stepCust(k, dt) {
    const sp = (k.state === 'walk' ? 36 : 42) * dt, wp = k.path[0];
    if (wp) {
      const dx = wp[0] - k.x, dy = wp[1] - k.y, d = Math.hypot(dx, dy);
      k.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      if (d <= sp) { k.x = wp[0]; k.y = wp[1]; k.path.shift(); if (!k.path.length) { if (k.state === 'walk') { k.state = 'sit'; k.dir = 'down'; } else k.state = 'gone'; } }
      else { k.x += dx / d * sp; k.y += dy / d * sp; }
    } else k.state = k.state === 'walk' ? 'sit' : 'gone';
  }

  // ---------- för testerna (tools/play-test.mjs, tools/shot.mjs) ----------
  api._debug = {
    res, stock,
    time: () => tm,
    setTime(v) { tm = v; },
    calm() { custIn = 1e9; },
    forceCustomer(wish = 0, takeAway = false) { const k = spawn(true, wish, takeAway); return k ? { id: k.id, wish: k.wish, take: k.take } : null; },
    customers: () => customers.map((k) => ({ id: k.id, wish: k.wish, take: k.take, state: k.state, x: Math.round(k.x), y: Math.round(k.y), group: k.group, patience: +k.patience.toFixed(1) })),
    recipe: (i) => ({ ...menu[i] }),
    spot(id) {
      if (id === 'ugn') return slots === 1 ? [132, 58] : [SLOT_X[0], 56];
      if (id === 'ugn1') return slots === 1 ? [132, 58] : [SLOT_X[1] + 6, 56];
      if (id === 'bank') return [WS.x, WS.y];
      if (id === 'tallrik') return [PASS.plates, 66];
      if (id === 'kartong') return [PASS.boxes, 66];
      if (id === 'sopor') return [11, 90];
      const b = binById(id); return b ? [b.x, 116] : null;
    },
    servePointOf(id) { const k = customers.find((c) => c.id === id); return k ? servePoint(k) : null; },
    customerSpot(id) { const k = customers.find((c) => c.id === id); return k ? [Math.round(k.x), Math.round(k.y) - 20] : null; },
    idle: () => walker.path.length === 0,
    bench: () => (bench ? { sauce: bench.sauce, cheese: bench.cheese, tops: [...bench.tops] } : null),
    carrying: () => (carry ? { kind: kindOf(carry.pz), on: carry.on, stage: stageOf(carry.pz) } : null),
    oven: () => oven.map((pz) => (pz ? { kind: kindOf(pz), bake: +pz.bake.toFixed(2), stage: stageOf(pz), okT: +pz.okT.toFixed(2), burnT: +pz.burnT.toFixed(2) } : null)),
    // ställ en pizza i ugnen direkt (skärmbilderna): recept i menyn, sekunder i ugnen
    forceOven(i = 0, bake = 6) { const r = menu[i]; oven[0] = { sauce: r.sauce, cheese: r.cheese, tops: [...r.tops], bake, okT: 4.2, burnT: 8.4 }; },
    forceBench(i = 0, nTops = 99) { const r = menu[i]; bench = { sauce: r.sauce, cheese: r.cheese, tops: r.tops.slice(0, nTops), bake: 0 }; },
    forceCarry(i = 0, on = 'tallrik') { const r = menu[i]; carry = { pz: { ...perfect(r), bake: 6, st: undefined, okT: 4, burnT: 9 }, on, mark: i + 1 }; },
    place(x, y, dir = 'down') { walker.stop(); walker.px = x; walker.py = y; walker.dir = dir; },
    finishNow() { tm = DAY_SECONDS; },
    waiter: () => (waiter ? { st: waiter.st, x: Math.round(waiter.w.px), y: Math.round(waiter.w.py), item: !!waiter.item } : null),
    passItems: () => passItems.map((p) => (p ? kindOf(p.pz) : null)),
  };
  spawn(true);   // en gäst sitter redan och väntar när dagen börjar
  return api;
}
