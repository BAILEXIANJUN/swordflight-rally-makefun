import {Sortie} from './rally.js';
import {openings,isPad,isDrop,dropSolution} from './checkpoints.js';
import {dt,clamp,wrap} from './flight.js';
import {approach} from './landing.js';
import {archipelago} from './terrain.js';

// Recorded routes are flown from launch using the same inputs as a pilot.
// Nothing here writes positions, scores or events.
export function pilot(r,style='balanced'){
  const p=r.p,n=r.node,dx=n.x-p.x,dz=n.z-p.z;
  const lastChoice=r.events.filter(e=>e.type==='gold'||e.type==='jade').length;
  const wantsGold=style==='sprint'||(style==='balanced' && r.qi>49 && !lastChoice && r.course.kind==='race');
  const survey=style==='balanced'&&r.course.id===0&&r.index===1&&dz>126;
  const goal=n.kind==='fork'&&!survey?openings(n)[+wantsGold]:n;
  const pad=isPad(n.kind);
  const slow=n.kind==='rescue'&&dz<100 || pad && dz<65;
  const brake=slow || n.kind==='skim'&&dz<129&&p.speed>34;
  const hAim=pad?approach(p,n).target:n.y;
  const lead=pad?clamp(67-dz,0,47):0;
  const course=Math.atan2(goal.x-p.x,Math.max(16,dz+lead));
  const slip=Math.asin(clamp(r.wind.x/Math.max(12,p.speed),-.55,.55));
  const demand=wrap(course-slip-p.yaw)-p.bank*.135;
  const turn=clamp(2.85*demand,-.86,.86);
  const leadTime=clamp((dz-13)/Math.max(10,p.vz)*.46,.73,3.85);
  let climb=(hAim-p.y)/leadTime;
  if(pad && dz<200)climb=(hAim-p.y)*1.4-p.speed*.066;
  const lift=clamp((climb-r.wind.lift-p.vy*.09)/(.628*p.speed),-.93,.94);
  const ward=(pad && dz<92 && Math.abs(r.wind.x)>.8 && r.qi>9 || pad && dz<90 && r.ward) ||
    (r.gust>.1 && Math.abs(dx)>25 && style!=='sprint') ||
    (n.kind==='storm' && dz<68 && r.course.id!==5);
  const cast=!isDrop(n.kind)||dropSolution(p,n).miss<6;
  return {turn,lift,brake,ward,cast};
}

// Reproduce the last stage with the fuel, damage and scores earned on
// both earlier courses. The same launch is used by the replay theatre.
export function demoLaunch(which){
  const scenario=demoRoutes[which-1];
  if(!scenario)throw Error('Unknown replay');
  if(which!==4)return new Sortie(scenario.id,{ship:scenario.ship,assist:false});
  let leg=new Sortie(0,{mode:'rally',ship:scenario.ship,assist:false});
  for(let previous=0;previous<2;previous++){
    const rock=archipelago(leg.course);
    while((leg.phase==='air'||leg.phase==='flare')&&leg.time<180)leg.step(pilot(leg),rock.hit);
    if(leg.phase!=='report')throw Error('Incomplete rally replay');
    leg=leg.nextLeg(false);
  }
  return leg;
}
export function demoFlight(which,collision) {
  const r=demoLaunch(which);
  const scenario=demoRoutes[which-1];
  for(let k=0;k<200/dt;k++){
    r.step(pilot(r),collision);
    if(scenario.hold(r))return r;
    if(!['air','flare'].includes(r.phase))break;
  }
  throw Error('Could not reach demonstration '+which+' at '+r.index+' · '+r.phase);
}
export const demoRoutes=[
  {id:0,ship:0,hold:r=>r.index===1&&r.p.z>=287},
  {id:5,ship:2,hold:r=>r.link>.65&&r.node.kind==='rescue'},
  {id:4,ship:1,hold:r=>r.package?.age>1.64},
  {id:6,ship:0,hold:r=>r.phase==='flare'&&r.age>=.41}
];
