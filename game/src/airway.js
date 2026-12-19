import * as T from '../vendor/three.module.min.js';
import {Forge,place,glow,softTexture,TAU,seedStream,streamer} from './geometry.js';
import {isRing,isPad,openings,RING_R} from './checkpoints.js';
import {pagoda} from './terrain.js';
import {DECK_LENGTH,HALF_WIDTH} from './landing.js';

const lacquer='#bc3025',night='#152737',sun='#ffbe46',leaf='#00d3bf',cream='#fff2be';
function torus(root,r,w,color,z=0){
  const obj=new T.Mesh(new T.TorusGeometry(r,w,6,90),
    new T.MeshBasicMaterial({color}));
  obj.position.z=-z;root.add(obj);return obj;
}
function seal(parent,n,disc){
  const root=place(parent,n.x,n.y,n.z);
  const f=new Forge(),r=RING_R;
  const jade=n.kind==='jade',storm=n.kind==='storm';
  const metal=jade?'#0c5552':storm?'#303b74':'#a35417';
  const gem=jade?'#2affe5':storm?'#a9dfff':'#ffbe2b';
  const hot=jade?'#bcfffe':storm?'#d9faff':'#fff1a2';
  torus(root,r+.16,1.04,metal);
  torus(root,r+.18,.81,gem,-.39);
  torus(root,r-.55,.245,hot,-.8);
  torus(root,r+1.21,.12,sun);
  const wheel=place(root,0,0,-1.04);
  f.ring(0,0,0,r+1.71,.145,gem,88,0,TAU,2.2);
  for(let k=0;k<72;k++){
    const a=k*TAU/72,dl=k%6===0?.09:.027;
    f.ring(0,0,-.12,r-(k%6?.02:.56),k%6?.48:1.08,k%6?hot:cream,3,a-dl,a+dl,1.3);
    if(k%6===0){
      const pt=(d,q,l=-.24)=>[d*Math.sin(a+q),d*Math.cos(a+q),l];
      const diamond=(d,s,z,c)=>f.plate([pt(d+s,0,z),pt(d,.76*s/d,z),pt(d-s,0,z),pt(d,-.76*s/d,z)],c,1.14);
      diamond(r+.4,2.28,-.2,night);diamond(r+.4,1.85,-.26,sun);diamond(r+.4,1.36,-.3,metal);
      diamond(r+.4,.8,-.34,gem);
    }
  }
  f.finish(wheel);
  const fan=new Forge();
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const tip=r+5.4-i*.95,y=1.3-i*1.8;
      const pts=[[s*(r+.49),y-.75,-1.25],[s*(tip-1.1),y-.21,-1.15],[s*tip,y+2.25,-1],[s*(r+.43),y+.45,-1.31]];
      fan.plate(pts,i%2?metal:gem);fan.line(pts,.155,sun,4);
    }
    fan.line([[s*(r+1.56),.64,0],[s*(r+2),-6.68,0],[s*(r+2),-12.15,0]],.046,sun,4);
    fan.gem(s*(r+2),-7.36,0,.61,1.29,.61,cream,6,3);
    fan.drum(s*(r+2),-14.8,0,.42,.12,2.96,gem,5);
    fan.face([-1.9,s*r,0],[1.9,s*r,0],[0,s*(r+3.7),0],metal);
    fan.face([-1.22,s*(r+.1),-.14],[1.22,s*(r+.1),-.14],[0,s*(r+2.9),-.14],sun);
    glow(root,disc,gem,13,s*r,0,-1.7,.78);
  }
  fan.finish(root);
  const mist=new T.Mesh(new T.RingGeometry(r*.83,r*1.12,88),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{ink:{value:new T.Color(gem)}},
    vertexShader:`varying float rad;void main(){rad=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 ink;varying float rad;void main(){gl_FragColor=vec4(ink,.63*exp(-abs(rad-18.7)*.95));}`
  }));
  root.add(mist);
  return {root,step:(t,live)=>{wheel.rotation.z=t*(jade?-.12:.12);mist.visible=live;}};
}
function pier(group,refuge,day,tex){
  const f=new Forge(),w=HALF_WIDTH,L=DECK_LENGTH;
  const c=refuge?leaf:sun,roof='#164854';
  f.box(0,-3,L/2,w*2+3,5.2,L+3,'#35394a');
  f.box(0,-.44,L/2,w*2.03,.86,L+1,'#485264');
  for(let z=3;z<L;z+=4){
    f.box(0,-.02,z,2*w,.1,3.87,z%8===3?'#505f69':'#515f70');
    if(z%8===3)f.box(0,.065,z,.64,.054,3.57,cream);
  }
  for(const s of [-1,1]){
    for(const x of [w-1,w-4])f.box(s*x,.08,L/2,.39,.055,L,cream,1.63);
    f.box(s*w,-.95,L/2,.62,1.8,L,lacquer);
    f.box(s*w,.18,L/2,.82,.25,L,c,1.63);
    for(let z=0;z<=L;z+=8){
      f.box(s*(w-.35),.39,z,.89,.41,1.9,leaf,2);
      if(z%16===0)glow(group,tex,leaf,5,s*(w-.35),.74,z,.89);
    }
    for(let z=2;z<L;z+=26){
      f.drum(s*(w-4),-89,z,4.47,3.5,86,'#614354',8);
      f.box(s*(w-3),-4.17,z,11,3.75,8,roof);
      f.box(s*(w-3),-6.36,z,11.4,.7,8.6,goldTone);
    }
    for(let j=1;j<=5;j++)f.box(s*(1+j*2.6),.09,4,1.57,.1,5,'#fff0ce');
    for(let k=0;k<3;k++){
      const a=[s*2,.18,25+k*14],b=[s*6,.18,21+k*14];
      f.rod(a,b,.37,c,4);
    }
    f.box(s*(w+3),7,67,1.4,24,1.45,lacquer);
    f.box(s*(w+3),15,67,4.6,9,.65,refuge?leaf:'#c72924');
    f.box(s*(w+3),10.7,67,4.7,.35,.68,goldTone);
    pagoda(f,s*30,-4,88,1.46,4,day.night||day.storm);
    f.box(s*29,-42,88,17,75,17,'#534654');
  }
  f.box(0,16,98,w*2.9,1.4,2.4,lacquer);
  f.box(0,17.3,98,w*3.05,1.14,3.2,roof);
  for(const s of [-1,1])f.box(s*(w-3),8,98,1.8,17,1.8,lacquer);
  f.box(0,15,96.8,6,5,.54,night);f.gem(0,15,96.45,1.71,1.98,.71,c,4,2,2);
  f.finish(group);
}
const goldTone='#db9045';
function rescueJunk(g,disc) {
  const f=new Forge();
  const strakes=[[-1.8,2.3,11.3],[1,4.5,14.2],[1.38,4.68,14.5],
    [3.8,6.1,16.9],[4,6.15,17],[5.1,6.4,17.3],[5.34,6.44,17.36]];
  let prev;
  for(const [i,[y,w,l]] of strakes.entries()){
    const row=[[-w,y,-l*.61],[-w*.77,y+.87,-l],[w*.77,y+.87,-l],[w,y,-l*.61],
      [w,y,l*.52],[w*.61,y+.74,l*.81],[0,y+2,l],[-w*.61,y+.74,l*.81],[-w,y,l*.52]];
    if(prev)f.band(prev,row,['','#552532','#f3c576','#aa3924','#ffb947','#612a2a','#fbc361'][i]);
    prev=row;
  }
  f.plate(prev,'#945731');
  for(let i=-11;i<=11;i++)f.box(0,5.52,i*.916,12.3,.35,.867,i%3?'#a46739':'#b77a44');
  f.box(0,7.42,8,8,4.26,6.32,lacquer);
  for(const s of [-1,1]){
    f.box(s*4.03,7.78,8,.14,1.78,5.83,'#ffb731',2.13);
    for(let k=0;k<6;k++)f.box(s*4.12,7.76,5.3+k*1.06,.16,1.99,.17,night);
    f.box(s*3.2,7.68,4.78,1.02,1.86,.32,'#ffd36a',2.32);
    f.quad([0,10.84,3],[s*5.08,9.4,3],[s*5.08,9.4,12],[0,10.84,12],'#15364e');
    f.line([[s*5.3,9.87,2.8],[s*5.04,9.4,4.4],[s*5.04,9.4,10],[s*5.3,9.87,12.2]],.11,sun);
    for(let i=-3;i<=2;i++){
      const x=s*5.98,z=i*4.45;
      f.rod([x,5,z],[x,7.2,z],.124,goldTone);
      f.gem(x,7.36,z,.435,.62,.421,'#ffb231',8,4,3.6);
      f.drum(x,7.91,z,.32,.25,.16,night,6);
      glow(g,disc,'#ff7725',4.84,x,7.34,z,.68);
    }
    f.rod([s*5.98,6.93,-13.53],[s*5.98,6.93,9.36],.134,cream);
    f.rod([s*5.88,6.62,-10],[0,22,1],.059,cream);
    f.rod([s*5.42,6.74,10],[0,22,1],.057,cream);
    f.rod([s*5.72,6.86,-13.3],[s*4.34,7.2,-17.18],.19,sun);
    f.rod([s*5.98,6.96,9.28],[0,8.16,17.63],.23,goldTone);
  }
  // Battened junk sails bow out between the battens.
  function sail(x,z,y,height,w,s){
    const tip=y+height;
    f.rod([x,5,z],[x,tip+1.65,z],.24,night,7,.142);
    f.gem(x,tip+1.7,z,.32,.4,.34,sun);
    const pt=(i,j)=>{
      const u=i/7,v=j/5;
      const curve=1.88*Math.sin(v*Math.PI)+.42*Math.sin(u*4);
      const span=w*(1.03-.51*u*u)*v;
      return [x+s*(span*.61+curve),y+u*height+v*(1.68*u-.87),z+s*span*.79-curve*.63];
    };
    for(let i=0;i<7;i++)for(let j=0;j<5;j++){
      f.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),i%2?'#ff5726':'#d93421',.95+.31*Math.sin(j*.7));
      f.rod(pt(i,j),pt(i,j+1),.081,'#532530',4);
    }
    f.rod(pt(0,0),pt(7,5),.036,sun);
    f.line(Array.from({length:8},(_,i)=>pt(i,5)),.08,cream,4);
    f.face([x,tip+.5,z],[x,tip+1.53,z],[x-4.1,tip+1.19,z+.7],sun);
  }
  sail(0,1,9.3,11.68,10.81,1);
  sail(-2.36,-9,8.9,6.44,6.3,-1);
  f.ring(0,5.79,-4,3,.36,leaf,32,0,TAU,2.5,'y');
  f.ring(0,5.8,-4,2.74,.11,cream,32,0,TAU,1.75,'y');
  f.finish(g);
  const wake=new Forge();
  const rng=seedStream(6398);
  for(let i=0;i<56;i++){
    const a=TAU*rng(),r=1+rng()*.42;
    const x=Math.cos(a)*5.55*r,z=Math.sin(a)*14.7*r;
    wake.gem(x,0,z,.27+rng()*.82,.16+rng()*.31,.55+rng()*2,'#b5eeff',5,2,1.47);
  }
  const foam=wake.finish(g,{transparent:true,opacity:.73,depthWrite:false});
  const person=place(g,0,5.93,-4),crew=new Forge();
  crew.drum(0,0,0,.61,.45,1.53,'#fa5931',8);
  crew.drum(0,.39,0,.61,.54,.17,cream,9);
  crew.gem(0,1.88,0,.43,.55,.42,'#ffd3a2',8,4);
  crew.gem(0,2.22,0,.5,.28,.53,night,8,4);
  for(const s of [-1,1]){
    crew.rod([s*.29,1.31,0],[s*.95,2.14,-.12],.157,sun);
    crew.gem(s*.97,2.19,-.12,.181,.202,.18,cream,6,3);
  }
  crew.finish(person);
  return (t,done,r)=>{
    g.rotation.set(.038*Math.cos(t*1.48),-.48+.055*Math.cos(t*.52),Math.sin(t*1.32)*.081,'YXZ');
    g.position.y=.39*Math.sin(t*1.86);
    foam.position.y=.35-g.position.y;foam.scale.setScalar(1+.081*Math.sin(t*3.7));
    const linked=r.node.kind==='rescue'&&r.link>.25;
    person.visible=!done&&!linked;
  };
}
function beaconIsland(g,n,day,disc) {
  const f=new Forge(),floor=n.y-35;
  f.drum(0,0,0,41,24,floor-.25,['#58434c','#655468','#92664b','#484052'],13,.83);
  f.drum(0,floor-3,0,28,25,3,'#789049',13,.84);
  f.drum(0,floor-.06,0,15,14,1.06,'#6c5144',12);
  f.ring(0,floor+1.11,0,11,1.22,sun,44,0,TAU,1.64,'y');
  f.ring(0,floor+1.12,0,4,.67,cream,36,0,TAU,1.84,'y');
  if(n.kind==='light'){
    pagoda(f,0,floor,0,1.08,3,day.night);
    f.rod([0,floor+13,0],[0,n.y-6,0],.82,night);
    f.ring(0,n.y-6,0,5.65,.52,goldTone,42,0,TAU,1.92);
    f.gem(0,n.y-6,0,1.85,3.23,1.85,cream,5,3,1.11);
  }else {
    pagoda(f,-14,floor,9,1.11,2,day.night);
    pagoda(f,14,floor,10,.84,1,day.night);
  }
  f.finish(g);
  if(n.kind==='light'){
    const light=glow(g,disc,'#ffbe2c',35,0,n.y-6,0,1);
    return (t,done)=>{light.visible=done;};
  }
  if(n.kind!=='fire')return;
  return wildfire(g,floor+1,disc);
}

// A spreading fire, a downwind plume and glowing embers. Each layer is
// anchored in the world and projected from the current camera, including
// the reflected view. The fire dies away on actual water impact.
function wildfire(g,y,disc){
  const root=place(g,0,y,0),rng=seedStream(408);
  const timer={value:0},intensity={value:1};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{t:timer,flame:intensity},
    vertexShader:`
      varying vec2 unit;
      varying float seed;
      void main(){
        seed=modelMatrix[3].x*.26+modelMatrix[3].z*.083;
        unit=uv;
        vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 unit;
      varying float seed;
      uniform float t,flame;
      float hash(vec2 p){
        vec3 s=fract(vec3(p.xyx)*vec3(.1021,.117,.1231));
        s+=dot(s,s.yzx+29.45);
        return fract((s.x+s.y)*s.z);
      }
      float grain(vec2 p){
        vec2 a=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(a),hash(a+vec2(1.,0.)),u.x),
          mix(hash(a+vec2(0.,1.)),hash(a+1.),u.x),u.y);
      }
      void main(){
        vec2 v=vec2(unit.x*2.-1.,unit.y);
        float y=v.y;
        v.x+=.26*y+.16*sin(y*7.-t*4.+seed);
        vec2 p=v*vec2(4.,3.3)+vec2(seed,-t*3.6);
        float r=grain(p)*.55+grain(p*2.1)*.3+grain(p*4.19)*.15;
        float shape=1.04-length(v*vec2(1.2,1.39))+(r-.54)*1.1;
        float rim=smoothstep(0.,.146,shape)*smoothstep(.0,.048,y);
        rim*=1.-smoothstep(.72,1.,abs(unit.x*2.-1.));
        rim*=1.-smoothstep(.77,1.,y);
        vec3 col=mix(vec3(.9,.074,.018),vec3(1.,.56,.024),smoothstep(.0,.64,shape));
        col=mix(col,vec3(1.,.986,.66),smoothstep(.5,.96,shape));
        gl_FragColor=vec4(col,rim*flame);
      }`
  });
  const plane=new T.PlaneGeometry(1,1),hot=[],smoke=[];
  for(let i=0;i<16;i++){
    const x=(rng()-.5)*29,z=(rng()-.5)*17,scale=.61+rng()*.49;
    const m=new T.Mesh(plane,material);
    m.position.set(x,0,z);root.add(m);hot.push([m,scale]);
    if(i%3===1)glow(root,disc,'#ff5418',35,x,6,-z,.75);
  }
  for(let i=0;i<24;i++){
    const s=glow(root,disc,i%2?'#292031':'#493447',53,0,0,0,.85);
    s.material.blending=T.NormalBlending;smoke.push(s);
  }
  const embers=new T.BufferGeometry(),count=110;
  const attr=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  embers.setAttribute('position',attr);
  const sparks=new T.Points(embers,new T.PointsMaterial({size:.53,color:'#ffcb56',
    transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  sparks.frustumCulled=false;root.add(sparks);
  const forest=new Forge();
  for(let k=0;k<18;k++){
    const a=TAU*k/18,w=13+rng()*6.5,x=w*Math.cos(a),z=w*Math.sin(a)*.78;
    const size=3+rng()*6;
    forest.rod([x,-1,z],[x+.4,size,z+.2],.4,'#42222a',5,.09);
    for(let i=0;i<3;i++){
      const h=size*(.38+i*.22),s=size*(.49-i*.112);
      forest.drum(x,h,z,s,.12,size*.47,i%2?'#963722':'#5b2620',6);
    }
  }
  forest.finish(root);
  let ended;
  return (t,done)=>{
    if(!done)ended=undefined;
    if(done&&ended===undefined)ended=t;
    const remain=done?Math.max(0,1-(t-ended)*1.66):1;
    timer.value=t;intensity.value=remain;
    hot.forEach(([o,size],i)=>{
      const h=size*(22+4.7*Math.sin(t*6+i)+2.14*Math.sin(t*11-i))*remain;
      o.scale.set(14.3*size,h,1);
      o.position.y=h*.47;o.visible=remain>0;
    });
    smoke.forEach((o,i)=>{
      const h=(t*8+i*3.37)%84;
      o.position.set(-.47*h+Math.sin(i*32+t*.3)*10,9+h,Math.cos(i*47)*5-2);
      o.material.opacity=.87*(1-h/84)*remain;o.scale.setScalar(26+h*.58);
    });
    sparks.visible=remain>.1;
    for(let i=0;i<count;i++){
      const h=(i*7.68+t*(12+i%10))%36;
      attr.setXYZ(i,Math.sin(i*349+t*1.15)*15-.3*h,h,Math.sin(i*1.674)*9);
    }
    attr.needsUpdate=true;
    for(const o of root.children)if(o.isSprite&&!smoke.includes(o))o.material.opacity=remain*.67;
  };
}
function waterLane(g) {
  const f=new Forge();
  for(let i=-4;i<=4;i++){
    for(const s of [-1,1]){
      f.gem(s*29,1.1,i*17,1.5,2.4,1.5,leaf,6,3,2.5);
      f.rod([s*29,0,i*17],[s*29,8,i*17],.16,cream);
      f.rod([s*8,.34,i*17-5],[0,.34,i*17],.42,'#84f7e2',4);
    }
  }
  f.finish(g);
}

function castRig(root,disc){
  const rope=new T.Mesh(new T.CylinderGeometry(.125,.125,1,6),new T.MeshBasicMaterial({color:'#fff5b7'}));
  const g=place(root);g.add(rope);
  const f=new Forge();
  f.gem(0,0,0,.83,1.06,.83,leaf,6,4,2.13);
  f.ring(0,0,0,1.46,.18,cream,24,0,TAU,1.45,'y');
  const hook=f.finish(g);const spark=glow(g,disc,leaf,8,0,0,0,.68);
  const harness=new Forge();
  harness.gem(0,-.91,0,.48,.58,.51,'#ffd5a2',9,4);
  harness.gem(0,-.52,0,.54,.33,.51,night,9,4);
  harness.drum(0,-2.84,0,.59,.48,1.56,'#f84516',8);
  harness.drum(0,-2.05,0,.55,.53,.22,cream,8);
  for(const s of [-1,1]){
    harness.rod([s*.27,-1.55,0],[s*.73,-.3,0],.157,sun);
    harness.rod([s*.67,-.3,0],[0,0,0],.091,leaf);
    harness.rod([s*.3,-2.55,0],[s*.4,-3.48,.17],.207,night);
  }
  const passenger=harness.finish(g);
  const beads=Array.from({length:9},()=>glow(g,disc,'#ffb323',2.85,0,0,0,.73));
  const up=new T.Vector3(0,1,0);
  const cargo=place(root);
  const meds=new Forge();
  meds.box(0,0,0,1.86,1.66,1.86,lacquer);
  for(const s of [-1,1]){
    meds.box(s*.64,0,0,.17,1.76,1.96,sun);
    meds.box(0,0,s*.68,1.96,1.76,.17,sun);
  }
  meds.box(0,.89,0,1,.14,.32,cream);
  meds.box(0,.89,0,.32,.14,1,cream);
  meds.finish(cargo);glow(cargo,disc,sun,6,0,0,0);
  const drops=new Forge(),random=seedStream(998);
  for(let i=0;i<126;i++){
    const x=(random()-.5)*4.2,z=(random()-.5)*2.6;
    drops.gem(x,random()*3.24,z,random()*.11+.061,.43,random()*.11+.083,
      ['#88eaff','#cefaff','#07bff1'][i%3],5,3,1.26);
  }
  const rain=drops.finish(root,{transparent:true,opacity:.89,depthWrite:false});
  const jets=['#1598cb','#2baede','#47d6e6','#8ffbff','#c6ffff'].map((c,i)=>streamer(root,24,c,i<3?.92:.81,i>2));
  return r=>{
    const {p,node:n,link,package:pkg}=r;
    g.visible=link>.01;
    if(g.visible){
      const a=new T.Vector3(p.x,p.y,-p.z);
      const b=new T.Vector3(n.x,n.kind==='light'?n.y-6:n.kind==='skim'?1:7,-n.z);
      passenger.visible=n.kind==='rescue'&&link>.25;
      if(n.kind==='rescue'){
        b.set(n.x-1.8,8.65,-n.z+3.53);
        const pull=Math.max(0,(link-.25)/.75);
        b.lerp(a,link<=.25?1-link*4:pull*pull*.91);
        b.y+=5.9*Math.sin(pull*3.14);
      }
      if(n.kind==='skim'){b.x=a.x;b.z=a.z+11;}
      rope.position.addVectors(a,b).multiplyScalar(.5);
      rope.scale.y=b.distanceTo(a);
      rope.quaternion.setFromUnitVectors(up,a.clone().sub(b).normalize());
      passenger.position.copy(b);passenger.rotation.y=-.68;
      hook.visible=!passenger.visible;
      hook.position.copy(b);spark.position.copy(b);
      beads.forEach((o,i)=>o.position.copy(b).lerp(a,(i+link*12)%9/9));
    }
    cargo.visible=pkg?.kind==='drop';rain.visible=pkg?.kind==='fire';
    jets.forEach((jet,i)=>{
      jet.visible=rain.visible;
      if(!jet.visible)return;
      const age=pkg.age;
      jet.setRibbon(u=>{
        const s=u*Math.min(1,1.48/Math.max(age,.2));
        const w=(.075+1.09*(1-s))*Math.min(1,age*1.4);
        const side=(i-2)*w,arc=Math.sin(u*3.14);
        const x=pkg.x+(p.x-pkg.x)*s+side+Math.sin(u*8+i+age*5)*arc*.76;
        const y=pkg.y+(p.y-pkg.y)*s+arc*(i*.44+age*1.39)-.52;
        const z=pkg.z+(p.z-pkg.z)*s+(i-2)*arc*.35;
        return [[x-w,y+w*.2,z-w*.35],[x+w,y-w*.2,z+w*.35]];
      });
    });
    if(pkg){
      const o=rain.visible?rain:cargo;
      o.position.set(pkg.x,pkg.y,-pkg.z);
      o.rotation.y=pkg.age*1.65;
      if(rain.visible)rain.scale.set(.47+pkg.age,.32+pkg.age*1.12,.46+pkg.age);
    }
  };
}
export function routeMarkers(root,course,day){
  const disc=softTexture(),pieces=[],winch=castRig(root,disc);
  for(const n of [...course.nodes,course.refuge]){
    if(isRing(n.kind)){
      for(const ring of openings(n))pieces.push({n,...seal(root,ring,disc)});
      continue;
    }
    const g=place(root,n.x,isPad(n.kind)?n.y:0,n.z);
    let update;
    if(isPad(n.kind))pier(g,n.kind==='haven',day,disc);
    else if(n.kind==='skim')waterLane(g);
    else if(n.kind==='rescue'){
      const boat=place(g);
      update=rescueJunk(boat,disc);
    }else update=beaconIsland(g,n,day,disc);
    pieces.push({root:g,n,update});
  }
  return (r,t)=>{
    for(const part of pieces){
      const n=part.n,live=n===r.node,done=n.i<r.index;
      const activeRange=Math.abs(n.z-r.p.z)<850 && Math.abs(n.x-r.p.x)<950;
      part.root.visible=activeRange&&(!part.step||(!done&&!r.divert&&n.i<=r.index+1)||r.mode==='free');
      if(!part.root.visible)continue;
      if(n.kind==='haven')part.root.rotation.y=-r.runwayYaw;
      if(part.step){
        part.root.scale.setScalar(live?1:.89);
        part.step(t,live);
      }
      part.update?.(t,done,r);
    }
    winch(r);
  };
}
