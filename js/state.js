// Sparfilen och spelets ekonomi: kassa, lager, meny, historik, personal, lokalsteg.
// Sparas i localStorage under 'burgertycoon.save' med ett versionsfält (v) så att äldre
// sparfiler kan uppgraderas i migrate().
import { FIRST_NAMES } from './core/people.js';
import { KITCHEN, FRY_BATCH, WARM_MAX, DECOR, CHAIN_KR } from './data.js';
import { owns } from './kop.js';
import { START, STAGES, HIRE_RULE, ING, INGREDIENTS, PACK, BENCH_LEFT, BENCH_RIGHT, costOf, recipeKey, needsOf } from './data.js';

export const SAVE_KEY = 'burgertycoon.save';
export const SAVE_V = 1;

export function seedRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let uid = 1;
const newId = () => 'p' + Date.now().toString(36) + (uid++);

export function newGame() {
  return {
    v: SAVE_V,
    day: 1,
    phase: 'day',                 // 'day' = nästa dag väntar, 'evening' = kvällsmenyn efter en dag
    cash: START.cash,
    stage: 1,
    stock: Object.fromEntries(INGREDIENTS.map((i) => [i.id, START.stock[i.id] || 0])),
    menu: START.menu.map((p) => ({ ...p, tops: [...p.tops], id: newId() })),
    fries: START.fries,           // pommespriset
    friesSold: 0,
    happyTotal: 0,
    guestsTotal: 0,
    history: [],                  // en rad per spelad dag
    last: null,                   // senaste dagens resultat (visas i kvällsmenyn)
    staff: [],                    // anställda
    guideDone: false,             // guiden första dagen (1.0.1)
    guide: null,                  // pilarna: null = på de tre första dagarna, sedan Guide-knappen
    fiveStarDays: 0,              // antal 5-stjärniga dagar (första ger betygsfrågan)
    seed: (Math.random() * 0x7fffffff) | 0,
    created: Date.now(),
  };
}

// Uppgradera en äldre sparfil till nuvarande version (v1 är första; fler steg läggs till här)
export function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  if (!s.v) s.v = 1;
  const base = newGame();
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  for (const i of INGREDIENTS) if (typeof s.stock[i.id] !== 'number') s.stock[i.id] = 0;
  s.v = SAVE_V;
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch { return null; }
}
export function save(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; }
}
export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch { /* inget att göra */ } }

export const stageOf = (s) => STAGES[Math.min(STAGES.length, s.stage) - 1];
export const nextStage = (s) => STAGES[s.stage] || null;
// menyplatserna (lokalen + köpet «Fler menyplatser» + köpta för kassan, högst 12) räknas i menyplats.js

// ---------- grossisten ----------
export const packPrice = (id) => ING[id].cost * PACK;
export function buy(s, id, packs = 1) {
  const price = packPrice(id) * packs;
  if (s.cash < price) return false;
  s.cash -= price;
  s.stock[id] = (s.stock[id] || 0) + PACK * packs;
  return true;
}
// Råvarorna som menyn använder (pommes alltid)
export function menuIngredients(s) {
  const set = new Set(['potatis']);
  for (const p of s.menu) needsOf(p).forEach((id) => set.add(id));
  return set;
}
// Fyll på allt menyn behöver till minst `goal` portioner – så långt kassan räcker
export function restockAll(s, goal = 20) {
  let spent = 0;
  for (const id of menuIngredients(s)) {
    while ((s.stock[id] || 0) < goal && s.cash >= packPrice(id)) { spent += packPrice(id); buy(s, id); }
  }
  return spent;
}
export const canCook = (stock, p) => needsOf(p).every((id) => stock[id] > 0);

// ---------- menyn ----------
// Disken: vänster sida bröd och biffar, höger sida ost, såser och grönsaker (i den ordningen)
const KIND_ORDER = { brod: 0, biff: 1, ost: 2, sas: 3, top: 4 };
export function benchIds(menu) {
  const ids = [...new Set(menu.flatMap(needsOf))].sort((a, b) => KIND_ORDER[ING[a].kind] - KIND_ORDER[ING[b].kind] || INGREDIENTS.indexOf(ING[a]) - INGREDIENTS.indexOf(ING[b]));
  const left = ids.filter((id) => ['brod', 'biff'].includes(ING[id].kind));
  const right = ids.filter((id) => !['brod', 'biff'].includes(ING[id].kind));
  return { left, right, ok: left.length <= BENCH_LEFT && right.length <= BENCH_RIGHT };
}
export function setMenuBurger(s, slot, p) {
  const key = recipeKey(p);
  const dup = s.menu.findIndex((q, i) => i !== slot && recipeKey(q) === key);
  if (dup >= 0) return 'dup';
  // disken rymmer sju bröd/biffar och nio pålägg – fler sorter går inte att ha framme samtidigt
  const next = s.menu.map((q, i) => (i === slot ? p : q));
  if (slot >= s.menu.length) next.push(p);
  if (!benchIds(next).ok) return 'bench';
  const entry = { id: s.menu[slot]?.id || newId(), name: p.name, bun: p.bun, patty: p.patty, cheese: p.cheese, sauce: p.sauce, tops: [...p.tops], price: p.price };
  if (slot >= s.menu.length) s.menu.push(entry); else s.menu[slot] = entry;
  return 'ok';
}
export function removeMenuBurger(s, slot) { if (s.menu.length > 1) s.menu.splice(slot, 1); }
export const marginOf = (p) => p.price - costOf(p);

// ---------- dagen ----------
// Bokför en spelad dag: res = { guests, happy, left, revenue, tips, used (kr), stock }
export function endDay(s, res) {
  const st = stageOf(s);
  const wages = s.staff.reduce((a, e) => a + e.wage, 0);
  const row = {
    day: s.day, stage: s.stage, guests: res.guests, happy: res.happy, left: res.left, wrong: res.wrong || 0, closed: res.closed || 0,
    revenue: res.revenue, tips: res.tips, used: res.used, rent: st.rent, wages,
  };
  row.profit = row.revenue + row.tips - row.used - row.rent - row.wages;
  row.stars = dayStars(row);
  if (res.critic) { row.critic = res.critic; row.stars = Math.max(1, Math.min(5, row.stars + res.critic)); }   // matkritikern: +1 eller −1 stjärna (s5)
  // veckotävlingen (s8): nöjda gäster den här veckan (telefonens tid)
  { const wk = isoWeek(); if (!s.vecka || s.vecka.k !== wk) s.vecka = { k: wk, p: 0 }; s.vecka.p += res.happy || 0; }
  if (st.chain) { row.chain = chainKr(s); s.cash += row.chain; }   // Kedjan: de lämnade lokalerna ger kassa varje kväll (s7)
  if (row.stars === 5) s.fiveStarDays = (s.fiveStarDays || 0) + 1;
  s.stock = { ...res.stock };
  s.cash += row.revenue + row.tips - row.rent - row.wages;
  s.happyTotal += res.happy;
  s.guestsTotal += res.guests;
  s.history.push(row);
  if (s.history.length > 60) s.history.shift();
  s.last = row;
  s.day += 1;
  s.phase = 'evening';
  return row;
}

// Dagens betyg (1–5 stjärnor): andelen nöjda av alla som kom in och ville ha mat (fel burgare och gäster som
// gick hem drar ner; gäster som satt kvar vid stängning räknas inte). 5 stjärnor kräver minst 6 gäster.
export function dayStars(r) {
  const all = r.guests + r.left + (r.wrong || 0);
  if (!all) return 1;
  const q = r.happy / all;
  if (q >= 0.9 && r.guests >= 6) return 5;
  return q >= 0.75 ? 4 : q >= 0.55 ? 3 : q >= 0.35 ? 2 : 1;
}

// Kedjan (s7): vad de lämnade lokalerna ger per kväll, [{ name, kr }]
export const chainRows = (s) => (stageOf(s).chain ? STAGES.filter((x) => x.n < stageOf(s).n).map((x) => ({ name: x.name, kr: CHAIN_KR[x.n - 1] || 0 })) : []);
export const chainKr = (s) => chainRows(s).reduce((a, r) => a + r.kr, 0);

// ISO-veckan i telefonens tid, '2026-W51' (samma regel som servern, server/src/vanner.js isoVecka)
export function isoWeek(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const y = x.getFullYear(), w1 = new Date(y, 0, 4);
  const w = 1 + Math.round(((x - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
export const weekScore = (s) => (s?.vecka && s.vecka.k === isoWeek() ? s.vecka.p : 0);

// ---------- lokalsteget ----------
export function stageReady(s) {
  const nx = nextStage(s);
  if (!nx) return null;
  const staffOk = s.staff.length >= (nx.needStaff || 0);
  return { stage: nx, cashOk: s.cash >= nx.cost, happyOk: s.happyTotal >= nx.needHappy, staffOk, ok: s.cash >= nx.cost && s.happyTotal >= nx.needHappy && staffOk };
}
export function upgradeStage(s) {
  const r = stageReady(s);
  if (!r || !r.ok) return false;
  s.cash -= r.stage.cost;
  s.stage = r.stage.n;
  return true;
}

// ---------- köket (rapporten 17 dec, s2) ----------
export const kitchenLevel = (s, id) => (s.kitchen && s.kitchen[id]) || 0;
export function kitchenNext(s, id) { const k = KITCHEN.find((x) => x.id === id); return k ? k.lv[kitchenLevel(s, id)] || null : null; }
export function buyKitchen(s, id) {
  const nx = kitchenNext(s, id);
  if (!nx || s.cash < nx.cost) return false;
  s.cash -= nx.cost; s.kitchen = { ...(s.kitchen || {}), [id]: kitchenLevel(s, id) + 1 };
  return true;
}
// det köket ger under dagen
export function kitchenFx(s) {
  const L = (id) => kitchenLevel(s, id);
  return {
    heat: [1, 1.15, 1.3][L('grill')] * (owns('guldkok') ? 1.2 : 1),   // Guldköket (köp, rapporten 17 dec, p7): +20 %
    extraBasket: owns('guldkok') ? 1 : 0,                               // … och en extra frityrkorg
    fryBatch: FRY_BATCH + (L('fry') >= 1 ? 2 : 0),
    frySpeed: L('fry') >= 2 ? 1.25 : 1,
    warmMax: WARM_MAX + (L('lamp') >= 1 ? 4 : 0),
    tipMul: [1, 1.25, 1.5][L('kassa')],
  };
}

// ---------- inredningen (rapporten 17 dec, s6) ----------
export const goldDecor = () => owns('inredning');
export const hasDecor = (s, id) => goldDecor() || !!(s.decor && s.decor[id]);
export function buyDecor(s, id) {
  const d = DECOR.find((x) => x.id === id);
  if (!d || hasDecor(s, id) || s.cash < d.cost) return false;
  s.cash -= d.cost; s.decor = { ...(s.decor || {}), [id]: 1 };
  return true;
}
export const decorPatience = (s) => DECOR.reduce((a, d) => a + (hasDecor(s, d.id) ? d.pat : 0), 0) + (owns('vinterpass') ? 2 : 0);   // julgranen (Vinterpasset)
// det rummet ritar: { vaxter, neon, blommor, guld }
export const decorLook = (s) => { const o = { guld: goldDecor(), gran: owns('vinterpass') }; for (const d of DECOR) o[d.id] = hasDecor(s, d.id); return o; };

// ---------- personalen ----------
// Två roller (Carl 2026-12-13): kocken steker och friterar, servitören bär ut och tar betalt. En av varje.
// Tre sökande per roll ur sparfilens frö (samma kort tills någon anställs). look = frö till figuren.
// Kocken: speed = snabbhet, friendly = noggrannhet. Servitören: speed = snabbhet, friendly = vänlighet.
export const ROLES = ['kock', 'servitor'];
const roleOf = (e) => (e.role === 'kassor' ? 'servitor' : e.role);
export const hasRole = (s, role) => s.staff.some((e) => roleOf(e) === role);
export const openRoles = (s) => ROLES.filter((r) => !hasRole(s, r));
export function applicants(s, role = openRoles(s)[0] || 'servitor') {
  const rng = seedRng(s.seed + 977 * (s.staff.length + 1) + (role === 'kock' ? 31337 : 0));
  const out = [];
  for (let i = 0; i < 3; i++) {
    const speed = 1 + Math.floor(rng() * 5), friendly = 1 + Math.floor(rng() * 5);
    const wage = Math.round(((role === 'kock' ? 100 : 90) + 14 * (speed + friendly) + rng() * 20) / 5) * 5;
    let nameIx = Math.floor(rng() * 1e6);
    const taken = (ix) => out.concat(s.staff).some((o) => o.nameIx % FIRST_NAMES.length === ix % FIRST_NAMES.length);
    for (let k = 0; k < 20 && taken(nameIx); k++) nameIx = Math.floor(rng() * 1e6);
    out.push({ id: 'a' + i, role, nameIx, lookSeed: Math.floor(rng() * 0x7fffffff), speed, friendly, wage });
  }
  return out;
}
export const weekWage = (wage) => wage * 7;
// Första lokalen (Plåtvagnen) är alltid solo: där kan man inte anställa alls.
export const hireLocked = (s) => !!stageOf(s).solo;
export const hireUnlockStage = (s) => STAGES.find((st) => st.n > s.stage && !st.solo) || null;
// Anställ-mätarna: kassa mot 2 veckolöner (billigaste sökande till rollen) och snittet gäster.
// full = både kock och servitör är anställda.
export function hireMeters(s, role = openRoles(s)[0] || 'servitor') {
  const locked = hireLocked(s);
  const apps = applicants(s, role);
  const minWage = Math.min(...apps.map((a) => a.wage));
  const needCash = HIRE_RULE.weeks * weekWage(minWage);
  const recent = s.history.slice(-HIRE_RULE.days);
  const avg = recent.reduce((a, r) => a + r.guests, 0) / HIRE_RULE.days;
  return {
    role, cash: s.cash, needCash, cashOk: s.cash >= needCash,
    avg, needAvg: HIRE_RULE.guestsAvg, avgOk: avg >= HIRE_RULE.guestsAvg,
    locked,
    open: !locked && s.cash >= needCash && avg >= HIRE_RULE.guestsAvg,
    full: openRoles(s).length === 0,
    roleFull: hasRole(s, role),
  };
}
export function hire(s, a) {
  const m = hireMeters(s, a.role);
  if (!m.open || m.roleFull) return false;
  if (s.cash < HIRE_RULE.weeks * weekWage(a.wage)) return false;
  s.staff.push({ ...a, id: newId(), hiredDay: s.day });
  return true;
}
