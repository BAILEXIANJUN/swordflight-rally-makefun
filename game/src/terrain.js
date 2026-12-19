import * as T from '../vendor/three.module.min.js';
import {Forge,place,pigment,tint,tone,TAU,seedStream} from './geometry.js';
import {laneAt} from './courses.js';
import {clamp} from './flight.js';

const roof='#173a43',lip='#77a399',gold='#fbc979',plaster='#ffdfa6',lacquer='#b33327',timber='#53232b';
const palettes={
  morning:['#1a3b50','#486f71','#cfa879','#54884f','#f47529','#ad2533'],
  aqua:['#214563','#638e82','#ddd1a3','#3d976a','#fc9bb2','#c54173'],
  bamboo:['#182f3b','#437066','#b5a476','#6c9838','#c6db5e','#24765a'],
  snow:['#273953','#556594','#acc1d9','#dff5ff','#fbfffe','#397a9c'],
  embers:['#30283a','#564759','#ab7b62','#59412f','#ff7039','#a42423'],
  moon:['#172749','#5a6284','#aea4ac','#467478','#fe9fc4','#b54178']
};
export function pagoda(f,x,y,z,scale,stories=3,night=false,n=4) {
  const e=scale;
  const s=(X,Y,Z)=>[x+X*e,y+Y*e,z+Z*e];
  const plank=(xc,yc,zc,w,h,d,col,lux)=>f.box(...s(xc,yc,zc),w*e,h*e,d*e,col,lux);
  plank(0,.38,0,11,1.2,10,'#545061');
  plank(0,1.12,0,10,.5,9,'#c39663');
  let base=1.36,size=5;
  for(let i=0;i<stories;i++){
    const h=i?3.35:4.48,ext=size*.73;
    plank(0,base+h*.5,0,ext*2,h,ext*2,i%2?'#ebaf6d':plaster);
    for(let sign of [-1,1]){
      const glass=night?'#ffb642':'#51313b';
      plank(0,base+h*.53,sign*(ext+.03),1.91*ext,h*.57,.13,glass,night?3:.94);
      plank(sign*(ext+.03),base+h*.53,0,.13,h*.57,1.91*ext,glass,night?3:.82);
      for(let j=0;j<n;j++){
        const r=(j*2/(n-1)-1)*ext,thick=j===0||j===n-1?.4:.225;
        plank(r,base+h*.5,sign*(ext+.12),thick,h,.33,lacquer);
        if(j && j<n-1)plank(sign*(ext+.12),base+h*.5,r,.33,h,thick,lacquer);
      }
    }
    const by=base+h-.26;
    plank(0,by-.42,0,size*1.86,.28,size*1.86,gold);
    plank(0,by,0,size*2.08,.65,size*2.08,timber);
    const l=size*1.28;
    for(let a=0;a<4;a++){
      const q=a*Math.PI*.5,u=Math.cos(q),v=Math.sin(q);
      const pt=(X,Y,Z)=>s(u*X+v*Z,by+Y,u*Z-v*X);
      for(let j=-3;j<3;j++){
        const outer=k=>pt(l*k/3,1.04+1.13*(Math.abs(k)/3)**4,l);
        const inner=k=>pt(l*.57*k/3,1.99,l*.57);
        const crown=k=>pt(l*.3*k/3,3.35,l*.3);
        f.quad(outer(j),outer(j+1),inner(j+1),inner(j),j%2?roof:'#204750',.75+.32*u-.21*v);
        f.quad(inner(j),inner(j+1),crown(j+1),crown(j),lip,.49+.23*u-.13*v);
        f.quad(outer(j),outer(j+1),pt(l*(j+1)/3,.62+1.13*(Math.abs(j+1)/3)**4,l),
          pt(l*j/3,.62+1.13*(Math.abs(j)/3)**4,l),gold);
      }
      f.rod(pt(l*.17,3.64,l*.23),pt(l*1.06,2.27,l*1.06),.13*e,gold,4);
      f.rod(pt(l*1.06,2.27,l*1.06),pt(l*1.14,3.14,l*1.14),.17*e,gold,4,.024*e);
    }
    base=by+2.46;
    size*=.865;
  }
  f.drum(...s(0,base,0),size*.68,0,3.64*e,roof,4,1,Math.PI*.25);
  f.rod(s(0,base,0),s(0,base+5.64,0),.25*e,gold,6,.085*e);
  f.gem(...s(0,base+4.1,0),.57*e,.76*e,.57*e,gold,6,3);
}

function pine(f,x,y,z,s,col,random) {
  const lean=(random()-.5)*s*.45;
  const tip=[x+lean,y+s*.79,z];
  f.rod([x,y-.2,z],tip,s*.053,'#402934',4,s*.015);
  const dark=tone(col,.48),top=tint(col,'#ffdc82',.18);
  for(let i=0;i<4;i++){
    const h=.45+i*.145,side=i%2?1:-1,w=s*(.39-i*.039);
    const bx=x+lean*h+side*w*.46,by=y+h*s;
    f.rod([x+lean*h*.74,by-s*.17,z],[bx,by,z-.18*w],s*.03,'#482634',3,s*.013);
    f.gem(bx,by,z,w,s*.114,w*.77,dark,6,2);
    f.gem(bx+.06*w,by+s*.05,z-.035*w,w*.89,s*.1,w*.73,i===3?top:col,6,2);
  }
}
function grove(f,x,y,z,size,col,rand,high=false){
  const base=[x,y,z];
  f.rod(base,[x,y+size*.5,z],size*.065,'#4e3538',4,.024*size);
  for(let i=0;i<4;i++){
    const a=TAU*i/3,px=x+Math.cos(a)*size*(i===3?0:.3),pz=z+Math.sin(a)*size*(i===3?0:.24);
    const py=y+size*(.56+.11*rand()+(i===3?.22:0));
    f.rod([x,y+size*.23,z],[px,py,pz],size*.026,'#612d35',4,size*.012);
    f.gem(px,py,pz,size*.32,size*.27,size*.31,i%2?tone(col,.81):col,high?8:5,3);
    if(high)f.gem(px,py+size*.13,pz,size*.29,size*.17,size*.31,tint(col,'#ffcf65',.27),7,3);
  }
}
function mistPillar(f,x,z,h,r,colors,rnd,shade,features) {
  const [ash,stone,sand,moss]=colors;
  const sides=features?18:11,slant=(rnd()-.5)*r*.49;
  const radii=Array.from({length:sides},()=>.85+.24*rnd());
  let lo;
  const layers=[[-.08,1.08],[.026,1.12],[.11,.97],[.33,.91],[.35,.86],[.7,.82],
    [.75,.84],[.92,.74],[.978,.68],[1,.61]];
  const sunlit=tint(stone,sand,.52),damp=tint(ash,stone,.52),grass=tint(moss,stone,.38);
  const paint=[damp,damp,stone,damp,stone,sunlit,sunlit,sand,moss];
  for(let j=0;j<layers.length;j++){
    const [p,scale]=layers[j];
    const hi=radii.map((k,i)=>{
      const a=TAU*i/sides,top=j===layers.length-1;
      const taper=scale*r*k*(.946+rnd()*.12);
      const tilt=Math.sin(a+.3)*.032+Math.sin(3*a-.5)*.019;
      const height=p+(top?0:(j>=7?.22:1)*(tilt+(rnd()-.5)*.049));
      return [x+Math.cos(a)*taper+p*slant,h*height,z+Math.sin(a)*taper];
    });
    if(lo)for(let i=0;i<sides;i++){
      const u=(i+1)%sides,phi=(i+.5)*TAU/sides;
      const sun=Math.max(0,Math.cos(phi)*shade+Math.sin(phi)*.48);
      const k=.39+.62*sun+.06*(i%3===1?1:0)+.19*rnd();
      const c=tint(paint[j-1],j>=8?grass:ash,.13+(1-sun)*.39+rnd()*.14);
      f.face(lo[i],lo[u],hi[u],c,k);
      f.face(hi[u],hi[i],lo[i],c,k*(.85+rnd()*.27));
      if(features&&j===8&&rnd()<.75){
        // Vegetation follows the lip instead of projecting down the cliff face.
        const tip=hi[i].map((v,m)=>v*.6+hi[u][m]*.4);
        const size=r*(.026+rnd()*.065);
        f.gem(...tip,size,size*.78,size*.86,grass,5,3);
        if(rnd()>.5)pine(f,...tip,size*3.4,colors[3],rnd);
      }
    }
    lo=hi;
  }
  f.plate(lo,moss,1.06);
  return x+slant;
}
function arches(f,x,y,z,width,night) {
  const spans=Math.ceil(width/41),dx=width/spans;
  const left=x-width*.5;
  for(let i=0;i<=spans;i++){
    const a=left+i*dx;
    f.box(a,.5*y,z,5.5,y,6.4,'#714543');
    f.box(a,y-3,z,7,3.5,7,'#d28c52');
    if(i===spans)break;
    for(let j=0;j<10;j++){
      const p=k=>[a+k*dx/10,y-17+Math.sqrt(Math.max(0,1-(.2*k-1)**2))*14,z-3];
      const A=p(j),B=p(j+1);
      f.quad(A,B,[B[0],y,B[2]],[A[0],y,A[2]],'#974b34');
      f.rod(A,B,.64,'#ffbd6e',4);
    }
  }
  f.box(x,y,z,width,1.6,8,'#B43423');
  for(const s of [-1,1])f.box(x,y+2.5,z+s*3.7,width,.68,.65,'#ffb86b');
  for(let i=0;i<=width/6;i++) {
    const a=left+i*6;
    f.box(a,y+1.6,z-3.6,.47,2.93,.5,timber);
    if(i%3===1)f.gem(a,y+3.44,z-3.6,.8,1,.8,night?'#ffa028':'#ed3623',5,3,night?4:1);
  }
}
function waterfall(f,x,y,z,width) {
  const colors=['#bdf9ed','#7ed2dd','#edfffd','#69c3cf'];
  for(let i=-4;i<4;i++){
    const a=x+width*i/8,b=a+width/8+.09;
    const end=z-width*(1.96+.02*i);
    f.quad([a,y,z+width],[b,y,z+width],[b,y,z],[a,y,z],colors[(i+4)&3],1.1);
    f.quad([a,y,z],[b,y,z],[b,y-4,z-4],[a,y-4,z-4],colors[(i+4)&3],1.08);
    f.quad([a,y-4,z-4],[b,y-4,z-4],[b,y*.68,z-width],[a,y*.68,z-width],colors[(i+4)&3],1.13);
    f.quad([a,y*.68,z-width],[b,y*.68,z-width],[b+width*.13,0,end],[a-width*.13,0,end],colors[(i+5)&3],1);
    f.gem(a,1,end,3,1.7+Math.abs(i)*.52,3.2,'#eafff6',5,3);
  }
}

function lookout(f,x,y,z,scale,night) {
  pagoda(f,x,y,z,scale,4,night);
  for(const side of [-1,1]) {
    const q=x+side*scale*6;
    f.rod([q,y,z],[q,y+scale*11,z],scale*.13,gold,5);
    f.box(q,y+scale*7.1,z,scale*1.48,scale*6,.1,'#c52f24');
    f.gem(q,y+scale*11,z,scale*.31,scale*.55,scale*.31,gold,5,2,1.8);
  }
}

// A tea house built out from the cliff on lacquered timber brackets.
function hangingTerrace(f,x,y,z,side) {
  const a=(dx,dy,dz)=>[x+side*dx,y+dy,z+dz];
  f.box(...a(12,-1.6,0),65,3.4,34,timber);
  f.box(...a(12,-.17,0),66,.72,34.4,gold);
  for(const dz of [-14,-6,6,14]){
    f.rod(a(-13,-1,dz),a(48,-34,dz),1.05,lacquer,6);
    f.rod(a(-12,.2,dz),a(-12,-11,dz),.92,lacquer,6);
    f.rod(a(-22,-5,dz),a(20,-5,dz),.73,timber);
  }
  for(let i=-16;i<17;i+=4){
    f.box(...a(-19,1.1,i),.83,2.5,.83,lacquer);
    f.box(...a(i,1.1,-16),.83,2.5,.83,lacquer);
  }
  f.rod(a(-19,2.25,-16),a(-19,2.25,16),.32,gold);
  f.rod(a(-19,2.25,-16),a(27,2.25,-16),.32,gold);
  pagoda(f,...a(-3,0,.7),1.93,2,true);
  pagoda(f,...a(15,0,-6.7),.91,1,true);
  const point=i=>a(-18+i*4.3,-4.1-Math.sin(i*.314)*3,-17.5);
  for(let k=0;k<10;k++){
    const u=point(k);
    f.rod(u,point(k+1),.15,bronzeCable);
    f.gem(u[0],u[1]-1.17,u[2],.86,1.23,.86,'#d82a18',7,4,1.49);
    f.drum(u[0],u[1]-1.52,u[2],.9,.9,.65,'#ffd344',7);
  }
}
const bronzeCable='#884525';

function riverJunk(f,x,z,scale,tack){
  const pt=(u,y,v)=>[x+scale*(u*.88-v*.47),y*scale,z+scale*(v*.88+u*.47)];
  const deck=[pt(-9,2,0),pt(-5,1.4,-1.9),pt(7,1.42,-1.77),pt(10,1.95,0),pt(6,1.36,1.94),pt(-5,1.43,1.9)];
  f.ridge(deck,scale*2.12,'#d48037',timber);
  for(let i=0;i<2;i++){
    const u=i?5:-3,s=i?.62:1;
    f.rod(pt(u,1,0),pt(u,13*s,0),.13*scale,timber);
    for(let k=0;k<5;k++){
      const a=(j,h)=>pt(u-h*s*(6-j*.48),s*(3.6+j*1.7),h*.65);
      f.quad(a(k,0),a(k,1),a(k+1,1),a(k+1,0),tack?plaster:lacquer,1.68);
      f.rod(a(k,0),a(k,1),.078*scale,roof,4);
    }
  }
  for(const d of [-1,1])f.face(pt(-6,.22,d*1.83),pt(7,.22,d*1.34),pt(-27,.22,d*4.32),'#dafaf2',1.4);
}

function ridgeLine(root,day,course) {
  const group=place(root);
  const f=new Forge(),random=seedStream(4198+course.id);
  for(let k=0;k<3;k++) {
    const m=193+21*k,offset=.3+k*1.35;
    const ink=tint(day.fog,day.high,.17+k*.24);
    const ring=[];
    for(let j=0;j<m;j++){
      const a=j*TAU/m,r=1320-k*160;
      const y=(.10+random()*.056+.055*Math.cos(a*6+offset)+.042*Math.cos(a*13+offset)+.024*Math.sin(a*29))*r-70*k;
      ring.push([Math.cos(a)*r,y-42,Math.sin(a)*r]);
    }
    for(let j=0;j<m;j++){
      const a=ring[j],b=ring[(j+1)%m],l=[a[0],-430,a[2]],h=[b[0],-430,b[2]];
      f.quad(a,l,h,b,ink,.98);
    }
  }
  const m=f.finish(group,{fog:false});m.renderOrder=-11;
  const {position,color}=m.geometry.attributes;
  const soft=tint(day.fog,day.haze,.26);
  for(let i=0;i<position.count;i++){
    const q=clamp((170-position.getY(i))*.005,.06,.9);
    const c=new T.Color().fromBufferAttribute(color,i).lerp(soft,q);
    color.setXYZ(i,c.r,c.g,c.b);
  }
  return group;
}

// The same table of rock footprints supplies collisions for the renderer,
// glide tests and the replays. The pilot may leave the marked fairway.
export function archipelago(course) {
  const random=seedStream(73531+course.id*131);
  const list=[],bridges=[];
  const stop=course.refuge;
  for(let row=-2;row<course.home.z/138+5;row++){
    const z=row*138;
    for(const sign of [-1,1]){
      const front=z+random()*44;
      const lane=laneAt(course,front);
      const width=31+random()*32;
      const span=114+random()*63;
      let x=lane.x+sign*(span+width*.27);
      if(Math.abs(x-stop.x)<132 && Math.abs(front-stop.z)<236)x+=sign*182;
      if(Math.abs(z-course.home.z)<160)x+=sign*32;
      const seaStage=course.sky==='aqua'||course.sky==='storm';
      const flatter=seaStage ? .58:1;
      const tower=(row+course.id+(sign>0?1:0))%3===0;
      const h=(lane.y*(.64+random()*.79)+random()*20-14)*flatter;
      list.push({x,z:front,h:Math.max(15,h),r:width,tower,
        falls:row%4===(sign>0?2:1),seed:random()*1e6|0,near:true});
      if(row%5===2 && sign===-1 && lane.y>56 && Math.abs(front-stop.z)>210)
        bridges.push({z:front+66,x:laneAt(course,front+66).x,y:Math.max(17,Math.min(lane.y*.4,48)),w:344});
      for(let far=0;far<2;far++){
        const line=random()*.64+.57;
        const z1=z+random()*144;
        const fx=sign*(347+far*193+random()*150)+lane.x;
        list.push({x:fx,z:z1,h:line*(120+far*92)*flatter,r:58+random()*72,
          seed:random()*1e6|0,tower:far===0&&random()<.26});
      }
    }
  }
  if(course.id===0)bridges.push({x:-26,y:50,z:568,w:332});
  const hit=(x,y,z)=>{
    if(course.id===0 && x>66&&x<122&&Math.abs(z-409)<17 && y>52&&y<84)return true;
    for(const a of list) {
      if(Math.abs(z-a.z)>a.r*1.16||Math.abs(x-a.x)>a.r*1.3)continue;
      const dd=(x-a.x)**2+(z-a.z)**2;
      if(y<a.h && dd<(a.r*(.85-.29*y/a.h))**2)return true;
      if(a.tower && dd<10*10 && y<a.h+34)return true;
    }
    for(const b of bridges){
      if(Math.abs(b.z-z)>4.2||Math.abs(x-b.x)>b.w/2+2.8||y>b.y+3.2)continue;
      const span=b.w/Math.ceil(b.w/41);
      const slot=(x-b.x+b.w/2)/span;
      const edge=Math.abs(slot-Math.round(slot));
      if(edge*span<3.1||y>b.y-17+Math.sqrt(4*edge*(1-edge))*14)return true;
    }
    for(const n of course.nodes){
      const dx=x-n.x,dz=z-n.z;
      if(Math.abs(dx)>48||Math.abs(dz)>48)continue;
      if(['light','fire','drop'].includes(n.kind)){
        const radius=Math.hypot(dx,dz/.84);
        const floor=n.y-35;
        if(y<floor+1.2&&radius<Math.max(25,41-17*y/floor))return true;
        if(n.kind==='light'&&radius<6.5&&y<n.y-9)return true;
        if(n.kind!=='light'&&Math.abs(dz-9)<5.9&&Math.abs(Math.abs(dx)-14)<5.5&&y<floor+11)return true;
      }
      if(n.kind==='rescue'){
        const a=dx*.89-dz*.46,b=dz*.89+dx*.46;
        if(Math.abs(a)<6.42&&Math.abs(b)<16&&y<7.78)return true;
        if(Math.hypot(a,b-1)<.96&&y<22)return true;
      }
    }
    return false;
  };
  return {list,bridges,hit};
}
// Local colour shifts from cool sea spray to sunlit peaks. Depth fog stays
// in linear space and is evaluated for the water reflection camera as well.
function landscapeInk(day){
  return new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{
      fogInk:{value:new T.Color(day.fog)}, haze:{value:new T.Color(day.haze)},
      air:{value:1.28/day.mist},sea:{value:new T.Color(day.water)}
    },
    vertexShader:`
      varying vec3 surface,point;
      uniform vec3 fogInk,sea,haze;
      void main(){
        point=position;
        float dry=smoothstep(0.,92.,point.y);
        vec3 shadow=mix(vec3(.43,.66,.8),vec3(1.11,1.03,1.),dry);
        vec3 stain=mix(color*shadow,sea,.112*(1.-smoothstep(.0,49.,point.y)));
        surface=mix(stain,haze,.033*smoothstep(79.,178.,point.y));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 surface,point;
      uniform vec3 fogInk,haze;
      uniform float air;
      void main(){
        float d=length(cameraPosition-point);
        float h=air*d;
        float veil=.155*exp(-pow(abs(point.y-32.-6.*sin(point.x*.045))/11.,2.));
        veil*=smoothstep(115.,460.,d);
        float mist=clamp(1.-exp(-h*h)+veil,0.,1.);
        vec3 cloud=mix(fogInk,haze,.37*smoothstep(135.,610.,d));
        vec3 pigment=surface+min(1.,max(0.,1.-abs(point.y-1.)*.8))*.056;
        gl_FragColor=vec4(mix(pigment,cloud,mist),1.);
        #include <colorspace_fragment>
      }`
  });
}
export function buildLands(root,course,day,map) {
  const colors=palettes[course.sky]||palettes.morning;
  const far=ridgeLine(root,day,course);
  const ink=landscapeInk(day);
  const rows=[],night=day.night||day.storm||course.sky==='dusk';
  for(const a of map.list){
    const {x,z,h,r,seed,near}=a;
    const f=new Forge(day.tint),random=seedStream(seed);
    const topX=mistPillar(f,x,z,h,r,colors,random,day.sx>0?1:-1,!!near);
    if(near){
      for(let j=0;j<3;j++){
        const sx=x+r*(random()-.5)*1.08,sz=z-r*(.85+random()*.22),sh=h*(.19+random()*.43);
        const tx=mistPillar(f,sx,sz,sh,r*.36,colors,random,1,false);
        if(j===0&&seed%3)pagoda(f,tx,sh,sz,.75,1,night,3);
        else pine(f,tx,sh,sz,7+random()*5,colors[4],random);
      }
      if(a.falls && h>48)waterfall(f,topX,h+.35,z-r*.77,r*.33);
      for(let i=0;i<12;i++){
        const q=i*TAU/12,range=r*(.22+random()*.27);
        const px=topX+Math.cos(q)*range,pz=z+Math.sin(q)*range;
        const size=(.7+random()*.82)*(a.tower?8:12);
        const col=colors[i%4===2?5:i%3===0?3:4];
        if(i%3===1)grove(f,px,h,pz,size,col,random,seed%3===0);
        else pine(f,px,h,pz,size,col,random);
      }
      if(a.tower)lookout(f,topX,h,z,1.22+random()*.58,night);
      else if(seed%3!==0){
        pagoda(f,topX,h,z,1+random()*.65,2,night);
        pagoda(f,topX+r*.28,h,z-5,.86,1,night,3);
      }
      for(let k=0;k<9;k++){
        const w=4+random()*11,px=x+(random()-.5)*r*2,pz=z-r*1.23+random()*r*.32;
        f.gem(px,0,pz,w,w*.57,w*.87,colors[1],6,3);
        f.ring(px,.21,pz,w*1.05,.52,'#9fcfd4',9,0,TAU,1.1,'y');
      }
    }else if(a.tower)pagoda(f,topX,h,z,2.3,4,night,3);
    const m=f.finish(root);
    m.material.dispose();m.material=ink;
    rows.push({m,x,z,d:day.mist+120});
  }
  for(const b of map.bridges){
    const f=new Forge(day.tint);arches(f,b.x,b.y,b.z,b.w,night);
    if(b.z===568&&course.id===0)for(const side of [-1,1])pagoda(f,b.x+side*90,b.y,b.z,1.32,2,night);
    rows.push({m:f.finish(root),x:b.x,z:b.z,d:day.mist+150});
  }
  if(course.id===0){
    const f=new Forge(day.tint);
    hangingTerrace(f,86,57,409,1);
    riverJunk(f,-76,491,1.66,false);riverJunk(f,-83,529,1.04,true);
    rows.push({m:f.finish(root),x:0,z:517,d:day.mist+120});
  }
  return (camera)=>{
    const {x,y,z}=camera.position;
    far.position.set(x,y*.52,z);
    for(const row of rows) row.m.visible=Math.abs(row.z+z)<row.d && Math.abs(row.x-x)<row.d;
  };
}
