// Dagens uppdrag (rapporten 17 dec, s3): tre små mål per speldag som ger kassa. Vinterrushens utmaning är mallen.
// Uppdragen räknas fram ur sparfilens frö och dagens nummer, så de behöver inte sparas. Från dag 2 (dag 1 är guiden).
// Räknemålen (pommes, ta med, nöjda, dricks) blir klara under dagen; «inga …»-målen avgörs när dagen är slut.
import { seedRng } from './state.js';
import { t, kr } from './i18n.js';

const POOL = [
  { id: 'fries', txt: 'Sälj pommes till {0} gäster', n: (st) => 3 + st, count: (r) => r.fries },
  { id: 'take', txt: 'Ge {0} påsar till ta med', n: (st) => 2 + st, count: (r) => r.take || 0 },
  { id: 'happy', txt: 'Gör {0} gäster nöjda', n: (st) => 6 + 4 * st, count: (r) => r.happy },
  { id: 'tips', txt: 'Få {0} i dricks', n: (st) => 40 + 30 * st, count: (r) => r.tips, money: true },
  { id: 'noburn', txt: 'Bränn ingen biff', end: (r) => (r.burnt || 0) === 0 && r.guests >= 4 },
  { id: 'nowrong', txt: 'Ingen fel burgare', end: (r) => r.wrong === 0 && r.guests >= 4 },
  { id: 'noleft', txt: 'Ingen gäst går hem', end: (r) => r.left === 0 && r.guests >= 4 },
];
export const QUEST_KR = (stage) => 100 + 60 * (stage - 1);

export function questsFor(s, day = s.day) {
  if (!s || day < 2) return [];
  const rng = seedRng((s.seed || 1) * 31 + day * 7919);
  const pool = POOL.slice(), out = [];
  while (out.length < 3 && pool.length) {
    const q = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    if (q.end && out.some((o) => o.q.end)) continue;   // högst ett «inga …»-mål om dagen
    out.push({ id: q.id, n: q.n ? q.n(s.stage || 1) : 0, kr: QUEST_KR(s.stage || 1), q });
  }
  return out;
}
export const questText = (x) => t(x.q.txt, x.q.money ? kr(x.n) : x.n);
// under dagen: hur långt räknemålet har kommit (0–1) och om det är klart
export function questProgress(x, res) {
  if (x.q.end) return { p: 0, done: false, live: false };
  const c = x.q.count(res);
  return { p: Math.min(1, c / x.n), done: c >= x.n, live: true, c };
}
// när dagen är slut: vilka mål klarades
export function questsEnd(s, res, day = s.day) {
  return questsFor(s, day).map((x) => ({ id: x.id, n: x.n, kr: x.kr, ok: x.q.end ? x.q.end(res) : x.q.count(res) >= x.n, txt: questText(x) }));
}
