import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GRAVITY, JUMP_V, BOOT_JUMP_V, ROLL_T, ROCKET_Y, laneX } from './config.js';
import { bendMat } from './bend.js';
import { glowTexture } from './textures.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Player {
  constructor(scene) {
    this.group = new THREE.Group();
    this.pivot = new THREE.Group();
    this.inner = new THREE.Group();
    this.group.add(this.pivot); this.pivot.add(this.inner);
    scene.add(this.group);
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2),
      bendMat(new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false })),
    );
    this.shadow.renderOrder = 1;
    scene.add(this.shadow);
    this.actions = {}; this.mixer = null; this.cur = null; this.curName = '';
    this.mains = []; this.legs = null; this.jumpTS = 1; this.t = 0;
    this.onJump = () => {}; this.onLand = () => {};
    this.reset();
  }

  async load(onProgress) {
    try {
      const gltf = await new GLTFLoader().loadAsync('./models/robot.glb', onProgress);
      const m = gltf.scene;
      m.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(m);
      const hgt = bb.max.y - bb.min.y;
      const s = hgt > 0.01 && isFinite(hgt) ? 1.9 / hgt : 0.42;
      m.scale.setScalar(s);
      m.position.y = -bb.min.y * s;
      m.rotation.y = Math.PI;
      const seen = new Set();
      m.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.frustumCulled = false;
        if (seen.has(o.material)) return;
        seen.add(o.material);
        bendMat(o.material);
        if (o.material.name === 'Main') { o.material.userData.base = o.material.color.clone(); this.mains.push(o.material); }
      });
      this.inner.add(m);
      this.mixer = new THREE.AnimationMixer(m);
      for (const clip of gltf.animations) {
        const a = this.mixer.clipAction(clip);
        this.actions[clip.name] = a;
        if (['Jump', 'Death', 'Wave', 'ThumbsUp'].includes(clip.name)) { a.clampWhenFinished = true; a.loop = THREE.LoopOnce; }
      }
      if (this.actions.Jump) this.jumpTS = this.actions.Jump.getClip().duration / 0.6;
    } catch (e) {
      console.warn('robot model failed to load, using fallback', e);
      this.fallback();
    }
  }

  fallback() {
    const mat = bendMat(new THREE.MeshLambertMaterial({ color: '#f2a024' }));
    mat.userData.base = mat.color.clone(); this.mains.push(mat);
    const dark = bendMat(new THREE.MeshLambertMaterial({ color: '#2b2f3a' }));
    const b = (w, h, d, x, y, z, m) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z); o.castShadow = true; this.inner.add(o);
      return o;
    };
    b(0.7, 0.8, 0.45, 0, 1.0, 0, mat); b(0.62, 0.5, 0.5, 0, 1.66, 0, mat); b(0.42, 0.14, 0.05, 0, 1.68, -0.26, dark);
    this.legs = [b(0.22, 0.6, 0.22, -0.2, 0.3, 0, dark), b(0.22, 0.6, 0.22, 0.2, 0.3, 0, dark)];
  }

  setSkin(color) {
    for (const m of this.mains) { if (color) m.color.set(color); else m.color.copy(m.userData.base); }
  }

  reset() {
    this.lane = 1; this.prevLane = 1; this.x = 0; this.y = 0; this.z = 0; this.vy = 0;
    this.onGround = true; this.roll = 0; this.rollOnLand = false; this.buffer = 0;
    this.dead = false; this.rocket = false; this.boots = false;
    this.tilt = 0; this.rollK = 1; this.facing = 0; this.menuT = 0;
    this.pivot.rotation.x = 0; this.group.visible = true;
  }

  revive() {
    this.dead = false; this.vy = 0; this.roll = 0; this.rollOnLand = false; this.buffer = 0;
    this.x = laneX(this.lane);
    this.play('Running', 0.15);
  }

  play(name, fade = 0.12, ts = 1) {
    const a = this.actions[name];
    if (!a) return;
    if (this.cur === a) { a.timeScale = ts; return; }
    a.reset(); a.timeScale = ts; a.setEffectiveWeight(1); a.fadeIn(fade).play();
    if (this.cur) this.cur.fadeOut(fade);
    this.cur = a; this.curName = name;
  }

  move(dir, track) {
    if (this.dead) return 'no';
    const nl = this.lane + dir;
    if (nl < 0 || nl > 2) { this.x += dir * 0.25; return 'edge'; }
    if (!this.rocket && track.sideBlocked(laneX(nl), this)) { this.x += dir * 0.4; return 'bump'; }
    this.prevLane = this.lane; this.lane = nl;
    return 'ok';
  }

  jump() {
    if (this.dead || this.rocket) return;
    if (!this.onGround) { this.buffer = 0.13; return; }
    this.vy = this.boots ? BOOT_JUMP_V : JUMP_V;
    this.onGround = false; this.roll = 0; this.buffer = 0; this.rollOnLand = false;
    if (this.cur === this.actions.Jump) this.cur = null;
    this.onJump();
  }

  rollDown() {
    if (this.dead || this.rocket) return false;
    if (!this.onGround) { this.vy = Math.min(this.vy, -34); this.rollOnLand = true; } else this.roll = ROLL_T;
    this.buffer = 0;
    return true;
  }

  update(dt, speed, track) {
    this.t += dt;
    if (!this.dead) this.z -= speed * dt;
    const dx = laneX(this.lane) - this.x, st = 15 * dt;
    this.x += Math.abs(dx) <= st ? dx : Math.sign(dx) * st;
    this.tilt += (-clamp(dx, -1.5, 1.5) * 0.16 - this.tilt) * Math.min(1, 14 * dt);

    let g = 0;
    if (this.rocket) {
      this.y += (ROCKET_Y - this.y) * Math.min(1, 4 * dt);
      this.vy = 0; this.onGround = false;
    } else {
      g = track.groundAt(this);
      if (this.onGround) {
        if (g >= this.y - 0.35) this.y = g;
        else { this.onGround = false; this.vy = 0; }
      }
      if (!this.onGround) {
        this.vy -= GRAVITY * dt;
        this.y += this.vy * dt;
        if (this.vy <= 0 && this.y <= g) {
          this.y = g; this.vy = 0; this.onGround = true;
          if (this.rollOnLand) { this.roll = ROLL_T; this.rollOnLand = false; }
          if (!this.dead) this.onLand();
        }
      }
    }
    if (this.roll > 0) this.roll -= dt;
    if (this.buffer > 0) { this.buffer -= dt; if (this.onGround && !this.dead) this.jump(); }

    if (this.dead) this.play('Death', 0.1);
    else if (this.rocket) this.play('Idle', 0.2);
    else if (!this.onGround) this.play('Jump', 0.06, this.jumpTS);
    else this.play('Running', 0.1, Math.max(1, speed / 13));
    this.apply(dt, g);
  }

  // Menu pose: stand at the origin facing the camera.
  idle(dt) {
    this.t += dt; this.menuT += dt;
    this.facing = Math.PI;
    this.play(this.menuT % 8 < 2.4 && this.actions.Wave ? 'Wave' : 'Idle', 0.25);
    this.apply(dt, 0);
  }

  apply(dt, g) {
    const rolling = this.roll > 0 && !this.dead;
    this.rollK += ((rolling ? 0.62 : 1) - this.rollK) * Math.min(1, 20 * dt);
    const k = this.rollK;
    this.pivot.position.y = 0.95 * k; this.inner.position.y = -0.95 * k; this.inner.scale.setScalar(k);
    const pr = this.pivot.rotation;
    if (rolling) pr.x = -(1 - this.roll / ROLL_T) * Math.PI * 2;
    else if (this.rocket) pr.x += (-1.05 - pr.x) * Math.min(1, 8 * dt);
    else pr.x = Math.abs(pr.x) < 0.02 || pr.x < -3 ? 0 : pr.x * (1 - Math.min(1, 10 * dt));
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.set(0, this.facing, this.tilt);
    if (this.mixer) this.mixer.update(dt);
    else if (this.legs) {
      const s = this.onGround && !this.dead ? Math.sin(this.t * 16) * 0.32 : 0.15;
      this.legs[0].position.z = s; this.legs[1].position.z = -s;
    }
    const h = this.y - g;
    this.shadow.position.set(this.x, g + 0.04, this.z);
    this.shadow.scale.setScalar(clamp(1 - h * 0.1, 0.35, 1));
    this.shadow.material.opacity = clamp(0.5 - h * 0.05, 0.12, 0.5);
  }
}
