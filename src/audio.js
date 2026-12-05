// All sound is synthesised with WebAudio: no audio files.
const CHORDS = [
  { root: 110.0, notes: [220.0, 261.63, 329.63, 440.0] },
  { root: 87.31, notes: [174.61, 220.0, 261.63, 349.23] },
  { root: 130.81, notes: [196.0, 261.63, 329.63, 392.0] },
  { root: 98.0, notes: [196.0, 246.94, 293.66, 392.0] },
];
const ARP = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 1, 2];
const E5 = 659.25, G5 = 783.99, A5 = 880.0, C6 = 1046.5, D5 = 587.33, B4 = 493.88, A4 = 440.0;
const LEAD = [
  A5, 0, 0, E5, 0, 0, G5, 0, A5, 0, C6, 0, A5, 0, G5, 0,
  A5, 0, 0, C6, 0, 0, A5, 0, G5, 0, E5, 0, 0, 0, 0, 0,
  G5, 0, 0, E5, 0, 0, D5, 0, E5, 0, G5, 0, E5, 0, D5, 0,
  D5, 0, 0, B4, 0, 0, D5, 0, E5, 0, D5, 0, B4, 0, A4, 0,
];

export class Sound {
  constructor() {
    this.ctx = null; this.sfxOn = true; this.musicOn = true;
    this.timer = null; this.step = 0; this.nextT = 0; this.bpm = 132;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = 0.42; this.mus.connect(this.master);
    const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nbuf = buf;
  }

  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }

  v(dest, type, f0, f1, t, dur, vol) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
  }

  n(dest, t, dur, vol, type, freq, q = 1) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nbuf; s.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  }

  fx(fn) { if (this.ctx && this.sfxOn && this.ctx.state === 'running') fn(this.ctx.currentTime, this.sfx); }

  coin(combo) {
    this.fx((t, d) => {
      const f = 988 * Math.pow(1.0595, Math.min(combo, 12));
      this.v(d, 'square', f, 0, t, 0.07, 0.07);
      this.v(d, 'square', f * 1.335, 0, t + 0.055, 0.14, 0.07);
    });
  }
  jump() { this.fx((t, d) => this.v(d, 'sine', 280, 720, t, 0.2, 0.22)); }
  roll() { this.fx((t, d) => this.n(d, t, 0.22, 0.22, 'bandpass', 700, 0.8)); }
  swish() { this.fx((t, d) => this.n(d, t, 0.1, 0.1, 'highpass', 2500, 0.5)); }
  land() { this.fx((t, d) => this.v(d, 'sine', 140, 60, t, 0.1, 0.2)); }
  bump() { this.fx((t, d) => { this.v(d, 'sawtooth', 130, 45, t, 0.22, 0.3); this.n(d, t, 0.16, 0.3, 'lowpass', 500); }); }
  crash() { this.fx((t, d) => { this.n(d, t, 0.7, 0.7, 'lowpass', 900, 0.6); this.v(d, 'sawtooth', 95, 28, t, 0.55, 0.4); this.v(d, 'square', 60, 30, t + 0.05, 0.4, 0.25); }); }
  power() { this.fx((t, d) => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.v(d, 'triangle', f, 0, t + i * 0.07, 0.16, 0.24))); }
  powerEnd() { this.fx((t, d) => this.v(d, 'triangle', 620, 300, t, 0.25, 0.15)); }
  shield() { this.fx((t, d) => { this.v(d, 'triangle', 900, 200, t, 0.35, 0.25); this.n(d, t, 0.25, 0.25, 'highpass', 1800); }); }
  horn() { this.fx((t, d) => { this.v(d, 'sawtooth', 311, 0, t, 0.55, 0.09); this.v(d, 'sawtooth', 370, 0, t, 0.55, 0.09); }); }
  click() { this.fx((t, d) => this.v(d, 'square', 700, 0, t, 0.05, 0.08)); }
  buy() { this.fx((t, d) => [784, 988, 1175, 1568].forEach((f, i) => this.v(d, 'square', f, 0, t + i * 0.06, 0.12, 0.09))); }
  tick() { this.fx((t, d) => this.v(d, 'square', 440, 0, t, 0.09, 0.12)); }

  startMusic() {
    if (!this.ctx || this.timer || !this.musicOn) return;
    this.step = 0; this.nextT = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.sched(), 50);
  }
  stopMusic() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }

  sched() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    const spb = 60 / this.bpm / 4;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05;
    while (this.nextT < c.currentTime + 0.22) {
      this.playStep(this.step, this.nextT, spb);
      this.step = (this.step + 1) % 128;
      this.nextT += spb;
    }
  }

  playStep(s, t, spb) {
    const d = this.mus, i = s & 15, ch = CHORDS[(s >> 4) & 3];
    if (i % 4 === 0) this.v(d, 'sine', 150, 42, t, 0.16, 0.55);
    if (i % 8 === 4) this.n(d, t, 0.13, 0.3, 'bandpass', 1900, 0.7);
    if (i % 2 === 0) this.n(d, t, 0.035, i % 4 === 2 ? 0.14 : 0.07, 'highpass', 7500);
    if (i % 2 === 0) this.v(d, 'sawtooth', ch.root * (i % 8 === 6 ? 2 : 1), 0, t, spb * 1.7, 0.2);
    this.v(d, 'square', ch.notes[ARP[i]] * 2, 0, t, spb * 0.9, 0.035);
    if (s >= 64) { const f = LEAD[s - 64]; if (f) this.v(d, 'triangle', f, 0, t, spb * 2.6, 0.13); }
  }
}
