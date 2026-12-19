import * as T from '../vendor/three.module.min.js';
import { Sculpture, TAU } from './geometry.js';

const ink = '#101931', teal = '#075464', brass = '#cb7431', gold = '#ffce62';
const fire = '#46fff3', white = '#eeffff', red = '#e83226';

function forgeBlade(m) {
  // Bevels meet on the spine. A gold fuller runs from the point to the pommel.
  const stations = [[-5.9,0],[-3.6,.54],[-1,.72],[1,.71],[1.36,.43]];
  for (const sign of [-1,1]) {
    const edge = (fraction, y) => stations.map(([z,w]) => [sign*w*fraction,y*w,z]);
    for (const [a,h,b,k,c] of [
      [0,.18,.12,.18,brass],[.12,.18,.18,.16,fire],[.18,.15,.7,.08,teal],
      [.7,.08,.77,.06,gold],[.77,.06,1,0,white],[1,0,.65,-.22,'#336a89'],[.65,-.22,0,-.34,ink],
    ]) m.band(edge(a,h),edge(b,k),c,1,false);
    const p = (x,y,z) => [x*sign,y,z];
    // Three swept, overlapping primary feathers on each side of the guard.
    for (let j = 0; j < 3; j++) {
      const root = .46 + .48*j, tip = 3.22 - j * .37;
      const level = .55 - .08*j;
      const A=p(.28,0,root-1), B=p(1.48,.15,root-.24);
      const C=p(tip,level,root+.23), D=p(tip-.58,level-.12,root+.59);
      const E=p(.59,-.08,root+.16), F=p(1.57,.07,root+.14);
      m.triangle(A,B,F,'#177587',1);
      m.triangle(B,C,F,'#286d80',1);
      m.quad(F,C,D,E,'#092a44',1);
      m.triangle(A,F,E,ink,1);
      m.rod(A,B,.08,.06,brass,5);
      m.rod(B,C,.06,.022,gold,5,1.1);
      m.rod(C,D,.02,.052,gold,5,1);
      m.rod(E,D,.077,.036,brass,5);
      m.rod(F,p(tip-.11,level,root+.27),.052,.012,fire,5,1.4);
    }
    const x = sign*1.36;
    m.rod([x,0,-.63],[x,0,1.68],.13,.37,ink,8);
    for (let k=0; k<4; k++) m.rod([x,0,.44+k*.34],[x,0,.55+k*.34],.27+.046*k,.28+.046*k,gold,8);
    m.arc(x,0,1.72,.37,.08,brass);
    m.arc(x,0,1.74,.31,.07,fire);
    m.arc(x,0,1.75,.21,.09,teal);
    m.oval(x,0,1.76,.18,.18,.16,white,8,1.4);
    for (let k=0;k<8;k++) {
      const t=TAU*k/8;
      m.oval(x+.4*Math.cos(t),.4*Math.sin(t),1.77,.046,.046,.04,fire,4,1.4);
    }
    m.rod(p(.35,.12,.6),p(.76,.1,1.37),.17,.09,gold,5);
  }
  m.rod([0,0,1.1],[0,0,2.85],.21,.14,ink,8);
  for (let i=0;i<7;i++) m.rod([0,0,1.5+i*.21],[0,0,1.57+i*.21],.18,.18,brass,8);
  m.oval(0,0,2.88,.24,.21,.39,gold,6);
  m.oval(0,.09,3,.13,.13,.27,fire,6,1.3);
}

function spiritCompass(parent) {
  const gauge = new Sculpture();
  gauge.rod([0,0,-.18],[0,0,0],.43,.5,ink,16);
  gauge.arc(0,0,.01,.46,.075,gold);
  gauge.arc(0,0,.016,.35,.036,fire);
  gauge.arc(0,0,.021,.19,.026,fire);
  for (let i=0; i<24;i++) {
    const t=i*TAU/24;
    gauge.arc(0,0,.022,i%3?.39:.32,i%3?.03:.16,i%3?white:gold,t,.048,2);
  }
  const compass = gauge.mesh(parent);
  compass.position.set(0,.16,1.62);
  compass.rotation.x = -0.79;
  const needle = new Sculpture();
  needle.triangle([-.073,0,.033],[0,.32,.033],[.073,0,.033],white,1.4);
  needle.triangle([-.073,0,.033],[0,-.28,.033],[.073,0,.033],red,1);
  return needle.mesh(compass);
}

function swordswoman(m) {
  const silk = '#fff0cf', shadow = '#89c3ca', hair = '#15152a';
  // Braced stance, wide sleeves, flared robe and two split skirts.
  for (const s of [-1,1]) {
    const ankle = [.26*s,.2,.32*s-.28];
    m.rod(ankle,[.13*s,.98,-.3],.092,.16,ink);
    m.block(ankle[0],.15,ankle[2]-.05,.21,.14,.39,ink);
    m.rod([.12*s,1.4,-.29],[.55*s,1.24,-.21],.16,.24,silk,7);
    m.rod([.53*s,1.25,-.21],[.82*s,1.13,-.48],.19,.125,teal,6);
    m.rod([.72*s,1.18,-.39],[.78*s,1.15,-.45],.15,.145,gold,6);
    m.oval(s*.84,1.13,-.51,.102,.083,.14,'#f8b180',6);
    m.triangle([.17*s,1.32,-.22],[.56*s,1.4,-.11],[.69*s,.79,.44],silk,1);
    m.triangle([.17*s,1.32,-.22],[.69*s,.79,.44],[.26*s,1,.16],shadow,1);
    m.rod([.56*s,1.4,-.11],[.69*s,.79,.44],.027,.032,gold,4);
    m.quad([.05*s,1,-.13],[.22*s,1,-.2],[.52*s,.43,.72],[.09*s,.38,.64],silk,1.06);
    m.rod([.05*s,.94,.01],[.48*s,.42,.74],.028,.042,teal,4);
  }
  m.rod([0,.62,-.21],[0,1.01,-.23],.43,.22,teal,9);
  m.rod([0,.9,-.23],[0,1.49,-.3],.21,.325,silk,8);
  m.rod([0,.92,-.23],[0,1.11,-.25],.256,.263,red,9);
  m.rod([0,1.01,-.23],[0,1.06,-.23],.274,.274,gold,9);
  m.rod([0,1.46,-.29],[0,1.64,-.29],.16,.135,'#efa074',7);
  m.oval(0,1.76,-.28,.228,.25,.22,hair,9);
  m.oval(0,1.98,-.235,.113,.157,.12,hair);
  m.rod([-.22,1.97,-.18],[.22,2.02,-.18],.018,.026,gold,5,1.2);
  m.rod([0,1.913,-.216],[0,1.967,-.216],.131,.14,red,8);
  m.oval(0,1.53,-.26,.27,.095,.255,red);
}

function streamers(parent) {
  const stream = new T.Group();
  parent.add(stream);
  const mesh = new Sculpture();
  const tail = [[0,1.88,-.14],[-.05,1.65,.22],[.09,1.43,.47],[.16,1.2,.71],[-.02,1.12,1.1]];
  for (let i=0;i<4;i++) mesh.rod(tail[i],tail[i+1],.115-.016*i,i===3?0:.11-.015*i,ink,6);
  for (const s of [-1,1]) {
    const fold = [[0,1.53,0],[.34,1.51,.34],[.6,1.38,.55],[.97,1.36,.86],[1.31,1.44,1.09],[1.83,1.32,1.42]];
    const rim = k => fold.map(([x,y,z],i)=>[s*x*(s<0?.74:1), y + k*(5-i)*.022 + (s<0?-.105*i:0), z]);
    mesh.band(rim(-1),rim(1),'#ff3520',1,false);
    mesh.band(rim(-1.25),rim(-1),gold,1,false);
  }
  mesh.mesh(stream);
  return stream;
}

export function makeSword(scene) {
  const body = new T.Group();
  scene.add(body);
  const blade = new Sculpture();
  forgeBlade(blade);
  swordswoman(blade);
  blade.mesh(body);
  const needle = spiritCompass(body);
  const scarf = streamers(body);
  const jets = new Sculpture();
  for (const x of [-1.36,1.36]) {
    jets.rod([x,0,0],[x,0,3.1],.24,.015,'#0de7ef',8,1.28);
    jets.rod([x,.12,0],[x,.05,2.23],.145,0,white,8,1.5);
    jets.rod([x,0,0],[x,0,4.2],.38,.04,'#157ad9',8,.62);
  }
  const exhaust = jets.mesh(body,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  exhaust.position.z=1.76;
  return (p, t, parked) => {
    body.position.set(p.x,p.y+Math.sin(t*3.7)*.038,-p.s);
    body.rotation.set(p.pitch,-p.vx*.009,p.bank,'YXZ');
    needle.rotation.z = p.heading*Math.PI/180;
    scarf.rotation.y = Math.sin(t*6)*.12 + p.bank*.35;
    scarf.rotation.x = Math.cos(t*9)*.038;
    exhaust.scale.z = (parked?.19:p.speed/24) * (.95+.07*Math.sin(t*44));
    exhaust.material.opacity = parked?.5:.97;
  };
}
