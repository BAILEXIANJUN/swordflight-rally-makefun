import { Rally } from './rally.js';
import { HZ, bestTime } from './run-log.js';
import { flyToShot } from './replay.js';
import { ChaseCamera } from './chase-camera.js';
import { Instruments } from './instruments.js';
import { FlightAudio } from './audio.js';
import { titlePanel, trainingPanel, pausedPanel, resultPanel, flightLogPanel } from './menus.js';
import { clamp } from './flight.js';

const byId = id => document.getElementById(id);
const world = byId('world'), panel = byId('panel');
const view = new ChaseCamera(world);
const hud = new Instruments(byId('instruments'));
const audio = new FlightAudio();
const keys = new Set();
const shot = new URLSearchParams(location.search).get('shot');
let preview = /^[1-4]$/.test(shot);
let run = preview ? flyToShot(Number(shot)) : new Rally();
let screen, drag, steady, previous, accumulator, animate = 0, dirty = true;

function release() {
  keys.clear();
  steady = false;
  drag = null;
}

function show(next) {
  release();
  screen = next;
  previous = null;
  accumulator = 0;
  dirty = true;
  byId('pause').hidden = screen !== 'flight' || preview;
  document.body.dataset.screen = screen;
  panel.className = screen;
  panel.innerHTML = ({
    title: titlePanel, training: trainingPanel, pause: pausedPanel,
    result: () => resultPanel(run,preview), log: () => flightLogPanel(run),
  })[screen]?.() || '';
  if (next==='log') {
    const entries=panel.querySelector('.entries');
    entries.scrollTop=entries.scrollHeight;
  }
  audio.rush(screen === 'flight' && !preview ? run.log.flight.speed : 0);
}

function action(command) {
  audio.unlock();
  if (command === 'mute') {
    audio.toggle();
    byId('sound').classList.toggle('muted',audio.muted);
    byId('sound').setAttribute('aria-pressed',String(audio.muted));
    return;
  }
  if (command === 'pause' && screen==='flight' && !preview) return show('pause');
  if (command === 'resume' && screen==='pause') return show('flight');
  if (command === 'log') return show('log');
  if (command === 'back') return show(run.status==='flying'?'pause':'result');
  if (command === 'next' && run.status==='split') {
    run.advance();
    audio.cue('launch');
    return show('flight');
  }
  if (preview) {
    preview = false;
    history.replaceState(null,'',location.pathname);
  }
  if (command === 'home' || command === 'training') {
    run = new Rally();
    return show(command === 'home' ? 'title' : 'training');
  }
  if (command === 'retry') command = run.log.mode;
  if (['league','wind','landing'].includes(command)) {
    run = new Rally(command);
    audio.cue('launch');
    show('flight');
  }
}

document.addEventListener('click', e => {
  const button = e.target.closest('[data-do]');
  if (button) {
    button.blur();
    action(button.dataset.do);
  }
});
window.addEventListener('keydown', e => {
  const key = e.code;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target instanceof HTMLButtonElement && ['Enter','Space'].includes(key)) return;
  if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) e.preventDefault();
  if (e.repeat) return;
  if (key==='KeyM') return action('mute');
  if (key==='Escape' || key==='KeyP') {
    if (screen==='log') return action('back');
    if (screen==='result' && run.status==='split') return;
    if (preview || ['result','training'].includes(screen)) return action('home');
    if (screen==='flight') return action('pause');
    if (screen==='pause') return action('resume');
  }
  if (key==='Enter') {
    if (screen==='title') return action('league');
    if (screen==='result') return action(run.status==='split'?'next':'retry');
    if (screen==='pause') return action('resume');
  }
  if (key==='KeyR' && ['flight','pause','result'].includes(screen)) return action('retry');
  if (screen!=='flight' || preview) return;
  if (key==='Space') steady=true;
  keys.add(key);
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => {
  release();
  if (screen==='flight' && !preview) show('pause');
});
world.addEventListener('pointerdown', e => {
  if (screen!=='flight' || preview) return;
  drag={originX:e.clientX,originY:e.clientY,x:0,y:0};
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  const radius = innerHeight*.14;
  drag.x=clamp((e.clientX-drag.originX)/radius,-1,1);
  drag.y=clamp((drag.originY-e.clientY)/radius,-1,1);
});
for (const type of ['pointerup','pointercancel','blur']) {
  window.addEventListener(type, () => {drag=null;});
}
window.addEventListener('resize', () => {
  view.resize();
  hud.resize();
  dirty=true;
});

const held = (...codes) => codes.some(key => keys.has(key)) ? 1 : 0;
function step() {
  const log=run.log, old=log.events.length;
  run.tick({
    x: held('KeyD','ArrowRight')-held('KeyA','ArrowLeft') || drag?.x || 0,
    y: held('KeyW','ArrowUp')-held('KeyS','ArrowDown') || drag?.y || 0,
    brake: held('ShiftLeft','ShiftRight'), steady,
  });
  steady=false;
  for (let i=old;i<log.events.length;i++) audio.cue(log.events[i].type);
  if (run.status!=='flying') {
    if (run.status==='complete') bestTime(log.mode,log.total);
    show('result');
  }
}

function frame(now) {
  const dt=previous===null?0:Math.min((now-previous)/1000,.2);
  previous=now;
  const live=screen==='flight' && !preview;
  const title=screen==='title' || screen==='training';
  if (live) {
    view.budget(dt);
    accumulator+=dt*HZ;
    while (accumulator>=1 && screen==='flight') {
      accumulator--;
      step();
    }
    if (screen==='flight') audio.rush(Math.round(run.log.flight.speed));
  }
  if (dirty || live || title) {
    if (title) animate+=dt;
    view.draw(run,title ? animate : run.log.ticks/HZ,title);
    hud.draw(run,view,title);
    const log=run.log, p=log.flight;
    byId('telemetry').textContent = [log.mode,log.course.name,log.passed,log.qi,
      log.gale,log.calm,log.penalty,log.ticks,...[p.speed,p.y,p.heading].map(Math.round),
      log.events.at(-1).text].join(' | ');
    document.body.dataset.ready='true';
    dirty=false;
  }
  requestAnimationFrame(frame);
}
show(preview ? (run.status==='complete'?'result':'flight') : 'title');
requestAnimationFrame(frame);
