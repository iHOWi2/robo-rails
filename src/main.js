import * as THREE from 'three';
import { SPEED0, SPEED1, RAMP_TIME, POWER_BASE, SKINS, laneX } from './config.js';
import { bend } from './bend.js';
import { skyTexture } from './textures.js';
import { World } from './world.js';
import { Track } from './obstacles.js';
import { Player } from './player.js';
import { Drone } from './drone.js';
import { Particles } from './effects.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { UI, t } from './ui.js';
import { save, persist } from './storage.js';

const Q = new URLSearchParams(location.search);
const DEBUG = Q.has('debug'), BOT = Q.has('bot');
const TS = Math.max(1, Math.min(8, +Q.get('ts') || 1));

class Game {
  constructor() {
    const canvas = document.getElementById('game');
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = skyTexture();
    this.scene.fog = new THREE.Fog('#d3ecff', 75, 190);
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.3, 330);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8d95a3, 1.7);
    this.sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
    const sh = this.sun.shadow;
    sh.mapSize.set(1024, 1024);
    sh.camera.left = -24; sh.camera.right = 24; sh.camera.top = 24; sh.camera.bottom = -24;
    sh.camera.near = 1; sh.camera.far = 80; sh.bias = -0.0006; sh.normalBias = 0.04;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.world = new World(this.scene);
    this.track = new Track(this.scene);
    this.player = new Player(this.scene);
    this.drone = new Drone(this.scene);
    this.fx = new Particles(this.scene);
    this.sound = new Sound();

    this.state = 'loading';
    this.time = 0; this.speed = SPEED0; this.score = 0; this.elapsed = 0; this.coinsRun = 0;
    this.revives = 0; this.chase = 0; this.intro = 0; this.invuln = 0; this.shake = 0;
    this.combo = 0; this.comboT = 0; this.tun = 0; this.reason = 'crash'; this.countT = 0; this.dyingT = 0;
    this.pw = { magnet: 0, double: 0, boots: 0, rocket: 0, shield: 0 };
    this.pwMax = { magnet: 1, double: 1, boots: 1, rocket: 1, shield: 1 };
    this.camRel = new THREE.Vector3(1.7, 2.1, 5.4); this.lookRel = new THREE.Vector3(0, 1.15, 0);
    this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3();
    this.pr = 1; this.ft = 0.016; this.adaptT = 0; this.fps = 60; this.dbgN = 0; this.deaths = []; this.err = '';

    this.ui = new UI({
      click: () => { this.sound.init(); this.sound.click(); },
      play: () => this.start(), again: () => this.start(),
      pause: () => this.pause(), resume: () => this.resume(),
      menu: () => this.toMenu(), revive: () => this.revive(),
      skin: () => this.applySkin(), settings: () => this.applySettings(),
      buy: () => this.sound.buy(),
    });
    new Input((a) => this.onInput(a));

    this.track.onCoin = (x, y, z) => {
      this.coinsRun++; save.coins++;
      this.combo = this.comboT > 0 ? this.combo + 1 : 0; this.comboT = 0.45;
      this.sound.coin(this.combo);
      this.fx.burst(x, y, z, 0xffd54a, 5, 2.6);
    };
    this.track.onPower = (k) => this.power(k);
    this.track.onHorn = () => this.sound.horn();
    this.player.onJump = () => this.sound.jump();
    this.player.onLand = () => { this.sound.land(); this.fx.burst(this.player.x, this.player.y + 0.1, this.player.z, 0xcfc6b8, 6, 2.2, 0.8); };

    this.dbgEl = document.getElementById('dbg');
    if (DEBUG) this.dbgEl.classList.add('show');
    window.addEventListener('error', (e) => { this.err = e.message; });
    window.addEventListener('unhandledrejection', (e) => { this.err = String(e.reason); });
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (this.state === 'play' || this.state === 'count') this.pause(); this.sound.suspend(); }
      else this.sound.resume();
    });
    const App = window.Capacitor?.Plugins?.App;
    if (App?.addListener) App.addListener('backButton', () => this.back());

    this.applySettings();
    this.last = performance.now();
    requestAnimationFrame((n) => this.frame(n));
    this.load();
  }

  async load() {
    await this.player.load((e) => { if (e.total) this.ui.loading(e.loaded / e.total); });
    this.ui.loading(1);
    this.applySkin();
    this.renderer.compile(this.scene, this.camera);
    this.toMenu();
    if (BOT) setTimeout(() => this.start(), 500);
  }

  applySkin() {
    const s = SKINS.find((x) => x.id === save.skin) || SKINS[0];
    this.player.setSkin(s.color);
  }

  applySettings() {
    const hi = save.quality === 'high';
    this.pr = Math.min(window.devicePixelRatio || 1, hi ? 2 : 1.25);
    this.renderer.shadowMap.enabled = hi; this.sun.castShadow = hi;
    this.sound.sfxOn = save.sfx; this.sound.musicOn = save.music;
    if (!save.music) this.sound.stopMusic(); else if (this.state === 'play') this.sound.startMusic();
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 72 : 58;
    this.camera.updateProjectionMatrix();
  }

  // ---------- state transitions ----------
  toMenu() {
    this.sound.stopMusic();
    this.world.reset(); this.track.reset(); this.player.reset();
    for (const k in this.pw) this.pw[k] = 0;
    this.ui.powers(this.pw, this.pwMax);
    this.chase = 0; this.intro = 0; this.shake = 0;
    this.state = 'menu';
    this.ui.hud(false); this.ui.count(0); this.ui.refreshMenu(); this.ui.show('menu');
  }

  start() {
    this.sound.init();
    this.world.reset(); this.track.reset(); this.player.reset();
    this.score = 0; this.elapsed = 0; this.coinsRun = 0; this.revives = 0;
    this.chase = 0; this.intro = 2.6; this.invuln = 0; this.shake = 0; this.combo = 0; this.speed = SPEED0;
    for (const k in this.pw) this.pw[k] = 0;
    this.ui.powers(this.pw, this.pwMax);
    this.player.play('Running', 0.15);
    this.state = 'play';
    this.ui.show(null); this.ui.hud(true); this.ui.count(0);
    this.sound.stopMusic(); this.sound.startMusic();
    save.runs++; persist();
    if (save.runs <= 3) this.ui.hint(t('hint'), 6);
  }

  pause() {
    if (this.state !== 'play' && this.state !== 'count') return;
    this.state = 'pause';
    this.sound.stopMusic(); this.ui.count(0); this.ui.show('pause');
  }

  resume() {
    if (this.state !== 'pause') return;
    this.ui.show(null);
    this.countdown();
  }

  countdown() {
    this.state = 'count'; this.countT = 1.8;
    this.ui.count(3); this.sound.tick();
  }

  die(reason, o) {
    if (this.state !== 'play') return;
    this.reason = reason; this.state = 'dying'; this.dyingT = 1.35;
    this.player.dead = true; this.player.roll = 0;
    this.shake = 0.7;
    this.sound.stopMusic(); this.sound.crash();
    this.fx.burst(this.player.x, this.player.y + 1, this.player.z, 0xffffff, 22, 6, 3);
    this.deaths.push(`${reason}:${o ? o.kind + (o.moving ? 'M' : '') : '-'}@${this.score | 0}`);
  }

  gameOver() {
    const score = Math.floor(this.score), newBest = score > save.best;
    if (newBest) save.best = score;
    persist();
    const cost = 100 * 2 ** this.revives;
    this.state = 'over';
    this.ui.hud(false);
    this.ui.over({ score, best: save.best, newBest, coins: this.coinsRun, cost, can: save.coins >= cost && this.revives < 3, reason: this.reason });
    if (BOT) setTimeout(() => { if (this.state === 'over') this.start(); }, 900);
  }

  revive() {
    const cost = 100 * 2 ** this.revives;
    if (this.state !== 'over' || save.coins < cost) return;
    save.coins -= cost; this.revives++; persist();
    this.track.clearNear(this.player.z);
    this.player.revive();
    this.invuln = 2.5; this.chase = 0; this.intro = 0;
    this.ui.show(null); this.ui.hud(true);
    this.countdown();
  }

  back() {
    const s = this.state, scr = this.ui.screen;
    if (s === 'play' || s === 'count') this.pause();
    else if (s === 'pause') this.resume();
    else if (s === 'over') this.toMenu();
    else if (scr === 'shop' || scr === 'settings') this.ui.act('back');
    else if (s === 'menu') window.Capacitor?.Plugins?.App?.exitApp?.();
  }

  // ---------- gameplay ----------
  onInput(a) {
    if (a === 'pause') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.resume(); return; }
    if (this.state !== 'play') return;
    const p = this.player;
    if (a === 'left' || a === 'right') {
      const r = p.move(a === 'left' ? -1 : 1, this.track);
      if (r === 'bump') this.stumble(null);
      else if (r === 'ok') this.sound.swish();
      else if (r === 'edge') this.shake = Math.max(this.shake, 0.15);
    } else if (a === 'up') p.jump();
    else if (a === 'down') { if (p.rollDown()) this.sound.roll(); }
  }

  stumble(o) {
    this.sound.bump();
    this.shake = Math.max(this.shake, 0.35);
    this.fx.burst(this.player.x, this.player.y + 1, this.player.z, 0xffe0a0, 8, 4, 2);
    if (this.chase > 0) this.die('caught', o);
    else this.chase = 6;
  }

  onHit(hit) {
    const o = hit.o, p = this.player;
    if (hit.type === 'side') {
      o.ignore = this.time + 0.4;
      p.lane = p.prevLane;
      this.stumble(o);
      return;
    }
    if (this.pw.shield > 0) {
      this.pw.shield = 0; o.hit = true; this.invuln = 1.2;
      this.sound.shield(); this.shake = 0.3;
      this.fx.burst(p.x, p.y + 1, p.z - 0.5, 0x6fe3ff, 24, 6, 3);
      if (o.kind === 'low' || o.kind === 'high') this.track.remove(o);
      return;
    }
    this.die('crash', o);
  }

  power(kind) {
    const lv = save.up[kind] || 0, dur = POWER_BASE[kind] + lv * 2;
    this.pw[kind] = dur; this.pwMax[kind] = dur;
    this.sound.power();
    const p = this.player;
    this.fx.burst(p.x, p.y + 1.2, p.z, 0xffffff, 18, 5, 3);
    if (kind === 'rocket') {
      p.rocket = true; p.roll = 0;
      this.track.skyCoins(p.z - 22, this.speed * 1.3 * dur - 34);
    }
  }

  stepPlay(dt) {
    const p = this.player, pw = this.pw;
    this.elapsed += dt;
    const diff = Math.min(1, this.elapsed / RAMP_TIME);
    this.speed = (SPEED0 + (SPEED1 - SPEED0) * diff) * (pw.rocket > 0 ? 1.3 : 1);
    if (BOT) this.bot();
    p.boots = pw.boots > 0;
    p.update(dt, this.speed, this.track);
    if (this.invuln > 0) {
      this.invuln -= dt;
      if (this.invuln <= 0 && !p.rocket && this.track.collide(p, this.time)) this.invuln = 0.25;
    } else if (!p.rocket) {
      const hit = this.track.collide(p, this.time);
      if (hit) this.onHit(hit);
    }
    p.group.visible = this.invuln <= 0 || ((this.time * 14) | 0) % 2 === 0;
    this.track.update(dt, p, this.speed, diff, pw.magnet > 0);
    this.score += this.speed * dt * (pw.double > 0 ? 2 : 1);
    for (const k in pw) {
      if (pw[k] <= 0) continue;
      pw[k] -= dt;
      if (pw[k] <= 0) {
        pw[k] = 0; this.sound.powerEnd();
        if (k === 'rocket') { p.rocket = false; this.invuln = Math.max(this.invuln, 1.7); }
      }
    }
    if (this.chase > 0) this.chase -= dt;
    if (this.intro > 0) this.intro -= dt;
    if (this.comboT > 0) this.comboT -= dt;
    if (p.rocket) this.fx.burst(p.x, p.y + 0.7, p.z + 0.9, 0xff8a2a, 2, 1.2, -1.5);
    if (pw.shield > 0 && ((this.time * 30) | 0) % 3 === 0) this.fx.burst(p.x + Math.sin(this.time * 9) * 0.7, p.y + 1 + Math.cos(this.time * 7) * 0.6, p.z + Math.cos(this.time * 9) * 0.7, 0x6fe3ff, 1, 0.3, 0.4);
    this.ui.stats(Math.floor(this.score), this.coinsRun, pw.double > 0);
    this.ui.powers(pw, this.pwMax);
  }

  step(dt) {
    this.time += dt;
    const p = this.player, st = this.state;
    if (st === 'play') this.stepPlay(dt);
    else if (st === 'dying') {
      p.update(dt, 0, this.track);
      this.dyingT -= dt;
      if (this.dyingT <= 0) this.gameOver();
    } else if (st === 'over') p.update(dt, 0, this.track);
    else if (st === 'count') {
      const a = Math.ceil(this.countT / 0.6);
      this.countT -= dt;
      const b = Math.ceil(this.countT / 0.6);
      if (this.countT <= 0) { this.ui.count(0); this.state = 'play'; this.sound.startMusic(); }
      else if (a !== b) { this.ui.count(b); this.sound.tick(); }
    } else if (st === 'menu' || st === 'loading') p.idle(dt);

    if (st !== 'pause') {
      this.world.update(p.z);
      this.fx.update(dt);
      const mode = st === 'dying' || st === 'over' ? 'catch' : st === 'play' && (this.chase > 0 || this.intro > 0) ? 'near' : st === 'count' ? 'near' : 'far';
      this.drone.update(dt, this.time, p, st === 'menu' || st === 'loading' ? 'far' : mode);
    }
    this.updateCamera(dt);
  }

  updateCamera(dt) {
    const p = this.player, cam = this.camera, st = this.state;
    const menu = st === 'menu' || st === 'loading';
    if (menu) {
      const a = 0.3 + Math.sin(this.time * 0.4) * 0.3;
      this.v1.set(Math.sin(a) * 5.4, 2.1, Math.cos(a) * 5.4);
      this.v2.set(0, 1.2, 0);
    } else {
      const tx = p.x * 0.7;
      this.v1.set(tx, 4.3 + p.y * 0.72, 7.2);
      this.v2.set(tx, 1.5 + p.y * 0.72, -10);
    }
    const k = Math.min(1, (menu ? 3 : 9) * dt);
    this.camRel.lerp(this.v1, k); this.lookRel.lerp(this.v2, k);
    cam.position.set(this.camRel.x, this.camRel.y, p.z + this.camRel.z);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.6);
      cam.position.x += (Math.random() - 0.5) * this.shake * 0.5;
      cam.position.y += (Math.random() - 0.5) * this.shake * 0.5;
    }
    cam.lookAt(this.lookRel.x, this.lookRel.y, p.z + this.lookRel.z);

    const tf = this.world.inTunnel(cam.position.z - 4);
    this.tun += (tf - this.tun) * Math.min(1, 4 * dt);
    this.hemi.intensity = 1.7 - 0.9 * this.tun;
    this.sun.intensity = 2.3 - 2.1 * this.tun;
    this.sun.target.position.set(0, 0, p.z - 12);
    this.sun.position.set(-10, 22, p.z - 4);
    bend.uBendX.value = menu ? 0 : Math.sin(p.z * 0.004) * 0.0007;
  }

  // ---------- debug autopilot ----------
  bot() {
    const p = this.player, tr = this.track, v = this.speed;
    if (p.rocket) return;
    const front = (lane) => {
      let d = 999;
      for (const o of tr.obs) {
        if (o.hit || o.kind !== 'train' || Math.abs(o.x - laneX(lane)) > 0.5 || o.zF > p.z + 0.6) continue;
        let dd = Math.max(0, p.z - o.zN);
        if (o.moving) dd /= 1.55;
        d = Math.min(d, dd);
      }
      return d;
    };
    if (p.y < 1.5 && Math.abs(p.x - laneX(p.lane)) < 0.1) {
      const cur = front(p.lane);
      if (cur < v * 0.8 + 4) {
        let best = p.lane, bd = cur;
        for (const l of [p.lane - 1, p.lane + 1]) {
          if (l < 0 || l > 2) continue;
          const d = front(l);
          if (d > bd && !tr.sideBlocked(laneX(l), p)) { bd = d; best = l; }
        }
        if (best !== p.lane) this.onInput(best < p.lane ? 'left' : 'right');
      }
    }
    if (p.onGround) for (const o of tr.obs) {
      if (o.hit || (o.kind !== 'low' && o.kind !== 'high') || Math.abs(o.x - laneX(p.lane)) > 0.5) continue;
      const d = p.z - o.zN;
      if (d < 0) continue;
      if (o.kind === 'low' && d < v * 0.2 + 0.6) { this.onInput('up'); break; }
      if (o.kind === 'high' && d < v * 0.22 + 0.6 && p.roll <= 0.25) { this.onInput('down'); break; }
    }
  }

  debug(raw) {
    this.fps = this.fps * 0.9 + (1 / Math.max(raw, 0.001)) * 0.1;
    if ((this.dbgN = (this.dbgN + 1) % 10)) return;
    const i = this.renderer.info.render, p = this.player;
    this.dbgEl.textContent = `${this.state} fps ${this.fps.toFixed(0)} pr ${this.pr} ts ${TS}\n`
      + `score ${this.score | 0} v ${this.speed.toFixed(1)} t ${this.elapsed.toFixed(0)}s coins ${this.coinsRun}\n`
      + `p ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(0)} lane ${p.lane} anim ${p.curName}\n`
      + `obs ${this.track.obs.length} coinsOnTrack ${this.track.coins.length} calls ${i.calls} tris ${i.triangles}\n`
      + `runs ${this.deaths.length}: ${this.deaths.slice(-5).join(' | ')}\nerr ${this.err || '-'}`;
  }

  adapt(raw) {
    this.ft = this.ft * 0.95 + Math.min(raw, 0.1) * 0.05;
    this.adaptT += raw;
    if (this.adaptT > 3 && this.state === 'play') {
      this.adaptT = 0;
      if (this.ft > 0.026 && this.pr > 1) { this.pr = Math.max(1, this.pr - 0.25); this.resize(); }
    }
  }

  frame(now) {
    requestAnimationFrame((n) => this.frame(n));
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    for (let i = 0; i < TS; i++) this.step(dt);
    this.adapt(raw);
    this.renderer.render(this.scene, this.camera);
    if (DEBUG) this.debug(raw);
  }
}

window.game = new Game();
