import * as T from '../vendor/three.module.min.js';

export const TAU = 2 * Math.PI;
export function sequence(seed) {
  let state = seed;
  return () => {
    state = Math.imul(state, 1664525) + 1013904223 >>> 0;
    return state / 4294967296;
  };
}

// Static sculptures share a single draw call. Bake directional facet light at
// authoring time so hundreds of trees and temple eaves need no shadow passes.
const a = new T.Vector3(), b = new T.Vector3(), normal = new T.Vector3();
const sun = new T.Vector3(0.67, 0.81, -0.38).normalize();
const pigments = new Map();
function pigment(hex) {
  if (!pigments.has(hex)) pigments.set(hex, new T.Color(hex));
  return pigments.get(hex);
}

export class Sculpture {
  constructor() {
    this.points = [];
    this.colors = [];
  }
  triangle(u, v, w, color, light = null) {
    if (light === null) {
      a.set(v[0] - u[0], v[1] - u[1], v[2] - u[2]);
      b.set(w[0] - u[0], w[1] - u[1], w[2] - u[2]);
      normal.crossVectors(a, b).normalize();
      light = 0.77 + normal.dot(sun) * 0.46 + normal.y * 0.09;
    }
    const c = pigment(color);
    const red = light * c.r, green = light * c.g, blue = (light * 0.76 + 0.24) * c.b;
    this.points.push(...u, ...v, ...w);
    for (let j = 0; j < 3; j++) this.colors.push(red, green, blue);
  }
  quad(u, v, w, t, color, light = null) {
    this.triangle(u, v, w, color, light);
    this.triangle(u, w, t, color, light);
  }
  band(lower, upper, color, light = null, close = true) {
    for (let i = 0; i < lower.length - (close ? 0 : 1); i++) {
      const n = (i + 1) % lower.length;
      this.quad(lower[i], upper[i], upper[n], lower[n], color, light);
    }
  }
  fan(center, rim, color, light = null) {
    rim.forEach((v, i) => this.triangle(center, rim[(i + 1) % rim.length], v, color, light));
  }
  block(x, y, z, w, h, d, color, glow) {
    const corners = dy => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k]) =>
      [x + i * w / 2, y + dy * h / 2, z + k * d / 2]);
    const bottom = corners(-1), top = corners(1);
    this.band(bottom, top, color, glow);
    this.quad(...top.reverse(), color, glow);
    this.quad(...bottom, color, glow);
  }
  oval(x, y, z, w, h, d, color, n = 7, glow) {
    const rings = [-0.46, 0.42].map((l, index) => Array.from({length:n}, (_, i) => {
      const t = (i + index * 0.34) / n * TAU;
      return [x + w * Math.cos(t) * 0.92, y + h * l, z + d * Math.sin(t) * 0.92];
    }));
    this.fan([x, y + h, z], rings[1], color, glow);
    this.band(...rings, color, glow);
    this.fan([x, y - h, z], rings[0].reverse(), color, glow);
  }
  rod(from, to, width, endWidth, color, n = 6, glow) {
    const origin = new T.Vector3(...from);
    const direction = new T.Vector3(...to).sub(origin).normalize();
    const u = new T.Vector3(0, 1, 0);
    if (Math.abs(direction.y) > 0.93) u.set(0, 0, 1);
    u.cross(direction).normalize();
    const v = u.clone().cross(direction);
    const ring = (p, r) => Array.from({length:n}, (_, i) => {
      const angle = i * TAU / n;
      const dx = r * Math.cos(angle), dz = r * Math.sin(angle);
      return [p[0]+dx*u.x+dz*v.x, p[1]+dx*u.y+dz*v.y, p[2]+dx*u.z+dz*v.z];
    });
    const lo = ring(from, width), hi = ring(to, endWidth);
    this.band(lo, hi, color, glow);
    if (width) this.fan(from, lo.reverse(), color, glow);
    if (endWidth) this.fan(to, hi, color, glow);
  }
  arc(x, y, z, radius, width, color, start = 0, length = TAU, n = 64) {
    const edge = r => Array.from({length:n+1}, (_, i) => {
      const t = start + length * i / n;
      return [x + r * Math.cos(t), y + r * Math.sin(t), z];
    });
    this.band(edge(radius - width / 2), edge(radius + width / 2), color, 1, false);
  }
  mesh(parent, options = {}) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    const object = new T.Mesh(geometry,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, ...options }));
    parent.add(object);
    return object;
  }
}

export function disposeTree(root) {
  const materials = new Set(), shapes = new Set(), maps = new Set();
  root.traverse(item => {
    if (item.geometry) shapes.add(item.geometry);
    if (item.material) {
      materials.add(item.material);
      if (item.material.map) maps.add(item.material.map);
    }
  });
  [...materials, ...shapes, ...maps].forEach(resource => resource.dispose());
  root.removeFromParent();
}
