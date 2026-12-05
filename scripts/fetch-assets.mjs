// Downloads third-party CC0 assets at build time (kept out of git).
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { dirname } from 'node:path';

const files = [
  {
    out: 'public/models/robot.glb',
    min: 200000,
    urls: [
      'https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/gltf/RobotExpressive/RobotExpressive.glb',
      'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/RobotExpressive/RobotExpressive.glb',
    ],
  },
];

for (const f of files) {
  try {
    const s = await stat(f.out);
    if (s.size >= f.min) { console.log('ok (cached)', f.out); continue; }
  } catch {}
  let done = false;
  for (const url of f.urls) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < f.min) throw new Error('file too small: ' + buf.length);
      await mkdir(dirname(f.out), { recursive: true });
      await writeFile(f.out, buf);
      console.log('downloaded', f.out, buf.length, 'bytes');
      done = true;
      break;
    } catch (e) {
      console.warn('failed', url, e.message);
    }
  }
  if (!done) { console.error('could not download', f.out); process.exit(1); }
}
