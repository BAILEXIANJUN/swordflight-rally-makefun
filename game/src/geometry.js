import * as T from '../vendor/three.module.min.js';

export const TAU=Math.PI*2;
export function seedStream(seed){
  let n=seed|0;
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
}
const cache=new Map();
export function pigment(c){
  if(typeof c!=='string')return c;
  if(!cache.has(c))cache.set(c,new T.Color(c));
  return cache.get(c);
}
export function tint(base,glaze,w){return pigment(base).clone().lerp(pigment(glaze),w);}
export function tone(c,light){return pigment(c).clone().multiplyScalar(light);}
export function place(parent,x=0,y=0,z=0){
  const g=new T.Group();
  g.position.set(x,y,-z);parent.add(g);
  return g;
}
export function discard(tree) {
  const textures=new Set(),materials=new Set(),meshes=new Set();
  tree.traverse(o=>{
    if(o.geometry)meshes.add(o.geometry);
    if(o.material){
      materials.add(o.material);
      if(o.material.map)textures.add(o.material.map);
      for(const u of Object.values(o.material.uniforms||{}))if(u.value?.isTexture)textures.add(u.value);
    }
  });
  for(const set of [meshes,materials,textures])for(const o of set)o.dispose();
  tree.removeFromParent();
}

const lerpPoint=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rim=(x,y,z,a,b,n,angle)=>Array.from({length:n},(_,k)=>{
  const q=k*TAU/n+angle;return [x+a*Math.cos(q),y,z+b*Math.sin(q)];
});

// Each landscape tile, hull or moving limb is a single vertex-coloured mesh.
// Our chart uses north-positive coordinates. Negate Z only at the renderer.
export class Forge {
  constructor(filter=null){
    this.filter=filter;
    this.xyz=[];this.rgb=[];
  }
  face(a,b,c,paint,lux) {
    const filter=this.filter;
    let q=lux;
    if(q==null){
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
      const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      const m=1/(Math.sqrt(x*x+y*y+z*z)||1);
      q=.58+(.26*Math.abs(y)+.37*Math.abs(.62*x+.76*y-.4*z))*m;
    }
    const col=pigment(paint);
    const r=col.r*q*(filter?.r??1),g=col.g*(.97*q+.025)*(filter?.g??1),bl=col.b*(q*.83+.17)*(filter?.b??1);
    this.xyz.push(a[0],a[1],-a[2],b[0],b[1],-b[2],c[0],c[1],-c[2]);
    this.rgb.push(r,g,bl,r,g,bl,r,g,bl);
  }
  quad(a,b,c,d,f,lux){
    this.face(a,b,c,f,lux);this.face(a,c,d,f,lux);
  }
  plate(points,col,lux){
    for(let i=1;i<points.length-1;i++)this.face(points[0],points[i],points[i+1],col,lux);
  }
  box(x,y,z,w,h,d,c,lux){
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,lo=y-h/2,hi=y+h/2;
    const u=[[l,hi,b],[r,hi,b],[r,hi,f],[l,hi,f]],v=u.map(p=>[p[0],lo,p[2]]);
    this.plate(u,c,lux??1.18);this.plate(v,c,lux??.55);
    for(let i=0;i<4;i++)this.quad(u[i],u[(i+1)%4],v[(i+1)%4],v[i],c,lux??[.84,1.04,.78,.61][i]);
  }
  band(lo,hi,c,lux) {
    for(let i=0;i<lo.length;i++){
      const next=(i+1)%lo.length;
      this.quad(lo[i],lo[next],hi[next],hi[i],Array.isArray(c)?c[i%c.length]:c,lux);
    }
  }
  drum(x,y,z,r1,r2,h,c,N=9,stretch=1,angle=0) {
    const a=rim(x,y,z,r1,r1*stretch,N,angle),b=rim(x,y+h,z,r2,r2*stretch,N,angle);
    this.band(a,b,c);
    if(r2>0)this.plate(b,Array.isArray(c)?c[0]:c,1.17);
  }
  gem(x,y,z,rx,ry,rz,c,N=8,H=4,lux) {
    let a;
    for(let i=0;i<=H;i++){
      const t=(i/H-.5)*Math.PI,r=Math.cos(t);
      const b=rim(x,y+ry*Math.sin(t),z,rx*r,rz*r,N,(i%2)*.85/N);
      if(i)this.band(a,b,c,lux);
      a=b;
    }
  }
  rod(a,b,rad,c,N=5,r2=rad,lit) {
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const v=new T.Vector3(Math.abs(dir.y)>.95?1:0,Math.abs(dir.y)>.95?0:1,0).cross(dir).normalize();
    const w=new T.Vector3().crossVectors(dir,v);
    const loop=(p,r)=>Array.from({length:N},(_,i)=>{
      const a=TAU*i/N,d=Math.cos(a)*r,h=Math.sin(a)*r;
      return [p[0]+d*v.x+h*w.x,p[1]+d*v.y+h*w.y,p[2]+d*v.z+h*w.z];
    });
    const start=loop(a,rad),end=loop(b,r2);
    this.band(start,end,c,lit);
    if(rad)this.plate(start,c,lit);
    if(r2)this.plate(end,c,lit);
  }
  line(points,r,c,N=4,light) {
    for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,c,N,r,light);
  }
  ridge(points,depth,top,trim,lit) {
    const lower=points.map(([x,y,z])=>[x,y-depth,z]);
    this.plate(points,top,lit??1.08);this.band(lower,points,trim,lit);
    this.plate(lower,trim,.74);
  }
  ring(x,y,z,r,w,c,N=72,start=0,end=TAU,lux=1.25,axis='z') {
    const pt=(a,k)=>axis==='z'?[x+k*Math.sin(a),y+k*Math.cos(a),z]:[x+k*Math.sin(a),y,z+k*Math.cos(a)];
    for(let i=0;i<N;i++){
      const a=start+(end-start)*i/N,b=start+(end-start)*(i+1)/N;
      this.quad(pt(a,r),pt(a,r+w),pt(b,r+w),pt(b,r),c,lux);
    }
  }
  finish(group,options={}){
    if(!this.xyz.length)return null;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    geo.computeBoundingSphere();
    const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,...options});
    const obj=new T.Mesh(geo,m);
    if(group)group.add(obj);
    this.xyz.length=this.rgb.length=0;
    return obj;
  }
}

export function softTexture(core='rgba(255,255,255,1)',halo='rgba(255,255,255,.28)') {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const c=canvas.getContext('2d');
  const gradient=c.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,core);gradient.addColorStop(.27,halo);
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=gradient;c.fillRect(0,0,128,128);
  return new T.CanvasTexture(canvas);
}
export function glow(root,texture,color,size,x,y,z,opacity=.62){
  const s=new T.Sprite(new T.SpriteMaterial({map:texture,color,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity}));
  s.position.set(x,y,-z);s.scale.setScalar(size);root.add(s);return s;
}

// A tapering wake with a world-space history, independent of camera bank.
export function streamer(parent,max,paint,alpha=1,blend=false){
  const xyz=new T.BufferAttribute(new Float32Array(max*6),3).setUsage(T.DynamicDrawUsage);
  const rgba=[],faces=[];
  for(let i=0;i<max;i++){
    const v=i*2,u=i/(max-1),c=pigment(paint);
    for(let j=0;j<2;j++)rgba.push(c.r,c.g,c.b,alpha*(blend?1-u*u:1));
    if(i)faces.push(v-2,v-1,v,v,v-1,v+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',xyz);g.setIndex(faces);g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  const obj=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,
    depthWrite:!blend,blending:blend?T.AdditiveBlending:T.NormalBlending}));
  obj.frustumCulled=false;parent.add(obj);
  obj.setRibbon=(fn)=>{
    for(let i=0;i<max;i++){
      const [l,r]=fn(i/(max-1),i);
      xyz.setXYZ(i*2,l[0],l[1],-l[2]);xyz.setXYZ(i*2+1,r[0],r[1],-r[2]);
    }
    xyz.needsUpdate=true;
  };
  return obj;
}
