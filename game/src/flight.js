import { HZ } from './run-log.js';

export const CRUISE = 24;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function launchAt({ x, y, s }, bearing) {
  return { x, y, s, vx: 0, vy: 0, speed: CRUISE, bank: 0, pitch: 0, heading: bearing };
}

// Steering supplies a damped lateral velocity. Releasing a key levels the blade.
export function fly(p, controls, bearing, wind) {
  const turn = clamp(controls.x || 0, -1, 1);
  const lift = clamp(controls.y || 0, -1, 1);
  const target = controls.brake ? 9 : wind.boost ? CRUISE * 1.5 : CRUISE;
  p.speed += clamp(target - p.speed, -21 / HZ, 18 / HZ);
  p.vx += (turn * 17 - p.vx) * (10 / HZ);
  p.vy += (lift * 14 - p.vy) * (10 / HZ);
  p.x += (p.vx + wind.side) / HZ;
  p.y += p.vy / HZ;
  p.s += p.speed / HZ;
  p.bank += (-turn * 0.57 - wind.side * 0.023 - p.bank) * (6 / HZ);
  p.pitch += (lift * 0.28 - p.pitch) * (6 / HZ);
  p.heading = (360 + bearing + Math.atan2(p.vx + wind.side, p.speed) * 180 / Math.PI) % 360;
}
