import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export const STYLE_KEYS = ['soft', 'lowpoly', 'toon', 'ink', 'pixel'];
export const DEFAULT_STYLE = 'soft';
const INK_WIDTH = 2.4;
const INK_COLOR = '#1f1712';
const PIXEL_CSS = 3;
const PIXEL_LEVELS = 18;
const PIXEL_BLOOM = { threshold: 1.15, knee: 0.35, strength: 0.7, near: 0.6, far: 0.55 };
const PIXEL_DITHER = 0.55;
const SOFT_SURF = [
  [/^(chrome)$/, 0.22, 0.85],
  [/^steel/, 0.42, 0.5],
  [/^(gilt|brass|copper)$/, 0.36, 0.7],
  [/^iron/, 0.5, 0.45],
  [/^marble/, 0.36, 0],
  [/^(porcelain|vase|icing|glass_tint)$/, 0.34, 0],
  [/^(glow_|crystal)/, 0.4, 0],
  [/^(hat_|linen|paper|menu_paper|petal)/, 0.8, 0],
];
const SOFT_SURF_DEFAULT = [0.7, 0];
const SOFT = {
  envRoom: 0.28,
  envChar: 0.38,
  charRough: 0.55,
};
const quadVS =  `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;
export function createStyles(renderer, assets, opts = {}) {
  function ramp(values) {
    const data = new Uint8Array(values.length * 4);
    values.forEach((v, i) => data.set([v, v, v, 255], i * 4));
    const t = new THREE.DataTexture(data, values.length, 1);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  }
  const ramp3 = ramp([120, 190, 255]);
  const ramp2 = ramp([150, 255]);
  function toonMat(role, gradientMap) {
    const m = new THREE.MeshToonMaterial({
      map: assets.colorTex,
      gradientMap,
      emissiveMap: assets.emitTex,
      emissive: 0xffffff,
      emissiveIntensity: 1,
      vertexColors: assets.roomMat.vertexColors,
    });
    m.userData.role = role;
    return m;
  }
  function surfaceTexture() {
    const N = 8;
    const data = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) data.set([255, Math.round(SOFT_SURF_DEFAULT[0] * 255), Math.round(SOFT_SURF_DEFAULT[1] * 255), 255], i * 4);
    for (const c of assets.cellList || []) {
      const hit = SOFT_SURF.find(([re]) => re.test(c.name));
      if (!hit) continue;
      data.set([255, Math.round(hit[1] * 255), Math.round(hit[2] * 255), 255], (c.row * N + c.col) * 4);
    }
    const t = new THREE.DataTexture(data, N, N);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  }
  const surf = surfaceTexture();
  function softMat(role) {
    const char = role === 'char';
    const m = new THREE.MeshStandardMaterial({
      name: `soft_${role}`,
      map: assets.colorTex,
      emissiveMap: assets.emitTex,
      emissive: 0xffffff,
      emissiveIntensity: 1,
      vertexColors: assets.roomMat.vertexColors,
      roughness: char ? SOFT.charRough : 1,
      metalness: char ? 0 : 1,
      roughnessMap: char ? null : surf,
      metalnessMap: char ? null : surf,
      envMap: opts.envMap || null,
      envMapIntensity: char ? SOFT.envChar : SOFT.envRoom,
    });
    m.userData.role = role;
    return m;
  }
  const SETS = {
    soft: { room: softMat('room'), char: softMat('char') },
    lowpoly: { room: assets.roomMat, char: assets.charMat },
    toon: { room: toonMat('room', ramp3), char: toonMat('char', ramp3) },
    ink: { room: toonMat('room', ramp2), char: toonMat('char', ramp2), outline: INK_WIDTH },
    pixel: { room: assets.roomMat, char: assets.charMat, pixel: true },
  };
  const CLAY = { room: assets.roomMat, char: assets.charMat };
  const outlineMat = new THREE.ShaderMaterial({
    uniforms: {
      uWidth: { value: INK_WIDTH },
      uRes: { value: new THREE.Vector2(1, 1) },
      uColor: { value: new THREE.Color(INK_COLOR) },
    },
    vertexShader:  `
      uniform float uWidth;
      uniform vec2 uRes;
      void main() {
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 vn = normalize(normalMatrix * normal);
        vec2 dir = (projectionMatrix * vec4(vn, 0.0)).xy;
        float l = length(dir);
        if (l > 1e-5) clip.xy += dir / l * (uWidth * 2.0 / uRes) * clip.w;
        gl_Position = clip;
      }`,
    fragmentShader:  `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
  });
  const outlineGeo = new WeakMap();
  function smoothGeometry(geo) {
    let g = outlineGeo.get(geo);
    if (g) return g;
    const base = new THREE.BufferGeometry();
    base.setAttribute('position', geo.getAttribute('position'));
    if (geo.index) base.setIndex(geo.index);
    g = mergeVertices(base, 1e-4);
    g.computeVertexNormals();
    outlineGeo.set(geo, g);
    return g;
  }
  function addOutline(mesh) {
    const o = new THREE.Mesh(smoothGeometry(mesh.geometry), outlineMat);
    o.userData.isOutline = true;
    o.castShadow = false;
    o.receiveShadow = false;
    o.raycast = () => {};
    mesh.add(o);
    mesh.userData.hasOutline = true;
  }
  const pixRT = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  const bloomRT = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false });
  const bA = bloomRT(), bB = bloomRT(), bC = bloomRT(), bD = bloomRT();
  const brightMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: pixRT.texture }, uTexel: { value: new THREE.Vector2() }, uThresh: { value: PIXEL_BLOOM.threshold }, uKnee: { value: PIXEL_BLOOM.knee } },
    vertexShader: quadVS,
    fragmentShader:  `
      uniform sampler2D tSrc;
      uniform vec2 uTexel;
      uniform float uThresh;
      uniform float uKnee;
      varying vec2 vUv;
      vec3 pick(vec2 o) {
        vec3 c = texture2D(tSrc, vUv + o * uTexel).rgb;
        float l = max(c.r, max(c.g, c.b));
        float k = clamp((l - uThresh + uKnee) / (2.0 * uKnee), 0.0, 1.0);
        // 빛깔이 짙은 것(네온 · LED)만 번져요. 하얀 잔 · 김 · 케이크는 밝아도 안 번져요.
        float sat = (l - min(c.r, min(c.g, c.b))) / max(l, 1e-4);
        return c * k * k * smoothstep(0.25, 0.55, sat);
      }
      void main() {
        gl_FragColor = vec4(0.25 * (pick(vec2(-0.5, -0.5)) + pick(vec2(0.5, -0.5)) + pick(vec2(-0.5, 0.5)) + pick(vec2(0.5, 0.5))), 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
    vertexShader: quadVS,
    fragmentShader:  `
      uniform sampler2D tSrc;
      uniform vec2 uDir;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
        c += texture2D(tSrc, vUv + uDir * 1.3846153846).rgb * 0.3162162162;
        c += texture2D(tSrc, vUv - uDir * 1.3846153846).rgb * 0.3162162162;
        c += texture2D(tSrc, vUv + uDir * 3.2307692308).rgb * 0.0702702703;
        c += texture2D(tSrc, vUv - uDir * 3.2307692308).rgb * 0.0702702703;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const blitMat = new THREE.ShaderMaterial({
    uniforms: {
      tSrc: { value: pixRT.texture }, tNear: { value: bA.texture }, tFar: { value: bD.texture },
      uBloom: { value: new THREE.Vector3(PIXEL_BLOOM.strength, PIXEL_BLOOM.near, PIXEL_BLOOM.far) },
      uLevels: { value: PIXEL_LEVELS }, uDither: { value: PIXEL_DITHER }, uPix: { value: new THREE.Vector2(4, 4) },
    },
    vertexShader: quadVS,
    fragmentShader:  `
      uniform sampler2D tSrc;
      uniform sampler2D tNear;
      uniform sampler2D tFar;
      uniform vec3 uBloom;
      uniform float uLevels;
      uniform float uDither;
      uniform vec2 uPix;
      varying vec2 vUv;
      // 4 x 4 바이어 점 섞기: 작은 그림의 점 하나마다 같은 값
      float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
      float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
      void main() {
        vec3 c = texture2D(tSrc, vUv).rgb;
        c += uBloom.x * (uBloom.y * texture2D(tNear, vUv).rgb + uBloom.z * texture2D(tFar, vUv).rgb);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float d = (bayer4(floor(vUv * uPix)) - 0.5) * uDither;
        gl_FragColor.rgb = floor(gl_FragColor.rgb * uLevels + 0.5 + d) / uLevels;
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const blitScene = new THREE.Scene();
  const blitQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blitMat);
  blitQuad.frustumCulled = false;
  blitScene.add(blitQuad);
  const blitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let pixW = 4, pixH = 4;
  function setSize(w, h) {
    outlineMat.uniforms.uRes.value.set(w, h);
    const k = Math.max(2, Math.round(PIXEL_CSS * renderer.getPixelRatio()));
    pixW = Math.max(4, Math.ceil(w / k));
    pixH = Math.max(4, Math.ceil(h / k));
    pixRT.setSize(pixW, pixH);
    const hw = Math.max(2, Math.ceil(pixW / 2)), hh = Math.max(2, Math.ceil(pixH / 2));
    const qw = Math.max(2, Math.ceil(pixW / 4)), qh = Math.max(2, Math.ceil(pixH / 4));
    bA.setSize(hw, hh); bB.setSize(hw, hh); bC.setSize(qw, qh); bD.setSize(qw, qh);
    brightMat.uniforms.uTexel.value.set(1 / pixW, 1 / pixH);
    blitMat.uniforms.uPix.value.set(pixW, pixH);
  }
  function quad(mat, target) {
    blitQuad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(blitScene, blitCam);
  }
  function bloomPass() {
    quad(brightMat, bA);
    blurMat.uniforms.tSrc.value = bA.texture;
    blurMat.uniforms.uDir.value.set(1 / bA.width, 0);
    quad(blurMat, bB);
    blurMat.uniforms.tSrc.value = bB.texture;
    blurMat.uniforms.uDir.value.set(0, 1 / bB.height);
    quad(blurMat, bA);
    blurMat.uniforms.tSrc.value = bA.texture;
    blurMat.uniforms.uDir.value.set(2 / bA.width, 0);
    quad(blurMat, bC);
    blurMat.uniforms.tSrc.value = bC.texture;
    blurMat.uniforms.uDir.value.set(0, 1 / bC.height);
    quad(blurMat, bD);
    blitQuad.material = blitMat;
  }
  function apply(root, look, key) {
    assets.setLook(look);
    const set = look === 'clay' ? CLAY : (SETS[key] || SETS[DEFAULT_STYLE]);
    const lines = look !== 'clay' && !!set.outline;
    root.traverse((o) => {
      if (o.userData.isOutline) { o.visible = lines; return; }
      if (!o.isMesh || !o.material || !o.material.userData) return;
      const role = o.material.userData.role;
      if (role !== 'room' && role !== 'char') return;
      o.material = set[role];
      if (lines && !o.userData.hasOutline) addOutline(o);
    });
  }
  function render(scene, camera, look, key, target) {
    apply(scene, look, key);
    const set = SETS[key] || SETS[DEFAULT_STYLE];
    if (look === 'color' && set.pixel && target === null) {
      renderer.setRenderTarget(pixRT);
      renderer.clear();
      renderer.render(scene, camera);
      bloomPass();
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(blitScene, blitCam);
      return;
    }
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
  }
  function prepare(scene, camera, key, paintTarget) {
    const hidden = [];
    scene.traverse((o) => { if (!o.visible && !o.userData.isOutline) { hidden.push(o); o.visible = true; } });
    apply(scene, 'color', key);
    renderer.compile(scene, camera);
    renderer.setRenderTarget(paintTarget);
    renderer.compile(scene, camera);
    renderer.setRenderTarget(null);
    if ((SETS[key] || {}).pixel) for (const m of [brightMat, blurMat, blitMat]) { blitQuad.material = m; renderer.compile(blitScene, blitCam); }
    blitQuad.material = blitMat;
    for (const o of hidden) o.visible = false;
  }
  let envScale = 1;
  function setEnvScale(k) {
    if (Math.abs(k - envScale) < 1e-4) return;
    envScale = k;
    SETS.soft.room.envMapIntensity = SOFT.envRoom * k;
    SETS.soft.char.envMapIntensity = SOFT.envChar * k;
  }
  return {
    setSize,
    apply,
    render,
    prepare,
    setEnvScale,
    isPixel: (key) => !!(SETS[key] && SETS[key].pixel),
    get pixelSize() { return [pixW, pixH]; },
    levels: PIXEL_LEVELS,
    get materials() { return SETS; },
  };
}
const mixHex = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const lampsWith = (base, f) => base.lamps.map((l, i) => (i < 3 ? f(l) : { ...l }));
const LOOKS = {
  soft: {
    light: (b) => b,
    filter: { sepia: 0, saturate: 0.96, contrast: 1.05, brightness: 1.0, vignette: 0.14, grain: 0, scan: 0 },
  },
  lowpoly: {
    light: (b) => ({ ...b, lamps: lampsWith(b, (l) => ({ ...l, color: mixHex(l.color, '#ffcf94', 0.5), i: Math.max(l.i, 0.8) })) }),
    filter: { sepia: 0, saturate: 1, contrast: 1, brightness: 1, vignette: 0.18, grain: 0, scan: 0 },
  },
  toon: {
    light: (b) => ({
      ...b,
      sky: mixHex(b.sky, '#ffffff', 0.3), ground: mixHex(b.ground, '#ffe6c8', 0.2),
      hemi: b.hemi * 1.2, sunI: b.sunI * 1.1,
      lamps: lampsWith(b, (l) => ({ ...l, i: Math.max(l.i, 1.0) })),
    }),
    filter: { sepia: 0, saturate: 1.12, contrast: 1.03, brightness: 1.02, vignette: 0.3, grain: 0, scan: 0 },
  },
  ink: {
    light: (b) => ({
      ...b,
      sky: mixHex(b.sky, '#ffffff', 0.5), ground: mixHex(b.ground, '#bdb6aa', 0.4),
      hemi: b.hemi * 0.75, sun: '#fff6e8', sunI: b.sunI * 1.45,
      lamps: lampsWith(b, (l) => ({ ...l, i: Math.max(l.i * 0.6, 0.4) })),
    }),
    filter: { sepia: 0.32, saturate: 0.82, contrast: 1.1, brightness: 1.0, vignette: 0.32, grain: 0.35, scan: 0 },
  },
  pixel: {
    light: (b) => ({
      ...b,
      sky: mixHex(b.sky, '#8f86c8', 0.45), ground: mixHex(b.ground, '#5a4a6a', 0.4),
      hemi: b.hemi * 0.9, sun: mixHex(b.sun, '#ff9a5a', 0.5), sunI: b.sunI * 1.1,
      lamps: lampsWith(b, (l) => ({ ...l, color: '#ffb870', i: Math.max(l.i, 1.6) })),
    }),
    filter: { sepia: 0, saturate: 1.0, contrast: 1.04, brightness: 1, vignette: 0.4, grain: 0, scan: 0.22 },
  },
};
export function styleLight(placeLight, key) {
  return (LOOKS[key] || LOOKS.soft).light(placeLight);
}
export function createScreenFilter(stage, canvas) {
  const layer = (css) => {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;inset:0;pointer-events:none;opacity:0;${css}`;
    canvas.after(d);
    return d;
  };
  const g = document.createElement('canvas');
  g.width = g.height = 128;
  const gx = g.getContext('2d');
  const img = gx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 120;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  gx.putImageData(img, 0, 0);
  const scan = layer('background:repeating-linear-gradient(to bottom, rgba(0,0,0,0.32) 0px, rgba(0,0,0,0.32) 1px, transparent 1px, transparent 3px);');
  const grain = layer(`background:url(${g.toDataURL()});background-size:128px 128px;mix-blend-mode:overlay;`);
  const vignette = layer('background:radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(20,12,6,0.85) 100%);');
  function set(key, dur = 1.4) {
    const f = (LOOKS[key] || LOOKS.lowpoly).filter;
    const tr = `${dur}s ease`;
    canvas.style.transition = `filter ${tr}`;
    for (const d of [scan, grain, vignette]) d.style.transition = `opacity ${tr}`;
    canvas.style.filter = `sepia(${f.sepia}) saturate(${f.saturate}) contrast(${f.contrast}) brightness(${f.brightness})`;
    vignette.style.opacity = f.vignette;
    grain.style.opacity = f.grain;
    scan.style.opacity = f.scan;
  }
  return { set };
}
