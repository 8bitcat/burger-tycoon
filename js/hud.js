// Remsan överst (18 px): lokalens titel, dagen, nästa mål med mätare, kassan och klockan.
// Progressionen syns alltid – i serveringen och i kvällsmenyn.
import { txt, meter, ICONS, INK, GOLD, CHALK, BIG, SMALL, fit } from './ui.js';
import { stageOf, stageReady, hireMeters } from './state.js';
import { t, kr } from './i18n.js';
import { HUD_H } from './room.js';

// Nästa mål: { title, a: {icon, have, need, txt}, b: {...} }
export function nextGoal(s) {
  const st = stageReady(s);
  const m0 = hireMeters(s);
  // Drive-in kräver kock och servitör: först anställningen, sedan lokalen (rapporten 17 dec, s1)
  if (st && (st.staffOk || m0.locked || m0.full)) return {
    title: t('Nästa: {0}', t(st.stage.name)),
    a: { icon: 'smile', have: s.happyTotal, need: st.stage.needHappy, txt: `${s.happyTotal}/${st.stage.needHappy}` },
    b: { icon: 'coin', have: s.cash, need: st.stage.cost, txt: `${Math.max(0, Math.round(s.cash))}/${st.stage.cost}` },
  };
  const m = hireMeters(s);
  if (!m.full) return {
    title: m.role === 'kock' ? t('Nästa: anställ en kock') : t('Nästa: anställ en servitör'),
    a: { icon: 'coin', have: m.cash, need: m.needCash, txt: `${Math.max(0, Math.round(m.cash))}/${m.needCash}` },
    b: { icon: 'slice', have: m.avg, need: m.needAvg, txt: `${m.avg.toFixed(1)}/${m.needAvg}` },
  };
  if (st) return {
    title: t('Nästa: {0}', t(st.stage.name)),
    a: { icon: 'smile', have: s.happyTotal, need: st.stage.needHappy, txt: `${s.happyTotal}/${st.stage.needHappy}` },
    b: { icon: 'coin', have: s.cash, need: st.stage.cost, txt: `${Math.max(0, Math.round(s.cash))}/${st.stage.cost}` },
  };
  return { title: t('Nästa: Kedjan (i en uppdatering)'), a: null, b: null };
}
const smile = () => ICONS.smile;
// cash/today: dagen skickar kassan som räknar upp under dagen och dagens intäkt hittills (rapporten 17 dec, a1)
export function drawHud(ctx, s, { clock = null, cash: shown = null, today = 0 } = {}) {
  ctx.fillStyle = INK; ctx.fillRect(0, 0, 384, HUD_H);
  ctx.fillStyle = '#7a1a22'; ctx.fillRect(0, HUD_H - 1, 384, 1);
  // rutig kant (dinerns rutgolv) längst ner på remsan
  for (let x = 0; x < 384; x += 2) { ctx.fillStyle = (x >> 1) & 1 ? '#c9323a' : '#f1ebe0'; ctx.fillRect(x, HUD_H - 2, 2, 1); }
  const st = stageOf(s);
  txt(ctx, t(st.name), 4, 2, GOLD, { font: BIG, shadow: '#5a3a10' });
  txt(ctx, t('Dag {0}', s.day) + (clock ? '  ' + clock : ''), 4, 11, CHALK);
  // mål
  const g = nextGoal(shown == null ? s : { ...s, cash: shown }), mx = 118;   // målstapeln följer kassan som räknar upp
  txt(ctx, fit(g.title, 180), mx, 2, '#f4dca0');
  let x = mx;
  for (const part of [g.a, g.b]) {
    if (!part) continue;
    const ic = part.icon === 'coin' ? ICONS.coin : part.icon === 'slice' ? ICONS.slice : smile();
    ctx.drawImage(ic, x, 9 + (ic.height < 7 ? 1 : 0));
    x += ic.width + 2;
    meter(ctx, x, 11, 34, 3, part.need ? part.have / part.need : 1);
    x += 37;
    txt(ctx, part.txt, x, 10, part.have >= part.need ? '#8ee03c' : CHALK);
    x += 56;
  }
  // kassan
  const val = shown ?? s.cash, cash = kr(val);
  const w = txt(ctx, cash, 380, 2, val < 0 ? '#ff6a6a' : '#fff4c0', { font: BIG, align: 'right', shadow: '#3a2a10' });
  ctx.drawImage(ICONS.coin, 380 - w - 9, 2);
  if (today > 0) txt(ctx, t('I dag +{0}', kr(today)), 380, 11, '#8ee03c', { align: 'right' });
}
export { SMALL };
