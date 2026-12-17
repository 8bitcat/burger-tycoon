// Köpen i appen: vilka produkter som finns och vad som är köpt.
// Det köpta sparas för sig (burgertycoon.kop), inte i sparfilen, så att «Börja om» aldrig tar bort ett köp.
// Kassapåsarna och startpaketets kassa går till den pågående sparfilen (eller nästa nya spel, om ingen finns).
// Inget köp låser progressionen och inget bryter regeln «Plåtvagnen är solo» (ingen personal säljs).
export const KOP_KEY = 'burgertycoon.kop';

// usd = reservpriset som visas tills StoreKit har svarat (StoreKit visar spelarens egen valuta)
export const PRODUCTS = {
  starter: { once: true, usd: '$1.99', cash: 1500, name: 'Startpaketet', desc: '1 500 kr i kassan och en guldstekspade' },
  gourmet: { once: true, usd: '$2.99', name: 'Gourmetlagret', desc: 'Wagyu, tryffelmajo, karamellök, blåmögelost' },
  menu: { once: true, usd: '$1.99', name: 'Fler menyplatser', desc: '+2 burgare på menyn i varje lokal' },
  kassa1: { usd: '$1.99', cash: 1000, name: 'Liten kassapåse', desc: '1 000 kr i kassan' },
  kassa2: { usd: '$3.99', cash: 2500, name: 'Kassapåse', desc: '2 500 kr i kassan' },
  kassa3: { usd: '$9.99', cash: 8000, name: 'Kassaskåpet', desc: '8 000 kr i kassan' },
  // nya köp (rapporten 17 dec): page 2 i butiken; nytt = syns som «Kommer snart» i appen tills StoreKit har priset
  inredning: { once: true, nytt: true, usd: '$1.99', name: 'Guldinredning', desc: 'Växter, neon, blommor och guldkant' },
  guldkok: { once: true, nytt: true, usd: '$2.99', name: 'Guldköket', desc: 'Snabbare häll och en korg till' },
  vinterpass: { once: true, nytt: true, usd: '$2.99', name: 'Vinterpasset', desc: 'Julgran, dubbla gåvor, julmeny' },
  dagskassa: { nytt: true, usd: '$0.99', cash: 400, name: 'Dagskassan', desc: '400 kr i kassan' },
  kassavalv: { nytt: true, usd: '$19.99', cash: 20000, name: 'Kassavalvet', desc: '20 000 kr i kassan' },
};
export const ORDER2 = ['inredning', 'guldkok', 'vinterpass', 'dagskassa', 'kassavalv'];
export const ORDER = ['starter', 'gourmet', 'menu', 'kassa1', 'kassa2', 'kassa3'];

function read() {
  try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { ...k, own: k.own || {}, tx: k.tx || [], cash: k.cash || 0 }; } catch { return { own: {}, tx: [], cash: 0 }; }
}
export const kop = read();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ingen lagring */ } }
export const owns = (k) => !!kop.own[k];
// startpaketet som erbjudande (rapporten 17 dec, p3): kop.offerUntil sätts när erbjudandet visas, märket på Butik så länge det gäller
export const starterOfferOn = () => !owns('starter') && (kop.offerUntil || 0) > Date.now();

// sessionerna (p3): en ny start räknas om det gått minst 30 min sedan förra
export function noteSession(now = Date.now()) {
  if (!kop.lastT || now - kop.lastT > 30 * 60000) kop.sess = (kop.sess || 0) + 1;
  kop.lastT = now; persistKop();
}
// startpaketet erbjuds en gång: kvällen efter en dag med vinst, från tredje sessionen, i 72 timmar (rapporten 17 dec, p3)
export const OFFER_H = 72;
export function maybeOffer(row, now = Date.now()) {
  if (owns('starter') || kop.offerShown || (kop.sess || 0) < 3 || !row || !(row.profit > 0)) return false;
  kop.offerShown = now; kop.offerUntil = now + OFFER_H * 3600000; persistKop();
  return true;
}
// köpmätningen (p4): produkt, pris och speldag sparas här och skickas som händelser (stats8 tar bara namn)
export const dayBucket = (d) => (d <= 3 ? '1_3' : d <= 7 ? '4_7' : d <= 14 ? '8_14' : d <= 30 ? '15_30' : '31');
export function logKop(k, pris, st8 = () => {}) {
  const s = getSave(), dag = s?.day || 0;
  kop.log = [...(kop.log || []), { k, pris: String(pris || ''), dag, t: Date.now(), erb: starterOfferOn() ? 1 : 0 }].slice(-50);
  persistKop();
  st8('kop_' + k); st8('kop_dag_' + dayBucket(dag)); if (k === 'starter' && starterOfferOn()) st8('erbjudande_kop');
}

// main.js kopplar in den pågående sparfilen
let getSave = () => null, saveNow = () => {};
export function bindSave(get, persist) { getSave = get; saveNow = persist; }

// kassa som köptes utan sparfil läggs i nästa nya spel
export function claimPendingCash(s) {
  if (!s || !kop.cash) return;
  s.cash += kop.cash; kop.cash = 0; persistKop();
}

// ger köpet; → true om något nytt gavs
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  if (p.once) kop.own[k] = true;
  if (p.cash) {
    const s = getSave();
    if (s) { s.cash += p.cash; saveNow(); } else kop.cash += p.cash;
  }
  persistKop();
  return true;
}
