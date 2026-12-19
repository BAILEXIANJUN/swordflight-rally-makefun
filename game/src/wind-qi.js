import { dt,clamp } from './flight.js';

export const FUEL_GATE=32, BOOST_COST=10, BEACON_COST=12;
export function takeWind(run,kind,side) {
  if(kind==='jade'){
    const refill=Math.min(100-run.qi,FUEL_GATE);
    run.qi+=refill;
    run.hull=Math.min(100,run.hull+9);
    run.heat=Math.max(0,run.heat-45);
    run.record('jade','Jade · +'+Math.round(refill)+' fuel','玉门 · 补灵 '+Math.round(refill),160);
  } else if (run.qi>=BOOST_COST && !run.hot) {
    run.qi-=BOOST_COST;
    run.gust=4.1;run.side=side*11;
    run.dash=3.4;
    run.record('gold','Surge · crosswind','金门 · 侧风突进',360);
  } else {
    run.record('dry','No surge · low fuel or heat lock','灵气不足或过热 · 未加速',60);
  }
}
export function weather(run,input) {
  const {p,course,time}=run;
  run.gust=Math.max(0,run.gust-dt);
  run.dash=Math.max(0,run.dash-dt);
  run.cooldown=Math.max(0,run.cooldown-dt);
  run.ward=!!input.ward && run.qi>0 && !run.hot;
  if(input.boost && !run.cooldown && !run.hot && run.qi>=BOOST_COST && !input.brake) {
    run.dash=2.7;run.cooldown=5;run.qi-=BOOST_COST;
    run.record('boost','Sword dash  −10','御剑突进  −10');
  }
  if(input.brake||run.qi<=0||run.hot) run.dash=0;
  const cell=course.nodes.find(n=>n.kind==='storm' && Math.abs(n.z-p.z)<76 && Math.abs(n.x-p.x)<140);
  const gale=Math.sin(time*.35+.8)*.58+Math.cos(time*.79-.6)*.29+.24*Math.sin(p.z*.07);
  const shake=cell?1:run.gust?.55:course.wind*.032;
  const cross=(gale*course.wind+run.side*Math.min(run.gust*2,1)+(cell?7*Math.cos(time*1.6):0));
  const resist=(run.ward?.09:1)*(run.assist?.77:1);
  const buffet=shake*Math.sin(time*6.7)*resist;
  run.wind={x:cross*resist,buffet:buffet*.12,lift:buffet*1.75,cell:!!cell};
  return run.wind;
}
export function consumeFuel(run) {
  if(run.mode==='free'){run.qi=100;return;}
  const {p}=run;
  const thrust=p.braking?.1:p.trim;
  const perSecond=.42+.88*thrust*thrust+.44*Math.max(0,p.pitch)+.19*(p.load-1)
    +(run.ward?2.6:0)+run.weight*.14+(run.hull<42?.52:0);
  run.qi=clamp(run.qi-dt*run.blade.drain*perSecond,0,100);
  run.heat=clamp(run.heat+dt*((run.dash?16:0)+(run.ward?9:0)+
    (p.braking?-17:thrust>.95?2:-5.2)-run.water*6),0,100);
  if(run.heat>=99.9)run.hot=true;
  if(run.heat<48)run.hot=false;
  if(!run.qi)run.dark+=dt;else run.dark=0;
}
// Project the net reserve at the next refill and at the planned runway.
export function reserveEstimate(run) {
  const {course,p}=run;
  const watts=(.42+.88*p.trim*p.trim+run.weight*.14+(run.hull<42?.52:0))*run.blade.drain;
  const cruise=run.blade.cruise*(.42+p.trim*.91)*(1-.11*run.weight);
  let last=p,total=0;
  for(const n of course.nodes.slice(run.index)){
    total+=Math.hypot(n.x-last.x,n.z-last.z)/cruise*watts;
    if(n.kind==='light') total+=BEACON_COST;
    if(n.kind==='rescue') total+=3;
    last=n;
  }
  return Math.round(run.qi-total);
}
