import { HZ } from './run-log.js';
import { CRUISE } from './flight.js';

export function stillAir() {
  return { boost: 0, side: 0 };
}

export function enterGale(p, wind, gate) {
  wind.boost = 3 * HZ;
  wind.side = gate.wind * 6;
  p.speed = CRUISE * 1.5;
}

export function passRing(log, wind, gate) {
  if (gate.kind === 'gale') {
    enterGale(log.flight, wind, gate);
    log.record('gale', 'GALE  ×1.5');
  } else if (gate.kind === 'calm') {
    log.record('calm', log.qi < 2 ? 'CALM  +1 QI' : 'CALM  ·  QI FULL', 1);
  } else {
    log.record('gate', 'RING CLEARED');
  }
}

export function steady(log, wind) {
  if (!wind.side) return log.record('quiet', 'NO CROSSWIND');
  if (!log.qi) return log.record('empty', 'NO QI · STEER AGAINST WIND');
  wind.side = 0;
  log.record('still', 'WIND STILLED  −1 QI', -1);
}
