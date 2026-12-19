import {Sortie} from './rally.js';
import {FlightBook,PaceTrace} from './run-log.js';
import {ChaseCamera} from './chase-camera.js';
import {Instruments} from './instruments.js';
import {FlightAudio} from './audio.js';
import {pilot,demoFlight,demoLaunch,demoRoutes} from './replay.js';
import {interfaceFor} from './menus.js';
import {dt,clamp,degrees} from './flight.js';
import {isPad} from './checkpoints.js';

const get=id=>document.getElementById(id);
const world=get('world'), panel=get('panel'), tools=get('tools'), touch=get('touch');
const book=new FlightBook(), prefs=book.data;
const audio=new FlightAudio();
const hud=new Instruments(get('instruments'));
const url=new URLSearchParams(location.search);
const shot=Number(url.get('shot'));
let frozen=Number.isInteger(shot)&&shot>=1&&shot<=4;
const state={
  screen:'title',book:prefs,selected:0,run:null,training:true,trainingRun:false,
  zh:url.has('lang')?url.get('lang')==='zh':!frozen&&(prefs.zh??location.protocol==='file:')
};
const local=(en,cn)=>state.zh?cn:en;
const downs=new Set(),holds=new Map(),parents=[];
let view,drag,dash=false,dirty=true,steeringDemo=false,mission='rally';
let previous=null,accumulator=0,ambient=0,nextStats=0,noticeId;
let menu=true,active=true;
const held=(...keys)=>+keys.some(k=>downs.has(k)||[...holds.values()].includes(k));
const preferences=()=>({ship:prefs.ship,assist:prefs.assist,cast:prefs.cast});
function prepare(run){
  state.run=run;
  if(!menu&&!frozen&&!state.trainingRun&&run.mode!=='free'&&run.course.kind==='race'){
    run.trace=new PaceTrace(prefs.best[run.course.id]);
    run.trace.record(run);
  }
  view.setCourse(run.course,run.ship,run.blade);
  view.reflect=prefs.quality!==false;
}
function resetInput(){
  downs.clear();holds.clear();drag=null;dash=false;
  for(const b of touch.querySelectorAll('.held'))b.classList.remove('held');
}
function notice(text){
  clearTimeout(noticeId);
  get('notice').textContent=text;
  if(text)noticeId=setTimeout(()=>notice(''),2100);
}
function updateUI(){
  const {screen,zh}=state;
  document.documentElement.lang=zh?'zh-CN':'en';
  document.title=local('Swordflight Rally · Tidewatch','御剑飞行 · 归潮志');
  document.body.dataset.screen=screen;
  document.body.dataset.mode=state.run.mode;
  hud.zh=zh;
  state.training=menu;
  const html=interfaceFor(state);
  panel.innerHTML=html.panel;
  tools.innerHTML=frozen?'':html.tools;
  if(screen==='log'){
    const box=panel.querySelector('.scroll');
    box.scrollTop=box.scrollHeight;
  }
  if(screen==='air'&&!frozen){
    touch.innerHTML=steeringDemo?
      `<button class="take" data-do="take">${local('Take over','接管飞行')}　↵</button>`:
      `<div class="pads">${[['KeyQ','Ward','护体'],['Space','Dash','突进'],['KeyE','Cast','施法'],['ShiftLeft','Brake','减速']]
       .map(([code,en,cn])=>`<button data-key="${code}">${local(en,cn)}</button>`).join('')}</div>`;
  }else touch.innerHTML='';
  dirty=true;
}
function show(screen,nested=false){
  if(nested)parents.push(state.screen);else parents.length=0;
  state.screen=screen;
  previous=null;accumulator=0;
  resetInput();notice('');updateUI();
  if(screen!=='air'&&!menu)audio.update(state.run,false,true);
}
function back(){
  if(!parents.length)return command(menu?'home':'resume');
  state.screen=parents.pop();previous=null;accumulator=0;
  resetInput();notice('');updateUI();
}
function thaw(){
  if(!frozen)return;
  frozen=false;
  try{const u=new URL(location.href);u.searchParams.delete('shot');history.replaceState(null,'',u);}catch{}
}
function home(){
  thaw();menu=true;steeringDemo=false;state.trainingRun=false;view.mode=0;
  prepare(new Sortie(0,preferences()));
  show('title');
}
function start(code){
  thaw();menu=false;mission=code;
  const drill=code==='practice'||code==='winch';
  steeringDemo=code.startsWith('watch-');
  const scenario=steeringDemo?demoRoutes[+code.slice(6)-1]:null;
  const id=scenario?scenario.id:code==='practice'?6:code==='winch'?1:
    ['explore','fly'].includes(code)?state.selected:0;
  const mode=code==='rally'?'rally':['free','explore'].includes(code)?'free':'single';
  state.trainingRun=drill||steeringDemo;
  const r=scenario?demoLaunch(+code.slice(6)):new Sortie(id,{...preferences(),mode});
  prepare(r);
  if(drill){
    const goal=code==='winch'?'rescue':'land';
    r.assist=false;
    while(r.phase==='air'&&r.node.kind!==goal&&r.time<160)r.step(pilot(r),view.ground.hit);
    r.assist=prefs.assist;
  }
  show('air');audio.cue('takeoff');
  if(drill)notice(code==='winch'?local('Below 23 m/s · hold E','减速至 23 米/秒以下，按住 E'):local('Align and brake before touchdown','对准跑道，提前减速'));
  if(mode==='free')notice(local('Free flight · C changes camera · Esc returns','自由飞行 · C 切换视角 · Esc 暂停'));
}
function takeover(){
  const r=state.run;
  thaw();steeringDemo=false;state.trainingRun=true;
  r.assist=prefs.assist;r.autoCast=prefs.cast;
  show('air');
  notice(local('You have control','已接管飞行'));
}
function command(code){
  const r=state.run;
  audio.unlock(prefs.sound);
  if(code!=='sound')audio.cue('click');
  if(code==='full'){
    const result=document.fullscreenElement?document.exitFullscreen?.():get('flight').requestFullscreen?.();
    result?.catch(()=>notice(local('Use F11 for fullscreen','请使用 F11 切换全屏')));
    return;
  }
  if(code==='lang'||['assist','sound','quality','cast','pace'].includes(code)){
    if(code==='lang')prefs.zh=state.zh=!state.zh;
    else if(code==='quality')view.reflect=prefs.quality=prefs.quality===false;
    else if(code==='pace')prefs.pace=prefs.pace===false;
    else prefs[code]=!prefs[code];
    if(code==='sound'){
      audio.unlock(prefs.sound);audio.volume(prefs.sound);audio.cue('click');
    }
    if(!steeringDemo){r.assist=prefs.assist;r.autoCast=prefs.cast;}
    book.save();updateUI();return;
  }
  if(code.startsWith('select-')){
    state.selected=+code.slice(7);updateUI();return;
  }
  if(code.startsWith('blade-')){
    prefs.ship=+code.slice(6);book.save();
    prepare(new Sortie(0,preferences()));updateUI();return;
  }
  if(code.startsWith('watch-')||['rally','practice','winch','free','explore','fly'].includes(code))return start(code);
  if(code==='home')return home();
  if(code==='back')return back();
  if(code==='take')return takeover();
  if(code==='retry')return start(mission);
  if(code==='pause')return show('pause');
  if(code==='resume')return show('air');
  if(code==='recover'){r.retryAnchor();audio.cue('restart');steeringDemo=false;return show('air');}
  if(code==='resupply'){r.returnFromHaven();audio.cue('repaired');return show('air');}
  if(code==='divert'){
    if(steeringDemo)takeover();
    r.divertNow();
    if(state.screen!=='air')show('air');
    return;
  }
  if(code==='camera'){
    view.mode=(view.mode+1)%3;
    notice(local(['Chase','Wide chase','First person'][view.mode],['追尾视角','广角追尾','第一人称'][view.mode]));return;
  }
  if(code==='next'||code==='pit'){
    if(r.phase!=='report'||!r.split)return;
    thaw();prepare(r.nextLeg(code==='pit'));audio.cue('takeoff');return show('air');
  }
  if(['hangar','dispatch','settings','school','log','map','book','replays'].includes(code))show(code,true);
}

const controls=['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','KeyX','KeyZ',
  'ShiftLeft','ShiftRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
function keyboard(e){
  const key=e.code,s=state.screen,r=state.run;
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.target instanceof HTMLButtonElement && ['Space','Enter'].includes(key))return;
  if(controls.includes(key)||key==='Tab'&&(s==='air'||s==='map'))e.preventDefault();
  if(e.repeat)return;
  audio.unlock(prefs.sound);
  if(frozen){
    if(key==='Escape')return home();
    if(s==='air'&&(controls.includes(key)||key==='Enter'))takeover();
  }
  if(key==='KeyM')return command('sound');
  if(key==='Escape'||key==='KeyP'){
    if(s==='air')return command('pause');
    if(s==='pause')return command('resume');
    if(['loss','report','haven'].includes(s))return command('home');
    if(s!=='title')return back();
    return;
  }
  if(key==='Enter'){
    if(s==='air'&&steeringDemo)return takeover();
    const action={title:'rally',dispatch:'fly',pause:'resume',loss:'recover',haven:'resupply',
      report:r.split?'next':'retry',map:'back',hangar:'home',school:menu?'practice':'back'}[s];
    if(action)return command(action);
  }
  if(key==='KeyR'&&!menu)return command('retry');
  if(key==='Tab'&&s==='map')return back();
  if(key==='KeyV'&&(s==='air'||s==='map')&&r.phase==='air'&&r.mode!=='free')return command('divert');
  if(s!=='air'||frozen)return;
  if(key==='Tab'&&r.phase==='air')return command('map');
  if(key==='KeyC')return command('camera');
  if(!controls.includes(key))return;
  if(steeringDemo)takeover();
  downs.add(key);
  if(key==='Space')dash=true;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]');
  if(b){b.blur();command(b.dataset.do);}
});
window.addEventListener('keydown',keyboard);
window.addEventListener('keyup',e=>downs.delete(e.code));
function loseFocus(){
  resetInput();
  if(state.screen==='air'&&!frozen)show('pause');
}
window.addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){loseFocus();audio.volume(false);}
  else{audio.volume(prefs.sound);previous=null;dirty=true;}
});
world.addEventListener('pointerdown',e=>{
  if(state.screen!=='air'||drag)return;
  audio.unlock(prefs.sound);
  if(frozen||steeringDemo)takeover();
  world.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:0,y:0};
});
world.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const d=Math.max(38,Math.min(innerHeight,innerWidth)*.145);
  drag.x=clamp((e.clientX-drag.sx)/d,-1,1);
  drag.y=clamp((drag.sy-e.clientY)/d,-1,1);
});
world.addEventListener('wheel',e=>{
  if(state.screen!=='air'||frozen||steeringDemo)return;
  e.preventDefault();
  const p=state.run.p;
  p.trim=clamp(p.trim-Math.sign(e.deltaY)*.065,.1,1);
},{passive:false});
touch.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-key]');
  if(!b)return;
  b.setPointerCapture(e.pointerId);
  holds.set(e.pointerId,b.dataset.key);
  if(b.dataset.key==='Space')dash=true;
  b.classList.add('held');
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(event,e=>{
    if(drag?.id===e.pointerId)drag=null;
    holds.delete(e.pointerId);
    e.target.classList?.remove('held');
  });
}
window.addEventListener('resize',()=>{view?.resize();hud.resize();dirty=true;});
function advance(){
  const r=state.run,before=r.events.length;
  const input=steeringDemo?pilot(r):{
    turn:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')||drag?.x||0,
    lift:held('KeyW','ArrowUp')-held('KeyS','ArrowDown')||drag?.y||0,
    throttle:held('KeyX')-held('KeyZ'),brake:held('ShiftLeft','ShiftRight'),
    ward:held('KeyQ'),cast:held('KeyE'),boost:dash
  };
  r.step(input,view.ground.hit);dash=false;
  if(r.trace&&r.phase==='air'){
    r.trace.record(r);
    r.ghost=prefs.pace===false?undefined:r.trace.at(r.time+r.penalty);
  }else r.ghost=undefined;
  for(let i=before;i<r.events.length;i++)audio.cue(r.events[i].type);
  if(r.phase==='report'){
    if(!state.trainingRun)book.log(r);
    show('report');
  }else if(r.phase==='haven')show('haven');
  else if(r.phase==='miss'&&r.age>.48||r.phase==='crash'&&r.age>1.15)show('loss');
}
function publish(){
  const r=state.run,p=r.p;
  document.body.dataset.final=String(isPad(r.node.kind));
  document.body.dataset.phase=r.phase;
  get('telemetry').textContent=[
    r.course.code,r.mode,r.phase,r.node.kind,r.index,r.ticks,
    ...[p.speed,p.y,(degrees(p.yaw)+360)%360,p.x,p.z,p.trim*100,r.qi,r.hull,r.points,r.penalty].map(Math.round),
    state.zh?r.events.at(-1).zh:r.events.at(-1).en
  ].join(' | ');
}
function frame(now){
  if(!active)return;
  const elapsed=previous===null?0:clamp((now-previous)/1000,0,.16);
  previous=now;
  const live=state.screen==='air'&&!frozen;
  const orbit=menu&&(state.screen==='title'||state.screen==='hangar');
  if(live){
    view.budget(elapsed);
    accumulator+=elapsed;
    while(accumulator>=dt&&state.screen==='air'){
      accumulator-=dt;advance();
    }
  }
  const r=state.run;
  if(orbit)ambient+=elapsed;
  if(!document.hidden)audio.update(r,live,!live&&!menu);
  if(live||dirty||orbit){
    const t=menu?ambient:r.time+(r.phase==='air'?0:r.age);
    view.draw(r,t,menu);hud.draw(r,view,menu||!['air','report'].includes(state.screen));
    if(dirty||now>=nextStats){publish();nextStats=now+90;}
    if(!document.body.dataset.ready){
      get('startup').hidden=true;
      document.body.dataset.ready='true';
    }
    dirty=false;
  }
  requestAnimationFrame(frame);
}
function boot(){
  try{
    view=new ChaseCamera(world);
    if(frozen){
      menu=false;
      const scenario=demoRoutes[shot-1];
      prepare(new Sortie(scenario.id,{ship:scenario.ship}));
      prepare(demoFlight(shot,view.ground.hit));
      mission=shot===4?'rally':'fly';state.selected=scenario.id;state.trainingRun=true;
      show(state.run.phase==='report'?'report':'air');
    }else home();
    frame(performance.now());
  }catch(err){
    active=false;
    window.reportFlightError('WebGL 2 · '+String(err.message)+'\nOpen in Chrome or Edge with graphics acceleration enabled.\n请用启用了图形加速的 Chrome 或 Edge 打开。');
    throw err;
  }
}
boot();
