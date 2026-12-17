// HÄNDELSEN I SPELET (grundregel 11, bonus efter 1.0): Vinterrushen 18 dec 2026 – 6 jan 2027, med en In-App Event i
// App Store som pekar hit (app/tools/asc-event.mjs, id «vinterrush»). Under händelsen snöar det på startskärmens gata
// och julbelysningen är tänd (gata.js, opts.vinter), och knappen «Vinterrushen» öppnar en tavla med
//   - dagens vintergåva: +150 kr en gång per kalenderdag (kräver en sparfil),
//   - dagens utmaning: N nöjda gäster under en dag (12 i Plåtvagnen, 20 i Hörndinern) → +300 kr + 10 pommes,
//     som delas ut i kvällen efter dagen (en gång per kalenderdag).
// Läget sparas i sparfilen: save.handelse = { gava: 'YYYY-MM-DD', utmaning: 'YYYY-MM-DD' }.
// Datumen gäller telefonens lokala tid. ?datum=2026-12-20 i URL:en tvingar dagens datum (prov och skärmbilder).
// Texterna finns här på alla 15 språk (inte i js/i18n/), så att händelsen kan bytas ut utan att röra språkfilerna.
import { LANG, kr } from './i18n.js';
import { owns } from './kop.js';

export const HANDELSE = { id: 'vinterrush', start: '2026-12-18', slut: '2027-01-06' };
export const GAVA_KR = 150, PRIS_KR = 300, PRIS_POMMES = 10;
// Vinterpasset (köp, rapporten 17 dec, p8): dubbla vintergåvor och utmaningspriser, och julmenyn för alltid
export const pass = () => owns('vinterpass');
export const gavaKr = () => GAVA_KR * (pass() ? 2 : 1);
export const prisKr = () => PRIS_KR * (pass() ? 2 : 1);
export const julOk = (d = idag()) => aktiv(d) || pass();
export const mal = (s) => ((s?.stage || 1) >= 2 ? 20 : 12);

const pad = (n) => String(n).padStart(2, '0');
const dagAv = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function idag() {
  try { const q = new URLSearchParams(location.search).get('datum'); if (/^\d{4}-\d{2}-\d{2}$/.test(q || '')) return q; } catch { /* ingen URL */ }
  return dagAv(new Date());
}
export const aktiv = (d = idag()) => d >= HANDELSE.start && d <= HANDELSE.slut;
// dagar kvar, i dag inräknad (1 = sista dagen)
export function dagarKvar(d = idag()) {
  const [a, b] = [d, HANDELSE.slut].map((x) => { const [y, m, dd] = x.split('-').map(Number); return Date.UTC(y, m - 1, dd); });
  return Math.max(0, Math.round((b - a) / 864e5) + 1);
}
const hs = (s) => (s.handelse ||= { gava: '', utmaning: '' });
export const gavaTagen = (s, d = idag()) => !!s && hs(s).gava === d;
export const utmaningTagen = (s, d = idag()) => !!s && hs(s).utmaning === d;

// dagens vintergåva: +150 kr i kassan. Ger beloppet, eller 0 om den redan är tagen, händelsen inte pågår eller sparfil saknas.
export function taGava(s, d = idag()) {
  if (!s || !aktiv(d) || gavaTagen(s, d)) return 0;
  const k = gavaKr();
  s.cash += k; hs(s).gava = d;
  return k;
}
// efter dagen (day.js finish, efter endDay): klarade spelaren utmaningen? Lägger priset i sparfilen och ger
// { kr, fries, happy, mal } till kvällens ruta, annars null.
export function utmaningEfterDag(s, row, d = idag()) {
  if (!s || !row || !aktiv(d) || utmaningTagen(s, d)) return null;
  const n = row.stage >= 2 ? 20 : 12;
  if ((row.happy || 0) < n) return null;
  const k = prisKr();
  s.cash += k;
  s.stock.potatis = (s.stock.potatis || 0) + PRIS_POMMES;
  hs(s).utmaning = d;
  return { kr: k, fries: PRIS_POMMES, happy: row.happy, mal: n };
}

// ---------- texterna (15 språk; versalerna ritas av pixeltypsnittet, kolla med node tools/handelse-test.mjs --tecken) ----------
// nycklar: namn, kvar, sista, gava, ta, tagen, spela, utm, utmText, pris, klar, rubrik, rad, ok
const TX = {
  sv: { namn: 'Vinterrushen', kvar: '{0} dagar kvar', sista: 'Sista dagen!', gava: 'Dagens vintergåva', ta: 'Ta emot +{0}', tagen: 'Hämtad! Ny gåva i morgon.', spela: 'Spela en dag först.', utm: 'Dagens utmaning', utmText: 'Gör {0} nöjda gäster under en dag', pris: 'Belöning: {0} + 10 pommes', klar: 'Klar i dag! Ny utmaning i morgon.', rubrik: 'Utmaningen klar!', rad: '{0} nöjda gäster i dag.', ok: 'Härligt!', jul: 'Julmeny i designern: pepparkaksbröd och glögg-BBQ' },
  en: { namn: 'Winter Rush', kvar: '{0} days left', sista: 'Last day!', gava: "Today's winter gift", ta: 'Claim +{0}', tagen: 'Claimed! New gift tomorrow.', spela: 'Play one day first.', utm: "Today's challenge", utmText: 'Make {0} happy guests in one day', pris: 'Reward: {0} + 10 fries', klar: 'Done today! New challenge tomorrow.', rubrik: 'Challenge complete!', rad: '{0} happy guests today.', ok: 'Great!', jul: 'Christmas menu in the designer: gingerbread bun, mulled BBQ' },
  de: { namn: 'Winter-Ansturm', kvar: 'Noch {0} Tage', sista: 'Letzter Tag!', gava: 'Wintergeschenk des Tages', ta: 'Abholen +{0}', tagen: 'Abgeholt! Morgen gibt es mehr.', spela: 'Spiel zuerst einen Tag.', utm: 'Aufgabe des Tages', utmText: '{0} zufriedene Gäste an einem Tag', pris: 'Belohnung: {0} + 10 Pommes', klar: 'Heute geschafft! Morgen neu.', rubrik: 'Aufgabe geschafft!', rad: '{0} zufriedene Gäste heute.', ok: 'Super!', jul: 'Weihnachtsmenü im Designer: Lebkuchenbrötchen, Glühwein-BBQ' },
  fr: { namn: "Rush d'hiver", kvar: 'Encore {0} jours', sista: 'Dernier jour !', gava: "Cadeau d'hiver du jour", ta: 'Prendre +{0}', tagen: 'Reçu ! Nouveau cadeau demain.', spela: "Joue d'abord une journée.", utm: 'Défi du jour', utmText: '{0} clients ravis en une journée', pris: 'Prix : {0} + 10 frites', klar: 'Réussi ! Nouveau défi demain.', rubrik: 'Défi réussi !', rad: "{0} clients ravis aujourd'hui.", ok: 'Super !', jul: 'Menu de Noël : pain d\'épices et BBQ au vin chaud' },
  es: { namn: 'Fiebre invernal', kvar: 'Quedan {0} días', sista: '¡Último día!', gava: 'Regalo de invierno', ta: 'Recoger +{0}', tagen: '¡Recogido! Otro mañana.', spela: 'Juega un día primero.', utm: 'Reto del día', utmText: '{0} clientes felices en un día', pris: 'Premio: {0} + 10 patatas', klar: '¡Hecho! Nuevo reto mañana.', rubrik: '¡Reto superado!', rad: '{0} clientes felices hoy.', ok: '¡Genial!', jul: 'Menú navideño: pan de jengibre y BBQ de vino' },
  it: { namn: 'Rush invernale', kvar: 'Ancora {0} giorni', sista: 'Ultimo giorno!', gava: "Regalo d'inverno", ta: 'Ritira +{0}', tagen: 'Ritirato! Nuovo regalo domani.', spela: 'Prima gioca un giorno.', utm: 'Sfida del giorno', utmText: '{0} clienti felici in un giorno', pris: 'Premio: {0} + 10 patatine', klar: 'Fatto! Nuova sfida domani.', rubrik: 'Sfida completata!', rad: '{0} clienti felici oggi.', ok: 'Ottimo!', jul: 'Menù di Natale: pan di zenzero e BBQ al vin brulé' },
  pt: { namn: 'Rush de Inverno', kvar: 'Faltam {0} dias', sista: 'Último dia!', gava: 'Presente de inverno', ta: 'Pegar +{0}', tagen: 'Pegou! Outro amanhã.', spela: 'Jogue um dia primeiro.', utm: 'Desafio do dia', utmText: '{0} clientes felizes em um dia', pris: 'Prêmio: {0} + 10 fritas', klar: 'Feito! Novo desafio amanhã.', rubrik: 'Desafio concluído!', rad: '{0} clientes felizes hoje.', ok: 'Ótimo!', jul: 'Menu de Natal: pão de gengibre e BBQ de vinho quente' },
  nl: { namn: 'Winterdrukte', kvar: 'Nog {0} dagen', sista: 'Laatste dag!', gava: 'Wintercadeau van vandaag', ta: 'Pak +{0}', tagen: 'Gepakt! Morgen weer.', spela: 'Speel eerst een dag.', utm: 'Uitdaging van vandaag', utmText: '{0} blije gasten op een dag', pris: 'Beloning: {0} + 10 friet', klar: 'Gelukt! Morgen een nieuwe.', rubrik: 'Uitdaging gehaald!', rad: '{0} blije gasten vandaag.', ok: 'Top!', jul: 'Kerstmenu: peperkoekbroodje en glühwein-BBQ' },
  nb: { namn: 'Vinterrushet', kvar: '{0} dager igjen', sista: 'Siste dag!', gava: 'Dagens vintergave', ta: 'Ta imot +{0}', tagen: 'Hentet! Ny gave i morgen.', spela: 'Spill en dag først.', utm: 'Dagens utfordring', utmText: 'Lag {0} fornøyde gjester på en dag', pris: 'Belønning: {0} + 10 pommes', klar: 'Klart! Ny utfordring i morgen.', rubrik: 'Utfordring klart!', rad: '{0} fornøyde gjester i dag.', ok: 'Herlig!', jul: 'Julemeny i designeren: pepperkakebrød og gløgg-BBQ' },
  da: { namn: 'Vinterrushet', kvar: '{0} dage tilbage', sista: 'Sidste dag!', gava: 'Dagens vintergave', ta: 'Modtag +{0}', tagen: 'Hentet! Ny gave i morgen.', spela: 'Spil en dag først.', utm: 'Dagens udfordring', utmText: '{0} glade gæster på en dag', pris: 'Belønning: {0} + 10 pomfritter', klar: 'Klaret! Ny udfordring i morgen.', rubrik: 'Udfordring klaret!', rad: '{0} glade gæster i dag.', ok: 'Dejligt!', jul: 'Julemenu i designeren: brunkagebolle og gløgg-BBQ' },
  fi: { namn: 'Talviryntäys', kvar: '{0} päivää jäljellä', sista: 'Viimeinen päivä!', gava: 'Päivän talvilahja', ta: 'Ota +{0}', tagen: 'Otettu! Uusi lahja huomenna.', spela: 'Pelaa ensin yksi päivä.', utm: 'Päivän haaste', utmText: '{0} tyytyväistä asiakasta päivässä', pris: 'Palkinto: {0} + 10 ranskista', klar: 'Tehty! Uusi haaste huomenna.', rubrik: 'Haaste suoritettu!', rad: '{0} tyytyväistä asiakasta tänään.', ok: 'Hienoa!', jul: 'Joulumenu: piparkakkusämpylä ja glögi-BBQ' },
  pl: { namn: 'Zimowy szał', kvar: 'Zostało {0} dni', sista: 'Ostatni dzień!', gava: 'Zimowy prezent dnia', ta: 'Odbierz +{0}', tagen: 'Odebrano! Nowy jutro.', spela: 'Najpierw zagraj jeden dzień.', utm: 'Wyzwanie dnia', utmText: '{0} zadowolonych gości w dzień', pris: 'Nagroda: {0} + 10 frytek', klar: 'Gotowe! Nowe wyzwanie jutro.', rubrik: 'Wyzwanie ukończone!', rad: '{0} zadowolonych gości dziś.', ok: 'Super!', jul: 'Menu świąteczne: bułka piernikowa i BBQ z grzańcem' },
  tr: { namn: 'Kış Telaşı', kvar: '{0} gün kaldı', sista: 'Son gün!', gava: 'Günün kış hediyesi', ta: 'Al +{0}', tagen: 'Alındı! Yarın yeni hediye.', spela: 'Önce bir gün oyna.', utm: 'Günün görevi', utmText: 'Bir günde {0} mutlu müşteri', pris: 'Ödül: {0} + 10 patates', klar: 'Tamam! Yarın yeni görev.', rubrik: 'Görev tamam!', rad: 'Bugün {0} mutlu müşteri.', ok: 'Harika!', jul: 'Yılbaşı menüsü: zencefilli ekmek ve sıcak şarap BBQ' },
  id: { namn: 'Pesta Salju', kvar: '{0} hari lagi', sista: 'Hari terakhir!', gava: 'Hadiah musim dingin', ta: 'Ambil +{0}', tagen: 'Diambil! Hadiah baru besok.', spela: 'Main satu hari dulu.', utm: 'Tantangan hari ini', utmText: '{0} tamu senang dalam sehari', pris: 'Hadiah: {0} + 10 kentang', klar: 'Selesai! Tantangan baru besok.', rubrik: 'Tantangan selesai!', rad: '{0} tamu senang hari ini.', ok: 'Mantap!', jul: 'Menu Natal: roti jahe dan BBQ anggur hangat' },
  cs: { namn: 'Zimní nával', kvar: 'Zbývá {0} dní', sista: 'Poslední den!', gava: 'Zimní dárek dne', ta: 'Vzít +{0}', tagen: 'Hotovo! Nový dárek zítra.', spela: 'Nejdřív hraj jeden den.', utm: 'Výzva dne', utmText: '{0} spokojených hostů za den', pris: 'Odměna: {0} + 10 hranolek', klar: 'Splněno! Nová výzva zítra.', rubrik: 'Výzva splněna!', rad: 'Dnes {0} spokojených hostů.', ok: 'Paráda!', jul: 'Vánoční menu: perníková bulka a svařákové BBQ' },
};
export const TEXTER = TX;
export function ht(k, ...vals) {
  let s = (TX[LANG] || TX.en)[k] ?? TX.en[k] ?? k;
  if (vals.length) s = s.replace(/\{(\d)\}/g, (_, i) => String(vals[+i] ?? ''));
  return s;
}
export { kr };
