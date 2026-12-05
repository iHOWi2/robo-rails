import * as THREE from 'three';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function speckle(g, w, h, n, colors, min = 1, max = 3) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(Math.random() * colors.length) | 0];
    const s = min + Math.random() * (max - min);
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

// Gravel bed with wooden sleepers under each lane. Covers W units across, 2 units along.
export function trackTexture(W, laneXs) {
  const [c, g] = canvas(512, 128);
  g.fillStyle = '#756c62'; g.fillRect(0, 0, 512, 128);
  speckle(g, 512, 128, 3200, ['#8f8679', '#5d564e', '#80776c', '#4f4943', '#9c9285', '#6a6258'], 1, 3.5);
  const px = 512 / W;
  for (const lx of laneXs) {
    const cx = (lx + W / 2) * px;
    for (let k = 0; k < 2; k++) {
      const y = 18 + k * 64;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(cx - 1.02 * px, y - 2, 2.04 * px, 32);
      g.fillStyle = '#56412f'; g.fillRect(cx - px, y, 2 * px, 28);
      g.fillStyle = '#6a5340'; g.fillRect(cx - px, y + 3, 2 * px, 5);
      g.fillStyle = '#3f2f22'; g.fillRect(cx - px, y + 22, 2 * px, 6);
    }
  }
  return tex(c);
}

export function facadeTexture(wall, dark, lit) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 500, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.05)'], 2, 7);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const px = x * 64 + 14, py = y * 64 + 10;
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(px - 3, py - 3, 42, 50);
    g.fillStyle = Math.random() < 0.28 ? lit : dark; g.fillRect(px, py, 36, 42);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(px, py, 36, 7);
    g.fillStyle = wall; g.fillRect(px + 17, py, 2, 42);
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(px - 3, py + 44, 42, 3);
  }
  return tex(c);
}

// Concrete wall with abstract colourful shapes.
export function muralTexture() {
  const [c, g] = canvas(512, 64);
  g.fillStyle = '#a2a8ae'; g.fillRect(0, 0, 512, 64);
  speckle(g, 512, 64, 900, ['#939aa1', '#b0b6bc', '#868d94'], 1, 3);
  const cols = ['#ff5a5f', '#ffb400', '#00c2a8', '#3d7eff', '#b14cff', '#ff7ac6', '#7bd32a'];
  for (let i = 0; i < 9; i++) {
    const x = Math.random() * 480, col = cols[(Math.random() * cols.length) | 0];
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 5; g.globalAlpha = 0.9;
    const k = (Math.random() * 4) | 0;
    if (k === 0) { g.beginPath(); g.arc(x, 34, 9 + Math.random() * 13, 0, 7); g.fill(); }
    else if (k === 1) { g.beginPath(); for (let j = 0; j < 7; j++) g.lineTo(x + j * 10, j % 2 ? 16 : 50); g.stroke(); }
    else if (k === 2) { g.fillRect(x, 14, 40 + Math.random() * 30, 9); g.fillRect(x + 10, 29, 40, 9); g.fillRect(x - 6, 44, 50, 8); }
    else { g.beginPath(); g.moveTo(x, 54); g.lineTo(x + 22, 12); g.lineTo(x + 44, 54); g.closePath(); g.fill(); }
  }
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, 512, 4);
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 58, 512, 6);
  const t = tex(c);
  t.repeat.set(2, 1);
  return t;
}

export function skyTexture() {
  const [c, g] = canvas(256, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#2b7be0');
  gr.addColorStop(0.36, '#6fbcff');
  gr.addColorStop(0.56, '#d3ecff');
  gr.addColorStop(1, '#d3ecff');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  const sg = g.createRadialGradient(196, 120, 4, 196, 120, 130);
  sg.addColorStop(0, 'rgba(255,252,230,1)');
  sg.addColorStop(0.1, 'rgba(255,246,205,0.6)');
  sg.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = sg; g.fillRect(0, 0, 256, 512);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [x, y, s] of [[40, 90, 1], [130, 50, 0.7], [215, 205, 0.9], [70, 200, 0.6], [150, 150, 0.5]]) {
    for (const [dx, dy, r] of [[0, 0, 16], [18, -5, 20], [40, 0, 15], [20, 6, 18]]) {
      g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s * 1.25, r * s * 0.6, 0, 0, 7); g.fill();
    }
  }
  return tex(c, false);
}

export function glowTexture() {
  const [c, g] = canvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return tex(c, false);
}

const ICON_COLORS = {
  magnet: ['#ff6b6b', '#c81e3a'],
  double: ['#ffd84a', '#f08a00'],
  shield: ['#6fe3ff', '#0a84c8'],
  boots: ['#9be15d', '#2f9e3a'],
  rocket: ['#c69bff', '#6a35d6'],
};

export function iconCanvas(kind) {
  const [c, g] = canvas(128, 128);
  const col = ICON_COLORS[kind];
  const gr = g.createRadialGradient(54, 44, 6, 64, 64, 62);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.22, col[0]); gr.addColorStop(1, col[1]);
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
  g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.stroke();
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'magnet') {
    g.lineWidth = 17; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(41, 92); g.lineTo(41, 62); g.arc(64, 62, 23, Math.PI, 0); g.lineTo(87, 92); g.stroke();
    g.strokeStyle = col[1];
    g.beginPath(); g.moveTo(41, 80); g.lineTo(41, 93); g.moveTo(87, 80); g.lineTo(87, 93); g.stroke();
  } else if (kind === 'double') {
    g.font = '900 62px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('x2', 64, 68);
  } else if (kind === 'shield') {
    g.beginPath(); g.moveTo(64, 26); g.lineTo(97, 38); g.lineTo(97, 64); g.quadraticCurveTo(97, 92, 64, 106);
    g.quadraticCurveTo(31, 92, 31, 64); g.lineTo(31, 38); g.closePath(); g.fill();
    g.fillStyle = col[1]; g.beginPath(); g.moveTo(64, 40); g.lineTo(84, 47); g.lineTo(84, 64); g.quadraticCurveTo(84, 82, 64, 91); g.closePath(); g.fill();
  } else if (kind === 'boots') {
    g.lineWidth = 15;
    g.beginPath(); g.moveTo(37, 64); g.lineTo(64, 38); g.lineTo(91, 64); g.moveTo(37, 94); g.lineTo(64, 68); g.lineTo(91, 94); g.stroke();
  } else {
    g.beginPath(); g.moveTo(64, 20); g.quadraticCurveTo(90, 48, 81, 84); g.lineTo(47, 84); g.quadraticCurveTo(38, 48, 64, 20); g.fill();
    g.beginPath(); g.moveTo(47, 66); g.lineTo(30, 94); g.lineTo(50, 86); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(81, 66); g.lineTo(98, 94); g.lineTo(78, 86); g.closePath(); g.fill();
    g.fillStyle = '#ffd54a'; g.beginPath(); g.moveTo(54, 88); g.lineTo(64, 112); g.lineTo(74, 88); g.closePath(); g.fill();
    g.fillStyle = col[1]; g.beginPath(); g.arc(64, 54, 9, 0, 7); g.fill();
  }
  return c;
}
