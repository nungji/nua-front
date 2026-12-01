import { BASKET } from './interaction';

/** Coordinates from design images / 조개가게 (390 × 844). */
export const PORTRAIT = { width: 390, height: 844 };
export const PORTRAIT_BASKET = BASKET;
export const shelfSlots = (packs: readonly number[]) => packs.map((index, slot) => ({
  index,
  x: 42 + slot % 2 * 170,
  y: 147 + 40 + (Math.floor(slot / 2) + 1) * 64 - 58 + 1,
  w: 140,
  h: 58,
}));

export function portraitGeometry(width: number, height: number) {
  const scale = Math.max(0, Math.min(width / PORTRAIT.width, height / PORTRAIT.height));
  return { scale, width: PORTRAIT.width * scale, height: PORTRAIT.height * scale };
}
