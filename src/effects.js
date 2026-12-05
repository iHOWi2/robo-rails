import * as THREE from 'three';
import { bendMat } from './bend.js';
import { glowTexture } from './textures.js';

const _c = new THREE.Color();

export class Particles {
  constructor(scene, max = 300) {
    this.max = max; this.i = 0;
    this.pos = new Float32Array(max * 3).fill(-999);
    this.col = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const m = bendMat(new THREE.PointsMaterial({
      size: 0.42, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  burst(x, y, z, color, count = 6, spread = 3, up = 2.5) {
    _c.set(color);
    for (let n = 0; n < count; n++) {
      const i = this.i; this.i = (this.i + 1) % this.max;
      const o = i * 3;
      this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z;
      this.vel[o] = (Math.random() - 0.5) * spread;
      this.vel[o + 1] = up + (Math.random() - 0.3) * spread;
      this.vel[o + 2] = (Math.random() - 0.5) * spread;
      this.col[o] = _c.r; this.col[o + 1] = _c.g; this.col[o + 2] = _c.b;
      this.life[i] = 0.35 + Math.random() * 0.35;
    }
  }

  update(dt, carryZ = 0) {
    const { pos, vel, life, col } = this;
    for (let i = 0; i < this.max; i++) {
      if (life[i] <= 0) continue;
      const o = i * 3;
      life[i] -= dt;
      if (life[i] <= 0) { pos[o + 1] = -999; continue; }
      vel[o + 1] -= 9 * dt;
      pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += (vel[o + 2] + carryZ) * dt;
      const f = 1 - 2.2 * dt;
      col[o] *= f; col[o + 1] *= f; col[o + 2] *= f;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
