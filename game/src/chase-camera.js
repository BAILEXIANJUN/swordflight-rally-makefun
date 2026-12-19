import * as T from '../vendor/three.module.min.js';
import {climate,setHorizon} from './sky.js';
import {archipelago,buildLands} from './terrain.js';
import {routeMarkers} from './airway.js';
import {makeBlade} from './sword.js';
import {place,discard,seedStream,Forge} from './geometry.js';
import {clamp,lerp,range} from './flight.js';

function weatherEffects(root,day){
  const rnd=seedStream(51243);
  const rain=day.storm||day.snow,amount=rain?536:120;
  const geo=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(amount*6),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',xyz);
  const seeds=Array.from({length:amount},()=>[rnd()>.5?1:-1,rnd()*36+1.96,rnd()*40,rnd()*76]);
  const m=new T.LineBasicMaterial({color:day.storm?'#caedf9':day.snow?'#ffffff':'#fff4bb',
    opacity:.31,transparent:true,depthWrite:false});
  const stream=new T.LineSegments(geo,m);stream.frustumCulled=false;root.add(stream);
  const flock=place(root),birds=[];
  for(let i=0;i<16;i++){
    const group=place(flock,Math.sin(i)*14+i*5,16+rnd()*16,i*8);
    const wings=[];
    for(const side of [-1,1]){
      const bird=new Forge();
      bird.face([0,0,-.5],[0,.2,.43],[1.92*side,.63,-.25],'#412f32');
      bird.face([1.92*side,.63,-.25],[0,0,-.5],[2.94*side,.22,-1.12],'#312937');
      wings.push(bird.finish(group));
    }
    birds.push(wings);
  }
  return (run,t)=>{
    const p=run.p;
    flock.position.set(-83+Math.sin(t*.17)*61,p.y, -p.z-170);
    birds.forEach((v,i)=>{v[0].rotation.z=.34*Math.sin(i+t*4);v[1].rotation.z=-v[0].rotation.z;});
    stream.position.set(p.x,p.y,-p.z);stream.rotation.y=-p.yaw;
    const length=run.dash?6:Math.max(.045,.023*p.speed);
    m.opacity=day.snow?.78:run.dash?.51:rain?.36:.22;
    seeds.forEach(([s,dx,dy,dz],i)=>{
      const z=(dz+run.time*16+(run.p.z*.65))%76-64;
      const x=s*dx+(rain?Math.sin(t*.9+dz)*4:0),y=rain?((dy-t*(day.snow?3:21))%40+40)%40-20:dy-22;
      const k=day.snow?.085:rain?1.4:0;
      xyz.setXYZ(i*2,x,y,z);xyz.setXYZ(i*2+1,x-k*.32,y-k,z+(rain?k*.33:length));
    });
    xyz.needsUpdate=true;
  };
}

function paceKite(parent){
  const f=new Forge();
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      f.face([0,.18,.7-i*.4],[side*(2.6-i*.27),.4,1-i*1.32],[0,0,-1.7],'#ffcd68',1.84);
    }
    f.face([side*1.28,0,-.58],[side*1.06,0,-.58],[side*1.5,0,-8],'#ffb740',1.58);
  }
  f.rod([0,0,-1.87],[0,0,4.2],.31,'#ffefbc',5,.02);
  f.gem(0,1.28,0,.44,.99,.34,'#ffda75',7,4);
  const m=f.finish(parent,{depthWrite:false,transparent:true,blending:T.AdditiveBlending});
  return r=>{
    const g=r.ghost;
    const d=g?Math.hypot(g.x-r.p.x,g.y-r.p.y,g.z-r.p.z):0;
    m.visible=d>8&&d<320;
    if(!m.visible)return;
    m.position.set(g.x,g.y,-g.z);
    m.rotation.set(.77*g.pitch,-g.yaw,-.85*g.bank,'YXZ');
    m.material.opacity=clamp((d-8)/18,0,.7);
  };
}
export class ChaseCamera {
  constructor(canvas){
    this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
    this.eye=new T.PerspectiveCamera(55,1,.07,2600);
    this.mode=0;this.res=1;this.reflect=true;this.frames=0;this.wall=0;
    this.resize();
  }
  resize(){
    this.w=innerWidth;this.h=innerHeight;
    this.renderer.setPixelRatio(Math.max(.35,Math.min(1.5,devicePixelRatio,1920/innerWidth,1180/innerHeight)*this.res));
    this.renderer.setSize(innerWidth,innerHeight,false);
    this.eye.aspect=this.w/this.h;this.eye.updateProjectionMatrix();
  }
  budget(seconds) {
    if(seconds<=0||seconds>.5)return;
    this.wall+=seconds;
    if(++this.frames<50)return;
    const dt=this.wall/this.frames;
    this.wall=this.frames=0;
    let s=this.res;
    if(dt>.031){if(this.reflect)this.reflect=false;else s=Math.max(.64,this.res-.12);}
    if(dt<.018 && this.res<1)s=Math.min(1,this.res+.06);
    if(s!==this.res){this.res=s;this.resize();}
  }
  setCourse(course,ship,blade) {
    if(this.course!==course) {
      if(this.scene){this.sky.texture.dispose();discard(this.scene);}
      const scene=this.scene=new T.Scene();
      this.course=course;this.day=climate(course);
      this.sky=setHorizon(scene,this.day);
      this.ground=archipelago(course);
      this.updateLand=buildLands(scene,course,this.day,this.ground);
      this.updateMarks=routeMarkers(scene,course,this.day);
      this.weather=weatherEffects(scene,this.day);
      this.updateGhost=paceKite(scene);
      this.ship=null;
    }
    if(this.ship!==ship){
      if(this.ship!==null)discard(this.sword.root);
      this.ship=ship;this.sword=makeBlade(this.scene,blade,ship);
    }
  }
  project(point){
    const pos=new T.Vector3(point.x,point.y,-point.z).project(this.eye);
    return {x:(1+pos.x)*.5*this.w,y:(1-pos.y)*.5*this.h,behind:pos.z>1||pos.z< -1};
  }
  draw(r,t,menu=false){
    this.setCourse(r.course,r.ship,r.blade);
    const {p,phase,node:n}=r,eye=this.eye;
    const parked=phase==='report'||phase==='haven', crashed=phase==='crash';
    const mirror=this.mode===2&&!menu&&!parked&&!crashed;
    const wide=this.mode===1&&!menu&&!parked;
    let focus=0;
    const exit=r.departure&&r.time-r.departure.time<1.36?r.departure:null;
    const task=exit?.kind||n.kind;
    if(['rescue','drop','fire','skim','light'].includes(task)&&r.mode!=='free'&&!menu&&!mirror&&!wide){
      const d=exit?.distance??range(p,n);
      focus=Math.min(1,Math.max(0,(174-d)/113));
      focus=focus*focus*(3-2*focus);
      if(exit){
        const u=(r.time-exit.time)/1.36;
        focus*=1-u*u*(3-2*u);
      }
    }
    let yaw=p.yaw-p.turn*.087,rangeBack=wide?12.6:8.94;
    let height=wide?4.6:3.05, tilt=wide?-.204:-.168,offset=0,roll=-p.bank*.116;
    if(menu){
      yaw=p.yaw-.82+.16*Math.sin(t*.21);height=2.54+.21*Math.sin(t*.4);
      rangeBack=7.56;tilt=-.19;roll=-.025;offset=-.21;
    }else if(parked){
      yaw=p.yaw+.82;height=2.21;rangeBack=6.4;tilt=-.182;offset=.216;roll=0;
    }else if(crashed){
      yaw+=Math.min(1.3,r.age*.83);rangeBack+=4*Math.min(r.age,1.5);height+=3;
    }else if(mirror){
      height=1.91;rangeBack=.06;tilt=-.13+.77*p.pitch;roll=-p.bank*.53;
    }else{
      let u=clamp((r.age-.43)/1.98,0,1);
      u=u*u*(3-2*u);
      if(phase==='flare'){
        yaw+=.82*u;rangeBack=lerp(rangeBack,6.4,u);
        height=lerp(height,2.21,u);tilt=lerp(tilt,-.182,u);offset=.216*u;
      }
      tilt+=p.pitch*.55;
      const rescue=task==='rescue',drop=task==='fire'||task==='drop';
      const aspect=clamp(this.w/this.h*.66,.33,1);
      rangeBack+=focus*(rescue?5.75:drop?10:5);
      height+=focus*(rescue?5.6:drop?12.2:5);
      yaw-=(rescue?.81:drop?.74:.38)*focus*aspect;
      tilt-=(rescue?.36:drop?.6:.321)*focus;
      offset=(rescue?.172:drop?.177:.069)*focus;
    }
    const ratio=this.w/this.h;
    if(ratio<1.2 && !mirror){rangeBack*=1+.64*(1.2-ratio);height*=1+.48*(1.2-ratio);}
    if(ratio<.78 && (menu||parked)){
      offset=-.018;rangeBack*=Math.max(1,1.16/ratio);height=rangeBack*.28;tilt=-.415;
    }
    const shake=r.shock*.094;
    const back=rangeBack*Math.cos(menu?0:p.pitch*.45);
    eye.position.set(p.x-Math.sin(yaw)*back+shake*Math.sin(t*83.),
      Math.max(1.2,p.y+height-(mirror||menu?0:p.pitch*rangeBack*.38)+shake*Math.cos(t*57.)),
      -p.z+Math.cos(yaw)*back);
    eye.rotation.set(tilt,-yaw,roll,'YXZ');
    eye.fov=(menu?48:parked?54:wide?62:54)+Math.max(0,p.speed-34)*(menu?0:.31);
    eye.setViewOffset(this.w,this.h,offset*this.w,0,this.w,this.h);
    eye.updateMatrixWorld();
    const flash=this.day.storm?Math.max(0,1-Math.abs((t%7.7)-5.32)*5):0;
    this.sky.update(eye,t,flash);
    this.updateLand(eye);this.updateMarks(r,t);this.weather(r,t);
    this.sword.step(r,t,menu||parked);
    this.updateGhost(r);
    this.sword.root.visible=false;
    this.sky.reflect(this.renderer,eye,t,this.reflect);
    this.sword.rider.visible=!mirror;
    this.sword.root.visible=true;
    this.renderer.render(this.scene,eye);
  }
}
