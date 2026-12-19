import { Sculpture, TAU, sequence } from './geometry.js';
import { valleyCenter } from './courses.js';
import { PAD_WIDTH } from './landing.js';

function tieredRoof(m, x, y, z, r) {
  const edge = (w, dy, curl) => Array.from({ length: 16 }, (_, i) => {
    const t = TAU * (i / 16 + 1 / 8);
    const a = Math.cos(t), b = Math.sin(t), k = w / Math.max(Math.abs(a), Math.abs(b));
    return [x + a * k, y + dy + (i % 4 === 0 ? curl : 0), z + b * k];
  });
  const lip = edge(r, 0, r * 0.2);
  m.band(edge(r, -r * 0.08, r * 0.2), lip, '#ebb047');
  m.band(lip, edge(r * 0.42, r * 0.37, 0), '#183853');
  m.fan([x,y + r * .58,z], edge(r * .42, r * .37, 0), '#245470');
}

function pagoda(m, x, y, z, r, floors = 4) {
  m.block(x,y,z,2*r,0.38*r,2*r,'#9d8062');
  for (let f = 0; f < floors; f++) {
    m.block(x,y+r*.34,z,r,r*.71,r,'#be4930');
    m.block(x,y+r*.38,z,r*1.01,r*.26,r*1.01,'#ffcd68',1.15);
    for (let j = -2; j <= 2; j++) m.block(x+j*r*.24,y+.36*r,z+.52*r,.052*r,.61*r,.06*r,'#502337');
    y += r * .67;
    tieredRoof(m,x,y,z,r);
    y += r * .21;
    r *= .84;
  }
  m.rod([x,y,z],[x,y+1.25*r,z],r*.16,0,'#ffb13e');
}

function pine(m, x, y, z, h, rand, red) {
  const lean = (rand() - .5) * h * .59;
  m.rod([x,y,z],[x+lean,y+h,z],h*.065,h*.016,'#453342',4);
  for (let j = 0; j < 3; j++) {
    const side = (j === 2 ? 0 : j === 0 ? 1 : -1) * h * .25;
    const u = x + lean * .73 + side, v = y + h * (.55 + j * .22);
    m.rod([x+lean*.45,y+h*.41,z],[u,v,z],.04*h,.01*h,'#472e31',4);
    m.oval(u,v,z,h*(.5-j*.057),h*.18,h*.32,
      (red ? ['#af3831','#ee5131','#ff9639'] : ['#0b464e','#16665c','#4f9561'])[j],6);
  }
}

function bamboo(m, x, y, z, h, rand) {
  const sway = rand() * 6 - 3;
  m.rod([x,y,z],[x+sway,y+h,z],.34,.13,'#558a3a',4);
  for (let i = 1; i < 6; i++) {
    const f = i * .16, u = x+sway*f, v = y+h*f;
    m.block(u,v,z,.6,.14,.55,'#bfd161');
    if (i < 3) continue;
    const sign = i % 2 ? -1 : 1;
    for (let j = 0; j < 4; j++) {
      const length = (2 + rand()*3) * sign;
      m.triangle([u,v,z],[u+length,v+rand()*3-1,z+j-2],[u+length*.5,v+1,z+j-2],
        j%2 ? '#82bd37' : '#296c41');
    }
  }
}

function crag(m, x, top, z, r, h, id, rand) {
  const rock = [
    ['#345775','#466d7a','#6e8490','#ab927e','#76a368'],
    ['#153f46','#276053','#568071','#8a9861','#91bd40'],
    ['#353657','#435574','#875b67','#b67967','#399885'],
  ][id];
  const n = 11;
  const profile = Array.from({length:n}, () => .77 + .35 * rand());
  let last;
  for (let j = 0; j < 6; j++) {
    const scale = [1.38,1.14,.88,.96,.75,.66][j];
    const ring = profile.map((k,i) => {
      const angle = i / n * TAU + j * .065;
      const radius = k * r * (scale + rand() * .13);
      const elevation = top - h * [1,.69,.28,.16,.045,0][j] - (j === 5 ? 0 : rand() * h * .075);
      return [x + Math.cos(angle)*radius, elevation, z + Math.sin(angle)*radius];
    });
    if (last) m.band(last, ring, rock[j-1]);
    last = ring;
  }
  m.fan([x,top+.24,z],last,rock[4]);
}

function viaduct(m, course, s, high) {
  const {x,y} = valleyCenter(course,s), z = -s;
  const beam = y + (high ? 34 : -24);
  for (let j = -7; j <= 7; j++) {
    const u = x + j*10, v = beam - j*j*.145;
    m.block(u,v,z,10.12,1.9,6,'#822f29');
    m.block(u,v+1,z,10.2,.3,6.2,'#f2ab4d');
    m.block(u,v+3,z+2.9,10.3,.48,.56,'#d04a2d');
    m.block(u,v+2,z+2.9,.6,3,.6,'#ec6132');
    if (Math.abs(j) >= 5 || !high && j%3===0) {
      m.block(u,v-78,z,4,156,5,'#544555');
      m.block(u,v-2,z,6,2,5.8,'#462536');
      m.block(u,v-3.1,z,5.7,.28,5.8,'#ea9440');
      m.block(u,v-12,z,4.5,1.6,5.4,'#853734');
      m.block(u,v-13,z,4.5,.35,5.4,'#ffb14c');
      for (const sign of [-1,1]) {
        m.rod([u,v-8,z+1.7],[u+sign*8,v-.6,z+1.7],.68,.56,'#8b3930',4);
      }
    }
    if (j%3!==0) {
      m.rod([u,v-1,z],[u,v-4,z],.09,.09,'#654131');
      m.oval(u,v-4,z,.79,1.36,.79,'#ff5524',7,1.4);
      m.block(u,v-5.12,z,.94,.24,.88,'#853734');
      m.block(u,v-5.93,z,.19,1.39,.19,'#ffb347');
    }
  }
  for (const side of [-1,1]) pagoda(m,x+side*52,beam-2,-s,7,3);
}

function runway(m, pad) {
  const { x,y,s } = pad;
  const z = -s - 28;
  m.block(x,y-4.65,z,36,6,86,'#2c3546');
  m.block(x,y-1.67,z,37,.42,86.3,'#f4b64f');
  m.block(x,y-1.2,z,36,.64,86,'#385464');
  for (let n = 0; n < 18; n++) {
    const v = -s + 12 - n * 4.6;
    m.block(x,y-.84,v,35.6,.09,4.46,n%2 ? '#415765' : '#455f6c');
    for (const sign of [-1,1]) {
      m.block(x + sign * PAD_WIDTH/2,y-.72,v,.42,.11,4.6,'#ffca4d',1.2);
      m.block(x + sign * 15.6,y-.7,v,1.5,.13,2.5,'#67ffef',1.3);
      if (n % 3 === 0) m.block(x + sign * 16,y+.28,v,.65,2,.65,'#fc9235');
    }
    if (n%2 === 0) m.block(x,y-.68,v,.57,.12,3,'#ffffdb',1);
  }
  for (const side of [-1,1]) {
    m.block(x + side*14,y+9,z-26,2.2,23,2.2,'#c03422');
    m.block(x + side*14,y+2,z-26,3.2,6,3.2,'#30354a');
    m.block(x+side*27,y-41,z-37,17,78,17,'#393459');
    pagoda(m,x+side*27,y-2,z-37,10,4);
  }
  m.block(x,y+15,z-26,34,1.5,1.7,'#b73b26');
  m.block(x,y+19,z-26,40,2.3,3,'#d74721');
  m.block(x,y+20.4,z-26,42,.6,4,'#fdb93c');
  m.block(x,y+18,z-24,5,6,.65,'#332536');
  m.oval(x,y+18,z-23.4,1.35,2,.6,'#ffe675',6,1.3);
}

export function makeLandscape(scene, course) {
  const id = course.id, base = course.base, rand = sequence(419 + id);
  const sections = [];
  for (let part = 0; part < 9; part++) {
    const m = new Sculpture();
    const start = part * 170 - 70;
    for (const side of [-1,1]) {
      for (let j = 0; j < 12; j++) {
        const s = start + rand() * 170, center = valleyCenter(course, s);
        const near = j < 4;
        const distance = near ? 68 + rand()*41 : 135 + rand()*245;
        const r = near ? 15+rand()*24 : 26+rand()*54;
        const x = center.x + side * distance, z = -s;
        const top = center.y + (near ? -37 + rand()*66 : rand()*172 - 21)
          - (id===2 ? 28 : 0) - (id===0 && !near ? 21 : 0);
        crag(m,x,top,z,r,top-base+155,id,rand);
        if (near) {
          if ((j+part+(side>0?1:0))%4 === 0) pagoda(m,x,top,z,7+rand()*5,3+part%3);
          for (let k = 0; k < (id===1 ? 13 : 5); k++) {
            const u = x + (rand()-.5)*r, v = z+(rand()-.5)*r;
            if (id === 1) bamboo(m,u,top,v,13+rand()*23,rand);
            else pine(m,u,top,v,5+rand()*10,rand,k%4===0);
          }
          if (j === 2 && id !== 2) {
            for (let strip=0; strip<5; strip++) {
              const u = x - side * (r*.75+strip*.5);
              m.quad([u,top,z],[u,top,z+3],[u-side*8,top-95,z+5],[u-side*9,top-95,z-1],
                strip%2 ? '#90ded8' : '#dcfbec',.94);
            }
          }
        }
      }
    }
    if (id !== 2) {
      for (let j = 0; j < 55; j++) {
        const x = (rand()-.5)*550, s = start + rand()*170;
        const y = base - 69 - rand()*27;
        m.oval(x,y,-s,25+rand()*53,11+rand()*19,26+rand()*30,
          id===0 ? '#fef2da' : '#97bf94',8);
      }
    } else {
      for (let j=0; j<140; j++) {
        const x = (rand()-.5)*375, z = -start-rand()*170;
        const length = 1+rand()*12;
        m.triangle([x,0.15,z],[x+length,.15,z],[x+length*.4,.15,z+.4+rand()*1.8],
          j%3 ? '#70dace' : '#fff0ac',1);
      }
    }
    sections.push({mesh:m.mesh(scene),start});
  }
  const m = new Sculpture();
  if (id===0) {
    viaduct(m,course,313,false);
    viaduct(m,course,745,false);
  }
  if (id===1) {
    viaduct(m,course,382,true);
    viaduct(m,course,668,false);
    // Dense bamboo stands below the elevated racing line.
    for (let j=0; j<140; j++) {
      const s = 90 + rand()*850, {x,y} = valleyCenter(course,s);
      const u = x + (j%2 ? 1 : -1)*(39+rand()*28);
      bamboo(m,u,y-58,-s,32+rand()*36,rand);
    }
  }
  if (id===2) {
    for (const s of [354,665,1120]) {
      for (const side of [-1,1]) {
        crag(m,side*47,base+47,-s,17,130,id,rand);
        pagoda(m,side*47,base+47,-s,9,4);
      }
    }
  }
  m.block(0,id===2 ? -1 : base-107,-640,1800,2,2200,id===2 ? '#1e9fae' : '#93bacc');
  runway(m,course.pad);
  m.mesh(scene);
  // Include the full width of an overhanging peak in front of the camera.
  return (s, fogEnd) => {
    for (const {mesh,start} of sections) {
      mesh.visible = start+320 >= s && start < s+fogEnd+140;
    }
  };
}
