import * as THREE from 'three';
export const COUNTER_TOP = 1.0;
export const SPOT_NAMES = ['key', 'plate', 'clawd', 'codex'];
export const LAMP_SLOTS = 5;
const OFF_LAMP = { pos: [0, 2, 0], color: '#ffffff', i: 0 };
const OFF_SPOT = { pos: [0, 2.5, 0.9], target: [0, 1, -0.1], color: '#ffffff', i: 0, angle: 0.6, penumbra: 0.6 };
export const ENGINE_LIGHT = {
  sky: '#dfe3e8', ground: '#9a9ea5', hemi: 2.1,
  sun: '#ffffff', sunI: 2.5, sunDir: [1.4, 3.2, 2.2],
  lamps: [], spots: {},
};
export const SET_LIGHTS = {
  fine: {
    day: {
      sky: '#fff4e6', ground: '#d8c6ae', hemi: 1.15,
      sun: '#fff1dd', sunI: 1.35, sunDir: [-1.3, 3.4, 2.6],
      spots: {
        key: { pos: [0.0, 2.65, 1.05], target: [0.05, 1.0, -0.2], color: '#ffe9cf', i: 3.2, angle: 0.62, penumbra: 0.85 },
        plate: { pos: [-0.08, 2.45, 0.62], target: [-0.08, 1.0, 0.34], color: '#ffc98a', i: 9.0, angle: 0.2, penumbra: 0.75 },
      },
    },
    downlight: { color: '#ffcf8a', i: 0.4, dy: -0.06 },
    sconce: { color: '#ffd29a', i: 0.3, dy: 0.21, dz: 0.09 },
    paintDim: 0.12,
    show: {
      peak: { dim: 0.22, env: 0.16, lamp: 0.6, chef: 1, key: 0.05, plate: 1, sky: '#9a8cc4', ground: '#5c4450' },
      settle: { dim: 0.55, env: 0.45, lamp: 0.9, chef: 0.15, key: 0.45, plate: 0.75, sky: '#e8dcdf', ground: '#b49c8c' },
      big: { dim: 0.16, env: 0.12, lamp: 0.5, chef: 1.25, key: 0, plate: 1.2, sky: '#8f80be', ground: '#54404c' },
      spots: {
        plate: { color: '#fae2a8', i: 9.0, angle: 0.17, penumbra: 0.6, from: [0, 1.15, 0.6] },
        clawd: { from: [-0.1, 1.5, -0.3], color: '#ff6a2b', i: 2.6, angle: 0.22, penumbra: 0.6 },
        codex: { from: [0.1, 1.5, -0.3], color: '#2bc4b4', i: 2.0, angle: 0.22, penumbra: 0.65 },
      },
    },
  },
};
const fullSpot = (s) => ({ ...OFF_SPOT, ...s });
export function placeLights(setKey, root) {
  const L = SET_LIGHTS[setKey];
  if (!L) return null;
  const w = new THREE.Vector3();
  root.updateMatrixWorld(true);
  const down = [];
  const wall = [];
  root.traverse((o) => {
    if (/^pendant_lamp_\d+$/.test(o.name)) {
      o.getWorldPosition(w);
      down.push({ pos: [w.x, w.y + L.downlight.dy, w.z], color: L.downlight.color, i: L.downlight.i });
    } else if (/^wall_sconce_\d+$/.test(o.name)) {
      o.getWorldPosition(w);
      wall.push({ pos: [w.x, w.y + L.sconce.dy, w.z + L.sconce.dz], color: L.sconce.color, i: L.sconce.i, glow: [w.x, w.y + L.sconce.dy, w.z] });
    }
  });
  down.sort((a, b) => a.pos[0] - b.pos[0]);
  wall.sort((a, b) => a.pos[0] - b.pos[0]);
  const lamps = [...down, ...wall].slice(0, LAMP_SLOTS).map(({ glow, ...l }) => l);
  const spots = Object.fromEntries(Object.entries(L.day.spots).map(([k, s]) => [k, fullSpot(s)]));
  const final = { ...L.day, spots, lamps };
  const dim = (s, k) => ({ ...s, i: s.i * k });
  const paint = {
    ...final,
    spots: Object.fromEntries(Object.entries(spots).map(([k, s]) => [k, dim(s, L.paintDim)])),
    lamps: lamps.map((l) => dim(l, L.paintDim)),
  };
  const arr = (v) => (Array.isArray(v) ? v : [v.x, v.y, v.z]);
  function reveal(level = 'peak', at = {}) {
    const S = L.show;
    if (!S) return final;
    const P = S[level] || S.peak;
    const sp = {};
    for (const [k, s] of Object.entries(spots)) sp[k] = { ...s, i: s.i * (k === 'key' ? P.key : 1) };
    const p0 = spots.plate || fullSpot({ pos: [0, 2.45, 0.62], target: [0, 1, 0.34] });
    const pt = at.plate ? arr(at.plate) : p0.target;
    const off = at.plateFrom ? arr(at.plateFrom) : (S.spots.plate.from || [p0.pos[0] - p0.target[0], p0.pos[1] - p0.target[1], p0.pos[2] - p0.target[2]]);
    const { from: _pf, ...plateSpot } = S.spots.plate;
    sp.plate = fullSpot({ ...p0, ...plateSpot, target: pt, pos: [pt[0] + off[0], pt[1] + off[1], pt[2] + off[2]], i: S.spots.plate.i * (P.plate ?? 1) * (at.plateK ?? 1) });
    for (const who of ['clawd', 'codex']) {
      if (!at[who]) continue;
      const c = arr(at[who]);
      const s = S.spots[who];
      sp[who] = fullSpot({ ...s, pos: [c[0] + s.from[0], c[1] + s.from[1], c[2] + s.from[2]], target: [c[0], c[1] + 0.16, c[2]], i: s.i * P.chef });
    }
    return {
      ...final,
      sky: P.sky || final.sky, ground: P.ground || final.ground,
      hemi: final.hemi * P.dim, sunI: final.sunI * P.dim, env: P.env, spots: sp, lamps: lamps.map((l) => dim(l, P.lamp)),
    };
  }
  const show = L.show ? reveal('peak', { clawd: [-0.12, 1, -0.18], codex: [0.46, 1.07, -0.32] }) : null;
  const tapL = wall.length ? wall[wall.length - 1] : down[down.length - 1];
  const tap = tapL ? (tapL.glow || tapL.pos) : null;
  return { final, paint, show, reveal, tap };
}
export const PLACE = {
  key: 'restaurant',
  set: 'fine',
  name: '흰 식탁보',
  skin: 'restaurant',
  ink: '#c8553d',
  style: 'soft',
};
export const DRINKS = {
  coffee: { mug: 'mug_coffee', size: 0.62 },
  beer: { mug: 'mug_beer', size: 0.48 },
};
export function clayLightFor(set = PLACE.set) {
  const L = SET_LIGHTS[set];
  return { ...ENGINE_LIGHT, sunDir: L ? L.day.sunDir : ENGINE_LIGHT.sunDir };
}
export function createLightRig(scene) {
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -3.4; sc.right = 3.4; sc.top = 3.4; sc.bottom = -3.4;
  sc.near = 0.5; sc.far = 14;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.015;
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 12;
  sun.target.position.set(0, COUNTER_TOP, -0.6);
  scene.add(hemi, sun, sun.target);
  const spots = {};
  for (const name of SPOT_NAMES) {
    const s = new THREE.SpotLight(0xffffff, 0, 6, 0.6, 0.6, 2);
    s.name = `spot_${name}`;
    scene.add(s, s.target);
    spots[name] = s;
  }
  const lamps = Array.from({ length: LAMP_SLOTS }, () => {
    const p = new THREE.PointLight(0xffffff, 0, 4.5, 2);
    scene.add(p);
    return p;
  });
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const v = new THREE.Vector3();
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerp3 = (out, a, b, k) => out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  const rig = { hemi, sun, spots, key: spots.key, lamps, apply, env: 1 };
  function apply(a, b = a, k = 1) {
    rig.env = lerp(a.env ?? 1, b.env ?? 1, k);
    hemi.color.copy(cA.set(a.sky)).lerp(cB.set(b.sky), k);
    hemi.groundColor.copy(cA.set(a.ground)).lerp(cB.set(b.ground), k);
    hemi.intensity = lerp(a.hemi, b.hemi, k);
    sun.color.copy(cA.set(a.sun)).lerp(cB.set(b.sun), k);
    sun.intensity = lerp(a.sunI, b.sunI, k);
    lerp3(v, a.sunDir, b.sunDir, k).normalize().multiplyScalar(7);
    sun.position.copy(sun.target.position).add(v);
    for (const name of SPOT_NAMES) {
      const s = spots[name];
      const sa = (a.spots && a.spots[name]) || OFF_SPOT;
      const sb = (b.spots && b.spots[name]) || OFF_SPOT;
      const pa = sa.i > 0 || sb.i === 0 ? sa : sb;
      const pb = sb.i > 0 || sa.i === 0 ? sb : sa;
      lerp3(s.position, pa.pos, pb.pos, k);
      lerp3(s.target.position, pa.target, pb.target, k);
      s.color.copy(cA.set(pa.color)).lerp(cB.set(pb.color), k);
      s.intensity = lerp(sa.i, sb.i, k);
      s.angle = lerp(pa.angle, pb.angle, k);
      s.penumbra = lerp(pa.penumbra, pb.penumbra, k);
    }
    lamps.forEach((p, i) => {
      const la = (a.lamps && a.lamps[i]) || OFF_LAMP;
      const lb = (b.lamps && b.lamps[i]) || OFF_LAMP;
      const pa = la.i > 0 || lb.i === 0 ? la : lb;
      const pb = lb.i > 0 || la.i === 0 ? lb : la;
      lerp3(p.position, pa.pos, pb.pos, k);
      p.color.copy(cA.set(pa.color)).lerp(cB.set(pb.color), k);
      p.intensity = lerp(la.i, lb.i, k);
    });
  }
  return rig;
}
const SHELL = /^(floor|wall_|window)/;
const HANG = /^(window|back_shelf|menu_board|neon_sign|pendant_lamp|range_hood|wall_sconce|utensil_rail)/;
const BIG = /^(counter|back_counter|stool_|back_shelf|bottle_shelf|round_table|pub_chair|range)/;
const DECOR = /^(plant|pendant_lamp|chalkboard_sign|neon_sign|wall_sconce|vase)/;
const INTERACTIVE = /^(calendar|menu_board)$/;
const MAX_FALL = 2.4;
const MIN_FALL = 0.3;
export function kindOf(name) {
  if (SHELL.test(name)) return 'shell';
  if (INTERACTIVE.test(name)) return 'interactive';
  if (BIG.test(name)) return 'big';
  if (DECOR.test(name)) return 'decor';
  return 'small';
}
export const DROP_GAP = { shell: 0.26, big: 0.2, small: 0.09, interactive: 0.26, decor: 0.14 };
const easeInQuad = (k) => k * k;
const easeOutBack = (k, s = 1.6) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
function headroom(it, all) {
  let room = MAX_FALL;
  for (const o of all) {
    if (o === it || o.kind === 'shell') continue;
    const a = it.box, b = o.box;
    const overlapXZ = a.min.x < b.max.x && a.max.x > b.min.x && a.min.z < b.max.z && a.max.z > b.min.z;
    if (!overlapXZ) continue;
    if (b.max.y <= a.max.y + 0.005) continue;
    room = Math.min(room, Math.max(0, b.min.y - a.max.y));
  }
  return room;
}
export function createPlace(root, dropOrder) {
  const items = new Map();
  root.updateMatrixWorld(true);
  for (const name of dropOrder) {
    const node = root.getObjectByName(name);
    if (!node) continue;
    const box = new THREE.Box3().setFromObject(node);
    const size = box.getSize(new THREE.Vector3());
    items.set(name, {
      name,
      node,
      box,
      kind: kindOf(name),
      hang: HANG.test(name),
      restY: node.position.y,
      rs: node.scale.clone(),
      size: Math.max(size.x, size.y, size.z),
      vol: size.x * size.y * size.z,
      t: -1,
      fall: 0.42,
      height: MAX_FALL,
      squash: 0.15,
      landed: false,
      onLand: null,
    });
  }
  const all = [...items.values()];
  for (const it of all) {
    it.room = it.kind === 'shell' ? MAX_FALL : headroom(it, all);
    it.node.visible = false;
  }
  const active = [];
  return {
    root,
    items,
    get(name) { return items.get(name); },
    drop(name, opts = {}) {
      const it = items.get(name);
      if (!it) return null;
      it.fall = opts.fall ?? 0.42;
      const want = opts.height ?? MAX_FALL;
      it.height = Math.min(want, Math.max(0, it.room - 0.04));
      const base = opts.squash ?? 1;
      it.squash = base * THREE.MathUtils.clamp(0.22 - it.size * 0.025, 0.1, 0.22);
      it.onLand = opts.onLand || null;
      it.mode = opts.mode || (name === 'floor' ? 'grow' : (want > MIN_FALL && it.height < MIN_FALL ? 'pop' : 'drop'));
      if (it.mode === 'drop' && want > it.height) it.fall *= Math.sqrt(Math.max(it.height, 0.05) / want);
      it.t = 0;
      it.landed = false;
      it.node.visible = true;
      active.push(it);
      this._pose(it);
      return it;
    },
    placeAll() {
      for (const it of items.values()) {
        it.node.visible = true;
        it.node.position.y = it.restY;
        it.node.scale.copy(it.rs);
        it.landed = true;
      }
      active.length = 0;
    },
    _pose(it) {
      const n = it.node;
      const T = it.t;
      const rs = it.rs;
      const S = (x, y, z) => n.scale.set(rs.x * x, rs.y * y, rs.z * z);
      if (it.mode === 'grow' || it.mode === 'pop') {
        const dur = it.mode === 'grow' ? 0.45 : 0.32;
        const k = Math.min(T / dur, 1);
        const s = Math.max(0.001, easeOutBack(k, 1.2));
        if (it.mode === 'grow') S(s, 1, s); else S(s, s, s);
        n.position.y = it.restY;
        if (k >= 1 && !it.landed) { S(1, 1, 1); this._land(it); }
        return k >= 1;
      }
      if (T < it.fall) {
        const k = T / it.fall;
        n.position.y = it.restY + it.height * (1 - easeInQuad(k));
        const st = it.squash > 0 ? 1 + 0.5 * it.squash * Math.max(0, (k - 0.55) / 0.45) : 1;
        S(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
        return false;
      }
      if (!it.landed) this._land(it);
      const u = T - it.fall;
      if (it.hang) {
        const y = Math.exp(-u / 0.09) * Math.cos(u * 34) * -0.05 * (it.squash > 0 ? 1 : 0) * Math.min(1, it.height / 0.5);
        n.position.y = it.restY + y;
        S(1, 1, 1);
        if (u > 0.45) { n.position.y = it.restY; return true; }
        return false;
      }
      n.position.y = it.restY;
      const s = it.squash * Math.exp(-u / 0.07) * Math.cos(u * 26);
      const sy = 1 - s;
      const sxz = 1 / Math.sqrt(Math.max(0.5, sy));
      S(sxz, sy, sxz);
      if (u > 0.3) { S(1, 1, 1); return true; }
      return false;
    },
    _land(it) {
      it.landed = true;
      if (it.onLand) it.onLand(it);
    },
    update(dt) {
      for (let i = active.length - 1; i >= 0; i--) {
        const it = active[i];
        it.t += dt;
        if (this._pose(it)) active.splice(i, 1);
      }
    },
    get busy() { return active.length > 0; },
  };
}
