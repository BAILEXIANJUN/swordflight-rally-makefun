import { RunLog } from './run-log.js';
import { courses, valleyCenter } from './courses.js';
import { fly, launchAt, CRUISE } from './flight.js';
import { crossing, FORK } from './checkpoints.js';
import { passRing, steady, stillAir, enterGale } from './wind-qi.js';
import { landingCheck } from './landing.js';

export class Rally {
  constructor(mode = 'league') {
    this.log = new RunLog(mode);
    this.startLeg(mode === 'wind' ? 1 : mode === 'landing' ? 2 : 0);
  }

  startLeg(id) {
    const log = this.log;
    const course = courses[id];
    log.begin(course);
    this.status = 'flying';
    this.wind = stillAir();
    this.next = 0;
    let start = course.nodes[0];
    if (log.mode === 'wind') {
      this.next = 1;
      const node = course.gates[this.next];
      start = { x: node.x + FORK, y: node.y, s: node.s - 68 };
    } else if (log.mode === 'landing') {
      this.next = 6;
      start = course.gates[5];
    }
    this.safe = start;
    log.flight = launchAt(start, course.bearing);
  }

  get target() {
    return this.log.course.gates[this.next] || this.log.course.pad;
  }

  advance() {
    if (this.status === 'split') this.startLeg(this.log.course.id + 1);
  }

  recover(reason) {
    this.log.record('miss', reason + '  +5s');
    this.wind = stillAir();
    this.log.flight = launchAt(this.safe, this.log.course.bearing);
    if (this.log.mode === 'wind' && this.next === 2) {
      enterGale(this.log.flight, this.wind, this.safe);
    }
  }

  finish() {
    this.log.finish(this.log.mode === 'wind' ? 'CROSSWIND CLEARED' : 'TOUCHDOWN');
    this.status = this.log.mode === 'league' && this.log.course.id < 2 ? 'split' : 'complete';
  }

  tick(input) {
    if (this.status !== 'flying') return;
    const { log, wind } = this;
    const { flight: p, course } = log;
    const before = { x: p.x, y: p.y, s: p.s };
    log.ticks++;
    if (input.steady) {
      if (log.mode === 'wind') log.record('quiet', 'MANUAL ONLY · STEER LEFT');
      else steady(log, wind);
    }
    fly(p, input, course.bearing, wind);
    if (wind.boost > 0 && --wind.boost === 0) {
      wind.side = 0;
      if (p.speed > CRUISE) p.speed = CRUISE;
    }
    const center = valleyCenter(course, p.s);
    if (Math.abs(p.x - center.x) > 57 || Math.abs(p.y - center.y) > 44) {
      return this.recover('OUT OF BOUNDS');
    }
    if (this.next === 6) {
      const result = landingCheck(p, course.pad);
      if (result === 'landed') {
        p.heading = course.bearing;
        this.finish();
      } else if (result) this.recover(result);
      return;
    }
    const gate = crossing(before, p, this.target);
    if (!gate) return;
    if (gate === 'miss') return this.recover('MISSED RING');
    if (log.mode === 'wind' && gate.kind !== 'gale' && this.next === 1) {
      return this.recover('TAKE THE GOLD RING');
    }
    passRing(log, wind, gate);
    this.safe = gate;
    this.next++;
    if (log.mode === 'wind' && this.next === 3) this.finish();
  }
}
