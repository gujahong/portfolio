export const MUSIC = {
  level: 0.5,
  fadeIn: 3.0, fadeOut: 1.2,
};
const embedded = (p) => (window.__EMBED && window.__EMBED[p]) || p;
export function createMusic({ sfx, on = true }) {
  const buffers = new Map();
  let enabled = on;
  let bus = null;
  let now = null;
  let wanted = null;
  function ready() {
    if (!sfx.ctx) return false;
    if (!bus) {
      bus = sfx.ctx.createGain();
      bus.gain.value = enabled && !document.hidden ? 1 : 0;
      bus.connect(sfx.out || sfx.ctx.destination);
      document.addEventListener('visibilitychange', busLevel);
    }
    return true;
  }
  function ramp(param, to, sec) {
    const t = sfx.ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(to, t + Math.max(0.02, sec));
  }
  function busLevel() { if (bus) ramp(bus.gain, enabled && !document.hidden ? 1 : 0, 0.5); }
  function load(path) {
    if (!buffers.has(path)) {
      buffers.set(path, (async () => {
        try {
          const r = await fetch(embedded(path));
          if (!r.ok) return null;
          return await sfx.ctx.decodeAudioData(await r.arrayBuffer());
        } catch (e) { console.info('음악을 못 열었어요:', path); return null; }
      })());
    }
    return buffers.get(path);
  }
  function drop(N, fade) {
    if (!N) return;
    ramp(N.gain.gain, 0, fade);
    try { N.src.stop(sfx.ctx.currentTime + fade + 0.1); } catch (e) {   }
  }
  const api = {
    get path() { return now ? now.path : null; },
    get level() { return now ? now.gain.gain.value : 0; },
    get on() { return enabled; },
    preload(path) { if (ready()) return load(path); return Promise.resolve(null); },
    async play(path, { level = MUSIC.level, fade = MUSIC.fadeIn, loop = true } = {}) {
      wanted = path;
      if (!ready()) return false;
      if (now && now.path === path) { now.level = level; ramp(now.gain.gain, level * now.duck, fade); return true; }
      const buf = await load(path);
      if (!buf || wanted !== path) return false;
      const src = sfx.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = loop;
      const gain = sfx.ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain).connect(bus);
      src.start();
      drop(now, Math.min(fade, MUSIC.fadeOut));
      now = { src, gain, path, level, duck: 1 };
      ramp(gain.gain, level, fade);
      return true;
    },
    rate(k, sec) { if (now) ramp(now.src.playbackRate, k, sec) },
    duck(k, sec = 0.6) { if (now) { now.duck = k; ramp(now.gain.gain, now.level * k, sec); } },
    stop(fade = MUSIC.fadeOut) { wanted = null; drop(now, fade); now = null; },
    setOn(v) { enabled = v; busLevel(); },
  };
  return api;
}
