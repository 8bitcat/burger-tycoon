// Smakprofil → betyg per kundgrupp, provpanelens kommentarer och namnförslag.
// Ingen DOM här (Node-testerna läser filen också).
import { ING, GROUPS, GROUP } from './data.js';

// Burgarens smakprofil: summan av brödet, biffen, osten, såsen och grönsakerna
export function profileOf(p) {
  const P = [0, 0, 0, 0, 0];
  const add = (id) => ING[id].taste.forEach((v, i) => { P[i] += v; });
  add(p.bun); add(p.patty);
  if (p.cheese) add(p.cheese);
  if (p.sauce) add(p.sauce);
  for (const t of p.tops) add(t);
  return P;
}
const sat = (v) => (Math.min(v, 4.5) - 1.8) / 2.2;
const has = (p, t) => p.tops.includes(t);

// Betyg 1–5 (decimaltal) och skälen bakom, för en grupp. price = burgarens pris i kronor.
export function rateFor(p, gid, price = p.price) {
  const g = GROUP[gid], P = profileOf(p), why = [];
  let s = 2.8;
  P.forEach((v, i) => { s += g.like[i] * sat(v); });
  const n = p.tops.length;
  if (n === 0) { s += g.plain; if (g.plain < 0) why.push([0.5, 'trakig']); }
  if (n >= 4 && gid === 'barn') { s -= 0.4; why.push([0.4, 'formycket']); }
  if (!p.sauce) { s -= 0.9; why.push([1.1, 'ingensas']); }
  if (!p.cheese && gid === 'barn') { s -= 0.3; why.push([0.5, 'ingenost']); }
  if (gid === 'hantverkare' && p.patty === 'notbiff' && (has(p, 'bacon') || p.cheese)) { s += 0.3; }
  if (gid === 'hantverkare' && p.patty === 'kyckling' && !has(p, 'bacon')) { s -= 0.3; why.push([0.5, 'liten']); }
  if (has(p, 'ananas') && has(p, 'jalapeno')) {
    const d = { familjer: -0.4, barn: -0.6, studenter: 0.4, hantverkare: -0.2 }[gid];
    s += d; if (d < 0) why.push([1.0, 'ananasjala']);
  }
  if (p.patty === 'halloumi' && has(p, 'bacon')) { s -= 0.5; why.push([0.8, 'halloumibacon']); }
  if (gid === 'barn') for (const t of ['jalapeno', 'rodlok', 'gurka']) if (has(p, t)) { s -= 0.5; why.push([0.9, 'usch_' + t]); }
  if (P[1] > 4.6) { s -= (P[1] - 4.6) * 0.6; why.push([0.8 + (P[1] - 4.6), 'salt']); }
  if (P[3] > 5 && gid !== 'hantverkare' && gid !== 'studenter') { s -= (P[3] - 5) * 0.5; why.push([0.7 + (P[3] - 5), 'fet']); }
  if (P[2] > 2 && g.like[2] < 0) why.push([0.6 + P[2] * 0.2, 'stark']);
  if (P[4] > 3 && g.like[4] > 0.4) why.push([0.45, 'frasch']);
  const delta = (price - g.budget) / g.budget;
  if (delta > 0) { s -= delta * 3.5; if (delta > 0.2) why.push([0.6 + delta * 2, 'dyr']); }
  else { s += Math.min(0.45, -delta * 1.0); if (delta < -0.2 && gid === 'studenter') why.push([0.5, 'billig']); }
  return { v: Math.max(1, Math.min(5, s)), why };
}
export const starsFor = (p, gid, price) => Math.max(1, Math.min(5, Math.round(rateFor(p, gid, price).v)));
export const ratingsOf = (p, price) => Object.fromEntries(GROUPS.map((g) => [g.id, starsFor(p, g.id, price)]));

// Provpanelens kommentar (en nyckel som översätts i i18n.js)
export function commentFor(p, gid, price, rng = Math.random) {
  const r = rateFor(p, gid, price), st = Math.round(r.v);
  const neg = r.why.filter(([, k]) => !['frasch', 'billig'].includes(k)).sort((a, b) => b[0] - a[0]);
  if (st <= 3 && neg.length) return 'k_' + neg[0][1];
  const pos = r.why.find(([, k]) => k === 'frasch' || k === 'billig');
  if (st >= 4 && pos && rng() < 0.6) return 'k_' + pos[1];
  if (st >= 5) return gid === 'barn' ? 'k_barnen' : rng() < 0.5 ? 'k_basta' : 'k_mums';
  if (st === 4) return neg.length && rng() < 0.4 ? 'k_' + neg[0][1] : rng() < 0.5 ? 'k_god' : 'k_godig';
  if (st === 3) return 'k_okej';
  return 'k_nej';
}

// Namnförslag ur innehållet. Returnerar nycklar/namn; i18n.js översätter de generiska delarna.
export function nameIdeas(p) {
  const out = [];
  if (p.patty === 'kyckling') out.push('n_kyckling');
  if (p.patty === 'halloumi') out.push('n_halloumi');
  if (p.patty === 'wagyu') out.push('n_wagyu');
  if (p.tops.includes('bacon') && p.cheese) out.push('n_baconcheese');
  if (p.tops.includes('jalapeno') || p.sauce === 'chipotle') out.push('n_het');
  if (p.tops.includes('ananas')) out.push('n_hawaii');
  if (p.sauce === 'bbq') out.push('n_bbq');
  if (p.tops.includes('stektlok') || p.tops.includes('karamell')) out.push('n_lok');
  if (p.cheese === 'blamogel') out.push('n_blue');
  if (p.tops.length >= 4) out.push('n_allt');
  if (!p.tops.length && !p.cheese) out.push('n_enkel');
  out.push('n_vagens', 'n_special', 'n_stekarens', 'n_lunch');
  return [...new Set(out)];
}
