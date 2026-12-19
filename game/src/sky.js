import * as T from '../vendor/three.module.min.js';
import {seedStream} from './geometry.js';

const hours={
  morning:['#226d97','#68c9e3','#ffefcf','#fff5dd','#8db9d1','#bddbdd','#0c8187','#3fcebe',.295,.212],
  aqua:['#1e568b','#71ccf6','#ffe9c8','#fff6e8','#8ca6d0','#abd9ed','#116b9c','#55e9d9',-.31,.26],
  bamboo:['#236284','#83d9cf','#ffebc8','#fff9e0','#a5bab6','#b5d6bb','#146775','#33a483',-.17,.29],
  sunset:['#283c77','#ed7772','#ffcc79','#ffdf92','#bb5260','#f9aa78','#5b405d','#da886d',-.25,.138],
  embers:['#241949','#bb3841','#ffb54f','#ffc780','#79283a','#e88b58','#3a334e','#cd8253',.33,.177],
  moon:['#0b1139','#264580','#c5c2e8','#7995ca','#3c4a8b','#475f91','#112654','#245e89',-.25,.224],
  storm:['#08112b','#47557b','#efb9bb','#96abce','#2c345c','#6a7496','#0c2646','#41678e',.34,.124],
  snow:['#243557','#5089b0','#efffff','#f7fffd','#748db4','#b6dbf5','#234675','#8bc1cd',.18,.23],
  dusk:['#241643','#6266c6','#ffa29b','#fbb3bc','#5b4885','#a1779b','#33255e','#8576ad',.21,.168]
};
export function climate(course) {
  const [high,sky,haze,shine,shade,fog,deep,water,sx,sy]=hours[course.sky];
  const night=course.sky==='moon',storm=course.sky==='storm',snow=course.sky==='snow';
  const filter={moon:[.26,.38,.71],storm:[.42,.48,.72],embers:[1.3,.62,.43],
    sunset:[1.26,.76,.55],dusk:[.82,.57,.93],snow:[.78,.91,1.17]}[course.sky];
  return {high,sky,haze,shine,shade,fog,deep,water,sx,sy,night,storm,snow,
    sun:new T.Vector3(sx,sy,-1).normalize(),tint:new T.Color(...(filter||[1.05,.99,.97])),
    mist:night?670:storm?570:842};
}

// Seamless scalar value noise, shared between the sea and cloud painter.
function noiseMap(){
  const n=256,seed=seedStream(8462);
  const pixels=new Uint8Array(n*n*4);
  for(let i=0;i<pixels.length;i+=4){
    pixels[i]=seed()*256;pixels[i+1]=seed()*256;pixels[i+2]=seed()*256;pixels[i+3]=255;
  }
  const texture=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipMapLinearFilter;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

const atmosphere=`
uniform vec3 high,sky,haze,shine,shade,sun,fogInk,water,deep;
uniform float phase,storm,night,flash;
uniform sampler2D grain;
float noise2d(vec2 q){return texture2D(grain,(q+.5)/256.).x;}
float fbm(vec2 p){
  vec2 x=p*.76;
  float h=.52*noise2d(x);
  x=mat2(1.65,1.22,-1.22,1.65)*x+6.25;
  h+=.25*noise2d(x);
  x=x*2.11+4.;
  h+=.125*noise2d(x);
  h+=.063*noise2d(2.2*x);
  return h+.04*noise2d(4.5*x);
}
vec3 heavens(vec3 d){
  float a=distance(d,sun);
  float h=d.y;
  vec3 c=mix(haze,sky,smoothstep(-.04,.33,h));
  c=mix(c,high,smoothstep(.17,.76,h));
  float band=smoothstep(.06,.95,h)*night;
  vec2 stars=vec2(atan(d.z,d.x),asin(clamp(h,-1.,1.)))*176.;
  float da=max(0.,1.-length(fract(stars)-.5)*3.8);
  c+=vec3(.64,.86,1.)*band*da*step(.961,noise2d(floor(stars)));
  float halo=exp(-a*5.25);
  c=mix(c,shine,.65*halo);
  c+=vec3(1.,.55,.19)*.24*exp(-a*3.3)*(1.-night)*(1.-storm);
  vec2 q=d.xz/(.09+max(.001,h))*2.28;
  q.x+=phase*.012;
  q.y+=.24*sin(q.x*1.8)+.55*sin(q.x*.48);
  float n=fbm(q*1.12+vec2(24.2,17.8));
  float cloud=smoothstep(.487-storm*.14,.547-storm*.15,n+.13*halo);
  float light=smoothstep(.1,.45,fbm(q*1.12+vec2(24.2,17.47))-.29);
  vec3 top=mix(shine,shade,.81*light+.16*storm);
  top=mix(top,shine,.45*halo);
  float stripe=fbm(vec2(d.x*5.+d.z*7.+phase*.025,h*82.+d.x*2.7));
  float wisp=smoothstep(.56,.8,stripe)*smoothstep(.0,.16,h);
  c=mix(c,shine,.43*wisp);
  c=mix(c,top,cloud*smoothstep(.005,.13,h)*.82);
  float radius=mix(.056,.061,night);
  vec3 body=mix(vec3(1.14,1.03,.74),vec3(.94,.98,1.1),night);
  float rim=1.-smoothstep(radius-.002,radius+.0006,a);
  c+=body*(.52*exp(-a*16.)+.075*exp(-abs(a-radius)*120.))*(1.-storm);
  c=mix(c,body,rim*(1.-storm));
  float horizon=1.-smoothstep(-.18,.032,h);
  c=mix(c,fogInk,horizon*.95);
  return c+flash*vec3(.54,.72,1.)*(.2+cloud*.7);
}
`;
const rays=`
  varying vec3 pos;
  void main(){
    pos=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
export function setHorizon(scene,day) {
  scene.fog=new T.FogExp2(day.fog,1.32/day.mist);
  const uniforms={};
  for(const k of ['high','sky','haze','shine','shade','water','deep'])uniforms[k]={value:new T.Color(day[k])};
  Object.assign(uniforms,{
    fogInk:{value:new T.Color(day.fog)},sun:{value:day.sun},grain:{value:noiseMap()},
    phase:{value:0},storm:{value:+day.storm},night:{value:+day.night},flash:{value:0}
  });
  const dome=new T.Mesh(new T.SphereGeometry(1940,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,vertexShader:rays,
    fragmentShader:atmosphere+`
    varying vec3 pos;
    void main(){
      vec3 d=normalize(pos);
      gl_FragColor=vec4(heavens(d),1.);
      #include <colorspace_fragment>
    }`
  }));
  dome.renderOrder=-30;
  scene.add(dome);
  const ocean=new T.Mesh(new T.PlaneGeometry(3800,3800),new T.ShaderMaterial({
    uniforms:{...uniforms,mirror:{value:null},reflection:{value:new T.Matrix4()},reflected:{value:0}},
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 p;
      uniform sampler2D mirror;
      uniform mat4 reflection;
      uniform float reflected;
      void main(){
        vec3 v=normalize(cameraPosition-p);
        float dist=length(cameraPosition-p);
        vec2 uv=p.xz;
        float rip=noise2d(uv*vec2(.16,.67)+phase*vec2(.5,.88));
        float w1=fbm(uv*vec2(.07,.3)+vec2(0.,phase*.6));
        float w2=noise2d(uv*.062+vec2(phase*.22,0.));
        vec2 bump=(vec2(w1,rip)-.5)*.43*(1.+storm*.65);
        vec3 norm=normalize(vec3(bump.x*.64,1.,bump.y*.65));
        vec3 r=reflect(-v,norm);
        vec3 reflectionColor=mix(haze,sky,smoothstep(.0,.72,r.y));
        if(reflected>.5) {
          vec4 f=reflection*vec4(p,1.);
          vec2 mp=(f.xy/f.w)*.5+.5;
          reflectionColor=texture2D(mirror,clamp(mp+bump*.057,.0,1.)).rgb;
        }
        float f=pow(1.-abs(v.y),2.1);
        vec3 pigment=mix(deep,water,smoothstep(.06,.95,w2*.37+w1*.48+v.y*.56));
        vec3 c=mix(pigment,reflectionColor,.17+f*.6);
        float glint=pow(max(0.,dot(r,sun)),220.)*(1.05-.92*storm);
        c+=glint*shine*1.14;
        c+=vec3(.73,.96,1.)*smoothstep(.72,.775,w1+.036*sin(rip*17.))*.46;
        c=mix(c,fogInk,smoothstep(323.,910.,dist));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  ocean.rotation.x=-Math.PI/2;ocean.renderOrder=-2;scene.add(ocean);
  const reflectionCamera=new T.PerspectiveCamera();
  const texture=new T.WebGLRenderTarget(512,280,{depthBuffer:true,generateMipmaps:false});
  let last=-1e8;
  return {
    ocean,dome,texture,
    update(camera,t,flash=0){
      uniforms.phase.value=t;uniforms.flash.value=flash;
      dome.position.copy(camera.position);
      ocean.position.set(camera.position.x,0,camera.position.z);
    },
    reflect(renderer,camera,t,enabled){
      const u=ocean.material.uniforms;
      if(!enabled){u.reflected.value=0;return;}
      if(u.reflected.value && t>last && t-last<.065)return;
      last=t;
      const cam=reflectionCamera;
      cam.copy(camera);
      cam.position.y*=-1;
      const look=camera.getWorldDirection(new T.Vector3());
      look.y*=-1;
      cam.up.set(0,-1,0).applyQuaternion(camera.quaternion);cam.up.y*=-1;
      cam.lookAt(look.add(cam.position));cam.updateMatrixWorld();
      u.reflection.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      u.mirror.value=texture.texture;u.reflected.value=1;
      ocean.visible=false;dome.position.copy(cam.position);
      renderer.setRenderTarget(texture);
      renderer.render(scene,cam);
      renderer.setRenderTarget(null);
      dome.position.copy(camera.position);ocean.visible=true;
    }
  };
}
