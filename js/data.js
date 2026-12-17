// Spelets data: råvaror (med pris och smakprofil), kundgrupper, lokalstegen och startläget.
// Ingen DOM här – filen kan läsas av Node-testerna också.

// Smakprofilens fem axlar, i den här ordningen överallt: sött, salt, starkt, fett, fräscht
export const TASTE_AXES = ['sott', 'salt', 'starkt', 'fett', 'frascht'];
export const TASTE_NAME = { sott: 'Sött', salt: 'Salt', starkt: 'Starkt', fett: 'Fett', frascht: 'Fräscht' };

// Råvarorna. cost = kronor per portion hos grossisten. taste = [sött, salt, starkt, fett, fräscht].
// kind: brod | biff | ost | sas | top | pommes. Färgerna och formerna finns i burger-art.js.
// gourmet: finns i designern och hos grossisten först när köpet «Gourmetlagret» är gjort.
export const INGREDIENTS = [
  { id: 'brod', kind: 'brod', name: 'Hamburgerbröd', cost: 3, taste: [0.5, 0.4, 0, 0.3, 0] },
  { id: 'sesam', kind: 'brod', name: 'Sesambröd', cost: 4, taste: [0.4, 0.6, 0, 0.4, 0] },
  { id: 'brioche', kind: 'brod', name: 'Briochebröd', cost: 5, taste: [1.0, 0.3, 0, 0.8, 0] },
  { id: 'notbiff', kind: 'biff', name: 'Nötbiff', cost: 9, taste: [0, 1.2, 0, 1.6, 0] },
  { id: 'kyckling', kind: 'biff', name: 'Kycklingfilé', cost: 8, taste: [0, 0.8, 0.2, 0.6, 0.5] },
  { id: 'halloumi', kind: 'biff', name: 'Halloumi', cost: 9, taste: [0.1, 1.6, 0, 1.1, 0.3] },
  { id: 'cheddar', kind: 'ost', name: 'Cheddar', cost: 4, taste: [0.2, 1.1, 0.2, 1.2, 0] },
  { id: 'gouda', kind: 'ost', name: 'Gouda', cost: 4, taste: [0.4, 0.8, 0, 1.0, 0] },
  { id: 'ketchup', kind: 'sas', name: 'Ketchup', cost: 1, taste: [1.4, 0.6, 0, 0, 0.6] },
  { id: 'dressing', kind: 'sas', name: 'Burgerdressing', cost: 2, taste: [0.6, 0.5, 0.2, 1.0, 0.4] },
  { id: 'bbq', kind: 'sas', name: 'BBQ-sås', cost: 2, taste: [1.4, 0.7, 0.5, 0.2, 0] },
  { id: 'chipotle', kind: 'sas', name: 'Chipotlemajo', cost: 2, taste: [0.2, 0.5, 1.5, 1.0, 0] },
  { id: 'sallad', kind: 'top', name: 'Sallad', cost: 1, taste: [0, 0, 0, 0, 1.6] },
  { id: 'tomat', kind: 'top', name: 'Tomat', cost: 2, taste: [0.5, 0.1, 0, 0, 1.4] },
  { id: 'rodlok', kind: 'top', name: 'Rödlök', cost: 1, taste: [0.3, 0.1, 1.0, 0, 0.8] },
  { id: 'gurka', kind: 'top', name: 'Saltgurka', cost: 1, taste: [0.3, 1.0, 0.3, 0, 0.9] },
  { id: 'bacon', kind: 'top', name: 'Bacon', cost: 5, taste: [0, 1.6, 0.2, 1.6, 0] },
  { id: 'jalapeno', kind: 'top', name: 'Jalapeño', cost: 2, taste: [0, 0.3, 2.0, 0, 0.6] },
  { id: 'stektlok', kind: 'top', name: 'Stekt lök', cost: 2, taste: [0.8, 0.5, 0.1, 0.9, 0] },
  { id: 'ananas', kind: 'top', name: 'Ananas', cost: 3, taste: [2.0, 0, 0, 0, 1.0] },
  // Gourmetlagret (köpet «gourmet», 1.0)
  { id: 'wagyu', kind: 'biff', name: 'Wagyubiff', cost: 18, taste: [0.2, 1.1, 0, 2.2, 0], gourmet: true },
  { id: 'blamogel', kind: 'ost', name: 'Blåmögelost', cost: 7, taste: [0, 1.6, 0.6, 1.2, 0], gourmet: true },
  { id: 'tryffelmajo', kind: 'sas', name: 'Tryffelmajo', cost: 5, taste: [0.1, 0.7, 0, 1.4, 0.2], gourmet: true },
  { id: 'karamell', kind: 'top', name: 'Karamelliserad lök', cost: 4, taste: [1.7, 0.3, 0, 0.6, 0], gourmet: true },
  // Julmenyn (rapporten 17 dec, s9): finns i designern och hos grossisten under Vinterrushen (handelse.js), och
  // därefter så länge en burgare på menyn använder dem
  { id: 'pepparkaka', kind: 'brod', name: 'Pepparkaksbröd', cost: 5, taste: [1.4, 0.3, 0.6, 0.4, 0], jul: true },
  { id: 'glogg', kind: 'sas', name: 'Glögg-BBQ', cost: 3, taste: [1.6, 0.4, 0.6, 0.1, 0.2], jul: true },
  // pommes: en portion = en kartong i värmelådan
  { id: 'potatis', kind: 'pommes', name: 'Pommes', cost: 3, taste: [0, 1.2, 0, 1.2, 0] },
];
export const ING = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));
const ofKind = (k) => INGREDIENTS.filter((i) => i.kind === k).map((i) => i.id);
export const BUNS = ofKind('brod');
export const PATTIES = ofKind('biff');
export const CHEESES = ofKind('ost');           // + null = ingen ost
export const SAUCES = ofKind('sas');            // + null = ingen sås
export const TOPPINGS = ofKind('top');
export const GOURMET = INGREDIENTS.filter((i) => i.gourmet).map((i) => i.id);
export const MAX_TOPS = 4;
export const PACK = 10;                         // grossisten säljer tio portioner i taget
export const FRY_BATCH = 4;                     // en korg pommes = fyra portioner i värmelådan
export const WARM_MAX = 8;                      // värmelådan rymmer åtta portioner
// Köket (rapporten 17 dec, s2): uppgraderingar för kassan i kvällens flik «Köket». En nivå i taget.
export const KITCHEN = [
  { id: 'grill', name: 'Snabbare häll', lv: [{ cost: 1500, txt: 'Hällen steker 15 % snabbare.' }, { cost: 4000, txt: 'Hällen steker 30 % snabbare.' }] },
  { id: 'fry', name: 'Större fritös', lv: [{ cost: 1200, txt: 'En korg ger 6 portioner pommes.' }, { cost: 3500, txt: 'Pommesen blir gyllene 25 % fortare.' }] },
  { id: 'lamp', name: 'Värmelampa', lv: [{ cost: 900, txt: 'Värmelådan rymmer 12 portioner.' }] },
  { id: 'kassa', name: 'Kassaapparat', lv: [{ cost: 2000, txt: 'Gästerna ger 25 % mer dricks.' }, { cost: 5000, txt: 'Gästerna ger 50 % mer dricks.' }] },
];
// Inredningen (rapporten 17 dec, s6): köps för kassan i kvällens Kök-flik och ger gästerna längre tålamod (sekunder).
// Guldinredningen (köp i appen) ger alla tre och guldkant och en guldburgare, som bara är utseende.
export const DECOR = [
  { id: 'vaxter', name: 'Krukväxter', cost: 600, pat: 2, txt: 'Gröna växter. Gästerna väntar 2 s längre.' },
  { id: 'neon', name: 'Neonram', cost: 1500, pat: 3, txt: 'Rosa neon runt menyn. +3 s tålamod.' },
  { id: 'blommor', name: 'Blommor på borden', cost: 2500, pat: 4, txt: 'En vas på varje bord. +4 s tålamod.' },
];
// Disken: vänster sida rymmer bröd och biffar, höger sida ost, såser och grönsaker. Menyns råvaror får inte bli fler.
export const BENCH_LEFT = 7, BENCH_RIGHT = 9;

// Kundgrupperna. like = vikter för smakaxlarna (+ gillar, − ogillar), budget = vad de tycker
// en burgare får kosta, share = andelen av gästerna, plain = vad de tycker om en burgare utan grönsaker,
// fries = hur gärna de tar pommes till (0..1).
export const GROUPS = [
  { id: 'barn', name: 'Barn', like: [1.2, 0.1, -1.4, 0.4, -0.6], budget: 55, share: 0.2, plain: 0.4, fries: 0.75 },
  { id: 'studenter', name: 'Studenter', like: [0.2, 0.6, 0.8, 0.8, -0.1], budget: 60, share: 0.3, plain: -0.3, fries: 0.6 },
  { id: 'hantverkare', name: 'Hantverkare', like: [-0.1, 0.8, 0.4, 1.1, -0.3], budget: 85, share: 0.26, plain: 0, fries: 0.7 },
  { id: 'familjer', name: 'Familjer', like: [0.4, 0.3, -0.4, 0.2, 0.6], budget: 75, share: 0.24, plain: 0, fries: 0.5 },
];
export const GROUP = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

// Lokalstegen. Det som syns i rummet styrs av steget i room.js. 1.0: steg 1–2, de två sista visas låsta.
export const STAGES = [
  // solo: första lokalen i varje kedja – där gör du allt själv och kan inte anställa (samma regel som Pixel Pizza)
  // grill: platser på stekhällen, fry: korgar i frityren, ok/burn: sekunder per sida (vagnens häll värmer ojämnt)
  { n: 1, id: 'vagnen', name: 'Plåtvagnen', tables: 2, grill: 2, fry: 1, rent: 150, menuSlots: 3, solo: true,
    ok: [3.4, 4.6], burn: 3.6 },
  // patience: extra sekunder gästerna tål att vänta (båsen och jukeboxen – trivsel)
  { n: 2, id: 'dinern', name: 'Hörndinern', tables: 4, grill: 4, fry: 2, rent: 300, menuSlots: 5, patience: 6,
    ok: [4, 4], burn: 6, cost: 2500, needHappy: 60 },
  // drive: take-away-gästerna kommer med bil, beställer i högtalaren och hämtar i luckan. needStaff: kock + servitör.
  { n: 3, id: 'drivein', name: 'Drive-in', tables: 4, grill: 4, fry: 2, rent: 450, menuSlots: 5, patience: 6, drive: true,
    ok: [4, 4], burn: 6, cost: 9000, needHappy: 220, needStaff: 2 },
  // chain: Kedjan (rapporten 17 dec, s7) – Drive-in med kedjans röda rutgolv och vimplar; de lokaler man lämnat
  // drivs vidare och ger CHAIN_KR varje kväll (bara när man spelar en dag, aldrig när appen är stängd)
  { n: 4, id: 'kedjan', name: 'Kedjan', tables: 4, grill: 4, fry: 2, rent: 600, menuSlots: 6, patience: 8, drive: true, chain: true,
    ok: [4, 4], burn: 6, cost: 20000, needHappy: 500, needStaff: 2 },
];
// kvällskassan från de lämnade lokalerna: Plåtvagnen, Hörndinern, Drive-in
export const CHAIN_KR = [100, 200, 300];
// Menyplatserna (Carl 2026-12-13): lokalen ger 3 eller 5, köpet «Fler menyplatser» +2, och resten köps för kassan i
// kvällsmenyn – de två första för 2 500 kr styck, sedan dyrare. Köpta platser följer med till nästa lokal. Högst 12.
export const MENU_MAX = 12;
export const SLOT_PRICES = [2500, 2500, 4000, 6000, 8000, 10000, 12500, 15000, 20000];
// Det som kommer i uppdateringar (visas med lås i progressionen)
export const FUTURE_STAGES = [];
export const NEXT_STAGE_TEXT = 'Hela kedjan är din!';

// Personalen (1.0: kassör som serverar). Lön per dag; veckolön = 7 dagar.
// guestsAvg sätts efter speltest (tools/play-test.mjs --skicklig).
export const HIRE_RULE = { weeks: 2, guestsAvg: 12, days: 3 };
export const DAY_SECONDS = 180;          // lunchrusningen, i sekunder
export const OPEN_H = 11, CLOSE_H = 14;  // klockan går 11:00 → 14:00

// Startläget
export const START = {
  cash: 700,
  stock: { brod: 20, sesam: 0, brioche: 0, notbiff: 20, kyckling: 0, halloumi: 0, cheddar: 16, gouda: 0, ketchup: 20, dressing: 10, bbq: 0, chipotle: 0,
    sallad: 10, tomat: 10, rodlok: 0, gurka: 10, bacon: 0, jalapeno: 0, stektlok: 0, ananas: 0, potatis: 20 },
  fries: 20,   // pommespriset i kronor (gäller alla burgare)
  menu: [
    { name: 'Classic', bun: 'brod', patty: 'notbiff', cheese: null, sauce: 'ketchup', tops: ['gurka'], price: 45 },
    { name: 'Cheeseburgare', bun: 'brod', patty: 'notbiff', cheese: 'cheddar', sauce: 'ketchup', tops: ['gurka'], price: 55 },
    { name: 'Vägkrogen', bun: 'brod', patty: 'notbiff', cheese: 'cheddar', sauce: 'dressing', tops: ['sallad', 'tomat'], price: 65 },
  ],
};

// Vad en burgare kostar i råvaror
export function costOf(p) {
  let c = ING[p.bun].cost + ING[p.patty].cost;
  if (p.cheese) c += ING[p.cheese].cost;
  if (p.sauce) c += ING[p.sauce].cost;
  for (const t of p.tops) c += ING[t].cost;
  return c;
}
export const suggestPrice = (p) => Math.max(20, Math.round(costOf(p) * 2.5 / 5) * 5);
// Receptets nyckel: samma bröd, biff, ost, sås och grönsaker = samma burgare (ordningen spelar ingen roll)
export const recipeKey = (p) => `${p.bun}|${p.patty}|${p.cheese || '-'}|${p.sauce || '-'}|${[...p.tops].sort().join(',')}`;
// Råvarorna en burgare behöver
export const needsOf = (p) => [p.bun, p.patty, p.cheese, p.sauce, ...p.tops].filter(Boolean);
