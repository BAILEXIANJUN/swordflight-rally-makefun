import * as T from '../vendor/three.module.min.js';
import { makeSky } from './sky.js';
import { makeLandscape } from './terrain.js';
import { makeAirway } from './airway.js';
import { makeSword } from './sword.js';
import { disposeTree, sequence } from './geometry.js';

function slipstream(scene) {
  const rand=sequence(847), positions = new Float32Array(96 * 6);
  const motes = Array.from({length:96}, () => [
    (rand()>.5 ? 1 : -1)*(2.6+rand()*21), rand()*16-6, rand()*65,
  ]);
  const geometry = new T.BufferGeometry();
  const attribute = new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',attribute);
  const material = new T.LineBasicMaterial({color:0xfff6c2,transparent:true,depthWrite:false});
  const trails = new T.LineSegments(geometry,material);
  trails.frustumCulled = false;
  scene.add(trails);
  return (run,t) => {
    const p = run.log.flight;
    const last=run.log.events.at(-1);
    const restoring = last.type==='calm' && run.log.ticks-last.at < 205;
    material.color.set(restoring ? '#61fff6' : '#fffae0');
    material.opacity = run.wind.boost || restoring ? .78 : .38;
    trails.position.set(p.x,p.y,-p.s);
    motes.forEach(([x,y,offset],i) => {
      const z=(p.s + offset + t * 2) % 65 - 59;
      const len=run.wind.boost ? 5 : restoring ? 2 : .42;
      const r=restoring ? .32 : 1;
      attribute.setXYZ(i*2,x*r,y*r,z);
      attribute.setXYZ(i*2+1,x*r-run.wind.side*len/36,y*r+.028,z+len);
    });
    attribute.needsUpdate=true;
  };
}

export class ChaseCamera {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.camera = new T.PerspectiveCamera(58,1,.18,1500);
    this.scene = new T.Scene();
    this.sword = makeSword(this.scene);
    this.trails = slipstream(this.scene);
    this.resolution = 1;
    this.samples = 0;
    this.elapsed = 0;
    this.resize();
  }

  resize() {
    const {renderer,camera} = this;
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,1920/w,1080/h)*this.resolution);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
  }

  // Only the world changes resolution. Labels and flight geometry stay fixed.
  budget(dt) {
    if (dt<=0) return;
    this.elapsed+=dt;
    if (++this.samples<30) return;
    const average = this.elapsed / this.samples;
    this.elapsed=this.samples=0;
    let target=this.resolution;
    if (average > .034) target=Math.max(.55,this.resolution-.15);
    if (average < .019) target=Math.min(1,this.resolution+.05);
    if (target!==this.resolution) {
      this.resolution=target;
      this.resize();
    }
  }

  setCourse(course) {
    if (this.course === course) return;
    if (this.land) disposeTree(this.land);
    if (this.sky) disposeTree(this.sky);
    this.land = new T.Group();
    this.scene.add(this.land);
    this.course = course;
    this.sky = makeSky(this.scene,course);
    this.cull = makeLandscape(this.land,course);
    this.rings = makeAirway(this.land,course);
  }

  project({x,y,s}) {
    const p = new T.Vector3(x,y,-s).project(this.camera);
    return { x: (1+p.x)*innerWidth/2, y: (1-p.y)*innerHeight/2 };
  }

  draw(run, time, title) {
    const {camera} = this, {flight:p,course} = run.log;
    this.setCourse(course);
    this.cull(p.s,this.scene.fog.far);
    const parked = run.status !== 'flying' && run.log.mode !== 'wind';
    this.sword(p,time,parked);
    this.rings(run,time);
    this.trails(run,time);
    const yaw = title ? -.55 : -p.vx * .004;
    const back = title ? 7.2 : 10.2;
    camera.position.set(p.x+Math.sin(yaw)*back,p.y+(title?3.5:4.53),-p.s+Math.cos(yaw)*back);
    camera.rotation.set(title?-.242:-.145+p.pitch*.20,yaw,title?-.045:p.bank*.083,'YXZ');
    camera.fov = 58 + Math.max(0,p.speed-24)*.37;
    const offset = title ? -.20 : parked ? .125 : 0;
    camera.setViewOffset(innerWidth,innerHeight,offset*innerWidth,0,innerWidth,innerHeight);
    this.sky.position.copy(camera.position);
    this.renderer.render(this.scene,camera);
  }
}
