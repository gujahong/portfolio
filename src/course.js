import * as THREE from 'three';
const easeOutBack = (k, s = 1.7) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const SERVE = { from: [0.32, 0, -0.42], pop: 0.26, slide: 0.62 };
export const LIFT = {
  up: 0.2,
  held: [0.5, 0.24, -0.42],
  tiltX: -0.4, tiltZ: -0.3,
  dur: 0.5, durBig: 0.42,
  jiggle: 0.24,
  jiggleBig: 0.62,
  popDelay: 0.1,
  stow: [0.3, 0.16, -0.5], stowDur: 0.45,
};
export const COVER = { above: 0.22, tuck: 0.26, over: 0.36, drop: 0.17 };
export const ICON = { r: 0.042, rim: 1.07, thick: 0.007, lean: 0.3, pop: 0.44, popBig: 0.52, over: 2.4, rest: 1.9 };
const INNER = { color: '#aab1ba', roughness: 0.2 };
function discTexture(img, renderer) {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#fffaf2';
  g.beginPath();
  g.arc(N / 2, N / 2, N / 2, 0, Math.PI * 2);
  g.fill();
  if (img) {
    g.save();
    g.beginPath();
    g.arc(N / 2, N / 2, N * 0.465, 0, Math.PI * 2);
    g.clip();
    g.drawImage(img, 0, 0, N, N);
    g.restore();
    const rg = g.createRadialGradient(N / 2, N / 2, N * 0.4, N / 2, N / 2, N * 0.47);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(60,40,20,0.18)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(N / 2, N / 2, N * 0.47, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
export function createCloche({ parent, scene, assets, spot, sfx, reduceMotion, envMap = null, renderer = null, fx = null }) {
  const holder = parent || scene;
  const root = assets.service;
  root.position.copy(spot);
  root.visible = false;
  holder.add(root);
  const n = (name) => root.getObjectByName(name);
  const cloche = n('cloche');
  const socket = n('icon_socket');
  const steamSocket = n('steam_socket');
  const clocheRest = cloche.position.clone();
  const clocheRot = cloche.rotation.clone();
  const metals = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const m = o.material;
    if (m && /^metal_/.test(m.name) && envMap && !metals.includes(m)) {
      if (m.name === 'metal_inner') { m.color.set(INNER.color); m.roughness = INNER.roughness; }
      m.envMap = envMap;
      m.envMapIntensity = 1.0;
      m.userData.envBase = 1.0;
      m.needsUpdate = true;
      metals.push(m);
    }
  });
  const icon = new THREE.Group();
  icon.name = 'icon_disc';
  const tilt = new THREE.Group();
  tilt.rotation.x = -ICON.lean;
  icon.add(tilt);
  const sugarMat = new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.55, metalness: 0 });
  const faceMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const rimGeo = new THREE.CylinderGeometry(ICON.r * ICON.rim, ICON.r * ICON.rim, ICON.thick, 48);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, sugarMat);
  const faceGeo = new THREE.CircleGeometry(ICON.r, 64);
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.z = ICON.thick / 2 + 0.0004;
  const lift = ICON.r * ICON.rim * Math.cos(ICON.lean);
  tilt.position.y = lift;
  rim.castShadow = true; rim.receiveShadow = true;
  face.castShadow = false;
  tilt.add(rim, face);
  icon.visible = false;
  socket.add(icon);
  const textures = new Map();
  const anims = [];
  const tw = (dur, fn) => new Promise((r) => {
    const a = { t: 0, dur: Math.max(dur, 0.001), fn, r };
    anims.push(a);
    fn(0);
  });
  const wait = (sec) => tw(sec, () => {});
  const reduce = () => (reduceMotion ? reduceMotion() : false);
  let rattle = null;
  let leakK = 0;
  const tmp = new THREE.Vector3();
  function textureFor(keyOrImg, img) {
    const k = keyOrImg;
    let tex = textures.get(k);
    if (!tex) {
      tex = discTexture(typeof k === 'string' ? img : k, renderer);
      textures.set(k, tex);
      if (renderer && renderer.initTexture) renderer.initTexture(tex);
    }
    return tex;
  }
  const plateCenter = (out = new THREE.Vector3()) => out.copy(root.position);
  const api = {
    root,
    cloche,
    icon,
    steamSocket,
    get covered() { return cloche.visible && cloche.position.distanceTo(clocheRest) < 0.01; },
    preload(list) { for (const [k, img] of list) textureFor(k, img); },
    setIcon(keyOrImg, img) {
      const tex = textureFor(keyOrImg, img);
      faceMat.map = tex;
      faceMat.needsUpdate = true;
      icon.visible = false;
    },
    setEnvScale(k) { for (const m of metals) m.envMapIntensity = m.userData.envBase * k; },
    async serve() {
      cloche.position.copy(clocheRest);
      cloche.rotation.copy(clocheRot);
      cloche.scale.setScalar(1);
      cloche.visible = true;
      icon.visible = false;
      const from = spot.clone().add(new THREE.Vector3(...SERVE.from));
      root.position.copy(from);
      root.scale.setScalar(0.001);
      root.visible = true;
      if (sfx) sfx.pop();
      await tw(SERVE.pop, (k) => root.scale.setScalar(Math.max(0.001, easeOutBack(k))));
      if (sfx) sfx.swish(0.45, -0.2);
      await tw(reduce() ? 0.3 : SERVE.slide, (k) => root.position.lerpVectors(from, spot, easeOutCubic(k)));
      root.position.copy(spot);
      if (sfx) { sfx.thud(0.05, -0.1); sfx.porcelain(-0.1); }
    },
    async lift(opts = {}) {
      const r = reduce();
      const big = !!opts.big;
      if (opts.onAnticip) opts.onAnticip();
      const jig = r ? 0.12 : big ? LIFT.jiggleBig : LIFT.jiggle;
      if (sfx) sfx.rattle(jig, -0.1, big);
      await new Promise((res) => { rattle = { t: 0, dur: jig, amp: r ? 0.4 : big ? 1.25 : 0.8, beats: big ? 3 : 1, leak: big ? 1 : 0.55, r: res }; });
      if (sfx) sfx.clocheLift(-0.1, big);
      if (opts.onLift) opts.onLift();
      const from = cloche.position.clone();
      const held = new THREE.Vector3(...LIFT.held).add(clocheRest);
      const ctrl = new THREE.Vector3(clocheRest.x, clocheRest.y + LIFT.up + 0.12, clocheRest.z - 0.05);
      const dur = r ? 0.3 : big ? LIFT.durBig : LIFT.dur;
      const up = tw(dur, (k) => {
        const e = easeOutCubic(k);
        const u = 1 - e;
        cloche.position.set(
          u * u * from.x + 2 * u * e * ctrl.x + e * e * held.x,
          u * u * from.y + 2 * u * e * ctrl.y + e * e * held.y,
          u * u * from.z + 2 * u * e * ctrl.z + e * e * held.z,
        );
        const et = easeInOut(clamp01(k * 1.2));
        cloche.rotation.set(clocheRot.x + LIFT.tiltX * et, clocheRot.y, clocheRot.z + LIFT.tiltZ * et);
        leakK = Math.max(0, leakK - 0.2);
      });
      if (fx) { fx.leak(null, 0); fx.steam(api.plateTop(tmp), { count: big ? 4 : 3 }); }
      if (sfx) sfx.steam(big ? 1.4 : 1.0, -0.1);
      await wait(r ? (big ? 0.25 : 0.05) : LIFT.popDelay);
      if (fx) fx.burst(api.iconCenter(tmp), { big });
      if (sfx) sfx.shimmer(big);
      const popped = api.popIcon({ big, onPeak: opts.onPeak });
      await Promise.all([up, popped]);
    },
    async popIcon(opts = {}) {
      icon.visible = true;
      const R = ICON.rest;
      if (reduce()) { icon.scale.setScalar(R); if (opts.onPeak) opts.onPeak(); return; }
      let peaked = false;
      const P = 0.4;
      await tw(opts.big ? ICON.popBig : ICON.pop, (k) => {
        let s, d;
        if (k < P) {
          s = ICON.over * easeOutCubic(k / P);
          d = 0.3 - 0.46 * (k / P);
        } else {
          const u = k - P;
          s = R + (ICON.over - R) * Math.exp(-u * 8) * Math.cos(u * 14);
          d = -0.16 * Math.exp(-u * 7) * Math.cos(u * 16);
          if (!peaked) { peaked = true; if (opts.onPeak) opts.onPeak(); }
        }
        const sy = Math.max(0.001, s * (1 + d));
        const sx = Math.max(0.001, s / Math.sqrt(Math.max(0.2, 1 + d)));
        icon.scale.set(sx, sy, sx);
      });
      icon.scale.setScalar(R);
    },
    async stow() {
      if (!cloche.visible) return;
      const fromP = cloche.position.clone();
      const toP = clocheRest.clone().add(new THREE.Vector3(...LIFT.stow));
      const fromR = cloche.rotation.clone();
      if (sfx) sfx.swish(0.3, 0.1);
      await tw(reduce() ? 0.2 : LIFT.stowDur, (k) => {
        const e = easeInOut(k);
        cloche.position.lerpVectors(fromP, toP, e);
        cloche.position.y += Math.sin(k * Math.PI) * 0.05;
        cloche.rotation.set(fromR.x * (1 - e), fromR.y, fromR.z * (1 - e) + 0.4 * e);
        cloche.scale.setScalar(Math.max(0.001, 1 - easeInOut(clamp01((k - 0.35) / 0.65))));
      });
      cloche.visible = false;
      cloche.scale.setScalar(1);
    },
    async cover() {
      const r = reduce();
      const tuck = !icon.visible ? Promise.resolve() : tw(r ? 0.1 : COVER.tuck, (k) => {
        const e = k < 0.3 ? 1 + 0.1 * Math.sin((k / 0.3) * Math.PI * 0.5) : 1.1 * (1 - Math.pow((k - 0.3) / 0.7, 2));
        icon.scale.setScalar(Math.max(0.001, ICON.rest * e));
      }).then(() => { icon.visible = false; icon.scale.setScalar(ICON.rest); });
      const top = clocheRest.clone();
      top.y += COVER.above;
      const away = !cloche.visible;
      if (away) {
        cloche.position.copy(clocheRest).add(new THREE.Vector3(...LIFT.stow));
        cloche.rotation.set(clocheRot.x, clocheRot.y, clocheRot.z + 0.4);
        cloche.scale.setScalar(0.001);
        cloche.visible = true;
      }
      const fromP = cloche.position.clone();
      const fromR = cloche.rotation.clone();
      if (sfx) sfx.swish(0.3, 0.1);
      await Promise.all([tuck, tw(r ? 0.2 : COVER.over, (k) => {
        const e = easeInOut(k);
        cloche.position.lerpVectors(fromP, top, e);
        cloche.position.y += Math.sin(k * Math.PI) * 0.05;
        cloche.rotation.set(fromR.x + (clocheRot.x - fromR.x) * e, fromR.y + (clocheRot.y - fromR.y) * e, fromR.z + (clocheRot.z - fromR.z) * e);
        if (away) cloche.scale.setScalar(Math.max(0.001, easeOutCubic(clamp01(k * 1.5))));
      })]);
      cloche.scale.setScalar(1);
      cloche.rotation.copy(clocheRot);
      await tw(r ? 0.1 : COVER.drop, (k) => { cloche.position.set(clocheRest.x, clocheRest.y + COVER.above * (1 - k * k), clocheRest.z); });
      cloche.position.copy(clocheRest);
      if (fx) fx.settle(false);
      if (sfx) { sfx.clocheLift(-0.1, false, true); sfx.thud(0.08, -0.1); }
    },
    sizzle(dur = 1.4) {
      if (sfx) sfx.sizzle(dur, -0.1);
      if (reduce()) return wait(Math.min(dur, 0.4));
      return new Promise((res) => { rattle = { t: 0, dur, amp: 1, beats: 0, leak: 0.45, r: res }; });
    },
    async clear() {
      if (fx) fx.clear();
      if (!root.visible) return;
      const from = root.position.clone();
      const to = spot.clone().add(new THREE.Vector3(...SERVE.from));
      await tw(reduce() ? 0.2 : 0.4, (k) => {
        const e = easeInOut(k);
        root.position.lerpVectors(from, to, e);
        root.scale.setScalar(Math.max(0.001, 1 - e));
      });
      root.visible = false;
      root.scale.setScalar(1);
      icon.visible = false;
      cloche.position.copy(clocheRest);
      cloche.rotation.copy(clocheRot);
      cloche.scale.setScalar(1);
      cloche.visible = true;
    },
    iconCenter(out = new THREE.Vector3()) {
      const s = icon.scale.clone();
      const v = icon.visible;
      icon.scale.setScalar(ICON.rest);
      icon.updateWorldMatrix(true, true);
      out.setFromMatrixPosition(tilt.matrixWorld);
      icon.scale.copy(s);
      icon.visible = v;
      icon.updateWorldMatrix(false, true);
      return out;
    },
    iconWorldPos(out) { return api.iconCenter(out); },
    plateTop(out = new THREE.Vector3()) {
      steamSocket.updateWorldMatrix(true, false);
      return out.setFromMatrixPosition(steamSocket.matrixWorld);
    },
    plateCenter,
    iconRect(camera, w, h) {
      const c = api.iconCenter();
      const p = c.clone().project(camera);
      const e = c.clone().add(new THREE.Vector3(ICON.r * ICON.rim * ICON.rest, 0, 0)).project(camera);
      const R = Math.abs(e.x - p.x) * w / 2;
      const x = (p.x * 0.5 + 0.5) * w, y = (0.5 - p.y * 0.5) * h;
      return { left: x - R, top: y - R, width: R * 2, height: R * 2 };
    },
    screenRect(camera, w, h) { return api.iconRect(camera, w, h); },
    update(dt) {
      for (let i = anims.length - 1; i >= 0; i--) {
        const a = anims[i];
        a.t += dt;
        const k = Math.min(a.t / a.dur, 1);
        a.fn(k);
        if (k >= 1) { anims.splice(i, 1); a.r(); }
      }
      if (rattle) {
        rattle.t += dt;
        const k = Math.min(rattle.t / rattle.dur, 1);
        let env;
        if (rattle.beats > 0) {
          const b = k * rattle.beats;
          const i = Math.floor(b);
          const f = b - i;
          env = Math.sin(Math.min(f * 1.4, 1) * Math.PI) * (0.55 + 0.45 * ((i + 1) / rattle.beats));
        } else {
          env = Math.sin(k * Math.PI);
        }
        const amp = 0.035 * rattle.amp * env;
        cloche.rotation.z = clocheRot.z + Math.sin(rattle.t * 47) * amp;
        cloche.rotation.x = clocheRot.x + Math.sin(rattle.t * 31 + 1.3) * amp * 0.6;
        cloche.position.y = clocheRest.y + Math.abs(Math.sin(rattle.t * 23)) * 0.007 * env * rattle.amp;
        leakK = Math.max(leakK * Math.exp(-dt * 3), rattle.leak * (rattle.beats > 0 ? 0.35 + 0.65 * k : 0.5 + 0.5 * env));
        if (k >= 1) {
          cloche.rotation.copy(clocheRot);
          cloche.position.copy(clocheRest);
          const r = rattle.r;
          rattle = null;
          r();
        }
      } else if (leakK > 0) {
        leakK = Math.max(0, leakK - dt * 2.5);
      }
      if (fx) fx.leak(plateCenter(tmp), leakK);
    },
    remove() {
      if (root.parent) root.parent.remove(root);
      for (const t of textures.values()) t.dispose();
      rimGeo.dispose(); faceGeo.dispose(); sugarMat.dispose(); faceMat.dispose();
    },
  };
  return api;
}
export const createService = createCloche;
