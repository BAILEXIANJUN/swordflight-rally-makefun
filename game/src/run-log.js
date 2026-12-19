// Each result, instrument and receipt is a projection of the same flight log.
export const HZ = 120;
export const timeText = ticks => {
  const hundredths = Math.round(ticks * 100 / HZ);
  const digits = n => String(n).padStart(2, '0');
  return digits(Math.floor(hundredths / 6000)) + ':' +
    digits(Math.floor(hundredths / 100) % 60) + '.' + digits(hundredths % 100);
};

export class RunLog {
  constructor(mode) {
    this.mode = mode;
    this.events = [];
    this.splits = [];
    this.qi = 1;
    this.gale = this.calm = this.stills = this.passed = 0;
    this.ticks = this.penalty = 0;
    this.flight = null;
  }

  get total() {
    return this.ticks + this.penalty * HZ;
  }

  begin(course) {
    this.course = course;
    this.startTick = this.ticks;
    this.startPenalty = this.penalty;
    this.stageCount = 0;
    this.record('launch', course.name);
  }

  record(type, text, delta = 0) {
    const before = this.qi;
    this.qi = Math.max(0, Math.min(2, before + delta));
    if (['gate', 'gale', 'calm'].includes(type)) {
      this.passed++;
      this.stageCount++;
      if (type === 'gale') this.gale++;
      if (type === 'calm') this.calm++;
    }
    if (type === 'still') this.stills++;
    if (type === 'miss') this.penalty += 5;
    this.events.push({
      type, text, at: this.ticks, course: this.course.id, count: this.passed,
      qi: this.qi, change: this.qi - before, penalty: this.penalty,
    });
  }

  finish(text) {
    this.record('finish', text);
    // Subtract rounded boundaries so printed split times add up to the clock.
    const boundary = ticks => Math.round(ticks * 100 / HZ) * HZ / 100;
    this.splits.push({
      name: this.course.name, time: boundary(this.ticks) - boundary(this.startTick),
      penalty: this.penalty - this.startPenalty,
    });
  }
}

export function bestTime(mode, candidate = Infinity) {
  const key = 'swordflight.v1.' + mode;
  try {
    const previous = Number(localStorage.getItem(key)) || Infinity;
    if (candidate < previous) localStorage.setItem(key, String(candidate));
    return Math.min(previous, candidate);
  } catch {
    return candidate;
  }
}
