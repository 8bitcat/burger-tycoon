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
const IDEAS = {
  n_kyckling: ['Kycklingburgare', 'Chicken Burger'], n_halloumi: ['Halloumiburgare', 'Halloumi Burger'], n_wagyu: ['Wagyu Deluxe', 'Wagyu Deluxe'],
  n_baconcheese: ['Bacon Cheese', 'Bacon Cheese'], n_het: ['Hetsporren', 'Hot Spur'], n_hawaii: ['Hawaiiburgare', 'Aloha Burger'],
  n_bbq: ['BBQ-burgare', 'BBQ Smoker'], n_lok: ['Lökbomben', 'Onion Bomb'], n_blue: ['Blue Moon', 'Blue Moon'], n_allt: ['Allt i allo', 'The Works'],
  n_enkel: ['Grundaren', 'The Basic'], n_vagens: ['Vägens bästa', 'Highway Hero'], n_special: ['Husets special', 'House Special'],
  n_stekarens: ['Stekarens val', "Grill Cook's Pick"], n_lunch: ['Lunchkungen', 'Lunch King'],
};
export function ideaText(id) {
  const v = IDEAS[id];
  return v ? v[LANG === 'en' ? 1 : 0] : id;
}
