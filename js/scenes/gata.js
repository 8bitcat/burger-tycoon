// GATAN (startskärmen): kvällsgatan snett uppifrån som i Pixel Pizza 0.2.1 och Pixelcity. Burgarhålet är en lucka
// i en tegelfasad mellan en stängd kiosk och en tvättomat, med stekhällen och frityren synliga därinne och en
// pyttliten uteservering (två bord) på trottoaren. Folk går förbi, ställer sig i kö vid luckan, får en påse med
// burgare och pommes och går, eller sätter sig och äter. Bilar kör förbi och os stiger ur fläkten på taket.
// Bakgrunden målas en gång (Pix → canvas, cachas); allt som rör sig ritas per bildruta och sorteras på fötternas
// y, så att den som står längre fram skymmer den bakom.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { cached, grid, gset, gblit, gCanvas, outlined, burgerGrid, SIZES } from '../burger-art.js';
import { drawPerson, makeLook } from '../core/people.js';
import { WALK_SEQ } from '../walker.js';

const W = 384, H = 216;
export const ROOF0 = 12, CORN = 40, BAND = 80, GF = 84, WALL = 128, CURB = 160, ROAD0 = 162, ROAD1 = 196;
export const HATCH = { x0: 160, x1: 204, y0: 96, y1: 116 };
const LEDGE = 116;                       // luckans hylla (överkanten)
const COOK = { x: 182, y: 132 };         // stekaren står inne i hålet, syns från midjan och upp
const QUEUE = [[182, 137], [167, 139], [153, 139], [139, 139], [125, 139], [111, 139]];
const LANES = [154, 157];                // trottoarens gångfiler (fötterna)
export const TABLES = [{ x: 248, y: 146 }, { x: 290, y: 146 }];
const POLE = 322;                        // stolpen i blomlådan som håller ljusslingan
const LAMP = { x: 356, y: 159 };
const BOARD = { x: 140, y: 150 };        // trottoarpratare
const VENT = { x: 302, y: 20 };          // köksfläkten på plåttaket (skylten står framför burgarhålets tak)

// ---------- bakgrunden ----------
const facadeOf = (x) => (x < 96 ? 'A' : x < 150 ? 'B' : x < 236 ? 'C' : x < 320 ? 'D' : 'E');
const PLASTER = { A: [0xc89a5a, 0xb08448], B: [0x7a9488, 0x64807a], D: [0x7a88a8, 0x66748e], E: [0xc08a8a, 0xa87474] };

function brick(x, y) {
  const row = (y / 5) | 0, ly = y % 5, off = row & 1 ? 6 : 0, lx = (x + off) % 12, bx = ((x + off) / 12) | 0;
  if (ly === 4 || lx === 11) return 0x3e2a2c;
  let c = [0x8e3a26, 0x7e3220, 0x9a4028, 0x6e2a1c][(hash(bx, row, 81) * 4) | 0];
  if (ly === 0) c = mix(c, 0xffd0b0, 0.08);
  return c;
}
function plaster(f, x, y) {
  const [a, b] = PLASTER[f];
  let c = mix(a, b, (y - CORN) / 88 + (bayer(x, y) - 0.5) * 0.18);
  const n = hash(x >> 1, y >> 1, 31);
  if (n < 0.05) c = mul(c, 0.92); else if (n > 0.97) c = mix(c, 0xffffff, 0.12);
  return c;
}
function wallAt(x, y) { const f = facadeOf(x); return f === 'C' ? brick(x, y) : plaster(f, x, y); }

// ett fönster i övervåningen: tänt (gardiner, lampa) eller mörkt med spegling
function window1(P, x, y, w, h, seed) {
  const lit = hash(seed, 3, 7) < 0.62, warm = hash(seed, 4, 7) < 0.8;
  P.rect(x - 1, y - 1, w + 2, h + 2, 0x2a2026);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c;
    if (lit) { c = mix(warm ? 0xffd890 : 0xc8e0ff, warm ? 0xe89a48 : 0x8aa8d8, j / h + (bayer(x + i, y + j) - 0.5) * 0.2); }
    else { c = mix(0x232a44, 0x141a2e, j / h); if (i + j === 3 || i + j === 4) c = 0x3a4468; }
    P.px(x + i, y + j, c);
  }
  if (lit) {
    const cur = hash(seed, 5, 7);
    if (cur < 0.5) { const cc = cur < 0.25 ? 0xd85a4a : 0xe8dcc0; for (let j = 0; j < h; j++) { P.px(x, y + j, cc); P.px(x + 1, y + j, mul(cc, 0.85)); P.px(x + w - 1, y + j, cc); P.px(x + w - 2, y + j, mul(cc, 0.85)); } }
    if (hash(seed, 6, 7) < 0.4) { const sx = x + (w >> 1); P.vl(sx, y, 3, 0x3a2a20); P.rect(sx - 2, y + 3, 5, 2, 0xfff0c0); }   // taklampa
  }
  P.vl(x + (w >> 1), y, h, 0x2a2026); P.hl(x, y + (h >> 1) - 1, w, 0x2a2026);   // spröjs
  P.rect(x - 2, y + h + 1, w + 4, 2, 0xd8d0c0); P.hl(x - 2, y + h + 2, w + 4, 0x8a8478);   // fönsterbräda
  if (hash(seed, 8, 7) < 0.3) {                                                              // blomlåda
    P.rect(x - 1, y + h - 1, w + 2, 3, 0x6a3a22);
    for (let i = 0; i < w + 2; i += 2) P.px(x - 1 + i, y + h - 2, [0xd84a5a, 0xf0d040, 0x4a9a4a, 0xe07ad0][(hash(seed, i, 9) * 4) | 0]);
  }
}

function paintStreet() {
  return cached('gata-bg', () => {
    const P = new Pix(W, H);
    // himlen ovanför taken (kväll, några stjärnor)
    for (let y = 0; y < ROOF0 + 6; y++) for (let x = 0; x < W; x++) {
      let c = mix(0x10142e, 0x3a2a5a, y / (ROOF0 + 6) + (bayer(x, y) - 0.5) * 0.12);
      if (hash(x, y, 3) > 0.992) c = 0xfff6d8;
      P.px(x, y, c);
    }
    // taken sedda ovanifrån: tegel, skiffer, papp och plåt, mörkare längre bort
    const ROOFS = [[0, 96, 'tegel', 12], [96, 150, 'skiffer', 16], [150, 236, 'papp', 14], [236, 320, 'plat', 10], [320, 384, 'tegel', 14]];
    for (const [x0, x1, kind, top] of ROOFS) {
      const y0 = ROOF0 + (top - 12);
      for (let y = y0; y < CORN; y++) for (let x = x0; x < x1; x++) {
        const k = (y - y0) / (CORN - y0);
        let c;
        if (kind === 'tegel') { const ly = (y - y0) % 4, lx = (x + (((y - y0) >> 2) & 1) * 3) % 6; c = ly === 3 ? 0x4a2018 : lx === 5 ? 0x5a2a1e : mix(0x7a3424, 0xa84a30, ly / 3); }
        else if (kind === 'skiffer') { const ly = (y - y0) % 3, lx = (x + (((y - y0) / 3 | 0) & 1) * 2) % 5; c = ly === 2 || lx === 4 ? 0x23262e : mix(0x3a4050, 0x4a5060, hash(x / 5 | 0, y / 3 | 0, 4)); }
        else if (kind === 'plat') { c = (x - x0) % 7 === 0 ? 0x8a9098 : (x - x0) % 7 === 1 ? 0x4a5058 : 0x6a7078; }
        else { c = mix(0x34323a, 0x2a282e, hash(x, y, 6)); if (hash(x, y, 7) < 0.05) c = 0x46444c; }
        c = mul(c, 0.55 + k * 0.45);
        P.px(x, y, c);
      }
      if (y0 > ROOF0) for (let y = ROOF0; y < y0; y++) for (let x = x0; x < x1; x++) P.px(x, y, mix(0x10142e, 0x3a2a5a, y / (ROOF0 + 6)));
    }
    // skorstenar och ventiler
    for (const [cx, cy] of [[24, 20], [128, 22], [262, 18], [350, 22]]) { P.rect(cx, cy, 8, 12, 0x6a3a2a); P.hl(cx, cy, 8, 0x9a5a40); P.rect(cx - 1, cy - 2, 10, 2, 0x3a2a26); }
    // köksfläkten: en plåthuv på ett rör, oset ritas per bildruta
    P.rect(VENT.x - 2, VENT.y + 4, 5, 12, 0x6a7078); P.vl(VENT.x - 2, VENT.y + 4, 12, 0xa8b0b8);
    P.rect(VENT.x - 6, VENT.y, 13, 5, 0x8a9098); P.hl(VENT.x - 6, VENT.y, 13, 0xd0d8e0); P.hl(VENT.x - 6, VENT.y + 4, 13, 0x4a5058);
    // taklisten
    for (let x = 0; x < W; x++) { P.px(x, CORN, 0x1e1a22); P.px(x, CORN + 1, 0xb8b0a4); P.px(x, CORN + 2, 0x8a8478); P.px(x, CORN + 3, 0x4a4450); }
    // fasaderna
    for (let y = CORN + 4; y < WALL; y++) for (let x = 0; x < W; x++) P.px(x, y, wallAt(x, y));
    for (const xb of [96, 150, 236, 320]) { P.vl(xb, CORN + 4, WALL - CORN - 4, 0x2a2026); P.vl(xb + 1, CORN + 4, WALL - CORN - 4, mix(wallAt(xb + 1, 90), 0xffffff, 0.15)); }
    // övervåningens fönster
    let s = 1;
    for (const [x0, x1] of [[0, 96], [96, 150], [150, 236], [236, 320], [320, 384]]) {
      const n = Math.max(1, Math.round((x1 - x0) / 30)), step = (x1 - x0) / n;
      for (let i = 0; i < n; i++) window1(P, Math.round(x0 + step * i + step / 2 - 7), 52, 14, 20, s++);
    }
    // gördelbandet mellan våningarna
    for (let x = 0; x < W; x++) { P.px(x, BAND, 0xc8c0b0); P.px(x, BAND + 1, 0xa8a090); P.px(x, BAND + 2, 0x7a7468); P.px(x, BAND + 3, 0x3a3440); }

    // A: kiosken, nedfälld jalusi med klotter
    P.rect(10, 87, 76, 7, 0x1e2a3a); P.box(10, 87, 76, 7, 0x0e1420);
    for (let i = 0; i < 9; i++) P.rect(16 + i * 8, 89, 5, 3, i % 3 === 0 ? 0xf0c040 : 0x4a6a9a);
    for (let y = 95; y < WALL; y++) for (let x = 12; x < 84; x++) {
      const c = (y - 95) % 3 === 2 ? 0x5a5c64 : mix(0x9a9ca4, 0x7a7c84, (y - 95) / 33);
      P.px(x, y, c);
    }
    for (let i = 0; i < 70; i++) {                         // klottret: en taggad krumelur
      const t = i / 70, x = 22 + t * 48, y = 110 + Math.sin(t * 14) * 6 + Math.sin(t * 5) * 3;
      P.rect(x, y, 2, 2, t < 0.5 ? 0xe85aa8 : 0x5ad8e8);
    }
    P.box(11, 94, 74, WALL - 94, 0x2a2a32);
    // B: portuppgång med lykta och husnummer
    P.rect(110, 94, 24, 34, 0x2a1a14); P.rect(112, 96, 20, 32, 0x2e5a44); P.hl(112, 96, 20, 0x4a7a60);
    P.rect(114, 98, 16, 6, 0xffd890); P.vl(122, 98, 6, 0x2e5a44);
    P.rect(114, 107, 7, 19, 0x285038); P.rect(123, 107, 7, 19, 0x285038); P.px(121, 116, 0xd8b24a); P.px(123, 116, 0xd8b24a);
    P.rect(139, 96, 4, 5, 0xfff0b0); P.box(138, 95, 6, 7, 0x2a2026); P.ell(141, 100, 14, 16, 0xffe0a0, 0.18, 4);
    P.rect(100, 96, 7, 5, 0x2a4a8a); P.px(102, 98, 0xffffff); P.px(104, 98, 0xffffff);
    // C: burgarhålet. Luckan (insidan: vitt kakel, stekhällens glöd, frityren och fläktkåpan)
    const { x0: hx0, x1: hx1, y0: hy0, y1: hy1 } = HATCH;
    for (let y = hy0; y < hy1; y++) for (let x = hx0; x < hx1; x++) {
      const ly = (y - hy0) % 4, lx = (x - hx0) % 5;
      let c = ly === 3 || lx === 4 ? 0xb8c0c0 : 0xf0f4ec;
      c = mix(c, 0xffa050, 0.22 + 0.2 * (y - hy0) / (hy1 - hy0));
      const g = Math.hypot((x - 192) / 16, (y - 111) / 9);   // hällens sken nere till höger
      if (g < 1) c = mix(c, 0xff6a2a, (1 - g) * 0.55);
      P.px(x, y, c);
    }
    P.rect(184, 96, 20, 3, 0x9aa4ae); P.hl(184, 98, 20, 0x5a6068); P.rect(186, 99, 16, 1, 0x3a3e44);                    // fläktkåpan
    P.rect(184, 108, 20, 3, 0x2a2a32); P.hl(184, 108, 20, 0x8a9098);                                                   // stekhällen (kanten)
    for (let i = 0; i < 3; i++) { P.rect(186 + i * 6, 106, 5, 2, 0x6e3a1e); P.hl(186 + i * 6, 106, 5, 0x9a5a34); }       // tre biffar
    P.rect(162, 104, 12, 8, 0xc0c6ce); P.hl(162, 104, 12, 0xe8ecf0); P.rect(163, 106, 10, 3, 0x3a2a18); P.hl(163, 107, 10, 0xffcc40);  // frityren
    P.rect(164, 101, 6, 3, 0xffe070); P.hl(164, 101, 6, 0xfff4a8);                                                     // pommes i korgen
    P.rect(176, 99, 6, 2, 0x8a6a4a); P.rect(176, 97, 3, 2, 0xd8a868); P.rect(179, 96, 3, 3, 0xc8945a);                // hylla + påsar
    P.box(hx0 - 2, hy0 - 2, hx1 - hx0 + 4, hy1 - hy0 + 3, 0x2a1a14); P.box(hx0 - 1, hy0 - 1, hx1 - hx0 + 2, hy1 - hy0 + 2, 0x6a4a3a);
    // dörren bredvid
    P.rect(212, 92, 20, 36, 0x2a1a14); P.rect(214, 94, 16, 34, 0x5a3424); P.hl(214, 94, 16, 0x7a4a30);
    P.rect(216, 97, 12, 9, 0xf0b060); P.box(216, 97, 12, 9, 0x2a1a10); P.px(227, 114, 0xd8b24a); P.px(227, 115, 0xb8922a);
    // D: tvättomaten, kallt ljus och fyra maskiner
    for (let y = 92; y < 125; y++) for (let x = 244; x < 314; x++) P.px(x, y, mix(0xe4f2ff, 0xa8c8e8, (y - 92) / 33 + (bayer(x, y) - 0.5) * 0.12));
    for (let i = 0; i < 4; i++) {
      const mx = 250 + i * 16;
      P.rect(mx, 106, 14, 18, 0xf4f6f8); P.hl(mx, 106, 14, 0xffffff); P.vl(mx + 13, 106, 18, 0xc8ccd0);
      for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) { const r = Math.hypot(k, j); if (r <= 5.2) P.px(mx + 7 + k, 116 + j, r > 3.6 ? 0x3a4a6a : j < 0 ? 0xa8c8e8 : 0x6a90c0); }
      P.px(mx + 5, 114, 0xffffff);
      P.rect(mx + 2, 108, 4, 2, 0x6a7a8a);
    }
    P.rect(244, 94, 70, 7, 0x2a4a8a); for (let i = 0; i < 5; i++) { const bx = 256 + i * 12; P.rect(bx, 96, 6, 3, 0xffffff); P.px(bx + 2, 95, 0xffffff); P.px(bx + 3, 95, 0xffffff); }  // skylt med skjortor
    P.box(242, 90, 74, 36, 0x2a2026); P.box(243, 91, 72, 34, 0x8a96a8); P.vl(279, 92, 33, 0x8a96a8);
    P.ell(279, 140, 50, 12, 0xc8e4ff, 0.12, 4);
    // E: stängd butik med mörkt skyltfönster, stuprör
    P.rect(332, 94, 44, 32, 0x2a2026);
    for (let y = 96; y < 124; y++) for (let x = 334; x < 374; x++) { let c = mix(0x1a2036, 0x10142a, (y - 96) / 28); if ((x - y + 400) % 23 < 2) c = 0x2a3456; P.px(x, y, c); }
    P.rect(334, 112, 40, 12, 0x2a2230); for (let i = 0; i < 4; i++) P.rect(338 + i * 9, 106 - (i & 1) * 3, 6, 6 + (i & 1) * 3, [0x6a4a8a, 0x8a6a3a, 0x3a6a5a, 0x8a3a3a][i]);
    P.vl(322, CORN + 4, WALL - CORN - 4, 0x5a5c66); P.vl(323, CORN + 4, WALL - CORN - 4, 0x8a8c96);
    // sockeln längs husen
    for (let x = 0; x < W; x++) { P.px(x, WALL - 2, mul(wallAt(x, WALL - 2), 0.6)); P.px(x, WALL - 1, 0x2a2630); }
    // trottoaren (plattor, slagskugga närmast husen)
    for (let y = WALL; y < CURB; y++) for (let x = 0; x < W; x++) {
      const lx = x % 16, ly = (y - WALL) % 10, tx = (x / 16) | 0, ty = ((y - WALL) / 10) | 0;
      let c = lx === 15 || ly === 9 ? 0x3e3c46 : mix(0x5e5c68, 0x54525e, hash(tx, ty, 41));
      if (hash(x, y, 42) < 0.03) c = mul(c, 0.88);
      if (y < WALL + 4) c = mul(c, 0.7 + (y - WALL) * 0.075);
      P.px(x, y, c);
    }
    // gatstenskanten och gatan
    for (let x = 0; x < W; x++) { P.px(x, CURB, 0xa8a4b0); P.px(x, CURB + 1, 0x6a6672); }
    for (let y = ROAD0; y < ROAD1; y++) for (let x = 0; x < W; x++) {
      let c = mix(0x2c2c36, 0x24242e, hash(x, y, 5));
      if (hash(x, y, 7) < 0.02) c = 0x3a3a46;
      if (y === ROAD0 + 1) c = 0x1c1c24;
      if (y >= 178 && y <= 179 && ((x / 10) | 0) % 2 === 0) c = 0xb8b090;   // mittlinjen
      P.px(x, y, c);
    }
    P.ell(96, 186, 6, 2, 0x4a4a58, 1, 1); P.ell(96, 186, 4, 1.4, 0x34343e, 1, 1);    // brunnslock
    for (let x = 0; x < W; x++) { P.px(x, ROAD1, 0x6a6672); P.px(x, ROAD1 + 1, 0xa8a4b0); }
    for (let y = ROAD1 + 2; y < H; y++) for (let x = 0; x < W; x++) {
      const lx = x % 16, ly = (y - ROAD1 - 2) % 10;
      P.px(x, y, lx === 15 || ly === 9 ? 0x3e3c46 : mix(0x5a5864, 0x504e5a, hash(x >> 4, (y - ROAD1) / 10 | 0, 43)));
    }
    // ljuset: luckans varma sken på trottoaren, uteserveringens slinga, lyktans pöl
    P.ell(182, 134, 44, 12, 0xffb060, 0.28, 5);
    P.ell(268, 144, 48, 12, 0xffd080, 0.14, 4);
    P.ell(LAMP.x, LAMP.y - 2, 38, 13, 0xffe8a0, 0.2, 5);
    P.ell(LAMP.x, 178, 30, 10, 0xffe8a0, 0.08, 3);
    // markisen över luckan: röd och senapsgul, sedd snett uppifrån, med tandad kappa
    for (let y = 85; y < 93; y++) for (let x = 154; x < 210; x++) {
      const k = (y - 85) / 8;
      const c = ((x - 154) / 7 | 0) & 1 ? 0xf2b630 : 0xc8302a;
      P.px(x, y, mul(c, 0.68 + k * 0.32));
    }
    for (let x = 154; x < 210; x++) { const t = ((x - 154) % 7) < 4 ? 2 : 0, c = ((x - 154) / 7 | 0) & 1 ? 0xc88a18 : 0x9a2420; for (let y = 93; y < 94 + t; y++) P.px(x, y, c); }
    P.hl(153, 84, 58, 0x3a2a26);
    return P.flush();
  });
}

// luckans hylla (ritas framför stekaren) och ljusslingan
function paintLedge() {
  return cached('gata-hylla', () => {
    const P = new Pix(52, 8);
    P.rect(0, 0, 52, 3, 0xb8b0a4); P.hl(0, 0, 52, 0xe8e0d4); P.rect(0, 3, 52, 2, 0x7a7468); P.rect(2, 5, 48, 3, 0x2a2026, 0.4);
    return P.flush();
  });
}
const LIGHTS = (() => {
  const pts = [], a = [212, 92], b = [POLE, 98];
  for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 9)]); }
  return pts;
})();

// ---------- Vinterrushen (js/handelse.js): snö på tak, listor och fönsterbleck, istappar och julbelysning ----------
// Ett genomskinligt lager ovanpå bakgrunden (cachas). Snöflingorna och lamporna ritas per bildruta i draw().
const FACADES = [0, 96, 150, 236, 320, 384];
const SNO = 0xf4f6fb, SNO2 = 0xd8e0ee, SNO3 = 0xb4c2d8;
function paintVinter() {
  return cached('gata-vinter', () => {
    const P = new Pix(W, H);
    // taken: mest snö, lite av taket syns igenom, mörkare längre bort
    const ROOFS = [[0, 96, 12], [96, 150, 16], [150, 236, 14], [236, 320, 10], [320, 384, 14]];
    for (const [x0, x1, top] of ROOFS) {
      const y0 = ROOF0 + (top - 12);
      // ett jämnt snötäcke med vågig nederkant (taket syns närmast taklisten); längre bort är snön mörkare
      for (let x = x0; x < x1; x++) {
        const kant = CORN - 4 - Math.round(hash(x >> 3, 9, 91) * 4 + Math.sin(x * 0.45) * 1.2);
        for (let y = y0; y < kant; y++) { const k = (y - y0) / (CORN - y0); P.px(x, y, y === kant - 1 ? SNO2 : mul(SNO, 0.7 + k * 0.3)); }
      }
    }
    for (const [cx, cy] of [[24, 20], [128, 22], [262, 18], [350, 22]]) { P.hl(cx - 1, cy - 3, 10, SNO); P.hl(cx, cy - 4, 8, SNO); P.hl(cx - 1, cy - 2, 10, SNO2); }
    P.hl(VENT.x - 6, VENT.y - 1, 13, SNO); P.hl(VENT.x - 5, VENT.y - 2, 11, SNO);
    // taklisten och gördelbandet: en snövall med blå skugga, istappar under taklisten
    for (let x = 0; x < W; x++) {
      P.px(x, CORN - 1, SNO); P.px(x, CORN, hash(x, 1, 92) < 0.5 ? SNO : SNO2);
      P.px(x, BAND - 1, hash(x >> 1, 2, 93) < 0.7 ? SNO : SNO2); P.px(x, BAND, SNO2);
      const h = hash(x, 3, 94);
      if (h < 0.13) { const n = 1 + ((h * 30) | 0) % 3; for (let j = 0; j < n; j++) P.px(x, CORN + 4 + j, j === n - 1 ? SNO3 : 0xe4eef8); }
    }
    // fönsterblecken (samma fönster som paintStreet)
    for (const [x0, x1] of [[0, 96], [96, 150], [150, 236], [236, 320], [320, 384]]) {
      const n = Math.max(1, Math.round((x1 - x0) / 30)), step = (x1 - x0) / n;
      for (let i = 0; i < n; i++) { const x = Math.round(x0 + step * i + step / 2 - 7); P.hl(x - 1, 50, 16, SNO); P.hl(x - 1, 72, 16, SNO); P.hl(x, 73, 14, SNO2); }
    }
    // markisen över luckan och snödrivor längs husväggen och trottoarkanten
    for (let x = 154; x < 210; x++) { P.px(x, 85, SNO); if (hash(x, 4, 95) < 0.6) P.px(x, 86, SNO2); }
    for (let x = 0; x < W; x++) {
      if (x > 150 && x < 214) continue;                                 // köns plats framför luckan är skottad
      const a = hash(x >> 2, 5, 96);
      if (a < 0.7) { P.px(x, WALL + 1, SNO, 0.9); if (a < 0.45) P.px(x, WALL + 2, SNO2, 0.85); }
    }
    for (let x = 0; x < W; x++) { const a = hash(x >> 2, 6, 97); if (a < 0.6) { P.px(x, CURB - 1, SNO, 0.85); if (a < 0.3) P.px(x, CURB - 2, SNO2, 0.8); } }
    return P.flush();
  });
}
// julbelysningen under taklisten: en slinga per fasad som hänger i en båge
const JUL = (() => {
  const pts = [];
  for (let f = 0; f < FACADES.length - 1; f++) {
    const a = FACADES[f] + 3, b = FACADES[f + 1] - 3;
    for (let x = a; x <= b; x += 6) { const t = (x - a) / Math.max(1, b - a); pts.push([x, Math.round(CORN + 6 + Math.sin(t * Math.PI) * 4)]); }
  }
  return pts;
})();
const JULFARG = [['#e83a3a', '#7a2020'], ['#4ac85a', '#22602c'], ['#ffd23f', '#806018'], ['#5aa8ff', '#24507a']];

function paintTable() {
  return cached('gata-bord', () => {
    const P = new Pix(30, 18);
    for (const lx of [3, 25]) { P.rect(lx, 6, 2, 11, 0x2a2a32); P.vl(lx, 6, 11, 0x6a6a78); }
    for (let y = 0; y < 7; y++) for (let x = 0; x < 30; x++) {
      let c = y < 5 ? mix(0xe8eef0, 0xc0ccd0, y / 5 + (bayer(x, y) - 0.5) * 0.15) : y === 5 ? 0x8a949a : 0x4a4a56;
      if (x === 0 || x === 29) c = 0x3a3a44;
      P.px(x, y, c);
    }
    P.hl(1, 0, 28, 0xffffff);
    return P.flush();
  });
}
// stolarna: röda dinerstolar i stället för pizzerians gröna bistrostolar
function paintChair() {
  return cached('gata-stol', () => {
    const P = new Pix(14, 22);
    const a = 0xb8302a, hi = 0xe05a4a, lo = 0x7a1e1a;
    for (let x = 0; x < 14; x += 3) P.vl(x + 1, 0, 9, a);
    P.hl(0, 0, 14, hi); P.hl(0, 1, 14, a); P.hl(0, 8, 14, a);
    P.rect(0, 12, 14, 3, a); P.hl(0, 12, 14, hi); P.hl(0, 14, 14, lo);
    for (const lx of [1, 11]) P.rect(lx, 9, 2, 13, 0x8a9098);
    return P.flush();
  });
}
function paintLamp() {
  return cached('gata-lykta', () => {
    const P = new Pix(18, 100);
    P.rect(7, 12, 3, 86, 0x2a2a32); P.vl(8, 12, 86, 0x4a4a56);
    P.rect(5, 95, 7, 5, 0x2a2a32);
    P.rect(2, 4, 13, 8, 0x3a3a44); P.rect(4, 8, 9, 4, 0xfff0b0); P.rect(1, 2, 15, 3, 0x2a2a32); P.px(8, 1, 0x2a2a32);
    return P.flush();
  });
}
// trottoarpratare med en burgare och pommes ritade med krita
function paintBoard() {
  return cached('gata-pratare', () => {
    const P = new Pix(18, 22);
    P.line(1, 21, 4, 0, 0x5a3a20); P.line(16, 21, 13, 0, 0x5a3a20);
    P.rect(3, 1, 12, 15, 0x23302a); P.box(3, 1, 12, 15, 0x8a5a34);
    for (let x = 5; x < 13; x++) if (hash(x, 3, 2) < 0.75) P.px(x, 3, 0xf0c040);                    // rubriken
    P.rect(6, 6, 6, 2, 0xe0a040); P.hl(7, 5, 4, 0xf0c070);                                               // toppbröd
    P.hl(5, 8, 8, 0x6ac040); P.hl(6, 9, 6, 0x8a4a2a); P.hl(6, 10, 6, 0xe0a040);                          // sallad, biff, bröd
    P.rect(11, 11, 2, 3, 0xd8392c); P.px(11, 10, 0xffe070); P.px(12, 10, 0xffe070);                      // pommes
    for (let x = 5; x < 10; x++) if (hash(x, 13, 2) < 0.7) P.px(x, 13, 0xe8e4d8);                       // priset
    return P.flush();
  });
}
const CAR_COL = [0xc8302a, 0x3a6ac0, 0xe8e4d8, 0x2a2a32, 0xf0b429, 0x46a35a, 0x8a8c96];
function paintCar(ci, right) {
  return cached(`gata-bil${ci}${right ? 'h' : 'v'}`, () => {
    const P = new Pix(46, 24);
    const c = CAR_COL[ci], dk = mul(c, 0.62), hi = mix(c, 0xffffff, 0.3);
    // taket sett snett uppifrån, rutorna, karossen, hjulen
    P.rect(12, 2, 22, 6, hi); P.hl(12, 2, 22, mix(c, 0xffffff, 0.5));
    for (let x = 10; x < 36; x++) for (let y = 8; y < 13; y++) P.px(x, y, (x === 22 || x === 23) ? dk : mix(0x3a4a6a, 0x8aa0c8, (y - 8) / 5));
    P.rect(2, 13, 42, 7, c); P.hl(2, 13, 42, hi); P.hl(2, 19, 42, dk); P.rect(4, 12, 6, 1, c); P.rect(36, 12, 6, 1, c);
    P.hl(22, 15, 2, dk);
    for (const wx of [10, 34]) { P.ell(wx, 20, 4, 3.5, 0x1a1a1e, 1, 1); P.rect(wx - 1, 19, 2, 2, 0x8a8c96); }
    const f = right ? 43 : 2, b = right ? 2 : 43;
    P.rect(f - (right ? 1 : 0), 14, 2, 2, 0xfff6c8); P.rect(b - (right ? 0 : 1), 14, 2, 2, 0xe02a2a);
    return P.flush();
  });
}

// ---------- burgarna på gatan ----------
// en liten brun påse att bära (ta med); pommes sticker upp ur vissa
function carryBag(fries) {
  return cached('gata-pase|' + (fries ? 1 : 0), () => {
    const G = grid(9, 11);
    for (let y = 2; y < 11; y++) for (let x = 0; x < 9; x++) {
      let c = hash(x, y, 9) < 0.1 ? 0xc8945a : 0xd8a868;
      if (y === 2) c = (x & 1) ? 0xe8bc80 : 0xc8945a;
      if (x === 0) c = 0xe8bc80; if (x === 8 || y === 10) c = 0x9a6a38;
      gset(G, x, y, c);
    }
    gset(G, 3, 6, 0xc8302a); gset(G, 4, 6, 0xc8302a); gset(G, 5, 6, 0xc8302a); gset(G, 4, 7, 0x6e3a1e);   // biffstämpeln
    if (fries) for (let x = 5; x < 8; x++) for (let y = (hash(x, 2, 5) * 2) | 0; y < 2; y++) gset(G, x, y, (x + y) & 1 ? 0xffe070 : 0xf0b828);
    return gCanvas(outlined(G));
  });
}
// burgaren (och pommesen) på bordet, och det som blir kvar
function seatPlate(b, fries, eaten) {
  return cached(`gata-tallrik|${eaten ? 'x' : JSON.stringify(b)}|${fries ? 1 : 0}`, () => {
    const G = grid(17, 8);
    for (let x = 0; x < 17; x++) { gset(G, x, 6, 0xf06a5a); gset(G, x, 7, 0xb02a20); }       // röd bricka med papper
    for (let x = 1; x < 12; x++) gset(G, x, 5, 0xfdf8ec);
    if (!eaten) { const B = burgerGrid(b, SIZES.M); gblit(G, B, 1, 6 - B.h); }
    else for (const [x, y, c] of [[3, 5, 0xd8944a], [4, 5, 0xf6e2b8], [7, 5, 0xe8dcc8], [8, 4, 0xd8a868]]) gset(G, x, y, c);
    if (fries) {
      const top = eaten ? 4 : 1;
      for (let x = 12; x < 16; x++) for (let y = top; y < 6; y++) gset(G, x, y, y < 3 ? ((x + y) & 1 ? 0xffe070 : 0xf0b828) : x === 12 ? 0xe03a2a : 0xc8281e);
    }
    return gCanvas(outlined(G));
  });
}

// ---------- livet på gatan ----------
const BURGERS = [
  { bun: 'sesam', patty: 'notbiff', pq: { a: 2, b: 2 }, cheese: 'cheddar', sauce: 'ketchup', tops: ['sallad', 'tomat'], closed: true },
  { bun: 'brod', patty: 'notbiff', pq: { a: 2, b: 2 }, cheese: 'cheddar', sauce: 'dressing', tops: ['sallad', 'rodlok', 'gurka'], closed: true },
  { bun: 'brioche', patty: 'notbiff', pq: { a: 2, b: 2 }, cheese: null, sauce: 'bbq', tops: ['bacon', 'stektlok'], closed: true },
  { bun: 'sesam', patty: 'kyckling', pq: { a: 2, b: 2 }, cheese: null, sauce: 'chipotle', tops: ['sallad', 'jalapeno'], closed: true },
  { bun: 'brod', patty: 'halloumi', pq: { a: 2, b: 2 }, cheese: null, sauce: 'ketchup', tops: ['sallad', 'tomat', 'ananas'], closed: true },
];
const rnd = (a, b) => a + Math.random() * (b - a);
const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));

export function makeStreet(cookLook, opts = {}) {
  let tm = 0, seq = 0, spawnT = 0.3, carT = rnd(2, 5), serveT = 0, serving = null, smokeT = 0;
  const peds = [], cars = [], queue = [], smoke = [];
  // Vinterrushen: snöflingor, de närmaste lite större och snabbare
  const vinter = !!opts.vinter;
  const flakes = vinter ? Array.from({ length: 90 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, big: i % 6 === 0, ph: Math.random() * 6 })) : [];
  const seats = TABLES.flatMap((t) => [-1, 1].map((side) => ({ t, side, x: t.x + side * 7, y: t.y - 6, ax: t.x + side * 21, dir: 'down', who: null })));

  function add(p) { p.id = seq++; p.look = p.look || makeLook(); p.speed = p.speed || rnd(22, 30); peds.push(p); return p; }
  function exitPath(p, x, y) {
    const lane = LANES[(Math.random() * 2) | 0], toRight = Math.random() < 0.5;
    if (Math.random() < 0.2) return [[x, lane], [x + rnd(-30, 30), H + 44]];   // korsar gatan och försvinner nedåt
    return [[x, lane], [toRight ? W + 16 : -16, lane]];
  }
  function spawn(first) {
    const r = Math.random(), fromLeft = Math.random() < 0.5, lane = LANES[(Math.random() * 2) | 0];
    const sx = first ? rnd(20, 360) : fromLeft ? -14 : W + 14;
    if (r < 0.5 && queue.length < QUEUE.length) {         // vill ha en burgare
      const p = add({ x: sx, y: lane, state: 'toq', path: [] });
      if (Math.random() < 0.25 && !first) { p.x = rnd(60, 300); p.y = H + 44; }   // kommer över gatan
      queue.push(p);
      return;
    }
    add({ x: sx, y: lane, state: 'pass', path: [[fromLeft ? W + 16 : -16, lane]] });
  }
  for (let i = 0; i < 4; i++) spawn(true);
  // en gäst sitter redan och äter när skärmen öppnas
  { const s = seats[1]; const p = add({ x: s.x, y: s.y, state: 'eat', eatT: 9, seat: s, bg: BURGERS[0], fries: true, dir: s.dir }); s.who = p; }

  function step(p, dt) {
    if (!p.path.length) return true;
    const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), sp = p.speed * dt;
    if (d <= sp) { p.x = tx; p.y = ty; p.path.shift(); return !p.path.length; }
    p.x += dx / d * sp; p.y += dy / d * sp; p.dir = dirOf(dx, dy); p.moving = true;
    return false;
  }

  function update(dt) {
    tm += dt;
    for (const f of flakes) {
      f.y += (f.big ? 16 : 9) * dt; f.x += Math.sin(tm * 0.9 + f.ph) * (f.big ? 6 : 4) * dt - 2 * dt;
      if (f.y > H) { f.y = -2; f.x = Math.random() * W; }
      if (f.x < -2) f.x += W + 4;
    }
    spawnT -= dt;
    if (spawnT <= 0) { spawn(false); spawnT = rnd(1.4, 3.2); }
    carT -= dt;
    if (carT <= 0) {
      const right = Math.random() < 0.5;
      cars.push({ ci: (Math.random() * CAR_COL.length) | 0, right, x: right ? -50 : W + 50, y: right ? 193 : 177, v: rnd(48, 70) });
      carT = rnd(5, 11);
    }
    for (const c of cars) c.x += (c.right ? 1 : -1) * c.v * dt;
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].x < -60 || cars[i].x > W + 60) cars.splice(i, 1);
    // oset ur köksfläkten: små grå tussar som stiger, driver åt höger och tunnas ut
    smokeT -= dt;
    if (smokeT <= 0) { smoke.push({ x: VENT.x + rnd(-2, 2), y: VENT.y - 1, age: 0, life: rnd(2.2, 3.4), r: rnd(1.5, 2.5) }); smokeT = serving ? 0.22 : 0.45; }
    for (const s of smoke) { s.age += dt; s.y -= 7 * dt; s.x += (3 + Math.sin(s.age * 2 + s.r) * 2) * dt; }
    for (let i = smoke.length - 1; i >= 0; i--) if (smoke[i].age > smoke[i].life || smoke[i].y < -4) smoke.splice(i, 1);

    // kön: var och en går mot sin plats, den första beställer
    queue.forEach((p, i) => {
      const [qx, qy] = QUEUE[i];
      if (p.state === 'toq' || p.state === 'q') {
        if (Math.abs(p.x - qx) > 0.5 || Math.abs(p.y - qy) > 0.5) {
          // från gatan: först upp på trottoaren; längs trottoaren i gångfilen, sist in till platsen
          if (p.y > CURB + 2) p.path = [[p.x, LANES[1]]];
          else if (Math.abs(p.x - qx) > 4 && Math.abs(p.y - qy) > 3) p.path = [[qx, p.y]];
          else p.path = [[qx, qy]];
          step(p, dt);
        } else { p.state = 'q'; p.dir = i === 0 ? 'up' : 'right'; p.moving = false; }
      }
    });
    const front = queue[0];
    if (front && front.state === 'q' && !serving) { serving = front; serveT = 0; front.state = 'order'; front.dir = 'up'; }
    if (serving) {
      serveT += dt;
      if (serveT > 3.6) {
        const p = serving; serving = null; queue.shift();
        p.bg = BURGERS[(Math.random() * BURGERS.length) | 0];
        p.fries = Math.random() < 0.7;
        const free = seats.filter((s) => !s.who);
        if (free.length && Math.random() < 0.55) {
          const s = free[(Math.random() * free.length) | 0]; s.who = p; p.seat = s; p.state = 'toseat';
          p.path = [[s.ax, LANES[0]], [s.ax, s.y], [s.x, s.y]];
        } else { p.state = 'leave'; p.bag = true; p.path = exitPath(p, p.x, p.y); }
      }
    }
    for (const p of peds) {
      p.moving = false;
      if (p.state === 'pass' || p.state === 'leave') { if (step(p, dt)) p.gone = true; }
      else if (p.state === 'toseat') { if (step(p, dt)) { p.state = 'eat'; p.eatT = rnd(8, 14); p.dir = p.seat.dir; } }
      else if (p.state === 'eat') {
        p.eatT -= dt;
        if (p.eatT <= 0) {
          const s = p.seat; s.who = null; p.seat = null; p.state = 'leave';
          p.path = [[s.ax, s.y], ...exitPath(p, s.ax, LANES[0])];
        }
      }
    }
    for (let i = peds.length - 1; i >= 0; i--) if (peds[i].gone) peds.splice(i, 1);
  }

  function draw(ctx) {
    ctx.drawImage(paintStreet(), 0, 0);
    if (vinter) {
      ctx.drawImage(paintVinter(), 0, 0);
      // julbelysningen: tråden och lamporna, som tänds en färg i taget i en vandring
      ctx.fillStyle = '#1e1a22';
      for (let i = 0; i < JUL.length - 1; i++) { const [ax, ay] = JUL[i], [bx2, by] = JUL[i + 1]; if (bx2 - ax > 8) continue; for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(ax + (bx2 - ax) * k / 6), Math.round(ay + (by - ay) * k / 6), 1, 1); }
      const steg = Math.floor(tm * 2.5) % 4;
      JUL.forEach(([lx, ly], i) => {
        const [on, off] = JULFARG[i % 4], lit = (i % 4) !== steg;
        ctx.fillStyle = lit ? on : off; ctx.fillRect(lx, ly + 1, 1, 2);
        if (lit) { ctx.fillStyle = 'rgba(255,240,200,.18)'; ctx.fillRect(lx - 1, ly, 3, 4); }
      });
    }
    // oset ur fläkten
    for (const s of smoke) {
      const a = 0.45 * (1 - s.age / s.life), r = Math.round(s.r + s.age * 1.2);
      ctx.fillStyle = `rgba(200,196,206,${a.toFixed(2)})`; ctx.fillRect(Math.round(s.x - r), Math.round(s.y - r), r * 2, r * 2);
    }
    // stekaren i luckan: vänder sig mot hällen, vänder biffen (fräset), kommer tillbaka med påsen
    const turned = serving && serveT > 0.5 && serveT < 2.0;
    const withBag = serving && serveT >= 2.0;
    ctx.save(); ctx.beginPath(); ctx.rect(HATCH.x0, HATCH.y0, HATCH.x1 - HATCH.x0, HATCH.y1 - HATCH.y0); ctx.clip();
    // fräset från hällen: små ljusa prickar som hoppar över biffarna
    for (let i = 0; i < 4; i++) {
      const ph = (tm * (turned ? 3 : 1.6) + i * 0.27) % 1;
      ctx.fillStyle = `rgba(255,240,200,${(0.8 * (1 - ph)).toFixed(2)})`;
      ctx.fillRect(187 + ((i * 5 + ((tm * 7) | 0)) % 16), 105 - Math.round(ph * 5), 1, 1);
    }
    const cx = COOK.x + (turned ? 6 : 0);
    drawPerson(ctx, cx, COOK.y, cookLook, turned ? 'up' : 'down', withBag ? 9 : Math.sin(tm * 2) > 0.94 ? 4 : 0);
    ctx.restore();
    ctx.drawImage(paintLedge(), HATCH.x0 - 4, LEDGE);
    if (withBag && serveT > 2.3) { const sp = carryBag(true); ctx.drawImage(sp, COOK.x - (sp.width >> 1), LEDGE - sp.height + 1); }
    // ljusslingan (blinkar lite)
    ctx.fillStyle = '#1e1a22';
    for (let i = 0; i < LIGHTS.length - 1; i++) { const [ax, ay] = LIGHTS[i], [bx2, by] = LIGHTS[i + 1]; for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(ax + (bx2 - ax) * k / 6), Math.round(ay + (by - ay) * k / 6), 1, 1); }
    LIGHTS.forEach(([lx, ly], i) => {
      const on = Math.sin(tm * 3 + i * 1.7) > -0.8;
      ctx.fillStyle = on ? ['#ffe08a', '#ff9a6a', '#fff2c8'][i % 3] : '#8a6a3a'; ctx.fillRect(lx, ly + 1, 1, 2);
      if (on) { ctx.fillStyle = 'rgba(255,220,140,.22)'; ctx.fillRect(lx - 1, ly, 3, 4); }
    });

    const list = [];
    list.push({ fy: LAMP.y, draw: () => ctx.drawImage(paintLamp(), LAMP.x - 9, LAMP.y - 99) });
    list.push({ fy: BOARD.y, draw: () => ctx.drawImage(paintBoard(), BOARD.x - 9, BOARD.y - 21) });
    // stolpen som håller slingan, och blomlådorna
    for (const px of [214, POLE]) list.push({ fy: 158, draw: () => {
      if (px === POLE) { ctx.fillStyle = '#2a2a32'; ctx.fillRect(px - 1, 97, 2, 54); ctx.fillStyle = '#4a4a56'; ctx.fillRect(px - 1, 97, 1, 54); }
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(px - 8, 151, 16, 7); ctx.fillStyle = '#7a5232'; ctx.fillRect(px - 8, 151, 16, 1);
      ctx.fillStyle = '#2f6a3a'; for (let i = 0; i < 8; i++) ctx.fillRect(px - 7 + i * 2, 147 - ((i * 5) % 3), 2, 4 + ((i * 5) % 3));
      ctx.fillStyle = '#e85a6a'; ctx.fillRect(px - 4, 147, 1, 1); ctx.fillRect(px + 3, 146, 1, 1);
    } });
    for (const s of seats) list.push({ fy: s.y - 0.5, draw: () => ctx.drawImage(paintChair(), s.x - 7, s.y - 20) });
    for (const t of TABLES) list.push({ fy: t.y, draw: () => {
      ctx.drawImage(paintTable(), t.x - 15, t.y - 17);
      for (const s of seats) if (s.t === t && s.who && s.who.state === 'eat') {
        const sp = seatPlate(s.who.bg, s.who.fries, s.who.eatT < 3);
        ctx.drawImage(sp, s.x - (sp.width >> 1), t.y - 19);
      }
    } });
    for (const c of cars) list.push({ fy: c.y + 4, draw: () => {
      const sp = paintCar(c.ci, c.right), x = Math.round(c.x) - 23;
      ctx.fillStyle = 'rgba(10,8,20,.3)'; ctx.fillRect(x + 2, c.y - 2, 42, 4);
      ctx.drawImage(sp, x, c.y - 22);
    } });
    for (const p of peds) list.push({ fy: p.y, draw: () => {
      const seated = p.state === 'eat';
      const carry = !!p.bag && p.state === 'leave';
      const ph = tm * 8.5 + p.id * 0.37;
      const frame = seated ? (Math.sin(tm * 1.3 + p.id) > -0.2 ? 6 : 5) : carry ? (p.moving ? [7, 9, 8, 9][Math.floor(ph) % 4] : 9) : p.moving ? WALK_SEQ[Math.floor(ph) % 4] : (Math.sin(tm * 1.7 + p.id) > 0.93 ? 4 : 0);
      const bag = carry && (() => { const sp = carryBag(p.fries); ctx.drawImage(sp, Math.round(p.x) - (sp.width >> 1) + (p.dir === 'right' ? 6 : p.dir === 'left' ? -6 : 0), Math.round(p.y) - 9 - (sp.height - 1)); });
      if (bag && p.dir === 'up') bag();
      drawPerson(ctx, p.x, p.y, p.look, p.dir || 'down', frame);
      if (bag && p.dir !== 'up') bag();
    } });
    list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
    // snön faller framför allt på gatan
    for (const f of flakes) {
      ctx.fillStyle = f.big ? 'rgba(244,246,251,.95)' : 'rgba(244,246,251,.8)';
      ctx.fillRect(Math.round(f.x), Math.round(f.y), f.big ? 2 : 1, f.big ? 2 : 1);
    }
  }
  return { update, draw, _debug: { peds, queue, seats, cars, smoke, vinter, flakes } };
}
