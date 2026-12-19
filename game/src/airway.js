import * as T from '../vendor/three.module.min.js';
import { Sculpture, TAU } from './geometry.js';
import { openings, RADIUS } from './checkpoints.js';

function halo(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tint = kind === 'gale' ? '255,156,16' : kind === 'calm' ? '0,255,228' : '255,213,90';
  const gradient = ctx.createRadialGradient(128,128,0,128,128,128);
  for (const [offset,opacity] of [[0,0],[.52,.03],[.616,.18],[.65,.94],[.675,.97],[.72,.4],[.8,.08],[1,0]]) {
    gradient.addColorStop(offset,'rgba('+tint+','+opacity+')');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,256,256);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
}

function makeRing(kind) {
  const root = new T.Group(), m = new Sculpture();
  const r = RADIUS, calm = kind === 'calm', gold = kind === 'gale';
  const glow = calm ? '#1affed' : gold ? '#ffb010' : '#ffde65';
  const rim = calm ? '#0b6574' : '#8b4022';
  const outer = calm ? '#113d52' : '#552531';
  const position = (angle,radius,z) => [Math.cos(angle)*radius,Math.sin(angle)*radius,z];
  const circle = (radius,z) => Array.from({length:96},(_,j)=>position(j*TAU/96,radius,z));
  m.band(circle(r,-.63),circle(r,.56),glow,1.15);
  m.band(circle(r+1.09,.56),circle(r+1.09,-.63),rim);
  m.arc(0,0,.57,r+.5,1.04,outer,0,TAU,96);
  m.arc(0,0,.61,r+.87,.19,'#f4b44f',0,TAU,96);
  m.arc(0,0,.65,r+.14,.54,glow,0,TAU,96);
  m.arc(0,0,.67,r-.05,.17,'#ffffdc',0,TAU,96);
  m.arc(0,0,.04,r-.68,.09,glow,0,TAU,96);
  for (let i=0;i<12;i++) {
    const t = i*TAU/12, major = i%3===0;
    m.arc(0,0,.71,r+.57,.12,glow,t+.07,TAU/12-.14,14);
    m.arc(0,0,.11,r+1.47,.12,glow,t+.05,TAU/12-.10,14);
    const k = major ? 1.45 : .69;
    const diamond = (size,z,color) => {
      const left=position(t-.065*size,r+.76,z), right=position(t+.065*size,r+.76,z);
      const tip=position(t,r+1+1.75*size,z), tail=position(t,r+.76-1.3*size,z);
      m.quad(left,tip,right,tail,color,1);
    };
    diamond(k,.82,'#ffcb62');
    diamond(k*.74,.86,outer);
    diamond(k*.48,.89,glow);
    if (major) {
      for (const side of [-1,1]) {
        m.triangle(position(t+side*.056,r+1,.7),position(t+side*.19,r+1.75,.61),
          position(t+side*.092,r+1.8,.6),'#ffd574',1);
      }
    }
  }
  m.mesh(root);
  const aura = new T.Mesh(new T.PlaneGeometry(33.35,33.35),halo(kind));
  aura.position.z = .52;
  root.add(aura);
  const sparks = new Sculpture();
  for (let j=0; j<36; j++) {
    const t = TAU*j/36, radius = r - (j%3===0?1.13:.7);
    sparks.arc(0,0,.2,radius,.16,glow,t,.024,3);
    if (j%3===0) sparks.arc(0,0,.24,radius-.03,.12,'#ffffff',t,.104,4);
  }
  sparks.mesh(root);
  return root;
}

export function makeAirway(scene, course) {
  const models = {};
  const gates = course.gates.map(node => openings(node).map(o => {
    models[o.kind] ??= makeRing(o.kind);
    const gate = models[o.kind].clone();
    gate.position.set(o.x,o.y,-o.s);
    scene.add(gate);
    return gate;
  }));
  return (run,t) => {
    gates.forEach((pair,i) => pair.forEach(gate => {
      const d = i-run.next;
      // Keep a crossed hoop in view until the chase camera has flown through.
      gate.visible = d <= 2 && (d >= 0 || (d === -1 && run.log.flight.s + gate.position.z < 11));
      if (!gate.visible) return;
      gate.children[2].rotation.z = t * .47;
      gate.children[1].visible = d===0;
    }));
  };
}
