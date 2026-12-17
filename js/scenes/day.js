// DAGEN: lunchrusningen (~3 min). Du steker själv – biff på hällen → vänd när första sidan är gyllene → av när
// andra sidan är gyllene → på brödet → ost, sås, grönsaker → toppbrödet → bricka (äter här) eller påse (ta med),
// med pommes ur värmelådan om gästen vill ha. Kunderna beställer från din meny, betalar menypriset (+ pommes) och
// ger dricks för snabb och perfekt mat. Råvarorna tas från lagret.
// Motorn (kunderna, gången, bubblorna, kassören, dagens slut) kommer från Pixel Pizza; köket är nytt.
import { drawPerson, makeLook, FIRST_NAMES } from '../core/people.js';
import { SMALL, BIG, ctxText, textW, css, hash } from '../core/floor-pix.js';
import { createWalker, makePops, WALK_SEQ } from '../walker.js';
import {
  burgerSprite, perfect, pattyTop, basketSprite, friesBox, traySprite, bagSprite, tableTray, ICON, bubble, bubbleSide,
  sideState, pattyQuality, ingIcon,
} from '../burger-art.js';
import {
  FW, FH, WALL_B, MENU, menuH, menuIndexAt, GRS, GR_TOP, GR_FRONT, FRS, FRS_EXTRA, FR_OIL, FR_RAIL, WARM, PASS, ISL, WS, STAND_Y, BINS, AISLE_Y, TABLES_ALL, TAKE, SIGN, LANE, DRIVE, carSprite,
  paintRoom, paintBench, setBench, paintTable, paintChair, paintDecor, lampGlow, drawLights, railY,
} from '../room.js';
import { regnDag, makeRegn, drawWet, drawSay, regnRad, paintWetSign } from '../regn.js';
import { ING, GROUPS, GROUP, DAY_SECONDS, OPEN_H, CLOSE_H, MAX_TOPS, recipeKey, needsOf } from '../data.js';
import { stageOf as stageInfo, endDay, seedRng, benchIds, kitchenFx, decorLook, decorPatience } from '../state.js';
import { starsFor } from '../taste.js';
import { owns } from '../kop.js';
import { drawHud } from '../hud.js';
import { play as playRaw, loop, music, crowdLevel, isMuted, setMuted, isMusicOff, setMusicOff } from '../sound.js';
import { t, kr } from '../i18n.js';
import { ui, txt, btn, dim, chalkboard, wrap, fit, ICONS, GOLD, CHALK, CHALK_DIM } from '../ui.js';
import { DEMO_KOD } from '../config.js';
import { utmaningEfterDag } from '../handelse.js';
import { questsFor, questText, questProgress, questsEnd } from '../uppdrag.js';

const BUBBLE_W = 32, BUBBLE_H = 23, SIDE_BUBBLE_Y = 30;
const LAST_ORDER = 20;   // sekunder före stängning då dörren slutar släppa in nya gäster
const PATTY_Y = 80;      // biffarnas mitt på hällen
const FRY_OK = 5, FRY_BURN = 12;

export const COOK_LOOK = (() => {
  const L = makeLook(seedRng(5151));
  return { ...L, kid: false, top: 'tee', shirt: '#f4f1ea', accent: '#d8392c', hat: 'cap', cap: '#d8392c', glasses: false, bag: null, phones: false, beard: false, build: 5, apron: true, pants: '#2b3440', shoes: '#1c1c1c' };
})();
export function cashierLook(seed) {
  const L = makeLook(seedRng(seed));
  return { ...L, kid: false, top: 'stripes', shirt: '#d8392c', accent: '#f4f1ea', hat: 'cap', cap: '#3aa8a0', bag: null, phones: false, apron: false, pants: '#2b2b30' };
}
// kocken: vit rock, vit mössa och förkläde, egen hudton och frisyr ur fröet
export function chefLook(seed) {
  const L = makeLook(seedRng(seed));
  return { ...L, kid: false, top: 'tee', shirt: '#f4f1ea', accent: '#d8d2c4', hat: 'bucket', cap: '#f4f1ea', bag: null, phones: false, apron: true, pants: '#3a3a44', glasses: false };
}
export const nameOf = (ix) => FIRST_NAMES[ix % FIRST_NAMES.length];

export function makeDay(G, opts = {}) {
  music('dag');
  // besok = vi är hos en vän (flerspelarsidan): värdens sparfil, ingen egen simulering, inget sparas
  const besok = opts.besok || null;
  // demo = demovännen (js/config.js DEMO_KOD): en lokal värddag på en låtsas-sparfil, värden är en bot
  const demo = opts.demo || null, gast = besok || demo;
  const s = besok ? besok.init.save : demo ? demo.save : G.save, st = stageInfo(s), stageN = s.stage;
  // TILLSAMMANS: ljud och puffar skickas vidare till besökarna (net.on när någon är inne)
  const net = { on: false, ev: [] };
  const play = (n, o) => { playRaw(n, o); if (net.on) net.ev.push(['s', n, o || 0]); };
  const menu = s.menu.map((p, i) => ({ ...p, i, key: recipeKey(p) }));
  const stock = { ...s.stock };
  const BI = benchIds(s.menu);
  setBench(BI.left, BI.right);
  const res = { guests: 0, happy: 0, left: 0, wrong: 0, closed: 0, revenue: 0, tips: 0, used: 0, fries: 0, take: 0, burnt: 0 };
  const tables = TABLES_ALL.slice(0, st.tables);
  const DECO = decorLook(s), DECO_PAT = decorPatience(s);   // inredningen: växter, neon, blommor (+ guld) ger längre tålamod (s6)
  const KF = kitchenFx(s);   // köket: snabbare häll, större fritös, värmelampa, kassaapparat (rapporten 17 dec, s2)
  const WARM_MAX = KF.warmMax, FRY_BATCH = KF.fryBatch;
  const DRV = !!st.drive;
  // milkshakemaskinen (rapporten 17 dec, s4): från Hörndinern, på golvet vid pelaren. Tryck = gör en milkshake (3,5 s),
  // tryck med brickan/påsen = ställ en färdig på den. Högst två färdiga åt gången.
  const HAS_SHAKE = stageN >= 2, SHAKE = { x: 274, y0: 80, y1: 107, stand: [255, 104] }, SHAKE_T = 3.5, SHAKE_PRICE = 25;
  const shake = { t: -1, ready: 0 };
  // dagens uppdrag (rapporten 17 dec, s3): kort i början av dagen, i pausen, och en puff när ett mål blir klart
  const QUESTS = gast || demo || besok ? [] : questsFor(s);
  const questDone = new Set(), qDay = s.day;
  // Specialgäster (rapporten 17 dec, s5): från dag 3 kommer ibland matkritikern, bussen med sex hantverkare eller
  // barnkalaset, mitt på dagen. Kritikern betalar dubbelt om allt är rätt, annars en stjärna mindre för dagen.
  let special;   // läggs ut vid första bildrutan (DAY_LEN finns först längre ner)
  const makeSpecial = () => {
    if (gast || s.day < 3) return null;
    const r = seedRng((s.seed || 1) * 13 + s.day * 104729), x = r();
    const kind = x < 0.3 ? 'critic' : x < 0.5 ? 'bus' : x < 0.7 ? 'party' : null;
    return kind ? { kind, at: DAY_LEN * (0.3 + r() * 0.3), done: false, queue: 0, nextT: 0 } : null;
  };
  function startSpecial() {
    special.done = true;
    if (special.kind === 'critic') { const k = spawn(false, undefined, false, undefined, { critic: true }); if (k) { pops.add(FW >> 1, 118, t('Matkritikern är här!'), '#ffd23f', true); play('bell'); } else special.done = false; }
    else if (special.kind === 'bus') { special.queue = 6; pops.add(FW >> 1, 118, t('En buss med hantverkare!'), '#ffd23f', true); play('buzz'); }
    else { special.queue = 4; pops.add(FW >> 1, 118, t('Barnkalas!'), '#ffd23f', true); play('fanfare'); }
  }
  // uppdragsremsan: i början av dagen (6 s) och i pausen
  function drawQuests(ctx, y, alpha = 1) {
    if (!QUESTS.length) return;
    ctx.globalAlpha = alpha;
    const w = 126, x0 = (FW - w * 3 - 4) >> 1;
    ctx.fillStyle = '#1e1418'; ctx.fillRect(x0 - 2, y - 11, w * 3 + 8, 33);
    ctx.fillStyle = '#3a2a24'; ctx.fillRect(x0 - 1, y - 10, w * 3 + 6, 31);
    txt(ctx, t('Dagens uppdrag'), x0 + 2, y - 8, GOLD);
    txt(ctx, '+' + kr(QUESTS[0].kr) + ' ' + t('per uppdrag'), x0 + w * 3 + 2, y - 8, '#c8f0a8', { align: 'right' });
    QUESTS.forEach((x, i) => {
      const xx = x0 + 2 + i * (w + 1), pr = questProgress(x, res), done = questDone.has(x.id) || pr.done;
      ctx.fillStyle = done ? '#2f6a3a' : '#4a3a30'; ctx.fillRect(xx, y, w - 2, 19);
      ctx.fillStyle = '#1e1418'; ctx.fillRect(xx + 2, y + 3, 7, 7); ctx.fillStyle = done ? '#8ee03c' : '#d8d0c0'; ctx.fillRect(xx + 3, y + 4, 5, 5);
      if (done) { ctx.fillStyle = '#1d5a2c'; ctx.fillRect(xx + 4, y + 6, 1, 1); ctx.fillRect(xx + 5, y + 7, 1, 1); ctx.fillRect(xx + 6, y + 5, 1, 2); }
      txt(ctx, fit(questText(x), w - 16), xx + 12, y + 3, done ? '#c8f0a8' : CHALK);
      if (pr.live && !done) { ctx.fillStyle = '#2a1c1e'; ctx.fillRect(xx + 12, y + 12, w - 18, 3); ctx.fillStyle = '#ffd23f'; ctx.fillRect(xx + 12, y + 12, Math.round((w - 18) * pr.p), 3); }
    });
    ctx.globalAlpha = 1;
  }   // drive-in: take-away-gästerna kommer med bil (rapporten 17 dec, s1)
  const GR = GRS[Math.min(GRS.length, stageN) - 1], FR = (KF.extraBasket ? FRS_EXTRA : FRS)[Math.min(FRS.length, stageN) - 1];
  const SLOT_X = GR.slots.slice(0, st.grill), BASK_X = FR.baskets.slice(0, st.fry + (KF.extraBasket || 0));   // Guldköket: en korg till
  let walker = createWalker({ top: 96, bottom: FH - 5, spawn: [WS.x, STAND_Y] });   // let: withB() byter in en väns kock
  const obstacles = [
    [2, 84, 21, 97], [GR.x0 - 2, 84, GR.x1 + 2, 95], [FR.x0 - 1, 84, FR.x1 + 1, 95], [WARM.x0, 84, WARM.x1, 95], [PASS.x0, 84, PASS.x1, 93],
    [ISL.x0, ISL.front + 1, ISL.x1, ISL.base],
    ...tables.map((tb) => [tb.x - 2, tb.y > AISLE_Y ? tb.y - 16 : WALL_B, tb.x + 26, tb.y + 1]),
    ...(DRV ? [[LANE.x0 - 9, LANE.top - 16, LANE.x0, FH], [LANE.x0, LANE.top + 1, FW, FH]] : [[SIGN.x - 12, SIGN.y - 5, SIGN.x + 12, SIGN.y + 1]]),
    ...tables.filter((tb) => tb.y > AISLE_Y).map((tb) => [tb.x - BUBBLE_W - 4, AISLE_Y, tb.x - 1, FH]),
    ...(DRV ? [] : TAKE.map((sp) => [sp.x - BUBBLE_W - 10, AISLE_Y + 12, sp.x - 7, FH])),
  ];
  if (HAS_SHAKE) obstacles.push([SHAKE.x - 12, 79, SHAKE.x + 13, SHAKE.y1 + 1]);
  if (stageN === 1) obstacles.push([0, ISL.base, 262, FH], [287, 80, 291, 94], [367, 80, 371, 94]);   // vagnens kaross och skyltstolparna
  walker.setObstacles(obstacles);
  const pops = makePops();
  { const add = pops.add; pops.add = (x, y, tx, c) => { add(x, y, tx, c); if (net.on) net.ev.push(['p', Math.round(x), Math.round(y), String(tx), c]); }; }
  let customers = [], tm = 0, seq = 0, custIn = 2.5, carry = null, board = null, parts = [];
  const grill = new Array(SLOT_X.length).fill(null);
  const baskets = BASK_X.map(() => ({ down: false, t: 0, n: 0 }));
  let warm = 0;
  let workT = 0, trashT = 0, hover = null, closing = false, doneT = 0, finished = false, outOfStockT = 0;
  // pausen (rapporten 17 dec, u1): ⏸ uppe till vänster stoppar klockan och gästernas tålamod. Kassan räknar upp när
  // gästen betalar (a1): mynten flyger från gästen till kassan, och «I dag +…» står under den.
  let paused = false, homeAsk = false, hoverT = 0, bank = 0, cashShown = s.cash;
  const coins = [], COIN_TO = [366, 6];
  const fly = (x, y, amt) => { if (!gast && amt > 0) coins.push({ x0: x, y0: y, t: 0, amt }); };
  const onVis = () => { if (document.hidden && !closing && !gast && !card) paused = true; };
  document.addEventListener('visibilitychange', onVis);
  const cache = {};
  // regndag (js/regn.js, Carl 16 dec): blöt bakgrund, regn ute och i fönstren, blöta gäster som skakar av sig och pratar om regnet.
  // Hos en vän (besok) kommer gästerna från värden, så där regnar det inte.
  const regn = !besok && regnDag(s), R = regn ? makeRegn(stageN) : null;
  let regnT = 5;
  const say = (k, kind) => { k.say = { s: regnRad(kind), t: 2.8 }; };
  const bg = () => (cache.bg ||= paintRoom(stageN, s.menu, { regn, decor: DECO, extraBasket: !!KF.extraBasket }));
  const benchImg = () => (cache.bench ||= paintBench(stageN));
  const tableImg = () => (cache.table ||= paintTable(stageN, DECO));
  const chairImg = () => (cache.chair ||= paintChair(stageN));
  const redChair = () => (cache.chairRed ||= (() => {
    const src = chairImg(), c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(226,52,44,0.62)'; g.fillRect(0, 0, c.width, c.height);
    return c;
  })());
  const decor = () => (cache.decor ||= paintDecor(stageN));
  const flags = (s.flags ||= {});
  // guiden första dagen (som Pixel Pizza 0.2.1): tre gäster, en per burgare på menyn; den andra tar med, den tredje vill ha pommes.
  // Klockan står still och gästerna väntar tills guiden är klar. Receptkortet visas först och öppnas sedan från menytavlan.
  const tutQ = s.day === 1 && !s.guideDone && !G.noGuide && !gast ? menu.slice(0, 3).map((m, i) => ({ wish: i, take: i === 1, fries: i === 2 })) : [];
  let tut = tutQ.length > 0, tutNext = 0, tutServed = 0, tutT = 0;
  let card = tut ? { sel: 0, intro: true } : null;
  const guideOn = () => !gast && (tut || (s.guide ?? s.day <= 3));
  // första dagen 2 minuter i stället för 3, med lugnare gäster (rapporten 17 dec, del 15/m11)
  const DAY_LEN = s.day === 1 && !gast ? 120 : DAY_SECONDS, CALM = s.day === 1 && !gast ? 1.3 : 1;
  const dayT = () => tm - tutT;          // dagens klocka (står still under guiden); tm driver animationerna
  const once = (k, ev) => { if (!flags[k]) { flags[k] = 1; G.st8?.(ev); } };

  // ---------- personalen: servitören (passet → gästen) och kocken (hällen + frityren) ----------
  const staff = s.staff.find((e) => e.role === 'servitor' || e.role === 'kassor');
  const chef = s.staff.find((e) => e.role === 'kock');
  const PASS_SPOTS = [PASS.x0 + 14, PASS.x0 + 38];
  const passItems = [null, null];     // packade beställningar som väntar på servitören
  let waiter = null, cook = null;
  if (staff) {
    const W = createWalker({ top: 96, bottom: FH - 5, spawn: [258, 100], speed: 46 + staff.speed * 6 });
    W.setObstacles(obstacles);
    waiter = { w: W, look: cashierLook(staff.lookSeed), name: nameOf(staff.nameIx), st: 'idle', item: null, target: null };
  }
  if (chef) {
    const W = createWalker({ top: 96, bottom: FH - 5, spawn: [FR.x0 + 8, 97], speed: 40 + chef.speed * 6 });
    W.setObstacles(obstacles);
    cook = { w: W, look: chefLook(chef.lookSeed), name: nameOf(chef.nameIx), busy: false, workT: 0 };
  }
  const friendly = staff ? staff.friendly : 0;

  // ---------- menyn och lagret ----------
  const kindOf = (b) => (b ? menu.findIndex((m) => m.key === recipeKey(b)) : -1);
  function reserved() {
    const R = {};
    for (const k of customers) if (k.state === 'walk' || k.state === 'sit') { for (const id of needsOf(menu[k.wish])) R[id] = (R[id] || 0) + 1; }
    return R;
  }
  const cookable = (r, R = {}) => needsOf(r).every((id) => stock[id] > (R[id] || 0));
  function take(id, n = 1) {
    if (stock[id] < n) return false;
    stock[id] -= n; res.used += ING[id].cost * n;
    return true;
  }
  const friesLeft = () => stock.potatis + warm + baskets.reduce((a, b) => a + (b.down ? b.n : 0), 0);

  // ---------- kunder ----------
  const freeTables = () => tables.filter((tb) => !customers.some((k) => k.table === tb));
  // drive-in: en bil i taget vid högtalaren (plats 1); den kör fram till luckan (plats 0) när den är ledig
  const freeSpots = () => (DRV ? (customers.some((k) => k.car && k.spot === 1 && k.state !== 'leave') ? [] : [1])
    : [0, 1].filter((i) => !customers.some((k) => k.take && k.spot === i)));
  function walkPath(k) {
    if (k.car) return [[DRIVE[k.spot].x, LANE.y]];
    if (k.take) { const sp = TAKE[k.spot]; return [[sp.x, AISLE_Y], [sp.x, sp.y]]; }
    return [[k.table.x - 10, AISLE_Y], [k.table.x - 10, k.table.sy], [k.table.sx, k.table.sy]];
  }
  function leavePath(k) {
    if (k.car) return [[LANE.x0 - 40, LANE.y]];   // kör ut till vänster, bakom pelaren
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
    if (gid === 'hantverkare') return { ...L, kid: false, hat: Math.random() < 0.55 ? 'hardhat' : 'cap', cap: '#f0b429', top: Math.random() < 0.5 ? 'jacket' : 'tee', shirt: Math.random() < 0.5 ? '#f08a2a' : '#46a35a', pants: '#2d3a5c', build: 6, bag: null, phones: false };
    if (gid === 'studenter') return { ...L, kid: false, bag: 'backpack', phones: Math.random() < 0.4 };
    return { ...L, kid: false };
  }
  // Kunden väljer burgare från menyn, viktat efter betyget för sin grupp (stjärnor²)
  function chooseBurger(gid) {
    const R = reserved();
    const ok = menu.filter((m) => cookable(m, R));
    if (!ok.length) return -1;
    const w = ok.map((m) => starsFor(m, gid, m.price) ** 2);
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ok.length; i++) { r -= w[i]; if (r <= 0) return ok[i].i; }
    return ok[ok.length - 1].i;
  }
  // pommes till? Gärnare om de är billiga. Inga pommes kvar i lagret = ingen beställer.
  function wantsFries(gid) {
    if (friesLeft() <= customers.filter((k) => k.fries && (k.state === 'walk' || k.state === 'sit')).length) return false;
    const pf = Math.max(0.2, Math.min(1.3, 1.3 - (s.fries - 15) / 30));
    return Math.random() < GROUP[gid].fries * pf;
  }
  function spawn(now = false, wish, takeAway, fries, opt = {}) {
    const tbs = freeTables(), sps = freeSpots();
    if (!tbs.length && !sps.length) return null;
    const group = opt.group || pickGroup();
    const kind = wish ?? chooseBurger(group);
    if (kind < 0) { if (outOfStockT <= 0) { pops.add(300, 150, t('Slut i lagret!'), '#ff6a6a'); outOfStockT = 12; } return null; }
    let tk = takeAway ?? (sps.length > 0 && (!tbs.length || Math.random() < (DRV ? 0.45 : 0.36)));
    if (tk && !sps.length) tk = false;
    if (!tk && !tbs.length) tk = true;
    const pat = (tk ? 52 : 58) + (st.patience || 0) + DECO_PAT - 6 * Math.min(1, dayT() / DAY_LEN);
    const k = { look: lookFor(group), group, take: tk, wish: kind, fries: fries ?? wantsFries(group), drink: HAS_SHAKE && !gast && wish == null && Math.random() < (group === 'barn' ? 0.5 : 0.28), patience: pat, pmax: pat, eat: 0, id: seq++, dir: 'left', state: 'walk', x: FW + 12, y: AISLE_Y };
    if (tk) k.spot = sps[(Math.random() * sps.length) | 0]; else k.table = tbs[(Math.random() * tbs.length) | 0];
    if (tk && DRV) { k.car = true; k.x = FW + 22; k.y = LANE.y; }
    if (opt.critic) { k.critic = true; k.look = { ...k.look, kid: false, hat: 'cap', cap: '#2a1c1e', top: 'jacket', shirt: '#5a3a6a', bag: null }; }
    if (opt.party) { k.party = true; k.fries = true; }
    if (opt.patience) { k.patience += opt.patience; k.pmax += opt.patience; }
    k.path = walkPath(k);
    if (now) { const [x, y] = k.path[k.path.length - 1]; k.x = x; k.y = y; k.path = []; k.state = k.car ? 'order' : 'sit'; k.dir = k.car ? 'left' : 'down'; }
    if (regn && !k.car) { k.wet = 1; k.shakeAt = !now; }   // blöt; skakar av sig innanför dörren
    customers.push(k);
    if (!now) play(k.car ? 'buzz' : 'door');
    return k;
  }
  // gästen som tröttnar: stampar, åskmoln och ledsen min, stolen blinkar rött, stort «Gick!» (rapporten 17 dec, del 18 och 27)
  function leaveAngry(k) {
    if (k.critic) { res.critic = -1; pops.add(k.x, popY(k) - 12, t('Kritikern skriver ner dig: -1 stjärna'), '#ff8a7a', true); }
    leave(k); k.angry = 2.6; if (!k.car) { k.stomp = 0.7; k.dir = 'down'; }
    if (k.table) k.table.red = 1.8;
    res.left++; play('sad');
    pops.add(k.x, popY(k) + 8, t('Gick!'), '#ff8a7a', true);
  }
  const leave = (k) => { k.state = 'leave'; k.path = leavePath(k); if (regn && !closing && Math.random() < 0.45) say(k, 'ut'); };
  const lowRow = (k) => !k.car && (k.take || k.table.y > AISLE_Y);
  const tipOf = (k) => Math.round(k.y) - (k.car ? 19 : k.take ? 40 : 36);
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
      if (k.car) return Math.abs(x - k.x) <= 17 && y >= k.y - 18 && y <= k.y + 3;
      if (Math.abs(x - k.x) <= 8 && y >= k.y - 39 && y <= k.y + 3) return true;
      return !k.take && x >= k.table.x - 2 && x <= k.table.x + 26 && y >= k.table.y - 20 && y <= k.table.y + 2;
    });
  }
  const servePoint = (k) => (k.car ? [k.x - 22, LANE.top - 2] : k.take ? [k.x + 16, k.y] : [k.table.x + 31, k.table.y + 1]);

  // ---------- hjälpare ----------
  function hint(s2, x, y) { pops.add(x, y, s2, '#ffd23f'); play('click'); }
  function puff(x, y, cols, n = 10, spread = 12) {
    for (let i = 0; i < n; i++) parts.push({ k: 'puff', x: x + (Math.random() * 2 - 1) * spread, y: y + (Math.random() * 2 - 1) * 3, vx: (Math.random() * 2 - 1) * 10, vy: -4 - Math.random() * 8, life: 0.5 + Math.random() * 0.3, age: 0, c: cols[i % cols.length] });
  }
  const smoke = (x, y) => parts.push({ k: 'smoke', x: x + Math.random() * 8 - 4, y, vx: Math.random() * 6 - 3, vy: -10 - Math.random() * 6, life: 1.6, age: 0 });
  const steam = (x, y) => parts.push({ k: 'steam', x: x + Math.random() * 10 - 5, y, vx: Math.random() * 4 - 2, vy: -8 - Math.random() * 5, life: 0.9, age: 0 });
  const spit = (x, y) => parts.push({ k: 'spit', x: x + Math.random() * 12 - 6, y, vx: Math.random() * 16 - 8, vy: -14 - Math.random() * 10, life: 0.35, age: 0 });
  function updParts(dt) {
    for (const p of parts) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'puff' || p.k === 'spit') p.vy += 40 * dt; }
    parts = parts.filter((p) => p.age < p.life);
  }
  function drawParts(ctx) {
    for (const p of parts) {
      const q = p.age / p.life;
      if (p.k === 'puff') { ctx.globalAlpha = Math.max(0, 1 - q); ctx.fillStyle = css(p.c); ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); ctx.globalAlpha = 1; }
      else if (p.k === 'smoke') {
        const sz = q < 0.35 ? 2 : 3;
        ctx.fillStyle = `rgba(${q < 0.3 ? '70,64,62' : '150,146,144'},${(0.85 * (1 - q)).toFixed(2)})`;
        ctx.fillRect(Math.round(p.x) - (sz >> 1), Math.round(p.y), sz, sz - 1);
      } else if (p.k === 'steam') {
        ctx.fillStyle = `rgba(255,255,255,${(0.5 * (1 - q)).toFixed(2)})`; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 2);
      } else if (p.k === 'spit') { ctx.fillStyle = q < 0.5 ? '#fff2b0' : '#f0b040'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    }
  }

  // ---------- stationerna ----------
  const work = () => { workT = 0.3; };
  const binById = (id) => BINS.find((b) => b.id === id);
  const binName = (id) => t(ING[id].name);
  const firstFree = () => grill.findIndex((g) => !g);
  const slotOk = (r) => { const lo = r[0], hi = r[1]; return lo + Math.random() * (hi - lo); };
  // en rå biff från backen till hällen
  function putOnGrill(id, slot, byCook = false) {
    const i = slot !== undefined && !grill[slot] ? slot : firstFree();
    if (i < 0) { hint(t('Stekhällen är full'), SLOT_X[0], 66); return false; }
    if (!take(id)) { hint(t('Slut på {0}!', binName(id).toLowerCase()), SLOT_X[i], 66); play('tom'); return false; }
    const okA = slotOk(st.ok), okB = slotOk(st.ok);
    grill[i] = { id, side: 'a', ta: 0, tb: 0, okA, burnA: okA + st.burn, okB, burnB: okB + st.burn, a: null, b: null };
    play('pattyon'); if (!byCook) work();
    for (let n = 0; n < 6; n++) spit(SLOT_X[i], PATTY_Y - 2);
    once('biff', 'forsta_biff');
    return true;
  }
  // biffen att steka nu: den som den äldsta väntande gästen behöver och som inte redan ligger på hällen
  function pattyNeeded() {
    const onGrill = grill.filter(Boolean).map((g) => g.id).concat(board?.patty && board.hasPatty ? [board.patty] : []);
    const waiting = customers.filter((k) => k.state === 'sit' || k.state === 'walk').sort((a, b) => a.patience - b.patience);
    for (const k of waiting) {
      const id = menu[k.wish].patty, j = onGrill.indexOf(id);
      if (j >= 0) onGrill.splice(j, 1); else if (stock[id] > 0) return id;
    }
    const firstBin = BINS.find((b) => ING[b.id].kind === 'biff' && stock[b.id] > 0);
    return firstBin ? firstBin.id : null;
  }
  function actBin(id) {
    const b = binById(id), kind = ING[id].kind;
    if (kind === 'biff') { putOnGrill(id); return; }
    if (kind === 'brod') {
      if (board) { hint(t('Det ligger redan ett bröd'), WS.x, 98); return; }
      if (!take(id)) { hint(t('Slut på {0}!', binName(id).toLowerCase()), b.x, 98); play('tom'); return; }
      board = { bun: id, patty: null, hasPatty: false, pq: null, cheese: null, sauce: null, tops: [], closed: false };
      work(); play('bun'); puff(WS.x, WS.y - 1, [0xf6e2b8, 0xe8c080], 6, 8);
      return;
    }
    if (!board) { hint(t('Lägg ett bröd först'), b.x, 98); return; }
    if (kind === 'sas' && board.sauce) { hint(t('Det finns redan sås'), WS.x, 98); return; }
    if (kind === 'ost' && board.cheese) { hint(t('Det finns redan ost'), WS.x, 98); return; }
    if (kind === 'top') {
      if (board.tops.includes(id)) { hint(t('{0} finns redan', binName(id)), WS.x, 98); return; }
      if (board.tops.length >= MAX_TOPS) { hint(t('Högst {0} pålägg', MAX_TOPS), WS.x, 98); return; }
    }
    if (!take(id)) { hint(t('Slut på {0}!', binName(id).toLowerCase()), b.x, 98); play('tom'); return; }
    if (kind === 'sas') board.sauce = id; else if (kind === 'ost') board.cheese = id; else board.tops.push(id);
    pops.add(WS.x, 96, '+' + binName(id), '#f4f1ea');
    work(); play(kind === 'sas' ? 'sauce' : kind === 'ost' ? 'cheese' : 'veg');
  }
  // Brädan: färdig burgare (bröd + biff) → toppbrödet på och upp i handen
  function actBoard() {
    if (!carry && board) {
      if (!board.hasPatty) { hint(t('Biffen saknas'), WS.x, 96); return; }
      board.closed = true;
      carry = { k: 'burger', b: board, on: null, fries: false };
      board = null; work(); play('bun');
      return;
    }
    if (carry && carry.k === 'patty') { pattyToBoard(); return; }
    if (!carry && !board) { hint(t('Lägg ett bröd först'), WS.x, 96); return; }
    hint(t('Händerna är fulla'), WS.x, 96);
  }
  function pattyToBoard() {
    if (!board) { hint(t('Lägg ett bröd på brädan först'), WS.x, 96); return false; }
    if (board.hasPatty) { hint(t('Brädan har redan en biff'), WS.x, 96); return false; }
    board.patty = carry.id; board.pq = carry.pq; board.hasPatty = true; carry = null; work(); play('click');
    return true;
  }
  // Hällen: vänd (första trycket), ta av (andra trycket)
  function actGrill(i) {
    walker.dir = 'up';
    const g = grill[i];
    if (!g) {
      if (carry) { hint(t('Händerna är fulla'), SLOT_X[i], 66); return; }
      const id = pattyNeeded();
      if (!id) { hint(t('Slut på biffar!'), SLOT_X[i], 66); play('tom'); return; }
      putOnGrill(id, i); return;
    }
    if (g.side === 'a' && sideState(g.ta, g.okA, g.burnA) === 3 && !carry) {   // bränd redan på första sidan: av hällen, för att slängas (rapporten 17 dec, a2)
      carry = { k: 'patty', id: g.id, pq: { a: 3, b: 3 } }; grill[i] = null; play('pattyoff'); work();
      pops.add(SLOT_X[i], 66, t('Bränd! Släng den'), '#ff6a6a');
      return;
    }
    if (g.side === 'a') {
      g.a = sideState(g.ta, g.okA, g.burnA); g.side = 'b';
      play('flip'); work();
      pops.add(SLOT_X[i], 66, g.a === 2 ? t('Gyllene!') : g.a === 3 ? t('Bränd!') : t('Rå!'), g.a === 2 ? '#8ee03c' : '#ffd23f');
      for (let n = 0; n < 5; n++) spit(SLOT_X[i], PATTY_Y - 2);
      return;
    }
    if (carry) { hint(t('Händerna är fulla'), SLOT_X[i], 66); return; }
    g.b = sideState(g.tb, g.okB, g.burnB);
    carry = { k: 'patty', id: g.id, pq: { a: g.a, b: g.b } };
    grill[i] = null; play('pattyoff'); work();
    const q = pattyQuality(carry.pq);
    pops.add(SLOT_X[i], 66, q === 2 ? t('Perfekt!') : q === 3 ? t('Bränd!') : t('Rå!'), q === 2 ? '#8ee03c' : '#ff9a6a');
    if (q === 2) once('biff_perfekt', 'forsta_perfekta_biff');
  }
  // Frityren: sänk en korg (fyra portioner), lyft när den är gyllene → värmelådan
  function actFryer(i) { walker.dir = 'up'; actFryerBy(i, true); }
  function actFryerBy(i, me) {
    const B = baskets[i];
    if (!B.down) {
      if (warm >= WARM_MAX) { hint(t('Värmelådan är full'), BASK_X[i], 60); return; }
      const n = Math.min(FRY_BATCH, stock.potatis, WARM_MAX - warm);
      if (n <= 0) { hint(t('Slut på pommes!'), BASK_X[i], 60); play('tom'); return; }
      take('potatis', n);
      B.down = true; B.t = 0; B.n = n; B.cd = undefined; play('fryin'); if (me) work();
      return;
    }
    const q = sideState(B.t, FRY_OK, FRY_BURN);
    B.down = false; play('fryout'); if (me) work();
    if (q === 2) { warm += B.n; pops.add(BASK_X[i], 60, t('+{0} pommes', B.n), '#8ee03c'); once('pommes', 'forsta_pommes'); }
    else { pops.add(BASK_X[i], 60, q === 3 ? t('Brända pommes!') : t('Bleka pommes!'), '#ff9a6a'); trashT = 0.6; play('trash'); }
    B.n = 0; B.t = 0;
  }
  function actWarm() {
    walker.dir = 'up';
    if (!carry || carry.k !== 'burger') { hint(warm ? t('Ta burgaren först') : t('Fritera pommes först'), (WARM.x0 + WARM.x1) >> 1, 60); return; }
    if (carry.fries) { hint(t('Pommes finns redan'), (WARM.x0 + WARM.x1) >> 1, 60); return; }
    if (warm <= 0) { hint(t('Värmelådan är tom'), (WARM.x0 + WARM.x1) >> 1, 60); play('tom'); return; }
    warm--; carry.fries = true; play('click'); work();
  }
  function actShake() {
    walker.dir = 'right';
    if (carry && carry.k === 'burger' && carry.on) {
      if (carry.drink) { hint(t('Milkshake finns redan'), SHAKE.x, SHAKE.y0 - 6); return; }
      if (shake.ready <= 0) { hint(shake.t >= 0 ? t('Vänta, milkshaken mixas') : t('Gör en milkshake först'), SHAKE.x, SHAKE.y0 - 6); return; }
      shake.ready--; carry.drink = true; play('click'); work(); return;
    }
    if (carry) { hint(t('Händerna är fulla'), SHAKE.x, SHAKE.y0 - 6); return; }
    if (shake.t >= 0) { hint(t('Vänta, milkshaken mixas'), SHAKE.x, SHAKE.y0 - 6); return; }
    if (shake.ready >= 2) { hint(t('Två milkshakes står klara'), SHAKE.x, SHAKE.y0 - 6); return; }
    shake.t = 0; play('fryin'); work();
  }
  function drawShake(ctx) {
    const x0 = SHAKE.x - 11, OUT = '#2a1c1e';
    ctx.fillStyle = 'rgba(30,20,24,.3)'; ctx.fillRect(x0, SHAKE.y1, 24, 2);
    // disken: krom ovanpå, röd front
    ctx.fillStyle = OUT; ctx.fillRect(x0 - 1, 95, 25, 13);
    ctx.fillStyle = '#e8eef2'; ctx.fillRect(x0, 96, 23, 1); ctx.fillStyle = '#c4ccd4'; ctx.fillRect(x0, 97, 23, 1);
    ctx.fillStyle = '#d8392c'; ctx.fillRect(x0, 98, 23, 9); ctx.fillStyle = '#f06a5a'; ctx.fillRect(x0, 98, 1, 9); ctx.fillStyle = '#b82820'; ctx.fillRect(x0 + 22, 98, 1, 9);
    ctx.fillStyle = '#fff8ec'; ctx.fillRect(x0 + 3, 101, 17, 1);
    // maskinen
    const mx = SHAKE.x - 6;
    ctx.fillStyle = OUT; ctx.fillRect(mx - 1, 79, 14, 17);
    ctx.fillStyle = '#f28ab8'; ctx.fillRect(mx, 80, 12, 3); ctx.fillStyle = '#ffb8d8'; ctx.fillRect(mx, 80, 12, 1);
    ctx.fillStyle = '#c4ccd4'; ctx.fillRect(mx, 83, 12, 12); ctx.fillStyle = '#e8eef2'; ctx.fillRect(mx, 83, 2, 12); ctx.fillStyle = '#8e98a4'; ctx.fillRect(mx + 10, 83, 2, 12);
    ctx.fillStyle = '#5a6068'; ctx.fillRect(mx + 3, 88, 6, 6);   // facket där bägaren står
    const spin = shake.t >= 0 ? (tm * 20 | 0) % 2 : 0;
    ctx.fillStyle = '#8e98a4'; ctx.fillRect(mx + 5 + spin, 84, 2, 6);
    const cup = (cx, cy, fill = 1) => {
      ctx.fillStyle = OUT; ctx.fillRect(cx - 1, cy - 1, 6, 8);
      ctx.fillStyle = '#fff8ec'; ctx.fillRect(cx, cy, 4, 6);
      const h = Math.round(5 * fill); ctx.fillStyle = '#f28ab8'; ctx.fillRect(cx, cy + 6 - h, 4, h);
      if (fill >= 1) { ctx.fillStyle = '#fff8ec'; ctx.fillRect(cx + 1, cy - 2, 2, 1); ctx.fillStyle = '#d8392c'; ctx.fillRect(cx + 2, cy - 4, 1, 2); }   // grädde och sugrör
    };
    if (shake.t >= 0) cup(mx + 4, 88, Math.min(1, shake.t / SHAKE_T));
    if (shake.ready >= 1) cup(x0 + 1, 89);
    if (shake.ready >= 2) cup(x0 + 18, 89);
    if (shake.t >= 0) { const w = 20, f = Math.min(1, shake.t / SHAKE_T); ctx.fillStyle = OUT; ctx.fillRect(SHAKE.x - 11, 73, w + 2, 4); ctx.fillStyle = '#5a4a40'; ctx.fillRect(SHAKE.x - 10, 74, w, 2); ctx.fillStyle = '#f28ab8'; ctx.fillRect(SHAKE.x - 10, 74, Math.round(w * f), 2); }
  }
  function actVessel(kind) {
    walker.dir = 'up';
    const x = kind === 'bricka' ? PASS.trays : PASS.paper;
    if (!carry) {
      const i = passItems.findIndex((p) => p);
      if (i >= 0) { carry = passItems[i]; passItems[i] = null; play('click'); return; }
      hint(t('Gör en burgare först'), x, 50); return;
    }
    if (carry.k !== 'burger') { hint(t('Biffen ska på brödet'), x, 50); return; }
    if (carry.on) { if (!toPass()) hint(t('Den är redan packad'), x, 50); return; }
    carry.on = kind; carry.mark = kindOf(carry.b) + 1 || '?'; work(); play(kind === 'pase' ? 'wrap' : 'tray');
    toPass();
  }
  // med kassör: den packade beställningen ställs på passet och klockan plingar
  function toPass() {
    if (!waiter || !carry || !carry.on) return false;
    const i = passItems.findIndex((p) => !p);
    if (i < 0) return false;
    passItems[i] = carry; carry = null; play('bell');
    pops.add(PASS_SPOTS[i], 58, t('Plock!'), '#8ee03c');
    return true;
  }
  function actTrash() {
    if (carry) { carry = null; trashT = 0.6; play('trash'); pops.add(14, 72, t('Slängd'), '#d8d2c0'); return; }
    if (board) { board = null; trashT = 0.6; play('trash'); pops.add(14, 72, t('Brädan tömd'), '#d8d2c0'); return; }
    hint(t('Inget att slänga'), 12, 72);
  }
  function stationAt(x, y) {
    if (y >= 40 && y < 97) {
      for (let i = 0; i < SLOT_X.length; i++) if (Math.abs(x - SLOT_X[i]) <= Math.max(10, (GR.x1 - GR.x0) / SLOT_X.length / 2) && x >= GR.x0 - 2 && x < GR.x1 + 2) return { k: 'grill', slot: i, name: grill[i] ? (grill[i].parked ? t('Ta biffen') : grill[i].side === 'a' ? t('Vänd biffen') : t('Ta av biffen')) : t('Stekhällen') };
      for (let i = 0; i < BASK_X.length; i++) if (Math.abs(x - BASK_X[i]) <= (BASK_X.length > 2 ? 7 : BASK_X.length > 1 ? 11 : 17) && x >= FR.x0 - 2 && x < FR.x1 + 2) return { k: 'fry', slot: i, name: baskets[i].down ? t('Lyft korgen') : t('Frityren') };
      if (x >= WARM.x0 && x < WARM.x1) return { k: 'warm', name: t('Pommes ({0})', warm) };
      if (x >= PASS.x0 && x < PASS.x1 && y >= 40) return x < PASS.x0 + 26 ? { k: 'bricka', name: t('Brickor') } : { k: 'pase', name: t('Påsar') };
    }
    if (y >= 78 && y < 99 && x >= 1 && x < 23) return { k: 'sopor', name: t('Soptunnan') };
    if (HAS_SHAKE && y >= SHAKE.y0 - 4 && y < SHAKE.y1 + 2 && x >= SHAKE.x - 12 && x < SHAKE.x + 13) return { k: 'shake', name: shake.t >= 0 ? t('Milkshaken mixas') : shake.ready ? t('Milkshake ({0})', shake.ready) : t('Milkshakemaskinen') };
    if (y >= 100 && y < ISL.base + 1 && x >= ISL.x0 && x < ISL.x1) {
      if (Math.abs(x - WS.x) <= 12) return { k: 'bank', name: board ? t('Burgaren') : t('Skärbrädan') };
      let best = null, bd = 99;
      for (const b of BINS) { const d = Math.abs(b.x - x); if (d <= (b.sp || 12) / 2 + 1 && d < bd) { best = b; bd = d; } }
      if (best) return { k: 'bin', bin: best, name: `${binName(best.id)} (${stock[best.id]})` };
    }
    return null;
  }
  const standX = (b) => Math.max(b.x - 6, Math.min(b.x + 6, Math.round((b.x + WS.x) / 2)));
  const GRILL_Y = 97;
  const SIDE = 10;   // kocken står bredvid biffen och korgen, inte framför (rapporten 17 dec, u2/a3)
  function doStation(sn) {
    if (sn.k === 'grill') {
      const g = grill[sn.slot];
      if (g && g.side === 'b' && !carry && board && !board.hasPatty) {   // av hällen och rakt på brödet
        walker.walkTo(SLOT_X[sn.slot] + SIDE, GRILL_Y, () => { actGrill(sn.slot); if (carry?.k === 'patty') walker.walkTo(WS.x, STAND_Y, () => { if (carry?.k === 'patty') pattyToBoard(); }); });
        return;
      }
      if (g && g.side === 'b' && !carry && (!board || board.hasPatty)) { hint(board ? t('Brädan har redan en biff') : t('Lägg ett bröd på brädan först'), SLOT_X[sn.slot], 66); return; }
      walker.walkTo(SLOT_X[sn.slot] + SIDE, GRILL_Y, () => actGrill(sn.slot));
    } else if (sn.k === 'fry') walker.walkTo(BASK_X[sn.slot] + SIDE, GRILL_Y, () => actFryer(sn.slot));
    else if (sn.k === 'warm') {
      if (!carry && board?.hasPatty) {   // färdig burgare på brädan: ta den, sedan pommes
        walker.walkTo(WS.x, STAND_Y, () => { if (carry || !board) return; actBoard(); walker.walkTo((WARM.x0 + WARM.x1) >> 1, GRILL_Y, actWarm); });
        return;
      }
      walker.walkTo((WARM.x0 + WARM.x1) >> 1, GRILL_Y, actWarm);
    } else if (sn.k === 'bricka' || sn.k === 'pase') {
      const x = sn.k === 'bricka' ? PASS.trays : PASS.paper;
      if (!carry && board?.hasPatty) {
        walker.walkTo(WS.x, STAND_Y, () => { if (carry || !board) return; actBoard(); walker.walkTo(x, GRILL_Y, () => actVessel(sn.k)); });
        return;
      }
      walker.walkTo(x, GRILL_Y, () => actVessel(sn.k));
    } else if (sn.k === 'sopor') walker.walkTo(26, 100, actTrash);
    else if (sn.k === 'shake') {
      if (!carry && board?.hasPatty) {   // färdig burgare på brädan: ta den, sedan milkshaken
        walker.walkTo(WS.x, STAND_Y, () => { if (carry || !board) return; actBoard(); walker.walkTo(SHAKE.stand[0], SHAKE.stand[1], actShake); });
        return;
      }
      walker.walkTo(SHAKE.stand[0], SHAKE.stand[1], actShake);
    }
    else if (sn.k === 'bank') walker.walkTo(WS.x, STAND_Y, actBoard);
    else if (sn.k === 'bin') {
      if (ING[sn.bin.id].kind === 'biff') {   // biff ur backen och direkt till hällen
        if (carry) { hint(t('Händerna är fulla'), sn.bin.x, 98); return; }
        const i = firstFree();
        if (i < 0) { hint(t('Stekhällen är full'), sn.bin.x, 98); return; }
        walker.walkTo(standX(sn.bin), STAND_Y, () => {
          if (stock[sn.bin.id] <= 0) { hint(t('Slut på {0}!', binName(sn.bin.id).toLowerCase()), sn.bin.x, 98); play('tom'); return; }
          const j = firstFree(); if (j < 0) return;
          carry = { k: 'raw', id: sn.bin.id }; play('click');
          walker.walkTo(SLOT_X[j] + SIDE, GRILL_Y, () => { if (carry?.k !== 'raw') return; const id = carry.id; carry = null; putOnGrill(id, j); });
        });
        return;
      }
      walker.walkTo(standX(sn.bin), STAND_Y, () => actBin(sn.bin.id));
    }
  }
  // tangenten E/mellanslag: närmaste station eller kund inom räckhåll
  function interactNearest() {
    const px = walker.px, py = walker.py, cands = [];
    for (const k of customers) if (k.state === 'sit') { const [sx, sy] = servePoint(k); cands.push([Math.hypot(sx - px, sy - py), () => serveWalk(k)]); }
    SLOT_X.forEach((x, i) => cands.push([Math.hypot(x - px, GRILL_Y - py), () => doStation({ k: 'grill', slot: i })]));
    BASK_X.forEach((x, i) => cands.push([Math.hypot(x - px, GRILL_Y - py), () => doStation({ k: 'fry', slot: i })]));
    cands.push([Math.hypot(((WARM.x0 + WARM.x1) >> 1) - px, GRILL_Y - py), () => doStation({ k: 'warm' })]);
    cands.push([Math.hypot(PASS.trays - px, GRILL_Y - py), () => doStation({ k: 'bricka' })]);
    cands.push([Math.hypot(PASS.paper - px, GRILL_Y - py), () => doStation({ k: 'pase' })]);
    cands.push([Math.hypot(26 - px, 100 - py), () => doStation({ k: 'sopor' })]);
    if (HAS_SHAKE) cands.push([Math.hypot(SHAKE.stand[0] - px, SHAKE.stand[1] - py), () => doStation({ k: 'shake' })]);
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
    if (!carry || carry.k !== 'burger') { hint(t('Gör burgaren först'), k.x, popY(k)); return; }
    if (!carry.on) { hint(k.take ? t('I en påse först') : t('På en bricka först'), k.x, popY(k)); return; }
    serveTo(k, carry, false);
    carry = null;
  }
  // Domen: rätt burgare, perfekt stekt och rätt pommes = nöjd gäst, full betalning (+ dricks om snabbt och rätt
  // förpackning). Rå eller bränd biff = halva priset. Fel burgare = ingen betalning. Saknas pommesen betalar gästen
  // bara burgaren och blir inte nöjd; pommes som ingen bad om bjuder du på.
  function serveTo(k, item, byWaiter) {
    const b = item.b, kind = kindOf(b), q = pattyQuality(b.pq), m = menu[k.wish];
    if (kind !== k.wish) {
      res.wrong++; k.patience = Math.max(3, k.patience - 8);
      // visa vad som var fel: det som fattades och det som inte skulle vara med, överstruket (rapporten 17 dec, del 17)
      { const want = needsOf(m), got = [b.bun, b.hasPatty !== false ? b.patty : null, b.cheese, b.sauce, ...(b.tops || [])].filter(Boolean);
        k.wrongShow = { miss: want.filter((id) => !got.includes(id)), extra: got.filter((id) => !want.includes(id)), t: 3 }; }
      play('fel'); play('sad', { delay: 0.15 }); pops.add(k.x, popY(k), t('Fel burgare!'), '#ff6a6a');
      if (k.critic) { res.critic = -1; pops.add(k.x, popY(k) - 12, t('Kritikern skriver ner dig: -1 stjärna'), '#ff8a7a', true); }
      return false;
    }
    const boxOk = (item.on === 'pase') === k.take;
    let pay = m.price, tip = 0, happy = true, msg = null;
    if (q !== 2) { happy = false; pay = Math.round(pay / 2); msg = q === 3 ? t('Bränd biff! Halva priset') : t('Rå biff! Halva priset'); }
    if (k.fries && !item.fries) { happy = false; msg = msg || t('Var är pommesen?'); }
    else if (k.fries && item.fries) { pay += s.fries; res.fries++; }
    if (k.drink && !item.drink) { happy = false; msg = msg || t('Var är milkshaken?'); }
    else if (k.drink && item.drink) { pay += SHAKE_PRICE; res.shakes = (res.shakes || 0) + 1; }
    if (happy && !boxOk) { pay = Math.round(pay * 0.8); msg = k.take ? t('I en påse, tack! -20%') : t('På en bricka, tack! -20%'); }
    else if (happy) {
      const frac = Math.max(0, k.patience / k.pmax);
      tip = Math.max(2, Math.round(m.price * (0.06 + 0.16 * frac + (byWaiter ? friendly * 0.02 : 0)) * KF.tipMul));
    }
    if (k.critic) {
      if (happy) { pay *= 2; res.critic = 1; setTimeout(() => pops.add(k.x, popY(k) - 10, t('Kritikern älskar det! +1 stjärna'), '#8ee03c', true), 400); }
      else { res.critic = -1; setTimeout(() => pops.add(k.x, popY(k) - 10, t('Kritikern skriver ner dig: -1 stjärna'), '#ff8a7a', true), 400); }
    }
    res.guests++; res.revenue += pay; res.tips += tip;
    if (tut && k.tut) { tutServed++; if (tutServed >= tutQ.length) endTut(false); else tutNext = 2.2; }
    if (happy) res.happy++;
    if (k.take) res.take++;
    play('cash'); if (happy) play('happy', { delay: 0.35 });
    pops.add(k.x, popY(k), (happy ? t('Tack!') + ' ' : '') + '+' + kr(pay), happy ? '#8ee03c' : '#ffd23f');
    fly(k.x, popY(k), pay);
    if (tip) { const tx = k.x, ty = popY(k) + 10; setTimeout(() => { pops.add(tx, ty, t('+{0} dricks', tip), '#ffd23f'); play('coin'); fly(tx, ty, tip); }, 250); }
    if (msg) pops.add(k.x, popY(k) + 10, msg, '#ffb0a0');
    if (k.take) { k.bag = [item.mark || k.wish + 1, !!item.fries]; leave(k); } else { k.state = 'eat'; k.eat = 5; k.served = b; k.servedFries = !!item.fries; }
    return true;
  }

  // ---------- kassörens arbete ----------
  function updWaiter(dt) {
    if (!waiter) return;
    const W = waiter.w;
    W.update(dt);
    if (W.path.length) return;
    if (waiter.st === 'idle') {
      for (let i = 0; i < 2; i++) {
        const it = passItems[i];
        if (!it) continue;
        const k = matchFor(it);
        if (k) { waiter.st = 'fetch'; waiter.target = k; W.walkTo(PASS_SPOTS[i], GRILL_Y, () => pickUp(i)); return; }
      }
      if (Math.hypot(W.px - 258, W.py - 100) > 3) W.walkTo(258, 100);
    }
  }
  function matchFor(it) {
    const kind = kindOf(it.b), sitting = customers.filter((k) => k.state === 'sit' && k.wish === kind && !k.claimed);
    return sitting.find((k) => k.take === (it.on === 'pase') && k.fries === !!it.fries && !!k.drink === !!it.drink) || sitting.find((k) => k.fries === !!it.fries) || sitting[0];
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
    const k2 = matchFor(it);
    if (k2) { k2.claimed = true; waiter.target = k2; const [sx, sy] = servePoint(k2); waiter.w.walkTo(sx, sy, () => deliver()); return; }
    const free = passItems.findIndex((p) => !p);
    waiter.st = 'back';
    waiter.w.walkTo(PASS_SPOTS[Math.max(0, free)], GRILL_Y, () => { const f = passItems.findIndex((p) => !p); if (f >= 0) passItems[f] = waiter.item; waiter.item = null; waiter.st = 'idle'; });
  }

  // ---------- kockens arbete ----------
  // Kocken vänder när sidan är gyllene och ställer den färdiga biffen åt sidan på hällen (parked: den steker inte
  // längre), så att du bara behöver ta den till brödet. Hen lägger på nya biffar efter vad de väntande gästerna
  // behöver och friterar pommes när värmelådan börjar ta slut. Reaktionen hänger på snabbhet och noggrannhet.
  const cookDelay = () => 0.25 + (5 - chef.speed) * 0.12 + Math.random() * (5 - chef.friendly) * 0.12;
  function cookWants() {
    // biffar som behövs men inte redan steker, ligger klara, ligger på brädan eller bärs
    const have = grill.filter(Boolean).map((g) => g.id);
    if (board?.hasPatty) have.push(board.patty);
    if (carry?.k === 'patty' || carry?.k === 'raw') have.push(carry.id);
    const waiting = customers.filter((k) => (k.state === 'sit' || k.state === 'walk') && !k.claimed).sort((a, b) => a.patience - b.patience);
    for (const k of waiting) {
      const id = menu[k.wish].patty, j = have.indexOf(id);
      if (j >= 0) have.splice(j, 1); else if (stock[id] > 0) return id;
    }
    return null;
  }
  function friesWanted() {
    const want = customers.filter((k) => (k.state === 'sit' || k.state === 'walk') && k.fries).length;
    const coming = warm + baskets.reduce((a, b) => a + (b.down ? b.n : 0), 0);
    return stock.potatis > 0 && warm < WARM_MAX && (coming < want || warm < 2);
  }
  function cookTask() {
    for (let i = 0; i < grill.length; i++) {
      const g = grill[i];
      if (!g || g.parked) continue;
      if (g.side === 'a' && g.ta >= g.okA + (g.cd ??= cookDelay())) return { x: SLOT_X[i], go: () => cookFlip(i) };
      if (g.side === 'b' && g.tb >= g.okB + (g.cd2 ??= cookDelay())) return { x: SLOT_X[i], go: () => cookPark(i) };
    }
    for (let i = 0; i < baskets.length; i++) {
      const B = baskets[i];
      if (B.down && B.t >= FRY_OK + (B.cd ??= cookDelay())) return { x: BASK_X[i], go: () => { if (baskets[i].down && sideState(baskets[i].t, FRY_OK, FRY_BURN) === 2) { baskets[i].cd = undefined; cookWork(); actFryerBy(i, false); } } };
    }
    const free = firstFree(), id = free >= 0 ? cookWants() : null;
    if (id) return { x: SLOT_X[free], go: () => { const j = firstFree(); if (j >= 0 && stock[id] > 0) { cookWork(); putOnGrill(id, j, true); } } };
    const bi = baskets.findIndex((B) => !B.down);
    if (bi >= 0 && friesWanted()) return { x: BASK_X[bi], go: () => { if (!baskets[bi].down && friesWanted()) { cookWork(); actFryerBy(bi, false); } } };
    return null;
  }
  const cookWork = () => { cook.workT = 0.3; };
  function cookFlip(i) {
    const g = grill[i];
    if (!g || g.side !== 'a' || g.parked) return;
    g.a = sideState(g.ta, g.okA, g.burnA); g.side = 'b';
    play('flip'); cookWork();
    for (let n = 0; n < 5; n++) spit(SLOT_X[i], PATTY_Y - 2);
  }
  function cookPark(i) {
    const g = grill[i];
    if (!g || g.side !== 'b' || g.parked) return;
    g.parked = true; cookWork(); play('pattyoff');
    pops.add(SLOT_X[i], 66, t('Klar!'), '#8ee03c');
  }
  function updCook(dt) {
    if (!cook) return;
    const W = cook.w;
    W.update(dt);
    if (cook.workT > 0) cook.workT -= dt;
    if (W.path.length || cook.busy) return;
    const task = cookTask();
    if (!task) { const hx = (BASK_X[0] ?? FR.x0 + 8) + SIDE; if (Math.abs(W.px - hx) > 3 || Math.abs(W.py - GRILL_Y) > 3) W.walkTo(hx, GRILL_Y); return; }
    cook.busy = true;
    W.walkTo(task.x + SIDE, GRILL_Y, () => { cook.busy = false; W.dir = 'up'; task.go(); });
  }

  // ---------- rita ----------
  // mätaren under en biff/korg: gult = för tidigt, grönt = gyllene, rött = bränt
  // mätarna ritas efter personerna, så kocken aldrig skymmer dem (rapporten 17 dec, a3)
  const gaugeQ = [];
  function gauge(ctx, cx, y, tNow, ok, burn) { gaugeQ.push([cx, y, tNow, ok, burn, y === GAUGE_Y || cx < GR.x1 + 2 && cx > GR.x0 - 2 ? GW_G : GW_F]); }
  function flushGauges(ctx) { for (const a of gaugeQ) gaugeNow(ctx, ...a); gaugeQ.length = 0; }
  // mätaren: dubbelt så stor som förut (rapporten 17 dec, a3), så bred som stationerna tillåter
  const gwOf = (A) => (A.length > 1 ? Math.min(34, A[1] - A[0] - 4) : 28), GW_G = gwOf(SLOT_X), GW_F = gwOf(BASK_X);
  function gaugeNow(ctx, cx, y, tNow, ok, burn, W2 = 18) {
    const x = cx - (W2 >> 1), TMAX = burn + 2;
    ctx.fillStyle = '#1e1418'; ctx.fillRect(x - 1, y - 1, W2 + 2, 6);
    const okW = Math.round(W2 * ok / TMAX), bW = Math.round(W2 * burn / TMAX);
    ctx.fillStyle = '#5a4a24'; ctx.fillRect(x, y, okW, 4);
    ctx.fillStyle = '#28502c'; ctx.fillRect(x + okW, y, bW - okW, 4);
    ctx.fillStyle = '#5a2620'; ctx.fillRect(x + bW, y, W2 - bW, 4);
    const g = sideState(tNow, ok, burn), p = Math.min(W2, Math.round(W2 * tNow / TMAX));
    const blink = g === 2 && (tm * 4 | 0) % 2;
    ctx.fillStyle = g < 2 ? '#f0c040' : g === 2 ? (blink ? '#b8ffb0' : '#5ee06a') : '#ff5a3a';
    ctx.fillRect(x, y, p, 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + Math.min(W2 - 1, p), y - 1, 1, 6);
  }
  const GAUGE_Y = PATTY_Y - 11;   // ovanför biffen
  // bränd biff: mörknar i tre steg och får små lågor (rapporten 17 dec, a2)
  function burnFx(ctx, x, over) {
    const step = over < 1.5 ? 1 : over < 3 ? 2 : 3;
    ctx.fillStyle = 'rgba(20,10,8,' + (0.25 + 0.2 * step) + ')'; ctx.fillRect(x - 6, PATTY_Y - 2, 12, 4); ctx.fillRect(x - 5, PATTY_Y - 3, 10, 6);
    for (let n = 0; n < step + 1; n++) {
      const fx = x - 5 + ((hash(n, (tm * 9) | 0, 7) * 10) | 0), fh = 2 + ((hash(n, (tm * 12) | 0, 3) * 3) | 0);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(fx, PATTY_Y - 3 - fh, 1, fh);
      ctx.fillStyle = '#ff5a3a'; ctx.fillRect(fx, PATTY_Y - 3 - fh, 1, 1);
    }
  }
  function drawGrill(ctx) {
    SLOT_X.forEach((x, i) => {
      const g = grill[i];
      if (!g) { gauge(ctx, x, GR_FRONT + 3, 0, 1, 2); return; }
      const down = g.side === 'a' ? sideState(g.ta, g.okA, g.burnA) : sideState(g.tb, g.okB, g.burnB);
      const up = g.side === 'a' ? 0 : g.a;
      const sp = pattyTop(g.id, up, down);
      ctx.drawImage(sp, x - (sp.width >> 1), PATTY_Y - (sp.height >> 1));
      if (g.parked) {   // kocken har ställt den åt sidan: grön bock i stället för mätare
        ctx.fillStyle = '#1e1418'; ctx.fillRect(x - 4, GR_FRONT + 2, 9, 6);
        ctx.fillStyle = '#5ee06a'; ctx.fillRect(x - 2, GR_FRONT + 5, 1, 1); ctx.fillRect(x - 1, GR_FRONT + 6, 1, 1); ctx.fillRect(x, GR_FRONT + 5, 1, 1); ctx.fillRect(x + 1, GR_FRONT + 4, 1, 1); ctx.fillRect(x + 2, GR_FRONT + 3, 1, 1);
        return;
      }
      if (g.side === 'b' && (tm * 3 + i) % 2 < 1) { ctx.fillStyle = '#ffe07a'; ctx.fillRect(x - 1, PATTY_Y - 8, 2, 1); }   // vänd-markering
      if (down === 3) burnFx(ctx, x, (g.side === 'a' ? g.ta - g.burnA : g.tb - g.burnB));
      if (g.side === 'a') gauge(ctx, x, GAUGE_Y, g.ta, g.okA, g.burnA); else gauge(ctx, x, GAUGE_Y, g.tb, g.okB, g.burnB);
    });
  }
  function drawFryer(ctx) {
    BASK_X.forEach((x, i) => {
      const B = baskets[i];
      if (B.down) {
        // korgen nere i oljan: handtaget syns och oljan bubblar
        ctx.fillStyle = '#2a2a30'; ctx.fillRect(x + 4, FR_OIL - 3, 6, 1);
        ctx.fillStyle = '#c8302a'; ctx.fillRect(x + 9, FR_OIL - 4, 2, 2);
        for (let n = 0; n < 5; n++) {
          const bx = x - 7 + ((hash(n, i, 3) * 14) | 0), ph = (tm * 3 + n * 0.37) % 1;
          ctx.fillStyle = ph < 0.5 ? '#fff4c0' : '#e8c060';
          ctx.fillRect(bx, FR_OIL + 1 + ((ph * 3) | 0), 1, 1);
        }
        gauge(ctx, x, GR_FRONT + 3, B.t, FRY_OK, FRY_BURN);
      } else {
        const sp = basketSprite(-1);
        ctx.drawImage(sp, x - 7, FR_RAIL + 1);
        gauge(ctx, x, GR_FRONT + 3, 0, 1, 2);
      }
    });
  }
  function drawWarm(ctx) {
    for (let i = 0; i < warm; i++) {
      const row = Math.min(2, i >> 2), col = i % 4, sp = friesBox(true);
      ctx.drawImage(sp, WARM.x0 + 1 + col * 5 - (row ? 2 : 0), WARM.tray - sp.height + 2 - row * 4);
    }
  }
  function drawTickets(ctx) {
    customers.filter((k) => k.state === 'sit').slice(0, 5).forEach((k, i) => {
      const x = PASS.x0 + 3 + i * 10, y = railY(stageN) + 2, left = k.patience / k.pmax;
      ctx.fillStyle = 'rgba(40,30,20,0.25)'; ctx.fillRect(x + 1, y + 1, 9, 13);
      ctx.fillStyle = '#fffdf6'; ctx.fillRect(x, y, 9, 13);
      for (let zx = 0; zx < 9; zx += 2) { ctx.fillStyle = '#fffdf6'; ctx.fillRect(x + zx, y + 13, 1, 1); }   // kvittots taggiga kant
      ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b'; ctx.fillRect(x, y, 9, 1);
      ctx.fillStyle = '#8a929c'; ctx.fillRect(x + 4, y - 2, 1, 2);
      const m = String(k.wish + 1);
      ctxText(ctx, SMALL, m, x + ((9 - textW(SMALL, m)) >> 1), y + 2, '#c82818');
      if (k.fries) { ctx.fillStyle = '#f0b828'; ctx.fillRect(x + 1, y + 8, 2, 2); ctx.fillStyle = '#c8281e'; ctx.fillRect(x + 1, y + 10, 2, 1); }
      if (k.drink) { ctx.fillStyle = '#f28ab8'; ctx.fillRect(x + 6, y + 4, 2, 3); }
      if (k.take) { ctx.fillStyle = '#d8a868'; ctx.fillRect(x + 4, y + 8, 4, 3); ctx.fillStyle = '#9a6a38'; ctx.fillRect(x + 4, y + 10, 4, 1); }
      else { ctx.fillStyle = '#d8392c'; ctx.fillRect(x + 4, y + 10, 4, 1); ctx.fillStyle = '#f06a5a'; ctx.fillRect(x + 4, y + 9, 4, 1); }
    });
  }
  function drawOrderBubble(ctx, k) {
    const hot = !!carry && carry.k === 'burger' && !!carry.on && kindOf(carry.b) === k.wish && (carry.on === 'pase') === k.take && carry.fries === k.fries && !!carry.drink === !!k.drink && pattyQuality(carry.b.pq) === 2;
    const nudge = hot && (tm * 4 | 0) % 2 ? 1 : 0;
    let ix, iy;
    if (lowRow(k)) { const [bx0, by0] = bubbleRect(k); [ix, iy] = bubbleSide(ctx, bx0 - nudge, by0, 30, 21, hot); }
    else [ix, iy] = bubble(ctx, Math.round(k.x), tipOf(k) - nudge, 30, 21, hot);
    const sp = burgerSprite(perfect(menu[k.wish]), 'B');
    ctx.drawImage(sp, ix, iy + 17 - sp.height);
    // bricka eller påse stor bredvid burgaren, pommes uppe till vänster (rapporten 17 dec, del 12)
    const vi = k.take ? ICON.bigBag : ICON.bigTray;
    ctx.drawImage(vi, ix + 31 - vi.width, iy + 18 - vi.height);
    if (k.fries) ctx.drawImage(ICON.fries, ix, iy - 1);
    if (k.critic) {   // matkritikern: anteckningsblock med stjärna till vänster om bubblan
      const nx = ix - 9, ny = iy + 2;
      ctx.fillStyle = '#2a1c1e'; ctx.fillRect(nx - 1, ny - 1, 9, 12); ctx.fillStyle = '#fff8ec'; ctx.fillRect(nx, ny, 7, 10);
      ctx.drawImage(ICONS.star, nx, ny + 2);
    }
    if (k.party && (tm * 3 | 0) % 2) { ctx.fillStyle = '#e07ab0'; ctx.fillRect(ix - 3, iy - 3, 2, 2); ctx.fillStyle = '#5a8ac8'; ctx.fillRect(ix + 31, iy - 3, 2, 2); }   // kalaskonfetti
    if (k.drink) {   // milkshaken: en rosa bägare utanför bubblans högra kant
      const cx = ix + 31, cy = iy + 5;
      ctx.fillStyle = '#2a1c1e'; ctx.fillRect(cx - 1, cy - 3, 7, 11); ctx.fillStyle = '#fff8ec'; ctx.fillRect(cx, cy, 5, 7);
      ctx.fillStyle = '#f28ab8'; ctx.fillRect(cx, cy + 2, 5, 5); ctx.fillStyle = '#fff8ec'; ctx.fillRect(cx + 1, cy - 1, 3, 1); ctx.fillStyle = '#d8392c'; ctx.fillRect(cx + 3, cy - 2, 1, 1);
    }
    ctxText(ctx, SMALL, String(k.wish + 1), k.take ? ix + 14 : ix + 25, iy, '#c82818');
    if (k.wrongShow && k.wrongShow.t > 0) {
      const W = k.wrongShow, list = [...W.extra.map((id) => [id, true]), ...W.miss.map((id) => [id, false])].slice(0, 5);
      if (list.length) {
        const pw = list.length * 13 + 3, px = ix - pw - 4 >= 1 ? ix - pw - 4 : Math.min(FW - pw - 1, ix + 34), py = iy + 4;   // bredvid bubblan, pop-texten ligger ovanför
        ctx.fillStyle = '#1e1418'; ctx.fillRect(px - 1, py - 1, pw + 2, 15);
        ctx.fillStyle = '#fff4ec'; ctx.fillRect(px, py, pw, 13);
        list.forEach(([id, extra], j) => {
          const ic = ingIcon(id), x = px + 2 + j * 13;
          ctx.drawImage(ic, x, py + 1);
          if (extra) {   // det som inte skulle vara med: överstruket med ett tjockt rött streck
            ctx.fillStyle = '#d9433b';
            for (let d = 0; d < 12; d++) ctx.fillRect(x + d, py + 11 - Math.round(d * 0.8), 2, 2);
          } else {       // det som fattades: ett grönt + i hörnet
            ctx.fillStyle = '#fff4ec'; ctx.fillRect(x + 6, py, 7, 7);
            ctx.fillStyle = '#2f8f46'; ctx.fillRect(x + 7, py + 3, 5, 1); ctx.fillRect(x + 9, py + 1, 1, 5);
          }
        });
      }
    }
    const left = Math.max(0, Math.min(1, k.patience / k.pmax));
    ctx.fillStyle = '#cfd6da'; ctx.fillRect(ix + 2, iy + 18, 26, 2);
    ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b';
    ctx.fillRect(ix + 2, iy + 18, Math.max(1, Math.round(26 * left)), 2);
    if (k.patience < 9 && Math.sin(tm * 6) > 0) {
      const mx = lowRow(k) ? ix - 4 : ix + 29;
      ctx.fillStyle = '#1e1418'; ctx.fillRect(mx, iy - 4, 5, 10);
      ctx.fillStyle = '#d9433b'; ctx.fillRect(mx + 1, iy - 3, 3, 5); ctx.fillRect(mx + 1, iy + 3, 3, 2);
    }
  }
  function spatula(gold) {
    return cache['spad' + gold] ||= (() => {
      const c = document.createElement('canvas'); c.width = 16; c.height = 4; const x = c.getContext('2d');
      x.fillStyle = gold ? '#f4c848' : '#c4ccd4'; x.fillRect(0, 1, 9, 2);
      x.fillStyle = gold ? '#fff2a8' : '#eef2f6'; x.fillRect(0, 1, 9, 1);
      x.fillStyle = '#3a2418'; x.fillRect(9, 2, 7, 2);
      return c;
    })();
  }
  function carrySprite(c) {
    if (c.k === 'raw') return pattyTop(c.id, 0, 0);
    if (c.k === 'patty') return pattyTop(c.id, c.pq.b, c.pq.a);
    if (c.on === 'bricka') return traySprite(c.b, c.fries);
    if (c.on === 'pase') return bagSprite(c.mark || '?', c.fries);
    return burgerSprite(c.b, 'L');
  }
  function personDrawable(ctx, W, look, carrying, list) {
    const walking = W.path.length > 0 || W.keyMove;
    const frame = carrying ? (walking ? [7, 9, 8, 9][Math.floor(tm * 8.5) % 4] : 9) : walking ? WALK_SEQ[Math.floor(tm * 8.5) % 4] : (Math.sin(tm * 2) > 0.9 ? 4 : 0);
    list.push({ fy: W.py, draw: () => drawPerson(ctx, W.px, W.py, look, W.dir, frame) });
  }
  function drawCarry(ctx, W, item, list) {
    const sp = carrySprite(item), dir = W.dir;
    const ox = dir === 'left' ? -9 : dir === 'right' ? 9 : 0;
    const x = Math.round(W.px) + ox - (sp.width >> 1), y = Math.round(W.py) - 12 - (sp.height - 1);
    list.push({ fy: W.py + (dir === 'up' ? -0.01 : 0.01), draw: () => {
      if (item.k === 'patty' || item.k === 'raw') ctx.drawImage(spatula(owns('starter')), x - 1, y + sp.height - 3);
      ctx.drawImage(sp, x, y);
      if (item.drink) { const cx = x + sp.width - 2, cy = y - 4; ctx.fillStyle = '#2a1c1e'; ctx.fillRect(cx - 1, cy - 1, 6, 8); ctx.fillStyle = '#fff8ec'; ctx.fillRect(cx, cy, 4, 6); ctx.fillStyle = '#f28ab8'; ctx.fillRect(cx, cy + 2, 4, 4); }
      if (item.k === 'patty' && Math.random() < 0.3) steam(x + (sp.width >> 1), y);
    } });
  }
  const clockText = () => {
    const mins = Math.min(1, dayT() / DAY_LEN) * (CLOSE_H - OPEN_H) * 60;
    const h = OPEN_H + Math.floor(mins / 60), m = Math.floor(mins % 60);
    return `${h}:${String(m).padStart(2, '0')}`;
  };

  // ---------- guiden och receptkortet ----------
  const menuHt = menuH(menu);   // samma som paintMenu i room.js (två spalter när fler än 6 burgare)
  const onMenu = (x, y) => menuIndexAt(menu, x, y) >= 0;
  function spawnTut(now) { const q = tutQ[tutServed]; if (!q) return; const k = spawn(now, q.wish, q.take, q.fries); if (k) k.tut = true; else tutNext = 1; }
  function endTut(skipped) {
    if (!tut) return;
    tut = false; tutNext = 0; s.guideDone = true; G.persist();
    for (const k of customers) k.tut = false;
    G.st8?.(skipped ? 'guide_hoppad' : 'guide_klar');
    if (!skipped) { pops.add(FW >> 1, 150, t('Bra jobbat! Nu öppnar vi på riktigt'), '#8ee03c'); play('happy'); }
    custIn = 2.5;
  }
  // stämmer det som ligger på brödet med receptet (så långt det har kommit)?
  const fitsB = (b, r) => b.bun === r.bun && (!b.hasPatty || b.patty === r.patty) && (!b.cheese || b.cheese === r.cheese) && (!b.sauce || b.sauce === r.sauce) && b.tops.every((x) => r.tops.includes(x));
  // gästen guiden hjälper till med: den som väntar på det du redan gör, annars den som har minst tålamod kvar
  function focusCust() {
    const sit = customers.filter((k) => k.state === 'sit').sort((a, b) => a.patience / a.pmax - b.patience / b.pmax);
    if (!sit.length) return null;
    const w = carry?.b || board;
    if (w) {
      const packed = carry && carry.on;
      const ok = (k) => (w.closed ? kindOf(w) === k.wish : fitsB(w, menu[k.wish]));
      return sit.find((k) => ok(k) && (!packed || k.take === (carry.on === 'pase'))) || sit.find(ok) || sit[0];
    }
    return sit[0];
  }
  // nästa steg: vart pilen pekar och vad rutan säger. Det som bränns först, sedan i burgarens ordning.
  function guideStep(k) {
    const r = menu[k.wish];
    const binT = (id, msg) => { const b = binById(id); return { x: b ? b.x : WS.x, y: 108, msg: msg || t('Tryck på {0}', binName(id)), lab: msg ? null : binName(id), small: !!b }; };
    const grillT = (i, msg) => ({ x: SLOT_X[i], y: 70, msg });
    const fryT = (i, msg) => ({ x: BASK_X[i], y: 62, msg });
    const warmT = (msg) => ({ x: (WARM.x0 + WARM.x1) >> 1, y: 66, msg });
    const trashT2 = (msg) => ({ x: 11, y: 78, msg });
    const vessel = () => (k.take ? { x: PASS.paper, y: 56, msg: t('Ta med: tryck på påsarna') } : { x: PASS.trays, y: 56, msg: t('Äter här: tryck på brickorna') });
    const needF = k.fries && !(carry?.k === 'burger' && carry.fries);
    const downB = baskets.findIndex((B) => B.down);
    const fryStep = () => {
      if (!needF || warm > 0) return null;
      if (downB >= 0) return sideState(baskets[downB].t, FRY_OK, FRY_BURN) >= 2 ? fryT(downB, t('Gyllene! Lyft korgen')) : null;
      return fryT(0, t('Sänk pommeskorgen'));
    };
    const fryWait = () => (needF && !warm && downB >= 0 ? fryT(downB, t('Vänta tills pommesen är gyllene')) : null);
    // det som håller på att bli klart går först
    const hot = (() => {
      for (let i = 0; i < grill.length; i++) {
        const g = grill[i];
        if (!g || g.parked) continue;
        if (sideState(g.side === 'a' ? g.ta : g.tb, g.side === 'a' ? g.okA : g.okB, g.side === 'a' ? g.burnA : g.burnB) === 3 && !carry) return grillT(i, t('Bränd! Ta av och släng'));
        if (g.side === 'a' && sideState(g.ta, g.okA, g.burnA) >= 2) return grillT(i, t('Gyllene! Vänd biffen'));
        if (g.side === 'b' && sideState(g.tb, g.okB, g.burnB) >= 2 && !carry && board && !board.hasPatty) return grillT(i, t('Klar! Ta av biffen'));
      }
      if (downB >= 0 && sideState(baskets[downB].t, FRY_OK, FRY_BURN) >= 2 && warm < WARM_MAX) return fryT(downB, t('Gyllene! Lyft korgen'));
      return null;
    })();
    if (carry) {
      if (carry.k === 'raw') return grillT(Math.max(0, firstFree()), t('Vänta, biffen läggs på hällen'));
      if (carry.k === 'patty' && pattyQuality(carry.pq) === 3) return trashT2(t('Bränd biff: släng den och gör en ny'));
      if (carry.k === 'patty') return board && !board.hasPatty ? { x: WS.x, y: 104, msg: t('Lägg biffen på brödet') } : !board ? binT(r.bun, t('Ta ett bröd')) : trashT2(t('Släng biffen'));
      if (kindOf(carry.b) !== k.wish) return trashT2(t('Fel burgare: släng den'));
      if (carry.k === 'burger' && carry.on && k.drink && !carry.drink && HAS_SHAKE) return { x: SHAKE.x, y: SHAKE.y0 - 2, msg: shake.ready ? t('Milkshake till: tryck på maskinen') : t('Gör en milkshake') };
      if (pattyQuality(carry.b.pq) === 3) return trashT2(t('Bränd biff: släng den och gör en ny'));
      if (hot && !carry.on) return hot;
      if (!carry.on) {
        if (needF) return warm > 0 ? warmT(t('Pommes till: tryck på värmelådan')) : fryStep() || fryWait() || warmT(t('Pommes till: tryck på värmelådan'));
        return vessel();
      }
      const [bx0, by0, bx1] = bubbleRect(k);
      return { x: (bx0 + bx1) >> 1, y: by0 - 1, msg: t('Ge burgaren till gästen') };
    }
    if (hot) return hot;
    if (!board) return binT(r.bun, t('Ta ett bröd'));
    if (!fitsB(board, r)) return trashT2(t('Fel pålägg: släng i soptunnan'));
    const onGrill = grill.findIndex((g) => g && g.id === r.patty);
    if (!board.hasPatty && onGrill < 0) return binT(r.patty, t('Lägg en biff på hällen'));
    const f = fryStep(); if (f) return f;
    if (r.cheese && !board.cheese) return binT(r.cheese);
    if (r.sauce && !board.sauce) return binT(r.sauce);
    const miss = r.tops.find((x) => !board.tops.includes(x));
    if (miss) return binT(miss);
    if (!board.hasPatty) return grillT(onGrill, t('Vänta tills stapeln blir grön'));
    if (needF) return warm > 0 ? warmT(t('Pommes till: tryck på värmelådan')) : fryWait() || warmT(t('Pommes till: tryck på värmelådan'));
    return vessel();
  }
  // den korta texten på pilen (som i Cafe Tycoon), så att man inte behöver titta ner i rutan
  const LABS = [['Ta ett bröd', 'Bröd'], ['Lägg en biff på hällen', 'Biff på hällen'], ['Gyllene! Vänd biffen', 'Vänd!'], ['Klar! Ta av biffen', 'Ta av!'],
    ['Vänta tills stapeln blir grön', 'Vänta …'], ['Sänk pommeskorgen', 'Pommes'], ['Gyllene! Lyft korgen', 'Lyft!'], ['Vänta tills pommesen är gyllene', 'Vänta …'],
    ['Pommes till: tryck på värmelådan', 'Pommes'], ['Ta med: tryck på påsarna', 'Påse'], ['Äter här: tryck på brickorna', 'Bricka'], ['Ge burgaren till gästen', 'Servera!'],
    ['Lägg biffen på brödet', 'På brödet'], ['Vänta, biffen läggs på hällen', 'Vänta …'], ['Fel burgare: släng den', 'Släng'], ['Bränd biff: släng den och gör en ny', 'Släng'],
    ['Fel pålägg: släng i soptunnan', 'Släng'], ['Släng biffen', 'Släng']];
  const labOf = (st) => st.lab || t((LABS.find(([m]) => t(m) === st.msg) || [0, ''])[1]);
  // vilka delar som redan är klara (för bockarna i rutan)
  function doneSet(k) {
    const r = menu[k.wish], D = new Set();
    const w = carry?.b || board;
    if (carry?.k === 'burger' && carry.fries) D.add('potatis');
    if (!w || (w.closed ? kindOf(w) !== k.wish : !fitsB(w, r))) return D;
    D.add(w.bun); if (w.hasPatty) D.add(w.patty); if (w.cheese) D.add(w.cheese); if (w.sauce) D.add(w.sauce); for (const x of w.tops) D.add(x);
    return D;
  }
  function drawArrow(ctx, x, y, lab) {
    const b = Math.round(Math.abs(Math.sin(tm * 5)) * 3);
    if (lab) {   // hela steget vid pilen, med den stora stilen när den ryms (rapporten 17 dec, m-guiden)
      const big = textW(BIG, lab) <= 230, F = big ? BIG : SMALL, h = big ? 13 : 9;
      const w = textW(F, lab) + 8, ly = Math.max(20, y - 21 - h - b), lx = Math.max(ly < 47 ? 31 : 1, Math.min(FW - w - 1, x - (w >> 1)));   // inte under ⏸
      ctx.fillStyle = '#17151a'; ctx.fillRect(lx - 1, ly - 1, w + 2, h + 2);
      ctx.fillStyle = 'rgba(42,28,30,0.96)'; ctx.fillRect(lx, ly, w, h);
      ctxText(ctx, F, lab, lx + 4, ly + (big ? 3 : 2), GOLD);
    }
    const rows = ['..XXX..', '..XOX..', '..XOX..', '..XOX..', 'XXXOXXX', '.XOOOX.', '..XOX..', '...X...'];
    // dubbel storlek, så att den syns på telefonen
    rows.forEach((row, j) => { for (let i = 0; i < 7; i++) { const ch = row[i]; if (ch === '.') continue; ctx.fillStyle = ch === 'X' ? '#17151a' : GOLD; ctx.fillRect(x - 7 + i * 2, y - 16 - b + j * 2, 2, 2); } });
  }
  // 1.1 (grundregel 1c): under första dagens guide tonas köket ned utom det pilen pekar på, och tryck utanför
  // tas inte emot. Hålet ligger kring pilens spets (stationen står under spetsen). Tredje trycket i rad utanför
  // släpps ändå igenom, så att guiden aldrig kan fastna om en station är större än hålet.
  const HOLE = { w: 24, up: 22, down: 34 };
  const tutStep = () => { if (!tut || card) return null; const k = focusCust(); return k ? guideStep(k) : null; };
  const holeW = (st) => (st.small ? 9 : HOLE.w);   // burkarna på disken står tätt: bara den utpekade lyser
  const inHole = (st, x, y) => Math.abs(x - st.x) <= holeW(st) && y >= st.y - HOLE.up && y <= st.y + HOLE.down;
  let missTaps = 0;
  function drawSpot(ctx, st) {
    const x0 = Math.max(0, st.x - holeW(st)), x1 = Math.min(FW, st.x + holeW(st)), y0 = Math.max(19, st.y - HOLE.up), y1 = Math.min(216, st.y + HOLE.down);
    ctx.fillStyle = 'rgba(12,10,16,0.58)';
    ctx.fillRect(0, 19, FW, y0 - 19); ctx.fillRect(0, y1, FW, 216 - y1); ctx.fillRect(0, y0, x0, y1 - y0); ctx.fillRect(x1, y0, FW - x1, y1 - y0);
    // ram som pulserar runt det man ska trycka på
    ctx.fillStyle = Math.sin(tm * 6) > 0 ? GOLD : '#c8a830';
    ctx.fillRect(x0, y0, x1 - x0, 1); ctx.fillRect(x0, y1 - 1, x1 - x0, 1); ctx.fillRect(x0, y0, 1, y1 - y0); ctx.fillRect(x1 - 1, y0, 1, y1 - y0);
  }
  function drawGuide(ctx) {
    if (!guideOn()) return;   // Guide på/av ligger i pausen (⏸)
    const k = focusCust();
    const step = k ? guideStep(k) : null;
    if (tut && step) drawSpot(ctx, step);
    // rutan nere till vänster: vad gästen vill ha + bockar
    const x0 = 4, y0 = 142, w = 214;
    const r = k ? menu[k.wish] : null;
    let h = 14;
    const chips = [];
    if (r) {
      const D = doneSet(k);
      let cx = x0 + 6, cy = y0 + 16;
      for (const id of [...needsOf(r), ...(k.fries ? ['potatis'] : [])]) {
        const nm = id === 'potatis' ? t('Pommes') : binName(id), cw = textW(SMALL, nm) + 8;
        if (cx + cw > x0 + w - 4) { cx = x0 + 6; cy += 8; }
        chips.push({ nm, x: cx, y: cy, done: D.has(id) });
        cx += cw + 2;
      }
      h = cy - y0 + 10 + 9;
    }
    ctx.fillStyle = 'rgba(23,21,26,0.9)'; ctx.fillRect(x0, y0, w, h);
    ctx.fillStyle = '#3a3440'; ctx.fillRect(x0, y0, w, 1);
    if (r) {
      const sp = burgerSprite(perfect(r), 'B');
      ctx.drawImage(sp, x0 + 3, y0 + 14 - sp.height);
      const head = t('Gästen vill ha {0} {1}', k.wish + 1, t(r.name).toUpperCase()) + '  ' + (k.take ? t('(ta med)') : t('(äter här)'));
      ctxText(ctx, SMALL, head, x0 + 24, y0 + 4, '#f4f1ea');
      for (const c of chips) {
        ctx.fillStyle = c.done ? '#2f8f46' : '#5a5660'; ctx.fillRect(c.x, c.y, 5, 5);
        if (c.done) { ctx.fillStyle = '#ffffff'; ctx.fillRect(c.x + 1, c.y + 2, 1, 1); ctx.fillRect(c.x + 2, c.y + 3, 1, 1); ctx.fillRect(c.x + 3, c.y + 2, 1, 1); ctx.fillRect(c.x + 4, c.y + 1, 1, 1); }
        ctxText(ctx, SMALL, c.nm, c.x + 7, c.y, c.done ? '#7ac88a' : '#e8dcc0');
      }
      if (step) ctxText(ctx, SMALL, step.msg, x0 + 6, y0 + h - 9, Math.sin(tm * 4) > -0.6 ? GOLD : '#c8a830');
    } else ctxText(ctx, SMALL, tut ? t('Nästa gäst är på väg in …') : t('Väntar på gäster …'), x0 + 6, y0 + 4, '#e8dcc0');
    if (step) drawArrow(ctx, step.x, step.y, step.msg || labOf(step));
    if (tut) {
      const n = t('Gäst {0} av {1}', Math.min(tutServed + 1, tutQ.length), tutQ.length);
      ctxText(ctx, SMALL, n, x0 + w - 4 - textW(SMALL, n), y0 + h - 9, '#8ad8ff');
      const sw = Math.max(76, textW(SMALL, t('Hoppa över guiden')) + 12);   // uppe bredvid ⏸, inte vid hemlinjen (rapporten 17 dec)
      btn(ctx, 'skipguide', 32, 23, sw, 18, t('Hoppa över guiden'), { style: 'paper', font: SMALL });
      txt(ctx, fit(t('Klockan står still under guiden'), 150), 36 + sw, 29, '#fff4c0', { shadow: '#17151a' });
    }
  }
  // ⏸ under remsan uppe till vänster (26×24 spelpixlar ≈ 43 punkter)
  function drawPauseBtn(ctx) {
    const down = btn(ctx, 'paus', 2, 21, 26, 24, '', { style: 'paper' }), o = down ? 1 : 0;
    ctx.fillStyle = '#3a2414'; ctx.fillRect(10 + o, 27 + o, 4, 11); ctx.fillRect(17 + o, 27 + o, 4, 11);
  }
  function drawPause(ctx) {
    dim(ctx, 0.6);
    const w = 172, h = 150, x = (FW - w) >> 1, y = 34, x0 = x + 13, bw = w - 26;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, fit(t('Paus') + ' · ' + t('Dag {0}', s.day) + ' · ' + clockText(), bw, BIG), x + (w >> 1), y + 9, GOLD, { font: BIG, align: 'center' });
    btn(ctx, 'p_go', x0, y + 23, bw, 22, t('Fortsätt'), { style: 'tomato' });
    btn(ctx, 'p_card', x0, y + 50, bw, 18, t('Receptkortet'), { style: 'paper', font: SMALL });
    const hw = (bw - 4) >> 1;
    btn(ctx, 'p_snd', x0, y + 72, hw, 18, t('Ljud'), { style: 'paper', font: SMALL, icon: isMuted() ? ICONS.soundOff : ICONS.sound });
    btn(ctx, 'p_mus', x0 + hw + 4, y + 72, hw, 18, t('Musik'), { style: 'paper', font: SMALL, icon: isMusicOff() ? ICONS.noteOff : ICONS.note });
    btn(ctx, 'p_guide', x0, y + 94, bw, 18, tut ? t('Hoppa över guiden') : guideOn() ? t('Guide: på') : t('Guide: av'), { style: 'paper', font: SMALL, sel: !tut && guideOn() });
    btn(ctx, 'p_home', x0, y + 116, bw, 18, fit(homeAsk ? t('Tryck igen: dagen sparas inte') : t('Till startskärmen'), bw - 6), { style: 'paper', font: SMALL, sel: homeAsk });
    txt(ctx, fit(t('Klockan och gästerna väntar'), bw), x + (w >> 1), y + h - 11, CHALK_DIM, { align: 'center' });
  }
  // receptkortet: alla burgarna på menyn och vad som finns i dem
  function drawCard(ctx) {
    dim(ctx, 0.6);
    // fler än 8 burgare (köpta menyplatser, upp till 12): en rad per burgare, pålägget på samma rad
    // under guiden bara burgarna som gästerna hittills bett om (rapporten 17 dec, m3): först en, sedan fler
    const rows = tut ? menu.slice(0, Math.min(menu.length, tutServed + 1)) : menu;
    const tight = rows.length > 8, rowH = tight ? 12 : rows.length > 5 ? 17 : 22, w = 300;
    // underraden bryts i två när den inte ryms (de flesta språk), och listan flyttas ner lika mycket
    const sub = wrap(t('Bröd, biff (vänd när den är gyllene), ost, sås och pålägg. Pommes ur frityren.'), w - 20).slice(0, 2), extra = (sub.length - 1) * 7;
    const fr = (!tut || tutServed >= 2) && rows.length <= 11;   // pommes som egen rad (rapporten 17 dec, del 14); under guiden först vid tredje gästen
    const h = 44 + extra + rows.length * rowH + (fr ? 14 : 0) + 18, x = (FW - w) >> 1, y = Math.max(tight ? 4 : 20, (FH - h) >> 1);
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, fit(card.intro ? t('Välkommen! Så här gör du menyns burgare') : t('Menyn: vad som finns i burgarna'), w - 20, BIG), x + 10, y + 9, GOLD, { font: BIG });
    sub.forEach((l, j) => txt(ctx, l, x + 10, y + 21 + j * 7, CHALK_DIM));
    rows.forEach((m, i) => {
      const ry = y + 32 + extra + i * rowH;
      if (i === card.sel) { ctx.fillStyle = 'rgba(255,210,63,.12)'; ctx.fillRect(x + 6, ry - 2, w - 12, rowH - 1); }
      const sp = burgerSprite(perfect(m), rowH > 17 ? 'B' : 'T');
      ctx.drawImage(sp, x + 26 - (sp.width >> 1), ry + ((rowH - 4 - sp.height) >> 1));
      txt(ctx, tight ? fit(`${i + 1}  ${t(m.name).toUpperCase()}`, 84) : `${i + 1}  ${t(m.name).toUpperCase()}`, x + 40, ry + 1, GOLD);
      txt(ctx, kr(m.price), x + w - 12 - textW(SMALL, kr(m.price)), ry + 1, GOLD);
      // lagren som små bilder i stället för en rad text (rapporten 17 dec, m3)
      const ids = needsOf(m), ix0 = tight ? x + 128 : x + 40, iy = tight ? ry - 1 : rowH > 17 ? ry + 9 : ry + 7, maxN = Math.floor((tight ? w - 140 : w - 52) / 14);
      ids.slice(0, maxN).forEach((id, j) => ctx.drawImage(ingIcon(id), ix0 + j * 14, iy));
    });
    if (fr) {
      const ry = y + 32 + extra + rows.length * rowH + 2;
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 6, ry - 2, w - 12, 13);
      const fb = friesBox(true); ctx.drawImage(fb, x + 26 - (fb.width >> 1), ry + 5 - (fb.height >> 1));
      txt(ctx, fit(t('POMMES') + '  ' + t('Sänk korgen, lyft när den är gyllene'), w - 100), x + 40, ry + 2, GOLD);
      txt(ctx, '+' + kr(s.fries), x + w - 12 - textW(SMALL, '+' + kr(s.fries)), ry + 2, GOLD);
    }
    txt(ctx, fit(card.intro ? t('Äter här = bricka · Ta med = påse · Tryck för att börja') : t('Äter här = bricka · Ta med = påse · Tryck för att stänga'), w - 16), x + (w >> 1), y + h - 14, CHALK_DIM, { align: 'center' });
  }

  function openMenuCard(x, y) { card = { sel: Math.max(0, menuIndexAt(menu, x, y)) }; hover = null; playRaw('click'); }
  // ett tryck i köket: gäst, station eller golv (för värden själv och för en väns tryck via withB)
  function tapAt(x, y) {
    const k = customerAt(x, y);
    if (k) { serveWalk(k); return; }
    const sn = stationAt(x, y);
    if (sn) { doStation(sn); return; }
    if (y > 20) walker.walkTo(x, y);
  }

  // ---------- dagens slut ----------
  function finish() {
    if (finished) return;
    finished = true;
    if (demo) { G.goto('flerspelare', { msg: t('Bra stekt! Dagen hos {0} är slut', demo.namn) }); return; }
    const qs = QUESTS.length ? questsEnd(s, res, qDay) : [];
    const row = endDay(s, { ...res, stock: { ...stock, potatis: stock.potatis + warm } });   // det som står i värmelådan blir kvar i frysen
    if (!gast && !demo && !besok) G.veckaSkicka?.()?.catch?.(() => {});   // veckotävlingen (s8)
    if (qs.length) { const qk = qs.filter((q) => q.ok).reduce((a, q) => a + q.kr, 0); row.quests = qs.map(({ id, ok, kr: k2 }) => ({ id, ok, kr: k2 })); row.questKr = qk; s.cash += qk; if (qk) G.st8?.('uppdrag_' + qs.filter((q) => q.ok).length); }
    s.friesSold = (s.friesSold || 0) + res.fries;
    G.persist();
    if (s.day === 2) { G.st8?.('intro_klar'); G.st8?.('dag_1_klar'); }
    if (row.profit > 0 && !s.wonOnce) { if (s.history.filter((r) => r.profit > 0).length === 1) G.st8?.('forsta_vinst'); s.wonOnce = true; G.persist(); }
    if (row.stars === 5 && s.fiveStarDays === 1) { G.st8?.('fem_stjarnor'); G.happy?.('5stjarnor'); }
    G.dayDone?.(row);
    // Vinterrushen (js/handelse.js): dagens utmaning klar → priset i kassan och en ruta i kvällen
    const vinter = utmaningEfterDag(s, row);
    if (vinter) { G.persist(); G.st8?.('handelse_utmaning'); }
    G.goto('evening', { row, vinter });
  }

  // matsalens sorl (16 dec, Carl): i plåtvagnen bara köket; från Hörndinern ett restauranglager som växer med gästerna
  const crowdAt = () => (stageN >= 2 && !closing ? Math.min(1, customers.filter((k) => k.state !== 'leave').length / 6) : 0);

  function updRegn(dt) {
    R.update(dt);
    for (const k of customers) {
      if (k.say && (k.say.t -= dt) <= 0) k.say = null;
      if (k.state === 'gone') continue;
      if (stageN >= 2 && k.state !== 'walk') k.wet = Math.max(0.5, k.wet - dt * 0.02);   // inne torkar de lite, men förblir blöta
      if (Math.random() < dt * (stageN >= 2 ? 1.1 : 1.7) * (k.wet || 0)) R.drip(k.x + (Math.random() * 10 - 5), k.y - 30 + Math.random() * 16, k.y + Math.random() * 2);
    }
    if (closing) return;
    // någon säger något om regnet då och då: gäster som äter, eller väntar i nedre raden (bubblan sitter då vid sidan)
    if ((regnT -= dt) <= 0) {
      regnT = 6 + Math.random() * 7;
      const cand = customers.filter((k) => !k.say && (k.state === 'eat' || (k.state === 'sit' && lowRow(k))));
      if (cand.length) say(cand[(Math.random() * cand.length) | 0], 'mitt');
    }
  }

  const api = {
    name: 'day',
    update(dt) {
      if (card || paused) { loop('fras', 0); loop('bubbel', 0); return; }   // receptkortet och pausen stoppar dagen
      pops.update(dt); updParts(dt);
      if (hoverT > 0 && (hoverT -= dt) <= 0) hover = null;
      for (const c of coins) { c.t += dt / 0.75; if (c.t >= 1) bank += c.amt; }
      for (let i = coins.length - 1; i >= 0; i--) if (coins[i].t >= 1) coins.splice(i, 1);
      { const goal = s.cash + bank, d = goal - cashShown; cashShown = Math.abs(d) < 1 ? goal : cashShown + Math.sign(d) * Math.max(Math.abs(d) * Math.min(1, dt * 5), dt * 40); }
      loop('fras', !closing && grill.some((g) => g) ? 1 : 0);
      loop('bubbel', !closing && baskets.some((b) => b.down) ? 1 : 0);
      crowdLevel(crowdAt());
      if (R) updRegn(dt);
      if (closing) {
        doneT += dt;
        for (const k of customers) if (k.state === 'walk' || k.state === 'leave') stepCust(k, dt);
        if (doneT > 2.2) finish();
        return;
      }
      tm += dt;
      if (tut) { tutT += dt; if (tutNext > 0) { tutNext -= dt; if (tutNext <= 0) spawnTut(false); } }
      if (outOfStockT > 0) outOfStockT -= dt;
      if (dayT() >= DAY_LEN) {
        closing = true;
        for (const k of customers) if (k.state === 'sit' || k.state === 'walk') { res.closed++; leave(k); }
        play('bell');
        return;
      }
      const kx = (G.keys.right ? 1 : 0) - (G.keys.left ? 1 : 0), ky = (G.keys.down ? 1 : 0) - (G.keys.up ? 1 : 0);
      if (kx || ky) walker.step(kx, ky, dt); else walker.keyMove = false;
      walker.update(dt);
      updWaiter(dt);
      updCook(dt);
      if (workT > 0) workT -= dt;
      if (trashT > 0) trashT -= dt;
      // hällen steker sidan som ligger nedåt
      grill.forEach((g, i) => {
        if (!g || g.parked) return;
        const ok = g.side === 'a' ? g.okA : g.okB, burn = g.side === 'a' ? g.burnA : g.burnB;
        const before = sideState(g.side === 'a' ? g.ta : g.tb, ok, burn);
        if (g.side === 'a') g.ta += dt * KF.heat; else g.tb += dt * KF.heat;
        const after = sideState(g.side === 'a' ? g.ta : g.tb, ok, burn);
        if (before < 2 && after === 2) { play('ok'); pops.add(SLOT_X[i], 66, g.side === 'a' ? t('Vänd!') : t('Klar!'), '#8ee03c'); }
        if (before < 3 && after === 3) { play('burnt'); res.burnt++; pops.add(SLOT_X[i], 66, t('Bränd! Släng den'), '#ff6a6a'); }
        // fräs och ånga ökar mot gyllene (rapporten 17 dec, a3)
        const fr = Math.min(1, (g.side === 'a' ? g.ta : g.tb) / ok);
        if (after === 3 && Math.random() < dt * 8) smoke(SLOT_X[i], PATTY_Y - 4);
        else if (Math.random() < dt * (1.5 + 5 * fr)) steam(SLOT_X[i], PATTY_Y - 3);
        if (Math.random() < dt * (2 + 7 * fr)) spit(SLOT_X[i], PATTY_Y - 2);
      });
      baskets.forEach((B, i) => {
        if (!B.down) return;
        const before = sideState(B.t, FRY_OK, FRY_BURN); B.t += dt * KF.frySpeed; const after = sideState(B.t, FRY_OK, FRY_BURN);
        if (before < 2 && after === 2) { play('ok'); pops.add(BASK_X[i], 60, t('Gyllene!'), '#8ee03c'); }
        if (before < 3 && after === 3) { play('burnt'); pops.add(BASK_X[i], 60, t('Bränns!'), '#ff6a6a'); }
        if (after === 3 && Math.random() < dt * 6) smoke(BASK_X[i], FR_OIL - 2);
      });
      // nya kunder: tätare mot lunchen, och tätare med bättre meny och större lokal
      if (!tut) custIn -= dt;
      if (custIn <= 0 && dayT() > DAY_LEN - LAST_ORDER) custIn = 1e9;
      if (custIn <= 0) {
        const avgStars = menu.reduce((a, m) => a + GROUPS.reduce((b, g) => b + starsFor(m, g.id, m.price) * g.share, 0), 0) / menu.length;
        const busy = Math.sin(Math.min(1, dayT() / DAY_LEN) * Math.PI);
        custIn = CALM * (10.5 - 3.5 * busy + Math.random() * 3) * (1.25 - 0.1 * (avgStars - 3)) * (stageN >= 2 ? 0.82 : 1) * (others.length ? 0.72 : 1);   // fler kockar, fler gäster
        spawn(false);
      }
      const pf = 1 - friendly * 0.04;
      for (const tb of tables) if (tb.red > 0) tb.red -= dt;
      if (special === undefined) special = makeSpecial();
      if (special && !closing) {
        if (!special.done && dayT() >= special.at) startSpecial();
        if (special.queue > 0 && (special.nextT -= dt) <= 0) {
          const k = spawn(false, undefined, undefined, undefined, special.kind === 'bus' ? { group: 'hantverkare', patience: 8 } : { group: 'barn', party: true, patience: 6 });
          if (k) special.queue--; special.nextT = 1.1;
        }
      }
      if (shake.t >= 0) { shake.t += dt; if (shake.t >= SHAKE_T) { shake.t = -1; shake.ready++; play('ok'); pops.add(SHAKE.x, SHAKE.y0 - 8, t('Milkshake klar!'), '#ffb8d8'); } }
      for (const x of QUESTS) if (!questDone.has(x.id) && questProgress(x, res).done) { questDone.add(x.id); play('fanfare'); pops.add(FW >> 1, 60, t('Uppdrag klart!') + ' +' + kr(x.kr), '#8ee03c', true); }
      for (const k of customers) {
        if (k.angry > 0) k.angry -= dt;
        if (k.state === 'walk' || k.state === 'leave') stepCust(k, dt);
        else if (k.state === 'sit') {
          if (!k.tut) k.patience -= dt * pf;
          if (k.wrongShow && k.wrongShow.t > 0) k.wrongShow.t -= dt;
          if (k.patience <= 0) leaveAngry(k);
        } else if (k.state === 'order') {   // bilen vid högtalaren väntar på att luckan blir ledig
          if (!k.tut) k.patience -= dt * pf;
          if (k.patience <= 0) leaveAngry(k);
          else if (!customers.some((c) => c.car && c.spot === 0 && (c.state === 'walk' || c.state === 'sit'))) { k.spot = 0; k.state = 'walk'; k.path = walkPath(k); }
        } else if (k.state === 'eat') { k.eat -= dt; if (k.eat <= 0) leave(k); }
      }
      customers = customers.filter((k) => k.state !== 'gone');
    },
    move(x, y) { hover = closing || card || paused ? null : onMenu(x, y) ? { k: 'meny', name: t('Menyn: tryck för recepten') } : stationAt(x, y); },
    down(x, y) {
      if (card) { card = null; play('click'); return; }
      if (closing || paused) return;
      const st = tutStep();
      if (st && !inHole(st, x, y) && missTaps < 2) { missTaps++; playRaw('tap'); return; }
      missTaps = 0;
      if (onMenu(x, y)) { openMenuCard(x, y); return; }
      { const sn = stationAt(x, y); if (sn && (sn.k === 'bin' || sn.k === 'bank')) { hover = sn; hoverT = 1.3; } }
      tapAt(x, y);
    },
    click(r) {
      if (r.id === 'guide') { s.guide = !guideOn(); G.persist(); play('click'); }
      else if (r.id === 'skipguide') { endTut(true); play('click'); }
      else if (r.id === 'paus') { paused = true; homeAsk = false; hover = null; play('click'); G.st8?.('paus'); }
      else if (r.id === 'p_go') { paused = false; play('click'); }
      else if (r.id === 'p_card') { card = { sel: 0 }; play('click'); }
      else if (r.id === 'p_snd') { setMuted(!isMuted()); play('click'); }
      else if (r.id === 'p_mus') { setMusicOff(!isMusicOff()); play('click'); }
      else if (r.id === 'p_guide') { if (tut) { endTut(true); paused = false; } else { s.guide = !guideOn(); G.persist(); } play('click'); }
      else if (r.id === 'p_home') { play('click'); if (!homeAsk) homeAsk = true; else G.goto('start'); }
    },
    key(code) {
      if (card) { card = null; return; }
      if (closing) return;
      if (code === 'Escape' || code === 'KeyP') { paused = !paused; homeAsk = false; return; }
      if (paused) return;
      if (code === 'Space' || code === 'KeyE' || code === 'Enter') interactNearest();
    },
    draw(ctx) {
      ctx.drawImage(bg(), 0, 0);
      if (R) { R.drawGlass(ctx); R.drawFloor(ctx); }
      drawGrill(ctx);
      drawFryer(ctx);
      drawWarm(ctx);
      drawTickets(ctx);
      passItems.forEach((it, i) => { if (it) { const sp = carrySprite(it); ctx.drawImage(sp, PASS_SPOTS[i] - (sp.width >> 1), PASS.top - sp.height + 4); } });
      if (trashT > 0) {
        ctx.fillStyle = '#2a2d33'; ctx.fillRect(5, 83, 14, 2);
        ctx.fillStyle = '#8e98a4'; ctx.fillRect(4, 72, 16, 10);
        ctx.fillStyle = '#c4ccd4'; ctx.fillRect(5, 73, 14, 8);
        ctx.fillStyle = '#5a646e'; ctx.fillRect(4, 81, 16, 1);
      }
      const list = [];
      personDrawable(ctx, walker, COOK_LOOK, !!carry || workT > 0, list);
      if (carry) drawCarry(ctx, walker, carry, list);
      if (waiter) { personDrawable(ctx, waiter.w, waiter.look, !!waiter.item, list); if (waiter.item) drawCarry(ctx, waiter.w, waiter.item, list); }
      if (cook) personDrawable(ctx, cook.w, cook.look, false, list);
      // vännerna som steker med (TILLSAMMANS): egna kockar i samma kök
      for (const b of others) { personDrawable(ctx, b.w, b.look, !!b.carry || b.workT > 0, list); if (b.carry) drawCarry(ctx, b.w, b.carry, list); }
      // de som tittar in (främlingar, rollen gast): står vid dörren på gästernas sida och tittar in
      tittare.forEach((b, i) => { b.w.px = FW - 10 - i * 13; b.w.py = FH - 6; list.push({ fy: b.w.py, draw: () => drawPerson(ctx, b.w.px, b.w.py, b.look, 'up', 0) }); });
      list.push({ fy: ISL.base, draw: () => {
        ctx.drawImage(benchImg(), 0, 0);
        if (board) { const sp = burgerSprite(board, 'L'); ctx.drawImage(sp, WS.x - (sp.width >> 1), WS.y + 1 - sp.height); }
        for (const b of BINS) {
          const n = stock[b.id], col = n <= 0 ? '#ff6a6a' : n < 4 ? '#ffd23f' : '#e8f0f0';
          const sN = String(Math.min(99, n)), w = textW(SMALL, sN);
          ctx.fillStyle = 'rgba(20,12,16,.6)'; ctx.fillRect(b.x - (w >> 1) - 1, ISL.front + 2, w + 2, 7);
          ctxText(ctx, SMALL, sN, b.x - (w >> 1), ISL.front + 3, col);
          if (n <= 0) { ctx.fillStyle = 'rgba(200,40,40,.85)'; for (let d = 0; d < 6; d++) { ctx.fillRect(b.x - 3 + d, 108 + d, 1, 1); ctx.fillRect(b.x + 2 - d, 108 + d, 1, 1); } }
        }
      } });
      const D = decor();
      if (D?.sign) list.push({ fy: SIGN.y, draw: () => ctx.drawImage(D.sign, D.signAt[0], D.signAt[1]) });
      for (const e of D?.extra || []) list.push({ fy: e.fy, draw: () => ctx.drawImage(e.img, e.at[0], e.at[1]) });
      if (HAS_SHAKE) list.push({ fy: SHAKE.y1, draw: () => drawShake(ctx) });
      for (const tb of tables) {
        const k = customers.find((c) => c.table === tb);
        list.push({ fy: tb.sy - 0.5, draw: () => ctx.drawImage(tb.red > 0 && (tm * 7 | 0) % 2 ? redChair() : chairImg(), tb.sx - 8, tb.sy - 24) });
        list.push({ fy: tb.y, draw: () => {
          const ti = tableImg(); ctx.drawImage(ti, tb.x, tb.y - ti.height);
          if (k && k.state === 'eat') { const sp = tableTray(k.served, k.servedFries, k.eat < 2); ctx.drawImage(sp, tb.x + 12 - (sp.width >> 1), tb.y - ti.height - sp.height + 4); }
        } });
      }
      if (R && stageN >= 2) { const ws = cache.wetSign ||= paintWetSign(); list.push({ fy: 202, draw: () => ctx.drawImage(ws, 376 - 6, 202 - 16) });  }   // skylten till höger om TA MED-kön, utanför gångarna
      for (const k of customers) list.push({ fy: k.y, draw: () => {
        if (k.car) {
          const mv = k.state === 'walk' || k.state === 'leave', fr = mv ? (tm * 12 | 0) % 2 : 0, by = mv && (tm * 12 | 0) % 4 === 0 ? -1 : 0;
          ctx.save(); ctx.beginPath(); ctx.rect(LANE.x0, 0, FW - LANE.x0, FH); ctx.clip();
          ctx.drawImage(carSprite(k.id % 5, fr), Math.round(k.x) - 17, Math.round(k.y) - 17 + by);
          ctx.restore();
          if (k.angry > 0) angryCloud(ctx, Math.round(k.x), Math.round(k.y) - 34, k.angry);
          return;
        }
        const moving = k.state === 'walk' || k.state === 'leave';
        const withBag = !!k.bag && k.state === 'leave';
        const frame = withBag ? [7, 9, 8, 9][Math.floor(tm * 8.5 + k.id * 0.37) % 4] : moving ? WALK_SEQ[Math.floor(tm * 8.5 + k.id * 0.37) % 4] : k.take ? (Math.sin(tm * 1.7 + k.id) > 0.93 ? 4 : 0) : k.state === 'eat' ? 6 : 5;
        const bag = withBag && (() => { const sp = bagSprite(k.bag[0], k.bag[1]); ctx.drawImage(sp, Math.round(k.x) - (sp.width >> 1) + (k.dir === 'right' ? 6 : k.dir === 'left' ? -6 : 0), Math.round(k.y) - 12 - (sp.height - 1)); });
        if (bag && k.dir === 'up') bag();
        const sk = k.shake > 0, jx = sk ? Math.round(Math.sin(tm * 46) * 1.4) : 0;   // skakar av sig: ±1 px fram och tillbaka
        const st8 = k.stomp > 0, jy = st8 ? -Math.round(Math.abs(Math.sin(tm * 17)) * 2) : 0;   // stampar: hoppar 0–2 px
        drawWet(ctx, k.x + jx, k.y + jy, k.wet, (c, x, y) => drawPerson(c, x, y, k.look, sk || st8 ? 'down' : moving ? k.dir : 'down', sk || st8 ? 0 : frame));
        if (st8 && jy === 0) { ctx.fillStyle = '#d8c8a8'; ctx.fillRect(Math.round(k.x) - 8, Math.round(k.y) - 1, 2, 1); ctx.fillRect(Math.round(k.x) + 6, Math.round(k.y) - 1, 2, 1); }   // dammpuffar
        if (k.angry > 0) angryCloud(ctx, Math.round(k.x), Math.round(k.y + jy) - 50, k.angry);
        if (bag && k.dir !== 'up') bag();
      } });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
      flushGauges(ctx);
      if (R) R.drawOutside(ctx);
      // värmelampan, slingan och neonen: glöden ovanpå med lighter, de levande lamporna varje bildruta
      const glow = cache.glow ||= lampGlow(stageN);
      if (glow) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.82 + Math.sin(tm * 1.3) * 0.12; ctx.drawImage(glow, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      drawLights(ctx, stageN, tm, -1);
      drawParts(ctx);
      for (const k of customers) if (k.state === 'sit' || k.state === 'order') drawOrderBubble(ctx, k);
      for (const k of customers) if (k.say && k.state !== 'gone') drawSay(ctx, k.x, Math.round(k.y) - 37, k.say.s, Math.min(1, k.say.t / 0.3));
      if (hover && !closing) {
        const w = textW(SMALL, hover.name) + 4;
        const hx = hover.k === 'bin' ? hover.bin.x : hover.k === 'bank' ? WS.x : hover.k === 'grill' ? SLOT_X[hover.slot] : hover.k === 'fry' ? BASK_X[hover.slot]
          : hover.k === 'warm' ? (WARM.x0 + WARM.x1) >> 1 : hover.k === 'bricka' ? PASS.trays : hover.k === 'pase' ? PASS.paper : hover.k === 'meny' ? MENU.x + (MENU.w >> 1) : hover.k === 'shake' ? SHAKE.x : 14;
        const hy = hover.k === 'bin' || hover.k === 'bank' ? 99 : hover.k === 'sopor' ? 74 : hover.k === 'shake' ? SHAKE.y0 - 16 : hover.k === 'meny' ? MENU.y + menuHt + 2 : 50;
        const x0 = Math.max(1, Math.min(FW - w - 1, Math.round(hx - w / 2)));
        ctx.fillStyle = 'rgba(30,20,24,0.88)'; ctx.fillRect(x0, hy, w, 9);
        ctxText(ctx, SMALL, hover.name, x0 + 2, hy + 2, '#ffd23f');
      }
      drawBadges(ctx);
      pops.draw(ctx);
      if (!closing && !card && !gast) drawGuide(ctx);
      if (gast && !closing) drawVisit(ctx);
      if (tm < 10 && !closing && !guideOn() && !gast) {
        const s2 = t('Biff på hällen - vänd - bröd, biff, pålägg - bricka eller påse!'), w = textW(SMALL, s2) + 8;
        ctx.globalAlpha = tm > 9 ? 10 - tm : 1;
        ctx.fillStyle = 'rgba(30,20,24,0.88)'; ctx.fillRect((FW - w) >> 1, 160, w, 10);
        ctxText(ctx, SMALL, s2, ((FW - w) >> 1) + 4, 163, '#ffd23f');
        ctx.globalAlpha = 1;
      }
      for (const c of coins) {
        const e = c.t * c.t * (3 - 2 * c.t), x = c.x0 + (COIN_TO[0] - c.x0) * e, y = c.y0 + (COIN_TO[1] - c.y0) * e - Math.sin(Math.PI * c.t) * 26;
        ctx.drawImage(ICONS.coin, Math.round(x) - 3, Math.round(y) - 3);
      }
      drawHud(ctx, s, gast ? { clock: clockText() } : { clock: clockText(), cash: Math.round(cashShown), today: bank });
      const f = Math.min(1, dayT() / DAY_LEN);
      ctx.fillStyle = '#3a2a20'; ctx.fillRect(0, 18, FW, 1);
      ctx.fillStyle = f > 0.85 ? '#ff6a4a' : '#ffd23f'; ctx.fillRect(0, 18, Math.round(FW * f), 1);
      if (!closing && !gast && !card) drawPauseBtn(ctx);
      if (card) drawCard(ctx);
      else if (paused && !closing) { drawPause(ctx); drawQuests(ctx, 196); }
      else if (!closing && tm < 6.5 && QUESTS.length && !guideOn()) drawQuests(ctx, 196, Math.min(1, (6.5 - tm) / 0.5));
      if (closing) {
        ctx.fillStyle = 'rgba(30,20,24,0.55)'; ctx.fillRect(0, 19, FW, FH - 19);
        const s3 = t('Stängt!'), w = textW(BIG, s3, 3);
        ctx.fillStyle = '#1e1418'; ctx.fillRect((FW >> 1) - (w >> 1) - 8, 84, w + 16, 37);
        ctx.fillStyle = '#d8392c'; ctx.fillRect((FW >> 1) - (w >> 1) - 6, 86, w + 12, 33);
        ctxText(ctx, BIG, s3, (FW >> 1) - (w >> 1), 92, '#fff4c0', 3);
        txt(ctx, t('Gäster {0} · Nöjda {1} · Kassa +{2}', res.guests, res.happy, kr(res.revenue + res.tips)), FW >> 1, 126, '#fff4c0', { align: 'center', shadow: '#1e1418' });
      }
    },
    _debug: null,
  };
  // åskmolnet med blixt och en ledsen min ovanför gästen som går
  function angryCloud(ctx, cx, y, left) {
    if (left < 0.5 && (tm * 10 | 0) % 2) return;   // blinkar bort på slutet
    const x = cx - 9;
    ctx.fillStyle = '#2a1c1e'; ctx.fillRect(x + 2, y - 1, 15, 8); ctx.fillRect(x + 1, y + 1, 17, 5); ctx.fillRect(x + 5, y - 3, 7, 3);
    ctx.fillStyle = '#7a7280'; ctx.fillRect(x + 2, y + 1, 15, 4); ctx.fillRect(x + 3, y, 13, 6); ctx.fillRect(x + 6, y - 2, 5, 3);
    ctx.fillStyle = '#9d96a4'; ctx.fillRect(x + 4, y, 6, 1); ctx.fillRect(x + 7, y - 2, 3, 1);
    if ((tm * 5 | 0) % 2) {   // blixten
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 9, y + 6, 2, 2); ctx.fillRect(x + 8, y + 8, 2, 1); ctx.fillRect(x + 8, y + 9, 3, 1); ctx.fillRect(x + 9, y + 10, 1, 2);
    }
    // ledsen min till vänster om molnet
    const fx = x - 10, fy = y;
    ctx.fillStyle = '#2a1c1e'; ctx.fillRect(fx + 1, fy - 1, 7, 9); ctx.fillRect(fx, fy, 9, 7);
    ctx.fillStyle = '#f0b429'; ctx.fillRect(fx + 1, fy, 7, 7); ctx.fillRect(fx + 2, fy - 0, 5, 7);
    ctx.fillStyle = '#2a1c1e'; ctx.fillRect(fx + 2, fy + 2, 1, 1); ctx.fillRect(fx + 6, fy + 2, 1, 1);
    ctx.fillRect(fx + 3, fy + 4, 3, 1); ctx.fillRect(fx + 2, fy + 5, 1, 1); ctx.fillRect(fx + 6, fy + 5, 1, 1);
  }
  function stepCust(k, dt) {
    if (k.stomp > 0) { k.stomp -= dt; return; }   // stampar i golvet innan den går
    if (k.shakeAt && k.state === 'walk' && k.x <= FW - 16) { k.shakeAt = false; k.shake = 1.3; k.dir = 'down'; R?.shake(k.x, k.y); say(k, 'in'); }
    if (k.shake > 0) { k.shake -= dt; if (k.state === 'walk') return; }
    const sp = (k.car ? 58 : k.state === 'walk' ? 36 : 42) * dt, wp = k.path[0];
    if (wp) {
      const dx = wp[0] - k.x, dy = wp[1] - k.y, d = Math.hypot(dx, dy);
      k.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      if (d <= sp) { k.x = wp[0]; k.y = wp[1]; k.path.shift(); if (!k.path.length) { if (k.state === 'walk') { k.state = k.car && k.spot === 1 ? 'order' : 'sit'; k.dir = k.car ? 'left' : 'down'; if (k.car && k.spot === 1) play('bell'); } else k.state = 'gone'; } }
      else { k.x += dx / d * sp; k.y += dy / d * sp; }
    } else k.state = k.state === 'walk' ? (k.car && k.spot === 1 ? 'order' : 'sit') : 'gone';
    if (k.car) k.dir = 'left';
  }

  // ---------- för testerna (tools/play-test.mjs, tools/shot.mjs) ----------
  api._debug = {
    res, stock,
    time: () => tm,
    setTime(v) { tm = v; },
    calm() { custIn = 1e9; },
    clearCustomers() { customers = []; },
    shake: () => ({ ...shake, has: HAS_SHAKE }),
    special: () => (special ? { kind: special.kind, at: +special.at.toFixed(1), done: special.done, queue: special.queue } : null),
    forceSpecial(kind) { special = { kind, at: 0, done: false, queue: 0, nextT: 0 }; startSpecial(); return special.done; },
    critics: () => customers.filter((k) => k.critic).map((k) => ({ id: k.id, wish: k.wish, take: k.take, fries: k.fries, drink: !!k.drink, state: k.state })),
    setDrink(id, v = true) { const k = customers.find((c) => c.id === id); if (k) k.drink = v; },
    endNow() { finish(); },
    walkIn(wish = 0, takeAway = false) { const k = spawn(false, wish, takeAway, false); return k ? k.id : null; },
    regnSay(kind = 'mitt') { const k = customers.find((c) => c.state === 'eat' || (c.state === 'sit' && lowRow(c))); if (k) say(k, kind); return k ? k.say.s : null; },
    regn: () => ({ regn, n: R ? R._n() : null, wet: customers.filter((k) => k.wet > 0).length, say: customers.filter((k) => k.say).map((k) => k.say.s), shake: customers.filter((k) => k.shake > 0).length }),
    forceCustomer(wish = 0, takeAway = false, fries = false) { const k = spawn(true, wish, takeAway, fries); return k ? { id: k.id, wish: k.wish, take: k.take, fries: k.fries } : null; },
    customers: () => customers.map((k) => ({ id: k.id, wish: k.wish, take: k.take, car: !!k.car, spot: k.spot ?? null, fries: k.fries, state: k.state, x: Math.round(k.x), y: Math.round(k.y), group: k.group, patience: +k.patience.toFixed(1) })),
    recipe: (i) => ({ ...menu[i] }),
    spot(id) {
      if (id === 'grill' || id === 'grill0') return [SLOT_X[0], PATTY_Y];
      if (/^grill\d$/.test(id)) return [SLOT_X[+id.slice(5)], PATTY_Y];
      if (/^fry\d?$/.test(id)) return [BASK_X[+(id.slice(3) || 0)], FR_OIL];
      if (id === 'warm') return [(WARM.x0 + WARM.x1) >> 1, WARM.tray];
      if (id === 'bank') return [WS.x, WS.y];
      if (id === 'bricka') return [PASS.trays, 66];
      if (id === 'pase') return [PASS.paper, 66];
      if (id === 'sopor') return [11, 90];
      const b = binById(id); return b ? [b.x, 116] : null;
    },
    servePointOf(id) { const k = customers.find((c) => c.id === id); return k ? servePoint(k) : null; },
    customerSpot(id) { const k = customers.find((c) => c.id === id); return k ? [Math.round(k.x), Math.round(k.y) - 20] : null; },
    idle: () => walker.path.length === 0,
    board: () => (board ? { bun: board.bun, patty: board.hasPatty ? board.patty : null, cheese: board.cheese, sauce: board.sauce, tops: [...board.tops] } : null),
    carrying: () => (carry ? { k: carry.k, kind: carry.b ? kindOf(carry.b) : -1, on: carry.on || null, fries: !!carry.fries, q: carry.b ? pattyQuality(carry.b.pq) : null } : null),
    grill: () => grill.map((g) => (g ? { id: g.id, side: g.side, ta: +g.ta.toFixed(2), tb: +g.tb.toFixed(2), okA: +g.okA.toFixed(2), okB: +g.okB.toFixed(2), burnA: +g.burnA.toFixed(2), burnB: +g.burnB.toFixed(2), a: g.a, parked: !!g.parked } : null)),
    baskets: () => baskets.map((b) => ({ down: b.down, t: +b.t.toFixed(2), n: b.n })),
    warm: () => warm,
    slots: () => ({ grill: SLOT_X.length, fry: BASK_X.length }),
    forceGrill(i = 0, id = 'notbiff', side = 'a', tt = 3) { const ok = 4; grill[i] = { id, side, ta: side === 'a' ? tt : 5, tb: side === 'b' ? tt : 0, okA: ok, burnA: ok + 4, okB: ok, burnB: ok + 4, a: side === 'b' ? 2 : null, b: null }; },
    forceFry(i = 0, tt = 6) { baskets[i].down = true; baskets[i].t = tt; baskets[i].n = 4; },
    forceWarm(n = 4) { warm = n; },
    forceBoard(i = 0, withPatty = true, nTops = 99) { const r = menu[i]; board = { bun: r.bun, patty: r.patty, hasPatty: withPatty, pq: { a: 2, b: 2 }, cheese: r.cheese, sauce: r.sauce, tops: r.tops.slice(0, nTops), closed: false }; },
    forceCarry(i = 0, on = 'bricka', fries = false) { const r = menu[i]; carry = { k: 'burger', b: perfect(r), on, fries, mark: i + 1 }; },
    place(x, y, dir = 'down') { walker.stop(); walker.px = x; walker.py = y; walker.dir = dir; },
    finishNow() { tm = DAY_LEN + tutT; },
    serveNow(id) { const k = customers.find((c) => c.id === id); if (k && carry) { serveTo(k, carry, false); carry = null; return true; } return false; },
    // fel burgare: receptet utan sista tillbehöret (eller osten) och med ett tillbehör från bänken som inte ska vara med
    serveWrong(id, extra = null) {
      const k = customers.find((c) => c.id === id); if (!k) return null;
      const r = menu[k.wish], b = { bun: r.bun, patty: r.patty, hasPatty: true, pq: { a: 2, b: 2 }, cheese: r.cheese, sauce: r.sauce, tops: [...r.tops] };
      if (b.tops.length) b.tops.pop(); else if (b.cheese) b.cheese = null; else b.sauce = null;
      if (extra) b.tops.push(extra);
      serveTo(k, { k: 'burger', b, on: k.take ? 'pase' : 'bricka', fries: k.fries }, false);
      return k.wrongShow ? { miss: k.wrongShow.miss, extra: k.wrongShow.extra } : null;
    },
    angerNow(id = null) { const k = customers.find((c) => (id == null ? c.state === 'sit' && !c.take : c.id === id)); if (!k) return null; k.patience = 0.01; return k.id; },
    angry: (id) => { const k = customers.find((c) => c.id === id); return k ? { state: k.state, stomp: +(k.stomp || 0).toFixed(2), angry: +(k.angry || 0).toFixed(2), red: k.table ? +(k.table.red || 0).toFixed(2) : null } : null; },
    hover: () => (hover ? { k: hover.k, id: hover.bin?.id || null, name: hover.name } : null),
    cookPos: () => ({ x: Math.round(walker.px), y: Math.round(walker.py) }),
    quests: () => QUESTS.map((x) => ({ id: x.id, n: x.n, kr: x.kr, txt: questText(x), done: questDone.has(x.id), p: questProgress(x, res).p })),
    pause: () => ({ paused, homeAsk, shown: Math.round(cashShown), bank, coins: coins.length, tm: +tm.toFixed(2) }),
    guide: () => ({ tut, tutServed, card: !!card, on: guideOn(), step: (() => { const k = focusCust(); return k ? guideStep(k) : null; })() }),
    closeCard() { card = null; },
    openCard(i = 0) { card = { sel: i }; },
    cook: () => (cook ? { x: Math.round(cook.w.px), y: Math.round(cook.w.py), busy: cook.busy } : null),
    waiter: () => (waiter ? { st: waiter.st, x: Math.round(waiter.w.px), y: Math.round(waiter.w.py), item: !!waiter.item } : null),
    passItems: () => passItems.map((p) => (p ? kindOf(p.b) : null)),
  };
  // ---------- TILLSAMMANS (1.1, samma som Pixel Pizza 0.3.0; Carl 13 dec: «man kan vara två i samma ställe och ha det
  // tillsammans … om man besöker caféet så ser man det … och allt som händer i realtid»). Värden kör dagen som vanligt;
  // vännerna som kommer in får en egen kock i samma kök (samma häll, fritös, bräda och gäster). Deras tryck kommer över
  // rummet (server/src/rum.js) och körs med withB(), som byter in deras kock, händer och arbetstimer. Värden skickar
  // läget tio gånger i sekunden; besökaren ritar bara det den får och simulerar ingenting.
  // Gemensam förlaga: D:\GamesProjects\tycoon-samspel\exempel\day-adapter.js
  const DIRS = ['down', 'up', 'left', 'right'];
  const r1 = (v) => Math.round((v || 0) * 10) / 10;
  const grOut = (g) => (g ? [g.id, g.side === 'a' ? 0 : 1, r1(g.ta), r1(g.tb), r1(g.okA), r1(g.burnA), r1(g.okB), r1(g.burnB), g.a ?? -1, g.parked ? 1 : 0] : 0);
  const grIn = (a) => (a ? { id: a[0], side: a[1] ? 'b' : 'a', ta: a[2], tb: a[3], okA: a[4], burnA: a[5], okB: a[6], burnB: a[7], a: a[8] < 0 ? null : a[8], b: null, parked: !!a[9] } : null);
  const baOut = (B) => [B.down ? 1 : 0, r1(B.t), B.n];
  const itemOut = (c) => c || 0;     // brödet, biffen och burgaren är små vanliga objekt: de skickas som de är
  const itemIn = (a) => a || null;
  const wOut = (W) => [Math.round(W.px), Math.round(W.py), Math.max(0, DIRS.indexOf(W.dir)), W.path.length > 0 || W.keyMove ? 1 : 0];
  const others = [];   // vännernas kockar: { kod, namn, w, look, carry, workT }
  const tittare = [];  // främlingar som tittar in (rollen gast): { kod, namn, look, w: { px, py } }
  const newTittare = (kod, namn) => ({ kod, namn: namn || '?', look: { ...makeLook(seedRng([...String(kod)].reduce((a, c) => (a * 37 + c.charCodeAt(0)) >>> 0, 3))), kid: false }, w: { px: FW - 10, py: FH - 6, dir: 'up', path: [] } });
  const myKod = G.V?.me?.()?.kod || null;
  // vännens kock: keps och förkläde som värdens, men i en egen färg ur vänkoden
  function guestLook(kod) {
    const n = [...String(kod)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const L = makeLook(seedRng(n)), col = ['#2f8f46', '#3a7bd5', '#e8b230', '#8a4ad0', '#e07a2a'][n % 5];
    return { ...L, kid: false, top: 'tee', shirt: '#f4f1ea', accent: col, hat: 'cap', cap: col, glasses: false, bag: null, phones: false, build: 5, apron: true, pants: '#2b3440', shoes: '#1c1c1c' };
  }
  function newBaker(kod, namn, at = [WS.x + 34, STAND_Y]) {
    const w = createWalker({ top: 96, bottom: FH - 5, spawn: at });
    w.setObstacles(obstacles);
    return { kod, namn: namn || '?', w, look: guestLook(kod), carry: null, workT: 0 };
  }
  // kör fn som kocken b (hans gångare, händer och arbetstimer)
  function withB(b, fn) {
    const sv = [walker, carry, workT];
    walker = b.w; carry = b.carry; workT = b.workT;
    try { fn(); } finally { b.carry = carry; b.workT = workT; walker = sv[0]; carry = sv[1]; workT = sv[2]; }
  }
  // namnskyltarna: en spelarikon och namnet ovanför varje spelares kock. Tryck på en som inte är din vän → vänförfrågan
  let badges = [];
  function drawBadges(ctx) {
    badges = [];
    const list = [...(gast ? [{ kod: gast.kod, namn: gast.namn, w: walker, vard: true }] : []), ...others, ...tittare];
    if (!list.length || closing) return;
    const placed = [];
    for (const b of list) {
      const self = b.kod === myKod, van = self || (b.vard && !besok?.gast) || !!G.V?.arVan?.(b.kod);
      const nm = self ? t('Du') : fit(b.namn, 60), w = textW(SMALL, nm) + 13 + (van ? 0 : 6);
      const x = Math.max(1, Math.min(FW - w - 1, Math.round(b.w.px) - (w >> 1)));
      let y = Math.max(20, Math.round(b.w.py) - 52);
      // två kockar på samma ställe: skyltarna staplas i stället för att hamna på varandra
      while (placed.some((q) => x < q.x + q.w + 1 && q.x < x + w + 1 && Math.abs(q.y - y) < 11)) y -= 11;
      placed.push({ x, y, w });
      ctx.fillStyle = self ? 'rgba(80,60,10,.9)' : 'rgba(23,21,26,.88)'; ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = self ? GOLD : '#8ad8ff'; ctx.fillRect(x, y + 9, w, 1);
      ctx.drawImage(ICONS.person, x + 2, y + 1);
      ctxText(ctx, SMALL, nm, x + 10, y + 2, self ? GOLD : '#e8f6ff');
      if (!van) ctx.drawImage(ICONS.plus, x + w - 6, y + 3);
      ctx.fillStyle = self ? GOLD : '#8ad8ff'; ctx.fillRect(Math.round(b.w.px), y + 10, 1, Math.max(2, Math.round(b.w.py) - 42 - y));
      if (!self) { badges.push({ kod: b.kod, namn: b.namn, x, y, w }); ui.add('spelare:' + b.kod, x, y - 1, w, 13, b); }
    }
  }
  const badgeAt = (x, y) => badges.some((b) => x >= b.x && x < b.x + b.w && y >= b.y - 1 && y < b.y + 12);
  function befriend(b) {
    if (!G.V?.me?.()) return;
    if (G.V.arVan(b.kod) || b.kod === DEMO_KOD) { pops.add(b.w?.px ?? FW >> 1, 150, t('{0} är din vän', b.namn), '#8ad8ff'); return; }
    playRaw('click');
    G.V.fraga(b.kod).then((j) => {
      if (!j.ok) pops.add(FW >> 1, 150, t('Det gick inte just nu'), '#ff6a6a');
      else { pops.add(FW >> 1, 150, j.vanner ? t('Ni är vänner nu: {0}', b.namn) : t('Förfrågan skickad till {0}', b.namn), '#8ee03c'); if (j.vanner) G.pushTill?.(); }
    });
  }

  // ----- värden -----
  let host = null;
  function openRoom() {
    if (besok || finished || !myKod) return;
    const conn = G.V.rum(myKod, {
      msg: hostMsg,
      stangd: (why) => {
        if (!host || host.conn !== conn) return;
        host.conn = null; others.length = 0; tittare.length = 0; net.on = false;
        if (!host.left && why !== 'ersatt') setTimeout(() => { if (host && !host.left && !host.conn) openRoom(); }, 4000);
      },
    });
    if (!conn) return;
    host = host || { left: false, sendT: 0, lookT: 0, looks: new Set() };
    host.conn = conn;
  }
  function sendInit() {
    host?.conn?.send({ t: 'init', save: { ...s, stock: { ...stock }, history: [], last: null } });
    host.looks.clear();
  }
  function hostMsg(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hej') {   // (åter)ansluten: de som redan är inne
      for (const a of m.alla || []) {
        if (a.vard || a.kod === myKod || others.some((b) => b.kod === a.kod) || tittare.some((b) => b.kod === a.kod)) continue;
        if (a.roll === 'gast') tittare.push(newTittare(a.kod, a.namn)); else others.push(newBaker(a.kod, a.namn));
      }
      net.on = others.length + tittare.length > 0;
      if (net.on) sendInit();
    } else if (m.t === 'in') {
      if (m.roll === 'gast') {
        if (!tittare.some((b) => b.kod === m.kod)) tittare.push(newTittare(m.kod, m.namn));
        pops.add(FW >> 1, 150, t('{0} tittar in', m.namn || '?'), '#8ad8ff');
      } else {
        if (!others.some((b) => b.kod === m.kod)) others.push(newBaker(m.kod, m.namn));
        pops.add(FW >> 1, 150, t('{0} kom in och steker med dig!', m.namn || '?'), '#8ad8ff');
      }
      net.on = true; sendInit(); playRaw('door');
      G.st8?.(m.roll === 'gast' ? 'titta_in' : 'besok_in');
    } else if (m.t === 'ut') {
      const i = others.findIndex((b) => b.kod === m.kod), j = tittare.findIndex((b) => b.kod === m.kod);
      if (i >= 0) { others.splice(i, 1); pops.add(FW >> 1, 150, t('{0} gick hem', m.namn || '?'), '#d8d2c0'); }
      if (j >= 0) tittare.splice(j, 1);
      net.on = others.length + tittare.length > 0;
    } else if (m.fran && m.roll !== 'gast' && (m.t === 'tap' || m.t === 'e')) {   // bara vänner får steka
      const b = others.find((o) => o.kod === m.fran);
      if (!b || closing || finished) return;
      if (m.t === 'tap') { const x = Number(m.x), y = Number(m.y); if (Number.isFinite(x) && Number.isFinite(y)) withB(b, () => tapAt(Math.max(0, Math.min(FW, x)), Math.max(0, Math.min(FH, y)))); }
      else withB(b, interactNearest);
    }
  }
  function hostTick(dt) {
    if (!host || !(others.length || tittare.length)) return;
    if (!card && !closing) for (const b of others) withB(b, () => { walker.update(dt); if (workT > 0) workT -= dt; });
    host.sendT -= dt; host.lookT -= dt;
    if (host.sendT > 0) return;
    host.sendT = 0.1;
    if (host.lookT <= 0) { host.looks.clear(); host.lookT = 3; }   // utseendena skickas om då och då (ett tappat meddelande)
    const cs = customers.map((k) => {
      const o = { i: k.id, x: Math.round(k.x), y: Math.round(k.y), d: Math.max(0, DIRS.indexOf(k.dir)), s: k.state, w: k.wish, k: k.take ? 1 : 0, f: k.fries ? 1 : 0, tb: k.take ? k.spot : tables.indexOf(k.table), p: r1(k.patience), pm: r1(k.pmax) };
      if (k.bag) o.b = k.bag;
      if (k.state === 'eat') { o.e = r1(k.eat); o.sv = k.served; o.sf = k.servedFries ? 1 : 0; }
      if (!host.looks.has(k.id)) { o.l = k.look; host.looks.add(k.id); }
      return o;
    });
    host.conn?.send({
      t: 's', d: r1(dayT()), cl: closing ? 1 : 0, cs, gr: grill.map(grOut), ba: baskets.map(baOut), wm: warm, bd: itemOut(board), tr: trashT > 0 ? 1 : 0,
      ps: passItems.map(itemOut), st: stock, rs: res,
      h: [...wOut(walker), itemOut(carry), workT > 0 ? 1 : 0],
      g: others.map((b) => [b.kod, b.namn, ...wOut(b.w), itemOut(b.carry), b.workT > 0 ? 1 : 0]),
      wt: waiter ? [...wOut(waiter.w), itemOut(waiter.item)] : 0,
      ck: cook ? wOut(cook.w) : 0,
      tt: tittare.map((b) => [b.kod, b.namn]),
      ev: net.ev.splice(0, 40),
    });
    if (net.ev.length > 200) net.ev.length = 0;
  }

  // ----- besökaren -----
  let visit = null, visitOff = null;
  function setW(W, a, snap) {
    W.tx = a[0]; W.ty = a[1]; W.dir = DIRS[a[2]] || 'down'; W.keyMove = !!a[3]; W.path = []; W.onArrive = null;
    if (snap || Math.hypot(W.px - a[0], W.py - a[1]) > 40) { W.px = a[0]; W.py = a[1]; }
  }
  function applySnap(m) {
    const first = !visit.got;
    visit.got = true; visit.quiet = 0;
    tutT = tm - (m.d || 0);
    closing = !!m.cl;
    const old = new Map(customers.map((k) => [k.id, k]));
    customers = (m.cs || []).map((c) => {
      let k = old.get(c.i);
      if (!k) k = { id: c.i, x: c.x, y: c.y, look: c.l || visit.looks.get(c.i) || lookFor('familjer') };
      if (c.l) { k.look = c.l; visit.looks.set(c.i, c.l); }
      k.tx = c.x; k.ty = c.y; k.dir = DIRS[c.d] || 'down'; k.state = c.s; k.wish = c.w; k.take = !!c.k; k.fries = !!c.f;
      if (k.take) k.spot = c.tb; else k.table = tables[c.tb] || tables[0];
      k.car = DRV && k.take;
      if (!k.take && !k.table) k.take = true;
      k.patience = c.p; k.pmax = c.pm || 1; k.bag = c.b || null; k.eat = c.e || 0; k.served = c.sv || null; k.servedFries = !!c.sf;
      return k;
    });
    (m.gr || []).forEach((a, i) => { if (i < grill.length) grill[i] = grIn(a); });
    (m.ba || []).forEach((a, i) => { if (i < baskets.length) Object.assign(baskets[i], { down: !!a[0], t: a[1], n: a[2] }); });
    warm = m.wm || 0; board = itemIn(m.bd); trashT = m.tr ? 0.3 : 0;
    (m.ps || []).forEach((a, i) => { if (i < 2) passItems[i] = itemIn(a); });
    if (m.st) Object.assign(stock, m.st);
    if (m.rs) Object.assign(res, m.rs);
    if (m.h) { setW(walker, m.h, first); carry = itemIn(m.h[4]); workT = m.h[5] ? 0.3 : 0; }
    const g = m.g || [];
    for (let i = others.length - 1; i >= 0; i--) if (!g.some((a) => a[0] === others[i].kod)) others.splice(i, 1);
    for (const a of g) {
      let b = others.find((o) => o.kod === a[0]);
      const isNew = !b;
      if (!b) { b = newBaker(a[0], a[1], [a[2], a[3]]); others.push(b); }
      setW(b.w, a.slice(2), isNew); b.carry = itemIn(a[6]); b.workT = a[7] ? 0.3 : 0;
    }
    if (waiter && m.wt) { setW(waiter.w, m.wt, first); waiter.item = itemIn(m.wt[4]); }
    if (cook && m.ck) setW(cook.w, m.ck, first);
    const tt = m.tt || [];
    for (let i = tittare.length - 1; i >= 0; i--) if (!tt.some((a) => a[0] === tittare[i].kod)) tittare.splice(i, 1);
    for (const a of tt) if (!tittare.some((b) => b.kod === a[0])) tittare.push(newTittare(a[0], a[1]));
    for (const e of m.ev || []) {
      if (e[0] === 'p') pops.add(e[1], e[2], e[3], e[4]);
      else if (e[0] === 's') playRaw(e[1], e[2] || undefined);
    }
  }
  function endVisit(msg) {
    if (!visit || visit.done) return;
    visit.done = true;
    try { besok?.conn.close(); } catch { /* redan stängd */ }
    G.goto('flerspelare', { msg });
  }
  function visitUpdate(dt) {
    tm += dt; pops.update(dt); updParts(dt);
    visit.quiet += dt;
    if (visit.quiet > 12) { endVisit(t('Tappade kontakten med {0}', besok.namn)); return; }
    loop('fras', !closing && grill.some((g) => g) ? 1 : 0);
    loop('bubbel', !closing && baskets.some((b) => b.down) ? 1 : 0);
    crowdLevel(crowdAt());
    // ånga, stänk och rök över hällen ritas här (värden skickar inte partiklarna)
    grill.forEach((g, i) => {
      if (!g || g.parked || closing) return;
      const burnt = g.side === 'a' ? sideState(g.ta, g.okA, g.burnA) === 3 : sideState(g.tb, g.okB, g.burnB) === 3;
      if (burnt && Math.random() < dt * 8) smoke(SLOT_X[i], PATTY_Y - 4);
      else if (Math.random() < dt * 3) steam(SLOT_X[i], PATTY_Y - 3);
      if (Math.random() < dt * 4) spit(SLOT_X[i], PATTY_Y - 2);
    });
    const ease = Math.min(1, dt * 12);
    const glide = (W) => { if (W.tx === undefined) return; W.px += (W.tx - W.px) * ease; W.py += (W.ty - W.py) * ease; };
    glide(walker); for (const b of others) glide(b.w); if (waiter) glide(waiter.w); if (cook) glide(cook.w);
    for (const k of customers) { if (k.tx === undefined) continue; k.x += (k.tx - k.x) * ease; k.y += (k.ty - k.y) * ease; }
    if (visit.tap) { visit.tap.t -= dt; if (visit.tap.t <= 0) visit.tap = null; }
  }
  function drawVisit(ctx) {
    const s2 = besok?.gast ? t('Du tittar in hos {0}', gast.namn) : t('Hos {0}', gast.namn), w = textW(SMALL, s2) + 16;
    ctx.fillStyle = 'rgba(23,21,26,.9)'; ctx.fillRect(4, 189, w, 11);
    ctx.drawImage(ICONS.person, 6, 191);
    ctxText(ctx, SMALL, s2, 14, 192, '#8ad8ff');
    btn(ctx, 'lamna', 4, 203, 52, 11, t('Gå hem'), { style: 'paper', font: SMALL });
    if (!visit.got) txt(ctx, t('Går in …'), FW >> 1, 150, '#fff4c0', { align: 'center', shadow: '#17151a' });
    if (visit.tap) { ctx.fillStyle = GOLD; const { x, y } = visit.tap, r = Math.round((0.4 - visit.tap.t) * 12); ctx.fillRect(x - r, y, 2 * r + 1, 1); ctx.fillRect(x, y - r, 1, 2 * r + 1); }
  }
  let botT = 2, meB = null;
  if (demo) {
    // demovännen: jag är vännens kock, värdens kock är en bot som följer guidens steg
    meB = newBaker(myKod || 'DU', t('Du')); others.push(meB);
    visit = { got: true, quiet: 0, done: false, looks: new Map(), tap: null };
  } else if (besok) {
    visit = { got: false, quiet: 0, done: false, looks: new Map(), tap: null };
    customers = []; walker.stop();
    besok.box.h = (m) => {
      if (m.t === 's') applySnap(m);
      else if (m.t === 'slut') endVisit(t('Dagen är slut hos {0}', besok.namn));
      else if (m.t === 'in' && m.kod !== myKod) pops.add(FW >> 1, 150, t('{0} kom in', m.namn || '?'), '#8ad8ff');
      else if (m.t === 'ut' && m.kod !== besok.kod) pops.add(FW >> 1, 150, t('{0} gick hem', m.namn || '?'), '#d8d2c0');
    };
    besok.box.c = (why) => endVisit(why === 'ersatt' ? t('Du gick in från en annan telefon') : t('{0} stängde för dagen', besok.namn));
  } else if (myKod) {
    // rummet öppnas när man har minst en vän (också om vännen läggs till mitt under dagen)
    if ((G.V.state.vanner || []).length) openRoom();
    else visitOff = G.V.on((stt) => { if (!host && stt.vanner.length && !finished) openRoom(); });
  }

  const baseUpdate = api.update, baseDown = api.down, baseClick = api.click, baseKey = api.key, baseMove = api.move;
  function demoTick(dt) {
    if (card || closing) return;
    for (const b of others) withB(b, () => { walker.update(dt); if (workT > 0) workT -= dt; });
    if (visit.tap) { visit.tap.t -= dt; if (visit.tap.t <= 0) visit.tap = null; }
    botT -= dt;
    if (botT > 0 || walker.path.length) return;
    botT = 0.8 + Math.random() * 0.9;
    const k = focusCust(), st2 = k && guideStep(k);
    if (st2 && !/Vänta|Wait/.test(st2.msg)) tapAt(st2.x, st2.y + 8);
  }
  api.besok = !!gast;
  api.update = (dt) => {
    if (besok) { visitUpdate(dt); return; }
    baseUpdate(dt);
    if (demo) demoTick(dt); else hostTick(dt);
  };
  api.down = (x, y) => {
    if (!gast) { baseDown(x, y); return; }
    if (card) { card = null; playRaw('click'); return; }
    if (closing || badgeAt(x, y)) return;
    if (onMenu(x, y)) { openMenuCard(x, y); return; }
    if (y >= 200 && x < 60) return;   // Gå hem-knappen
    visit.tap = { x: Math.round(x), y: Math.round(y), t: 0.4 };
    if (demo) { withB(meB, () => tapAt(x, y)); return; }
    if (besok.gast) { if (!visit.hint) { visit.hint = true; pops.add(FW >> 1, 150, t('Bli vänner för att steka ihop'), '#ffd23f'); } return; }
    besok.conn.send({ t: 'tap', x: Math.round(x), y: Math.round(y) });
  };
  api.click = (r) => {
    if (r.id.startsWith('spelare:')) { befriend(r.data); return; }
    if (gast) { if (r.id === 'lamna') { playRaw('click'); endVisit(''); } return; }
    baseClick(r);
  };
  api.key = (code) => {
    if (!gast) { baseKey(code); return; }
    if (card) { card = null; return; }
    if (code === 'Space' || code === 'KeyE' || code === 'Enter') { if (demo) withB(meB, interactNearest); else if (!besok.gast) besok.conn.send({ t: 'e' }); }
    if (code === 'Escape') endVisit('');
  };
  api.move = (x, y) => { baseMove(x, y); };
  // scenen byts (main.js goto): värden stänger rummet (besökarna får «slut»), besökaren går ut
  api.leave = () => {
    document.removeEventListener('visibilitychange', onVis);
    visitOff?.();
    if (host) { host.left = true; host.conn?.send({ t: 'slut' }); host.conn?.close(); host.conn = null; }
    if (besok && visit && !visit.done) { visit.done = true; try { besok.conn.close(); } catch { /* ok */ } }
  };
  api._debug.others = () => others.map((b) => ({ kod: b.kod, x: Math.round(b.w.px), y: Math.round(b.w.py), carry: b.carry?.k || null }));
  api._debug.tittare = () => tittare.map((b) => b.kod);
  api._debug.net = () => ({ others: others.map((b) => ({ kod: b.kod, x: Math.round(b.w.px), y: Math.round(b.w.py), carry: b.carry?.k || null })), tittare: tittare.length, host: !!host?.conn, visit: visit ? { got: visit.got } : null });

  if (tut) spawnTut(true); else if (!besok) spawn(true);   // en gäst väntar redan när vagnen öppnar (hos en vän kommer gästerna från värden)
  return api;
}
