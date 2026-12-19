import {clamp,lerp,wrap} from './flight.js';

export function clock(s) {
  const q=Math.round(Math.max(s,0)*100);
  const pad=v=>String(v).padStart(2,'0');
  return pad(Math.floor(q/6000))+':'+pad(Math.floor(q/100)%60)+'.'+pad(q%100);
}
export function evaluateLeg(r) {
  const time=r.time+r.penalty, grade=r.touch?.quality||0;
  const speed=Math.round(clamp((r.course.par+24-time)*30,0,1500));
  const condition=Math.round(r.hull*6+r.qi*3);
  const score=Math.max(0,Math.round(r.points+speed+grade*10+condition-160*r.rewinds-210*r.stops));
  const stars=1+Number(grade>=65 && r.hull>=40 && time<r.course.par+15)+
    Number(grade>=81 && time<=r.course.par && r.hull>=62 && !r.rewinds);
  return {id:r.course.id,time,seconds:r.time,score,stars,grade,hull:r.hull,qi:r.qi,
    rewind:r.rewinds,stops:r.stops,services:r.services,rings:r.gates,speed,condition,
    touch:{...r.touch},version:2};
}

// Store a small, time-stamped path for the best scoring race. Gaps in the
// clock are penalties, not journeys through the intervening mountains.
export class PaceTrace {
  constructor(best){
    this.previous=best?.trace;
    this.splits=[];
    this.samples=[];
    this.cursor=0;
  }
  record(run){
    const t=run.time+run.penalty,p=run.p;
    if(run.ticks%15===0&&this.samples.length<1500){
      this.samples.push([Math.round(t*90),Math.round(p.x*10),Math.round(p.y*10),
        Math.round(p.z*10),Math.round(p.yaw*100),Math.round(p.bank*100),Math.round(p.pitch*100)]);
    }
    if(run.index>this.splits.length){
      const i=run.index-1;
      this.splits[i]=t;
      const previous=this.previous?.splits?.[i];
      if(Number.isFinite(previous))this.delta={time:run.time,seconds:t-previous};
    }
  }
  at(seconds){
    const a=this.previous?.samples,t=seconds*90;
    if(!a?.length)return;
    while(this.cursor+1<a.length&&a[this.cursor+1][0]<t)this.cursor++;
    const lo=a[this.cursor],hi=a[this.cursor+1];
    if(!hi||t<lo[0]||hi[0]-lo[0]>16||hi[0]<=lo[0])return;
    const f=(t-lo[0])/(hi[0]-lo[0]);
    const v=(i,k=10)=>lerp(lo[i],hi[i],f)/k;
    return {x:v(1),y:v(2),z:v(3),yaw:lo[4]/100+wrap((hi[4]-lo[4])/100)*f,bank:v(5,100),pitch:v(6,100)};
  }
}

const storageKey='swordflight.tidewatch.2';
function readRecords(data,source){
  if(!source||typeof source!=='object')return;
  for(const key of ['assist','cast','sound','quality','pace','zh']){
    if(typeof source[key]==='boolean')data[key]=source[key];
  }
  for(const key of ['ship','runs','league'])if(Number.isSafeInteger(source[key]))data[key]=Math.max(0,source[key]);
  if(Array.isArray(source.badges))data.badges=source.badges.filter(s=>typeof s==='string');
  for(let id=0;id<9;id++){
    const row=source.best?.[id];
    if(!row||!Number.isFinite(row.time)||!Number.isSafeInteger(row.score)||!Number.isSafeInteger(row.stars))continue;
    const trace=row.trace;
    if(!Array.isArray(trace?.samples)||trace.samples.length>1500||
        !trace.samples.every(p=>Array.isArray(p)&&p.length===7&&p.every(Number.isSafeInteger))) delete row.trace;
    data.best[id]=row;
  }
}
export class FlightBook {
  constructor() {
    this.data={best:{},badges:[],runs:0,league:0,ship:0,assist:true,cast:false,sound:true};
    try{
      const old=JSON.parse(localStorage.getItem(storageKey));
      readRecords(this.data,old);
    }catch{}
    this.data.ship=clamp(Math.round(+this.data.ship||0),0,2);
  }
  save(){
    try{localStorage.setItem(storageKey,JSON.stringify(this.data));}catch{}
  }
  log(run) {
    const result=run.legs.at(-1), pilot=this.data, events=run.events;
    const key=result.id;
    run.newBest=!pilot.best[key]||result.score>pilot.best[key].score;
    if(run.newBest){
      const trace=run.trace?{samples:run.trace.samples,splits:run.trace.splits}:undefined;
      pilot.best[key]={...result,ship:run.ship,trace};
    }
    pilot.runs++;
    const awards=[['soft',result.grade>=90],['clean',!result.rewind&&result.hull>=99],
      ['savior',run.survivors>0],['mist',events.some(e=>e.type==='fire')],
      ['dash',events.filter(e=>e.type==='gold').length>=2],
      ['storm',events.some(e=>e.type==='ward')],['relay',run.legs.length===3],
      ['master',Object.keys(pilot.best).length===9]];
    run.awards=awards.filter(([name,ok])=>ok&&!pilot.badges.includes(name)).map(a=>a[0]);
    pilot.badges.push(...run.awards);
    if(run.legs.length===3) pilot.league=Math.max(pilot.league,run.legs.reduce((s,r)=>s+r.score,0));
    this.save();
  }
}
