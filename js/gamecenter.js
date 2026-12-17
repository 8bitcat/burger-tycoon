// Game Center i iPhone-appen (1.1): topplistor, prestationer och Game Center-rutan (kopierad från Frostline Angler 1.1).
// Den nativa delen är den lokala pluginen app/plugins/burger-gamecenter (window.Capacitor.Plugins.GameCenter).
// Topplistorna och prestationerna skapas i App Store Connect med app/tools/asc-gamecenter.mjs ur app/gamecenter.json –
// samma id:n som i GC nedan.
//
//   gcLogin()               vid start, utan await: tyst inloggning. Apple visar själv sin banner; spelet väntar aldrig.
//   gcSync(save)            räknar fram alla prestationer och topplistor ur sparfilen och skickar det som ökat
//                           (main.js anropar den vid varje G.persist, högst en gång per sekund)
//   gcScore(board, value)   board = nyckel i GC.lb ('basta_dag') eller hela id:t ('burger.basta_dag')
//   gcAchieve(id, pct=100)  id = nyckel i GC.ach eller hela id:t; procent 0–100 (delvis klar går bra)
//   gcShow(kind)            'dashboard' | 'leaderboards' | 'achievements' | en topplista (nyckel eller id)
//   gcState()               { available, authenticated, name } just nu (synkront)
// Alla är no-ops på webben, när Game Center är avstängt, utloggat eller utan nät. De kastar aldrig, och varje anrop
// har en tidsgräns. Resultat och prestationer som kommer före inloggningen ligger i en liten kö och skickas efteråt.

export const GC = {
  // topplistor (vendorIdentifier i App Store Connect = id:t här)
  lb: {
    basta_dag: 'burger.basta_dag',   // bästa dagens vinst, kr
    nojda: 'burger.nojda',           // nöjda gäster totalt
    vecka: 'burger.vecka',           // nöjda gäster den här veckan (återkommande topplista, s8)
  },
  // prestationer: lägg till  nyckel: 'burger.<nyckel>'  här OCH i app/gamecenter.json (achievements)
  ach: Object.fromEntries(['forsta_dagen', 'nojda_50', 'nojda_250', 'nojda_1000', 'fem_stjarnor', 'fem_stjarnor_10', 'horndinern',
    'personal', 'egen_burgare', 'pommes_500', 'vinst_1000', 'kassa_10000', 'svit_7'].map((k) => [k, 'burger.' + k])),
};
// hur långt spelaren kommit mot varje prestation (0–100), ur sparfilen. run = dagens gåvas svit (gava.js).
export function gcMal(s, run = 0) {
  const p = (v, max) => Math.max(0, Math.min(100, Math.floor((100 * (Number(v) || 0)) / max)));
  return {
    forsta_dagen: p((s.day || 1) - 1, 1),
    nojda_50: p(s.happyTotal, 50), nojda_250: p(s.happyTotal, 250), nojda_1000: p(s.happyTotal, 1000),
    fem_stjarnor: p(s.fiveStarDays, 1), fem_stjarnor_10: p(s.fiveStarDays, 10),
    horndinern: p((s.stage || 1) - 1, 1),
    personal: p((s.staff || []).length, 2),
    egen_burgare: p(s.designed ? 1 : 0, 1),
    pommes_500: p(s.friesSold, 500),
    vinst_1000: p(s.bestDay, 1000),
    kassa_10000: p(s.cash, 10000),
    svit_7: p(Math.max(run, s.bestRun || 0), 7),
  };
}
// topplistor där senaste värdet gäller i kön (veckans summa nollas vid veckoskiftet), övriga: högsta värdet
const SENASTE = new Set();

const TID = { login: 8000, skicka: 6000, visa: 4000 };
const KEY = 'burgertycoon.gc';
const plug = () => {
  try {
    if (window.__gcTest) return window.__gcTest;   // låtsaspluginen i proven
    const C = window.Capacitor;
    return C?.isNativePlatform?.() ? C.Plugins?.GameCenter || null : null;
  } catch { return null; }
};
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ok */ } };
// ett löfte med tidsgräns som aldrig avvisas
const med = (fn, ms, reserv) => new Promise((res) => {
  let klar = false;
  const t = setTimeout(() => { if (!klar) { klar = true; res(reserv); } }, ms);
  try {
    Promise.resolve(fn()).then((v) => { if (!klar) { klar = true; clearTimeout(t); res(v); } },
      () => { if (!klar) { klar = true; clearTimeout(t); res(reserv); } });
  } catch { klar = true; clearTimeout(t); res(reserv); }
});
const lbId = (b) => (typeof b === 'string' ? GC.lb[b] || b : '');
const achId = (a) => (typeof a === 'string' ? GC.ach[a] || a : '');

let inne = false, namn = '', loginLofte = null, lyssnar = false;
const ko = { lb: new Map(), ach: new Map() };   // id → värde/procent som väntar på inloggning

function lage(s) {
  inne = !!s?.authenticated;
  namn = inne ? String(s.displayName || '') : '';
  if (inne) toma().catch(() => {});
}

export function gcState() { return { available: !!plug(), authenticated: inne, name: namn }; }

export function gcLogin() {
  const P = plug();
  if (!P?.login) return Promise.resolve({ available: false, authenticated: false });
  if (!lyssnar && P.addListener) {
    lyssnar = true;
    try { Promise.resolve(P.addListener('authChanged', (s) => lage(s))).catch(() => {}); } catch { /* ok */ }
  }
  if (!loginLofte) {
    loginLofte = med(() => P.login(), TID.login, null).then((s) => {
      if (!s) { loginLofte = null; return { available: true, authenticated: false, error: 'timeout' }; }  // försök igen nästa gång
      lage(s);
      return s;
    });
  }
  return loginLofte;
}

// kön: skicka allt som väntar när spelaren är inloggad
let tommer = false;
async function toma() {
  const P = plug();
  if (tommer || !P || !inne) return;
  tommer = true;
  try {
    for (const [id, v] of [...ko.lb]) {
      ko.lb.delete(id);
      const r = await med(() => P.submitScore({ leaderboardId: id, value: v }), TID.skicka, null);
      if (!r?.ok) { lagg(ko.lb, id, v, SENASTE.has(id)); break; }   // nät borta: försök vid nästa tillfälle
    }
    for (const [id, p] of [...ko.ach]) {
      ko.ach.delete(id);
      if (!(await skickaAch(P, id, p))) { lagg(ko.ach, id, p, false); break; }
    }
  } finally { tommer = false; }
}
function lagg(m, id, v, senaste) {
  if (m.size >= 40 && !m.has(id)) return;   // liten kö, aldrig obegränsad
  m.set(id, senaste || !m.has(id) ? v : Math.max(m.get(id), v));
}

export async function gcScore(board, value) {
  try {
    const P = plug(), id = lbId(board), v = Math.round(Number(value));
    if (!P?.submitScore || !id || !Number.isFinite(v) || v < 0) return false;
    if (!inne) { lagg(ko.lb, id, v, SENASTE.has(id)); return false; }
    const r = await med(() => P.submitScore({ leaderboardId: id, value: v }), TID.skicka, null);
    if (r?.ok) return true;
    lagg(ko.lb, id, v, SENASTE.has(id));
    return false;
  } catch { return false; }
}

// prestationer som redan är skickade (per Game Center-spelare), så att 100 % inte skickas om och om igen
async function skickaAch(P, id, p) {
  const s = read(), nyckel = (namn || '?').toLowerCase();
  const sant = s.ach?.[nyckel]?.[id] || 0;
  if (p <= sant) return true;
  const r = await med(() => P.reportAchievement({ achievementId: id, percent: p }), TID.skicka, null);
  if (!r?.ok) return false;
  const n = read();
  n.ach ||= {}; n.ach[nyckel] ||= {}; n.ach[nyckel][id] = Math.max(p, n.ach[nyckel][id] || 0);
  write(n);
  return true;
}

export async function gcAchieve(ach, percent = 100) {
  try {
    const P = plug(), id = achId(ach), p = Math.max(0, Math.min(100, Number(percent)));
    if (!P?.reportAchievement || !id || !Number.isFinite(p)) return false;
    if (!inne) { lagg(ko.ach, id, p, false); return false; }
    if (await skickaAch(P, id, p)) return true;
    lagg(ko.ach, id, p, false);
    return false;
  } catch { return false; }
}

export async function gcShow(kind = 'dashboard') {
  try {
    const P = plug();
    if (!P?.show) return false;
    if (!inne) await med(() => gcLogin(), 2500, null);   // visar Apples inloggningsruta om spelaren inte är inloggad
    const arg = ['dashboard', 'leaderboards', 'achievements'].includes(kind) ? { kind } : { kind: 'leaderboards', leaderboardId: lbId(kind) };
    const r = await med(() => P.show(arg), TID.visa, null);
    return !!r?.shown;
  } catch { return false; }
}

// ---------- synk ur sparfilen ----------
let senastSync = 0, synkTimer = null;
export function gcSync(s, run = 0) {
  if (!s || !plug()) return;
  const nu = Date.now();
  if (nu - senastSync < 1000) { clearTimeout(synkTimer); synkTimer = setTimeout(() => gcSync(s, run), 1100); return; }
  senastSync = nu;
  // bästa dag och bästa svit sparas i sparfilen (history har bara de 60 senaste dagarna)
  const bast = Math.max(0, ...(s.history || []).map((r) => r.profit || 0));
  if (bast > (s.bestDay || 0)) s.bestDay = bast;
  if (run > (s.bestRun || 0)) s.bestRun = run;
  // utloggad: allt läggs i kön (som skickas vid inloggningen) men räknas inte som skickat
  const st = read(), forra = inne ? st.sync || {} : {};
  const mal = gcMal(s, run);
  for (const [k, v] of Object.entries(mal)) if (v > (forra[k] || 0)) { gcAchieve(k, v); forra[k] = v; }
  if ((s.bestDay || 0) > (forra.lb_dag || 0)) { gcScore('basta_dag', s.bestDay); forra.lb_dag = s.bestDay; }
  if ((s.happyTotal || 0) > (forra.lb_nojda || 0)) { gcScore('nojda', s.happyTotal); forra.lb_nojda = s.happyTotal; }
  if (s.vecka && s.vecka.p > 0 && (forra.lb_vk !== s.vecka.k || s.vecka.p > (forra.lb_vp || 0))) { gcScore('vecka', s.vecka.p); forra.lb_vk = s.vecka.k; forra.lb_vp = s.vecka.p; }
  if (inne) { const n = read(); n.sync = forra; write(n); }
}
