export const LAND_SPEED = 12;
export const PAD_WIDTH = 26;
export const FLARE_HEIGHT = 8;

export function landingCheck(p, pad) {
  if (p.s < pad.s) return null;
  if (Math.abs(p.x - pad.x) > PAD_WIDTH / 2) return 'OFF RUNWAY';
  if (Math.abs(p.y - pad.y) > FLARE_HEIGHT) return p.y > pad.y ? 'TOO HIGH' : 'TOO LOW';
  if (p.speed > LAND_SPEED) return 'TOO FAST · HOLD SHIFT';
  p.x = pad.x;
  p.s = pad.s + 5;
  p.y = pad.y;
  p.speed = p.bank = p.pitch = p.vx = p.vy = 0;
  return 'landed';
}
