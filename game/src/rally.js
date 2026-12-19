import {courses,league,blades,laneAt} from './courses.js';
import {dt,launch,guideControls,integrateFlight,range,bearing,clamp,damp,wrap} from './flight.js';
import {weather,consumeFuel} from './wind-qi.js';
import {checkObjective,approachPoint,isPad} from './checkpoints.js';
import {approach,gradeTouchdown} from './landing.js';
import {evaluateLeg} from './run-log.js';

export class Sortie {
  constructor(id=0,{ship=0,assist=true,cast=false,mode='single',legs=[],supplies}={}) {
    this.course=courses[id];
    this.ship=ship;
    this.blade=blades[ship];
    this.mode=mode;
    this.legs=legs.slice();
    this.assist=assist;
    this.autoCast=cast;
    this.index=0;
    this.cargo=this.course.nodes.filter(n=>n.kind==='drop').length;
    this.water=0;this.survivors=0;this.package=null;
    this.hull=supplies?.hull??100;
    this.qi=supplies?.qi??this.course.fuel;
    this.heat=0;this.hot=false;this.dark=0;
    this.events=[];this.awards=[];
    this.chain=this.gates=this.services=this.precision=this.points=0;
    this.time=this.penalty=this.age=this.side=this.gust=this.dash=0;
    this.distance=0;
    this.rewinds=this.stops=this.link=this.ticks=this.cooldown=0;
    this.hit=this.shock=this.invulnerable=0;
    this.wind={x:0,buffet:0,lift:0,cell:false};
    this.ward=this.divert=false;
    this.runwayYaw=0;
    this.phase='air';
    this.p=launch(this.course.origin,this.blade);
    this.saveAnchor();
    this.record('takeoff',this.course.en,this.course.zh);
  }
  get node(){return this.divert?this.course.refuge:this.course.nodes[this.index];}
  get aim() {
    const n=this.node;
    if(isPad(n.kind)){
      const a=approach(this.p,n,this.runwayYaw);
      const lead=clamp(76-a.along,0,67);
      return {...n,x:n.x+a.ux*lead,y:a.target,z:n.z+a.uz*lead};
    }
    return approachPoint(n,this.p);
  }
  get weight(){return (this.cargo*.23+this.survivors*.45+this.water*.66);}
  get split(){return this.mode==='rally' && this.legs.length<3;}
  nextLeg(pit) {
    const next=new Sortie(league[this.legs.length],{ship:this.ship,mode:'rally',assist:this.assist,
      cast:this.autoCast,legs:this.legs,supplies:pit?{qi:100,hull:100}:
        {qi:Math.min(100,this.qi+35),hull:Math.min(100,this.hull+15)}});
    if(pit){next.penalty+=9;next.record('pit','Full refit · +9 s','整备补满 · +9 秒');}
    return next;
  }
  record(type,en,zh,value=0){
    this.points+=value;
    this.events.push({type,en,zh,value,time:this.time,qi:this.qi,hull:this.hull,index:this.index});
  }
  saveAnchor(){
    const {index,qi,hull,cargo,water,survivors,p}=this;
    this.anchor={index,qi,hull,cargo,water,survivors,x:p.x,y:p.y,z:p.z};
  }
  clear(){
    if(['rescue','drop','fire','skim','light'].includes(this.node.kind))
      this.departure={kind:this.node.kind,time:this.time,distance:range(this.p,this.node)};
    this.index++;
    this.link=0;
    this.saveAnchor();
  }
  divertNow(){
    if(this.phase!=='air'||this.mode==='free')return;
    if(this.package){
      this.record('busy','Finish this drop first','投放中 · 稍后备降');return;
    }
    this.divert=!this.divert;
    const {p}=this,lead=clamp(p.speed*1.1,16,43);
    const tangent={x:p.x+Math.sin(p.yaw)*lead,z:p.z+Math.cos(p.yaw)*lead};
    this.runwayYaw=this.divert?bearing(tangent,this.course.refuge):0;
    this.link=0;
    this.record('divert',this.divert?'Diverting · full refit':'Route resumed',
      this.divert?'前往驿站 · 全部修复':'恢复任务航线');
  }
  damage(amount,en,zh) {
    if(this.invulnerable>0 || this.phase!=='air')return;
    const cost=Math.round(amount*(this.ward?.27:1)/this.blade.armor);
    this.hull=Math.max(0,this.hull-cost);this.shock=1;this.invulnerable=1.3;
    this.record('hit',en+'  −'+cost,zh+'  −'+cost);
    if(this.hull<=0)this.crash('Broken blade','灵剑断裂');
  }
  crash(en,zh){
    if(this.phase!=='air')return;
    this.phase='crash';this.age=0;this.hit=1;
    this.record('crash',en,zh);
  }
  miss(en,zh){
    if(this.phase!=='air')return;
    this.phase='miss';this.age=0;
    this.record('miss',en,zh);
  }
  retryAnchor() {
    const b=this.anchor, hurt=this.phase==='crash';
    if(this.mode==='free'){
      this.qi=this.hull=100;
      this.resetAt(b);
      this.record('restart','Back at the departure point','返回出发点');
      return;
    }
    this.index=b.index;this.cargo=b.cargo;this.water=b.water;this.survivors=b.survivors;
    this.qi=Math.max(32,Math.min(b.qi,this.qi)+3);
    this.hull=Math.max(40,Math.min(b.hull,this.hull)-(hurt?12:0));
    this.penalty+=hurt?12:7;this.rewinds++;
    this.resetAt(b);
    this.record('restart',hurt?'Recovered · +12 s':'Rejoin · +7 s',hurt?'重铸 · +12 秒':'归航 · +7 秒');
  }
  resetAt(at) {
    this.departure=null;
    this.divert=false;this.runwayYaw=0;
    const target=this.node;
    this.p=launch(at,this.blade,bearing(at,target));
    this.phase='air';
    this.link=this.dash=this.gust=this.shock=this.hit=this.dark=this.age=this.heat=this.cooldown=0;
    this.hot=this.ward=false;this.invulnerable=1;
    this.package=null;this.chain=0;
  }
  returnFromHaven(){
    this.stops++;this.penalty+=12;this.qi=this.hull=100;
    this.resetAt(this.anchor);
    this.saveAnchor();
    this.record('repaired','Returned to route · +12 s','驿站整备 · +12 秒');
  }
  contact(earth) {
    const {p}=this;
    if(p.y<=.65){this.crash('Water impact','坠入水中');return;}
    if(earth && earth(p.x,p.y,p.z)){this.crash('Terrain impact','撞上地形或建筑');return;}
    if(this.mode==='free'||!isPad(this.node.kind)){
      for(const pad of [this.course.home,this.course.refuge]){
        const x=Math.abs(p.x-pad.x),z=p.z-pad.z;
        const pier=z>=0&&z<114&&x<20&&p.y<=pad.y+.24&&p.y>=pad.y-5.5;
        const pillar=Math.abs(x-15)<4&&z>=0&&z<=106&&(z-2+26)%26<4&&p.y<pad.y;
        if(pier||pillar){this.crash('Deck strike','撞上平台');return;}
      }
    }
    if(this.mode==='free'){
      if(p.z< -800||p.z>this.course.home.z+820||Math.abs(p.x)>1020)this.miss('Return to the isles','返回群岛');
      return;
    }
    if(!this.divert && (p.z< -350 || p.z>this.course.home.z+490 || Math.abs(p.x-laneAt(this.course,p.z).x)>640))
      this.miss('Off the chart','飞离航域');
  }
  touchdown() {
    const result=gradeTouchdown(this.p,this.node,this.runwayYaw);
    if(!result)return;
    if(result.reason){
      if(this.p.speed>32 && Math.abs(this.p.y-this.node.y)<4)this.crash('Deck strike · too fast','着陆超速 · 冲撞平台');
      else this.miss(...result.reason);
      return;
    }
    this.touch=result;this.age=0;this.phase='flare';
    this.ward=false;this.dash=0;this.p.braking=true;
    this.record('land','Touchdown','平稳着陆');
  }
  rollOut(){
    const {p,node}=this;
    const {ux,uz,offset}=approach(p,node,this.runwayYaw);
    const slide=damp(offset,0,1.4)-offset;
    const height=p.y;
    p.y=damp(p.y,node.y+.85,3.9);
    p.vy=(p.y-height)/dt;
    p.pitch=damp(p.pitch,0,4);p.bank=damp(p.bank,0,4);
    p.yaw=wrap(p.yaw+wrap(this.runwayYaw-p.yaw)*.1);
    p.speed=Math.max(0,p.speed-6.9*dt);
    p.vx=p.speed*ux;p.vz=p.speed*uz;p.turn=damp(p.turn,0,5);
    p.x+=p.speed*dt*ux+slide*uz;
    p.z+=p.speed*dt*uz-slide*ux;
    if(this.age>2.65){
      this.phase=this.divert?'haven':'report';
      if(!this.divert)this.legs.push(evaluateLeg(this));
    }
  }
  step(input={},earth=null) {
    this.age+=dt;
    if(this.phase==='flare'){this.rollOut();return;}
    if(this.phase!=='air')return;
    this.ticks++;this.time=this.ticks*dt;
    this.shock=Math.max(0,this.shock-dt*1.8);
    this.invulnerable=Math.max(0,this.invulnerable-dt);
    const was={x:this.p.x,y:this.p.y,z:this.p.z};
    const axes=guideControls(this,input);
    integrateFlight(this,axes,weather(this,axes));
    this.distance+=Math.hypot(this.p.x-was.x,this.p.y-was.y,this.p.z-was.z);
    consumeFuel(this);
    this.contact(earth);
    if(this.phase!=='air'||this.mode==='free')return;
    if(this.dark>12){this.crash('Fuel exhausted','灵气耗尽');return;}
    if(this.cargo && Math.abs(this.p.bank)>.92 && this.p.speed>34)this.damage(8,'Cargo strain','载荷过大');
    if(isPad(this.node.kind))this.touchdown();
    else checkObjective(this,was,input);
    if(this.phase==='air' && !this.divert && this.p.z>this.node.z+140)this.miss('Target behind','目标已错过');
  }
}
