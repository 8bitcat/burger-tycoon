// REGNDAGAR (16 dec, Carl när miljöslingorna godkändes: «låt dem vara blöta och visa att det regnar i fönstren, de ska
// även säga saker om regnet.. skaka av sig och säga kallt brrrrr osv»).
//   - Var tredje dag ungefär regnar det (dag 3 alltid, sedan efter dagnumret; guidens dag 1–2 aldrig).
//     ?regn=1 / ?regn=0 i URL:en tvingar vädret (prov och skärmbilder).
//   - Bakgrunden målas blöt av room.js (paintRoom(…, { regn: true })): grå himmel, mörkt grus, pölar, grått i fönstren.
//   - Här: regnstrimmor ute (steg 1, där gästerna sitter) och på glaset (vagnens fönster, dörrens runda glas,
//     dinerns höga fönster), droppar som rinner på rutan, ringar i pölarna, stänk på marken.
//   - Gästerna är blöta: kläderna mörkare, det droppar från dem, i dinern blir det små pölar efter dem och en
//     «halt golv»-skylt står vid dörren. De skakar av sig när de kommer in och säger «Brrr!», pratar om regnet
//     medan de äter och när de går ut igen.
// Texterna finns här på alla 15 språk (inte i js/i18n/), som Vinterrushen i js/handelse.js.
import { LANG } from './i18n.js';
import { hash, SMALL, textW, ctxText } from './core/floor-pix.js';
import { FW, FH, GLASS, PUDDLES } from './room.js';

export function regnDag(s) {
  try { const q = new URLSearchParams(location.search).get('regn'); if (q === '1') return true; if (q === '0') return false; } catch { /* ingen URL */ }
  const d = s?.day || 1;
  if (d <= 2) return false;
  if (d === 3) return true;
  return hash(d * 7919 + 13, 11, 907) < 0.3;
}

// ---------- texterna (kolla tecknen med node tools/regn-test.mjs) ----------
// in = när gästen kommer in och skakar av sig, mitt = medan de väntar/äter, ut = när de går
const TX = {
  sv: { in: ['Brrr! Kallt!', 'Vilket ösregn!', 'Jag är dyblöt!', 'Brrrrr...'], mitt: ['Skönt med varm mat!', 'Glömde paraplyet...', 'Slutar det aldrig regna?', 'Brrr, kallt!'], ut: ['Ut i regnet igen...', 'Nu springer jag!'] },
  en: { in: ['Brrr! So cold!', 'What a downpour!', "I'm soaked!", 'Brrrrr...'], mitt: ['Hot food, so nice!', 'Forgot my umbrella...', 'Will it ever stop?', 'Brrr, chilly!'], ut: ['Back into the rain...', 'Time to run!'] },
  de: { in: ['Brrr! Kalt!', 'So ein Regen!', 'Ich bin klatschnass!', 'Brrrrr...'], mitt: ['Warmes Essen, toll!', 'Schirm vergessen...', 'Hört das nie auf?', 'Brrr, kalt!'], ut: ['Zurück in den Regen...', 'Jetzt renne ich!'] },
  fr: { in: ['Brrr ! Froid !', 'Quelle averse !', 'Je suis trempé !', 'Brrrrr...'], mitt: ['Un repas chaud, top !', 'Oublié mon parapluie...', 'Ça ne finit jamais ?', 'Brrr, il fait froid !'], ut: ['Retour sous la pluie...', 'Je cours !'] },
  es: { in: ['¡Brrr! ¡Qué frío!', '¡Qué chaparrón!', '¡Estoy empapado!', 'Brrrrr...'], mitt: ['¡Comida caliente!', 'Olvidé el paraguas...', '¿Nunca va a parar?', '¡Brrr, qué frío!'], ut: ['Otra vez a la lluvia...', '¡A correr!'] },
  it: { in: ['Brrr! Che freddo!', 'Che acquazzone!', 'Sono fradicio!', 'Brrrrr...'], mitt: ['Cibo caldo, che bello!', "Ho scordato l'ombrello...", 'Non smette mai?', 'Brrr, che freddo!'], ut: ['Di nuovo sotto la pioggia...', 'Ora corro!'] },
  pt: { in: ['Brrr! Que frio!', 'Que temporal!', 'Estou encharcado!', 'Brrrrr...'], mitt: ['Comida quente, que bom!', 'Esqueci o guarda-chuva...', 'Isso nunca para?', 'Brrr, que frio!'], ut: ['De volta à chuva...', 'Vou correr!'] },
  nl: { in: ['Brrr! Koud!', 'Wat een plensbui!', 'Ik ben doorweekt!', 'Brrrrr...'], mitt: ['Warm eten, heerlijk!', 'Paraplu vergeten...', 'Houdt het ooit op?', 'Brrr, koud!'], ut: ['Weer de regen in...', 'Rennen maar!'] },
  nb: { in: ['Brrr! Kaldt!', 'For et høljregn!', 'Jeg er søkkvåt!', 'Brrrrr...'], mitt: ['Deilig med varm mat!', 'Glemte paraplyen...', 'Slutter det aldri?', 'Brrr, kaldt!'], ut: ['Ut i regnet igjen...', 'Nå løper jeg!'] },
  da: { in: ['Brrr! Koldt!', 'Sikke et skybrud!', 'Jeg er gennemblødt!', 'Brrrrr...'], mitt: ['Dejligt med varm mad!', 'Glemte paraplyen...', 'Stopper det aldrig?', 'Brrr, koldt!'], ut: ['Ud i regnen igen...', 'Nu løber jeg!'] },
  fi: { in: ['Brrr! Kylmä!', 'Mikä kaatosade!', 'Olen likomärkä!', 'Brrrrr...'], mitt: ['Lämmin ruoka, ihanaa!', 'Sateenvarjo unohtui...', 'Eikö tämä lopu?', 'Brrr, kylmä!'], ut: ['Takaisin sateeseen...', 'Nyt juostaan!'] },
  pl: { in: ['Brrr! Zimno!', 'Ale ulewa!', 'Jestem przemoczony!', 'Brrrrr...'], mitt: ['Ciepłe jedzenie, super!', 'Zapomniałem parasola...', 'Czy to się skończy?', 'Brrr, zimno!'], ut: ['Znowu na deszcz...', 'Biegnę!'] },
  tr: { in: ['Brrr! Soğuk!', 'Ne sağanak!', 'Sırılsıklam oldum!', 'Brrrrr...'], mitt: ['Sıcak yemek, harika!', 'Şemsiyemi unuttum...', 'Hiç dinmeyecek mi?', 'Brrr, soğuk!'], ut: ['Yine yağmura...', 'Koşuyorum!'] },
  id: { in: ['Brrr! Dingin!', 'Hujan deras!', 'Aku basah kuyup!', 'Brrrrr...'], mitt: ['Makanan hangat, enak!', 'Lupa bawa payung...', 'Kapan berhentinya?', 'Brrr, dingin!'], ut: ['Kembali ke hujan...', 'Ayo lari!'] },
  cs: { in: ['Brrr! Zima!', 'To je liják!', 'Jsem promočený!', 'Brrrrr...'], mitt: ['Teplé jídlo, paráda!', 'Zapomněl jsem deštník...', 'To nikdy nepřestane?', 'Brrr, zima!'], ut: ['Zase do deště...', 'Utíkám!'] },
};
export const REGN_TEXTER = TX;
const lines = (k) => (TX[LANG] || TX.en)[k] || TX.en[k];

// ---------- regnet i bild ----------
// makeRegn(stage) → { update(dt), drawGlass(ctx), drawFloor(ctx), drawOutside(ctx), drawSign(), drip(x, y, floorY), splashOn(k) }
export function makeRegn(stage) {
  const s2 = stage >= 2;
  // ute: steg 1 = grusplanen till höger och marken framför vagnen; i dinern syns regnet bara i fönstret
  const ute = s2 ? [] : [[278, 19, FW, FH], [0, 141, 278, FH]];
  const glas = GLASS[s2 ? 2 : 1];
  const inR = (x, y, R) => R.some(([a, b, c, d]) => x >= a && x < c && y >= b && y < d);
  let tm = 0;
  const rnd = Math.random;
  // regnstrimmorna: fast mönster som faller (x0, y0, fart); ritas där de råkar vara inne i ett område
  const drops = Array.from({ length: s2 ? 0 : 230 }, () => ({ x: rnd() * (FW + 40), y: rnd() * FH, v: 190 + rnd() * 60, a: 0.5 + rnd() * 0.35, n: 4 + ((rnd() * 3) | 0) }));
  const gdrops = Array.from({ length: 46 }, () => ({ x: rnd() * FW, y: rnd() * FH, v: 120 + rnd() * 50 }));
  const beads = [];          // droppar som rinner nedför rutan
  const rings = [];          // ringar i pölarna
  const splash = [];         // stänk på marken
  const dripsP = [];         // droppar som faller från gästerna
  const spots = [];          // blöta fläckar på dinerns golv
  let beadT = 0, ringT = 0, splT = 0;
  function update(dt) {
    tm += dt;
    beadT -= dt; ringT -= dt; splT -= dt;
    if (beadT <= 0 && glas.length) {
      beadT = 0.25 + rnd() * 0.35;
      const [a, b, c, d] = glas[(rnd() * glas.length) | 0];
      beads.push({ x: a + ((rnd() * (c - a)) | 0), y: b + rnd() * (d - b) * 0.5, v: 0, wait: 0.4 + rnd() * 1.6, y1: d });
    }
    for (const B of beads) { if (B.wait > 0) B.wait -= dt; else { B.v = Math.min(9, B.v + 14 * dt); B.y += B.v * dt; } }
    for (let i = beads.length - 1; i >= 0; i--) if (beads[i].y >= beads[i].y1) beads.splice(i, 1);
    if (!s2 && ringT <= 0) {
      ringT = 0.12 + rnd() * 0.2;
      const [cx, cy, rx, ry] = PUDDLES[(rnd() * PUDDLES.length) | 0];
      rings.push({ x: Math.round(cx + (rnd() * 2 - 1) * (rx - 3)), y: Math.round(cy + (rnd() * 2 - 1) * (ry - 1) * 0.5), t: 0 });
    }
    for (const R of rings) R.t += dt;
    for (let i = rings.length - 1; i >= 0; i--) if (rings[i].t > 0.55) rings.splice(i, 1);
    if (!s2 && splT <= 0) {
      splT = 0.03 + rnd() * 0.04;
      const x = (rnd() * FW) | 0, y = 90 + ((rnd() * (FH - 92)) | 0);
      if (inR(x, y, ute) && !(x < 262 && y < 191)) splash.push({ x, y, t: 0 });
    }
    for (const S of splash) S.t += dt;
    for (let i = splash.length - 1; i >= 0; i--) if (splash[i].t > 0.16) splash.splice(i, 1);
    for (const D of dripsP) { D.vy += 220 * dt; D.y += D.vy * dt; D.x += D.vx * dt; }
    for (let i = dripsP.length - 1; i >= 0; i--) {
      const D = dripsP[i];
      if (D.y >= D.fy) { dripsP.splice(i, 1); if (s2 && D.fy > 90) addSpot(D.x, D.fy); }
    }
    for (const S of spots) S.t += dt;
    for (let i = spots.length - 1; i >= 0; i--) if (spots[i].t > 30) spots.splice(i, 1);
  }
  function addSpot(x, y) {
    if (spots.length > 70) spots.shift();
    spots.push({ x: Math.round(x), y: Math.round(y), w: 2 + ((rnd() * 3) | 0), t: 0 });
  }
  // en droppe från en gäst (x, y = var den lossnar, fy = golvet under gästen); vx > 0 = stänker åt sidan
  function drip(x, y, fy, vx = 0, vy = 0) { if (dripsP.length < 160) dripsP.push({ x, y, fy, vx, vy }); }
  // gästen skakar av sig: en kaskad droppar åt båda hållen
  function shake(x, y) {
    for (let i = 0; i < 14; i++) { const sgn = i & 1 ? 1 : -1; drip(x + sgn * (3 + rnd() * 4), y - 30 + rnd() * 18, y + (rnd() * 4 - 1), sgn * (14 + rnd() * 26), -20 - rnd() * 30); }
    for (let i = 0; i < 4; i++) addSpot(x + (rnd() * 12 - 6), y + rnd() * 3);
  }
  const px = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  // på rutorna: strimmor i glaset och droppar som rinner (efter bakgrunden)
  function drawGlass(ctx) {
    for (const D of gdrops) {
      const y = (D.y + tm * D.v) % FH, x = Math.round((D.x - tm * D.v * 0.3) % FW + FW) % FW;
      for (let j = 0; j < 3; j++) { const yy = Math.round(y) + j, xx = x - (j >> 1); if (inR(xx, yy, glas)) px(ctx, xx, yy, 'rgba(232,242,252,0.7)'); }
    }
    // fler strimmor i det lilla glaset: varje ruta får sin egen tätare rad
    for (const [a, b, c, d] of glas) {
      const n = Math.max(3, ((c - a) / 3) | 0);
      for (let i = 0; i < n; i++) {
        const h = hash(i, a, 31), v = 70 + h * 50, y = b + ((tm * v + h * 97) % (d - b + 4)) - 2, x = a + ((i * 4 + ((h * 4) | 0)) % (c - a));
        for (let j = 0; j < 3; j++) { const yy = Math.round(y) + j, xx = x - (j >> 1); if (yy >= b && yy < d && xx >= a) px(ctx, xx, yy, 'rgba(232,242,252,0.75)'); }
      }
    }
    for (const B of beads) {
      const y = Math.round(B.y);
      px(ctx, B.x, y, 'rgba(240,248,255,0.85)'); px(ctx, B.x, y + 1, 'rgba(90,104,120,0.55)');
      if (B.v > 1 && y - 1 >= 0) px(ctx, B.x, y - 1, 'rgba(220,234,246,0.35)');
    }
  }
  // på marken: ringar i pölarna, blöta fläckar på dinerns golv (före personerna)
  function drawFloor(ctx) {
    for (const R of rings) {
      const r = R.t < 0.18 ? 1 : R.t < 0.36 ? 2 : 3, c = `rgba(226,236,244,${(0.75 - R.t).toFixed(2)})`;
      px(ctx, R.x - r, R.y, c); px(ctx, R.x + r, R.y, c);
      if (r > 1) { for (let i = 1 - r; i < r; i++) { px(ctx, R.x + i, R.y - 1, c); px(ctx, R.x + i, R.y + 1, c); } }
    }
    for (const S of spots) {
      const a = Math.max(0, 0.42 * (1 - S.t / 30));
      ctx.fillStyle = `rgba(150,190,214,${a.toFixed(2)})`; ctx.fillRect(S.x - (S.w >> 1), S.y, S.w, 1);
      ctx.fillStyle = `rgba(236,246,252,${(a * 0.9).toFixed(2)})`; ctx.fillRect(S.x - (S.w >> 1), S.y, 1, 1);
    }
  }
  // ute: strimmorna framför allt (gästerna sitter ute i steg 1), stänk på marken, dropparna från gästerna
  function drawOutside(ctx) {
    for (const D of drops) {
      const y = (D.y + tm * D.v) % FH, x0 = ((D.x - tm * D.v * 0.33) % (FW + 40) + FW + 40) % (FW + 40);
      const c = `rgba(228,240,252,${D.a.toFixed(2)})`;
      for (let j = 0; j < D.n; j++) { const yy = Math.round(y) + j, xx = Math.round(x0 - j / 3); if (inR(xx, yy, ute)) px(ctx, xx, yy, c); }
    }
    for (const S of splash) {
      const c = 'rgba(232,242,250,0.8)';
      if (S.t < 0.08) px(ctx, S.x, S.y, c); else { px(ctx, S.x - 1, S.y - 1, c); px(ctx, S.x + 1, S.y - 1, c); }
    }
    for (const D of dripsP) { px(ctx, Math.round(D.x), Math.round(D.y), 'rgba(196,226,246,0.95)'); px(ctx, Math.round(D.x), Math.round(D.y) - 1, 'rgba(160,200,228,0.5)'); }
  }
  return { update, drawGlass, drawFloor, drawOutside, drip, shake, _n: () => ({ drops: drops.length, beads: beads.length, rings: rings.length, drips: dripsP.length, spots: spots.length }) };
}

// ---------- blöta gäster ----------
let scr = null;
// ritar en person via draw(c, x, y) och lägger en blå, mörk ton över kläder och hår (blött), wet 0..1
export function drawWet(ctx, x, y, wet, draw) {
  const X = Math.round(x), Y = Math.round(y);
  if (!(wet > 0)) { draw(ctx, X, Y); return; }
  if (!scr) { scr = document.createElement('canvas'); scr.width = 32; scr.height = 50; }
  const c = scr.getContext('2d');
  c.clearRect(0, 0, 32, 50);
  draw(c, 16, 45);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = `rgba(34,62,104,${(0.26 * wet).toFixed(2)})`; c.fillRect(0, 0, 32, 50);
  c.globalCompositeOperation = 'source-over';
  ctx.drawImage(scr, X - 16, Y - 45);
  // blanka droppar i håret och på axlarna
  ctx.fillStyle = 'rgba(236,248,255,0.9)';
  ctx.fillRect(X - 3, Y - 33, 1, 1); ctx.fillRect(X + 3, Y - 31, 1, 1); ctx.fillRect(X - 5, Y - 21, 1, 1);
}

// pratbubbla med text, spetsen nedåt i (x, tip); håller sig inne i bilden
export function drawSay(ctx, x, tip, s, alpha = 1) {
  const w = textW(SMALL, s) + 6, h = 11, cx = Math.round(x);
  const x0 = Math.max(2, Math.min(FW - w - 2, cx - (w >> 1))), y0 = Math.round(tip) - h - 2;
  const tx = Math.max(x0 + 3, Math.min(x0 + w - 4, cx));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#1e1418';
  ctx.fillRect(x0 + 1, y0, w - 2, h); ctx.fillRect(x0, y0 + 1, w, h - 2);
  ctx.fillRect(tx - 1, y0 + h, 3, 1); ctx.fillRect(tx, y0 + h + 1, 1, 1);
  ctx.fillStyle = '#fff8ec';
  ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2); ctx.fillRect(tx, y0 + h - 1, 1, 1);
  ctx.fillStyle = '#d6e6f0'; ctx.fillRect(x0 + 1, y0 + h - 2, w - 2, 1);
  ctxText(ctx, SMALL, s, x0 + 3, y0 + 3, '#2a1c1e');
  ctx.globalAlpha = 1;
}

let lastLine = {};
// en replik ur listan (in, mitt, ut), aldrig samma två gånger i rad
export function regnRad(kind) {
  const L = lines(kind), val = L.length > 1 ? L.filter((x) => x !== lastLine[kind]) : L;
  const s = val[Math.floor(Math.random() * val.length)];
  lastLine[kind] = s;
  return s;
}

// «Halt golv»-skylten i dinern (gul A-skylt med en figur som halkar), ritas på (x, y) = fötterna
export function paintWetSign() {
  const c = document.createElement('canvas'); c.width = 13; c.height = 17;
  const g = c.getContext('2d');
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  g.fillStyle = 'rgba(30,20,24,0.35)'; g.fillRect(1, 15, 11, 2);
  for (let y = 1; y < 15; y++) {
    const half = Math.min(5, 2 + (y >> 2));
    for (let x = 6 - half; x <= 6 + half; x++) {
      const edge = x === 6 - half || x === 6 + half || y === 1 || y === 14;
      P(x, y, edge ? '#6a4a10' : x < 6 ? '#ffd23f' : '#f0b429');
    }
  }
  P(6, 0, '#6a4a10');
  // halkande figur
  [[6, 4], [5, 5], [6, 5], [7, 5], [6, 6], [5, 7], [7, 7], [4, 8], [8, 8], [3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11]]
    .forEach(([x, y]) => P(x, y, '#2a1c1e'));
  return c;
}
