import { SHELL_PACKS } from './game';
import { containsPoint } from './interaction';

export const WEB_STAGE = { width: 1100, height: 619 };
export const WEB_SHELF = { x: 35, y: 180, w: 360, h: 266 };
export const WEB_PACKS = SHELL_PACKS.map((quantity, index) => ({ quantity, x: 62 + index % 3 * 104, y: 237 + Math.floor(index / 3) * 64, w: 94, h: 58 }));
export const WEB_FLOOR = { x: 465, y: 205, w: 220, h: 210 };
export const WEB_FLOOR_SLOTS = Array.from({ length: 6 }, (_, i) => ({ x: 470 + i % 3 * 71, y: 225 + Math.floor(i / 3) * 95, w: 68, h: 75 }));
export const WEB_BASKET = { x: 840, y: 300, w: 160, h: 116 };
export function webFloorSlotAt(x: number, y: number) {
  if (!containsPoint(WEB_FLOOR, x, y)) return null;
  return Math.min(2, Math.floor((x - WEB_FLOOR.x) / (WEB_FLOOR.w / 3))) + (y < WEB_FLOOR.y + WEB_FLOOR.h / 2 ? 0 : 3);
}
export function isWideShellLayout(platform: string, width: number, height: number, touchPhone = false) {
  return platform === 'web' && !touchPhone && width >= 900 && width > height;
}
