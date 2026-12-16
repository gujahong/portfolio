import * as THREE from 'three';
const STEAM = {
  color: '#ffffff',
  emissive: '#857868',
  opacity: 0.95,
  ramp: [212, 238, 255],
  wave: 0.0055,
  waveHz: 0.5,
  waveLen: 1.1,
  sway: 0.08,
  swayHz: [0.29, 0.51],
  twist: 0.22,
  puff: [2.4, 4.0],
  puffDur: 1.5,
  puffAmt: 0.13,
  voxel: { cell: 1 / 64, wave: 1.0 / 64, fps: 8 },
};
const FOAM = {
  breathe: [0.05, 0.025],
  breatheHz: [0.55, 1.7],
  dripHz: 0.33,
  drip: 0.14,
};
const POP = {
  life: [1.5, 2.4],
  grow: 0.7,
  swell: 1.4,
};
const BUBBLE = {
  life: [1.7, 2.7],
  y0: 0.035,
  y1: 0.205,
  wobble: 0.0022,
};
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (r) => rand(r[0], r[1]);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeIn = (k) => k * k;
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export function createDrinkFx(opts = {}) {
  const reduce = () => (opts.reduceMotion ? opts.reduceMotion() : false);
  const rigs = new Map();
  let time = 0;
  function children(root, prefix) {
    const out = [];
    root.traverse((o) => { if (o !== root && o.name && o.name.startsWith(prefix) && !o.userData.isOutline) out.push(o); });
    return out;
  }
  const base = (o) => {
    if (!o.userData.fxBase) o.userData.fxBase = { p: o.position.clone(), s: o.scale.clone(), r: o.rotation.clone() };
    const b = o.userData.fxBase;
    return { o, p: b.p, s: b.s, r: b.r };
  };
  let steamRamp = null;
  function makeSteamMat(height, ph, voxel = false) {
    if (!steamRamp) {
      const v = STEAM.ramp;
      const data = new Uint8Array(v.length * 4);
      v.forEach((x, i) => data.set([x, x, x, 255], i * 4));
      steamRamp = new THREE.DataTexture(data, v.length, 1);
      steamRamp.minFilter = steamRamp.magFilter = THREE.NearestFilter;
      steamRamp.needsUpdate = true;
    }
    const V = STEAM.voxel;
    const u = {
      uTime: { value: 0 }, uAmp: { value: voxel ? V.wave : STEAM.wave }, uH: { value: Math.max(height, 1e-3) }, uPh: { value: ph },
      uSnap: { value: voxel ? V.cell : 0 }, uFps: { value: voxel ? V.fps : 0 },
    };
    const mat = new THREE.MeshToonMaterial({
      color: STEAM.color, emissive: STEAM.emissive, gradientMap: steamRamp, transparent: true, opacity: STEAM.opacity,
    });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'uniform float uTime;\nuniform float uAmp;\nuniform float uH;\nuniform float uPh;\nuniform float uSnap;\nuniform float uFps;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float fxT = uFps > 0.0 ? floor(uTime * uFps) / uFps : uTime;
        float fxH = clamp(transformed.y / uH, 0.0, 1.0);
        float fxK = pow(fxH, 1.25);
        float fxP = 6.2831853 * (${STEAM.waveHz.toFixed(3)} * fxT + uPh) - fxH * 6.2831853 * ${STEAM.waveLen.toFixed(3)};
        vec2 fxD = vec2(uAmp * fxK * sin(fxP), uAmp * 0.55 * fxK * cos(fxP * 0.8 + 1.3));
        if (uSnap > 0.0) fxD = floor(fxD / uSnap + 0.5) * uSnap;
        transformed.x += fxD.x;
        transformed.z += fxD.y;`,
      );
    };
    mat.userData.fx = true;
    mat.userData.uniforms = u;
    return mat;
  }
  function attach(root) {
    if (!root || rigs.has(root)) return;
    const rig = { steam: [], blobs: [], pops: [], drips: [], bubbles: [] };
    for (const o of children(root, 'steam_')) {
      if (!o.isMesh) continue;
      o.geometry.computeBoundingBox();
      const voxel = !!(o.material && o.material.userData && o.material.userData.theme === 'cyberpunk');
      const mat = makeSteamMat(o.geometry.boundingBox.max.y, Math.random(), voxel);
      o.material = mat;
      o.castShadow = false;
      o.receiveShadow = false;
      o.renderOrder = 2;
      rig.steam.push({
        ...base(o), mat, u: mat.userData.uniforms,
        ph: [Math.random(), Math.random(), Math.random()],
        puffT: -1, nextPuff: time + pick(STEAM.puff) * 0.5,
      });
    }
    for (const o of children(root, 'foam_blob_')) {
      const b = base(o);
      b.ph = [Math.random(), Math.random()];
      if (o.geometry) { o.geometry.computeBoundingSphere(); b.R = o.geometry.boundingSphere.radius * o.scale.x; }
      else b.R = 0.03;
      rig.blobs.push(b);
    }
    for (const o of children(root, 'foam_drip_')) rig.drips.push({ ...base(o), ph: Math.random() });
    children(root, 'foam_pop_').forEach((o, i) => {
      const p = { ...base(o) };
      p.dur = pick(POP.life);
      p.t0 = time - p.dur * (i / 4 + rand(0, 0.15));
      rig.pops.push(p);
    });
    for (const o of children(root, 'bubble_')) {
      const b = { ...base(o), dur: pick(BUBBLE.life), ph: Math.random() };
      const k = clamp01((b.p.y - BUBBLE.y0) / (BUBBLE.y1 - BUBBLE.y0));
      b.t0 = time - k * b.dur;
      rig.bubbles.push(b);
    }
    const n = rig.steam.length + rig.blobs.length + rig.pops.length + rig.drips.length + rig.bubbles.length;
    if (n) rigs.set(root, rig);
  }
  function detach(root) {
    const rig = rigs.get(root);
    if (!rig) return;
    for (const w of rig.steam) w.mat.dispose();
    rigs.delete(root);
  }
  function respawnPop(p, blobs) {
    if (blobs.length) {
      const b = blobs[(Math.random() * blobs.length) | 0];
      const a = rand(0, TAU);
      const up = rand(0.55, 0.9);
      const side = Math.sqrt(1 - up * up);
      p.o.position.set(
        b.p.x + Math.cos(a) * side * b.R * 0.95,
        b.p.y + up * b.R * 0.95,
        b.p.z + Math.abs(Math.sin(a)) * side * b.R * 0.95,
      );
    }
    p.dur = pick(POP.life);
    p.size = rand(0.75, 1.25);
  }
  let dtLast = 0;
  function updateRig(rig, still) {
    const t = time;
    for (const w of rig.steam) {
      if (still) {
        w.u.uTime.value = 0;
        w.o.scale.copy(w.s);
        w.o.rotation.copy(w.r);
        continue;
      }
      w.u.uTime.value = t;
      if (w.puffT < 0 && t >= w.nextPuff) w.puffT = 0;
      let puff = 0;
      if (w.puffT >= 0) {
        w.puffT += dtLast;
        const k = w.puffT / STEAM.puffDur;
        puff = k < 0.3 ? easeOut(k / 0.3) : 1 - smooth(0.3, 1, k);
        if (k >= 1) { w.puffT = -1; w.nextPuff = t + pick(STEAM.puff); }
      }
      const breathe = 0.035 * Math.sin(TAU * (0.43 * t + w.ph[0]));
      const sy = 1 + breathe + STEAM.puffAmt * puff;
      const sx = 1 - breathe * 0.5 - 0.07 * puff;
      w.o.scale.set(w.s.x * sx, w.s.y * sy, w.s.z * sx);
      const sw = STEAM.sway * (0.65 * Math.sin(TAU * (STEAM.swayHz[0] * t + w.ph[1])) + 0.35 * Math.sin(TAU * (STEAM.swayHz[1] * t + w.ph[2])));
      w.o.rotation.set(
        w.r.x + sw * 0.4,
        w.r.y + STEAM.twist * Math.sin(TAU * (0.11 * t + w.ph[0])),
        w.r.z + sw,
      );
    }
    for (const b of rig.blobs) {
      const s = still ? 1 : 1
        + FOAM.breathe[0] * Math.sin(TAU * (FOAM.breatheHz[0] * t + b.ph[0]))
        + FOAM.breathe[1] * Math.sin(TAU * (FOAM.breatheHz[1] * t + b.ph[1]));
      const sq = still ? 0 : 0.02 * Math.sin(TAU * (0.9 * t + b.ph[1]));
      b.o.scale.set(b.s.x * s * (1 + sq), b.s.y * s * (1 - sq), b.s.z * s * (1 + sq));
    }
    for (const d of rig.drips) {
      const s = still ? 1 : 1 + FOAM.drip * (0.5 + 0.5 * Math.sin(TAU * (FOAM.dripHz * t + d.ph)));
      d.o.scale.set(d.s.x * (1 + (s - 1) * 0.25), d.s.y * s, d.s.z * (1 + (s - 1) * 0.25));
    }
    for (const p of rig.pops) {
      if (p.size === undefined) p.size = 1;
      let k = (t - p.t0) / p.dur;
      if (still) k = 0.5;
      else if (k >= 1) { p.t0 = t; k = 0; respawnPop(p, rig.blobs); }
      let s;
      if (k < POP.grow) s = easeOut(k / POP.grow);
      else if (k < 0.9) s = 1 + (POP.swell - 1) * easeIn((k - POP.grow) / (0.9 - POP.grow));
      else s = POP.swell * (1 - easeOut((k - 0.9) / 0.1));
      s *= p.size;
      p.o.scale.set(p.s.x * s, p.s.y * s, p.s.z * s);
      p.o.visible = s > 0.02;
    }
    for (const b of rig.bubbles) {
      let k = (t - b.t0) / b.dur;
      if (still) k = clamp01((b.p.y - BUBBLE.y0) / (BUBBLE.y1 - BUBBLE.y0));
      else if (k >= 1) { b.t0 = t; b.dur = pick(BUBBLE.life); k = 0; }
      const y = BUBBLE.y0 + (BUBBLE.y1 - BUBBLE.y0) * (k * k * 0.35 + k * 0.65);
      const wob = BUBBLE.wobble * Math.sin(TAU * (1.6 * t + b.ph));
      b.o.position.set(b.p.x + wob, y, b.p.z);
      const s = (0.55 + 0.6 * k) * smooth(0, 0.1, k) * (1 - smooth(0.88, 1, k));
      b.o.scale.set(b.s.x * s, b.s.y * s, b.s.z * s);
      b.o.visible = s > 0.02;
    }
  }
  function update(dt) {
    dtLast = Math.min(dt, 0.1);
    time += dtLast;
    const still = reduce();
    for (const [root, rig] of rigs) {
      if (!root.parent) continue;
      updateRig(rig, still);
    }
  }
  function seek(t) {
    const roots = [...rigs.keys()];
    for (const r of roots) detach(r);
    time = 0;
    for (const r of roots) attach(r);
    const step = 1 / 60;
    while (time < t) update(step);
  }
  return { attach, detach, update, seek, get time() { return time; } };
}
