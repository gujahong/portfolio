const SAMPLES = ['beep', 'boing', 'bonk', 'bounce', 'crash', 'fire', 'fireplace', 'glass', 'mug', 'servo', 'slash', 'splat', 'squeak', 'whistle'];
export const MIX = { made: 2.7, file: 0.85, limit: { threshold: -8, knee: 6, ratio: 20, attack: 0.002, release: 0.12 } };
export class Sfx {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.master = null;
    this.files = null;
    this.noise = null;
    this.buffers = {};
  }
  unlock() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    this.ctx = new AC();
    this._wire();
  }
  _wire() {
    this.out = this.ctx.createDynamicsCompressor();
    for (const [k, v] of Object.entries(MIX.limit)) this.out[k].value = v;
    this.out.connect(this.ctx.destination);
    this.master = this.ctx.createGain();
    this.master.gain.value = MIX.made;
    this.master.connect(this.out);
    this.files = this.ctx.createGain();
    this.files.gain.value = MIX.file;
    this.files.connect(this.out);
    const len = this.ctx.sampleRate * 1.5;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  _env(gain, t, peak, attack, release) {
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  }
  blip(freq = 520) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = freq * (0.96 + Math.random() * 0.08);
    const g = this.ctx.createGain();
    this._env(g, t, 0.03, 0.004, 0.045);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.06);
  }
  tick() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(1300, t);
    o.frequency.exponentialRampToValueAtTime(700, t + 0.05);
    const g = this.ctx.createGain();
    this._env(g, t, 0.08, 0.003, 0.06);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.08);
  }
  _noiseBurst({ dur, from, to, peak, q = 1.2, pan = 0, type = 'bandpass' }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) p.pan.value = pan;
    src.connect(f).connect(g);
    (p ? g.connect(p) : g).connect(this.master);
    src.start(t, Math.random() * 0.4);
    src.stop(t + dur + 0.05);
  }
  swish(dur = 0.7, pan = 0) {
    this._noiseBurst({ dur, from: 700, to: 2800, peak: 0.16, q: 0.9, pan });
  }
  whoosh() {
    this._noiseBurst({ dur: 0.8, from: 300, to: 1600, peak: 0.12, q: 0.7, pan: 0.5, type: 'lowpass' });
  }
  thud(size = 0.5, pan = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const vary = 1 + (Math.random() * 2 - 1) * 0.07;
    const vol = 1 + (Math.random() * 2 - 1) * 0.15;
    const f0 = (210 - size * 120) * vary;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + 0.14);
    const g = this.ctx.createGain();
    this._env(g, t, (0.09 + size * 0.08) * vol, 0.004, 0.16 + size * 0.12);
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) p.pan.value = pan;
    o.connect(g);
    (p ? g.connect(p) : g).connect(this.master);
    o.start(t);
    o.stop(t + 0.4);
    this._noiseBurst({ dur: 0.07, from: 1800 * vary, to: 700 * vary, peak: 0.05 * vol, q: 1.4, pan });
  }
  flip(level = 1) {
    this._noiseBurst({
      dur: 0.09 + Math.random() * 0.03,
      from: 2600 + Math.random() * 900,
      to: 5200 + Math.random() * 900,
      peak: 0.05 * level,
      q: 0.8,
      pan: -0.3,
      type: 'bandpass',
    });
  }
  rollTick() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 2300 * (0.97 + Math.random() * 0.06);
    const g = this.ctx.createGain();
    this._env(g, t, 0.025, 0.002, 0.03);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.05);
  }
  printer(dur = 0.15, pan = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(92 + Math.random() * 12, t);
    o.frequency.linearRampToValueAtTime(118 + Math.random() * 10, t + dur);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 850;
    f.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.015);
    g.gain.setValueAtTime(0.05, t + Math.max(0.02, dur - 0.03));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) p.pan.value = pan;
    o.connect(f).connect(g);
    (p ? g.connect(p) : g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
    this._noiseBurst({ dur, from: 3400, to: 2600, peak: 0.025, q: 2.2, pan });
  }
  stamp(pan = 0) {
    if (!this.ctx) return;
    this.thud(0.75, pan);
    this._noiseBurst({ dur: 0.09, from: 1500, to: 450, peak: 0.13, q: 0.9, pan });
  }
  pop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(420, t);
    o.frequency.exponentialRampToValueAtTime(980, t + 0.09);
    const g = this.ctx.createGain();
    this._env(g, t, 0.08, 0.005, 0.12);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.18);
  }
  sparkle() {
    if (!this.ctx) return;
    const notes = [1046.5, 1318.5, 1568, 2093];
    notes.forEach((freq, i) => {
      const t = this.ctx.currentTime + i * 0.07;
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.5);
    });
  }
  clink(pan = 0, pitch = 1) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan; p.connect(this.master); }
    const out = p || this.master;
    const ring = (t, f0, level) => {
      [[1, 0.1, 0.9], [2.76, 0.05, 0.45], [5.4, 0.025, 0.22]].forEach(([mul, peak, rel]) => {
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f0 * mul;
        const g = this.ctx.createGain();
        this._env(g, t, peak * level, 0.002, rel);
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + rel + 0.05);
      });
    };
    const f0 = 1500 * pitch * (0.97 + Math.random() * 0.06);
    ring(t0, f0, 1);
    ring(t0 + 0.035, f0 * 1.07, 0.55);
    this._noiseBurst({ dur: 0.05, from: 5200, to: 2600, peak: 0.06, q: 1.6, pan });
  }
  slideLoop(pan = 0) {
    if (!this.ctx) return { set() {}, stop() {} };
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.7;
    f.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) p.pan.value = pan;
    src.connect(f).connect(g);
    (p ? g.connect(p) : g).connect(this.master);
    src.start(t, Math.random() * 0.5);
    let done = false;
    return {
      set(level, panNow) {
        if (done) return;
        const now = ctx.currentTime;
        g.gain.setTargetAtTime(Math.max(0.0001, 0.07 * level), now, 0.04);
        f.frequency.setTargetAtTime(350 + 1500 * level, now, 0.05);
        if (p && panNow !== undefined) p.pan.setTargetAtTime(panNow, now, 0.05);
      },
      stop() {
        if (done) return;
        done = true;
        const now = ctx.currentTime;
        g.gain.setTargetAtTime(0.0001, now, 0.05);
        src.stop(now + 0.4);
      },
    };
  }
  pull(level = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 520 + level * 70;
    const g = this.ctx.createGain();
    this._env(g, t, 0.05, 0.002, 0.04);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.06);
  }
  neon(dur = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 118;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100;
    f.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    [[0.0, 0.03], [0.05, 0.004], [0.08, 0.035], [0.13, 0.006], [0.16, 0.03]].forEach(([dt, v]) => g.gain.setValueAtTime(v, t + dt));
    g.gain.setValueAtTime(0.03, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  cloche(pan = 0) {
    if (!this.ctx) return;
    this.clink(pan, 0.62);
    this._noiseBurst({ dur: 0.5, from: 4200, to: 1800, peak: 0.05, q: 0.6, pan, type: 'highpass' });
  }
  sizzle(dur = 1.4, pan = 0) {
    if (!this.ctx) return;
    const n = Math.max(4, Math.round(dur * 16));
    for (let i = 0; i < n; i++) {
      const at = (i / n) * dur * 1000 + Math.random() * 60;
      setTimeout(() => this._noiseBurst({ dur: 0.05 + Math.random() * 0.07, from: 5200 + Math.random() * 2500, to: 3000, peak: 0.035 + Math.random() * 0.04, q: 0.8, pan, type: 'highpass' }), at);
    }
    this._noiseBurst({ dur, from: 2400, to: 3600, peak: 0.022, q: 0.5, pan, type: 'bandpass' });
  }
  _metal(t, f0, level, rel, out) {
    [[1, 0.07, 1], [2.32, 0.035, 0.6], [4.25, 0.018, 0.35], [6.8, 0.008, 0.2]].forEach(([mul, peak, rk]) => {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f0 * mul;
      const g = this.ctx.createGain();
      this._env(g, t, Math.max(0.0002, peak * level), 0.002, rel * rk);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + rel * rk + 0.05);
    });
  }
  _out(pan, to = this.master) {
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan; p.connect(to); }
    return p || to;
  }
  porcelain(pan = 0) {
    if (!this.ctx) return;
    this._metal(this.ctx.currentTime, 2600 * (0.97 + Math.random() * 0.06), 0.35, 0.18, this._out(pan));
  }
  rattle(dur = 0.24, pan = 0, big = false) {
    if (!this.ctx) return;
    const beats = big ? 3 : 1;
    const out = this._out(pan);
    for (let i = 0; i < beats; i++) {
      const t0 = this.ctx.currentTime + (dur / beats) * i;
      const lv = 0.45 + 0.55 * ((i + 1) / beats);
      for (let j = 0; j < 3; j++) this._metal(t0 + j * 0.045 + Math.random() * 0.01, 1850 * (0.95 + Math.random() * 0.1), 0.38 * lv, 0.12, out);
    }
  }
  clocheLift(pan = 0, big = false, down = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const out = this._out(pan);
    const f0 = (down ? 720 : 880) * (0.98 + Math.random() * 0.04);
    this._metal(t + (down ? 0.0 : 0.05), f0, down ? 0.7 : big ? 1.25 : 1, down ? 0.5 : 1.3, out);
    this._noiseBurst({ dur: down ? 0.12 : 0.26, from: 2600, to: 900, peak: 0.035, q: 1.1, pan, type: 'bandpass' });
  }
  steam(dur = 1.0, pan = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.setValueAtTime(3800, t);
    f.frequency.exponentialRampToValueAtTime(6500, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this._out(pan));
    src.start(t, Math.random() * 0.3);
    src.stop(t + dur + 0.05);
  }
  shimmer(big = false) {
    if (!this.ctx) return;
    const base = [1568, 1760, 2093, 2349, 2637, 3136, 3520];
    const n = big ? 9 : 6;
    const out = this._out(0);
    for (let i = 0; i < n; i++) {
      const t = this.ctx.currentTime + 0.02 + i * (big ? 0.05 : 0.045) + Math.random() * 0.015;
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = base[i % base.length] * (i >= base.length ? 2 : 1) * (0.995 + Math.random() * 0.01);
      const g = this.ctx.createGain();
      this._env(g, t, 0.032 * (1 - i / (n * 1.6)), 0.004, 0.32);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.4);
    }
  }
  riser(dur = 0.7) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(3200, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.12);
  }
  boomTada() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(92, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.5);
    const g = this.ctx.createGain();
    this._env(g, t, 0.16, 0.006, 0.6);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.7);
    this._noiseBurst({ dur: 0.12, from: 900, to: 250, peak: 0.05, q: 0.8, type: 'lowpass' });
    const chord = (at, len, level, notes) => {
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(900, at);
      f.frequency.exponentialRampToValueAtTime(2600, at + 0.06);
      f.frequency.exponentialRampToValueAtTime(1200, at + len);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, at);
      cg.gain.exponentialRampToValueAtTime(level, at + 0.025);
      cg.gain.setValueAtTime(level * 0.8, at + len * 0.6);
      cg.gain.exponentialRampToValueAtTime(0.0001, at + len);
      f.connect(cg).connect(this.master);
      for (const hz of notes) {
        for (const det of [-6, 6]) {
          const s = this.ctx.createOscillator();
          s.type = 'sawtooth';
          s.frequency.value = hz;
          s.detune.value = det;
          s.connect(f);
          s.start(at);
          s.stop(at + len + 0.05);
        }
      }
    };
    chord(t + 0.1, 0.14, 0.022, [392, 523.25, 659.25]);
    chord(t + 0.27, 0.75, 0.026, [523.25, 659.25, 783.99, 1046.5]);
  }
  loadSamples() {
    if (!this.ctx || this._samplesP) return this._samplesP || Promise.resolve();
    this._samplesP = Promise.all(SAMPLES.map(async (n) => {
      const path = `assets/sfx/${n}.ogg`;
      try {
        const r = await fetch((window.__EMBED && window.__EMBED[path]) || path);
        if (r.ok) this.buffers[n] = await this.ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) { console.info('소리를 못 열었어요:', path); }
    }));
    return this._samplesP;
  }
  sample(name, { vol = 0.5, rate = 1, pan = 0, loop = false, fade = 0 } = {}) {
    const buf = this.ctx && this.buffers[name];
    if (!buf) return { stop() {} };
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = loop;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(fade ? 0.0001 : vol, t);
    if (fade) g.gain.linearRampToValueAtTime(vol, t + fade);
    src.connect(g).connect(this._out(Math.max(-1, Math.min(1, pan)), this.files));
    src.start(t);
    return {
      stop: (sec = 0.2) => {
        const now = this.ctx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(g.gain.value, now);
        g.gain.linearRampToValueAtTime(0, now + sec);
        try { src.stop(now + sec + 0.05); } catch (e) {   }
      },
    };
  }
}
