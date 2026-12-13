// Smakprofil → betyg per kundgrupp, provpanelens kommentarer och namnförslag.
// Ingen DOM här (Node-testerna läser filen också).
import { ING, GROUPS, GROUP } from './data.js';

// Pizzans smakprofil: summan av degen, såsen, osten och påläggen
export function profileOf(p) {
  const P = [0, 0, 0, 0, 0];
  const add = (id) => ING[id].taste.forEach((v, i) => { P[i] += v; });
  add('deg');
  if (p.sauce) add(p.sauce);
  if (p.cheese) add(p.cheese);
  for (const t of p.tops) add(t);
  return P;
}
const sat = (v) => (Math.min(v, 4) - 1.5) / 2;
const has = (p, t) => p.tops.includes(t);

// Betyg 1–5 (decimaltal) och skälen bakom, för en grupp. price = pizzans pris i kronor.
export function rateFor(p, gid, price = p.price) {
  const g = GROUP[gid], P = profileOf(p), why = [];
  let s = 2.8;
  P.forEach((v, i) => { s += g.like[i] * sat(v); });
  const n = p.tops.length;
  if (n === 0) { s += g.plain; if (g.plain < 0) why.push([0.5, 'trakig']); }
  if (n >= 4 && gid === 'barn') { s -= 0.4; why.push([0.4, 'formycket']); }
  if (!p.cheese) { s -= 1.0; why.push([1.2, 'ingenost']); }
  if (!p.sauce) { s -= 0.8; why.push([1.0, 'ingensas']); }
  if (has(p, 'ananas') && has(p, 'kebab')) {
    const d = { pensionarer: -1.2, familjer: -0.6, barn: -0.2, studenter: 0.3 }[gid];
    s += d; if (d < 0) why.push([1.1, 'ananaskebab']);
  }
  if (has(p, 'ananas') && has(p, 'oliver')) { s -= 0.6; why.push([0.8, 'ananasoliver']); }
  if (gid === 'barn') for (const t of ['oliver', 'lok']) if (has(p, t)) { s -= 0.6; why.push([0.9, 'usch_' + t]); }
  if (P[1] > 4.2) { s -= (P[1] - 4.2) * 0.6; why.push([0.8 + (P[1] - 4.2), 'salt']); }
  if (P[3] > 4.6 && gid !== 'studenter') { s -= (P[3] - 4.6) * 0.5; why.push([0.7 + (P[3] - 4.6), 'fet']); }
  if (P[2] > 2 && g.like[2] < 0) why.push([0.6 + P[2] * 0.2, 'stark']);
  if (P[4] > 3 && g.like[4] > 0.5) why.push([0.45, 'frasch']);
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

// Namnförslag ur påläggen. Returnerar nycklar/namn; i18n.js översätter de generiska delarna.
const CLASSIC = [
  [['skinka', 'ananas'], 'Hawaii'], [['skinka', 'champinjoner'], 'Capricciosa'], [['skinka'], 'Vesuvio'],
  [['kebab'], 'Kebabpizza'], [['salami'], 'Salamino'], [['champinjoner'], 'Funghi'], [['oliver'], 'Napoli'],
  [['paprika', 'lok'], 'Ortolana'], [['salami', 'paprika'], 'Diavola'], [['ananas'], 'Tropicana'],
];
export function nameIdeas(p) {
  const out = [];
  const key = [...p.tops].sort().join(',');
  for (const [tops, nm] of CLASSIC) if ([...tops].sort().join(',') === key) out.push(nm);
  if (!p.tops.length && p.sauce === 'tomat' && p.cheese === 'mozzarella') out.push('Margherita');
  if (!p.tops.length && p.sauce === 'tomat' && !p.cheese) out.push('Marinara');
  if (p.sauce === 'vit') out.push('Bianca');
  if (p.sauce === 'bbq') out.push('n_bbq');
  if (p.cheese === 'cheddar') out.push('n_cheddar');
  if (p.tops.length >= 4) out.push('n_allt', 'Quattro');
  if (p.tops.includes('kebab') && p.tops.includes('ananas')) out.push('n_vild');
  const main = p.tops[0];
  if (main) out.push('n_bagarens:' + main, 'n_hålets:' + main, 'n_heta:' + main);
  out.push('n_special', 'n_favorit', 'n_nonnas');
  return [...new Set(out)];
}
