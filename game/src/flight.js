export const HZ=90, dt=1/HZ;
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,f)=>lerp(a,b,1-Math.exp(-f*dt));
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const degrees=a=>Math.round(a*180/Math.PI);
export const bearing=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
export const range=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);
export function launch(at,blade,yaw=0) {
  return {x:at.x,y:at.y,z:at.z,yaw,bank:0,pitch:0,vx:0,vy:0,vz:blade.cruise,
    speed:blade.cruise,turn:0,load:1,trim:.64,braking:false,hover:0,dive:0};
}

// A bank changes the course, not just the model's roll. Lift is coupled to
// the forward speed. In a glide a dive trades height for airspeed.
export function integrateFlight(run,input,wind) {
  const {p,blade}=run;
  const heavy=run.weight, torn=1-run.hull/100, power=run.qi>0;
  const rudder=clamp(input.turn||0,-1,1);
  const pitch=clamp(input.lift||0,-1,1);
  p.trim=clamp(p.trim+(input.throttle||0)*dt*.39,.1,1);
  p.braking=!!input.brake;
  const reserve=run.dash>0?1:0;
  const trimSpeed=blade.cruise*(.42+p.trim*.91);
  const maxSpeed=blade.cruise*1.82;
  const goal=power ? (p.braking?11.4:reserve?maxSpeed:trimSpeed*(1-.11*heavy-.12*torn))
    : p.braking?12:21;
  const drag=2.28*Math.abs(Math.sin(p.bank))**2;
  const acceleration=clamp((goal-p.speed)*1.56,-30,15+reserve*12);
  p.speed=clamp(p.speed+dt*(acceleration-12*Math.sin(p.pitch)-drag),7.5,maxSpeed+4);
  const authority=blade.bank*(1-.25*torn-.08*heavy);
  const bankTarget=1.035*rudder*authority+wind.buffet;
  p.bank=damp(p.bank,bankTarget,6.6);
  const steering=1.03*clamp(34/p.speed,.66,1.16);
  p.turn=Math.sin(p.bank)*steering;
  p.yaw=wrap(p.yaw+p.turn*dt);
  const stall=power?clamp((12-p.speed)/6,0,1):1;
  const maxPitch=power?.65-.15*stall:.08;
  const climb=pitch>0?maxPitch*pitch:pitch*.72;
  p.pitch=damp(p.pitch,climb+wind.lift*.006,6.3);
  const sink=power?stall*(1.6+3*Math.abs(p.bank)) : 4.2+heavy*1.4;
  const airspeed=p.speed*Math.cos(p.pitch);
  p.vx=Math.sin(p.yaw)*airspeed+wind.x;
  p.vz=Math.cos(p.yaw)*airspeed;
  p.vy=damp(p.vy,p.speed*Math.sin(p.pitch)-sink+wind.lift,11);
  p.load=1/Math.max(.42,Math.cos(p.bank));
  p.x+=p.vx*dt;
  p.z+=p.vz*dt;
  p.y+=p.vy*dt;
  if(p.y>300) {p.y=300;p.vy=Math.min(p.vy,0);}
}

export function guideControls(run,axes) {
  // Mild wing levelling helps a keyboard pilot roll out of a turn. There
  // is no control of the throttle, abilities, target choice or flare here.
  if(!run.assist || run.mode==='free') return axes;
  const {p,aim}=run;
  const d=range(p,aim);
  const approach=run.node.kind==='land'||run.node.kind==='haven';
  let {turn=0,lift=0}=axes;
  if(!turn && d>24 && (run.divert||Math.abs(wrap(bearing(p,aim)-p.yaw))<1.12)) {
    const drift=approach?Math.asin(clamp(run.wind.x*Math.cos(run.runwayYaw)/p.speed,-.24,.24)):0;
    const correction=wrap(bearing(p,aim)-p.yaw-drift)-p.bank*.17;
    const authority=run.divert?.76:.4;
    turn=clamp(correction*1.6,-authority,authority);
  }
  if(!lift && d>8) {
    const miss=aim.y-p.y;
    if(approach){
      // Compensate for the moving glide path. The horizontal waypoint is
      // beyond the threshold, so using that range here would leave us high.
      const sink=Math.abs(p.vx*Math.sin(run.runwayYaw)+p.vz*Math.cos(run.runwayYaw))*.075;
      const goal=clamp(miss*1.03-sink,-p.speed*.32,p.speed*.3);
      lift=clamp((goal-p.vy*.08-run.wind.lift)/(.67*p.speed),-.56,.53);
    }else if(Math.abs(miss)<32) lift=clamp((miss-p.vy*.29)/Math.max(12,d*.51),-.55,.55);
  }
  return {...axes,turn,lift};
}
