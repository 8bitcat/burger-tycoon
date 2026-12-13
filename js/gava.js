// DAGENS GÅVA (SPELMENYER.md «Dagens belöning och streak», RETENTION.md «förlåtande streak»).
// Sju kort, ett per kalenderdag man öppnar gåvan. Kort 1–4 är pengar, kort 5 en mysterielåda, kort 7 det största.
// En missad dag tar aldrig bort något: kortserien fortsätter där den var. Sviten (dagar i rad) är en bonus ovanpå,
// +10 % per dag i rad, högst +100 %, och en missad dag nollar bara bonusen. Dagen räknas på telefonens datum.
// Gåvan läggs i kassan i sparfilen (save.cash) – den finns först när man har spelat en gång.
const KEY = 'burgertycoon-gava';
export const CARDS = [
  { kind: 'kr', n: 100 }, { kind: 'kr', n: 150 }, { kind: 'kr', n: 200 }, { kind: 'kr', n: 250 },
  { kind: 'box' }, { kind: 'kr', n: 350 }, { kind: 'kr', n: 600, big: true },
];
const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const yesterday = (ms = Date.now()) => { const d = new Date(ms); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); };

function read() {
  try { return { card: 0, last: '', run: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { card: 0, last: '', run: 0 }; }
}
function write(g) { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* ingen lagring */ } }

// läget just nu: vilket kort som står på tur, om det går att öppna i dag och sviten (dagar i rad med gåvan)
export function gift(now = Date.now()) {
  const g = read();
  const today = dayKey(now), claimed = g.last === today;
  const alive = claimed || g.last === yesterday(now);
  const run = alive ? g.run : 0;                        // sviten som gäller om man öppnar i dag
  const nextRun = claimed ? run : run + 1;
  return { card: g.card % 7, claimed, ready: !claimed, run: claimed ? g.run : run, nextRun, bonus: Math.min(1, 0.1 * Math.max(0, nextRun - 1)) };
}
export const bonusPct = (run) => Math.round(Math.min(1, 0.1 * Math.max(0, run - 1)) * 100);

// öppna dagens kort: lägger värdet i sparfilen och returnerar { card, kr, fries, run, pct } (null om redan öppnad)
export function claim(save, now = Date.now(), rnd = Math.random) {
  const st = gift(now);
  if (!st.ready || !save) return null;
  const c = CARDS[st.card];
  let kr = c.kind === 'kr' ? c.n : 300 + Math.round(rnd() * 8) * 50;   // mysterielådan: 300–700 kr
  const fries = c.kind === 'box' ? 20 : 0;                             // och tjugo portioner pommes
  const pct = bonusPct(st.nextRun);
  kr = Math.round(kr * (1 + pct / 100) / 5) * 5;
  save.cash += kr;
  if (fries) save.stock.potatis = (save.stock.potatis || 0) + fries;
  write({ card: (st.card + 1) % 7, last: dayKey(now), run: st.nextRun });
  return { card: st.card, kr, fries, run: st.nextRun, pct, box: c.kind === 'box' };
}
export const _gavaDebug = { reset() { write({ card: 0, last: '', run: 0 }); }, set(g) { write({ ...read(), ...g }); }, read };
