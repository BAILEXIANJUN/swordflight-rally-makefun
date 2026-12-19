import { HZ, timeText } from './run-log.js';
import { clamp } from './flight.js';
import { openings, RADIUS } from './checkpoints.js';
import { LAND_SPEED, FLARE_HEIGHT, PAD_WIDTH } from './landing.js';

const jade = '#66ffed', gold = '#ffcf6f', paper = '#fff9df', mist = '#bad9da';
const ink = 'rgba(5,26,40,.91)', edge = '#cfb477', danger = '#ff895b';
const two = value => String(value).padStart(2,'0');
const degrees = value => String((Math.round(value)+360)%360).padStart(3,'0')+'°';

export class Instruments {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
  }
  resize() {
    this.scale = Math.min(innerWidth/1280,innerHeight/720);
    this.w = innerWidth/this.scale;
    this.h = innerHeight/this.scale;
    this.canvas.width = this.w * Math.min(1.6,devicePixelRatio*this.scale);
    this.canvas.height = this.h * Math.min(1.6,devicePixelRatio*this.scale);
    this.ctx.setTransform(this.canvas.width/this.w,0,0,this.canvas.height/this.h,0,0);
  }
  text(str,x,y,size,color=paper,align='center',font='Arial, sans-serif',weight=700) {
    const c=this.ctx;
    c.fillStyle=color;
    c.textAlign=align;
    c.textBaseline='middle';
    c.font=weight+' '+size+'px '+font;
    c.fillText(str,x,y);
  }
  path(points,color,weight=1,fill) {
    const c=this.ctx;
    c.beginPath();
    points.forEach(([x,y],i)=> i ? c.lineTo(x,y) : c.moveTo(x,y));
    if (fill) { c.closePath(); c.fillStyle=fill; c.fill(); }
    c.strokeStyle=color;
    c.lineWidth=weight;
    c.stroke();
  }
  plaque(x,y,w,h,trim=edge,bg=ink,k=8) {
    this.path([[x+k,y],[x+w-k,y],[x+w,y+k],[x+w,y+h-k],[x+w-k,y+h],
      [x+k,y+h],[x,y+h-k],[x,y+k]],trim,1,bg);
  }
  gem(x,y,r,color,fill=ink) {
    this.path([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],color,1.5,fill);
  }
  dial(x,y,label,value,unit,fraction,color) {
    const c=this.ctx;
    const arc=(r,from,to,line,stroke) => {
      c.beginPath(); c.arc(x,y,r,from,to); c.lineWidth=line; c.strokeStyle=stroke; c.stroke();
    };
    const start=Math.PI*.77, length=Math.PI*1.46;
    arc(71,0,Math.PI*2,1,edge);
    c.fillStyle=ink; c.fill();
    arc(66,start,start+length,2,'#9b8055');
    arc(57,start,start+length,5,'#3c575c');
    arc(57,start,start+length*clamp(fraction,0,1),5,color);
    for (let i=0;i<=36;i++) {
      const t=start+length*i/36;
      arc(63,t-.008,t+.008,i%3?3:6,i%3?mist:paper);
    }
    const tip=start+length*clamp(fraction,0,1);
    this.gem(x+Math.cos(tip)*57,y+Math.sin(tip)*57,4,color,paper);
    this.text(label,x,y-29,15,color);
    this.text(value,x,y+4,39);
    this.text(unit,x,y+33,16,mist);
    this.gem(x,y+57,5,gold);
  }
  compass(heading) {
    const x=this.w/2;
    const gradient = this.ctx.createLinearGradient(x-210,0,x+210,0);
    for (const [point,opacity] of [[0,0],[.23,.72],[.5,.94],[.77,.72],[1,0]]) {
      gradient.addColorStop(point,'rgba(3,25,40,'+opacity+')');
    }
    this.ctx.fillStyle=gradient;
    this.ctx.fillRect(x-210,0,420,54);
    for (let i=Math.ceil(heading-48);i<heading+48;i++) {
      if (i%5 !== 0) continue;
      const u=x+(i-heading)*4;
      const direction = (i+360)%360;
      this.path([[u,49],[u,i%15?42:36]],gold,1.5);
      if (i%15===0 && Math.abs(u-x)>82)
        this.text(['N','E','S','W'][direction/90] || direction,u,23,14,paper);
    }
    this.plaque(x-66,12,132,40,gold,'#071d2d',7);
    this.text('HDG',x-30,32,14,gold);
    this.text(degrees(heading),x+20,32,24);
    this.path([[x-7,56],[x+7,56],[x,64]],gold,1,gold);
  }
  ribbon(log) {
    const x=this.w, mode=log.mode;
    this.plaque(22,19,296,75);
    this.gem(61,56,27,gold,'#0c404a');
    this.gem(61,56,22,'#b78a52');
    this.text(['I','II','III'][log.course.id],61,57,24,gold,'center','Georgia,serif');
    this.text(log.course.name,101,43,26,paper,'left','Georgia,serif');
    const progress=mode==='league'?'CHECKPOINT   '+two(log.passed)+' / 18':
      mode==='wind'?'CROSSWIND DRILL':'LANDING DRILL';
    this.text(progress,102,73,15,jade,'left');
    for (let i=0;i<6 && mode==='league';i++) {
      this.path([[31+i*47,99],[74+i*47,99]],i<log.stageCount ? gold : '#234355',4);
    }
    this.plaque(x-318,19,190,75);
    this.text(mode==='league'?'RALLY TIME':'DRILL TIME',x-299,40,13,gold,'left');
    this.text('+'+log.penalty+'s',x-146,40,14,log.penalty?danger:mist,'right');
    this.text(timeText(log.total),x-223,70,31,paper,'center','monospace');
  }
  gauges(run) {
    const {w,h}=this, {log}=run, p=log.flight;
    const y=h-97;
    this.plaque(80,y-33,223,66);
    this.text('QI',193,y-12,15,jade);
    this.text(log.qi+' / 2',248,y-12,16);
    for (let i=0;i<2;i++) {
      const x=181+i*49;
      this.path([[x,y+4],[x+43,y+4],[x+37,y+17],[x-6,y+17]],jade,1.5,i<log.qi?jade:'#193d46');
    }
    this.dial(101,y,'SPD',Math.round(p.speed),'m/s',p.speed/40,jade);
    this.plaque(w-302,y-33,223,66);
    this.text('GALE',w-280,y-12,14,gold,'left');
    this.text(two(log.gale),w-195,y-12,17,paper,'right');
    this.text('CALM',w-280,y+13,14,jade,'left');
    this.text(two(log.calm),w-195,y+13,17,paper,'right');
    this.dial(w-101,y,'ALT',Math.round(p.y),'m',p.y/400,gold);
  }
  banner(message,y,color,width,height=38,size=17) {
    const x=this.w/2;
    this.plaque(x-width/2,y,width,height,color);
    this.text(message,x,y+height/2+1,size,color);
  }
  aim(run,view) {
    const {log,target}=run, p=log.flight;
    const pad=run.next===6, fork=!!target.wind, distance=target.s-p.s;
    const marker=(point) => {
      const m=view.project(point);
      return {x:m.x/this.scale,y:m.y/this.scale};
    };
    const list=openings(target), mid=this.w/2;
    const drill=log.mode==='wind' && fork;
    const aim=drill ? list[1] : list.reduce((a,b)=>Math.abs(a.x-p.x)<Math.abs(b.x-p.x)?a:b);
    const onLine = pad ? Math.abs(aim.x-p.x)<=PAD_WIDTH/2 && Math.abs(aim.y-p.y)<=FLARE_HEIGHT
      : Math.hypot(aim.x-p.x,aim.y-p.y)<=RADIUS;
    const center=marker({x:p.x,y:p.y,s:target.s});
    const active=onLine ? jade : paper;
    const cx=center.x, cy=center.y;
    if (distance>12) {
      this.gem(cx,cy,6,'#13374d',active);
      for (const s of [-1,1]) {
        const wing=[[cx+s*11,cy],[cx+s*25,cy],[cx+s*33,cy-5]];
        this.path(wing,'#163143',4);
        this.path(wing,active,2);
      }
    }
    if (fork) {
      const points=list.map(o=>marker({...o,y:o.y+RADIUS+3.4}));
      const delta=Math.max(0, (254-(points[1].x-points[0].x))*.5);
      points.forEach((pt,i) => {
        const x=clamp(pt.x+(i?delta:-delta),135,this.w-135);
        const y=clamp(pt.y-38,116,this.h-218);
        const color=i?gold:drill?mist:jade;
        if (distance<9) return;
        this.plaque(x-114,y,228,39,color);
        this.text(i?'GALE  ×1.5  '+(target.wind>0?'→':'←'):drill?'SKIP THIS RING':
          log.qi===2?'CALM  ·  FULL':'CALM  +1 QI',x,y+20,21,color);
        this.path([[x-7,y+39],[x+7,y+39],[x,y+46]],color,1,color);
      });
    } else if (distance>11) {
      const pt=marker({...target,y:target.y+(pad?5:RADIUS+2)});
      const x=clamp(pt.x,90,this.w-90), y=clamp(pt.y-35,114,this.h-212);
      this.plaque(x-63,y,126,30,onLine?jade:gold);
      this.text((pad?'PAD':'#'+two(log.mode==='league'?log.passed+1:log.stageCount+1))+
        '   '+Math.ceil(distance)+' m',x,y+16,16);
      this.gem(x,y+36,5,gold,gold);
    }
    const bottom=this.h-46;
    let guidance;
    if (pad) guidance = p.speed>LAND_SPEED ? 'SHIFT   •   BRAKE TO 12 m/s' : 'LANDING SPEED   ✓';
    else if (fork) guidance = 'CHOOSE A RING   ·   '+Math.ceil(distance)+' m';
    else guidance = onLine ? 'ON COURSE' : 'ALIGN WITH RING';
    const dx=aim.x-p.x, dy=aim.y-p.y;
    if (!onLine && (!fork || distance<32)) {
      const hor=Math.abs(dx)>5?(dx>0?'RIGHT':'LEFT'):'';
      const ver=Math.abs(dy)>4?(dy>0?'CLIMB':'DIVE'):'';
      guidance = [hor,ver].filter(Boolean).join('  +  ') + (pad?'   ·   HOLD SHIFT':'');
    }
    if (log.mode==='wind' && fork) guidance='TAKE THE GOLD RING';
    this.banner(guidance,bottom,onLine?jade:paper,Math.max(185,guidance.length*9+34),31,14);
  }
  feedback(run) {
    const {log,wind}=run, last=log.events.at(-1);
    const recent=log.ticks-last.at < HZ*1.9;
    if (wind.boost) {
      const side=wind.side>0 ? '→' : '←';
      this.banner((wind.side?'GALE  '+side+'  6 m/s':'WIND STILLED')+
        '    ·    '+(wind.boost/HZ).toFixed(1)+'s',77,gold,272);
    }
    let note, color=paper;
    if (recent && ['empty','quiet','miss','calm','still'].includes(last.type)) {
      note=last.text;
      color=['empty','miss'].includes(last.type)?danger:jade;
    } else if (wind.side) {
      note=log.mode==='wind' || !log.qi ? 'STEER '+(wind.side>0?'LEFT':'RIGHT')+' AGAINST WIND'
        : 'SPACE  ·  STILL WIND   −1 QI';
    } else if (recent && last.type==='gate') {
      note='RING '+two(last.count)+'  ·  CLEARED';
    }
    if (note) {
      const width = Math.max(245,note.length*11+34);
      if (run.target.wind) {
        this.plaque(23,122,width,38,color);
        this.text(note,23+width/2,142,16,color);
      } else this.banner(note,wind.boost?124:77,color,width,39,17);
    }
  }
  draw(run,view,title) {
    this.ctx.clearRect(0,0,this.w,this.h);
    if (title) return;
    this.ribbon(run.log);
    this.compass(run.log.flight.heading);
    this.gauges(run);
    if (run.status==='flying') {
      this.aim(run,view);
      this.feedback(run);
    }
  }
}
