import * as THREE from 'three';
import { CELL, TRAIN_H, TRAIN_W, RAMP_L, ROCKET_Y, POWERUPS, laneX } from './config.js';
import { bendMat } from './bend.js';
import { box, merge, colorize } from './geo.js';
import { iconCanvas, glowTexture } from './textures.js';

const MAX_COINS = 360;
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const TRAIN_COLORS = [
  ['#e8463a', '#ffffff'], ['#2e7dd7', '#ffd23f'], ['#2fb36d', '#ffffff'],
  ['#f2a922', '#2b2f3a'], ['#8d5bd6', '#ffffff'], ['#e9ecef', '#e8463a'],
];

function carGeo(body, stripe) {
  const W = TRAIN_W, L = CELL - 0.5, zc = -L / 2, p = [];
  p.push(box(W - 0.3, 0.45, L - 0.8, 0, 0.42, zc, '#23272f'));
  for (const z of [-1.9, -L + 1.9]) p.push(box(W - 0.1, 0.5, 2.3, 0, 0.27, z, '#15181d'));
  p.push(box(W, 2.75, L, 0, 1.975, zc, body));
  p.push(box(W + 0.03, 0.3, L + 0.03, 0, 1.2, zc, stripe));
  p.push(box(W - 0.25, 0.15, L - 0.3, 0, 3.425, zc, '#cfd4da'));
  for (let i = 0; i < 4; i++) p.push(box(W - 0.6, 0.02, 0.14, 0, 3.505, -1.5 - (i * (L - 3)) / 3, '#8d949c'));
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.012);
    for (let i = 0; i < 5; i++) p.push(box(0.03, 0.85, 1.3, x, 2.42, -1.5 - (i * (L - 3)) / 4, '#1c2c44'));
    for (let i = 0; i < 4; i++) p.push(box(0.035, 1.75, 0.07, x, 1.95, -2.56 - (i * (L - 3)) / 4, '#11151b'));
  }
  for (const [z, s] of [[0.012, 1], [-L - 0.012, -1]]) {
    p.push(box(W - 0.35, 0.95, 0.03, 0, 2.45, z, '#18263c'));
    p.push(box(W - 0.2, 0.28, 0.06, 0, 0.74, z, '#15181d'));
    for (const x of [-0.6, 0.6]) p.push(box(0.28, 0.2, 0.05, x, 1.6, z + s * 0.01, '#fff3b0'));
  }
  return merge(p);
}

function rampGeo() {
  const L = RAMP_L, H = TRAIN_H, W = TRAIN_W - 0.1;
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, H); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(-W / 2, 0, 0);
  const p = [colorize(g, '#566170')];
  const a = Math.atan2(H, L), len = Math.hypot(L, H);
  for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) {
    const e = new THREE.BoxGeometry(0.12, 0.08, len); e.rotateX(a); e.translate(x, H / 2 + 0.03, -L / 2); p.push(colorize(e, '#ffc400'));
  }
  for (let i = 1; i <= 5; i++) {
    const t = i / 6, b = new THREE.BoxGeometry(W * 0.62, 0.05, 0.3);
    b.rotateX(a); b.translate(0, H * t + 0.03, -L * t); p.push(colorize(b, i % 2 ? '#ffc400' : '#e9edf2'));
  }
  return merge(p);
}

function lowGeo() {
  const p = [];
  for (const x of [-0.8, 0.8]) { p.push(box(0.14, 1.0, 0.14, x, 0.5, 0, '#d9dde2')); p.push(box(0.5, 0.08, 0.7, x, 0.04, 0, '#3a3f47')); }
  for (let i = 0; i < 6; i++) p.push(box(0.32, 0.5, 0.2, -0.8 + i * 0.32, 0.72, 0, i % 2 ? '#ffffff' : '#e53935'));
  p.push(box(1.94, 0.07, 0.26, 0, 1.0, 0, '#b71c1c'));
  return merge(p);
}

function highGeo() {
  const p = [];
  for (const x of [-0.97, 0.97]) { p.push(box(0.16, 2.7, 0.16, x, 1.35, 0, '#d9dde2')); p.push(box(0.5, 0.08, 0.8, x, 0.04, 0, '#3a3f47')); }
  for (let i = 0; i < 6; i++) p.push(box(0.345, 1.0, 0.24, -0.8625 + i * 0.345, 2.02, 0, i % 2 ? '#22262c' : '#ffc400'));
  p.push(box(2.1, 0.1, 0.3, 0, 2.6, 0, '#22262c'));
  p.push(box(2.1, 0.1, 0.3, 0, 1.46, 0, '#22262c'));
  return merge(p);
}

export class Track {
  constructor(scene) {
    this.scene = scene;
    this.obs = []; this.coins = []; this.items = [];
    this.onCoin = () => {}; this.onPower = () => {}; this.onHorn = () => {};
    this.trainMat = bendMat(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x666666 }));
    this.vc = bendMat(new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.carGeos = TRAIN_COLORS.map(([a, b]) => carGeo(a, b));
    this.rampGeo = rampGeo(); this.lowGeo = lowGeo(); this.highGeo = highGeo();

    const cg = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 20).rotateX(Math.PI / 2);
    const cm = bendMat(new THREE.MeshPhongMaterial({ color: '#ffc21a', emissive: '#8a5200', shininess: 120, specular: 0xffffff }));
    this.coinMesh = new THREE.InstancedMesh(cg, cm, MAX_COINS);
    this.coinMesh.frustumCulled = false; this.coinMesh.count = 0;
    scene.add(this.coinMesh);

    this.glowGeo = new THREE.PlaneGeometry(1, 1);
    this.glowMat = bendMat(new THREE.MeshBasicMaterial({
      map: glowTexture(), color: '#fff0b8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
    this.iconGeo = new THREE.PlaneGeometry(1.3, 1.3);
    this.iconMats = {};
    for (const k of POWERUPS) {
      const t = new THREE.CanvasTexture(iconCanvas(k));
      t.colorSpace = THREE.SRGBColorSpace;
      this.iconMats[k] = bendMat(new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide }));
    }
    this.reset();
  }

  reset() {
    for (const o of this.obs) this.scene.remove(o.obj);
    for (const it of this.items) this.scene.remove(it.obj);
    this.obs.length = 0; this.items.length = 0; this.coins.length = 0;
    this.coinMesh.count = 0;
    this.row = 4; this.busy = [0, 0, 0]; this.lastBar = [-9, -9, -9];
    this.safe = 1; this.prevSafe = 1; this.safeLeft = 3; this.overlap = 0;
    this.nextPower = rint(7, 12); this.spin = 0;
  }

  addTrain(l, zN, n, moving) {
    const g = new THREE.Group(), geo = pick(this.carGeos);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, this.trainMat);
      m.position.z = -i * CELL; m.castShadow = true; m.receiveShadow = true;
      g.add(m);
    }
    if (moving) for (const x of [-0.6, 0.6]) {
      const s = new THREE.Mesh(this.glowGeo, this.glowMat);
      s.position.set(x, 1.6, 0.1); s.scale.setScalar(1.9);
      g.add(s);
    }
    g.position.set(laneX(l), 0, zN);
    this.scene.add(g);
    this.obs.push({ kind: 'train', x: laneX(l), zN, zF: zN - n * CELL + 0.5, hw: TRAIN_W / 2, moving, active: false, obj: g, hit: false, ignore: 0 });
  }

  addRamp(l, zN) {
    const m = new THREE.Mesh(this.rampGeo, this.vc);
    m.castShadow = true; m.receiveShadow = true;
    m.position.set(laneX(l), 0, zN);
    this.scene.add(m);
    this.obs.push({ kind: 'ramp', x: laneX(l), zN, zF: zN - RAMP_L, hw: TRAIN_W / 2, moving: false, obj: m, hit: false, ignore: 0 });
  }

  addBarrier(l, z, kind) {
    const m = new THREE.Mesh(kind === 'low' ? this.lowGeo : this.highGeo, this.vc);
    m.castShadow = true;
    m.position.set(laneX(l), 0, z);
    this.scene.add(m);
    this.obs.push({ kind, x: laneX(l), zN: z + 0.2, zF: z - 0.2, hw: 0.95, moving: false, obj: m, hit: false, ignore: 0 });
  }

  addCoin(x, y, z) { if (this.coins.length < MAX_COINS) this.coins.push({ x, y, z, pull: false }); }

  coinLine(l, z, n, y = 0.9, gap = 2.2) { for (let i = 0; i < n; i++) this.addCoin(laneX(l), y, z - i * gap); }

  coinArc(l, zc, speed) {
    const n = 7, span = clamp(speed * 0.5, 8, 15);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      this.addCoin(laneX(l), 0.9 + 1.9 * 4 * t * (1 - t), zc + span / 2 - t * span);
    }
  }

  skyCoins(z, len) {
    let l = 1;
    for (let d = 0, i = 0; d < len; d += 2.6, i++) {
      if (i % 9 === 8) l = clamp(l + pick([-1, 1]), 0, 2);
      else this.addCoin(laneX(l), ROCKET_Y + 1, z - d);
    }
  }

  addItem(l, z, kind, y = 1.35) {
    const g = new THREE.Group();
    const glow = new THREE.Mesh(this.glowGeo, this.glowMat);
    glow.scale.setScalar(2.8);
    const ic = new THREE.Mesh(this.iconGeo, this.iconMats[kind]);
    ic.renderOrder = 2;
    g.add(glow, ic);
    g.position.set(laneX(l), y, z);
    this.scene.add(g);
    this.items.push({ kind, x: laneX(l), y, z, obj: g });
  }

  genRow(speed, diff) {
    const r = this.row++, z0 = -r * CELL;
    if (this.overlap > 0) this.overlap--;
    if (--this.safeLeft <= 0 && this.overlap === 0) {
      const c = [this.safe - 1, this.safe + 1].filter((l) => l >= 0 && l <= 2 && this.busy[l] <= r);
      if (c.length) {
        this.prevSafe = this.safe; this.safe = pick(c);
        this.overlap = Math.max(2, Math.ceil((speed * 0.9) / CELL));
        this.safeLeft = this.overlap + rint(2, 6);
      }
    }
    const prot = (l) => l === this.safe || (this.overlap > 0 && l === this.prevSafe);
    const pTrain = 0.2 + 0.32 * diff, pBar = 0.22 + 0.2 * diff, barGap = speed > 24 ? 3 : 2;
    const bar = [false, false, false];
    for (let l = 0; l < 3; l++) {
      if (this.busy[l] > r) continue;
      if (!prot(l) && Math.random() < pTrain) {
        const k = Math.random(), x = laneX(l);
        if (k < 0.2 && diff > 0.06) {
          const n = rint(2, 3);
          this.addTrain(l, z0 - 4 * CELL, n, true);
          this.busy[l] = r + 4 + n;
        } else if (k < 0.5) {
          const n = rint(1, 3), rz = z0 - (CELL - RAMP_L);
          this.addRamp(l, rz);
          this.addTrain(l, z0 - CELL, n, false);
          this.busy[l] = r + 1 + n;
          if (Math.random() < 0.8) {
            for (let i = 0; i < 3; i++) this.addCoin(x, 0.9 + (TRAIN_H * (i + 0.5)) / 3, rz - ((i + 0.5) * RAMP_L) / 3);
            this.coinLine(l, z0 - CELL - 1.5, n * 4, TRAIN_H + 0.9, 2.75);
          }
        } else {
          const n = rint(1, 3);
          this.addTrain(l, z0, n, false);
          this.busy[l] = r + n;
          if (Math.random() < 0.15) this.coinLine(l, z0 - 1.5, n * 4, TRAIN_H + 0.9, 2.75);
        }
        continue;
      }
      if (r - this.lastBar[l] >= barGap && !(this.overlap > 0 && prot(l)) && Math.random() < (l === this.safe ? pBar * 0.75 : pBar)) {
        const kind = Math.random() < 0.5 ? 'low' : 'high';
        this.addBarrier(l, z0 - CELL / 2, kind);
        this.lastBar[l] = r; bar[l] = true;
        if (kind === 'low' && Math.random() < 0.55) this.coinArc(l, z0 - CELL / 2, speed);
      }
    }
    const s = this.safe;
    if (!bar[s]) {
      if (r >= this.nextPower) { this.addItem(s, z0 - CELL / 2, pick(POWERUPS)); this.nextPower = r + rint(16, 28); }
      else if (Math.random() < 0.62) this.coinLine(s, z0 - 1, 5, 0.9, 2.2);
    }
  }

  update(dt, p, speed, diff, magnet) {
    while (-this.row * CELL > p.z - 190) this.genRow(speed, diff);

    for (let i = this.obs.length - 1; i >= 0; i--) {
      const o = this.obs[i];
      if (o.moving) {
        if (!o.active && p.z - o.zN < 115) { o.active = true; this.onHorn(); }
        if (o.active) { const d = speed * 0.55 * dt; o.zN += d; o.zF += d; o.obj.position.z = o.zN; }
      }
      if (o.zF > p.z + 16) { this.scene.remove(o.obj); this.obs.splice(i, 1); }
    }

    this.spin += dt * 4;
    const cy = p.y + 1, coins = this.coins;
    for (let i = coins.length - 1; i >= 0; i--) {
      const k = coins[i];
      if (magnet && !k.pull && k.z - p.z > -10 && k.z - p.z < 3 && Math.abs(k.x - p.x) < 6 && Math.abs(k.y - cy) < 5) k.pull = true;
      if (k.pull) {
        const f = Math.min(1, 13 * dt);
        k.z -= speed * dt;
        k.x += (p.x - k.x) * f; k.y += (cy - k.y) * f; k.z += (p.z - k.z) * f;
      }
      const dx = k.x - p.x, dz = k.z - p.z, dy = k.y - cy;
      let gone = dz > 14;
      if (!gone && Math.abs(dx) < 0.85 && Math.abs(dz) < 0.95 && Math.abs(dy) < 1.4) { this.onCoin(k.x, k.y, k.z); gone = true; }
      if (gone) { coins[i] = coins[coins.length - 1]; coins.pop(); }
    }
    this.writeCoins();

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.obj.rotation.y += dt * 2.6;
      it.obj.position.y = it.y + Math.sin(this.spin + it.z) * 0.15;
      const dz = it.z - p.z;
      const got = Math.abs(it.x - p.x) < 0.9 && Math.abs(dz) < 1 && Math.abs(it.y - cy) < 1.7;
      if (got || dz > 14) {
        this.scene.remove(it.obj); this.items.splice(i, 1);
        if (got) this.onPower(it.kind);
      }
    }
  }

  writeCoins() {
    const c = Math.cos(this.spin), s = Math.sin(this.spin), a = this.coinMesh.instanceMatrix.array, coins = this.coins;
    for (let i = 0; i < coins.length; i++) {
      const k = coins[i], o = i * 16;
      a[o] = c; a[o + 1] = 0; a[o + 2] = -s; a[o + 3] = 0;
      a[o + 4] = 0; a[o + 5] = 1; a[o + 6] = 0; a[o + 7] = 0;
      a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0;
      a[o + 12] = k.x; a[o + 13] = k.y; a[o + 14] = k.z; a[o + 15] = 1;
    }
    this.coinMesh.count = coins.length;
    this.coinMesh.instanceMatrix.needsUpdate = true;
  }

  rampH(o, z) { return TRAIN_H * clamp((o.zN - z) / (o.zN - o.zF), 0, 1); }

  // Height of the surface the player can stand on at its position.
  groundAt(p) {
    let g = 0;
    for (const o of this.obs) {
      if (o.kind !== 'train' && o.kind !== 'ramp') continue;
      if (p.z - 0.3 > o.zN || p.z + 0.3 < o.zF) continue;
      if (Math.abs(p.x - o.x) > o.hw + 0.3) continue;
      const top = o.kind === 'ramp' ? this.rampH(o, p.z) : TRAIN_H;
      if (p.y >= top - 0.9 && top > g) g = top;
    }
    return g;
  }

  // Would stepping into lane position x hit the side of a train or ramp?
  sideBlocked(x, p) {
    for (const o of this.obs) {
      if (o.hit || (o.kind !== 'train' && o.kind !== 'ramp')) continue;
      if (Math.abs(o.x - x) > 0.5) continue;
      if (p.z - 0.5 > o.zN || p.z + 0.5 < o.zF) continue;
      const top = o.kind === 'ramp' ? this.rampH(o, p.z) : TRAIN_H;
      if (p.y < top - 0.9) return true;
    }
    return false;
  }

  collide(p, now) {
    const h = p.roll > 0 ? 0.8 : 1.8;
    for (const o of this.obs) {
      if (o.hit || o.ignore > now) continue;
      if (p.z - 0.4 > o.zN || p.z + 0.4 < o.zF) continue;
      if (Math.abs(p.x - o.x) > o.hw + 0.3) continue;
      if (o.kind === 'low') { if (p.y > 0.95) continue; return { type: 'crash', o }; }
      if (o.kind === 'high') { if (p.y + h < 1.4 || p.y > 2.65) continue; return { type: 'crash', o }; }
      const top = o.kind === 'ramp' ? this.rampH(o, p.z) : TRAIN_H;
      if (p.y >= top - 0.9) continue;
      const sliding = Math.abs(p.x - laneX(p.lane)) > 0.2;
      const deep = o.zN - (p.z - 0.4) > 1.4;
      return { type: sliding && deep ? 'side' : 'crash', o };
    }
    return null;
  }

  remove(o) {
    const i = this.obs.indexOf(o);
    if (i >= 0) { this.scene.remove(o.obj); this.obs.splice(i, 1); }
  }

  clearNear(z) {
    for (let i = this.obs.length - 1; i >= 0; i--) {
      const o = this.obs[i];
      if (o.zN > z - 75) { this.scene.remove(o.obj); this.obs.splice(i, 1); }
    }
  }
}
