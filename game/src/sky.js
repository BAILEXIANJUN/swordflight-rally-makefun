import * as T from '../vendor/three.module.min.js';
import { Sculpture, sequence } from './geometry.js';

const skies = [
  ['#176c9f', '#72c6e1', '#fff0c8', '#f8d5ac'],
  ['#137c91', '#91cfb6', '#ffedb1', '#afd2b6'],
  ['#41679c', '#ed8c77', '#ffd592', '#ffbb8d'],
];

export function makeSky(scene, course) {
  const [zenith, mid, edge, fog] = skies[course.id].map(c => new T.Color(c));
  scene.fog = new T.Fog(fog, course.id === 1 ? 22 : 45, course.id === 1 ? 395 : 605);
  const sky = new T.Mesh(new T.SphereGeometry(1100, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {
      topColor: {value:zenith}, midColor:{value:mid}, rimColor:{value:edge},
      sunAt: {value:new T.Vector3(course.id === 2 ? -.085 : .066, course.id === 2 ? .086 : .205, -1).normalize()},
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 topColor,midColor,rimColor,sunAt;
      void main(){
        vec3 d=normalize(ray);
        float h=d.y;
        vec3 c=mix(rimColor,midColor,smoothstep(-.09,.21,h));
        c=mix(c,topColor,smoothstep(.12,.52,h));
        float a=distance(d,sunAt);
        c=mix(c,vec3(1.,.68,.29),.6*exp(-a*5.));
        c+=vec3(.9,.56,.24)*exp(-a*12.);
        c=mix(c,vec3(1.,1.,.82),1.-smoothstep(.055,.058,a));
        float wave=.03*sin(d.x*11.+h*6.)+.013*sin(d.x*27.-h*4.);
        float brush=sin(85.*(h+.2*wave))+.45*cos(144.*h+7.*d.x+wave);
        c=mix(c,vec3(1.,.945,.77),.20*smoothstep(1.,1.5,brush)*smoothstep(.08,.27,h));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  const random = sequence(117);
  const far = new Sculpture();
  for (let i = 0; i < 65; i++) {
    const x = (random() - 0.5) * 1200, y = 30 + random() * 153;
    const w = 12 + random() * 59;
    const tint = i % 3 ? '#fff1cd' : '#fffbde';
    for (let j = 0; j < 4; j++) {
      far.oval(x + (j - 2) * w * 0.55, y + j * 0.7, -620, w * (0.45 + 0.4 * random()),
        0.65 + random() * (j === 2 ? 7 : 2), 3, tint, 7, 1);
    }
  }
  far.mesh(sky, { fog: false, transparent: true, opacity: 0.56, depthWrite: false });
  return sky;
}
