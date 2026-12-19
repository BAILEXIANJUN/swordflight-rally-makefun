import * as T from '../vendor/three.module.min.js';
import {Forge,place,streamer,glow,softTexture,tint,TAU,seedStream} from './geometry.js';
import {approach,DECK_LENGTH,HALF_WIDTH} from './landing.js';
import {isPad} from './checkpoints.js';

const gold='#edaf44',edge='#ffe6a1',bronze='#875126',ink='#101c31',silk='#fff2d4',
  jade='#08777c',rouge='#cd2029',red='#ff4526',hair='#211a2a';

function keel(body,blade){
  const f=new Forge(),light=blade.trim,c=blade.body;
  for(const s of [-1,1]){
    f.face([0,.14,4.45],[s*.39,.02,.25],[0,.15,-1.12],silk);
    f.face([0,.14,4.45],[s*.45,0,.32],[s*.39,.02,.25],light,2);
    f.face([0,-.16,4.45],[s*.44,0,.27],[0,-.16,-1.1],jade);
    f.face([0,.17,4.14],[s*.12,.17,.2],[0,.16,-.34],edge);
    f.ridge([[0,.11,1.97],[s*.43,.14,.45],[s*.37,.14,-.67],[0,.12,-1.22]],.25,c,gold);
    f.line([[0,.155,2.13],[s*.41,.16,.41],[s*.4,.17,-.59],[0,.17,-1.4]],.032,gold);
    f.line([[s*.1,.175,1.04],[s*.282,.18,.36],[s*.23,.18,-.63]],.019,light,5,1.85);
    f.ridge([[0,.138,-.53],[s*.58,.145,-.73],[s*1.09,.32,-.61],
      [s*.5,.17,-1.12],[0,.15,-1.31]],.13,gold,bronze);
  }
  f.rod([0,0,-1.1],[0,0,-2.18],.125,ink,10,.109);
  for(let i=0;i<6;i++){
    const z=-1.14-i*.18;
    f.rod([0,0,z],[0,0,z-.068],.135,i%2?gold:bronze,10);
  }
  f.gem(0,.01,-2.32,.19,.19,.27,gold,8,4);
  f.gem(0,.036,-2.49,.13,.13,.15,light,8,4,2);
  for(const [r,w,c] of [[.27,.09,bronze],[.31,.05,edge],[.238,.044,light]]){
    f.ring(0,.066,-1.18,r,w,c,38,0,TAU,1.13);
  }
  f.gem(0,.075,-1.16,.22,.25,.09,ink,12,4);
  f.gem(0,.075,-1.28,.098,.19,.067,light,4,2,2);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    f.rod([.37*Math.sin(a),.067+.37*Math.cos(a),-1.165],
      [.21*Math.sin(a),.067+.21*Math.cos(a),-1.175],.016,gold);
  }
  f.finish(body);
}
function pinion(parent,s,blade,index,texture){
  const joint=place(parent,s*.21,-.04,-.44),f=new Forge();
  const v=(x,y,z)=>[s*x,y,z];
  const light=blade.trim,c=blade.body;
  const sweep=[1,.88,1.14][index];
  const inner=tint(c,light,.22);
  // Five articulated vanes share a folding leading spar. Each facet
  // has a darker underside, gilt bevel and a recessed luminous inlay.
  f.rod(v(.12,.04,.05),v(2.12,.26,.37),.135,bronze,7,.043);
  for(let i=4;i>=0;i--){
    const a=i/4;
    const root=[.092,.113-a*.085,-.086-i*.195];
    const tip=[(2.63-a*1.18)*sweep,(.6-.41*a)*(index===1?1.25:1),1.12-i*.83];
    const mid=[tip[0]*.65,tip[1]*.68+.03,tip[2]*.56-.21];
    const shape=(u,k,lift=0)=>{
      const b=1-u;
      const x=root[0]*b*b+2*mid[0]*u*b+tip[0]*u*u;
      const y=root[1]*b*b+2*mid[1]*u*b+tip[1]*u*u;
      const z=root[2]*b*b+2*mid[2]*u*b+tip[2]*u*u;
      const w=(.083*b+.285*Math.sin(u*3.14)**.82)*k;
      return v(x+(a-.5)*w*1.41,y+lift+w*.128,z+w);
    };
    const feather=(width,start,end,y,top,sides)=>{
      const pts=[shape(start,0,y),shape(.37,width,y),shape(.68,width*.88,y),shape(end,0,y+.008),
        shape(.734,-width,y),shape(.44,-width,y)];
      f.ridge(pts,.06,top,sides);
    };
    feather(1.04,0,1,.015,i%2?gold:edge,bronze);
    feather(.76,.16,.932,.046,i%2?inner:c,ink);
    f.line([shape(.18,0,.077),shape(.56,.22,.081),shape(.965,0,.073)],.017,gold,5);
    f.line([shape(.38,-.35,.089),shape(.71,-.38,.088),shape(.953,0,.083)],.026,light,5,1.86);
    const jewel=shape(.74,.23,.104);
    f.gem(...jewel,.09,.048,.085,bronze,4,2);
    f.gem(jewel[0],jewel[1]+.035,jewel[2],.062,.034,.059,light,4,2,2.45);
    f.rod(shape(.87,0,.064),shape(1,0,.03),.044,edge,5,.011,1.55);
  }
  f.line([v(0,.014,.03),v(1.41*sweep,.35,.48),v(2.62*sweep,.59,1.13)],.047,gold,6);
  f.face(v(.29,.16,.23),v(.55,.74,.37),v(.69,.19,-.03),edge);
  f.face(v(.32,.172,.21),v(.56,.65,.31),v(.61,.19,-.01),c);
  const px=1.05*sweep;
  f.rod(v(px,.09,-.35),v(px,.032,-1.26),.2,c,9,.145);
  f.rod(v(px,.095,-.66),v(px,.048,-.83),.222,gold,9,.184);
  f.rod(v(px,.08,-.62),v(px,.155,.32),.164,edge,8,.015);
  f.ring(...v(px,.023,-1.3),.126,.071,gold,24);
  f.ring(...v(px,.023,-1.307),.042,.091,light,24,0,TAU,2.8);
  f.gem(...v(px,.025,-1.33),.087,.082,.066,silk,7,4,3);
  f.finish(joint);
  const pulse=glow(joint,texture,light,.74,px*s,.025,-1.46,.74);
  const fabric=streamer(joint,28,light,.78,true);
  const core=streamer(joint,20,'#fafffc',.95,true);
  function step(r,t,park){
    const moving=park?.12:Math.min(1.45,r.p.speed/35);
    joint.rotation.z=s*(Math.sin(4*t+s)*.018+(r.ward?.32:r.p.braking?.21:-.06*moving)-s*r.p.bank*.12);
    joint.rotation.y=-s*(r.dash?.29:.02+Math.cos(t*2.6)*.024);
    const heat=r.hull<36;
    const length=(r.dash?8.2:3.1)*moving;
    const out=(width,h)=>u=>{
      const w=width*(1-u)**.72*(1+Math.sin(39*u+t*36)*.065);
      const x=s*px+u*u*(r.p.bank*.91+s*.27),z=-1.33-u*length*h;
      const y=.014+.034*Math.sin(u*9-t*6)+u*u*(-.28-r.p.pitch);
      return [[x-w,y-w*.15,z],[x+w,y+w*.15,z]];
    };
    fabric.setRibbon(out(.166,1));core.setRibbon(out(.049,.83));
    pulse.scale.setScalar((r.dash?1.48:.9)+Math.sin(t*18)*.05);
    pulse.material.color.set(heat?'#fc5f37':light);
    pulse.material.opacity=.44+moving*.36;
    fabric.visible=core.visible=r.qi>0&&(!heat||Math.sin(t*27+s)>-.6);
  }
  return step;
}
function pilotFigure(root,blade){
  const f=new Forge(),garment=place(root,0,.205,.12),c=blade.body;
  for(const s of [-1,1]){
    const hip=[.123*s,.754,0],knee=[.202*s,.491,.085+s*.258],ankle=[.168*s,.084,.27*s-.026];
    f.rod(hip,knee,.143,'#203644',8,.102);
    f.rod(knee,ankle,.098,ink,8,.07);
    f.rod(ankle,ankle.map((q,j)=>q+(knee[j]-q)*.57),.088,bronze,7,.101);
    f.gem(.168*s,.034,.27*s+.027,.092,.074,.177,ink,9,4);
    f.gem(.169*s,.026,.27*s+.145,.088,.036,.083,gold,8,3);
    f.gem(...knee,.108,.11,.11,gold,7,3);
  }
  f.drum(0,.48,0,.329,.201,.407,c,13,.67);
  f.drum(0,.456,0,.344,.323,.055,edge,13,.67);
  f.drum(0,.552,0,.295,.284,.044,silk,13,.67);
  f.drum(0,.842,.013,.18,.273,.415,silk,10,.69);
  f.drum(0,.801,0,.234,.205,.114,ink,14,.79);
  f.drum(0,.878,0,.208,.212,.047,gold,14,.79);
  f.drum(0,.815,0,.234,.234,.029,rouge,14,.79);
  // Inlaid back piece and travelling case.
  for(const s of [-1,1]){
    const points=[[0,.86,-.175],[s*.273,1.19,-.145],[s*.187,1.3,-.085],[0,1.21,-.214]];
    f.plate(points,c);f.line(points,.023,gold,5);
    const shoulder=[s*.25,1.18,0],elbow=[s*.425,.982,.039],hand=[s*.526,.933,.282];
    f.rod(shoulder,elbow,.157,silk,9,.168);
    f.rod(elbow,hand,.101,ink,7,.069);
    f.gem(...hand,.071,.08,.079,'#ebad79',7,4);
    f.rod(elbow,[s*.493,.949,.17],.144,c,8,.113);
    f.gem(...elbow,.16,.132,.15,edge,7,5);
    f.gem(s*.267,1.19,-.01,.198,.137,.192,gold,8,4);
    f.gem(s*.254,1.197,-.04,.181,.114,.202,c,8,4);
    f.line([[s*.23,1.24,-.18],[s*.38,1.21,-.156],[s*.487,1.291,-.08]],.022,edge,5);
  }
  f.gem(0,1.134,-.212,.068,.106,.03,gold,4,2);
  f.gem(0,1.134,-.248,.032,.061,.023,blade.trim,4,2,2);
  f.drum(0,1.233,.023,.122,.106,.18,'#dc9163',8);
  f.gem(0,1.31,-.019,.254,.099,.225,rouge,11,4);
  f.gem(0,1.356,-.022,.212,.062,.191,red,11,4);
  f.gem(0,1.513,.102,.17,.204,.172,'#e9af82',12,7);
  f.gem(0,1.568,.043,.204,.229,.197,hair,13,8);
  for(const s of [-1,1]){
    f.rod([s*.165,1.654,.044],[s*.207,1.37,-.132],.051,hair,6,.01);
    f.rod([s*.076,1.733,.016],[s*.092,1.9,-.118],.034,gold,5,.008);
    f.gem(s*.14,1.774,-.02,.04,.031,.031,gold,5,3);
  }
  f.gem(0,1.804,-.061,.116,.117,.109,hair,9,5);
  f.drum(0,1.748,-.048,.137,.127,.062,gold,10);
  f.rod([-.24,1.75,.033],[.254,1.813,-.06],.016,edge,5);
  f.gem(.26,1.817,-.062,.037,.041,.035,blade.trim,6,3);
  f.finish(garment);
  const tails=[streamer(garment,27,rouge),streamer(garment,27,red),streamer(garment,21,hair)];
  const coat=[streamer(garment,20,silk),streamer(garment,20,silk),streamer(garment,20,c)];
  const edging=coat.slice(0,2).map(()=>streamer(garment,20,gold));
  return (run,t,park)=>{
    const {bank,speed,pitch}=run.p;
    const gain=park?.4:Math.min(speed/34,1.42);
    garment.rotation.set(-.1*gain+.12*pitch,.18*bank,-.18*bank);
    garment.position.y=.21+.015*Math.sin(7*t);
    tails.forEach((tail,i)=>tail.setRibbon(u=>{
      const back=i===2,m=i===1?-1:1;
      const w=(back?.081:.091)*(1-.57*u)*(u>.94?(1-u)/.06:1);
      const x=.055*m+(.36+gain*.7)*m*u+(back?-.67:.12)*u+bank*u*u*.62+
        Math.sin(10*u-t*6+i)*u*.22;
      const y=(back?1.79:1.33)-u*(.93-gain*.43)+.148*u*Math.sin(9*u-4*t+i);
      const z=-.146-u*(1.19+1.04*gain)*(back?.61:i===0?.96:.76);
      const twist=Math.sin(u*13-t*4)*.65;
      return [[x-w*twist,y+w,z-w],[x+w*twist,y-w,z+w]];
    }));
    coat.forEach((strip,i)=>{
      const side=i===0?-1:i===1?1:0;
      const fabric=(u,selvedge)=>{
        const angle=side*(.203+u*.235);
        const x=angle+u*u*(bank*.4+.12*Math.sin(7*u-3.6*t));
        const y=.881-u*(.59-.16*gain)+.062*u*Math.sin(4*u-5*t+i)+.043*i;
        const z=-.129-u*(.55+.79*gain)*(i===2?1:.83);
        const w=.142+u*.053;
        const k=x+side*w;
        return selvedge?[[k-.025,y+.04,z],[k+.025,y+.04,z]]:[[x-w,y-.05*side,z],[x+w,y+.05*side,z]];
      };
      strip.setRibbon(u=>fabric(u,false));
      if(i<2)edging[i].setRibbon(u=>fabric(u,true));
    });
  };
}

function landingShadow(parent,texture){
  const mesh=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({
    color:'#071327',map:texture,transparent:true,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;parent.add(mesh);
  const ripple=new T.Mesh(new T.RingGeometry(1.45,1.53,50),new T.MeshBasicMaterial({
    color:'#88ffff',transparent:true,depthWrite:false}));
  ripple.rotation.x=-Math.PI/2;parent.add(ripple);
  return r=>{
    const {p,node}=r;
    const a=isPad(node.kind)?approach(p,node,r.runwayYaw):null;
    const deck=a&&a.along<-.15&&a.along> -DECK_LENGTH&&Math.abs(a.offset)<HALF_WIDTH;
    const floor=deck?node.y+.23:.11;
    const height=p.y-floor;
    mesh.visible=height<14&&height>-.3;
    mesh.position.set(p.x,floor,-p.z);
    mesh.material.opacity=deck?.84/(1+height*.21):.38/(1+height*.21);
    mesh.scale.setScalar(.98+height*.043);
    const splash=r.phase==='crash'&&p.y<1;
    ripple.visible=(r.phase==='flare'&&r.age<.92)||splash;
    if(ripple.visible){
      ripple.material.opacity=Math.max(0,.9-r.age);
      ripple.position.set(p.x,floor+.04,-p.z);
      ripple.scale.setScalar(.56+6*r.age);
    }
  };
}
function impact(parent,texture){
  const geo=new T.BufferGeometry();
  const n=54,seed=seedStream(6584);
  const tracks=Array.from({length:n},()=>[seed()*TAU,1+seed()*10,4+seed()*11]);
  const xyz=new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',xyz);
  const lines=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,depthWrite:false}));
  lines.frustumCulled=false;parent.add(lines);
  const flash=glow(parent,texture,gold,14,0,0,0);
  return r=>{
    flash.visible=lines.visible=r.phase==='crash';
    if(!lines.visible)return;
    const {p,age}=r;
    const water=p.y<1;
    lines.position.set(p.x,p.y,-p.z);flash.position.copy(lines.position);
    lines.material.color.set(water?'#aaffff':'#ffe563');
    flash.material.color.set(water?'#3ccfff':'#ff6325');
    flash.material.opacity=Math.max(0,1-age*1.96);
    lines.material.opacity=Math.max(0,1-age*.92);
    tracks.forEach(([a,v,h],i)=>{
      for(let j=0;j<2;j++){
        const t=Math.max(0,age-j*.076);
        xyz.setXYZ(i*2+j,Math.cos(a)*t*v,h*t-10*t*t,Math.sin(a)*t*v);
      }
    });
    xyz.needsUpdate=true;
  };
}
export function makeBlade(scene,blade,index) {
  const assembly=place(scene),root=place(assembly),body=place(root),texture=softTexture();
  const shadow=landingShadow(assembly,texture),strike=impact(assembly,texture);
  keel(body,blade);
  const pinions=[-1,1].map(s=>pinion(body,s,blade,index,texture));
  const rider=place(body),animate=pilotFigure(rider,blade);
  const field=new T.Mesh(new T.SphereGeometry(2.68,36,20),new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`varying float rim;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying float rim;
      void main(){gl_FragColor=vec4(.35,.95,1.,.54*pow(rim,3.));}`
  }));
  field.position.y=.51;root.add(field);
  return {root:assembly,body,rider,step(r,t,park=false){
    const p=r.p;
    shadow(r);strike(r);
    root.position.set(p.x,p.y+.038*Math.sin(6*t),-p.z);
    root.rotation.set(p.pitch*.77,-p.yaw,-p.bank*.85,'YXZ');
    const f=r.phase==='crash'?Math.min(r.age,1):0;
    body.rotation.set(-f*1.41,f*.9,f*2.8);
    body.position.y=-f*1.8;
    animate(r,t,park);
    pinions.forEach(fn=>fn(r,t,park));
    field.visible=!!r.ward && r.phase==='air';
  }};
}
