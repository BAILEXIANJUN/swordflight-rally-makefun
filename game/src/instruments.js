import {clamp,wrap,range,bearing,degrees} from './flight.js';
import {clock} from './run-log.js';
import {taskNames} from './courses.js';
import {openings,isDrop,isPad,isRing,serviceZone,dropSolution} from './checkpoints.js';
import {approach,brakeDistance} from './landing.js';
import {reserveEstimate} from './wind-qi.js';

const gold='#ffca67',white='#fff8e6',jade='#57f8d9',danger='#ff8060',muted='#afcacf';
const navy='#061724',brass='#c9934f',ink='rgba(3,19,30,.91)',TAU=2*Math.PI;
const round=Math.round;
const pad=(n,k=2)=>String(n).padStart(k,'0');
const families={
  num:'"Bahnschrift", "Arial Narrow", Arial, sans-serif',
  title:'Georgia, "Songti SC", SimSun, serif',
  ui:'Arial, "Microsoft YaHei", sans-serif'
};

export class Instruments {
  constructor(canvas){
    this.canvas=canvas;this.c=canvas.getContext('2d');
    this.zh=false;this.resize();
  }
  resize(){
    this.compact=innerWidth/innerHeight<=1.1;
    this.scale=this.compact?Math.min(innerWidth/700,innerHeight/790):Math.min(innerWidth/1240,innerHeight/720);
    this.w=innerWidth/this.scale;this.h=innerHeight/this.scale;
    const ratio=Math.min(2,Math.max(1,devicePixelRatio)*this.scale);
    this.canvas.width=Math.round(this.w*ratio);this.canvas.height=Math.round(this.h*ratio);
    this.c.setTransform(ratio,0,0,ratio,0,0);
  }
  label(s,x,y,size=16,color=white,align='center',family='ui',weight=700,max=1e4){
    const c=this.c;c.font=weight+' '+size+'px '+families[family];
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y,max);
  }
  poly(v,col,stroke,w=1,close=true){
    const c=this.c;c.beginPath();c.moveTo(...v[0]);
    for(let i=1;i<v.length;i++)c.lineTo(...v[i]);
    if(close)c.closePath();
    if(col){c.fillStyle=col;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
  }
  line(a,b,color,width=1){this.poly([a,b],null,color,width,false);}
  arc(x,y,r,col,w=1,a=0,b=TAU,fill=null){
    const c=this.c;c.beginPath();c.arc(x,y,r,a,b);
    if(fill){c.fillStyle=fill;c.fill();}
    if(col){c.strokeStyle=col;c.lineWidth=w;c.stroke();}
  }
  lozenge(x,y,r,fill,edge,w=1){
    this.poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],fill,edge,w);
  }
  plaque(x,y,w,h,accent=brass,k=8,fill=ink){
    this.poly([[x+k,y],[x+w-k,y],[x+w,y+k],[x+w,y+h-k],[x+w-k,y+h],
      [x+k,y+h],[x,y+h-k],[x,y+k]],fill,accent,1.15);
  }
  bar(x,y,width,frac,color,count=16,height=7) {
    const c=this.c,unit=(width-2*(count-1))/count;
    for(let i=0;i<count;i++){
      const a=x+i*(unit+2);
      c.fillStyle='#415360';c.fillRect(a,y,unit,height);
      c.fillStyle=color;c.fillRect(a,y,unit*clamp(frac*count-i,0,1),height);
    }
  }
  // Brass case, glass and a gas-filled luminous arc. Numerals are a second
  // readout of the same value that drives the needle, even during rollout.
  dial(x,y,name,value,units,limit,col) {
    const c=this.c,f=clamp(value/limit,0,1);
    const start=Math.PI*.745,span=Math.PI*1.51,at=start+f*span;
    const grad=c.createLinearGradient(x-40,y-90,x+38,y+80);
    for(const [a,b] of [[0,'#ae7535'],[.22,'#fff1ad'],[.38,'#976337'],[.65,'#3d231d'],[.92,'#eab764'],[1,'#79502e']])grad.addColorStop(a,b);
    const face=c.createRadialGradient(x-13,y-35,2,x,y,76);
    face.addColorStop(0,'#244053');face.addColorStop(.55,'#102630');face.addColorStop(1,'#02121e');
    this.arc(x,y,81,'#041825',3,0,TAU,grad);
    this.arc(x,y,76,'#443026',1.5,0,TAU,face);
    this.arc(x,y,72,'#e1c58d',.85);
    this.arc(x,y,65,'#354b53',5,start,start+span);
    this.arc(x,y,65,col,5,start,at);
    for(let i=0;i<=50;i++) {
      const a=start+i/50*span,u=Math.cos(a),v=Math.sin(a);
      const k=i%5?3.7:8;
      this.line([x+61*u,y+61*v],[x+(61-k)*u,y+(61-k)*v],
        i%5?'#a0acac':white,i%5?1.25:2.2);
    }
    for(const a of [.18,.82,1.18,1.82].map(i=>i*Math.PI)){
      const dx=x+77*Math.cos(a),dy=y+77*Math.sin(a);
      this.arc(dx,dy,2.18,'#351d17',.65,0,TAU,'#c59f64');
      this.line([dx-1,dy-1],[dx+1,dy+1],navy,.86);
    }
    c.save();c.translate(x,y);c.rotate(at);
    this.poly([[45,0],[68,-5],[68,5]],white,navy,1.2);
    c.restore();
    this.label(name,x,y-28,13,col);
    this.label(String(round(value)),x,y+5,40,white,'center','num',700,94);
    this.label(units,x,y+33,14,muted);
    this.arc(x,y,55,brass,1.45,1.15,1.99);
    this.lozenge(x,y+55,4.4,gold);
    this.arc(x,y,70,'rgba(213,243,255,.16)',2.5,3.66,4.92);
  }
  compass(r){
    const {p}=r,b=this.w*.5;
    const hdg=(p.yaw*180/Math.PI+360)%360;
    const g=this.c.createLinearGradient(b-248,0,b+248,0);
    for(const [t,a] of [[0,0],[.2,.78],[.49,.96],[.76,.75],[1,0]])g.addColorStop(t,'rgba(5,19,28,'+a+')');
    this.c.fillStyle=g;this.c.fillRect(b-248,13,496,39);
    for(let i=Math.ceil((hdg-53)/5)*5;i<=hdg+53;i+=5) {
      const x=b+(i-hdg)*4.49;
      if(Math.abs(x-b)<61)continue;
      const deg=(i+360)%360;
      if(deg%15===0)this.label(['N','E','S','W'][deg/90]||pad(deg,3),x,27,13,deg%90===0?gold:white);
      this.line([x,49],[x,i%15?43:39],white,1.45);
    }
    this.plaque(b-58,10,116,48,gold,10);
    this.label('HDG',b-32,35,12,gold);
    this.label(pad(round(hdg)%360,3)+'°',b+19,35,25,white,'center','num');
    this.poly([[b-5,59],[b+5,59],[b,66]],gold);
    const wind=r.wind.x;
    this.plaque(b-79,72,158,24,'#90a49c',6,'rgba(4,26,36,.77)');
    this.label((this.zh?'侧风  ':'WIND  ')+(wind<0?'◀ ':'▶ ')+Math.abs(wind).toFixed(1)+' m/s',b,84,13,Math.abs(wind)>6?gold:white);
  }
  top(r) {
    const {course:k,node:n}=r,zh=this.zh,w=this.w;
    const task=taskNames[r.mode==='free'?'free':n.kind][+zh];
    const goal=k.nodes.length;
    this.plaque(21,20,304,91,'#dbab5f',12);
    this.lozenge(58,55,25,'#8a3725',gold,1.28);
    this.label(k.crest,58,55,25,white,'center','title');
    this.label(r.mode==='free'?(zh?k.site:k.region):(zh?k.zh:k.en),94,43,21,white,'left','title',700,217);
    const landed=['flare','report','haven'].includes(r.phase);
    const stage=r.mode==='rally'?(zh?'赛段 ':'STAGE ')+Math.min(3,r.legs.length+Number(r.phase!=='report'))+'/3':'';
    this.label(landed?stage||(zh?'成功着陆':'Touchdown'):task,94,70,15,jade,'left');
    this.label(r.mode==='free'?'∞':pad(r.index+1)+' / '+pad(goal),308,70,14,white,'right','num');
    const q=270/goal;
    for(let i=0;r.mode!=='free'&&i<goal;i++){
      const x=37+i*q;
      this.poly([[x,99],[x+3,92],[x+q-3,92],[x+q-6,99]],i<r.index||landed&&!r.divert?jade:i===r.index?gold:'#36505a');
    }
    this.plaque(w-265,20,244,91,'#dbab5f',12);
    this.label(zh?'航时':'TIME',w-245,43,13,gold,'left');
    this.label(clock(r.time+r.penalty),w-39,46,28,white,'right','num');
    this.line([w-249,68],[w-37,68],'#d7a24d66');
    if(r.mode==='free'){
      this.label(zh?'航程':'DISTANCE',w-245,89,13,muted,'left');
      this.label((r.distance/1000).toFixed(2)+' km',w-37,91,21,jade,'right','num');
      this.compass(r);return;
    }
    this.label(zh?'得分':'SCORE',w-245,89,13,muted,'left');
    this.label(pad(r.phase==='report'?r.legs.at(-1).score:r.points,5),w-37,91,21,jade,'right','num');
    this.label((r.penalty?'+'+r.penalty+'s':(zh?'目标 ':'PAR ')+k.par+'s'),w-149,90,13,r.penalty?danger:white);
    this.compass(r);
  }
  radar(r,x,y) {
    const c=this.c,p=r.p;
    this.arc(x,y,56,brass,2,0,TAU,'#092632');
    this.arc(x,y,50,'#73ead757');
    this.arc(x,y,26,'#73ead738');
    this.arc(x,y,44,'#81d9bd33',2,4.14,5.29);
    this.line([x-48,y],[x+48,y],'#63d5c32e');this.line([x,y-48],[x,y+48],'#63d5c32e');
    const point=n=>{
      const d=range(p,n)*.105,theta=bearing(p,n)-p.yaw;
      return [x+Math.sin(theta)*d,y-Math.cos(theta)*d];
    };
    c.save();c.beginPath();c.arc(x,y,49,0,TAU);c.clip();
    const free=r.mode==='free',dest=free?r.course.home:r.node;
    if(!free)this.poly([[x,y],...r.course.nodes.slice(r.index).map(point)],null,'#7dbcb6',1.4,false);
    for(const q of [...r.course.nodes.slice(r.index),r.course.refuge]){
      this.lozenge(...point(q),q===dest?5:3,q===dest?gold:q.kind==='haven'?jade:muted,ink);
    }
    if(r.ghost)this.arc(...point(r.ghost),4.8,white,1.15,0,TAU,'#ff973e');
    c.restore();
    const a=bearing(p,dest)-p.yaw;
    this.lozenge(x+49*Math.sin(a),y-49*Math.cos(a),3.8,gold);
    this.poly([[x,y-11],[x+7,y+6],[x,y+3],[x-7,y+6]],white);
    this.label('N',x-47*Math.sin(p.yaw),y-47*Math.cos(p.yaw),10,muted);
  }
  systems(r) {
    const {p}=r,zh=this.zh,w=this.w,y=this.h-104;
    this.plaque(105,y-47,288,112,'#ce9652',12);
    for(const [i,en,cn,v,col] of [
      [0,'QI FUEL','灵气',r.qi,jade],[1,'HULL','剑体',r.hull,'#ffc463'],[2,'HEAT','热量',r.heat,'#f89353']
    ]){
      const alert=i===2?v>82:v<25;
      this.label(zh?cn:en,192,y-25+32*i,13,alert?danger:muted,'left');
      this.bar(254,y-29+32*i,82,v/100,alert?danger:col,12,8);
      this.label(round(v)+'%',381,y-25+32*i,14,alert?danger:white,'right','num');
    }
    this.plaque(w-396,y-47,298,112,'#ce9652',12);
    this.radar(r,w-247,y+9);
    const vertical=round(p.vy*10)/10;
    this.label(zh?'升降率':'V/S',w-347,y-25,13,muted);
    this.label((vertical>=0?'+':'')+vertical.toFixed(1),w-347,y,18,Math.abs(vertical)>9?gold:white,'center','num');
    this.label('m/s',w-347,y+20,12,muted);
    const free=r.mode==='free';
    this.label(free?(zh?'剑港':'PORT'):(zh?'目标':'NEXT'),w-347,y+40,12,gold);
    this.label(Math.round(range(p,free?r.course.home:r.node))+' m',w-347,y+55,13,white);
    this.dial(100,y,zh?'空 速':'SPEED',p.speed,'m/s',70,jade);
    this.dial(w-100,y,zh?'高 度':'ALT',p.y,'m',220,gold);
    const mid=w*.5;
    this.plaque(mid-200,this.h-65,400,44,brass,12);
    const mode=r.hot?['HOT','过热']:r.ward?['WARD','护体']:r.dash?['DASH','疾驰']:p.braking?['BRAKE','减速']:r.qi<=0?['GLIDE','滑翔']:['THROTTLE','推力'];
    this.label(mode[+zh],mid-152,this.h-42,14,r.hot?danger:gold,'center','ui',700,71);
    this.bar(mid-110,this.h-47,116,p.braking?.1:r.dash?1:p.trim,jade,18,9);
    this.label(Math.round((p.braking?.1:r.dash?1:p.trim)*100)+'%',mid+38,this.h-42,15,white);
    this.label((zh?'坡度  ':'BANK  ')+Math.abs(degrees(p.bank))+'°',mid+131,this.h-42,14,muted);
  }
  banner(text,x,y,col=gold,width=226,sz=15) {
    this.plaque(x-width*.5,y-17,width,34,col,7);
    this.label(text,x,y,sz,col,'center','ui',700,width-17);
  }
  progress(r) {
    const n=r.node,zh=this.zh,mid=this.w*.5;
    const d=range(r.p,n),reserve=reserveEstimate(r);
    let lines=[];
    if(r.cargo)lines.push([zh?'药箱  × '+r.cargo:'MEDICINE  × '+r.cargo,white]);
    if(r.survivors)lines.push([zh?'伤员已登剑':'SURVIVOR ABOARD',jade]);
    if(r.water)lines.push([zh?'云囊已满':'WATER   100%',jade]);
    if(r.divert)lines.push([zh?'V  返回任务':'V   RESUME ROUTE',gold]);
    if(r.ward)lines.push([zh?'护体  ·  持续耗灵':'WARD  ·  DRAINING',jade]);
    if(r.mode!=='free'&&!isPad(n.kind)&&Math.abs(r.p.y-n.y)>8){
      const above=r.p.y>n.y;
      lines.unshift([(above?(zh?'S  下压至 ':'S  DIVE TO '):(zh?'W  拉起至 ':'W  CLIMB TO '))+round(n.y)+' m',gold]);
    }
    if(r.cooldown>0)lines.push([(zh?'突进冷却  ':'DASH CD  ')+r.cooldown.toFixed(1)+' s',muted]);
    const split=r.trace?.delta;
    if(split&&r.time-split.time<3.8){
      const delta=split.seconds;
      lines.push([(zh?'比最佳  ':'VS BEST   ')+(delta>0?'+':'')+delta.toFixed(2)+' s',delta<=0?jade:gold]);
    }
    if(!r.qi&&r.mode!=='free')lines.push([(zh?'失去动力  ':'GLIDING  ')+Math.max(0,12-r.dark).toFixed(1)+' s',danger]);
    if(r.mode!=='free'&&reserve<15&&!r.divert && !isPad(n.kind)){
      lines.push([(zh?'预计余量  ':'EST. RESERVE  ')+reserve+'%',reserve<0?danger:gold]);
      if(reserve<0)lines.push([zh?'V  前往补给台':'V   DIVERT TO REFUGE',gold]);
    }
    if(lines.length){
      this.plaque(21,119,193,lines.length*23+16,'#917240',7,'rgba(2,17,30,.83)');
      lines.forEach(([name,col],i)=>this.label(name,34,139+23*i,13,col,'left','ui',700,169));
    }
    const last=r.events.at(-1);
    const feedback=last && last.type!=='takeoff' && r.time-last.time<1.92 && r.phase==='air';
    if(feedback){
      const notice=(zh?last.zh:last.en)+(last.value?'  +'+last.value:'');
      this.banner(notice,mid,126,last.type==='hit'?danger:jade,clamp(notice.length*(zh?17:9)+25,185,411),16);
    }
    if(r.mode==='free')return;
    let tip,highlight=false;
    const prev=this.see;
    if(isRing(n.kind)){
      if(n.kind==='fork'){
        const two=skyText(zh);
        const middle=clamp(prev(n).x,240,this.w-240);
        openings(n).forEach((a,i)=>{
          const p=prev(a);
          const offset=clamp(15100/(d+8)+116,115,316);
          const x=clamp(p.x+(i?offset:-offset),i?middle+107:107,i?this.w-107:middle-107);
          const y=clamp(p.y-34,168,this.h-244);
          if(!p.behind && d>28){
            this.banner(two[i],x,y,i?gold:jade,178,15);
          }
        });
        const side=n.side<0?'◀':'▶';
        tip=zh?'A  补灵修复   /   D  疾驰带侧风 '+side:'A  REFUEL    /    D  DASH + GUST  '+side;
      }else if(n.kind==='storm')tip=zh?'按住 Q   以灵气抵挡雷击':'HOLD Q   ·   BRACE FOR LIGHTNING';
      else if(r.wind.x>6 || r.wind.x< -6)tip=zh?'Q  护体挡风  /  逆风转向':'Q   BLOCK GUST   /   STEER INTO WIND';
      else if(r.index===0&&r.time<6)tip=zh?'W S  升降    A D  转向':'W S    CLIMB / DIVE      A D    STEER';
    }else if(isPad(n.kind)){
      const a=approach(r.p,n,r.runwayYaw);
      this.landingDisplay(r,a);
      highlight=a.slow&&a.aligned&&a.track;
      const left=Math.round(a.along-brakeDistance(r.p));
      tip=!a.slow&&left<=5?(zh?'立即按住 SHIFT   减速至 17 m/s':'BRAKE NOW   ·   HOLD SHIFT'):
        !a.track||!a.aligned?(zh?'调整航向 · 对准跑道':'LINE UP   ·   FOLLOW CENTERLINE'):
        !a.slow&&left>8?(zh?left+' 米后按 SHIFT 减速':'BRAKE IN '+left+' m   ·   SHIFT'):
        !a.slow?(zh?'按住 SHIFT   减速至 17 m/s':'HOLD SHIFT   ·   SLOW TO 17 m/s'):
        Math.abs(a.delta)>5?(a.delta>0?(zh?'下压 · S':'DIVE   ·   S'):(zh?'拉起 · W':'CLIMB   ·   W')):(zh?'进近稳定':'STABLE APPROACH');
    }else{
      let active=serviceZone(r.p,n);
      if(isDrop(n.kind)){
        const sol=dropSolution(r.p,n);active=sol.inside;
        if(!r.package){
          const u=prev({x:sol.x,y:sol.floor+.7,z:sol.z});
          if(!u.behind) {
            this.arc(u.x,u.y,17,ink,5);this.arc(u.x,u.y,17,active?jade:white,2);
            this.arc(u.x,u.y,2,null,1,0,TAU,white);
          }
        }
      }
      highlight=active;
      tip={
        rescue:r.p.speed>=23?(zh?'按 SHIFT 减速至 23 m/s 以下':'BRAKE  ·  SHIFT  ·  BELOW 23 m/s'):
          zh?'按住 E 救援   ·   高度 23 米':'HOLD E   ·   WINCH AT 23 m',
        skim:r.p.speed>=43?(zh?'按 SHIFT 减速至 43 m/s 以下':'BRAKE  ·  SHIFT  ·  BELOW 43 m/s'):
          zh?'贴水掠行   ·   高度 3–14 米':'SKIM WATER   ·   ALT 3–14 m',
        light:zh?'按住 E 点灯   ·   消耗 12 灵气':'HOLD E   ·   LIGHT BEACON   −12 QI',
        drop:zh?'按住 E 瞄准投药':'HOLD E   ·   DROP MEDICINE',
        fire:zh?'按住 E 引雨灭火':'HOLD E   ·   RELEASE WATER'
      }[n.kind];
      if(r.package){
        const eta=(r.package.sol.time-r.package.age).toFixed(1);
        tip=(r.package.kind==='fire'?(zh?'水流命中  ':'WATER IMPACT IN  '):(zh?'药箱到达  ':'DELIVERY IN  '))+eta+' s';
        highlight=true;
      }
      if(r.link>0){
        const percentage=Math.floor(100*r.link);
        const title=(n.kind==='rescue'?(zh?'收索':'WINCH'):n.kind==='skim'?(zh?'蓄水':'FILLING'):(zh?'点灯':'CHARGING'));
        this.plaque(mid-165,this.h-173,330,39,jade,8);
        this.label(title,mid-150,this.h-154,15,jade,'left');
        this.bar(mid-52,this.h-158,134,r.link,jade);
        this.label(percentage+'%',mid+149,this.h-153,17,white,'right');
      }
    }
    if(!tip){
      const yaw=wrap(bearing(r.p,r.aim)-r.p.yaw);
      tip=r.p.y<r.aim.y-7?(zh?'W   拉起':'W   ·   CLIMB'):r.p.y>r.aim.y+7?(zh?'S   下压':'S   ·   DIVE'):
        Math.abs(yaw)>.13?(yaw>0?(zh?'D  向右转弯':'D   ·   BANK RIGHT'):(zh?'A  向左转弯':'A   ·   BANK LEFT')):
          (zh?'航向稳定':'ON COURSE');
    }
    this.banner(tip,mid,this.h-98,highlight?jade:white,Math.max(210,Math.min(386,tip.length*(zh?16:9)+34)),15);
    this.sight(r);
  }
  sight(r){
    const {p,node:n}=r,zh=this.zh;
    const d=range(p,n),w=this.w,h=this.h;
    const pos=this.see(isDrop(n.kind)?{...n,y:n.y-33}:n);
    const off=pos.behind||pos.x<60||pos.x>w-60||pos.y<70||pos.y>h-130;
    if(r.package || n.kind==='rescue'&&r.link>.05)return;
    if(off){
      const angle=wrap(bearing(p,n)-p.yaw);
      const left=angle<0;
      const x=left?55:w-55;
      const dir=left?-1:1,y=h*.49;
      this.poly([[x+dir*6,y],[x-dir*18,y-16],[x-dir*11,y],[x-dir*18,y+16]],gold,ink,2);
      this.banner(round(d)+' m',left?82:w-82,y+42,white,104);
      return;
    }
    if(d<8)return;
    const x=pos.x,y=pos.y;
    if(!this.compact&&n.kind!=='fork'&&d>39){
      const elevation=clamp((isRing(n.kind)?21000:8600)/d,66,157);
      const last=r.events.at(-1);
      const busy=last?.type!=='takeoff'&&r.time-last.time<1.95;
      const Y=clamp(y-elevation,busy?172:123,h-234);
      const label=(n.kind==='land'?'RWY  ':n.kind==='haven'?'SOS  ':isRing(n.kind)?'#'+pad(n.i+1)+'  ':'')+round(d)+' m';
      this.plaque(x-63,Y-15,126,30,gold,5,'rgba(4,20,30,.86)');
      this.label(label,x,Y,15,white);
      this.poly([[x-6,Y+16],[x+6,Y+16],[x,Y+22]],gold);
    }
    if(!isRing(n.kind)&&!isPad(n.kind)){
      const yy=this.see({...n,y:n.kind==='rescue'?7:n.kind==='skim'?1:n.kind==='light'?n.y-6:n.y-33});
      if(!yy.behind){
        this.lozenge(yy.x,yy.y,26,null,ink,4);this.lozenge(yy.x,yy.y,26,null,gold,2.12);
      }
    }
    if(isRing(n.kind)){
      const ray=this.see({x:p.x+p.vx*3,y:p.y+p.vy*3,z:p.z+p.vz*3});
      const inner=clamp(ray.x,94,w-94),v=clamp(ray.y,103,h-156);
      this.arc(inner,v,5,navy,3.7);this.arc(inner,v,5,white,1.7);
      for(const s of [-1,1]){
        const pts=[[inner+s*11,v],[inner+s*23,v],[inner+s*29,v-5]];
        this.poly(pts,null,ink,4,false);this.poly(pts,null,white,1.88,false);
      }
    }
  }
  landingDisplay(r,a){
    const x=this.w-249,y=137;
    this.plaque(x,y,227,138,brass,8,'rgba(2,18,31,.86)');
    this.label(this.zh?'进近仪':'FINAL APPROACH',x+13,y+21,14,gold,'left');
    for(const [i,title,ok,data] of [
      [0,this.zh?'空速':'SPEED',a.slow,round(r.p.speed)+' m/s'],
      [1,this.zh?'航向':'ALIGN',a.aligned,Math.abs(degrees(a.heading))+'°'],
      [2,this.zh?'下滑道':'SLOPE',Math.abs(a.delta)<5,(a.delta>=0?'+':'')+a.delta.toFixed(1)+' m'],
      [3,this.zh?'中线':'TRACK',a.track,Math.abs(a.offset).toFixed(1)+' m']
    ]){
      this.lozenge(x+18,y+48+i*23,4,ok?jade:danger);
      this.label(title,x+31,y+49+i*23,13,white,'left');
      this.label(data,x+209,y+49+i*23,16,ok?jade:gold,'right','num');
    }
  }
  portrait(r){
    const {w,h,zh}=this,{p,node:n,course:k}=r,mid=w/2;
    const free=r.mode==='free',pad=isPad(n.kind);
    const name=taskNames[free?'free':n.kind][+zh];
    this.plaque(14,14,w-28,94,brass,12);
    this.label(free?(zh?k.site:k.region):(zh?k.zh:k.en),32,44,24,white,'left','title',700,248);
    this.label(name,32,81,20,jade,'left');
    this.label(free?'∞':(1+r.index)+'/'+k.nodes.length,268,81,19,white,'right');
    this.label('HDG',mid,36,16,gold);
    this.label((degrees(p.yaw)+360)%360+'°',mid,73,33,white,'center','num');
    this.label(clock(r.time+r.penalty),w-33,43,27,white,'right','num');
    this.label(free?(r.distance/1000).toFixed(2)+' km':(zh?'积分  ':'SCORE  ')+r.points,w-33,80,19,jade,'right');
    if(['report','haven'].includes(r.phase))return;
    const y=h-101;
    this.plaque(94,y-67,w-188,134,brass);
    this.dial(98,y,zh?'空 速':'SPEED',p.speed,'m/s',70,jade);
    this.dial(w-98,y,zh?'高 度':'ALT',p.y,'m',220,gold);
    for(const [i,en,cn,v,col] of [[0,'QI','灵气',r.qi,jade],[1,'HULL','剑体',r.hull,gold],[2,'HEAT','热量',r.heat,danger]]){
      this.label(zh?cn:en,202,y+(i-1)*36,18,white,'left');
      this.bar(279,y+(i-1)*36-6,w-554,v/100,col,14,12);
      this.label(round(v)+'%',w-202,y+(i-1)*36,20,col,'right');
    }
    const next=round(range(p,n));
    let hint=zh?'拖动屏幕转向与升降':'DRAG TO STEER';
    if(!free){
      hint=zh?'拖动屏幕转向与升降':'DRAG TO STEER';
      if(n.kind==='fork')hint=zh?'左门补灵　 /　右门疾驰':'LEFT REPAIR   /   RIGHT DASH';
      if(n.kind==='storm')hint=zh?'按住护体　抵挡雷击':'HOLD WARD';
      if(isDrop(n.kind))hint=zh?'按住施法　投放':'HOLD CAST TO DROP';
      if(n.kind==='light')hint=zh?'按住施法　点灯':'HOLD CAST TO LIGHT';
      if(n.kind==='rescue')hint=zh?'减速至 23 m/s 以下　按住施法':'BRAKE BELOW 23 m/s + CAST';
      if(n.kind==='skim')hint=zh?'贴水掠行　高度 3–14 米':'SKIM AT 3–14 m';
      if(pad)hint=next<brakeDistance(p)+9?(zh?'按住减速　保持水平':'HOLD BRAKE   /   LEVEL OUT'):
        (zh?'对准跑道  ':'ALIGN  ')+next+' m';
      if(r.link>0)hint=name+'   '+round(r.link*100)+'%';
      if(r.phase==='air'){
        if(n.kind!=='fork')this.sight(r);
        this.banner((zh?'距离  ':'NEXT  ')+next+' m   ·   '+(zh?'高度  ':'ALT  ')+round(r.aim.y)+' m',mid,145,gold,340,18);
      }
    }
    const last=r.events.at(-1);
    if(r.phase!=='air'||last.type!=='takeoff'&&r.time-last.time<1.6){
      hint=zh?last.zh:last.en;
    }
    this.banner(hint,mid,h-210,r.phase==='crash'?danger:white,506,21);
  }
  draw(r,view,hidden=false){
    const {c,w,h}=this;
    c.clearRect(0,0,w,h);
    if(hidden)return;
    this.see=o=>{const v=view.project(o);v.x/=this.scale;v.y/=this.scale;return v;};
    const vignette=c.createRadialGradient(w*.5,h*.46,.33*h,w*.5,h*.51,.6*w);
    vignette.addColorStop(0,'#05183200');
    vignette.addColorStop(1,r.shock>.1?'#ff361796':'#03172c50');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    if(this.compact)return this.portrait(r);
    this.top(r);
    if(r.phase==='report'||r.phase==='haven')return;
    this.systems(r);
    if(r.phase==='air')this.progress(r);
    if(r.phase==='crash'||r.phase==='miss'){
      const last=r.events.at(-1);
      this.banner(this.zh?last.zh:last.en,this.w/2,151,danger,363,20);
    }
    if(r.phase==='flare'){
      const score=r.touch.quality;
      this.plaque(this.w/2-214,109,428,58,gold,12);
      this.label(this.zh?'成功着陆':'TOUCHDOWN',this.w/2-79,138,25,gold);
      this.label(score+' / 100',this.w/2+102,139,30,jade,'center','num');
      const row=(this.zh?'落地速度  ':'AT CONTACT  ')+r.touch.speed.toFixed(1)+' m/s    '+(this.zh?'中线偏差  ':'OFFSET  ')+Math.abs(r.touch.offset).toFixed(1)+' m';
      this.banner(row,this.w/2,this.h-98,white,366,16);
    }
  }
}
function skyText(zh){
  return zh?['玉门   补灵 +32','金门   疾驰 −10']:['JADE   +32 FUEL','GOLD   −10 FUEL'];
}
