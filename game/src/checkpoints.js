import {dt,lerp,clamp} from './flight.js';
import {takeWind,BEACON_COST} from './wind-qi.js';

export const RING_R=19, SPLIT=26;
export const isRing=kind=>['ring','storm','fork'].includes(kind);
export const isDrop=kind=>kind==='drop'||kind==='fire';
export const isPad=kind=>kind==='land'||kind==='haven';

export function openings(n){
  if(n.kind!=='fork')return [n];
  return [{...n,x:n.x-SPLIT,kind:'jade'},{...n,x:n.x+SPLIT,kind:'gold'}];
}
export function approachPoint(n,p){
  if(n.kind==='fork')return openings(n)[p.x>n.x?1:0];
  return n;
}

function ringCrossing(run,n,was) {
  const {p}=run;
  if(was.z>=n.z||p.z<n.z)return;
  const t=(n.z-was.z)/(p.z-was.z);
  const x=lerp(was.x,p.x,t),y=lerp(was.y,p.y,t);
  let edge=Infinity;
  for(const a of openings(n)){
    const offset=Math.hypot(x-a.x,y-a.y);
    edge=Math.min(edge,Math.abs(offset-RING_R));
    if(offset>RING_R)continue;
    if(n.kind==='fork')takeWind(run,a.kind,n.side);
    else if(n.kind==='storm'){
      if(run.ward)run.record('ward','Lightning parried','护体 · 雷击化解',400);
      else run.damage(39,'Lightning strike','雷击伤剑');
    } else run.record('ring',offset<6?'Bullseye':'Seal cleared',offset<6?'正中剑心':'剑门通过',offset<6?240:140);
    run.precision+=Math.max(0,1-offset/RING_R);
    run.chain++;run.gates++;
    if(run.phase==='air')run.clear();
    return;
  }
  if(edge<3)run.damage(21,'Clipped the rim','擦碰剑门');
  run.miss('Missed seal','错过剑门');
}

// The reticle and actual package use the same release velocity and gravity.
const gravity=16;
export function dropSolution(p,n) {
  const floor=n.y-33.95, distance=Math.max(0,p.y-floor);
  // Water is expelled forward from the sword. Medicine falls freely.
  const jet=n.kind==='fire'?12:0;
  const vx=p.vx+jet*Math.sin(p.yaw),vz=p.vz+jet*Math.cos(p.yaw);
  const time=(p.vy+Math.sqrt(p.vy*p.vy+2*gravity*distance))/gravity;
  const x=p.x+vx*time,z=p.z+vz*time;
  const miss=Math.hypot(n.x-x,n.z-z);
  return {time,x,z,vx,vz,floor,miss,inside:miss<(n.kind==='fire'?17:13) && distance>9 && distance<68};
}
function dropCargo(run,n,active) {
  const {p}=run;
  if(!run.package && active && (n.kind!=='fire'||run.water)){
    const sol=dropSolution(p,n);
    if(sol.inside){
      run.package={x:p.x,y:p.y,z:p.z,vx:sol.vx,vy:p.vy,vz:sol.vz,age:0,sol,kind:n.kind};
      run.record('release',n.kind==='drop'?'Medicine away':'Water away',n.kind==='drop'?'药箱离剑':'天降甘霖');
      if(n.kind==='fire')run.water=0;
      if(n.kind==='drop')run.cargo--;
    }
  }
  if(run.package){
    const pack=run.package;
    const t=Math.min(dt,pack.sol.time-pack.age);
    pack.age+=t;pack.x+=pack.vx*t;pack.z+=pack.vz*t;
    pack.y+=pack.vy*t-.5*gravity*t*t;pack.vy-=gravity*t;
    if(pack.age+1e-7>=pack.sol.time){
      const d=Math.round(Math.hypot(pack.x-n.x,pack.z-n.z));
      const cue=n.kind==='fire'?['fire','Wildfire out','山火已熄']:['drop','Medicine delivered','药箱送达'];
      run.record(cue[0],cue[1]+' · '+d+' m',cue[2]+' · '+d+' 米',750-18*d);
      run.package=null;run.services++;run.clear();
    }
  }else if(p.z>n.z+8)run.miss('Missed drop · hold E earlier','错过投放点 · 提前按住 E');
}

export function serviceZone(p,n) {
  const dz=p.z-n.z;
  const dx=Math.abs(p.x-n.x);
  const dy=Math.abs(p.y-n.y);
  if(n.kind==='rescue')return Math.abs(dz)<55 && dx<22 && dy<11 && p.speed<23;
  if(n.kind==='skim')return Math.abs(dz)<79 && dx<30 && p.y>2.5 && p.y<14.5 && p.speed<43;
  return Math.abs(dz)<49 && dx<23 && dy<19;
}
export function checkObjective(run,was,input) {
  const {p,node:n}=run;
  if(isRing(n.kind))return ringCrossing(run,n,was);
  const casting=input.cast||run.autoCast;
  if(isDrop(n.kind))return dropCargo(run,n,casting);
  const valid=serviceZone(p,n);
  const skim=n.kind==='skim',rescue=n.kind==='rescue';
  if(valid && (skim||casting) && (n.kind!=='light'||run.qi>=BEACON_COST)){
    run.link=clamp(run.link+dt/(skim?1.62:rescue?2.24:1.38),0,1);
    if(run.link>=1){
      if(skim) {run.water=1;run.heat=0;run.record('skim','Water tank full','云囊已满',315);}
      else if(rescue){run.survivors++;run.record('rescue','Survivor aboard','遇险者获救',880);}
      else {run.qi-=BEACON_COST;run.record('light','Beacon lit · −12','信标已亮 · −12',570);}
      run.services++;run.clear();
    }
  }else run.link=Math.max(0,run.link-.55*dt);
  if(run.node===n && p.z>n.z+(skim?79:55)) {
    if(rescue)run.miss('Stay low · under 23 m/s · hold E','降至 23 米 · 减速 · 按住 E');
    else if(skim)run.miss('Skim at 3–14 m','保持离水 3–14 米');
    else if(run.qi<BEACON_COST)run.miss('Need 12 fuel · divert with V','需要 12 点灵气 · V 备降');
    else run.miss('Hold E near the beacon','接近信标时按住 E');
  }
}
