import * as THREE from 'three';
import { embedUrl } from 'app/assets.js';
import { DUEL } from 'app/duel_data.js';
import { DIGITS } from 'app/duel_digits.js';
import { takeInput } from 'app/stagekit.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const TAU = Math.PI * 2;
const E = {
  line: (k) => k,
  in: (k) => k * k * k,
  in2: (k) => k * k,
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2),
};
const CAMH = 22;
const FOV = (Math.atan(4.5 / CAMH) * 360) / Math.PI;
const P = (px, py, h = 0) => V((px / 100 - 0.5) * 16 * ((CAMH - h) / CAMH), h, (py / 100 - 0.5) * 9 * ((CAMH - h) / CAMH));
const size = (pct, h = 0) => (pct / 100) * 16 * ((CAMH - h) / CAMH);
const lift = (v, h) => { const k = (CAMH - h) / (CAMH - v.y); return V(v.x * k, h, v.z * k); };
const near2 = (h) => (CAMH - h) / CAMH;
const ROW = { foe: 37.4, me: 54.6, gap: 7.4 };
const AT = {
  button: [81.2, 45.65], deckFoe: [84.45, 31.75], deckMe: [84.6, 59.5],
  manaMe: [65.4, 92.5], manaFoe: [64, 6.4], crystal: [69.35, 92.42, 1.66],
  show: [27.5, 42], drawn: [66.5, 45.5], drag: [45, 50],
};
const CORNER = [
  { at: [24.5, 14], r: 0.2, name: 'trampoline' }, { at: [76.5, 14], r: 0.2, name: 'grave' }, { at: [25, 81], r: 0.2, name: 'mercenary' }, { at: [75.5, 79], r: 0.2, name: 'mic' },
];
const SPOT = { mats: [[28.6, 11.2], [33.1, 6.5], [31.5, 15.8]], whirl: [77.5, 13], fire: [29.1, 87.5], mic: [71.3, 77], lamp: [77.2, 75] };
const PICS = ['board', 'relief', 'sdf', 'gold_card', 'gold_token', 'gold_art', 'back', 'hero_me', 'hero_foe', 'power_me', 'power_foe', 'gem', 'gem_off', 'drop', 'tdrop', 'star', 'digits', 'btn_on', 'btn_off', 'banner',
  'plate_me', 'plate_foe', 'deck_me', 'deck_foe', 'card_codex', 'card_dubbing', 'card_grave', 'card_army', 'card_golem', 'tok_trampoline', 'tok_mercenary', 'tok_golem', 'tok_painter', 'tok_bug', 'tok_me', 'tok_foe', 'tok_codex', 'tok_dubbing', 'tok_army', 'tok_grave'];
let files = null;
function loadFiles() {
  return Promise.all(PICS.map((n) => new Promise((ok, no) => {
    const i = new Image(), src = embedUrl(`assets/homage/hs_${n}.webp`);
    let left = 3;
    i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok([n, i]));
    i.onerror = () => { left -= 1; if (left > 0) setTimeout(() => { i.src = src; }, 400); else no(new Error(`그림을 못 열었어요: hs_${n}`)); };
    i.src = src;
  }))).then((a) => Object.fromEntries(a));
}
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }
const COST = { card_codex: 1, card_dubbing: 3, card_grave: 7, card_army: 5, gold_card: 10 };
const HAND = ['card_codex', 'card_dubbing', 'card_grave', 'card_army'];
const MINE = ['tok_trampoline', 'tok_mercenary'];
const FOES = ['tok_painter'];
const STATS = { tok_trampoline: [2, 3], tok_mercenary: [4, 5], tok_golem: [5, 6], tok_painter: [1, 4], tok_bug: [1, 1], tok_me: [5, 5], tok_foe: [5, 5], gold_token: [184, 4300], tok_codex: [1, 3], tok_dubbing: [2, 4], tok_army: [3, 5], tok_grave: [7, 7] };
const GLYPH = 104;
const HURT = '#ff2d1c', GROWN = '#46e83a';
const NOISE =  `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.7) * 0.15; }`;
const HOLO = { blue: ['#0f3a80', '#47a2e2', '#b0eefd', '#ffffff'], gold: ['#7a4204', '#e3a31e', '#ffe47c', '#fffdf2'] };
function faceMaterial(map, { art = null, win = null, gold = false } = {}) {
  const w = win ? [win[0], 1 - win[1], win[2], win[3]] : [0.5, 0.5, 1, 1];
  const m = new THREE.ShaderMaterial({
    defines: { ...(art ? { ART: 1 } : {}), ...(gold ? { GOLD: 1 } : {}) },
    uniforms: {
      map: { value: map }, art: { value: art }, uWin: { value: new THREE.Vector4(...w) }, uArt: { value: new THREE.Vector4(0, 0, 1, 1) },
      uA: { value: 1 }, uWhite: { value: 0 }, uHolo: { value: 0 }, uDark: { value: 0 }, uTime: { value: 0 }, uSheen: { value: -1 }, uGreen: { value: 0 }, uFlat: { value: 0 }, uGrey: { value: 0 },
      uWC: { value: new THREE.Color('#ffffff') }, uH: { value: HOLO.blue.map((c) => new THREE.Color(c)) }, uHot: { value: win ? 1 : 0 },
    },
    vertexShader:  `
      varying vec2 vUv; varying vec3 vT;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 v = normalize(-mv.xyz);
        vT = vec3(dot(v, normalize(modelViewMatrix[0].xyz)), dot(v, normalize(modelViewMatrix[1].xyz)), dot(v, normalize(modelViewMatrix[2].xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader:  `
      uniform sampler2D map; uniform float uA, uWhite, uHolo, uDark, uTime, uSheen, uFlat, uGreen, uGrey, uHot; uniform vec4 uWin; uniform vec3 uWC; uniform vec3 uH[4]; varying vec2 vUv; varying vec3 vT;
      ${NOISE}
      #ifdef ART
      uniform sampler2D art; uniform vec4 uArt;
      // 황금 카드의 초상화: 목도리가 펄럭이고, 지휘봉 끝에서 빛살이 돌고, 불티가 떠올라요
      vec3 living(vec2 uv) {
        float t = uTime; vec2 tip = vec2(0.547, 0.963), d = uv - tip;
        vec2 s = vec2(sin(t * 1.1 + uv.y * 7.0) * 0.0035, sin(t * 0.9 + uv.x * 6.0) * 0.003);
        float scarf = smoothstep(0.6, 0.78, uv.x) * smoothstep(0.5, 0.58, uv.y) * smoothstep(0.86, 0.76, uv.y);
        s += scarf * vec2(sin(uv.y * 16.0 - t * 4.2) * 0.006, sin(uv.x * 20.0 - t * 5.4) * 0.015);
        float coat = smoothstep(0.35, 0.0, uv.y);
        s.x += coat * sin(uv.y * 14.0 + t * 2.6) * 0.008;
        vec3 c = texture2D(art, uv + s).rgb;
        float a = atan(d.y, d.x), l = length(d * vec2(1.0, 1.5));
        float rays = pow(0.5 + 0.5 * sin(a * 11.0 + t * 0.8), 5.0) * 0.55 + pow(0.5 + 0.5 * sin(a * 7.0 - t * 0.55), 7.0) * 0.6;
        c += vec3(1.0, 0.55, 0.16) * rays * exp(-l * 2.6) * 0.5;
        c += vec3(1.0, 0.82, 0.45) * exp(-l * 22.0) * (0.7 + 0.3 * sin(t * 6.0));
        for (int i = 0; i < 3; i++) {
          float f = float(i); vec2 g = uv * vec2(8.0, 12.0) * (1.0 + f * 0.55); g.y -= t * (0.55 + f * 0.25); g.x += sin(t * 0.8 + g.y * 0.7 + f * 2.0) * 0.35;
          vec2 id = floor(g), q = fract(g) - 0.5; float r = hash(id + f * 17.0);
          if (r > 0.78) { q -= (vec2(hash(id + 3.1), hash(id + 9.7)) - 0.5) * 0.6; c += vec3(1.0, 0.72, 0.25) * smoothstep(0.085, 0.0, length(q)) * (0.45 + 0.55 * sin(t * 7.0 + r * 60.0)) * 1.3; }
        }
        return c;
      }
      #endif
      void main() {
        vec4 f = texture2D(map, vUv);
        vec3 c = f.rgb; float a = f.a;
        vec2 q = (vUv - uWin.xy) / uWin.zw;
        #ifdef ART
          if (dot(q, q) < 1.2) {
            vec2 par = -vT.xy / max(vT.z, 0.35) * 0.12; // 기울이면 그림이 틀보다 깊이 있어 보여요
            c = mix(living(uArt.xy + (q * 0.5 + 0.5 + par) * uArt.zw), f.rgb, f.a); a = 1.0;
          }
        #endif
        #ifdef GOLD
          float g = smoothstep(0.1, 0.4, c.r - c.b) * smoothstep(0.02, 0.2, c.g - c.b) * step(0.5, f.a);
          float x = vUv.x + (1.0 - vUv.y) * 0.65 + vT.x * 1.4 - vT.y * 1.1;
          float slow = pow(0.5 + 0.5 * sin(x * 7.0 - uTime * 1.3), 14.0) * 0.5 + pow(0.5 + 0.5 * sin(x * 3.1 + uTime * 0.7 + 1.0), 22.0) * 0.6;
          float band = exp(-pow((x - uSheen) * 6.5, 2.0));
          c += g * (slow * 0.4 + band * 1.5) * vec3(1.0, 0.82, 0.42);
        #endif
        if (uGreen > 0.0) c = mix(c, vec3(c.r * 0.05, c.g * 1.06, c.b * 0.4 + 0.015), uGreen * smoothstep(0.1, 0.32, c.r - c.b) * smoothstep(0.05, 0.25, c.g - c.b)); // 할 일이 끝나면 노란 판만 초록으로
        c *= mix(0.74 + 0.26 * clamp(vT.z * 1.04, 0.0, 1.0), 1.0, uFlat);
        if (uGrey > 0.0) c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * 0.62, uGrey);
        c *= 1.0 - uDark * 0.8;
        if (uHolo > 0.0) {
          float l = pow(clamp(dot(c, vec3(0.3, 0.59, 0.11)), 0.0, 1.0), 0.4545);
          vec3 h = l < 0.3 ? mix(uH[0], uH[1], l / 0.3) : l < 0.62 ? mix(uH[1], uH[2], (l - 0.3) / 0.32) : mix(uH[2], uH[3], (l - 0.62) / 0.38);
          vec2 o = q - vec2(-0.1, 0.1);
          h = mix(h, mix(vec3(0.07, 0.96, 0.97), vec3(1.0), exp(-dot(o, o) * 2.6)) * (0.86 + 0.14 * l), uHot * smoothstep(1.0, 0.9, length(q)));
          h += (noise(vUv * 26.0 + uTime * 5.0) - 0.5) * 0.1;
          c = mix(c, h, uHolo);
        }
        c = mix(c, uWC, uWhite);
        gl_FragColor = vec4(c, a * uA);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.FrontSide,
  });
  m.toneMapped = false;
  return m;
}
function solidMaterial(color, gloss = 0.35) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 1 }, uG: { value: gloss }, uHolo: { value: 0 }, uWhite: { value: 0 }, uHC: { value: new THREE.Color(HOLO.blue[1]) }, uWC: { value: new THREE.Color('#ffffff') } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main() { vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader:  `
      uniform vec3 uC, uHC, uWC; uniform float uA, uG, uHolo, uWhite; varying vec3 vN; varying vec3 vP;
      void main() {
        vec3 n = normalize(vN), L = normalize(vec3(0.45, 0.8, -0.5)), E = normalize(cameraPosition - vP);
        vec3 c = uC * (0.34 + 0.72 * max(0.0, dot(n, L))) + vec3(1.0, 0.9, 0.7) * pow(max(0.0, dot(reflect(-L, n), E)), 18.0) * uG;
        c = mix(c, uHC, uHolo); c = mix(c, uWC, uWhite);
        gl_FragColor = vec4(c, uA);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: true,
  });
  m.toneMapped = false;
  return m;
}
function edgeMaterial(sdf, kind, shadow = false) {
  const m = new THREE.ShaderMaterial({
    uniforms: { sdf: { value: sdf }, uR: { value: new THREE.Vector4(...DUEL.sdf[kind]) }, uC: { value: new THREE.Color('#46c72d') }, uCore: { value: new THREE.Color('#b9ff8c') }, uA: { value: 0 }, uW: { value: 0.6 }, uTime: { value: 0 }, uSoft: { value: 0.1 }, uFoot: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D sdf; uniform vec4 uR; uniform vec3 uC, uCore; uniform float uA, uW, uTime, uSoft, uFoot; varying vec2 vUv;
      ${NOISE}
      void main() {
        float d = 1.0 - texture2D(sdf, uR.xy + vUv * uR.zw).r * 2.0; // 0 = 가장자리, 1 = 여백 끝
        ${shadow ? `float a = smoothstep(uSoft, -uSoft, d) * uA; if (a < 0.004) discard; gl_FragColor = vec4(0.055, 0.02, 0.012, a);` : `
        float n = noise(vUv * vec2(9.0, 13.0) + vec2(0.0, -uTime * 2.4)) * 0.6 + noise(vUv * vec2(23.0, 31.0) + vec2(uTime * 1.6, -uTime)) * 0.4;
        float x = max(d, 0.0) / max(uW * (0.66 + n * 0.68), 0.001);
        float core = smoothstep(0.44, 0.24, x), soft = pow(clamp(1.0 - x, 0.0, 1.0), 1.5);
        float a = max(core, soft * 0.8) * smoothstep(1.0, 0.84, d) * mix(1.0, smoothstep(0.12, 0.36, vUv.y), uFoot) * uA;
        if (a < 0.004) discard;
        gl_FragColor = vec4(mix(uC, uCore, core), a);`}
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false,
  });
  m.toneMapped = false;
  return m;
}
function makeDecal(sz, glsl, color, additive, order = 12) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color(color) }, uTime: { value: 0 }, uSeed: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK, uA, uTime, uSeed; uniform vec3 uC; varying vec2 vUv;
      ${NOISE}
      void main() { float r = length(vUv); float th = atan(vUv.y, vUv.x); float a = 0.0; vec3 c = uC; ${glsl}
        a *= uA; if (a < 0.003) discard; gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  mat.toneMapped = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = order;
  return mesh;
}
const CRACKS =  `
  float m = 0.0, gl = 0.0;
  for (int i = 0; i < 9; i++) {
    float f = float(i) + uSeed * 9.0, a0 = float(i) * 0.698 + hash(vec2(f, 1.7)) * 0.5, len = (0.5 + 0.5 * hash(vec2(f, 4.1))) * uK;
    for (int j = 0; j < 2; j++) {
      float b = float(j), r0 = b * len * (0.28 + 0.3 * hash(vec2(f, 8.3)));
      float wob = (noise(vec2(r * 7.0 + f * 13.0, f + b * 5.0)) - 0.5) * 0.6 + (noise(vec2(r * 21.0 + f * 7.0, f + 3.0)) - 0.5) * 0.24;
      float an = a0 + wob + b * (hash(vec2(f, 6.1)) > 0.5 ? 1.0 : -1.0) * (r - r0) * 1.5;
      float d = abs(mod(th - an + 3.14159, 6.28318) - 3.14159) * r, w = 0.021 * (1.0 - b * 0.35) * max(0.0, 1.0 - r / max(len, 0.001));
      float on = step(r0, r) * step(r, len);
      m = max(m, smoothstep(w, w * 0.25, d) * on); gl = max(gl, exp(-d * 34.0) * on * 0.55 * (1.0 - r / max(len, 0.001)));
    }
  }`;
function makeFx(max, additive, order) {
  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('uv', base.getAttribute('uv'));
  const at = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage);
  const A = at(3), D = at(4), C = at(4);
  geo.setAttribute('aPos', A); geo.setAttribute('aDim', D); geo.setAttribute('aCol', C);
  geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    vertexShader:  `
      attribute vec3 aPos; attribute vec4 aDim; attribute vec4 aCol; varying vec2 vUv; varying vec4 vC; varying float vK;
      void main() {
        vUv = uv * 2.0 - 1.0; vC = aCol; vK = aDim.w;
        float c = cos(aDim.z), s = sin(aDim.z); vec2 p = position.xy * aDim.xy;
        vec3 w = aPos + vec3(c * p.x - s * p.y, 0.0, -(s * p.x + c * p.y));
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader:  `
      varying vec2 vUv; varying vec4 vC; varying float vK;
      ${NOISE}
      void main() {
        float r = length(vUv), a; vec3 c = vC.rgb;
        if (vK < 0.5) a = pow(max(0.0, 1.0 - r), 1.6);
        else if (vK < 1.5) { vec2 q = abs(vUv); a = max(0.0, 1.0 - (q.x * q.y * 34.0 + r)) + pow(max(0.0, 1.0 - r * 2.2), 2.0); c = mix(c, vec3(1.0), smoothstep(0.35, 0.9, a)); }
        else if (vK < 2.5) { a = smoothstep(1.0, 0.72, r); c = mix(c, vec3(1.0), smoothstep(0.75, 0.2, length(vUv - vec2(0.15, 0.0))) * 0.7); }
        else if (vK < 3.5) { float n = noise(vUv * 2.6 + vC.rg * 9.0 + vC.a); a = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.7); }
        else if (vK < 4.5) a = smoothstep(0.16, 0.0, abs(r - 0.8));
        else if (vK < 5.5) { vec2 q = abs(vec2(vUv.x * 1.05 + vUv.y * 0.35, vUv.y * 1.15 - vUv.x * 0.25)); a = smoothstep(0.92, 0.82, max(q.x, q.y)); c *= 0.55 + 0.75 * smoothstep(-0.6, 0.7, vUv.y + vUv.x * 0.5); }
        else a = 1.0;
        a *= min(1.0, vC.a); if (a < 0.004) discard;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  mat.toneMapped = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  const list = [], col = new THREE.Color();
  return {
    mesh, list,
    add(o) { if (list.length < max) list.push({ t: -(o.delay || 0), g: 0, drag: 0, alpha: 1, kind: 0, ar: 1, rot: 0, vr: 0, floor: 0.03, ...o, c: col.set(o.color).clone() }); },
    update(dt) {
      let n = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i];
        a.t += dt;
        if (a.t >= a.life) { list.splice(i, 1); continue; }
        if (a.t < 0) continue;
        a.v.y -= a.g * dt;
        a.v.multiplyScalar(Math.max(0, 1 - a.drag * dt));
        a.p.addScaledVector(a.v, dt);
        a.rot += a.vr * dt;
        if (a.p.y < a.floor) { a.p.y = a.floor; a.v.set(a.v.x * 0.5, -a.v.y * 0.3, a.v.z * 0.5); }
      }
      for (const a of list) {
        if (a.t < 0) continue;
        const k = a.t / a.life, s = lerp(a.s[0], a.s[1], E.out(k));
        A.setXYZ(n, a.p.x, a.p.y, a.p.z);
        const sp = a.face ? Math.hypot(a.v.x, a.v.z) : 0;
        D.setXYZW(n, s * (a.face ? Math.max(1, Math.min(a.ar, 0.6 + sp * 0.35)) : a.ar), s, a.face ? Math.atan2(-a.v.z, a.v.x) : a.rot, a.kind);
        C.setXYZW(n, a.c.r, a.c.g, a.c.b, a.alpha * (k < 0.08 ? k / 0.08 : 1 - Math.pow((k - 0.08) / 0.92, a.fade || 1.8)));
        n += 1;
      }
      geo.instanceCount = n;
      A.needsUpdate = D.needsUpdate = C.needsUpdate = true;
    },
    dispose() { geo.dispose(); base.dispose(); mat.dispose(); },
  };
}
const RING = { token_gold: [0.401, 0.527, 0.383, 0.41], token_stone: [0.512, 0.462, 0.475, 0.462] };
const BODY = { card_gold: [0.055, 0.1, 0.93, 0.985], card_stone: [0.095, 0.075, 0.95, 0.97] };
function slab(kind, w, h) {
  const s = new THREE.Shape();
  const X = (u) => (u - 0.5) * w, Y = (v) => (0.5 - v) * h;
  let depth = 0.07;
  if (BODY[kind]) {
    const [l, t, rr, b] = BODY[kind], x0 = X(l), x1 = X(rr), y0 = Y(b), y1 = Y(t), r = w * 0.03;
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  } else if (kind === 'button') {
    const p = [[0.12, 0.04], [0.5, -0.0], [0.88, 0.04], [0.99, 0.2], [0.99, 0.8], [0.88, 0.96], [0.5, 1.0], [0.12, 0.96], [0.01, 0.8], [0.01, 0.2]];
    p.forEach(([u, v], i) => (i ? s.lineTo(X(u), Y(v)) : s.moveTo(X(u), Y(v)))); s.closePath(); depth = 0.22;
  } else {
    const [cx, cy, rx, ry] = RING[kind];
    s.absellipse(X(cx), Y(cy), rx * w, ry * h, 0, TAU, false); depth = 0.15;
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 });
  g.translate(0, 0, -depth);
  return { g, depth };
}
function makeShards(map, kind, w) {
  const h = w * DUEL.aspect[kind], [cx, cy] = DUEL.frames[kind].win, nx = 5, ny = 6, pt = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pt.push([(i + (i && i < nx ? rnd(-0.32, 0.32) : 0)) / nx, (j + (j && j < ny ? rnd(-0.32, 0.32) : 0)) / ny]);
  const pos = [], uv = [], ce = [], rn = [];
  const tri = (...q) => {
    const L = q.map(([u, v]) => [(u - cx) * w, (cy - v) * h]), mx = (L[0][0] + L[1][0] + L[2][0]) / 3, my = (L[0][1] + L[1][1] + L[2][1]) / 3;
    const a = Math.atan2(my, mx) + rnd(-0.5, 0.5), sp = rnd(0.35, 1.15), spin = rnd(-5, 5), dl = rnd(0, 0.1);
    L.forEach(([x, y], i) => { pos.push(x, y, 0); uv.push(q[i][0], 1 - q[i][1]); ce.push(mx, my); rn.push(Math.cos(a) * sp, Math.sin(a) * sp, spin, dl); });
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = pt[j * (nx + 1) + i], b = pt[j * (nx + 1) + i + 1], c = pt[(j + 1) * (nx + 1) + i + 1], d = pt[(j + 1) * (nx + 1) + i];
    if ((i + j) % 2) { tri(a, d, b); tri(b, d, c); } else { tri(a, d, c); tri(a, c, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aC', new THREE.Float32BufferAttribute(ce, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(rn, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uT: { value: 0 } },
    vertexShader:  `attribute vec2 aC; attribute vec4 aR; uniform float uT; varying vec2 vUv; varying float vS;
      void main() { vUv = uv; float t = max(0.0, uT - aR.w), s = 1.0 - smoothstep(0.15, 1.05, t) * 0.94, a = aR.z * t; vS = t; vec2 d = (position.xy - aC) * s;
        vec2 p = aC + vec2(cos(a) * d.x - sin(a) * d.y, sin(a) * d.x + cos(a) * d.y) + aR.xy * (1.0 - exp(-2.6 * t));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0); }`,
    fragmentShader:  `uniform sampler2D map; varying vec2 vUv; varying float vS;
      void main() { vec4 f = texture2D(map, vUv); if (f.a < 0.5) discard; float l = dot(f.rgb, vec3(0.3, 0.59, 0.11));
        gl_FragColor = vec4(vec3(l * 0.5 + 0.012), 1.0 - smoothstep(0.7, 1.05, vS));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
  });
  mat.toneMapped = false;
  const m = new THREE.Mesh(g, mat);
  m.rotation.x = -Math.PI / 2; m.renderOrder = 58; m.visible = false; m.frustumCulled = false;
  return m;
}
function makeArrow() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uL: { value: 1 }, uA: { value: 0 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:  `uniform float uL, uA, uTime; varying vec2 vUv;
      void main() {
        float x = vUv.x * uL, y = (vUv.y - 0.5) * 0.9, ay = abs(y), head = 0.6, bx = uL - head, a = 0.0, sh = 0.0, rim = 0.0;
        if (x < bx) { // 마디: 앞으로 뾰족한 갈매기 모양
          float q = fract((x + ay * 0.9 - uTime * 1.5) / 0.3), hw = 0.135;
          a = smoothstep(hw, hw - 0.02, ay) * smoothstep(0.08, 0.16, q) * smoothstep(0.98, 0.9, q) * smoothstep(0.0, 0.5, x);
          rim = max(smoothstep(hw - 0.06, hw - 0.02, ay), max(smoothstep(0.26, 0.12, q), smoothstep(0.82, 0.94, q))); sh = 0.5 - y * 2.2;
        } else { // 화살촉
          float t = (x - bx) / head, hw = 0.4 * (1.0 - t);
          a = smoothstep(hw, hw - 0.02, ay) * step(0.0, t); rim = max(smoothstep(hw - 0.085, hw - 0.03, ay), smoothstep(0.12, 0.04, t)); sh = y < 0.0 ? 0.2 : 0.85;
        }
        vec3 c = mix(vec3(0.5, 0.03, 0.015), vec3(1.0, 0.13, 0.05), clamp(sh, 0.0, 1.0)); c = mix(c, vec3(0.16, 0.006, 0.004), rim * 0.85);
        a *= uA; if (a < 0.004) discard; gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false,
  });
  mat.toneMapped = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.9), mat);
  m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.renderOrder = 330; m.visible = false;
  m.userData.set = (a, b, k, alpha) => {
    const L = Math.max(0.65, a.distanceTo(b) * k), d = b.clone().sub(a).normalize();
    mat.uniforms.uL.value = L; mat.uniforms.uA.value = alpha; m.scale.x = L;
    m.position.copy(a).addScaledVector(d, L / 2); m.rotation.y = Math.atan2(-d.z, d.x); m.visible = alpha > 0.003;
  };
  return m;
}
export async function createDuel({ three, sfx, reduce }) {
  const { renderer } = three;
  const ratio0 = renderer.getPixelRatio(), sz = new THREE.Vector2();
  let wide = 1920, cssW = 0, slow = 0;
  function sharpen(dt) {
    slow = dt > 0.034 ? slow + dt : Math.max(0, slow - dt * 2);
    if (slow > 1.2 && wide > 1100) { wide = wide > 1500 ? 1400 : 1000; cssW = slow = 0; }
    renderer.getSize(sz);
    if (sz.x === cssW) return;
    cssW = sz.x;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Math.max(ratio0, wide / Math.max(1, cssW))));
  }
  function unsharpen() { if (cssW) { cssW = 0; renderer.setPixelRatio(ratio0); if (three.resize) three.resize(); } }
  if (!files) files = loadFiles();
  let F;
  try { [F] = await Promise.all([files, document.fonts.load('700 40px Pretendard')]); } finally { files = null; }
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a0c08');
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 1, 60);
  camera.up.set(0, 0, -1);
  scene.add(camera);
  const own = new Set();
  const texOf = (src, o = {}) => {
    const t = new THREE.Texture(src); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.data ? 1 : 8; t.needsUpdate = true;
    if (o.mirror) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    own.add(t); return t;
  };
  const T_ = {};
  const tex = (n) => T_[n] || (T_[n] = texOf(F[n]));
  const sdf = texOf(F.sdf, { data: true });
  let T = 0, freeze = 0, rate = 1, busy = false, dead = false;
  let anims = [];
  const tween = (dur, fn, ease = E.inOut, delay = 0) => new Promise((done) => { if (dead) { done(); return; } anims.push({ t: -delay, dur: Math.max(dur, 0.001), fn, ease, done }); });
  const wait = (sec) => tween(sec, () => {});
  const later = (sec, fn) => { wait(sec).then(() => { if (!dead) fn(); }); };
  const hitStop = (sec) => { if (!reduce()) freeze = Math.max(freeze, sec / Math.max(1, rate)); };
  const L3 = [0, 1, 2].map(() => ({ p: V(0, 0, 0), c: new THREE.Color('#fff'), r: 1, i: 0 }));
  const board = (() => {
    const rw = F.relief.naturalWidth, rh = F.relief.naturalHeight;
    const cv = canvasOf(rw, rh), g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(F.relief, 0, 0);
    const px = g.getImageData(0, 0, rw, rh).data;
    const H = (u, v) => {
      const x = clamp(u) * (rw - 1), y = clamp(v) * (rh - 1), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
      const at = (p, q) => px[(Math.min(rh - 1, q) * rw + Math.min(rw - 1, p)) * 4] / 255;
      return ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b - 0.42) * 1.1;
    };
    const geo = new THREE.PlaneGeometry(18.4, 10.35, 230, 130);
    const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv'), nor = geo.getAttribute('normal');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = -pos.getY(i), u = x / 16 + 0.5, v = z / 9 + 0.5, h = H(u, v), k = (CAMH - h) / CAMH;
      pos.setXYZ(i, x * k, h, z * k);
      uv.setXY(i, u, 1 - v);
      const e = 0.006, nx = (H(u - e, v) - H(u + e, v)) / (e * 32), nz = (H(u, v - e * 1.78) - H(u, v + e * 1.78)) / (e * 32), l = Math.hypot(nx, 1, nz);
      nor.setXYZ(i, nx / l, 1 / l, nz / l);
    }
    const uvAt = ([x, y]) => `vec2(${(x / 100).toFixed(4)}, ${(1 - y / 100).toFixed(4)})`;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: texOf(F.board, { mirror: true }) }, uTime: { value: 0 }, uToy: { value: CORNER.map((c) => new THREE.Vector4(c.at[0] / 100, 1 - c.at[1] / 100, c.r, 0)) },
        uLp: { value: L3.map((l) => l.p) }, uLc: { value: L3.map((l) => l.c) }, uLi: { value: L3.map(() => new THREE.Vector2(1, 0)) },
      },
      vertexShader: 'varying vec2 vUv; varying vec3 vP; varying vec3 vN; void main() { vUv = uv; vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:  `
        uniform sampler2D map; uniform float uTime; uniform vec4 uToy[4]; uniform vec3 uLp[3]; uniform vec3 uLc[3]; uniform vec2 uLi[3]; varying vec2 vUv; varying vec3 vP; varying vec3 vN;
        ${NOISE}
        void main() {
          vec2 uv = vUv;
          for (int i = 0; i < 4; i++) { // 콕 누르면 그 장난감이 말랑하게 부풀어요
            vec2 d = (vUv - uToy[i].xy) * vec2(1.7778, 1.0); float w = max(0.0, 1.0 - dot(d, d) / (uToy[i].z * uToy[i].z)); uv -= (vUv - uToy[i].xy) * w * w * uToy[i].w;
          }
          vec3 c = texture2D(map, uv).rgb;
          // 소용돌이: 보랏빛과 주황빛 물살이 돌아요
          vec2 q = (vUv - ${uvAt(SPOT.whirl)}) / vec2(0.077, 0.088); float r = length(q);
          if (r < 1.1) { // 물 (보랏빛 · 주황빛) 에만 흐르는 빛을 얹고, 난파선과 돌은 그대로
            float a = atan(q.y, q.x), s = pow(0.5 + 0.5 * sin(a * 3.0 + log(r + 0.08) * 6.0 + uTime * 2.0), 3.0), wet = smoothstep(0.02, 0.12, c.b - c.g), hot = smoothstep(0.25, 0.6, c.r - c.b) * smoothstep(0.9, 0.3, length(q - vec2(-0.3, -0.5)));
            c += (vec3(0.42, 0.1, 0.95) * wet * s * 0.36 + vec3(1.0, 0.4, 0.08) * hot * (0.06 + 0.34 * s)) * smoothstep(1.08, 0.8, r);
          }
          // 모닥불 · 녹음실 등불
          vec2 f = (vUv - ${uvAt(SPOT.fire)}) * vec2(1.7778, 1.0); c += vec3(1.0, 0.36, 0.06) * exp(-dot(f, f) * 190.0) * 0.42 * (0.75 + 0.25 * noise(vec2(uTime * 7.0, 3.0)));
          vec2 h = (vUv - ${uvAt(SPOT.lamp)}) * vec2(1.7778, 1.0); c += vec3(1.0, 0.6, 0.2) * exp(-dot(h, h) * 520.0) * 0.16 * (0.8 + 0.2 * sin(uTime * 3.0));
          vec3 base = c, n = normalize(vN);
          for (int i = 0; i < 3; i++) if (uLi[i].y > 0.001) {
            vec3 l = uLp[i] - vP; float k = length(l); float f2 = pow(max(0.0, 1.0 - k / uLi[i].x), 2.0);
            c += base * uLc[i] * uLi[i].y * f2 * (0.3 + 1.1 * max(0.0, dot(n, l / max(k, 0.001))));
          }
          vec2 e = abs(vUv - 0.5) * 2.0; c *= 1.0 - 0.17 * smoothstep(0.82, 1.12, max(e.x, e.y)); // 탁자 끝은 은은하게 어둡게
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    mat.toneMapped = false;
    const m = new THREE.Mesh(geo, mat);
    scene.add(m);
    return { mesh: m, u: mat.uniforms };
  })();
  let lightN = 0;
  function light(at, color, r, peak, dur) { const l = L3[lightN++ % 3], id = (l.id = (l.id || 0) + 1); l.p.copy(at).setY(Math.max(at.y, 0.9)); l.c.set(color); l.r = r; l.i = peak; tween(dur, (k) => { if (l.id === id) l.i = peak * (1 - k); }, E.out); }
  function numberCanvas(text, fill = '#ffffff') {
    const D = DIGITS, h = D.h, cs = [...text].map((c) => D.map[c]).filter(Boolean);
    const w = cs.reduce((a, c) => a + c[2], 0) + D.pad * 2;
    const cv = canvasOf(w, h), g = cv.getContext('2d');
    let x = D.pad;
    for (const c of cs) { g.drawImage(F.digits, c[0] - D.pad, 0, c[1] + D.pad * 2, h, x - D.pad + c[3], 0, c[1] + D.pad * 2, h); x += c[2]; }
    x = D.pad;
    const t = canvasOf(w, h), q = t.getContext('2d');
    for (const c of cs) { q.drawImage(F.digits, c[0] - D.pad, h, c[1] + D.pad * 2, h, x - D.pad + c[3], 0, c[1] + D.pad * 2, h); x += c[2]; }
    q.globalCompositeOperation = 'source-in'; q.fillStyle = fill; q.fillRect(0, 0, w, h);
    g.drawImage(t, 0, 0);
    return cv;
  }
  const numT = {};
  const num = (text, fill = '#ffffff') => numT[text + fill] || (numT[text + fill] = texOf(numberCanvas(String(text), fill)));
  const numH = (glyph) => (glyph * DIGITS.h) / GLYPH;
  function tag(t, height) {
    const i = t.image, w = (height * i.width) / i.height;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, height), faceMaterial(t));
    m.material.depthTest = false; m.material.uniforms.uFlat.value = 1; m.userData = { w, height };
    return m;
  }
  function setNumber(m, text, fill) {
    const t = num(text, fill), w = (m.userData.height * t.image.width) / t.image.height;
    m.material.uniforms.map.value = t;
    if (w !== m.userData.w) { m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(w, m.userData.height); m.userData.w = w; }
  }
  function sign(src, height, order, o = {}) {
    const m = tag(src.isTexture ? src : texOf(src), height);
    m.rotation.x = -Math.PI / 2; m.renderOrder = order;
    if (o.at) m.position.copy(P(o.at[0], o.at[1], o.h ?? 0.45));
    scene.add(m);
    return m;
  }
  const SIDE = { card_gold: '#9c6a18', card_stone: '#4a3f38', token_gold: '#a8741c', token_stone: '#5d544d', button: '#8d8f98' };
  const M_ = DUEL.sdfMargin;
  const shadowOn = 0.02;
  const flatten = new THREE.Matrix4().set(1, -0.42, 0, 0.42 * shadowOn, 0, 0, 0, shadowOn, 0, 0.36, 1, -0.36 * shadowOn, 0, 0, 0, 1);
  const pieces = [];
  const coinBack = Object.fromEntries([['stone', ['#8d857c', '#4c453f', '#c9c2b8']], ['gold', ['#e0a52f', '#7a4a10', '#ffe6a0']]].map(([k, [a, b, hi]]) => {
    const cv = canvasOf(256, 350), g = cv.getContext('2d'), oval = (r) => { g.beginPath(); g.ellipse(128, 175, 126 * r, 173 * r, 0, 0, TAU); };
    oval(1); g.fillStyle = b; g.fill(); oval(0.965); g.fillStyle = a; g.fill();
    g.save(); oval(0.8); g.clip(); g.drawImage(F.back, 0, 0, F.back.naturalWidth, F.back.naturalHeight, 10, 4, 236, 342); g.restore();
    g.lineWidth = 5; oval(0.8); g.strokeStyle = b; g.stroke(); g.lineWidth = 3; oval(0.955); g.strokeStyle = hi; g.stroke(); g.lineWidth = 2; oval(0.83); g.stroke();
    return [k, texOf(cv)];
  }));
  function makePiece(kind, w, map, o = {}) {
    const ratio = DUEL.aspect[kind], h = w * ratio, isCard = kind.startsWith('card'), isTok = kind.startsWith('token'), gold = kind.includes('gold'), win = (DUEL.frames[kind] || {}).win || null;
    const [ax, ay] = isTok ? win : [0.5, 0.5];
    const root = new THREE.Group(), flat = new THREE.Group(), body = new THREE.Group(), off = new THREE.Group();
    flat.rotation.x = -Math.PI / 2;
    off.position.set((0.5 - ax) * w, (ay - 0.5) * h, 0);
    root.add(flat); flat.add(body); body.add(off); scene.add(root);
    const mat = faceMaterial(tex(map), { art: o.art ? tex(o.art) : null, win, gold: o.gold });
    if (o.crop) mat.uniforms.uArt.value.set(...o.crop);
    if (o.art) mat.uniforms.uHot.value = 0;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    face.position.z = 0.004;
    const { g: sg, depth } = slab(kind, w, h);
    const side = solidMaterial(o.side || SIDE[kind], gold ? 0.6 : 0.25);
    const bulk = new THREE.Mesh(sg, side);
    off.add(bulk, face);
    let back = null;
    if (o.back) {
      const [l, t, r, b] = BODY[kind];
      back = new THREE.Mesh(new THREE.PlaneGeometry(w * (r - l), h * (b - t)), faceMaterial(tex(o.back)));
      back.rotation.y = Math.PI; back.position.set(((l + r) / 2 - 0.5) * w, (0.5 - (t + b) / 2) * h, -depth - 0.004);
      off.add(back);
    }
    if (isTok) {
      const [cx, cy, rx, ry] = RING[kind];
      back = new THREE.Mesh(new THREE.PlaneGeometry(rx * w * 2, ry * h * 2), faceMaterial(gold ? coinBack.gold : coinBack.stone));
      back.rotation.y = Math.PI; back.position.set((cx - 0.5) * w, (0.5 - cy) * h, -depth - 0.004);
      off.add(back);
    }
    const m = w * M_, eg = new THREE.PlaneGeometry(w + m * 2, h + m * 2);
    const glow = new THREE.Mesh(eg, edgeMaterial(sdf, kind)); glow.position.z = -depth * 0.5; off.add(glow); glow.visible = false;
    const shade = new THREE.Mesh(eg, edgeMaterial(sdf, kind, true)); shade.matrixAutoUpdate = false; shade.frustumCulled = false; scene.add(shade);
    const gu = glow.material.uniforms;
    const p = {
      kind, w, h, depth, root, flat, body, off, face, bulk, mat, side, back, glow, shade, u: mat.uniforms, isCard, isTok, num: null, base: 0, dark: 0.5, vx: 0, vz: 0, wx: 0, wz: 0, jump: 0, vjump: 0, talk: 0, home: null, ready: false, rd: 0,
      set visible(v) { root.visible = v; shade.visible = v; }, get visible() { return root.visible; },
      setGlow(color, core, a, wd, foot = 0) { glow.visible = a > 0.003; gu.uA.value = a; if (color) gu.uC.value.set(color); if (core) gu.uCore.value.set(core); if (wd) gu.uW.value = wd; gu.uFoot.value = foot; },
      holoTone(k) { const t = HOLO[k]; mat.uniforms.uH.value.forEach((c, i) => c.set(t[i])); side.uniforms.uHC.value.set(t[1]); },
      holo(k) { mat.uniforms.uHolo.value = k; side.uniforms.uHolo.value = k; },
      white(k, color) { if (color) { mat.uniforms.uWC.value.set(color); side.uniforms.uWC.value.set(color); } mat.uniforms.uWhite.value = k; side.uniforms.uWhite.value = k; },
      alpha(a) { mat.uniforms.uA.value = a; side.uniforms.uA.value = a; bulk.visible = a > 0.6; },
      grey(k) { mat.uniforms.uGrey.value = k; },
      kick(v, a = 0, b = 0) { p.vjump = Math.max(p.vjump, v); p.wx += a; p.wz += b; },
      remove() {
        const i = pieces.indexOf(p);
        if (i < 0) return;
        pieces.splice(i, 1); scene.remove(root, shade);
        root.traverse((q) => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } });
        shade.material.dispose();
      },
    };
    pieces.push(p);
    return p;
  }
  function giveNumbers(p) {
    const f = DUEL.frames[p.kind];
    p.born = p.born || STATS[p.name]; [p.atk, p.hp] = p.born; p.max = p.hp; p.due = 0;
    const put = (t, x, y, z, hh) => { const m = tag(t, hh); m.position.set((x - 0.5) * p.w, (0.5 - y) * p.h, z); p.off.add(m); return m; };
    let drop = null;
    if (f.drop) { const [cx, cy, r, tip] = f.drop, low = cy + (r * p.w) / p.h; drop = put(tex('tdrop'), cx, (tip + low) / 2, 0.008, ((low - tip) * p.h * 200) / 196); }
    p.num = { drop, atk: put(num(p.atk), f.atk[0], f.atk[1], 0.012, numH(f.atk[2] * p.w)), hp: put(num(p.hp), f.hp[0], f.hp[1], 0.016, numH(f.hp[2] * p.w)), sw: 0, sa: 0 };
  }
  function setLife(p, hp) { p.hp = hp; setNumber(p.num.hp, hp, hp < p.max ? HURT : p.max > p.born[1] ? GROWN : '#ffffff'); p.num.sw = 1; }
  function grow(p, a, h) { p.atk += a; p.max += h; setLife(p, p.hp + h); setNumber(p.num.atk, p.atk, GROWN); p.num.sa = 1; }
  function updatePiece(p, dt) {
    if (p.jump > 0 || p.vjump > 0) { p.jump += p.vjump * dt; p.vjump -= 26 * dt; if (p.jump <= 0) { p.jump = 0; p.vjump = p.vjump < -2.4 ? -p.vjump * 0.25 : 0; } }
    const sd = Math.min(dt, 0.04);
    p.wx += (-230 * p.vx - 13 * p.wx) * sd; p.vx += p.wx * sd; p.wz += (-230 * p.vz - 13 * p.wz) * sd; p.vz += p.wz * sd;
    p.talk = Math.max(0, p.talk - dt * 6); p.flat.scale.setScalar(1 + p.talk * 0.05);
    p.flat.position.y = p.jump; p.flat.rotation.set(-Math.PI / 2 + p.vx, 0, p.vz);
    const y = p.root.position.y + p.jump, ord = 20 + y * 8 + p.base;
    p.shade.renderOrder = ord - 0.5; p.glow.renderOrder = ord - 0.3; p.bulk.renderOrder = ord; p.face.renderOrder = ord + 0.1; if (p.back) p.back.renderOrder = ord + 0.1;
    p.u.uTime.value = T; p.glow.material.uniforms.uTime.value = T;
    const N = p.num;
    if (N) {
      N.sw = Math.max(0, N.sw - dt * 1.9); N.sa = Math.max(0, N.sa - dt * 1.9);
      const puff = (v) => 1 + Math.sin(Math.min(1, v * 1.35) * Math.PI * 0.5) * 0.75, s = puff(N.sw), sa = puff(N.sa);
      for (const [m, o] of [[N.drop, 0.2], [N.atk, 0.25], [N.hp, 0.3]]) {
        if (!m) continue;
        m.renderOrder = ord + o;
        for (const k of ['uA', 'uWhite', 'uHolo']) m.material.uniforms[k].value = p.u[k].value;
        m.scale.setScalar(m === N.atk ? sa : s);
      }
    }
    if (!p.root.visible) return;
    p.root.updateMatrixWorld(true);
    p.shade.matrix.multiplyMatrices(flatten, p.off.matrixWorld);
    p.shade.matrixWorld.copy(p.shade.matrix); p.shade.matrixWorldNeedsUpdate = true;
    const u = p.shade.material.uniforms;
    u.uSoft.value = 0.1 + y * 0.13; u.uA.value = p.dark * (1 - clamp(y / 9) * 0.55) * (p.noShade ? 0 : 1) * p.u.uA.value;
  }
  function makeHero(side) {
    const me = side === 'me', hole = DUEL.holes[side], ph = 0.3;
    const g = new THREE.Group(); scene.add(g); g.position.copy(P(hole[0], hole[1], ph));
    const w = size(hole[2], ph), h = w * DUEL.aspect.arch;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMaterial(tex(`hero_${side}`))); pic.rotation.x = -Math.PI / 2; pic.renderOrder = 3; pic.material.depthTest = false; pic.material.uniforms.uFlat.value = 1; g.add(pic);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * (1 + M_ * 2), h + w * M_ * 2), edgeMaterial(sdf, 'arch')); glow.rotation.x = -Math.PI / 2; glow.renderOrder = 2.5; g.add(glow);
    const dy = me ? 82.6 : 24.3;
    const drop = sign(tex('drop'), 0.485, 5, { at: [53.7, dy] });
    const hp = sign(num(30), numH(0.2), 6, { at: [53.7, dy + 0.75] });
    const pw = DUEL.holes[`${side}Power`], pr = size(7.3, 0.3);
    const power = sign(tex(`power_${side}`), pr, 3, { at: [pw[0] + 0.05, pw[1]], h: 0.3 });
    const pglow = new THREE.Mesh(new THREE.PlaneGeometry(pr * (1 + M_ * 2), pr * (1 + M_ * 2)), edgeMaterial(sdf, 'disc')); pglow.rotation.x = -Math.PI / 2; pglow.position.copy(power.position); pglow.renderOrder = 2.5; pglow.material.uniforms.uW.value = 0.8; scene.add(pglow);
    const gem = sign(tex('gem'), 0.345, 5, { at: [pw[0] + 0.05, pw[1] - 5.5] }), gn = sign(num(2), numH(0.195), 6, { at: [pw[0] + 0.05, pw[1] - 5.5] });
    return { side, g, pic, glow, drop, hp, power, pglow, gem, gn, w, h, home: g.position.clone(), dropAt: drop.position.clone(), talk: 0, gone: false, used: false, fk: 0, life: 30, sq: 0, vsq: 0, sw: 0, pw: 0, in: 1 };
  }
  const heroes = { me: makeHero('me'), foe: makeHero('foe') };
  function pin(m, at, left = false) {
    const d = 12, k = d / CAMH; camera.add(m); m.rotation.set(0, 0, 0); m.scale.setScalar(k);
    m.position.set(((at[0] / 100 - 0.5) * 16 + (left ? m.userData.w / 2 : 0)) * k, (0.5 - at[1] / 100) * 9 * k, -d); return m;
  }
  const plates = { foe: pin(sign(tex('plate_foe'), 0.475, 7), [0, 11], true), me: pin(sign(tex('plate_me'), 0.475, 7), [0, 86.3], true) };
  const clockCv = canvasOf(300, 84), clockSign = pin(sign(clockCv, 0.34, 7), [0.35, 97.4], true);
  function drawClock() {
    const g = clockCv.getContext('2d'), now = new Date();
    g.clearRect(0, 0, 300, 84);
    g.fillStyle = 'rgba(14,10,9,0.9)'; g.beginPath(); g.roundRect(5, 9, 124, 66, 16); g.fill(); g.lineWidth = 5; g.strokeStyle = '#6d6254'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#1a1410'; g.stroke();
    g.fillStyle = '#8f8678'; g.beginPath(); g.arc(42, 31, 11, 0, 7); g.fill(); g.beginPath(); g.ellipse(42, 60, 20, 15, 0, Math.PI, 0); g.fill();
    g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#000'; g.textAlign = 'center'; g.font = '800 42px Pretendard, sans-serif'; g.strokeText('2', 94, 44); g.fillStyle = '#e9e2d4'; g.fillText('2', 94, 44);
    const t = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`; g.textAlign = 'left'; g.font = '700 36px Pretendard, sans-serif'; g.strokeText(t, 148, 45); g.fillStyle = '#b9b1a3'; g.fillText(t, 148, 45);
    clockSign.material.uniforms.map.value.needsUpdate = true;
  }
  drawClock();
  const pillMe = sign(num('0/9'), numH(0.14), 6, { at: AT.manaMe });
  const pillFoe = sign(num('0/9'), numH(0.14), 6, { at: AT.manaFoe });
  const crystals = Array.from({ length: 10 }, (_, i) => {
    const at = [AT.crystal[0] + i * AT.crystal[2], AT.crystal[1]], off = sign(tex('gem_off'), 0.268, 5, { at }), on = sign(tex('gem'), 0.268, 5.2, { at });
    on.material.uniforms.uA.value = 0; on.material.uniforms.uWC.value.set('#c9ecff');
    return { off, on, k: 0, want: false, lit: false, pop: 0, has: i < 9, home: on.position.clone() };
  });
  let mana = 0, hold = 0, holdWant = 0, holdN = 10, poor = 0;
  function setMana(n, slots = 10) {
    const top = mana || 10;
    crystals.forEach((c, i) => {
      if (i < slots) c.has = true;
      const on = i < n;
      if (on === c.want) return;
      c.want = on;
      later(on ? i * 0.05 : Math.max(0, top - 1 - i) * 0.11, () => { c.lit = c.want; c.pop = on ? 1 : 0.5; if (on) { sfx.blip(700 + i * 55); fxA.add({ p: c.home.clone(), v: V(0, 0, 0), s: [0.2, 0.75], life: 0.35, color: '#8fdcff', kind: 1 }); } });
    });
    mana = n; later(n ? 0.3 : 0, () => setNumber(pillMe, `${n}/${slots}`));
  }
  const decks = [['deck_foe', AT.deckFoe, 1.341], ['deck_me', AT.deckMe, 1.314]].map(([n, at, h]) => {
    const sh = makeDecal(2, 'a = smoothstep(1.0, 0.25, length(vUv * vec2(2.3, 1.05)));', '#120604', false, 3.6); sh.position.copy(P(at[0] - 1.1, at[1] + 1.4, 0.4)); sh.material.uniforms.uA.value = 0.42; scene.add(sh);
    const m = sign(tex(n), h, 4, { at, h: 0.42 });
    return { m, at, home: m.position.clone(), kick: 0 };
  });
  const btn = (() => {
    const w = size(8.35, 0.4), p = makePiece('button', w, 'btn_off');
    const on = new THREE.Mesh(new THREE.PlaneGeometry(w, p.h), faceMaterial(tex('btn_on'))); on.rotation.x = Math.PI; on.position.z = -p.depth - 0.004; on.material.uniforms.uFlat.value = 1; p.u.uFlat.value = 1; p.off.add(on);
    p.root.position.copy(P(AT.button[0], AT.button[1], 0.42)); p.noShade = true; p.off.position.z = p.depth / 2;
    return { p, on, k: 0, green: 0, press: 0 };
  })();
  async function flipButton(on) {
    sfx.thud(0.35, 0.5); sfx.sample('mug', { vol: 0.35, rate: 0.8, pan: 0.5 });
    const a = btn.k, b = on ? 1 : 0;
    await tween(reduce() ? 0.01 : 0.42, (k, raw) => { btn.k = lerp(a, b, k); btn.p.body.rotation.x = btn.k * Math.PI; btn.p.root.position.y = 0.42 + Math.sin(raw * Math.PI) * 0.5; }, E.inOut);
    btn.p.root.position.y = 0.42;
  }
  const history = [];
  function addHistory(name, foe, crop = [49, 65, 200, 200]) {
    const cv = canvasOf(112, 112), g = cv.getContext('2d');
    g.fillStyle = '#120a0a'; g.beginPath(); g.roundRect(1, 1, 110, 110, 16); g.fill();
    g.save(); g.beginPath(); g.roundRect(12, 12, 88, 88, 8); g.clip(); g.drawImage(F[name], ...crop, 12, 12, 88, 88); g.restore();
    g.lineWidth = 11; g.strokeStyle = foe ? '#5c2220' : '#3c4659'; g.beginPath(); g.roundRect(7.5, 7.5, 97, 97, 12); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = foe ? '#9a4a40' : '#74849f'; g.beginPath(); g.roundRect(3.5, 3.5, 105, 105, 14); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.roundRect(13, 13, 86, 86, 8); g.stroke();
    const m = sign(cv, 0.425, 5); history.unshift(m);
    if (history.length > 8) { const o = history.pop(), t = o.material.uniforms.map.value; scene.remove(o); o.geometry.dispose(); o.material.dispose(); own.delete(t); t.dispose(); }
    history.forEach((t, i) => { const to = P(16.45, 32 + i * 5.65, 0.45), from = i ? t.position.clone() : to.clone(); t.visible = i < 6; tween(0.3, (k) => { t.position.lerpVectors(from, to, k); if (!i) t.scale.setScalar(0.3 + 0.7 * k); }, E.out); });
  }
  const TW = size(6.33), GW = size(8.12);
  const tokens = { me: [], foe: [] };
  const slotX = (i, n) => 50 + (i - (n - 1) / 2) * ROW.gap;
  const REST = 0.17;
  function makeToken(pic, o = {}) { const p = makePiece(o.gold ? 'token_gold' : 'token_stone', o.gold ? GW : TW, pic, o); p.name = pic; p.born = o.born; giveNumbers(p); return p; }
  let live = false, gap = -1;
  function seatAll(side, dur = 0.3, except = null) {
    const row = tokens[side], g = side === 'me' ? gap : -1, n = row.length + (g >= 0 ? 1 : 0);
    row.forEach((p, i) => {
      const to = P(slotX(i + (g >= 0 && i >= g ? 1 : 0), n), ROW[side], REST), a = p.root.position.clone();
      p.home = to;
      if (live && p.soft) return;
      p.soft = to.clone();
      if (p === except || p.away) return;
      if (dur <= 0) p.root.position.copy(to); else tween(dur, (k) => { if (!p.away) p.root.position.lerpVectors(a, to, k); }, E.inOut);
    });
  }
  const GOLD_ART = { card: [0, 0.135, 1, 0.83], token: [0.07, 0.2, 0.86, 0.78] };
  tokens.foe = FOES.map((n) => makeToken(n)); tokens.me = MINE.map((n) => makeToken(n));
  seatAll('foe', 0); seatAll('me', 0);
  const HANDH = 2.6, CW = size(7.53, HANDH);
  const hand = [];
  function addCard(pic, o = {}) { const gold = !!o.gold, p = makePiece(gold ? 'card_gold' : 'card_stone', gold ? CW * 0.98 : CW, pic, { back: 'back', ...o }); p.name = pic; p.noShade = true; p.deal = 0; p.up = 0; p.goldCard = gold; p.cost = COST[pic] || 0; p.pose = null; return p; }
  for (const n of HAND) hand.push(addCard(n));
  const golden = addCard('gold_card', { gold: true, art: 'gold_art', crop: GOLD_ART.card }); golden.visible = false; golden.holoTone('gold');
  function handPose(i, n) { const m = Math.max(0.5, (n - 1) / 2), u = n > 1 ? (i - (n - 1) / 2) / m : 0; return { x: (n > 4 ? 44.7 : 46.6) + (i - (n - 1) / 2) * Math.min(7.4, 28 / Math.max(1, n - 1)), y: 96.4 + u * u * 2.9, r: -u * 0.349, h: HANDH + i * 0.12 }; }
  const foeHand = Array.from({ length: 5 }, () => { const p = makePiece('card_stone', CW * 0.79, 'card_golem', { back: 'back' }); p.noShade = true; p.body.rotation.y = Math.PI; return p; });
  const foePose = (i, n) => { const m = Math.max(0.5, (n - 1) / 2), u = n > 1 ? (i - (n - 1) / 2) / m : 0; return { x: 49.9 + (i - (n - 1) / 2) * 5, y: 0.3 - u * u * 2.8, r: u * 0.314, h: 1.6 + i * 0.1 }; };
  const golem = makeToken('tok_golem'), bug = makeToken('tok_bug'), legend = makeToken('gold_token', { gold: true, art: 'gold_art', crop: GOLD_ART.token }), tokMe = makeToken('tok_me'), tokFoe = makeToken('tok_foe');
  for (const p of [golem, bug, legend, tokMe, tokFoe]) p.visible = false;
  const shards = { tok_painter: makeShards(tex('tok_painter'), 'token_stone', TW), tok_bug: makeShards(tex('tok_bug'), 'token_stone', TW) };
  const arrow = makeArrow();
  scene.add(shards.tok_painter, shards.tok_bug, arrow);
  const fxLow = makeFx(220, false, 18), fxBack = makeFx(120, true, 19), fxMid = makeFx(420, false, 56), fxN = makeFx(760, false, 400), fxA = makeFx(560, true, 410);
  scene.add(fxLow.mesh, fxBack.mesh, fxMid.mesh, fxN.mesh, fxA.mesh);
  const GOLDS = ['#fff6d2', '#ffd76a', '#ffb53d', '#ff8f2e'];
  const PAINTS = ['#b8ffb0', '#34d399', '#5ad1ff', '#ff6fb1', '#ffd23f'];
  const ringAt = (p, r, a, y = p.y) => V(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r * 1.12);
  function dustRing(p, n, speed, s = 1) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.2, 0.2), v = speed * rnd(0.6, 1.1); fxLow.add({ p: ringAt(p, 0.45, a, 0.08), v: V(Math.cos(a) * v, 0, Math.sin(a) * v), drag: 3.4, s: [0.3 * s, rnd(0.7, 1.15) * s], life: rnd(0.5, 0.95), color: i % 2 ? '#e9c690' : '#c99c62', alpha: 0.5, kind: 3, rot: rnd(0, 6) }); } }
  function puffRing(p, n, colors, o = {}) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.14, 0.14), v = (o.speed || 4.4) * rnd(0.72, 1.12); fxLow.add({ p: ringAt(p, 0.42, a, 0.1), v: V(Math.cos(a) * v, 0, Math.sin(a) * v), drag: 3.6, s: [0.5 * (o.s || 1), rnd(0.95, 1.5) * (o.s || 1)], life: rnd(0.8, 1.35) * (o.life || 1), color: colors[i % colors.length], alpha: o.alpha || 0.62, kind: 3, rot: rnd(0, 6), vr: rnd(-0.6, 0.6) }); } }
  function sparkle(p, n, speed, o = {}) { const C = o.colors || GOLDS; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = speed * Math.sqrt(Math.random()); fxA.add({ p: p.clone(), v: V(Math.cos(a) * v, rnd(0, 2.5), Math.sin(a) * v), g: 3, drag: 2.2, s: [rnd(0.1, 0.32) * (o.s || 1), 0.03], life: rnd(0.45, 1.1) * (o.life || 1), color: C[i % C.length], kind: i % 3 ? 1 : 0, delay: rnd(0, o.spread || 0.05), rot: rnd(0, 1.5) }); } }
  function flakes(p, n, speed, colors, o = {}) { for (let i = 0; i < n; i++) { const t = rnd(0, TAU), v = speed * Math.pow(Math.random(), 0.55); (o.low ? fxLow : fxN).add({ p: V(p.x + Math.cos(t) * 0.3, p.y, p.z + Math.sin(t) * 0.4), v: V(Math.cos(t) * v, 0, Math.sin(t) * v), drag: o.drag || 5, s: [rnd(0.05, 0.15) * (o.s || 1), 0.03], life: rnd(0.55, 1.25) * (o.life || 1), color: colors[i % colors.length], kind: 2, alpha: 0.95, fade: 3, delay: rnd(0, o.spread || 0.16) }); } }
  function chunks(p, n, speed, colors, s = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = speed * rnd(0.35, 1); fxN.add({ p: ringAt(p, 0.35, a, 0.4), v: V(Math.cos(a) * v, rnd(2, 6), Math.sin(a) * v), g: 16, drag: 1.4, s: [rnd(0.1, 0.26) * s, rnd(0.05, 0.12) * s], life: rnd(0.6, 1.1), color: colors[i % colors.length], kind: 5, rot: rnd(0, 6), vr: rnd(-9, 9), fade: 5 }); } }
  function flames(p, n, speed, s, colors = ['#fff0b0', '#ffc94a', '#ff9a2a', '#ff6a1e']) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.2, 0.2), v = speed * rnd(0.5, 1.1); fxA.add({ p: ringAt(p, 0.5, a, 0.3), v: V(Math.cos(a) * v, 0, Math.sin(a) * v - 0.5), drag: 3.4, s: [rnd(0.5, 0.9) * s, 0.08], life: rnd(0.4, 0.95), color: colors[i % colors.length], kind: 0, alpha: 0.85, delay: rnd(0, 0.08) }); } }
  function flash(p, s, color, life = 0.3) { fxA.add({ p: p.clone(), v: V(0, 0, 0), s: [s * 0.5, s], life, color, kind: 0 }); }
  function streak(p, angle, len, color = '#ffffff', life = 0.2, wd = 0.2) {
    fxA.add({ p: p.clone(), v: V(0, 0, 0), s: [wd, wd * 0.35], ar: len / wd, life, color, kind: 0, rot: angle, fade: 2.6 });
    fxA.add({ p: p.clone(), v: V(0, 0, 0), s: [wd * 0.5, wd * 0.2], ar: (len * 2.3) / wd, life, color: '#ffffff', kind: 0, rot: angle, fade: 2.6 });
  }
  function splash(p, n, speed, colors, s = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = speed * rnd(0.3, 1); fxN.add({ p: ringAt(p, rnd(0, 0.2), a, p.y), v: V(Math.cos(a) * v, 0, Math.sin(a) * v), drag: 4.5, s: [rnd(0.12, 0.4) * s, rnd(0.1, 0.3) * s], ar: rnd(1, 2.6), face: true, life: rnd(0.5, 1.15), color: colors[i % colors.length], kind: 2, alpha: 0.95, fade: 4 }); } }
  function comet(from, to, sec, o = {}) {
    let was = from.clone(); const C = o.colors || GOLDS, s = o.s || 1;
    return tween(sec, (k, raw) => {
      const p = V(lerp(from.x, to.x, k), 1 + Math.sin(raw * Math.PI) * (o.high || 1.4), lerp(from.z, to.z, k) + Math.sin(raw * Math.PI) * (o.bend || 0));
      for (let j = 0; j < 4; j++) fxA.add({ p: was.clone().lerp(p, j / 4), v: V(rnd(-0.35, 0.35), 0, rnd(-0.35, 0.35)), s: [(j % 2 ? 0.4 : 0.26) * s, 0.03], life: rnd(0.25, 0.5), color: C[(j + Math.floor(raw * 9)) % C.length], kind: j % 2 });
      was = p;
    }, E.inOut);
  }
  let shakeT = 0, shakeA = 0, shakeD = 1;
  function shake(a, sec) { if (reduce() || (shakeT > 0 && a < shakeA * (shakeT / shakeD))) return; shakeA = a; shakeT = shakeD = sec; }
  const toys = CORNER.map(() => ({ x: 0, v: 0 }));
  function poke(i, v = 1) { toys[i].v += 9 * v; }
  function shock(p, power, not) {
    for (const q of [...tokens.me, ...tokens.foe]) { if (q === not || !q.visible || q.away) continue; const dx = q.root.position.x - p.x, dz = q.root.position.z - p.z, d = Math.hypot(dx, dz), k = Math.max(0, 1 - d / 6) * power; if (k > 0.05) later(d / 26, () => q.kick(4.6 * k, (dz > 0 ? -1 : 1) * 5 * k, -Math.sign(dx || 1) * 5 * k)); }
    for (const d of decks) d.kick = Math.max(d.kick, Math.min(1, power * 0.8));
    for (let i = 0; i < 4; i++) poke(i, power * 0.28);
    for (const h of Object.values(heroes)) h.vsq += power * 2.2;
  }
  const decal = [];
  const addDecal = (m) => { scene.add(m); decal.push(m); return m; };
  const cracks = [0, 1].map((i) => { const m = addDecal(makeDecal(5.2, `${CRACKS} a = max(m, gl); c = mix(uC, vec3(1.0), smoothstep(0.3, 0.9, m));`, '#bfe6ff', true, 14)); m.material.uniforms.uSeed.value = i + 0.37; return m; });
  function crack(i, p, color, reach, sec) {
    const m = cracks[i], u = m.material.uniforms, id = (m.userData.id = (m.userData.id || 0) + 1);
    m.position.copy(p).setY(0.05); m.rotation.z = rnd(0, TAU); u.uC.value.set(color);
    tween(0.16, (k) => { if (m.userData.id === id) { u.uK.value = reach * k; u.uA.value = 1; } }, E.out).then(() => tween(sec, (k) => { if (m.userData.id === id) u.uA.value = 1 - k; }, E.in2));
  }
  const bursts = [0, 1, 2].map(() => addDecal(makeDecal(3.4, 'float s = pow(0.5 + 0.5 * sin(th * 10.0 + uSeed * 6.0 + sin(th * 3.0) * 0.8), 2.4); a = smoothstep(uK * (0.5 + 0.5 * s), uK * 0.12, r) * (0.35 + 0.75 * s) + smoothstep(uK * 0.42, 0.0, r); c = mix(uC, vec3(1.0), smoothstep(uK * 0.5, 0.0, r));', '#ffd84a', true, 416)));
  let burstN = 0;
  function burst(p, color, s = 1, sec = 0.24) { const m = bursts[burstN++ % 3], u = m.material.uniforms; m.position.copy(lift(p, 2)); m.scale.setScalar(s * near2(2)); u.uC.value.set(color); u.uSeed.value = Math.random(); tween(sec, (k) => { u.uK.value = 0.25 + k * 0.75; u.uA.value = 1 - k * k; }, E.out); }
  const halo = addDecal(makeDecal(3.6, 'a = pow(max(0.0, 1.0 - r), 1.5) + smoothstep(0.1, 0.0, abs(r - uK)) * (1.0 - uK);', '#ff9a2e', true, 15));
  function pulse(p, color, sec = 0.7) { const u = halo.material.uniforms; halo.position.copy(p).setY(0.07); u.uC.value.set(color); tween(sec, (k) => { u.uK.value = k; u.uA.value = 1 - k; }, E.out); }
  const splats = Array.from({ length: 4 }, () => { const s = sign(tex('star'), 1, 420), n = sign(num('-1'), numH(0.31), 421); s.visible = n.visible = false; return { s, n, id: 0, on: null, k: 1, turn: 0 }; });
  let splatN = 0;
  function hurt(who, text, o = {}) {
    const S = splats[splatN++ % 4], id = ++S.id, k1 = o.size || 0.88, turn = rnd(-0.5, 0.5), u = S.s.material.uniforms, v = S.n.material.uniforms;
    S.on = who; setNumber(S.n, text); S.s.visible = S.n.visible = true;
    tween(0.22, (k) => { if (S.id !== id) return; S.k = k1 * (1.42 - 0.42 * k); S.turn = turn + (1 - k) * 0.5; u.uA.value = v.uA.value = Math.min(1, k * 5); }, E.out);
    tween(o.fade || 0.8, (k) => { if (S.id !== id) return; u.uA.value = v.uA.value = 1 - k; }, E.in2, o.stay || 1.2).then(() => { if (S.id === id) { S.s.visible = S.n.visible = false; S.on = null; } });
  }
  const banner = sign(tex('banner'), 2.55, 440), bannerRays = addDecal(makeDecal(13, 'float s = pow(0.5 + 0.5 * sin(th * 15.0 + uTime * 0.5), 3.0) * 0.5 + pow(0.5 + 0.5 * sin(th * 9.0 - uTime * 0.7), 5.0) * 0.7; a = (s * 0.8 + 0.25) * smoothstep(uK, 0.0, r);', '#ffc24a', true, 439));
  banner.visible = false;
  const zTex = (() => { const cv = canvasOf(64, 64), g = cv.getContext('2d'); g.font = '900 54px Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#063a08'; g.strokeText('Z', 32, 34); g.fillStyle = '#3fe86a'; g.fillText('Z', 32, 34); return texOf(cv); })();
  let zs = [];
  function sleepy(p) { for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.29), faceMaterial(zTex)); m.rotation.x = -Math.PI / 2; m.material.depthTest = false; m.material.uniforms.uFlat.value = 1; m.visible = false; scene.add(m); zs.push({ m, p, o: i / 3 }); } }
  function wake(list) { zs = zs.filter((z) => { if (!list.includes(z.p)) return true; scene.remove(z.m); z.m.geometry.dispose(); z.m.material.dispose(); return false; }); }
  const cam = { tilt: 0.5, dist: 0.76, x: 0, z: 0.3 };
  const par = { x: 0, y: 0 };
  let focus = null, turnMe = false, sticky = false;
  const act = (fn) => async () => { busy = true; focus = null; try { await fn(); } finally { busy = false; if (!sticky) rate = 1; } };
  const air = (g, h) => lift(V(g.x, REST, g.z), h);
  function glowOut(p, color, core, wd, sec) { const id = (p.lid = (p.lid || 0) + 1); p.lit = true; p.setGlow(color, core, 1, wd); return tween(sec, (k) => { if (p.lid === id) p.setGlow(null, null, 1 - k); }, E.in2).then(() => { if (p.lid === id) p.lit = false; }); }
  function settle(p) { p.away = false; p.lifted = false; p.base = 0; p.hold = null; p.body.rotation.set(0, 0, 0); p.body.scale.setScalar(1); p.root.position.copy(p.soft || p.home); }
  const sheen = (p, sec = 1) => tween(sec, (k) => { p.u.uSheen.value = -0.2 + k * 2.2; }, E.inOut);
  function land(p, power, o = {}) {
    const at = p.root.position.clone().setY(0.1);
    hitStop(0.02 + power * 0.03); shake(0.04 + power * 0.1, 0.16 + power * 0.34);
    sfx.thud(Math.min(1.2, 0.5 + power * 0.5), 0); sfx.sample('bonk', { vol: 0.3 + Math.min(1, power) * 0.4, rate: 0.75 });
    puffRing(at, Math.round(8 + power * 10), o.cloud || ['#fff3dc', '#f3ddb4', '#e2c08c'], { speed: 2.4 + power * 2.2, s: 0.5 + power * 0.42, life: 0.7 + power * 0.25 });
    shock(at, power, p);
    if (o.crack) { crack(0, at, o.crack, Math.min(1, 0.5 + power * 0.38), 0.7 + power * 0.5); if (power > 1) crack(1, at, '#ffffff', 0.8, 1); }
  }
  async function play(c, g, o) {
    const r = reduce(), home = g.soft, H = 2.4, over = air(home, H), Q = o.quick ? 0.6 : 1, s1 = (size(8.6, H) / c.w) * 1.2, tone = HOLO[o.tone];
    c.hold = null;
    const a = c.root.position.clone(), s0 = c.body.scale.x, gc = [c.body.rotation.x, c.body.rotation.y, c.body.rotation.z], d0 = c.u.uDark.value;
    c.holoTone(o.tone); c.noShade = false; c.base = 30;
    sfx.sample('glass', { vol: 0.2, rate: 1.6 });
    tween(0.14, (k) => { c.holo(k); c.u.uDark.value = d0 * (1 - k); }, E.out, r ? 0 : o.glide * 0.45);
    light(home, tone[1], 4.6, 1.2, o.hold + 0.7);
    await tween(r ? 0.1 : o.glide, (k) => { c.root.position.lerpVectors(a, over, k); c.body.scale.setScalar(lerp(s0, s1, k)); c.body.rotation.set(gc[0] * (1 - k), gc[1] * (1 - k), gc[2] * (1 - k)); }, E.out);
    if (dead) return;
    const t0 = T; c.hold = () => { c.body.scale.setScalar(s1 * (1 + (T - t0) * 0.03)); if (!r && Math.random() < 0.5) fxA.add({ p: V(over.x + rnd(-0.75, 0.75), H + 0.2, over.z + rnd(-1, 1)), v: V(rnd(-0.2, 0.2), 0, rnd(-1.2, -0.3)), s: [rnd(0.05, 0.14), 0.02], life: rnd(0.35, 0.7), color: tone[2], kind: 0 }); };
    await wait(r ? 0.15 : o.hold);
    if (dead) return;
    sfx.sample('fire', { vol: 0.5, rate: 1.5 });
    tween(0.18, (k) => { c.setGlow(o.flame, '#ffffff', 1, 0.35 + k * 0.65); c.white(k * 0.6, tone[3]); }, E.in);
    sparkle(over.clone().setY(H + 0.2), 14, 4, { colors: ['#ffffff', tone[2], o.flame] });
    await wait(r ? 0.08 : 0.17 * Q);
    if (dead) return;
    c.hold = null; c.white(1, o.plain); c.holo(0);
    tween(0.16, (k) => { c.alpha(1 - k); c.setGlow(null, null, 1 - k); }, E.in, 0.05).then(() => { if (!dead) c.remove(); });
    const Hh = 3.4, spot = air(V(home.x, 0, home.z - (r ? 0 : 0.42)), Hh), S = 1.16 * near2(Hh);
    g.visible = true; g.base = 34; g.lit = true; g.lid = (g.lid || 0) + 1; g.root.position.copy(spot); g.white(1, '#ffffff'); g.setGlow(o.glow[0], o.glow[1], 1, 0.9);
    if (o.pop) o.pop(spot);
    await tween(r ? 0.1 : 0.27 * Q, (k) => { g.body.scale.setScalar(S * lerp(0.82, 1, k)); if (!r) o.open(g, k); g.white((1 - k) * 0.85); }, E.out);
    if (dead) return;
    g.body.rotation.set(0, 0, 0); g.white(0);
    const t1 = T; if (!r) g.hold = () => { const t = T - t1; g.body.rotation.x = Math.sin(t * 3.4) * 0.07; g.body.rotation.y = Math.sin(t * 2.6) * 0.1; g.body.scale.setScalar(S * (1 + t * 0.08)); };
    await wait(r ? 0.15 : o.hang);
    if (dead) return;
    g.hold = null;
    const s2 = g.body.scale.x, rx = g.body.rotation.x, ry = g.body.rotation.y, up = air(V(home.x, 0, home.z - 0.2), Hh + 0.5);
    if (!r) { sfx.whoosh(); await tween(0.2 * Q, (k) => { g.root.position.lerpVectors(spot, up, k); g.body.rotation.set(lerp(rx, -0.8, k), ry * (1 - k), 0); g.body.scale.setScalar(lerp(s2, s2 * 0.84, k)); }, E.inOut); if (dead) return; }
    const p1 = g.root.position.clone(), s3 = g.body.scale.x, rx1 = g.body.rotation.x;
    await tween(r ? 0.08 : 0.14, (k) => { g.root.position.lerpVectors(p1, home, k); g.body.scale.setScalar(lerp(s3, 1, k)); g.body.rotation.x = rx1 * (1 - k); }, E.in2);
    if (dead) return;
    settle(g);
    land(g, o.power, { crack: o.crack, cloud: o.cloud });
    glowOut(g, o.glow[0], o.glow[1], 0.95, o.power > 1 ? 1.3 : 0.8); g.holoTone(o.tone); tween(0.45, (k) => { g.holo(0.75 * (1 - k)); }, E.out);
    if (o.boom) o.boom(home);
  }
  let dying = 0;
  function die(q) {
    wake([q]);
    tween(0.16, (k) => q.grey(k)).then(() => {
      dying -= 1;
      if (dead) return;
      const side = tokens.foe.includes(q) ? 'foe' : 'me', S = makeShards(tex(q.name), q.kind, TW), at = q.root.position.clone(), row = tokens[side];
      scene.add(S);
      S.position.copy(at).setY(at.y + 0.12); S.visible = true; q.visible = false;
      sfx.sample('crash', { vol: 0.16, rate: 1.8 }); sfx.rattle(0.2, 0);
      for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), d = rnd(0, 0.4), v = rnd(0.2, 1.1); fxMid.add({ p: V(at.x + Math.cos(a) * d, 0.4, at.z + Math.sin(a) * d), v: V(Math.cos(a) * v, 0, Math.sin(a) * v - 0.5), drag: 1.6, s: [rnd(0.4, 0.7), rnd(0.8, 1.3)], life: rnd(0.6, 1.15), color: ['#ffb469', '#ffe6cf', '#ffd2d8', '#fff6ee'][i % 4], alpha: 0.6, kind: 3, rot: rnd(0, 6), delay: rnd(0, 0.1) }); }
      tween(1.05, (k) => { S.material.uniforms.uT.value = k * 1.05; }, E.line).then(() => { scene.remove(S); S.geometry.dispose(); S.material.dispose(); });
      for (const Z of splats) if (Z.on === q) { const id = ++Z.id, u = Z.s.material.uniforms, v = Z.n.material.uniforms; tween(0.4, (k) => { if (Z.id === id) u.uA.value = v.uA.value = 1 - k; }, E.in2).then(() => { if (Z.id === id) { Z.s.visible = Z.n.visible = false; Z.on = null; } }); }
      const i = row.indexOf(q); if (i >= 0) row.splice(i, 1);
      seatAll(side, 0.35); q.remove();
    });
  }
  function wound(q, n) {
    if (q.pic) { q.vsq += 7; q.life = Math.max(1, q.life - n); setNumber(q.hp, q.life, HURT); q.sw = 1; later(0.09, () => hurt(q, `-${n}`, { size: 1.17, stay: 1.4 })); return; }
    setLife(q, q.hp - n); later(0.09, () => hurt(q, `-${n}`));
    if (q.hp <= 0) { dying += 1; later(0.62, () => die(q)); }
  }
  async function attack(p, q, way, o = {}) {
    const r = reduce(), hero = q.pic ? q : null, a = p.soft, p00 = p.root.position.clone(), s00 = p.body.scale.x, H = 1.7, s = 1.2 * near2(H), up = air(a, H);
    const A0 = a.clone(), where = () => (hero ? V(hero.home.x, REST, hero.home.z) : V(q.root.position.x, REST, q.root.position.z));
    const t = where(), dir = t.clone().sub(a).normalize(), aim = hero ? t.clone().addScaledVector(dir, -0.62) : t;
    p.away = true; p.base = 14; p.ready = false;
    sfx.swish(0.16, 0);
    await tween(r ? 0.05 : o.aimed ? 0.1 : 0.12, (k) => { p.root.position.lerpVectors(p00, up, k); p.body.scale.setScalar(lerp(s00, s, k)); }, E.out);
    if (dead) return;
    const from = air(a.clone().addScaledVector(dir, 0.3), 2.3), to = air(aim, 2.3);
    const rim = (k) => { if (hero) { hero.glow.material.uniforms.uA.value = k; return; } q.lit = k > 0.01; q.setGlow('#ffffff', '#ffffff', k, 0.5); };
    if (!o.aimed) {
      if (hero) { hero.glow.material.uniforms.uC.value.set('#ffffff'); hero.glow.material.uniforms.uCore.value.set('#ffffff'); hero.glow.material.uniforms.uW.value = 0.4; }
      sfx.tick();
      tween(r ? 0.01 : 0.17, (k) => { arrow.userData.set(from, to, 0.35 + 0.65 * k, Math.min(1, k * 2)); rim(k); }, E.out);
      await wait(r ? 0.25 : 0.36);
      if (dead) return;
      tween(0.13, (k) => { arrow.userData.set(from, to, 1, 1 - k); rim(1 - k); });
    }
    const smash = () => {
      const c = where(), mid = hero ? aim : c.clone().addScaledVector(dir, -0.35);
      hitStop(0.05); shake(hero ? 0.13 : 0.08, 0.26);
      sfx.sample('bonk', { vol: 0.7, rate: 0.85 }); sfx.thud(0.7, 0);
      fxA.add({ p: air(mid, 2.6), v: V(0, 0, 0), s: [2.1, 0.5], life: 0.14, color: '#ffffff', kind: 1, rot: rnd(0, 1) }); flash(air(mid, 2.5), 1.8, '#fffbe6', 0.14);
      if (hero) streak(air(mid, 2.7), 0.95, 3, '#fff6d8', 0.16, 0.5);
      later(0.04, () => burst(hero ? c : c, '#ffd23a', hero ? 1.2 : 0.95, 0.26));
      sparkle(air(mid, 1.6), 12, 4.5, { colors: ['#fff6c8', '#ffd84a', '#ffb52e'] });
      if (o.hit) o.hit();
      wound(q, p.atk);
      if (!hero) { wound(p, q.atk); q.kick(2.6, dir.z * -7, 0); }
    };
    let back = o.aimed ? 0.35 : 0.17, arc = 0.4;
    if (r) { await tween(0.12, (k) => { p.root.position.lerpVectors(up, air(aim.clone().addScaledVector(dir, -0.5), H), k); }, E.in); if (dead) return; smash(); }
    else if (way === 'stomp') {
      await tween(0.1, (k) => { p.body.scale.set(s * (1 + 0.12 * k), s * (1 - 0.2 * k), s); }, E.out);
      if (dead) return;
      sfx.sample('boing', { vol: 0.5, rate: 1.1 }); fxA.add({ p: air(a, 0.4), v: V(0, 0, 0), s: [0.7, 2], life: 0.4, color: '#ffd23c', kind: 4 });
      await tween(0.4, (k) => { const g = A0.clone().lerp(where(), k); p.root.position.copy(air(g, lerp(H, 0.9, k * k) + Math.sin(k * Math.PI) * 3.6)); p.body.rotation.x = -TAU * E.inOut(k); p.body.scale.setScalar(s); }, E.line);
      if (dead) return;
      p.body.rotation.x = 0; smash(); sfx.sample('boing', { vol: 0.45, rate: 1.45 }); fxA.add({ p: air(where(), 1), v: V(0, 0, 0), s: [0.6, 2.4], life: 0.4, color: '#5ab8ff', kind: 4 });
      back = 0.36; arc = 2.2;
    } else if (way === 'slash') {
      const pull = air(a.clone().addScaledVector(dir, -0.32), H + 0.3), hit = air(aim.clone().addScaledVector(dir, -0.72), H - 0.5), p0 = p.root.position.clone();
      await tween(0.12, (k) => { p.root.position.lerpVectors(p0, pull, k); p.body.rotation.set(0.2 * k, 0, -0.22 * k); }, E.out);
      if (dead) return;
      sfx.sample('slash', { vol: 0.6, rate: 1.05 });
      await tween(0.09, (k) => { p.root.position.lerpVectors(pull, hit, k); p.body.rotation.set(0.2 - 0.45 * k, 0, -0.22 + 0.4 * k); }, E.in);
      if (dead) return;
      smash(); streak(air(where(), 3.2), 0.9, 2.7, '#e8f6ff', 0.24, 0.34); later(0.07, () => { sfx.sample('slash', { vol: 0.4, rate: 1.35 }); streak(air(where(), 3.2), -0.75, 2.5, '#e8f6ff', 0.24, 0.3); });
    } else if (way === 'bash') {
      const pull = air(a.clone().addScaledVector(dir, -0.22), H + 0.2), hit = air(aim.clone().addScaledVector(dir, -0.6), H - 0.5), p0 = p.root.position.clone(), lean = rnd(-0.14, 0.14);
      await tween(0.06, (k) => { p.root.position.lerpVectors(p0, pull, k); }, E.out);
      if (dead) return;
      await tween(0.13, (k) => { p.root.position.lerpVectors(pull, hit, k); p.body.rotation.set(dir.z * 0.35 * k, 0, lean * k); }, E.in);
      if (dead) return;
      smash();
    } else {
      const hit = air(aim.clone().addScaledVector(dir, -0.5), H - 0.3), p0 = p.root.position.clone();
      await tween(0.16, (k) => { p.root.position.lerpVectors(p0, hit, k); p.body.rotation.set(0.2 * k, 0, 0.5 * Math.sin(k * Math.PI) - 0.25 * k); }, E.in);
      if (dead) return;
      smash(); sfx.sample('splat', { vol: 0.45, rate: 1.3 }); splash(air(aim, 2.2), 22, 5.5, PAINTS);
    }
    const p1 = p.root.position.clone(), q1 = p.body.rotation.clone(), s1 = p.body.scale.x;
    await tween(r ? 0.1 : back, (k, raw) => { p.root.position.lerpVectors(p1, a, k); p.root.position.y += Math.sin(raw * Math.PI) * arc; p.body.rotation.set(q1.x * (1 - k), 0, q1.z * (1 - k)); p.body.scale.setScalar(lerp(s1, 1, k)); }, way === 'stomp' ? E.line : E.out);
    if (dead) return;
    if (!tokens.me.includes(p) && !tokens.foe.includes(p)) return;
    settle(p); p.kick(1.6); sfx.thud(0.25, 0); dustRing(a, 5, 1.3, 0.5); addHistory(p.name, tokens.foe.includes(p));
  }
  async function deal() {
    const r = reduce(), label = document.querySelector('.pl.tucked:not(.silent)');
    drawClock();
    if (label) pin(plates.foe, [0, 34], true);
    sfx.sample('crash', { vol: 0.12, rate: 0.5 }); sfx.thud(0.8, 0);
    tween(r ? 0.01 : 1.15, (k) => { cam.tilt = 0.5 * (1 - k); cam.dist = lerp(0.76, 1, k); cam.z = 0.3 * (1 - k); }, E.inOut);
    for (const [h, d] of [[heroes.foe, 0.5], [heroes.me, 0.66]]) {
      h.in = 0; h.pic.visible = false;
      later(r ? 0 : d, () => { h.pic.visible = true; tween(r ? 0.01 : 0.2, (k) => { h.in = k; }, E.in).then(() => { if (dead) return; h.vsq += 3; sfx.thud(0.6, 0); dustRing(h.home, 8, 1.6, 0.6); }); });
    }
    hand.forEach((c, i) => { later(0.55 + i * 0.09, () => sfx.flip(0.4)); tween(0.45, (k) => { c.deal = k; }, E.out, 0.5 + i * 0.09); });
    await wait(r ? 0.2 : 1.35);
  }
  const rivalTurn = act(async () => {
    const r = reduce(), c = foeHand.pop(), from = c.root.position.clone(), z0 = c.body.rotation.z;
    const H = 6, to = P(AT.show[0], AT.show[1], H), w = size(18.6, H) / c.w;
    sfx.swish(0.4, -0.2); sfx.flip(0.7);
    c.noShade = false; c.base = 20;
    await tween(r ? 0.2 : 0.5, (k, raw) => { c.root.position.lerpVectors(from, to, k); c.root.position.y = lerp(from.y, to.y, k) + Math.sin(raw * Math.PI) * 0.6; c.body.rotation.set(0, Math.PI * (1 - k), z0 * (1 - k) + Math.sin(raw * Math.PI) * 0.12); c.body.scale.setScalar(lerp(1, w, k)); c.setGlow('#8fe9ff', '#f4feff', k, 0.5); }, E.out);
    if (dead) return;
    sfx.shimmer(false);
    await wait(r ? 0.7 : 1.15);
    if (dead) return;
    tokens.foe.push(golem); golem.away = true; seatAll('foe', 0.25, golem);
    c.setGlow(null, null, 0);
    const ROCK = ['#8a8078', '#6d655e', '#b3a99e', '#57504a'];
    await play(c, golem, {
      tone: 'blue', glide: 0.28, hold: 0.42, hang: 0.28, flame: '#a36bff', plain: '#dffbff', glow: ['#59c8ff', '#ffffff'], power: 0.85, crack: '#a9d8ff',
      open: (g, k) => { g.body.rotation.z = (1 - k) * -2.6; },
      pop: (at) => chunks(at.clone().setY(1), 10, 3, ROCK, 0.9),
      boom: (at) => { sfx.sample('crash', { vol: 0.22, rate: 0.7 }); chunks(at, 22, 6, ROCK, 1.15); },
    });
    if (dead) return;
    sleepy(golem); addHistory('tok_golem', true);
    await wait(0.16);
    if (dead) return;
    tokens.foe.push(bug); bug.away = true; seatAll('foe', 0.2, bug);
    const b0 = golem.home.clone(), b1 = bug.home.clone(), BITS = ['#35f0ff', '#ff3fc8', '#b7ff3c', '#ffffff'];
    const bits = (at, n, v) => { for (let i = 0; i < n; i++) fxN.add({ p: V(at.x + rnd(-0.5, 0.5), 1.5, at.z + rnd(-0.6, 0.6)), v: V(rnd(-v, v), 0, rnd(-v, v) * 0.4), drag: 3, s: [rnd(0.06, 0.16), rnd(0.04, 0.1)], ar: rnd(1, 5), life: rnd(0.12, 0.4), color: BITS[i % 4], kind: 6, fade: 6 }); };
    sfx.sample('squeak', { vol: 0.4, rate: 1.3 }); golem.kick(2.5); bug.base = 10;
    for (let i = 0; i < (r ? 0 : 3); i++) {
      const g = b0.clone().lerp(b1, (i + 1) / 4); g.x += rnd(-0.2, 0.2); g.z += [-0.55, 0.3, -0.25][i];
      bug.visible = true; bug.white(0.45, BITS[i]); bug.root.position.copy(air(g, 1.6)); bug.body.scale.set(0.8 + rnd(0, 0.6), 0.75 + rnd(0, 0.3), 1); bug.body.rotation.z = rnd(-0.5, 0.5); bits(g, 12, 4); sfx.blip([880, 620, 990][i]);
      await wait(0.06); bug.visible = false; await wait(0.035);
      if (dead) return;
    }
    bug.visible = true; bug.white(0); bug.body.rotation.z = 0;
    await tween(0.13, (k) => { bug.root.position.copy(air(b1, lerp(2.2, REST, k))); bug.body.scale.setScalar(lerp(1.25, 1, k)); }, E.in);
    if (dead) return;
    settle(bug); land(bug, 0.25); bits(b1, 16, 5); sleepy(bug);
    await wait(0.18);
    if (dead) return;
    await attack(tokens.foe[0], heroes.me, 'brush');
    await wait(0.15);
  });
  function showBanner() {
    const r = reduce(), at = P(50, 45.5, 8), U = bannerRays.material.uniforms;
    banner.visible = true; banner.material.uniforms.uA.value = 1; banner.position.copy(at); bannerRays.position.copy(at).setY(7.9);
    sfx.boomTada();
    tween(r ? 0.05 : 0.32, (k) => { banner.scale.setScalar(Math.max(0.01, k)); U.uA.value = Math.min(1, k) * 0.75; U.uK.value = k; }, E.back);
    for (let i = 0; i < 16; i++) fxA.add({ p: V(rnd(-3, 3), 8.2, rnd(-1.5, 1)), v: V(rnd(-1.5, 1.5), 0, rnd(-1, 0.6)), s: [rnd(0.1, 0.24), 0.02], life: rnd(0.6, 1.3), color: GOLDS[i % 3], kind: 1, delay: rnd(0.1, 0.5) });
    return () => tween(0.22, (k) => { banner.scale.setScalar(1 + k * 0.12); banner.material.uniforms.uA.value = 1 - k; U.uA.value = 0.75 * (1 - k); }, E.in).then(() => { banner.visible = false; });
  }
  const ignite = act(async () => {
    const r = reduce();
    wake(tokens.foe);
    const hide = showBanner();
    later(0.45, () => flipButton(true));
    later(0.7, () => setMana(10));
    later(1.1, () => { turnMe = true; for (const p of tokens.me) p.ready = true; });
    await wait(r ? 0.6 : 1.2);
    if (dead) return;
    hide();
    const c = golden, from = P(AT.deckMe[0], AT.deckMe[1], 1), to = P(AT.drawn[0], AT.drawn[1], 8), w = size(26, 8) / c.w;
    decks[1].kick = 1; sfx.flip(1); sfx.swish(0.5, 0.4);
    c.visible = true; c.noShade = false; c.away = true; c.base = 30; c.body.scale.setScalar(0.8);
    await tween(r ? 0.25 : 0.62, (k, raw) => { c.root.position.lerpVectors(from, to, k); c.root.position.y = lerp(1, 8, k) + Math.sin(raw * Math.PI) * 1.2; c.body.rotation.set(Math.sin(raw * Math.PI) * 0.3, Math.PI * (1 - k), (1 - k) * -1.2); c.body.scale.setScalar(lerp(0.8, w, k)); c.setGlow('#ffb52e', '#fff3c4', k * 0.9, 0.5); }, E.out);
    if (dead) return;
    sfx.sparkle(); sfx.shimmer(true); sheen(c); sparkle(to.clone().setY(8.3), 22, 5, { life: 1.2 }); flash(to.clone().setY(7.7), 8, '#ffcf6a', 0.5);
    const t0 = T; c.hold = () => { const t = T - t0; c.body.rotation.x = Math.sin(t * 1.7) * 0.13; c.body.rotation.y = Math.sin(t * 1.3) * 0.2; };
    await wait(r ? 0.8 : 1.25);
    if (dead) return;
    c.hold = null;
    hand.push(c); c.deal = 1; c.away = false; c.pose = null; focus = c; c.enter = { p: c.root.position.clone(), s: c.body.scale.x, r: [c.body.rotation.x, c.body.rotation.y, c.body.rotation.z], k: 0 };
    sfx.swish(0.3, 0);
    await tween(r ? 0.2 : 0.5, (k) => { if (c.enter) c.enter.k = k; }, E.inOut);
    c.enter = null;
  });
  async function battle() {
    const [kid, merc] = MINE.map((n) => tokens.me.find((p) => p.name === n)), painter = tokens.foe.find((p) => p.name === 'tok_painter' && p.hp > 0);
    if (kid && kid.ready && tokens.foe.includes(bug) && bug.hp > 0) { await attack(kid, bug, 'stomp'); if (dead) return; await wait(0.42); }
    if (dead) return;
    if (merc && merc.ready && painter) { await attack(merc, painter, 'slash'); if (dead) return; await wait(0.5); }
  }
  let called = false, born = false;
  const batonTip = () => legend.root.position.clone().add(V(0.05, 0.5, -0.53));
  async function conduct() {
    const g = legend, at = g.home, near = tokens.me.filter((p) => p !== g);
    sheen(g, 1.2);
    tween(1, (k, raw) => { for (let j = 0; j < 3; j++) { const a = raw * TAU * 2.1 + (j * TAU) / 3, R = 0.55 + raw * 1.25; fxA.add({ p: V(at.x + Math.cos(a) * R, 1, at.z + Math.sin(a) * R * 1.18), v: V(-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5), s: [0.34 * (1 - raw * 0.5), 0.03], life: 0.42, color: GOLDS[j], kind: j ? 0 : 1 }); } }, E.line);
    await Promise.all([0, 1, 3, 2].map(async (k, i) => {
      await wait(0.06 + i * 0.17);
      if (dead) return;
      sfx.blip([523, 659, 784, 1046][i]); g.kick(2.2, 0, i % 2 ? 4 : -4); if (near[i % near.length]) near[i % near.length].kick(3.2); flash(batonTip(), 1.5, '#fff0b8', 0.22);
      await comet(batonTip(), P(CORNER[k].at[0], CORNER[k].at[1], 1), 0.34, { s: 1.25, high: 1.6, bend: i % 2 ? 0.7 : -0.7 });
      if (!dead) zap(k, 0.6);
    }));
  }
  const summon = act(async () => {
    if (born && !grandP) return;
    const r = reduce(), c = golden, g = legend, row = tokens.me, H = 2.6;
    if (waiting && !sticky) rate = 2.4;
    await (grandP || tidy());
    if (dead || born) return;
    if (!sticky) rate = 1;
    await battle();
    while (dying && !dead) await wait(0.05);
    if (dead) return;
    if (!hand.includes(c)) { c.visible = true; c.deal = 1; hand.push(c); c.root.position.copy(P(63, 90, H)); }
    c.enter = null; c.away = true; hand.splice(hand.indexOf(c), 1);
    const a = c.root.position.clone(), s0 = c.body.scale.x, z0 = c.body.rotation.z, s1 = size(8.6, H) / c.w, drag = P(AT.drag[0], AT.drag[1], H);
    c.noShade = false; c.base = 30; holdWant = 1; holdN = 10; sfx.swish(0.35, 0);
    await tween(r ? 0.15 : 0.34, (k, raw) => { c.root.position.lerpVectors(a, drag, k); c.body.scale.setScalar(lerp(s0, s1, k)); c.body.rotation.set(Math.sin(raw * Math.PI) * 0.45, Math.sin(raw * Math.PI) * 0.3, z0 * (1 - k)); c.setGlow('#2fc4ff', '#dffbff', 1, 0.42); }, E.inOut);
    if (dead) return;
    row.splice(Math.ceil(row.length / 2), 0, g); g.away = true; seatAll('me', 0.3, g);
    const over = air(g.home, H);
    await tween(r ? 0.1 : 0.3, (k, raw) => { c.root.position.lerpVectors(drag, over, k); c.body.rotation.y = Math.sin(raw * Math.PI) * 0.35; c.body.rotation.x = Math.sin(raw * Math.PI) * 0.12; }, E.inOut);
    if (dead) return;
    await grand(c);
  });
  async function grand(c) {
    const r = reduce(), g = legend;
    holdWant = 0; setMana(0); c.setGlow(null, null, 0); sfx.riser(1.3);
    await tween(r ? 0.05 : 0.14, (k) => { c.u.uDark.value = k * 0.4; }, E.out);
    if (dead) return;
    const HORN = ['#fff6dc', '#ffe9b8', '#fbd98e'], axis = V(0.79, 0.62, 0).normalize();
    await play(c, g, {
      tone: 'gold', glide: 0.14, hold: 0.8, hang: 0.62, flame: '#ffcf3a', plain: '#ffe36a', glow: ['#ffc23a', '#fffbe8'], power: 1.25, crack: '#ffe9a8', cloud: HORN,
      open: (q, k) => { q.body.quaternion.setFromAxisAngle(axis, (1 - k) * Math.PI * 0.5); },
      pop: (at) => { born = true; sfx.boomTada(); shake(0.06, 0.2); sheen(g, 0.9); light(g.home, '#ffd98a', 5, 1.2, 0.9); flash(at.clone().setY(3), 3.4, '#ffe08a', 0.3); sparkle(at, 20, 5.5, { life: 1.1 }); },
      boom: (at) => {
        sfx.sample('crash', { vol: 0.5, rate: 0.75 }); sfx.porcelain(0);
        flash(at.clone().setY(0.5), 3.2, '#fff4cf', 0.28); light(at, '#fff0c4', 5.5, 1.5, 0.9);
        flames(at, 20, 3.6, 0.9); flakes(at.clone().setY(0.6), 150, 9, ['#ffffff', '#fff2c8', '#ffe08a']); flakes(at.clone().setY(0.1), 60, 5, ['#fff8e2', '#ffe9b0'], { low: true, s: 1.6 }); sparkle(at.clone().setY(0.6), 22, 7, { life: 1.1 });
      },
    });
    if (dead) return;
    addHistory('gold_art', false, [130, 170, 400, 400]);
    await wait(r ? 0.2 : 0.42);
    if (dead) return;
    if (!r) await conduct();
    if (dead) return;
    sleepy(g);
    tween(0.5, (k) => { btn.green = Math.max(btn.green, k); }, E.out);
    await wait(0.3);
  }
  const puddle = addDecal(makeDecal(2.5, `
    float e = (noise(vec2(cos(th), sin(th)) * 1.7 + uSeed * 7.0) - 0.5) * 0.34 + sin(th * 5.0 + uSeed * 9.0) * 0.05 + sin(th * 3.0 - uSeed * 5.0) * 0.04, d = r + e - uK;
    a = smoothstep(0.015, -0.02, d);
    float tw = uTime * 1.1 + (1.0 - r) * 2.4; vec2 q = mat2(cos(tw), sin(tw), -sin(tw), cos(tw)) * vUv;
    q += 0.16 * (vec2(fbm(vUv * 1.7 + uSeed), fbm(vUv * 1.7 + 5.0 - uSeed)) - 0.5);
    float m0 = 9.0, m1 = 9.0; vec3 k0 = vec3(0.0);
    for (int i = 0; i < 7; i++) { float f = float(i), w = f * 0.8976 + uSeed; vec2 o = (i == 6 ? vec2(0.0) : vec2(cos(w), sin(w)) * 0.5);
      float m = length(q - o) - 0.16 * hash(vec2(f, uSeed)); vec3 k = i == 0 ? vec3(0.02, 0.5, 0.3) : i == 1 ? vec3(0.85, 0.1, 0.32) : i == 2 ? vec3(0.06, 0.38, 0.86) : i == 3 ? vec3(0.95, 0.55, 0.04) : i == 4 ? vec3(0.02, 0.6, 0.45) : i == 5 ? vec3(0.45, 0.12, 0.75) : vec3(0.92, 0.95, 0.9);
      if (m < m0) { m1 = m0; m0 = m; k0 = k; } else if (m < m1) m1 = m; }
    c = k0 * (0.72 + 0.38 * smoothstep(0.0, 0.1, m1 - m0));
    c *= 0.45 + 0.55 * smoothstep(0.0, -0.07, d);
    c += 0.5 * smoothstep(0.05, 0.0, abs(d + 0.13)) * smoothstep(-0.2, 0.9, dot(normalize(vUv + 1e-4), vec2(-0.6, 0.8)));`, '#ffffff', false, 15.5));
  const pool = (at, h, order) => { puddle.position.copy(h > 0.1 ? at.clone().setY(h) : at.clone().setY(0.06)); puddle.renderOrder = order; puddle.material.uniforms.uSeed.value = Math.random(); };
  const leaveFrame = (h) => { h.gone = true; tween(0.25, (k) => { h.pic.material.uniforms.uGrey.value = k; h.pic.material.uniforms.uDark.value = k * 0.72; }); };
  async function claudeIn() {
    const r = reduce(), h = heroes.me, p = tokMe, a = V(h.home.x, REST, h.home.z), s = h.w / p.w;
    await comet(batonTip(), h.home, r ? 0.15 : 0.36, { s: 1.4, high: 1, bend: -0.5 });
    if (dead) return;
    sfx.sample('fire', { vol: 0.6, rate: 1 }); light(h.home, '#ff8a2a', 4.5, 2, 0.8); flames(h.home, 18, 2.6, 0.9); flash(h.home.clone().setY(1), 3, '#ffb860'); h.vsq += 6;
    p.visible = true; p.base = 26; p.lit = true; p.lid = (p.lid || 0) + 1; p.root.position.copy(air(a, 0.6)); p.body.scale.setScalar(s); p.setGlow('#ff7a1e', '#fff0b8', 1, 0.95); leaveFrame(h);
    const sway = a.x < p.home.x ? -1 : 1;
    await tween(r ? 0.2 : 0.62, (k, raw) => {
      const g = a.clone().lerp(p.home, k); g.x += Math.sin(raw * Math.PI) * 1.1 * sway;
      p.root.position.copy(air(g, lerp(0.6, REST, k) + Math.sin(raw * Math.PI) * 4.4));
      p.body.scale.setScalar(lerp(s, 1, k)); if (!r) p.body.rotation.set(0, -TAU * 2 * k, Math.sin(raw * Math.PI) * 0.5);
      if (!r) for (let j = 0; j < 3; j++) { const q = p.root.position.clone().add(V(rnd(-0.3, 0.3), -0.3, rnd(-0.35, 0.35))), hot = j === 2; (hot ? fxA : fxMid).add({ p: q, v: V(rnd(-0.6, 0.6), 0, rnd(-0.5, 0.9)), s: hot ? [0.16, 0.03] : [rnd(0.55, 0.95), 0.12], life: hot ? 0.5 : rnd(0.3, 0.55), color: hot ? '#ffd76a' : ['#ffd23c', '#ff9a2a', '#ff5f16', '#e5380c'][Math.floor(rnd(0, 4))], kind: hot ? 1 : 3, alpha: hot ? 1 : 0.85, rot: rnd(0, 6) }); }
    }, E.in2);
    if (dead) return;
    settle(p); land(p, 0.7, { crack: '#ffb060', cloud: ['#ffe2b8', '#ffc98a', '#f0a868'] }); sfx.sample('fire', { vol: 0.45, rate: 1.4 }); flames(p.home, 20, 3.4, 0.95); light(p.home, '#ff9a3c', 4.5, 1.8, 0.8); sparkle(p.home.clone().setY(0.6), 16, 5, { colors: ['#ffd76a', '#ff9a2e', '#ff6a1e'] });
    glowOut(p, '#ff7a1e', '#fff0b8', 0.95, 1.1);
  }
  async function gptIn() {
    const r = reduce(), h = heroes.foe, p = tokFoe, u = puddle.material.uniforms, s = h.w / p.w;
    await wait(r ? 0.2 : 0.34);
    if (dead) return;
    await comet(batonTip(), h.home, r ? 0.15 : 0.36, { s: 1.4, high: 1, bend: 0.6 });
    if (dead) return;
    sfx.sample('splat', { vol: 0.5, rate: 0.9 }); pool(h.home, 0.5, 8); tween(0.16, (k) => { u.uK.value = 0.86 * k; u.uA.value = 1; }, E.out); splash(h.home.clone().setY(1), 20, 5, PAINTS); h.vsq += 6;
    p.visible = true; p.base = 26; p.lit = true; p.lid = (p.lid || 0) + 1; p.root.position.copy(h.home).setY(0.9); p.body.scale.setScalar(s); leaveFrame(h);
    await tween(r ? 0.15 : 0.34, (k) => { p.body.scale.setScalar(s * (1 - k * 0.97)); p.body.rotation.z = r ? 0 : k * TAU * 1.1; }, E.in2);
    if (dead) return;
    p.visible = false; sfx.sample('bounce', { vol: 0.4, rate: 0.8 });
    await tween(0.1, (k) => { u.uK.value = 0.86 * (1 - k); }, E.in);
    if (dead) return;
    pool(p.home, 0, 15.5); sfx.sample('splat', { vol: 0.6, rate: 1.15 }); tween(0.14, (k) => { u.uK.value = 0.92 * k; }, E.out); splash(p.home.clone().setY(0.8), 30, 7, PAINTS, 1.15); light(p.home, '#5dffb0', 4.5, 1.5, 0.8);
    p.visible = true; p.body.rotation.z = 0; p.setGlow('#2fe0a0', '#eafff4', 1, 0.95);
    await tween(r ? 0.15 : 0.3, (k, raw) => { p.root.position.copy(air(p.home, 0.3 + Math.sin(raw * Math.PI * 0.5) * 2.6)); p.body.scale.set(lerp(0.05, 1.12, k), lerp(0.05, 1.2, k), 1); if (!r) p.body.rotation.y = (1 - k) * Math.PI; }, E.out);
    if (dead) return;
    const p1 = p.root.position.clone();
    await tween(r ? 0.1 : 0.14, (k) => { p.root.position.lerpVectors(p1, p.home, k); p.body.scale.setScalar(lerp(1.14, 1, k)); p.body.rotation.y = 0; }, E.in2);
    if (dead) return;
    settle(p); land(p, 0.7, { crack: '#8affc8', cloud: ['#e8fff2', '#c4f7de', '#ffd9ea'] }); sfx.sample('splat', { vol: 0.4, rate: 0.8 }); splash(p.home.clone().setY(0.5), 22, 6, PAINTS); glowOut(p, '#2fe0a0', '#eafff4', 0.95, 1.1);
    tween(0.7, (k) => { u.uA.value = 1 - k; }, E.in2, 0.35);
  }
  const callAct = act(async () => {
    const g = legend, row = tokens.me;
    while (dying && !dead) await wait(0.05);
    if (dead) return;
    live = false; gap = -1;
    if (row.length > 5) {
      const rank = ['tok_codex', 'tok_dubbing', 'tok_army', 'tok_mercenary', 'tok_trampoline', 'tok_grave'], of = (p) => (p.born[0] === 1 && p.name === 'tok_mercenary' ? -1 : rank.indexOf(p.name));
      const off = row.filter((p) => p !== g).sort((x, y) => of(x) - of(y)).slice(0, row.length - 5);
      wake(off); sfx.swish(0.4, 0.3);
      off.forEach((p, i) => {
        row.splice(row.indexOf(p), 1); p.away = true; p.base = 20;
        const a = p.root.position.clone(), b = P(AT.deckMe[0], AT.deckMe[1], 0.6);
        tween(0.42, (k, raw) => { p.root.position.lerpVectors(a, b, k); p.root.position.y += Math.sin(raw * Math.PI) * 2.2; p.body.scale.setScalar(1 - k * 0.72); p.body.rotation.z = -k * 0.7; }, E.inOut, i * 0.07).then(() => { if (!dead) { p.remove(); decks[1].kick = 1; } });
      });
      seatAll('me', 0.35);
      await wait(0.3);
      if (dead) return;
    }
    sfx.sample('whistle', { vol: 0.22, rate: 0.8 }); sfx.shimmer(true);
    wake([g]); g.kick(3.4); pulse(g.home, '#ffb03a'); sparkle(g.home.clone().setY(1), 16, 4.5); glowOut(g, '#ffb52e', '#fff6d8', 0.9, 1.4);
    row.splice(row.indexOf(g), 0, tokMe); row.splice(row.indexOf(g) + 1, 0, tokFoe); tokMe.away = tokFoe.away = true;
    seatAll('me', 0.4);
    await Promise.all([claudeIn(), gptIn()]);
    if (dead) return;
    sleepy(g); sleepy(tokMe); sleepy(tokFoe);
    await wait(0.3);
  });
  const call = () => { if (!born || called) return undefined; called = true; return callAct(); };
  let my = null, chain = Promise.resolve(), waiting = 0, grandP = null;
  const queue = (fn) => {
    waiting += 1;
    const q = chain.then(() => (dead ? undefined : fn())).catch((e) => console.info('대전이 한 걸음 건너뛰었어요:', e)).then(() => { waiting -= 1; if (!waiting && !my && !busy && !sticky) rate = 1; });
    chain = q;
    return q;
  };
  const calmDown = async () => { while (dying && !dead) await wait(0.05); };
  const alive = (p) => p.hp - p.due > 0;
  const ROOM = 6;
  const VOICES = { tok_trampoline: '더 높이 뛸 거예요!', tok_mercenary: '칼이라면 자신 있죠!', tok_codex: '그 말뜻, 제가 알아요!', tok_dubbing: '아아, 마이크 시험 중!', tok_army: '전원, 앞으로!', tok_grave: '꿀꺽. 잘 먹었습니다.' };
  const CRY = {
    async card_codex(g) {
      const s = sign(num('8', '#8dffd2'), numH(0.34), 425), row = tokens.me, at = air(g.soft, 4).add(V(0, 0, -0.88));
      s.position.copy(at); sfx.shimmer(false);
      for (const n of [64, 190, 342, 518, 703, 879]) { await wait(0.07); if (dead) return; setNumber(s, n, '#8dffd2'); sfx.rollTick(); }
      const i = row.indexOf(g);
      sparkle(at, 12, 3, { colors: ['#b8ffe4', '#5affc0', '#ffffff'] });
      for (const p of [row[i - 1], row[i + 1]]) if (p && alive(p) && !p.away) bless(p, ['#b8ffe4', '#5affc0', '#ffffff']);
      tween(0.4, (k) => { s.material.uniforms.uA.value = 1 - k; s.position.z = at.z - k * 0.3; }, E.in2, 0.35).then(() => { if (!dead) { scene.remove(s); s.geometry.dispose(); s.material.dispose(); } });
    },
    async card_dubbing(g) {
      const list = tokens.me.filter((p) => p !== g && alive(p) && !p.away && p !== legend), p = list[Math.floor(rnd(0, list.length))];
      if (!p) return;
      for (let i = 0; i < 3; i++) fxA.add({ p: air(g.soft, 1.4), v: V(0, 0, 0), s: [0.3, 2.2], life: 0.55, color: '#ffd76a', kind: 4, delay: i * 0.1 });
      sfx.neon(0.25);
      await comet(air(g.soft, 1), air(p.soft, 1), 0.28, { s: 0.8, high: 0.8 });
      if (dead) return;
      bless(p, GOLDS); p.talk = 1; sfx.blip(700);
      if (my) my.ev.voice(VOICES[p.name] || '목소리가 생겼어요!', screenOf(p.soft));
    },
    async card_army(g) {
      for (const d of [0, 1]) {
        const row = tokens.me;
        if (row.length >= ROOM) return;
        const p = makeToken('tok_mercenary', { born: [1, 1] }), i = row.indexOf(g);
        p.away = true; p.fresh = true; row.splice(d ? i + 1 : i, 0, p); seatAll('me', 0.2, p);
        sfx.swish(0.2, 0);
        await tween(0.2, (k, raw) => { p.root.position.copy(air(p.soft, lerp(REST, 0.9, Math.sin(raw * Math.PI)))); p.body.scale.setScalar(Math.max(0.05, k)); if (!reduce()) p.body.rotation.y = (1 - k) * (d ? -2.4 : 2.4); }, E.out);
        if (dead) return;
        settle(p); land(p, 0.22); sleepy(p);
      }
    },
    async card_grave() {
      const q = tokens.foe.filter((p) => p.hp > 0 && !p.away).sort((a, b) => b.atk + b.hp - a.atk - a.hp)[0];
      if (!q) return;
      const u = hole.material.uniforms, at = q.soft.clone(), r = reduce();
      hole.position.copy(at).setY(0.06); sfx.riser(0.6); light(at, '#a04bff', 4, 1.6, 0.9); u.uA.value = 1;
      q.away = true; wake([q]);
      tween(0.22, (k) => { u.uK.value = k; }, E.out);
      for (let i = 0; i < 26; i++) { const t = rnd(0, TAU); fxA.add({ p: V(at.x + Math.cos(t) * 1.3, 0.6, at.z + Math.sin(t) * 1.3), v: V(-Math.cos(t) * 2.4 - Math.sin(t) * 2, 0, -Math.sin(t) * 2.4 + Math.cos(t) * 2), s: [0.2, 0.03], life: 0.5, color: i % 2 ? '#ff9a3c' : '#b06bff', kind: 1, delay: rnd(0, 0.35) }); }
      await wait(0.16);
      if (dead) return;
      await tween(r ? 0.2 : 0.48, (k) => { q.body.scale.setScalar(Math.max(0.02, 1 - k)); if (!r) q.body.rotation.z = k * k * 7; q.white(k * 0.25, '#b06bff'); }, E.in2);
      if (dead) return;
      const i = tokens.foe.indexOf(q); if (i >= 0) tokens.foe.splice(i, 1);
      q.remove(); sfx.sample('bounce', { vol: 0.35, rate: 0.6 }); shake(0.05, 0.2); flash(at.clone().setY(0.6), 1.6, '#c08aff', 0.25);
      seatAll('foe', 0.35);
      tween(0.25, (k) => { u.uK.value = 1 - k; }, E.in2).then(() => { u.uA.value = 0; });
    },
  };
  const KIN = { card_codex: ['tok_codex', 0.3], card_dubbing: ['tok_dubbing', 0.35], card_army: ['tok_army', 0.5], card_grave: ['tok_grave', 0.85] };
  function bless(p, colors) { grow(p, 1, 1); p.kick(2.4); sparkle(air(p.soft, 1), 10, 2.6, { colors }); glowOut(p, colors[1] || '#ffd76a', '#ffffff', 0.7, 0.6); sfx.blip(988); }
  const onP = V(0, 0, 0);
  function onPlane(x, y, h) { ndc.set(x * 2 - 1, 1 - y * 2); ray.setFromCamera(ndc, camera); const o = ray.ray.origin, d = ray.ray.direction; return onP.copy(d).multiplyScalar((h - o.y) / d.y).add(o); }
  const screenOf = (v) => [50 + (v.x / 16 / near2(v.y)) * 100, 50 + (v.z / 9 / near2(v.y)) * 100];
  const fanOf = () => hand.filter((c) => !c.away && c.deal > 0.9);
  function cardAt(x, y, touch) {
    const f = fanOf(), px = x * 100, py = y * 100;
    for (let i = f.length - 1; i >= 0; i--) {
      const q = handPose(i, f.length), dx = px - q.x, dy = ((q.y - py) * 9) / 16, c = Math.cos(q.r), s = Math.sin(q.r), lx = dx * c + dy * s, ly = dy * c - dx * s;
      if (Math.abs(lx) < 3.9 && ly < (touch ? 7.6 : 5.6)) return f[i];
    }
    return null;
  }
  function tokenAt(x, y, list, slack = 1) {
    let best = null, d = slack;
    for (const p of list) { if (!p.visible || p.hp <= 0) continue; const [sx, sy] = screenOf(p.soft), k = Math.hypot((x * 100 - sx) / 3.5, (y * 100 - sy) / 7.6); if (k < d) { d = k; best = p; } }
    return best;
  }
  const heroAt = (s, x, y, k = 0.55) => !heroes[s].gone && near(x, y, DUEL.holes[s], DUEL.holes[s][2] * k, DUEL.holes[s][3] * k);
  function targetAt(x, y, touch) {
    return tokenAt(x, y, tokens.foe.filter((p) => alive(p) && !p.away), touch ? 1.5 : 1.12) || (heroAt('foe', x, y, touch ? 0.8 : 0.6) ? heroes.foe : null);
  }
  const overBoard = (a) => a.y < 0.7 && a.x > 0.1 && a.x < 0.9 && !(my.touch && my.mode === 'carry' && !my.sticky && my.y > 0.76);
  const slotAt = (x) => tokens.me.filter((p, i) => slotX(i, tokens.me.length) < x * 100).length;
  function setGap(i) { if (gap !== i) { gap = i; seatAll('me'); } }
  const mark = addDecal(makeDecal(1.5, `float q = abs(mod(th + uTime * 1.1, 1.5708) - 0.7854) * r, w = 0.085 * smoothstep(0.36, 0.72, r), tk = smoothstep(w + 0.02, w - 0.02, q) * step(0.4, r) * step(r, 0.78), m = max(smoothstep(0.06, 0.035, abs(r - 0.76)), tk);
    float o = max(smoothstep(0.12, 0.07, abs(r - 0.76)), smoothstep(w + 0.07, w + 0.03, q) * step(0.34, r) * step(r, 0.8)); a = max(m, o * 0.75); c = mix(vec3(0.1, 0.0, 0.0), mix(uC, vec3(1.0, 0.5, 0.3), smoothstep(0.02, 0.0, abs(r - 0.775)) * 0.6), m);`, '#e81a08', false, 332));
  const hole = addDecal(makeDecal(3, `float k = r / max(uK, 0.01), s = pow(0.5 + 0.5 * sin(th * 3.0 + log(r + 0.05) * 7.0 + uTime * 9.0), 2.0); a = smoothstep(1.0, 0.72, k);
    c = mix(vec3(0.015, 0.0, 0.03), mix(vec3(0.42, 0.08, 0.9), vec3(1.0, 0.5, 0.1), s), smoothstep(0.42, 0.62, k) * (0.45 + 0.7 * s) * smoothstep(1.05, 0.8, k) + smoothstep(0.1, 0.0, abs(k - 0.52)) * 0.8);`, '#ffffff', false, 15.4));
  const skulls = (() => {
    const cv = canvasOf(220, 250), g = cv.getContext('2d');
    g.lineJoin = 'round'; g.translate(110, 0);
    const bone = () => { g.beginPath(); g.moveTo(-92, 96); g.bezierCurveTo(-96, 30, -56, 12, 0, 12); g.bezierCurveTo(56, 12, 96, 30, 92, 96); g.bezierCurveTo(91, 128, 76, 146, 62, 158); g.lineTo(60, 214); g.quadraticCurveTo(58, 232, 40, 232); g.lineTo(-40, 232); g.quadraticCurveTo(-58, 232, -60, 214); g.lineTo(-62, 158); g.bezierCurveTo(-76, 146, -91, 128, -92, 96); g.closePath(); };
    bone(); g.lineWidth = 20; g.strokeStyle = 'rgba(24,10,8,0.92)'; g.stroke();
    const w = g.createLinearGradient(0, 12, 0, 232); w.addColorStop(0, '#ffffff'); w.addColorStop(0.6, '#f4efe6'); w.addColorStop(1, '#cfc4b4'); g.fillStyle = w; g.fill();
    g.fillStyle = '#241310';
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 13, 122); g.quadraticCurveTo(d * 40, 92, d * 70, 88); g.quadraticCurveTo(d * 80, 128, d * 52, 144); g.quadraticCurveTo(d * 22, 150, d * 13, 122); g.fill(); }
    g.beginPath(); g.moveTo(0, 146); g.lineTo(15, 174); g.lineTo(-15, 174); g.closePath(); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#241310'; g.lineCap = 'round';
    for (const x of [-34, -11, 11, 34]) { g.beginPath(); g.moveTo(x, 198); g.lineTo(x, 226); g.stroke(); }
    const t = texOf(cv);
    return [0, 1].map(() => { const k = sign(t, 0.8, 334); k.visible = false; return { m: k, k: 0, on: null }; });
  })();
  function doom(i, p, dt) {
    const S = skulls[i];
    if (p) S.on = p;
    S.k = damp(S.k, p ? 1 : 0, p ? 22 : 34, dt); S.m.visible = S.k > 0.02;
    if (!S.m.visible || !S.on) return;
    const at = S.on.root.position; S.m.position.copy(lift(V(at.x, at.y, at.z - 0.06), at.y + 0.3)); S.m.scale.setScalar(near2(at.y) * lerp(1.5, 1, S.k) * (1 + (reduce() ? 0 : Math.sin(T * 6) * 0.03))); S.m.material.uniforms.uA.value = S.k;
  }
  function refuse(text) { const m = my; if (m && T - m.said > 0.7) { m.said = T; m.ev.say(text); sfx.thud(0.3, 0); } }
  function pick(c) {
    const m = my;
    if (!turnMe) { refuse('아직 상대 턴이에요!'); return false; }
    if (c.cost > mana) { poor = 1; refuse('마나가 모자라요!'); c.up = Math.min(c.up, 0.6); return false; }
    if (c !== golden && tokens.me.length >= ROOM) { refuse('전설 카드 자리는 남겨 둬요!'); return false; }
    m.mode = 'carry'; m.card = c; m.k = 0; m.vx = m.vz = 0; m.from = { p: c.root.position.clone(), s: c.body.scale.x, r: c.body.rotation.z }; m.last = null;
    c.away = true; c.enter = null; c.up = 0; c.noShade = false; c.base = 30; holdWant = 1; holdN = c.cost; c.setGlow('#2fc4ff', '#dffbff', 1, 0.42);
    sfx.swish(0.18, 0); sfx.flip(0.5);
    return true;
  }
  function putBack() {
    const m = my, c = m.card, e = { p: c.root.position.clone(), s: c.body.scale.x, r: [c.body.rotation.x, c.body.rotation.y, c.body.rotation.z], k: 0 };
    m.mode = ''; m.card = null; m.sticky = false; holdWant = 0; setGap(-1);
    c.away = false; c.noShade = true; c.pose = null; c.enter = e; c.up = 0; sfx.flip(0.4);
    tween(0.25, (k) => { e.k = k; }, E.out).then(() => { if (c.enter === e) c.enter = null; });
  }
  function place(i) {
    const m = my, c = m.card, gold = c === golden, kin = KIN[c.name], row = tokens.me, g = gold ? legend : makeToken(kin[0]);
    m.mode = ''; m.card = null; m.sticky = false; m.acts += 1; m.idle = 0; holdWant = 0; gap = -1;
    g.visible = false; g.away = true; g.fresh = true;
    hand.splice(hand.indexOf(c), 1); row.splice(clamp(i, 0, row.length), 0, g); seatAll('me', 0.3, g);
    setMana(mana - c.cost); c.setGlow(null, null, 0); c.u.uDark.value = 0.4; sfx.thud(0.2, 0); sfx.flip(0.7);
    c.hold = () => { const k = 0.25; c.root.position.lerp(air(g.soft, 2.6), k); c.body.rotation.x *= 1 - k; c.body.rotation.y *= 1 - k; c.body.rotation.z *= 1 - k; c.body.scale.setScalar(lerp(c.body.scale.x, size(8.6, 2.6) / c.w, k)); };
    if (gold) { m.finale = true; grandP = queue(async () => { await calmDown(); if (!dead) await grand(c); }).then(() => m.end('win')); return; }
    queue(async () => {
      await calmDown();
      if (dead) return;
      c.u.uDark.value = 0;
      const w = kin[1], G = c.name === 'card_grave';
      await play(c, g, { quick: true, tone: 'blue', glide: 0.1, hold: 0.07, hang: 0.03, flame: G ? '#b06bff' : '#6fd6ff', plain: '#dffbff', glow: G ? ['#a36bff', '#ffffff'] : ['#59c8ff', '#ffffff'], power: w, crack: w > 0.45 ? (G ? '#d9b8ff' : '#a9d8ff') : null, open: (q, k) => { q.body.rotation.y = (1 - k) * -1.3; } });
      if (dead) return;
      sleepy(g); addHistory(g.name, false);
      await CRY[c.name](g);
    });
  }
  function aimFrom(p) { const m = my; m.mode = 'aim'; m.src = p; m.hot = null; m.out = false; if (p !== heroes.me) { p.lifted = p.away = true; p.base = 14; } sfx.swish(0.12, 0); }
  function unaim() {
    const m = my, p = m.src; m.mode = ''; m.src = m.hot = null; m.sticky = false;
    if (!p || p === heroes.me) return;
    p.lifted = false;
    const a = p.root.position.clone(), s = p.body.scale.x;
    tween(0.15, (k) => { if (p.lifted) return; p.root.position.lerpVectors(a, p.soft, k); p.body.scale.setScalar(lerp(s, 1, k)); }, E.inOut).then(() => { if (!p.lifted && !dead) settle(p); });
  }
  const WAY = { tok_trampoline: 'stomp', tok_mercenary: 'slash', tok_painter: 'brush' };
  function strike(q) {
    const m = my, p = m.src, hero = !!q.pic;
    m.mode = ''; m.src = m.hot = null; m.sticky = false; m.acts += 1; m.idle = 0;
    if (p === heroes.me) {
      setMana(mana - 2); p.used = true; if (!hero) q.due += 1;
      queue(async () => {
        if (!hero) q.due -= 1;
        if (!hero && (!tokens.foe.includes(q) || q.hp <= 0)) { p.used = false; setMana(Math.min(10, mana + 2)); return; }
        const to = hero ? q.home : q.soft;
        p.pw = 1; sfx.sample('fire', { vol: 0.45, rate: 1.3 }); light(p.power.position, '#ff9a3c', 3, 1.6, 0.5);
        await comet(p.power.position, to, reduce() ? 0.12 : 0.3, { s: 1.5, high: 0.8, colors: ['#fff0b0', '#ffb53d', '#ff7a1e', '#ff5414'] });
        if (dead) return;
        hitStop(0.04); sfx.thud(0.5, 0); flames(to, 12, 2.6, 0.7); flash(air(to, 1.4), 1.8, '#ffb860', 0.2); wound(q, 1);
        await wait(0.25);
      });
      return;
    }
    const give = p.atk, take = hero ? 0 : q.atk;
    p.ready = false; if (!hero) { q.due += give; p.due += take; }
    let paid = false; const pay = () => { if (!paid) { paid = true; if (!hero) { q.due -= give; p.due -= take; } } };
    queue(async () => {
      if (!tokens.me.includes(p) || p.hp <= 0 || (!hero && (!tokens.foe.includes(q) || q.hp <= 0))) { pay(); if (tokens.me.includes(p)) { p.ready = p.hp > 0; settle(p); } return; }
      await attack(p, q, WAY[p.name] || 'bash', { aimed: true, hit: pay });
      p.lifted = false;
    });
  }
  function endTurn() {
    if (!turnMe || !my || my.finale) return;
    turnMe = false; my.acts += 1; btn.press = 1; sfx.tick();
    queue(async () => {
      await calmDown();
      if (dead || !my) return;
      const g0 = btn.green;
      tween(0.25, (k) => { btn.green = g0 * (1 - k); });
      setNumber(pillFoe, '10/10');
      await flipButton(false);
      await wait(0.2);
      if (dead || !my) return;
      const p = tokens.foe.filter((q) => q.hp > 0).sort((a, b) => b.atk - a.atk)[0], foe = heroes.foe, me = heroes.me;
      if (p) await attack(p, me, p.name === 'tok_painter' ? 'brush' : 'bash');
      else {
        foe.pw = 1; sfx.swish(0.25, 0);
        await comet(foe.power.position, me.home, 0.4, { s: 1.3, colors: PAINTS });
        if (dead) return;
        sfx.sample('splat', { vol: 0.45, rate: 1.2 }); splash(me.home.clone().setY(1), 22, 5.5, PAINTS); wound(me, 1); shake(0.08, 0.24);
      }
      await wait(0.3);
      if (dead || !my) return;
      wake(tokens.me);
      const hide = showBanner();
      later(0.3, () => flipButton(true)); later(0.4, () => setMana(10));
      await wait(0.85);
      if (dead) return;
      hide();
      for (const q of tokens.me) { q.ready = q.hp > 0; q.fresh = false; }
      me.used = false; turnMe = true;
      if (my && hand.length < 6) drawOne();
    });
  }
  let drawn = 0;
  function drawOne() {
    const c = addCard(HAND[[3, 1, 0, 2][drawn++ % 4]]), from = P(AT.deckMe[0], AT.deckMe[1], 1);
    decks[1].kick = 1; sfx.flip(1); sfx.swish(0.35, 0.4);
    c.deal = 1; c.root.position.copy(from); c.body.rotation.y = Math.PI;
    const e = c.enter = { p: from.clone(), s: 0.8, r: [0, Math.PI, -1.2], k: 0 };
    const at = hand.indexOf(golden); hand.splice(at >= 0 ? at : hand.length, 0, c);
    tween(0.5, (k) => { e.k = k; }, E.out).then(() => { if (c.enter === e) c.enter = null; });
  }
  async function tidy() {
    await chain;
    if (dead || born) return;
    turnMe = true; gap = -1;
    for (const p of tokens.me) if (p.hp > 0 && !p.fresh) p.ready = true;
    btn.green = 0;
    if (btn.k < 0.5) await flipButton(true);
    if (mana < 10) { setMana(10); await wait(0.45); }
  }
  function turn(stage, ev) {
    let free = () => {}, ok = null;
    const done = new Promise((res) => { ok = res; });
    const m = my = {
      ev, mode: '', lost: false, at: { x: 0.5, y: 0.5 }, x: 0.5, y: 0.5, touch: false, off: true, over: null, card: null, src: null, hot: null, sticky: false, clicked: -9, k: 0, acts: 0, idle: 0, still: 0, next: 10, said: -9, finale: false, ghost: null,
      end(how) {
        if (my !== m) return;
        free();
        if (m.mode === 'carry') putBack();
        if (m.mode === 'aim') unaim();
        if (m.ghost) { m.ghost.remove(); m.ghost = null; }
        holdWant = 0; gap = -1; my = null; live = false; mark.material.uniforms.uA.value = 0; if (m.pointing) arrow.visible = false; for (const S of skulls) { S.k = 0; S.m.visible = false; }
        for (const p of tokens.foe) if (p.tg && !p.lit) { p.tg = 0; p.setGlow(null, null, 0); }
        heroes.foe.glow.material.uniforms.uA.value = 0;
        if (!dead) { seatAll('me', 0.2); seatAll('foe', 0.2); if (waiting && !sticky) rate = 2.4; }
        ok(how);
      },
    };
    focus = null; live = true; seatAll('me'); seatAll('foe');
    const put = (e) => { m.still = 0; m.x = e.x; m.y = e.y; m.touch = e.touch; m.off = false; m.at.x = e.x; m.at.y = e.touch ? e.y - 0.13 : e.y; };
    const cancel = () => { if (m.mode === 'carry') putBack(); else if (m.mode === 'aim') unaim(); m.mode = ''; };
    free = takeInput(stage, {
      down(e) {
        const now = performance.now() / 1000, twice = now - m.clicked < 0.4 && Math.hypot(e.x - m.x, (e.y - m.y) * 0.56) < 0.035;
        put(e); m.idle = 0;
        if (m.finale) return;
        if (e.button === 2) { cancel(); return; }
        if (m.mode === 'carry') {
          const b = { x: e.x, y: e.y };
          if (twice) place(m.card === golden ? Math.ceil(tokens.me.length / 2) : tokens.me.length);
          else if (overBoard(b)) place(slotAt(b.x));
          else m.sticky = false;
          return;
        }
        if (m.mode === 'aim') { const q = targetAt(e.x, e.y, e.touch); if (q) strike(q); else unaim(); return; }
        const c = m.over && !e.touch ? m.over : cardAt(e.x, e.y, e.touch);
        m.sx = e.x; m.sy = e.y; m.st = now;
        if (c) { m.mode = 'press'; m.over = c; return; }
        const p = tokenAt(e.x, e.y, tokens.me.filter((q) => !q.away), e.touch ? 1.35 : 1);
        if (p) {
          if (turnMe && p.ready && alive(p)) { aimFrom(p); return; }
          p.kick(4, rnd(-4, 4), rnd(-5, 5)); refuse(!turnMe ? '아직 상대 턴이에요!' : p.fresh ? '이 하수인은 한 턴 쉬어야 해요!' : '이미 공격했어요!');
          return;
        }
        const w = DUEL.holes.mePower;
        if (near(e.x, e.y, w, 3.6, 6.2) && turnMe) {
          if (heroes.me.used) refuse('능력은 한 턴에 한 번이에요!'); else if (mana < 2) { poor = 1; refuse('마나가 모자라요!'); } else aimFrom(heroes.me);
          return;
        }
        if (near(e.x, e.y, AT.button, 5.4, 7)) { m.mode = 'button'; btn.press = 0.6; return; }
        const h = hitAt(e.x, e.y);
        if (h && !h.card) { const k = h.poke(); if (k && k.emote) ev.emote(k.emote); } else if (!m.acts) m.lost = true;
      },
      move(e) {
        put(e);
        if (e.e.buttons & 2 && (m.mode === 'carry' || m.mode === 'aim')) { cancel(); return; }
        if (m.mode === 'aim' && !tokenAt(e.x, e.y, [m.src].filter((p) => !p.pic), 1.1) && Math.hypot(e.x - m.sx, (e.y - m.sy) * 0.56) > 0.02) m.out = true;
        if (m.mode !== 'press') return;
        if (e.touch) {
          if (e.y < 0.82 && m.sy - e.y > 0.05) { if (!pick(m.over)) m.mode = ''; } else { const c = cardAt(e.x, Math.max(e.y, 0.93), true); if (c) m.over = c; }
        } else if (Math.hypot(e.x - m.sx, (e.y - m.sy) * 0.56) > 0.008 && !pick(m.over)) m.mode = '';
      },
      up(e, lost) {
        const now = performance.now() / 1000, mode = m.mode;
        put(e); m.idle = 0;
        if (e.touch) m.off = true;
        if (lost || e.button === 2) { cancel(); return; }
        if (mode === 'press') {
          m.mode = '';
          if (e.touch && now - m.st > 0.6) return;
          if (pick(m.over)) { m.sticky = true; m.clicked = now; if (e.touch) { m.at.x = clamp(e.x, 0.2, 0.8); m.at.y = 0.755; } }
        } else if (mode === 'carry' && !m.sticky) { if (overBoard(m.at)) place(slotAt(m.at.x)); else putBack(); } else if (mode === 'aim' && !m.sticky) {
          const q = targetAt(e.x, e.y, e.touch);
          if (q && m.out) strike(q); else if (!m.out) m.sticky = true; else unaim();
        } else if (mode === 'button') { m.mode = ''; if (near(e.x, e.y, AT.button, 6.4, 8.4)) { if (turnMe) endTurn(); else refuse('아직 상대 턴이에요!'); } }
      },
      key(code, on) { if (code !== 'Escape' || (m.mode !== 'carry' && m.mode !== 'aim')) return false; if (on) cancel(); return true; },
      lost() { cancel(); },
    });
    if (dead) m.end('skip');
    return { done, stop: () => m.end('skip') };
  }
  const aimAtV = V(0, 0, 0);
  function myFrame(m, dt) {
    m.still += dt; m.idle = waiting || !turnMe || m.mode ? 0 : m.idle + dt;
    if (m.still > 60 && !m.finale) { m.end('skip'); return; }
    for (const s of ['me', 'foe']) for (const p of tokens[s]) { p.soft.lerp(p.home, 1 - Math.exp(-14 * dt)); if (!p.away) p.root.position.copy(p.soft); }
    if (!m.mode) {
      const was = m.over; let c = m.off || m.finale ? null : cardAt(m.x, m.y, m.touch);
      if (!c && was && !m.off && !m.touch && !was.away && hand.includes(was) && was.pose && Math.abs(m.x * 100 - clamp(was.pose.x, 12, 88)) < 8.4 && m.y > (was === golden ? 0.62 : 0.79)) c = was;
      if (c && c !== was) sfx.flip(0.22);
      m.over = c;
    } else if (m.mode !== 'press') m.over = null;
    if (m.mode === 'carry') {
      const c = m.card, a = m.at, low = clamp((a.y - 0.58) / 0.22), H = 2.6 + low * 1.8, s = (size(lerp(9, 12.6, low), H) / c.w) * (m.touch ? 1.3 : 1), to = onPlane(a.x, a.y, H);
      m.k = Math.min(1, m.k + dt / 0.1); m.s = m.last ? damp(m.s, s, 18, dt) : s;
      if (!m.last) m.last = to.clone();
      const k = E.out(m.k), top = reduce() ? 0 : 0.62;
      m.vx = damp(m.vx, clamp((to.x - m.last.x) / Math.max(dt, 0.004) / 20, -1, 1) * top, 14, dt); m.vz = damp(m.vz, clamp((to.z - m.last.z) / Math.max(dt, 0.004) / 20, -1, 1) * top, 14, dt); m.last.copy(to);
      c.root.position.lerpVectors(m.from.p, to, k); c.body.scale.setScalar(lerp(m.from.s, m.s, k)); c.body.rotation.set(-m.vz, -m.vx, m.from.r * (1 - k));
      setGap(overBoard(a) ? slotAt(a.x) : -1);
    }
    let aimA = 0, hot = null;
    if (m.mode === 'aim') {
      const p = m.src, hero = p === heroes.me, base = hero ? p.power.position : p.soft;
      if (!hero) { p.root.position.lerp(air(p.soft, 1.1), 1 - Math.exp(-30 * dt)); p.body.scale.setScalar(damp(p.body.scale.x, 1.1, 30, dt)); }
      hot = targetAt(m.x, m.y, m.touch);
      if (hot !== m.hot) { m.hot = hot; if (hot) sfx.tick(); }
      const from = air(base, 2.3), to = aimAtV.copy(onPlane(m.x, m.y, 2.3));
      if (hot) to.lerp(air(hot.pic ? hot.home : hot.soft, 2.3), 0.55);
      const d = from.distanceTo(to);
      aimA = clamp((d - 0.55) / 0.35);
      from.addScaledVector(to.clone().sub(from).normalize(), 0.3);
      arrow.userData.set(from, to, 1, aimA);
      m.pointing = true;
    } else if (m.pointing) { m.pointing = false; arrow.visible = false; }
    if (hot) { const u = mark.material.uniforms, v = air(hot.pic ? hot.home : hot.soft, 2.2); mark.position.copy(v); mark.scale.setScalar((hot.pic ? 1.2 : 1) * near2(2.2) * (1 + (reduce() ? 0 : Math.sin(T * 9) * 0.04))); u.uA.value = damp(u.uA.value, 1, 26, dt); } else mark.material.uniforms.uA.value = damp(mark.material.uniforms.uA.value, 0, 26, dt);
    const on = m.mode === 'aim', foeHot = hot && !hot.pic ? hot : null, hitter = on && m.src !== heroes.me ? m.src : null;
    doom(0, foeHot && foeHot.hp - foeHot.due <= (hitter ? hitter.atk : 1) ? foeHot : null, dt); doom(1, foeHot && hitter && hitter.hp - hitter.due <= foeHot.atk ? hitter : null, dt);
    for (const p of tokens.foe) if (!p.lit) { const v = on && alive(p) && !p.away; p.tg = damp(p.tg || 0, v ? (p === hot ? 1 : 0.8) : 0, 18, dt); p.setGlow(p === hot ? '#ffffff' : '#ff3a1c', p === hot ? '#ffffff' : '#ffb08a', p.tg, p === hot ? 0.6 : 0.7); }
    { const u = heroes.foe.glow.material.uniforms, h = hot === heroes.foe; u.uC.value.set(h ? '#ffffff' : '#ff3a1c'); u.uCore.value.set(h ? '#ffffff' : '#ffb08a'); u.uW.value = 0.4; u.uA.value = damp(u.uA.value, on ? (h ? 1 : 0.7) : 0, 18, dt); }
    if (turnMe && !m.finale) btn.green = damp(btn.green, mana < 10 ? 1 : 0, 8, dt);
    if (m.idle < 0.1) m.next = m.lost ? 0.8 : 10;
    if (m.idle > m.next && mana >= 10 && hand.includes(golden) && golden.pose) { m.next = m.idle + 8; m.lost = false; showHow(m); }
  }
  async function showHow(m) {
    const g = m.ghost || (m.ghost = addCard('gold_card', { gold: true, art: 'gold_art', crop: GOLD_ART.card })), z = golden.pose, a = P(z.x, z.y - 8, 4.6), b = P(50, 54, 2.6), s = size(9.6, 2.6) / g.w, stop = () => my !== m || m.ghost !== g || m.idle < 0.1;
    g.visible = true; g.noShade = true; g.back.visible = false; g.base = 60;
    await tween(2.2, (k) => { if (stop()) { if (g.visible) g.visible = false; return; } const q = E.inOut(clamp((k - 0.14) / 0.56)); g.root.position.lerpVectors(a, b, q); g.body.rotation.x = reduce() ? 0 : Math.sin(q * Math.PI) * 0.35; g.body.scale.setScalar(s); g.setGlow('#ffc23a', '#fff6d0', 0.8 * Math.min(1, k * 8, (1 - k) * 5), 0.5); g.alpha(0.58 * Math.min(1, k * 8, (1 - k) * 5)); }, E.line);
    if (!dead && m.ghost === g) g.visible = false;
  }
  const guide = { kind: '', arrow: false, busy: false, x: 0, tip: 0 };
  function readGuide() {
    const m = my, g = guide; g.kind = ''; g.arrow = g.busy = false; g.tip = 0;
    if (!m || m.finale) return g;
    if (turnMe) { g.kind = mana >= 10 ? 'gold' : 'end'; g.arrow = !m.mode && !waiting && !m.over && (m.acts === 0 || m.idle > 5 || (g.kind === 'end' && m.idle > 1.2)); if (golden.pose) g.x = golden.pose.x; }
    g.busy = !!m.over;
    if (m.over === golden && golden.up > 0.6 && !m.touch) g.tip = clamp(golden.pose.x, 12, 88) + 11.7;
    return g;
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const near = (x, y, at, rx, ry) => Math.hypot((x * 100 - at[0]) / rx, (y * 100 - at[1]) / ry) < 1;
  function zap(k, vol = 1) {
    const c = CORNER[k], at = P(c.at[0], c.at[1], 0.9); poke(k, 1.3);
    if (k === 0) { sfx.sample('boing', { vol: 0.5 * vol, rate: rnd(0.9, 1.3) }); SPOT.mats.forEach((m, i) => fxN.add({ p: P(m[0], m[1], 0.8), v: V(rnd(-0.4, 0.4), 9, 0), g: 18, s: [0.24, 0.24], life: 0.98, color: ['#ff5a4a', '#ffd23c', '#4ab4ff'][i], kind: 2, delay: i * 0.12, fade: 9 })); }
    if (k === 1) { sfx.riser(0.5); light(at, '#a04bff', 4, 2 * vol + 0.4, 0.9); const w = P(SPOT.whirl[0], SPOT.whirl[1], 1); for (let i = 0; i < 24; i++) { const t = rnd(0, TAU); fxA.add({ p: V(w.x + Math.cos(t) * 1.3, 1, w.z + Math.sin(t) * 0.9), v: V(-Math.cos(t) * 2.2 - Math.sin(t) * 1.8, 0, -Math.sin(t) * 1.5 + Math.cos(t) * 1.7), s: [0.19, 0.03], life: 0.6, color: i % 2 ? '#b06bff' : '#ff9a3c', kind: 1, delay: rnd(0, 0.25) }); } }
    if (k === 2) { sfx.sample('fire', { vol: 0.5 * vol, rate: 1.2 }); const f = P(SPOT.fire[0], SPOT.fire[1], 0.9); light(f, '#ff8a2a', 4, 2.2, 0.9); for (let i = 0; i < 26; i++) fxA.add({ p: V(f.x + rnd(-0.15, 0.15), 0.9, f.z), v: V(rnd(-0.8, 0.8), rnd(1, 4), rnd(-2.4, -0.4)), s: [rnd(0.1, 0.24), 0.02], life: rnd(0.4, 0.9), color: GOLDS[i % 4], kind: i % 2 }); }
    if (k === 3) { sfx.neon(0.35); const m = P(SPOT.mic[0], SPOT.mic[1], 0.9); for (let i = 0; i < 3; i++) fxA.add({ p: m.clone(), v: V(0, 0, 0), s: [0.3, 2.4], life: 0.7, color: '#ffd76a', kind: 4, delay: i * 0.14 }); }
  }
  function hitAt(x, y) {
    ndc.set(x * 2 - 1, 1 - y * 2);
    ray.setFromCamera(ndc, camera);
    let best = null;
    const list = [
      ...hand.filter((c) => !legend.visible && !c.away && c.deal > 0.9).map((c) => ({ p: c, card: c, run: () => { focus = focus === c ? null : c; sfx.flip(0.5); } })),
      ...[...tokens.me, ...tokens.foe].filter((q) => q.visible && !q.away).map((q) => ({ p: q, run: () => { q.kick(5, rnd(-5, 5), rnd(-6, 6)); sfx.thud(0.35, 0); dustRing(q.home, 5, 1.4, 0.5); if (q === legend) { sparkle(q.home.clone().setY(1), 24, 5); sfx.sparkle(); sheen(q, 0.9); } } })),
    ];
    for (const o of list) { const h = ray.intersectObject(o.p.face, false)[0]; if (h && (!best || h.distance < best.d)) best = { d: h.distance, o }; }
    if (best) return { key: best.o.p, card: best.o.card, poke: best.o.run };
    for (const s of ['me', 'foe']) {
      const h = heroes[s], o = DUEL.holes[s], w = DUEL.holes[`${s}Power`];
      if (!h.gone && near(x, y, o, o[2] * 0.55, o[3] * 0.55)) return { key: h, poke: () => { h.vsq += 4; sfx.pop(); return { emote: s }; } };
      if (near(x, y, w, 3.6, 6.2)) return { key: h.power, poke: () => { const at = P(w[0], w[1], 0.8); h.pw = 1; sfx.sample('fire', { vol: 0.35, rate: s === 'me' ? 1.2 : 1.8 }); light(at, s === 'me' ? '#ff9a3c' : '#6bff8a', 3, 2, 0.6); sparkle(at, 14, 3, { colors: s === 'me' ? GOLDS : ['#b8ffb0', '#5dff7a', '#ffffff'] }); } };
    }
    if (near(x, y, AT.button, 4.6, 5)) return { key: btn, poke: () => { btn.press = 1; sfx.tick(); sfx.thud(0.3, 0.5); } };
    for (let i = 0; i < 2; i++) if (near(x, y, i ? AT.deckMe : AT.deckFoe, 2.8, 8)) return { key: decks[i], poke: () => { decks[i].kick = 1; sfx.flip(0.8); } };
    for (let i = 0; i < 4; i++) if (near(x, y, CORNER[i].at, 12, 15)) return { key: CORNER[i], poke: () => zap(i) };
    return null;
  }
  let hover = null, hoverT = 0;
  const look = V(0, 0, 0);
  function frame(dtRaw, mouse) {
    if (dead) return;
    sharpen(dtRaw);
    let dt = Math.min(dtRaw, 0.05) * rate;
    if (freeze > 0) { freeze -= dtRaw; dt = 0; }
    T += dt;
    const sd = Math.min(dt, 0.04);
    for (const a of [...anims]) { a.t += dt; if (a.t < 0) continue; const k = clamp(a.t / a.dur); a.fn(a.ease(k), k); if (k >= 1) { const i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); a.done(); } }
    const r = reduce();
    par.x = damp(par.x, r || mouse.off ? 0 : mouse.x - 0.5, 5, dtRaw); par.y = damp(par.y, r || mouse.off ? 0 : mouse.y - 0.5, 5, dtRaw);
    const D = CAMH * cam.dist;
    camera.position.set(cam.x + par.x * 1.4, Math.cos(cam.tilt) * D, cam.z + Math.sin(cam.tilt) * D + par.y * 0.9);
    look.set(cam.x, 0, cam.z);
    if (shakeT > 0) {
      shakeT -= dtRaw; const q = Math.max(0, shakeT / shakeD), a = shakeA * q * q, t = shakeD - shakeT, sx = Math.sin(t * 71 + 1) * a * 0.45, sz = Math.cos(t * 83) * a;
      camera.position.x += sx; camera.position.z += sz; look.x += sx; look.z += sz;
    }
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const m = my;
    hoverT -= dtRaw;
    if (m) { hover = null; myFrame(m, dtRaw); } else if (hoverT <= 0) { hoverT = 0.06; hover = busy || mouse.off ? null : hitAt(mouse.x, mouse.y); }
    const over = my ? my.over : hover && hover.card ? hover.card : focus, fan = hand.filter((c) => !c.away), oi = my && over ? fan.indexOf(over) : -1, hold1 = my && my.touch;
    fan.forEach((c, i) => {
      const q = handPose(i, fan.length), z = c.pose || (c.pose = { ...q });
      if (oi >= 0 && i !== oi) q.x += Math.sign(i - oi) * [0, 4.4, 2.2, 1][Math.min(3, Math.abs(i - oi))];
      for (const k of ['x', 'y', 'r', 'h']) z[k] = damp(z[k], q[k], my ? 16 : 9, dtRaw);
      c.up = damp(c.up, over === c ? 1 : 0, my ? 26 : 13, dtRaw);
      const u = c.up, hh = lerp(z.h, 6.2, u), big = size((c.goldCard ? 18 : 17.6) * (hold1 ? 1.22 : 1), 6.2) / c.w, d = 1 - c.deal;
      const half = ((c.h * big) / 2 / (9 * near2(6.2))) * 100;
      const t = P(lerp(z.x, clamp(z.x, 12, 88), u), lerp(z.y, (hold1 ? 84 : 94.7) - half, u), hh);
      c.root.position.lerpVectors(t, P(AT.deckMe[0], AT.deckMe[1], 3), d); c.body.rotation.set(0, d * 2.2, z.r * (1 - u) + d * 0.8); c.body.scale.setScalar(lerp(1, big, u) * (1 - d * 0.2));
      if (c.enter) { const e = c.enter, k = e.k; c.root.position.lerpVectors(e.p, t, k); c.body.scale.setScalar(lerp(e.s, c.body.scale.x, k)); c.body.rotation.set(lerp(e.r[0], 0, k), lerp(e.r[1], 0, k), lerp(e.r[2], c.body.rotation.z, k)); }
      c.base = u > 0.02 ? 40 : i; c.visible = c.deal > 0.001;
      c.rd = damp(c.rd, turnMe && c.cost <= mana ? 1 : 0, 9, dtRaw);
      c.setGlow('#46c72d', '#b4ff86', c.rd * (0.92 + 0.08 * Math.sin(T * 5 + i)), 0.95);
    });
    foeHand.forEach((c, i) => { const q = foePose(i, foeHand.length), t = P(q.x, q.y, q.h); c.root.position.lerp(t, c.seated ? 1 - Math.exp(-9 * dtRaw) : 1); c.body.rotation.z = c.seated ? damp(c.body.rotation.z, -q.r, 9, dtRaw) : -q.r; c.seated = true; c.base = i; });
    for (const p of tokens.me) if (!p.lit) { p.rd = damp(p.rd, turnMe && p.ready ? 1 : 0, 9, dtRaw); p.setGlow('#46c72d', '#b4ff86', p.rd * (0.92 + 0.08 * Math.sin(T * 5 + p.home.x)), 0.95, 1); }
    for (const p of pieces) { if (p.hold) p.hold(); updatePiece(p, dt); }
    for (const h of Object.values(heroes)) {
      h.vsq += (-340 * h.sq - 15 * h.vsq) * sd; h.sq += h.vsq * sd; h.talk = Math.max(0, h.talk - dt * 6); h.sw = Math.max(0, h.sw - dt * 1.7);
      const sq = clamp(h.sq, -0.25, 0.25), sw = 1 + Math.sin(Math.min(1, h.sw * 1.35) * Math.PI * 0.5) * 0.8;
      h.pic.scale.setScalar((1 + clamp(sq, -0.2, 0.25) * 0.5 + h.talk * 0.022) * (1 + (1 - h.in) * 0.5));
      h.g.position.y = h.home.y + (1 - h.in) * 4; h.g.rotation.y = sq * 0.25;
      h.drop.scale.setScalar((1 + Math.abs(sq) * 0.5) * sw); h.hp.scale.setScalar((1 + Math.abs(sq) * 0.5) * sw);
      h.pw = Math.max(0, h.pw - dt * 2); h.power.scale.setScalar(1 + Math.sin(h.pw * Math.PI) * 0.1);
      const g = h.pglow.material.uniforms; h.glow.material.uniforms.uTime.value = g.uTime.value = T; h.glow.visible = h.glow.material.uniforms.uA.value > 0.003;
      g.uA.value = damp(g.uA.value, h.side === 'me' && turnMe && mana >= 2 && !h.used ? 0.95 : 0, 8, dt); h.pglow.visible = g.uA.value > 0.003;
      h.fk = damp(h.fk, h.used ? 1 : 0, 10, dt); h.power.scale.x *= Math.max(0.03, Math.abs(Math.cos(h.fk * Math.PI))); h.power.material.uniforms.uGrey.value = h.fk > 0.5 ? 0.85 : 0; h.gem.visible = h.gn.visible = h.fk < 0.5;
    }
    hold = damp(hold, holdWant, 14, dt);
    poor = Math.max(0, poor - dtRaw * 2);
    crystals.forEach((c, i) => {
      c.k = damp(c.k, c.lit ? 1 : 0, 16, dt); c.pop = Math.max(0, c.pop - dt * 3.2); c.off.visible = c.has;
      const u = c.on.material.uniforms, s = Math.sin(c.pop * Math.PI); c.on.visible = c.k > 0.004; u.uA.value = c.k; u.uWhite.value = clamp((i >= mana - holdN ? hold * 0.8 : 0) + s * 0.7 + poor * 0.4); u.uDark.value = c.lit && !c.want ? 0.42 : 0; c.on.scale.setScalar(1 + s * 0.6);
      c.on.position.x = c.off.position.x = c.home.x + (poor > 0 && !r ? Math.sin(T * 55 + i * 0.6) * 0.07 * poor : 0);
    });
    for (const d of decks) { d.kick = Math.max(0, d.kick - dt * 2.6); d.m.position.x = d.home.x + Math.sin(d.kick * Math.PI * 4) * 0.04 * d.kick; d.m.scale.setScalar(1 + Math.sin(d.kick * Math.PI) * 0.04); }
    btn.press = Math.max(0, btn.press - dt * 4); btn.p.body.scale.setScalar(1 - Math.sin(btn.press * Math.PI) * 0.07);
    btn.on.material.uniforms.uGreen.value = btn.green; btn.on.renderOrder = btn.p.face.renderOrder;
    btn.p.setGlow('#2fd21c', '#c8ff9c', btn.green * (0.85 + 0.15 * Math.sin(T * 4)), 0.62);
    for (const S of splats) if (S.on) { const p = S.on.root ? S.on.root.position : S.on.home, at = lift(V(p.x, p.y, p.z), Math.max(3.2, p.y + 0.6)), s = S.k * near2(at.y); S.s.position.copy(at); S.n.position.copy(at); S.s.scale.setScalar(s); S.n.scale.setScalar(s); S.s.rotation.z = S.turn; S.n.rotation.z = 0.14; }
    toys.forEach((t, i) => { t.v += (-420 * t.x - 11 * t.v) * sd; t.x += t.v * sd; board.u.uToy.value[i].w = r ? 0 : clamp(t.x, -0.35, 0.35); });
    board.u.uTime.value = T;
    L3.forEach((l, i) => { board.u.uLi.value[i].set(l.r, l.i); });
    if (!r) {
      if (Math.random() < dt * 7) fxBack.add({ p: P(SPOT.fire[0] + rnd(-0.6, 0.6), SPOT.fire[1] - 0.5, 0.8), v: V(rnd(-0.2, 0.3), rnd(0.2, 1), rnd(-1.3, -0.6)), s: [rnd(0.05, 0.1), 0.01], life: rnd(0.7, 1.4), color: GOLDS[Math.floor(rnd(1, 4))], kind: 0 });
      if (Math.random() < dt * 5) { const t = rnd(0, TAU); fxBack.add({ p: P(SPOT.whirl[0] + Math.cos(t) * 7, SPOT.whirl[1] + Math.sin(t) * 8, 0.8), v: V(-Math.sin(t) * 0.8 - Math.cos(t) * 0.45, 0, Math.cos(t) * 0.8 - Math.sin(t) * 0.45), s: [0.11, 0.02], life: 1, color: rnd(0, 1) < 0.5 ? '#b77bff' : '#ffa04a', kind: 1 }); }
      if (Math.random() < dt * 3) fxBack.add({ p: P(rnd(20, 80), rnd(28, 66), rnd(1, 4)), v: V(rnd(-0.15, 0.2), 0, rnd(-0.2, 0.1)), s: [0.05, 0.03], life: rnd(2.5, 4), color: '#ffe9bd', alpha: 0.5 });
    }
    for (const z of zs) { const k = (T * 0.42 + z.o) % 1, at = z.p.root.position, u = z.m.material.uniforms; z.m.visible = z.p.visible && !z.p.away; z.m.renderOrder = z.p.face.renderOrder + 2; z.m.position.set(at.x + 0.3 + k * 0.24, 0.5, at.z - 0.52 - k * 0.4); z.m.scale.setScalar(0.5 + k * 0.5); u.uA.value = Math.min(1, Math.sin(k * Math.PI) * 1.6); }
    for (const d of decal) { d.material.uniforms.uTime.value = T; d.visible = d.material.uniforms.uA.value > 0.003; }
    arrow.material.uniforms.uTime.value = T;
    for (const f of [fxLow, fxBack, fxMid, fxN, fxA]) f.update(dt);
    renderer.setRenderTarget(null);
    renderer.info.reset();
    renderer.clear();
    renderer.render(scene, camera);
  }
  for (const [n, foe] of [['tok_painter', true], ['tok_trampoline', false], ['tok_mercenary', false]]) addHistory(n, foe);
  for (const a of anims.splice(0)) { a.fn(1, 1); a.done(); }
  for (const t of own) renderer.initTexture(t);
  const hid = [golden, golem, bug, legend, tokMe, tokFoe, shards.tok_painter, shards.tok_bug, arrow, banner, mark, hole, skulls[0].m, ...splats.flatMap((S) => [S.s, S.n])];
  for (const p of hid) p.visible = true;
  await renderer.compileAsync(scene, camera);
  for (const p of hid) p.visible = false;
  hand.forEach((c) => { c.visible = false; });
  return {
    deal, rivalTurn, ignite, summon, call, frame, hitAt, turn,
    get guide() { return readGuide(); },
    get hand() { const m = my; return !m ? '' : m.mode === 'carry' ? 'grabbing' : m.mode === 'aim' && m.pointing && !m.touch ? 'none' : m.over ? 'grab' : 'pointer'; },
    ally: () => screenOf(tokFoe.home || tokFoe.root.position)[0],
    talk: (who) => { const foe = who === 'codex', h = foe ? heroes.foe : heroes.me; (h.gone ? (foe ? tokFoe : tokMe) : h).talk = 1; },
    rush: (k = 3) => { rate = k; sticky = true; },
    nudge: () => { if (busy && !sticky) rate = 2.4; },
    get busy() { return busy; },
    get hot() { return !!hover; },
    get called() { return called; },
    copyTo(cv) {
      frame(0, { x: 0.5, y: 0.5, off: true });
      const s = renderer.domElement;
      cv.width = s.width; cv.height = s.height;
      cv.getContext('2d').drawImage(s, 0, 0);
      unsharpen();
    },
    debug: { scene, camera, cam, heroes, tokens, hand, foeHand, pieces, golden, legend, golem, bug, tokMe, tokFoe, AT, P, decks, btn, crystals, setMana, hurt, flipButton, zap, poke, banner, shards, splats, attack, battle, conduct, land, get my() { return my; }, get busy() { return busy; }, get waiting() { return waiting; }, get mana() { return mana; }, get born() { return born; }, get dying() { return dying; }, get turnMe() { return turnMe; }, handPose, screenOf, set: (o) => { if (o.rate !== undefined) rate = o.rate; if ('focus' in o) focus = o.focus; if ('turn' in o) turnMe = o.turn; }, get T() { return T; } },
    dispose() {
      if (dead) return;
      dead = true;
      if (my) my.end('skip');
      unsharpen();
      const rest = anims; anims = [];
      for (const a of rest) a.done();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); });
      for (const t of own) t.dispose();
    },
  };
}
