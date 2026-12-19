import { Rally } from './rally.js';
import { clamp } from './flight.js';
import { openings } from './checkpoints.js';
import { HZ } from './run-log.js';

// A pilot, not a saved game. Only steering, brake, steady and continue are sent.
const takeGold = new Set([2, 4, 8, 14]);
const pressSpace = new Set([2, 8, 14]);

export function pilot(run) {
  const { log, target, wind } = run;
  const p = log.flight;
  const rings = openings(target);
  const aim = rings.length === 2 && (takeGold.has(log.passed + 1) || log.mode === 'wind')
    ? rings[1] : rings[0];
  const distance = target.s - p.s;
  const seconds = Math.max(0.43, distance / p.speed * 0.73);
  const steady = pressSpace.has(log.passed) && wind.boost === 3 * HZ - 36;
  return {
    x: log.passed === 1 && p.s < 201 ? 0 :
      clamp(((aim.x - p.x) / seconds - wind.side) / 17, -1, 1),
    y: clamp((aim.y - p.y) / seconds / 14, -1, 1),
    brake: run.next === 6 && distance < 22,
    steady,
  };
}

export function flyToShot(number) {
  const run = new Rally();
  const log = run.log;
  for (let step = 0; step < HZ * 200; step++) {
    if (run.status === 'complete') {
      if (number === 4) return run;
      break;
    }
    if (run.status === 'split') run.advance();
    run.tick(pilot(run));
    if (number === 1 && log.passed === 1 && log.flight.s >= 201) return run;
    if (number === 2 && log.passed === 8 && run.wind.boost === HZ * 2) return run;
    if (number === 3 && log.passed === 10 && log.ticks - log.events.at(-1).at === HZ) return run;
  }
  throw Error('Replay did not reach the requested flight event.');
}
