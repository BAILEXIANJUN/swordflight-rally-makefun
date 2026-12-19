import {clamp,wrap,degrees} from './flight.js';

export const DECK_LENGTH=112,HALF_WIDTH=19,MAX_APPROACH=17;

// Distance to bleed off speed with the two regimes of the air brake in
// integrateFlight, plus a reaction allowance. A steep dive needs extra room.
export function brakeDistance(p,limit=MAX_APPROACH){
  if(p.speed<=limit)return 0;
  const near=Math.min(p.speed,11.4+30/1.56);
  const fast=(p.speed*p.speed-near*near)/60;
  const last=(near-limit+11.4*Math.log((near-11.4)/(limit-11.4)))/1.56;
  return Math.ceil(8+p.speed*.61+(fast+last)*(1+Math.max(0,-p.pitch)));
}

// Resolve the aircraft in the frame of the runway. A refuge pontoon can
// swivel to face a returning pilot. Main airports have fixed headings.
export function approach(p,pad,yaw=0) {
  const dx=p.x-pad.x,dz=p.z-pad.z,ux=Math.sin(yaw),uz=Math.cos(yaw);
  const along=-(dx*ux+dz*uz),offset=dx*uz-dz*ux;
  const target=pad.y+2.8+clamp(along,0,350)*.075;
  const heading=wrap(p.yaw-yaw);
  return {along,offset,ux,uz,target,heading,delta:p.y-target,
    track:Math.abs(offset)<13,level:Math.abs(p.bank)<.38,
    aligned:Math.abs(heading)<.36,slow:p.speed<=MAX_APPROACH};
}

export function gradeTouchdown(p,runway,yaw=0) {
  const a=approach(p,runway,yaw);
  if(a.along>0)return null;
  let reason;
  if(Math.abs(a.offset)>16) reason=['Off centerline','偏离中线'];
  else if(a.delta>6) reason=['Too high · descend','高度过高'];
  else if(a.delta< -2.6) reason=['Below the deck','低于平台'];
  else if(!a.slow) reason=['Too fast · brake earlier','超速 · 提早减速'];
  else if(!a.aligned) reason=['Align with the runway','对准跑道'];
  else if(!a.level || Math.abs(p.vy)>6.3) reason=['Hard landing · level out','重落地 · 拉平'];
  if(reason)return {reason};
  const accuracy=100-Math.abs(a.offset)*1.36-Math.abs(a.delta)*2.4-
    Math.abs(p.vy)*2.5-Math.abs(p.speed-13)*1.05-25*Math.abs(a.heading)-9*Math.abs(p.bank);
  return {quality:Math.round(clamp(accuracy,0,100)),speed:p.speed,
    sink:-p.vy,bank:degrees(p.bank),offset:a.offset,heading:degrees(a.heading)};
}
