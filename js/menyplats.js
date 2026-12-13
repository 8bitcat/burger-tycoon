// Menyplatserna (Carl 2026-12-13: «upp till 12 platser på menyn men de första två köper man för 2500 kr styck»).
// Lokalen ger sina platser (Plåtvagnen 3, Hörndinern 5), köpet «Fler menyplatser» ger +2, och resten köps för kassan
// i kvällsmenyn. Köpta platser (s.slotsBought) följer med till nästa lokal. Taket är MENU_MAX i alla lokaler.
import { MENU_MAX, SLOT_PRICES } from './data.js';
import { stageOf } from './state.js';
import { owns } from './kop.js';

export const menuSlots = (s) => Math.min(MENU_MAX, stageOf(s).menuSlots + (owns('menu') ? 2 : 0) + (s.slotsBought || 0));
// priset på nästa plats, eller 0 när menyn redan har alla platser
export function slotPrice(s) {
  if (menuSlots(s) >= MENU_MAX) return 0;
  const n = s.slotsBought || 0;
  return SLOT_PRICES[Math.min(n, SLOT_PRICES.length - 1)];
}
export function buySlot(s) {
  const pr = slotPrice(s);
  if (!pr || s.cash < pr) return false;
  s.cash -= pr;
  s.slotsBought = (s.slotsBought || 0) + 1;
  return true;
}
