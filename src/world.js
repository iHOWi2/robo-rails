import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANE, TILE, TILES, laneX } from './config.js';
import { bendMat } from './bend.js';
import { box, merge, colorize } from './geo.js';
import { trackTexture, facadeTexture, muralTexture } from './textures.js';

const TRACK_W = LANE * 3 + 1.8;
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[(Math.random() * a.length) | 0];

function buildingGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  const uv = g.attributes.uv, U = 5;
  const q = (v) => Math.max(1, Math.round((v / U) * 4)) / 4;
  for (let i = 0; i < uv.count; i++) {
    const f = (i / 4) | 0;
    if (f === 2 || f === 3) uv.setXY(i, 0.02, 0.02);
    else uv.setXY(i, uv.getX(i) * q(f < 2 ? d : w), uv.getY(i) * q(h));
  }
  g.userData.w = w;
  return g;
}

function treeGeo(kind) {
  const p = [];
  const trunk = new THREE.CylinderGeometry(0.22, 0.32, 2, 6);
  trunk.translate(0, 1, 0);
  p.push(colorize(trunk, '#7a5230'));
  if (kind === 0) {
    for (const [r, h, y, c] of [[1.9, 3.2, 3.2, '#3f9b46'], [1.45, 2.7, 4.9, '#4bb052'], [0.95, 2.1, 6.3, '#5cc463']]) {
      const g = new THREE.ConeGeometry(r, h, 7); g.translate(0, y, 0); p.push(colorize(g, c));
    }
  } else {
    for (const [r, x, y, c] of [[2.0, 0, 3.7, '#4aa84f'], [1.4, 0.6, 5.2, '#62c067'], [1.2, -0.9, 4.6, '#56b65b']]) {
      const g = new THREE.SphereGeometry(r, 7, 5); g.translate(x, y, 0); p.push(colorize(g, c));
    }
  }
  return merge(p);
}

export class World {
  constructor(scene) {
    this.scene = scene;
    const lam = (o) => bendMat(new THREE.MeshLambertMaterial(o));
    this.vc = lam({ vertexColors: true });
    const tt = trackTexture(TRACK_W, [0, 1, 2].map(laneX));
    tt.repeat.set(1, TILE / 2);
    const S = (this.S = {});
    S.trackGeo = new THREE.PlaneGeometry(TRACK_W, TILE).rotateX(-Math.PI / 2).translate(0, 0, -TILE / 2);
    S.trackMat = lam({ map: tt });
    S.sideGeo = new THREE.PlaneGeometry(160, TILE).rotateX(-Math.PI / 2).translate(0, -0.05, -TILE / 2);
    S.sideMats = { city: lam({ color: '#5b606a' }), park: lam({ color: '#6fbd57' }) };

    const rails = [];
    for (let l = 0; l < 3; l++) for (const s of [-0.72, 0.72]) rails.push(box(0.1, 0.15, TILE, laneX(l) + s, 0.08, -TILE / 2, '#b4bac2'));
    S.railGeo = merge(rails);

    const wl = new THREE.BoxGeometry(0.35, 1.5, TILE);
    const wx = TRACK_W / 2 + 0.17;
    S.wallGeo = mergeGeometries([wl.clone().translate(-wx, 0.75, -TILE / 2), wl.clone().translate(wx, 0.75, -TILE / 2)]);
    S.wallMats = [0, 1, 2].map(() => lam({ map: muralTexture() }));

    const lp = [];
    for (const s of [-1, 1]) {
      const x = s * (TRACK_W / 2 + 0.6);
      lp.push(box(0.16, 5.6, 0.16, x, 2.8, -6, '#3c424c'), box(1.2, 0.1, 0.1, x - s * 0.55, 5.55, -6, '#3c424c'), box(0.55, 0.14, 0.3, x - s * 1.05, 5.46, -6, '#fff2b8'));
    }
    S.lampGeo = merge(lp);

    const TW = TRACK_W / 2 + 0.6, TH = 11;
    const tn = [
      box(44, 14, TILE, -(TW + 22), 7, -TILE / 2, '#474d59'),
      box(44, 14, TILE, TW + 22, 7, -TILE / 2, '#474d59'),
      box(TW * 2, 3, TILE, 0, TH + 1.5, -TILE / 2, '#3c414c'),
      box(88 + TW * 2, 0.5, TILE, 0, 14.25, -TILE / 2, '#62a34e'),
      box(0.5, TH, 0.7, -TW + 0.2, TH / 2, -0.35, '#aeb5bf'),
      box(0.5, TH, 0.7, TW - 0.2, TH / 2, -0.35, '#aeb5bf'),
      box(TW * 2, 0.5, 0.7, 0, TH - 0.22, -0.35, '#aeb5bf'),
    ];
    S.tunnelGeo = merge(tn);
    const tl = [];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) tl.push(box(0.3, 0.06, 2.4, s * 2.4, TH - 0.04, -3 - i * 6, '#ffe7a3'));
    for (const s of [-1, 1]) tl.push(box(0.05, 0.2, TILE, s * (TW - 0.03), 4.8, -TILE / 2, '#ffb84d'));
    S.tunnelLightGeo = merge(tl);
    S.basicVC = bendMat(new THREE.MeshBasicMaterial({ vertexColors: true }));

    S.buildings = [[7, 10, 7], [8, 16, 7.5], [6.5, 21, 7], [9, 13, 7.5], [10, 8, 7.5], [8, 18, 7]].map((a) => buildingGeo(...a));
    S.towers = [[10, 30, 10], [9, 38, 9], [12, 26, 10], [8, 46, 8]].map((a) => buildingGeo(...a));
    S.facades = [
      ['#c9785a', '#27313f', '#ffe9a6'], ['#8fa3b8', '#22303f', '#fff1c4'], ['#d8c7a3', '#2b3440', '#ffe08a'],
      ['#6f7f95', '#1d2733', '#cfeaff'], ['#b9605a', '#2a2f3a', '#ffd9a0'], ['#e3e0d6', '#31404f', '#ffe9a6'],
    ].map(([a, b, c]) => lam({ map: facadeTexture(a, b, c) }));
    S.trees = [treeGeo(0), treeGeo(1)];

    this.tiles = [];
    for (let i = 0; i < TILES; i++) this.tiles.push(this.makeTile());
    this.reset();
  }

  makeTile() {
    const S = this.S, g = new THREE.Group();
    const m = (geo, mat) => { const x = new THREE.Mesh(geo, mat); g.add(x); return x; };
    const t = { group: g, z0: 0, zone: 'city' };
    t.track = m(S.trackGeo, S.trackMat); t.track.receiveShadow = true;
    t.rails = m(S.railGeo, this.vc);
    t.side = m(S.sideGeo, S.sideMats.city);
    t.walls = m(S.wallGeo, S.wallMats[0]);
    t.lamps = m(S.lampGeo, this.vc);
    t.tunnel = m(S.tunnelGeo, this.vc);
    t.tunnelL = m(S.tunnelLightGeo, S.basicVC);
    t.props = [];
    for (let i = 0; i < 10; i++) t.props.push(m(S.buildings[0], S.facades[0]));
    this.scene.add(g);
    return t;
  }

  nextZone() {
    if (this.zoneLeft <= 0) {
      this.zone = pick(['city', 'park', 'tunnel'].filter((z) => z !== this.zone));
      this.zoneLeft = this.zone === 'tunnel' ? rint(3, 5) : rint(6, 11);
    }
    this.zoneLeft--;
    return this.zone;
  }

  setup(t, index) {
    const S = this.S, zone = this.nextZone();
    t.zone = zone; t.z0 = -index * TILE; t.group.position.z = t.z0;
    const tun = zone === 'tunnel';
    t.tunnel.visible = t.tunnelL.visible = tun;
    t.walls.visible = t.lamps.visible = t.side.visible = !tun;
    if (tun) { for (const p of t.props) p.visible = false; return; }
    t.side.material = S.sideMats[zone];
    t.walls.material = pick(S.wallMats);
    t.props.forEach((p, i) => {
      p.visible = true;
      const front = i < 6, s = (front ? i < 3 : i < 8) ? -1 : 1, k = front ? i % 3 : i % 2;
      if (zone === 'city') {
        const geo = pick(front ? S.buildings : S.towers);
        p.geometry = geo; p.material = pick(S.facades); p.scale.setScalar(1); p.rotation.y = 0;
        const off = front ? 1.6 + rnd(0, 2) : 13 + rnd(0, 6);
        p.position.set(s * (TRACK_W / 2 + off + geo.userData.w / 2), 0, front ? -(4 + k * 8) : -(6 + k * 12));
      } else {
        p.geometry = pick(S.trees); p.material = this.vc; p.scale.setScalar(rnd(0.8, 1.6)); p.rotation.y = rnd(0, 6.28);
        p.position.set(s * (TRACK_W / 2 + (front ? rnd(2.5, 9) : rnd(10, 24))), 0, -rnd(1, TILE - 1));
      }
    });
  }

  reset() {
    this.zone = 'city'; this.zoneLeft = TILES + 3; this.next = -1;
    for (const t of this.tiles) this.setup(t, this.next++);
  }

  update(pz) {
    for (const t of this.tiles) if (t.z0 - TILE > pz + 14) this.setup(t, this.next++);
  }

  inTunnel(z) {
    for (const t of this.tiles) if (t.zone === 'tunnel' && z <= t.z0 && z > t.z0 - TILE) return 1;
    return 0;
  }
}
