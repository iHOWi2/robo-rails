// Swipe + keyboard input. Emits: left, right, up, down, pause.
export class Input {
  constructor(cb) {
    let sx = 0, sy = 0, id = null, fired = false;
    const TH = 22;
    const isUi = (e) => e.target && e.target.closest && e.target.closest('button, .screen');

    window.addEventListener('pointerdown', (e) => {
      if (isUi(e)) return;
      id = e.pointerId; sx = e.clientX; sy = e.clientY; fired = false;
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || fired) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < TH && Math.abs(dy) < TH) return;
      fired = true;
      cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    }, { passive: true });

    const end = (e) => { if (e.pointerId === id) id = null; };
    window.addEventListener('pointerup', end, { passive: true });
    window.addEventListener('pointercancel', end, { passive: true });
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    const keys = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
      ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down',
      Escape: 'pause', KeyP: 'pause',
    };
    window.addEventListener('keydown', (e) => {
      const a = keys[e.code];
      if (!a || e.repeat) return;
      e.preventDefault();
      cb(a);
    });
  }
}
