// Ljud och musik: filer gjorda med vår lokala AI (Stable Audio Open för effekterna, ACE-Step för musiken, se
// audio/README.md), spelade med WebAudio. Filerna laddas i bakgrunden efter första trycket. Tills en fil finns, eller
// om den inte går att ladda, spelas det gamla syntljudet som reserv. Inga köpta ljud, inget från molnet.
import { AUDIO_FILES } from './config.js';
let ac = null, master = null, sfxBus = null, musicBus = null, muted = false, musicOff = false;
const MASTER = 0.9;
// ljud av/på (knappen på startskärmen) – sparas i telefonen
const LJUD_KEY = 'burgertycoon.ljud';
// musik av/på för sig (notknappen på startskärmen, 1.1.3) – effekterna låter ändå
const MUSIK_KEY = 'burgertycoon.musik';
try { muted = localStorage.getItem(LJUD_KEY) === 'av'; musicOff = localStorage.getItem(MUSIK_KEY) === 'av'; } catch { /* ingen lagring */ }

// ---------- tabellerna ----------
// spelets namn → { f: fil i audio/sfx/ (eller en lista: en slumpas, aldrig samma två gånger i rad), v: volym 0..1,
//   j: slumpad tonhöjd ±, med: [[annat ljud, fördröjning s]] }
// glada och sura gäster (16 dec, Carl: «ljud som en glad/sur person, fler olika ljud»): riktiga CC0-inspelningar,
// två män och två kvinnor var (audio/KALLOR.md)
const GLAD = ['glad_1', 'glad_2', 'glad_3', 'glad_4'], SUR = ['sur_1', 'sur_2', 'sur_3', 'sur_4'];
const SFX = {
  click: { f: 'klick', v: 0.45, j: 0.04 },        // knappar och val
  tap: { f: 'tick', v: 0.4, j: 0.05 },            // små steg i designern
  chalk: { f: 'skylt', v: 0.55, j: 0.06 },        // flikar på bokstavstavlan
  fel: { f: 'fel', v: 0.45, j: 0.02 },            // går inte: en riktig «fel svar»-summer (16 dec, CC0)
  tom: { f: 'tom', v: 0.6, j: 0.05 },             // slut i lådan: handen tar i en tom stållåda (16 dec)
  bun: { f: 'brod', v: 0.6, j: 0.06 },            // brödet på brädan, toppbrödet på
  sauce: { f: 'sas', v: 0.55, j: 0.06 },          // tubflaskan
  cheese: { f: 'ost', v: 0.6, j: 0.06 },          // ostskivan
  veg: { f: 'gront', v: 0.55, j: 0.07 },          // sallad, tomat, lök …
  pattyon: { f: 'biff_pa', v: 0.55, j: 0.05 },    // biffen på hällen
  flip: { f: 'vand', v: 0.55, j: 0.05 },          // vänd
  pattyoff: { f: 'biff_av', v: 0.55, j: 0.05 },   // av hällen
  fryin: { f: 'frit_ner', v: 0.5, j: 0.04 },      // korgen ner i oljan
  fryout: { f: 'frit_upp', v: 0.5, j: 0.04 },     // korgen upp
  ok: { f: 'klar', v: 0.5, j: 0 },                // en sida/korgen är gyllene
  burnt: { f: 'brand', v: 0.55, j: 0.03 },        // något bränns: fettet flammar upp, knastrar och ryker (16 dec)
  trash: { f: 'papper', v: 0.6, j: 0.05 },         // slängd
  wrap: { f: 'papper', v: 0.6, j: 0.05 },         // i påsen
  tray: { f: 'bricka', v: 0.55, j: 0.05 },        // på brickan
  bell: { f: 'pass', v: 0.5, j: 0.02 },           // klockan på disken, stängning
  door: { f: 'dorr', v: 0.45, j: 0.03 },          // dörrklockan när en gäst kommer
  buzz: { f: 'neon', v: 0.22, j: 0.05 },          // neon/glödlampor
  cash: { f: 'kassa', v: 0.5, j: 0.02 },          // gästen betalar
  coin: { f: 'mynt', v: 0.5, j: 0.05 },           // dricks
  buy: { f: 'mynt', v: 0.5, j: 0.03, med: [['cash', 0.05]] },   // köp på kvällen
  happy: { f: GLAD, v: 0.5, j: 0.03 },            // nöjd gäst: en glad människa, flera olika (16 dec)
  sad: { f: SUR, v: 0.5, j: 0.03 },               // sur gäst: en sur människa, flera olika (16 dec)
  miss: { f: SUR, v: 0.5, j: 0.03 },
  fanfare: { f: 'niva', v: 0.55, j: 0 },          // ny lokal, anställd
};
// slingor som spelet styr med loop(namn, nivå 0..1): fil + full volym
const LOOPS = { fras: { f: 'fras', v: 0.3 }, bubbel: { f: 'bubbel', v: 0.28 } };   // hällen fräser, frityren bubblar
// «musiken» är miljöljud sedan 1.1.4 (16 dec, Carl: «mäniskor som pratar restaurangkök i bakgrunden»; AI-slingorna
// underkändes, «ai verkar inte fatta så bra»): riktiga CC0-inspelningar ur D:\GamesProjects\miljoljud\inspelat (delas
// med andra spel, källorna i KALLOR-burger.md och audio/KALLOR.md). Filerna i audio/miljo/ ligger på −23 LUFS.
// Köket (kok-1/kok-2, en slumpas varje dag) går hela dagen; startskärmen och kvällen har köket lägre.
// Nivån (Carl 16 dec: «bakgrundsljudet får inte ta över … men ligga i bakgrunden så man hör det tydligt», 10–14 dB under
// effekterna): stekbordet, kassan och gästerna ligger på ≈ −29 LUFS ut (högsta momentana, median), köket på 0,17 ≈ −39,4
// och köket + fullt sorl ≈ −38,4, alltså ~10,5 dB under. Bara slingorna som spelas ligger avkodade (~70 MB per slinga).
// Carls ja 16 dec 23:18 («Slingor att godkänna»): kok-1 dag och startskärm, kok-2 dag (varvas med kok-1) och kväll 3 dB
// lägre (−11 dB dag, −14 dB kväll under effekterna).
// Nivån mätt om 16 dec kväll (python tools/ljud/matt_miljo.py): effekterna ligger på −32,9 LUFS ut (en minut typiskt spel)
// och −33,8 (högsta momentana per effekt, median), inte −29 som förut. Med 0,17 låg köket bara 6 dB under. Nu: köket dag
// 0,10 ≈ −44 LUFS (−11 dB), kvällen 0,07 (−14 dB), köket + fullt sorl −43 (−10 dB).
const MUSIC = { meny: { f: ['kok-1'], v: 0.07 }, dag: { f: ['kok-1', 'kok-2'], v: 0.10 }, kvall: { f: ['kok-2'], v: 0.07 } };
// Matsalens sorl (Carl 16 dec: restaurangslingorna «bara på senare banor när det är många gäster – inte i början»):
// ett lager ovanpå köket från Hörndinern (lokal 2), starkare ju fler gäster som är inne; i plåtvagnen bara köket.
// Bara de godkända restaurang-1/2 (Carls ja 16 dec 23:18, slumpas); restaurang-3–5 väntade på hans OK och togs ur spelet.
// Upp till −12 dB under effekterna, tonas på ~1,5 s.
const CROWD = ['restaurang-1', 'restaurang-2'], CROWD_V = 0.05, CROWD_TC = 0.5;   // fullt sorl ≈ −49,6 LUFS (−16,7 dB)
// ---------- laddning ----------
const buf = {};            // nyckel → AudioBuffer (null = gick inte att ladda)
const pending = {};
const url = (p) => new URL(p, document.baseURI).href;
function decode(ab) {      // Safari äldre än 14.1 har bara callback-varianten
  return new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
}
function load(key, path) {
  if (key in buf) return Promise.resolve(buf[key]);
  if (pending[key]) return pending[key];
  // iPhone: Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen kom (APPLE-FEL.md, Beacon Beat 5c97e93).
  return (pending[key] = fetch(url(path)).then((r) => { if ((!r.ok && r.status !== 0)) throw new Error(r.status); return r.arrayBuffer(); })
    .then(decode).then((b) => (buf[key] = b)).catch(() => (buf[key] = null)));
}
const sfxKey = (f) => 's_' + f, musKey = (f) => 'm_' + f;
const loadSfx = (f) => load(sfxKey(f), `audio/sfx/${f}.m4a`);
const loadMiljo = (f) => load(musKey(f), `audio/miljo/${f}.m4a`);
const sfxFiles = (s) => [].concat(s.f);
function preload() {
  if (!AUDIO_FILES) return;   // ljudfilerna är inte gjorda än (config.js)
  // ugnens slinga först, sedan effekterna en i taget; miljöslingan laddas av music() när den behövs; inget blockerar spelet
  Promise.all(Object.values(LOOPS).map((l) => loadSfx(l.f)))
    .then(() => [...new Set(Object.values(SFX).flatMap(sfxFiles))].reduce((p, f) => p.then(() => loadSfx(f)), Promise.resolve()));
}

// ---------- grund ----------
export function unlockAudio() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : MASTER; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.36; sfxBus.connect(master);   // som förut (0,32) med volymtabellen
      musicBus = ac.createGain(); musicBus.gain.value = musicOff ? 0 : 1; musicBus.connect(master);
      preload();
      if (want) { const w = want; want = null; curName = null; music(w); }
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  } catch { /* inget ljud */ }
}
export function setMuted(m) {
  muted = !!m;
  try { localStorage.setItem(LJUD_KEY, muted ? 'av' : 'pa'); } catch { /* ingen lagring */ }
  // direkt, inte med en övergång: ett pausat ljud (iOS i bakgrunden, ingen ljudenhet) kör aldrig schemalagda ändringar
  if (master) { master.gain.cancelScheduledValues(0); master.gain.value = muted ? 0 : MASTER; }
}
export const isMuted = () => muted;
export function setMusicOff(m) {
  musicOff = !!m;
  try { localStorage.setItem(MUSIK_KEY, musicOff ? 'av' : 'pa'); } catch { /* ingen lagring */ }
  if (musicBus) { musicBus.gain.cancelScheduledValues(0); musicBus.gain.value = musicOff ? 0 : 1; }
}
export const isMusicOff = () => musicOff;
// i bakgrunden (appen lämnad, skärmen släckt) ska inget låta
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  try { if (document.hidden) ac.suspend(); else ac.resume(); } catch { /* ok */ }
});

// ---------- syntljuden (reserv) ----------
function tone(f0, f1, dur, type = 'square', vol = 0.5, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(sfxBus); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.3, hp = 800, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t0);
}
const SYNTH = {
  click: () => tone(660, 520, 0.05, 'square', 0.25),
  tap: () => tone(880, 880, 0.03, 'square', 0.18),
  chalk: () => noise(0.06, 0.15, 3000),
  fel: () => { tone(220, 200, 0.12, 'square', 0.3); tone(170, 150, 0.16, 'square', 0.3, 0.1); },
  tom: () => { tone(220, 200, 0.12, 'square', 0.3); tone(170, 150, 0.16, 'square', 0.3, 0.1); },
  bun: () => { noise(0.06, 0.25, 300); tone(160, 110, 0.06, 'sine', 0.35); },
  sauce: () => { noise(0.14, 0.2, 400); tone(260, 160, 0.1, 'sine', 0.2); },
  cheese: () => { noise(0.05, 0.25, 800); tone(200, 150, 0.05, 'sine', 0.3); },
  veg: () => noise(0.1, 0.18, 2500),
  pattyon: () => { noise(0.05, 0.4, 200); noise(0.5, 0.18, 3000, 0.04); },
  flip: () => { noise(0.08, 0.2, 1500); noise(0.35, 0.16, 3000, 0.08); },
  pattyoff: () => noise(0.1, 0.2, 1500),
  fryin: () => noise(0.6, 0.2, 2000),
  fryout: () => { noise(0.1, 0.2, 1200); tone(400, 380, 0.08, 'triangle', 0.15, 0.08); },
  wrap: () => noise(0.12, 0.25, 2200),
  tray: () => { tone(300, 260, 0.06, 'triangle', 0.3); noise(0.03, 0.15, 800); },
  ok: () => { tone(880, 880, 0.07, 'square', 0.25); tone(1320, 1320, 0.1, 'square', 0.25, 0.07); },
  burnt: () => { noise(0.35, 0.25, 1500); tone(330, 150, 0.25, 'sawtooth', 0.18); },
  trash: () => { noise(0.1, 0.3, 300); tone(150, 100, 0.12, 'triangle', 0.3); },
  bell: () => { tone(1760, 1700, 0.35, 'sine', 0.35); tone(2640, 2600, 0.25, 'sine', 0.12); },
  door: () => { tone(1200, 1200, 0.12, 'triangle', 0.2); tone(900, 900, 0.18, 'triangle', 0.2, 0.1); },
  buzz: () => tone(120, 118, 0.12, 'sawtooth', 0.05),
  cash: () => { tone(1320, 1320, 0.1, 'square', 0.18); tone(1760, 1760, 0.3, 'triangle', 0.2, 0.08); },
  coin: () => { tone(988, 988, 0.06, 'square', 0.25); tone(1319, 1319, 0.14, 'square', 0.25, 0.06); noise(0.05, 0.1, 5000, 0.02); },
  buy: () => { tone(523, 523, 0.05, 'square', 0.22); tone(784, 784, 0.08, 'square', 0.22, 0.05); },
  happy: () => { tone(784, 784, 0.07, 'triangle', 0.22); tone(1175, 1175, 0.12, 'triangle', 0.22, 0.07); },
  sad: () => tone(330, 150, 0.25, 'sawtooth', 0.22),
  miss: () => tone(330, 150, 0.25, 'sawtooth', 0.22),
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'square', 0.25, i * 0.12)),
};

// ---------- effekter ----------
const last = {}, lastVar = {};
let lastPick = null;
function pickBuf(name, s) {        // en av varianterna som har laddats, inte samma som förra gången om det finns fler
  const ok = sfxFiles(s).filter((f) => buf[sfxKey(f)]);
  if (!ok.length) return null;
  const val = ok.length > 1 ? ok.filter((f) => f !== lastVar[name]) : ok;
  const f = val[Math.floor(Math.random() * val.length)];
  lastVar[name] = f; lastPick = f;
  return buf[sfxKey(f)];
}
function playFile(name, delay) {   // true om filen spelades (eller ljudet är av), annars tar syntljudet över
  const s = SFX[name]; if (!s) return false;
  const b = pickBuf(name, s); if (!b) return false;
  if (muted) return true;
  const now = ac.currentTime; if (last[name] && now - last[name] < 0.04) return true; last[name] = now;
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = b; src.playbackRate.value = 1 + (Math.random() * 2 - 1) * (s.j || 0); g.gain.value = s.v;
  src.connect(g); g.connect(sfxBus); src.start(now + delay);
  for (const [n, d] of s.med || []) play(n, { delay: delay + d });
  return true;
}
// play('dough') osv. (namnen i SFX-tabellen); opts.delay i sekunder
export function play(name, opts = {}) {
  try {
    if (!ac || muted) return;
    const d = opts.delay || 0;
    if (playFile(name, d)) return;
    if (d > 0) setTimeout(() => { try { SYNTH[name]?.(); } catch { /* inget ljud */ } }, d * 1000);
    else SYNTH[name]?.();
  } catch { /* inget ljud */ }
}

// ---------- slingor ----------
const loops = {};          // namn → { src, g, synth }
function trimLoop(src, b) { // AAC kan ha tystnad i början/slutet; hoppa över den så att slingan inte klickar
  const x = b.getChannelData(0), eps = 1e-4; let a = 0, e = x.length - 1;
  while (a < e && Math.abs(x[a]) < eps) a++; while (e > a && Math.abs(x[e]) < eps) e--;
  if (e - a > b.sampleRate * 0.5) { src.loopStart = a / b.sampleRate; src.loopEnd = (e + 1) / b.sampleRate; }
  return src.loopStart || 0;
}
function synthCrackle() {  // reserv för ugnen: lågt brus med små knäppar
  const sr = ac.sampleRate, b = ac.createBuffer(1, sr * 2, sr), x = b.getChannelData(0); let y = 0;
  for (let i = 0; i < x.length; i++) { y = 0.97 * y + 0.03 * (Math.random() * 2 - 1); x[i] = y * 3 + (Math.random() < 0.0008 ? (Math.random() - 0.5) : 0); }
  return b;
}
// loop('fras', 1) när ugnen gräddar, loop('fras', 0) när den är tom
export function loop(name, level = 1) {
  if (!ac) return;
  const L0 = LOOPS[name]; if (!L0) return;
  let L = loops[name];
  const b = buf[sfxKey(L0.f)];
  if (!L && level <= 0) return;
  if (!L || (L.synth && b)) {   // starta, eller byt reserven mot filen när den har laddats
    const g = L?.g || ac.createGain();
    if (!L) { g.gain.value = 0; g.connect(sfxBus); }
    if (L?.src) try { L.src.stop(ac.currentTime + 0.05); } catch { /* ok */ }
    const src = ac.createBufferSource(); src.buffer = b || synthCrackle(); src.loop = true; src.connect(g);
    src.start(0, b ? trimLoop(src, b) : 0);
    L = loops[name] = { src, g, synth: !b };
  }
  const v = Math.max(0, Math.min(1, level)) * (L.synth ? 0.05 : L0.v);
  if (L.lv !== v) { L.g.gain.setTargetAtTime(v, ac.currentTime, 0.15); L.lv = v; }
}
function quietLoops() { for (const n in loops) loop(n, 0); }

// ---------- musik (miljöljudet) ----------
let want = null, cur = null, curName = null, token = 0, lastFile = {};
const FADE = 2.0;
const pickFile = (lista, forra) => { const val = lista.length > 1 ? lista.filter((f) => f !== forra) : lista; return val[Math.floor(Math.random() * val.length)]; };
function fadeOut(o, t, fade) {   // tona ut och släpp slingan ur minnet när den har tystnat (om ingen annan använder den)
  o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + fade);
  try { o.src.stop(t + fade + 0.05); } catch { /* ok */ }
  setTimeout(() => { if (o.key !== cur?.key && o.key !== crowd?.key) { delete buf[o.key]; delete pending[o.key]; } }, (fade + 0.3) * 1000);
}
// music('meny') på startskärmen, music('dag') i köket, music('kvall') på kvällsmenyn; byter med övertoning och slingar utan glapp
export function music(name) {
  if (name && !MUSIC[name]) name = null;
  quietLoops();            // ny scen: ugnens fräs tystnar
  if (!ac) { want = name; return; }
  stopCrowd();             // matsalens sorl hör till dagen; en ny dag slumpar en ny slinga
  if (name === curName) return;
  curName = name; const my = ++token, t = ac.currentTime;
  if (cur) { fadeOut(cur, t, FADE); cur = null; }
  if (!name || !AUDIO_FILES) return;
  const f = lastFile[name] = pickFile(MUSIC[name].f, lastFile[name]);
  loadMiljo(f).then((b) => {
    if (!b || my !== token) return;
    const src = ac.createBufferSource(), g = ac.createGain(), t0 = ac.currentTime;
    src.buffer = b; src.loop = true;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(MUSIC[name].v, t0 + FADE);
    src.connect(g); g.connect(musicBus); src.start(t0, trimLoop(src, b)); cur = { src, g, key: musKey(f), f };
  });
}

// ---------- matsalens sorl ----------
let crowd = null, crowdLast = null;
// crowdLevel(0..1) varje bildruta under dagen: 0 = bara köket. Laddas först när det behövs, ändras långsamt.
export function crowdLevel(level) {
  if (!ac || !AUDIO_FILES) return;
  const v = Math.max(0, Math.min(1, level)) * CROWD_V;
  if (!crowd) {
    if (v <= 0) return;
    const f = crowdLast = pickFile(CROWD, crowdLast), my = token;
    crowd = { f, key: musKey(f), lv: v, g: null, src: null };
    const c = crowd;
    loadMiljo(f).then((b) => {
      if (!b || crowd !== c || my !== token) return;
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = b; src.loop = true; g.gain.value = 0;
      src.connect(g); g.connect(musicBus); src.start(0, trimLoop(src, b) + Math.random() * 30);
      c.src = src; c.g = g; g.gain.setTargetAtTime(c.lv, ac.currentTime, CROWD_TC);
    });
    return;
  }
  if (Math.abs(crowd.lv - v) < 0.002) return;
  crowd.lv = v;
  if (crowd.g) crowd.g.gain.setTargetAtTime(v, ac.currentTime, CROWD_TC);
}
function stopCrowd() {
  if (!crowd) return;
  const c = crowd; crowd = null;
  if (c.g) fadeOut(c, ac.currentTime, FADE); else { delete pending[c.key]; }
}

// för testerna: vilka filer som laddats och vilka som inte gick
window.__ppSound = {
  lastVar: () => lastPick,
  status: () => ({
    ctx: !!ac, state: ac?.state, t: ac?.currentTime, muted, musicOff, music: curName, master: master ? master.gain.value : 0,
    musicBus: musicBus ? musicBus.gain.value : 0, musicVol: curName ? MUSIC[curName].v : 0, miljo: cur?.f || null, crowd: crowd ? { f: crowd.f, lv: crowd.lv } : null, sfxBus: sfxBus ? sfxBus.gain.value : 0,
    loaded: Object.keys(buf).filter((k) => buf[k]), failed: Object.keys(buf).filter((k) => !buf[k]),
    loops: Object.fromEntries(Object.entries(loops).map(([n, L]) => [n, L.lv || 0])),
    loopSynth: Object.fromEntries(Object.entries(loops).map(([n, L]) => [n, L.synth])),
  }),
};
