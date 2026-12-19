import { bestTime, timeText } from './run-log.js';
import { courses } from './courses.js';

const emblem = `<svg class="seal" viewBox="0 0 80 72" aria-hidden="true">
  <path d="M40 2 74 36 40 70 6 36Z M40 10 66 36 40 62 14 36Z"/>
  <path class="blade" d="M40 5 45 20 42 44 73 32 64 43 43 49 40 65 37 49 16 43 7 32 38 44 35 20Z"/>
</svg>`;
const record = mode => Number.isFinite(bestTime(mode)) ? 'Best  '+timeText(bestTime(mode)) : '';
const controlGuide = `<div class="guide">
  <div><kbd>W A S D</kbd> or arrows to steer &nbsp; / &nbsp; drag to fly</div>
  <div><kbd>SPACE</kbd> Still wind &nbsp; <kbd>SHIFT</kbd> Brake &nbsp; <kbd>ESC</kbd> Pause</div>
</div>`;
const button = (command,label,major=false,extra='') =>
  `<button class="action ${major?'major':''}" data-do="${command}">${label}<small>${extra}</small></button>`;

export function titlePanel() {
  return `<section class="title-screen">
    <div class="crest">${emblem}<span>THE THREE REALMS</span></div>
    <h1>Swordflight<br><em>Rally</em></h1>
    <div class="scale">3 Courses <i>◆</i> 18 Checkpoints <i>◆</i> 6 Wind Forks</div>
    <p>Ride the gold rings for speed or take the jade rings to refill Qi.
    Save a charge to tame the crosswind.</p>
    <div class="start">${button('league','Start rally',true,'ENTER  ↗')}
    ${button('training','Training grounds',false,'2 DRILLS')}</div>
    ${record('league')?'<p class="best">Personal '+record('league')+'</p>':''}
    ${controlGuide}
  </section>`;
}

export function trainingPanel() {
  return `<section class="sheet">
    <div class="eyebrow">FLIGHT SCHOOL</div><h2>Training grounds</h2>
    <article><b>01 &nbsp; Crosswind</b><p>Take the gold ring, then steer left against the gust to clear the next ring. No wind stilling.</p>
      ${button('wind','Fly crosswind',true,record('wind'))}</article>
    <article><b>02 &nbsp; Touchdown</b><p>Descend to the runway. Hold Shift on final approach and cross the threshold at 12 m/s or less.</p>
      ${button('landing','Fly approach',true,record('landing'))}</article>
    ${button('home','Back to title',false,'ESC')}
  </section>`;
}

export function pausedPanel() {
  return `<section class="sheet"><div class="eyebrow">FLIGHT PAUSED</div>
    <h2>Holding position</h2>
    <p>Fly through a ring at every checkpoint. Follow the steering prompt until the sight turns jade. Brake to 12 m/s or less at the runway.</p>
    ${controlGuide}
    ${button('resume','Resume',true,'ESC')}${button('log','Flight log')}${button('retry','Restart run')}${button('home','Exit to title')}
  </section>`;
}

export function resultPanel(run,replay) {
  const {log,status}=run;
  const rally=log.mode==='league', next=status==='split';
  const title=next?'Touchdown':rally?'Rally complete':'Drill complete';
  const best=replay ? '' : record(log.mode);
  const again=next?'Fly '+courses[log.course.id+1].name:rally?'Fly again':'Retry drill';
  const legs=log.splits.map((split,i)=>`
    <div class="row"><span><i>0${i+1}</i> ${split.name}</span>
      <span>${timeText(split.time)}</span><span>+${split.penalty}s</span></div>`).join('');
  return `<section class="sheet results">
    <div class="eyebrow">${rally?'THREE REALMS  /  '+log.splits.length+' OF 3':log.mode==='wind'?'CROSSWIND':'TOUCHDOWN'}
      <button class="log-link" data-do="log">Flight log</button></div>
    <h2>${title}</h2>
    <div class="row table-head"><span>COURSE</span><span>FLIGHT</span><span>PENALTY</span></div>
    ${legs}
    <div class="total"><b>Total</b><strong>${timeText(log.total)}</strong> <span>incl. ${log.penalty}s</span></div>
    <div class="stats">
      <span>GALE <b>${log.gale}</b></span><span>CALM <b>${log.calm}</b></span>
      <span>STILLED <b>${log.stills}</b></span><span>QI <b>${log.qi}/2</b></span>
    </div>
    ${!next && best?'<p class="best">'+best+'</p>':''}
    <div class="result-buttons">${button(next?'next':'retry',again,true,'↗')}
    ${button(rally?'home':'training',rally?'Title':'Drills')}</div>
  </section>`;
}

export function flightLogPanel({log}) {
  const rows = log.events.map(e => `
    <div class="receipt">
      <time>${timeText(e.at)}</time><span>${e.count}</span>
      <span>${e.text}</span><b>${e.qi} / 2</b><span>+${e.penalty}s</span>
    </div>`).join('');
  return `<section class="sheet ledger">
    <div class="eyebrow">RUN HISTORY</div><h2>Flight log</h2>
    <div class="receipt table-head"><span>FLIGHT</span><span>RING</span><span>EVENT</span><span>QI</span><span>PENALTY</span></div>
    <div class="entries" tabindex="0">${rows}</div>${button('back','Back',true,'ESC')}
  </section>`;
}
