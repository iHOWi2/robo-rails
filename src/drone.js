import * as THREE from 'three';
import { bendMat } from './bend.js';

// The security drone that chases the robot.
export class Drone {
  constructor(scene) {
    const g = (this.group = new THREE.Group());
    const dark = bendMat(new THREE.MeshPhongMaterial({ color: '#2b303b', shininess: 70, specular: 0x777777 }));
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 12), dark);
    body.scale.y = 0.72; body.castShadow = true;
    g.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 8, 24).rotateX(Math.PI / 2), bendMat(new THREE.MeshLambertMaterial({ color: '#ffb300' })));
    g.add(ring);
    const rotorMat = bendMat(new THREE.MeshBasicMaterial({ color: '#dfe7f1', transparent: true, opacity: 0.4, depthWrite: false }));
    this.rotors = [];
    for (const [x, z] of [[-0.72, -0.72], [0.72, -0.72], [-0.72, 0.72], [0.72, 0.72]]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.0), dark);
      arm.position.set(x / 2, 0.05, z / 2); arm.rotation.y = Math.atan2(x, z);
      g.add(arm);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), dark);
      hub.position.set(x, 0.1, z); g.add(hub);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 14), rotorMat);
      r.position.set(x, 0.18, z); g.add(r);
      this.rotors.push(r);
    }
    const basic = (c) => bendMat(new THREE.MeshBasicMaterial({ color: c }));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), basic('#ff2a2a'));
    eye.position.set(0, -0.03, -0.38); g.add(eye);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.06), basic('#ff3b3b'));
    tail.position.set(0, 0.02, 0.43); g.add(tail);
    this.red = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), basic('#ff2a2a'));
    this.red.position.set(-0.16, 0.33, 0); g.add(this.red);
    this.blue = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), basic('#2a7bff'));
    this.blue.position.set(0.16, 0.33, 0); g.add(this.blue);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 3.4, 18, 1, true).translate(0, -1.7, 0),
      bendMat(new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })),
    );
    beam.rotation.x = 0.8; g.add(beam);
    this.d = 12; this.x = 0;
    g.visible = false;
    scene.add(g);
  }

  // mode: 'far' | 'near' | 'catch'
  update(dt, t, p, mode) {
    const td = mode === 'catch' ? 1.0 : mode === 'near' ? 3.1 : 12;
    this.d += (td - this.d) * Math.min(1, (mode === 'far' ? 1.3 : 4.5) * dt);
    this.x += (p.x - this.x) * Math.min(1, 5 * dt);
    const g = this.group;
    g.visible = this.d < 10;
    if (!g.visible) return;
    g.position.set(this.x, p.y + (mode === 'catch' ? 2.0 : 2.6) + Math.sin(t * 6) * 0.1, p.z + this.d);
    g.rotation.z = (p.x - this.x) * -0.2;
    for (const r of this.rotors) r.rotation.y += dt * 40;
    const b = ((t * 7) | 0) % 2 === 0;
    this.red.visible = b; this.blue.visible = !b;
  }
}
