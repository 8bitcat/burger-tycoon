// Spelets texter på svenska och engelska. Svenskan är nyckeln; engelskan slås upp i EN.
// Språket väljs på startskärmen (sparas per enhet i 'burgertycoon.lang'); utan val gäller enhetens
// språk – svenska om det börjar på "sv", annars engelska. Byte av språk laddar om sidan, eftersom
// pixeltexterna cachas i bilder.
import { EN } from './i18n-en.js';

const LANG_KEY = 'burgertycoon.lang';
function pick() {
  try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'sv' || q === 'en') return q; } catch { /* ingen URL */ }
  try { const s = localStorage.getItem(LANG_KEY); if (s === 'sv' || s === 'en') return s; } catch { /* privat läge */ }
  const nav = (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'sv';
  return /^sv\b/i.test(nav) ? 'sv' : 'en';
}
export const LANG = pick();
export function setLang(id) {
  try { localStorage.setItem(LANG_KEY, id); } catch { /* privat läge */ }
  location.reload();
}

// t('Text {0} och {1}', a, b)
export function t(s, ...vals) {
  let out = LANG === 'en' && typeof EN[s] === 'string' ? EN[s] : s;
  if (vals.length) out = out.replace(/\{(\d)\}/g, (_, i) => String(vals[+i] ?? ''));
  return out;
}
// kronor: "45:-" på svenska, "45 kr" på engelska
export const kr = (n) => (LANG === 'en' ? `${Math.round(n)} kr` : `${Math.round(n)}:-`);

// namnförslag från taste.js → text
const PART_SV = { skinka: 'Skinka', ananas: 'Ananas', champinjoner: 'Svamp', kebab: 'Kebab', salami: 'Salami', oliver: 'Oliv', paprika: 'Paprika', lok: 'Lök', tryffel: 'Tryffel', nduja: 'Nduja', rucola: 'Ruccola', fikon: 'Fikon' };
const PART_EN = { skinka: 'Ham', ananas: 'Pineapple', champinjoner: 'Mushroom', kebab: 'Kebab', salami: 'Salami', oliver: 'Olive', paprika: 'Pepper', lok: 'Onion', tryffel: 'Truffle', nduja: 'Nduja', rucola: 'Arugula', fikon: 'Fig' };
export function ideaText(id) {
  const [k, arg] = id.split(':');
  const P = LANG === 'en' ? PART_EN : PART_SV;
  switch (k) {
    case 'n_bbq': return LANG === 'en' ? 'BBQ Special' : 'BBQ-pizza';
    case 'n_cheddar': return LANG === 'en' ? 'Cheddar Melt' : 'Cheddarpizza';
    case 'n_allt': return LANG === 'en' ? 'The Works' : 'Allt i allo';
    case 'n_vild': return LANG === 'en' ? 'Wild Card' : 'Vilda västern';
    case 'n_bagarens': return LANG === 'en' ? `Baker's ${P[arg]}` : `Bagarens ${P[arg].toLowerCase()}`;
    case 'n_hålets': return LANG === 'en' ? `${P[arg]} Hole` : `Hålets ${P[arg].toLowerCase()}`;
    case 'n_heta': return LANG === 'en' ? `Hot ${P[arg]}` : `Heta ${P[arg].toLowerCase()}`;
    case 'n_special': return LANG === 'en' ? 'House Special' : 'Husets special';
    case 'n_favorit': return LANG === 'en' ? 'Local Favourite' : 'Kvartersfavorit';
    case 'n_nonnas': return LANG === 'en' ? "Nonna's" : 'Nonnas pizza';
    default: return id;
  }
}
