import * as THREE from 'three';
export const FX = {
  gold: '#f5c451',
  goldHot: '#ffe7a3',
  rays: {
    n: 9, nBig: 15,
    spread: 1.25, spreadBig: 1.55,
    len: [0.24, 0.4], lenBig: [0.32, 0.56],
    width: [0.05, 0.09],
    grow: 0.16,
    peak: 0.2,
    life: 1.05, lifeBig: 1.7,
    alpha: 1.0, alphaBig: 1.15,
    spin: 0.18,
    back: 0.07,
  },
  sparks: {
    n: 9, nBig: 22, nReduce: 6,
    speed: [0.28, 0.62], speedBig: [0.4, 0.9],
    size: [0.035, 0.06],
    life: [0.6, 1.1], lifeBig: [0.8, 1.5],
    gravity: -0.35, drag: 2.2,
  },
  halo: { size: 0.2, sizeBig: 0.3, peak: 0.95, settle: 0.28 },
  steam: { n: 3, rise: 0.14, life: [1.4, 2.0], size: [0.05, 0.08], alpha: 0.28 },
  leak: { r: 0.142, w: 0.012 },
  beam: { alpha: 0.5, top: 0.64, radius: 0.2, topRadius: 0.035 },
};
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (r) => rand(r[0], r[1]);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
function radialTexture() {
  const N = 128;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  r.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, N, N);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeBeam(color) {
  const geo = new THREE.CylinderGeometry(FX.beam.topRadius / FX.beam.radius, 1, 1, 40, 1, true);
  geo.translate(0, -0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uAlpha: { value: 0 } },
    vertexShader:  `
      varying float vH;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vH = -position.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader:  `
      uniform vec3 uColor;
      uniform float uAlpha;
      varying float vH;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        // 가장자리(옆으로 비스듬히 보이는 면)는 흐리게, 위는 진하고 밑으로 갈수록 옅게
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
        float along = smoothstep(0.0, 0.12, vH) * (1.0 - smoothstep(0.45, 1.0, vH) * 0.85);
        gl_FragColor = vec4(uColor, uAlpha * edge * along);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  mat.toneMapped = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}
const RAY_MAX = 18;
function makeRays() {
  const pos = [], ang = [], len = [], wid = [], seed = [], idx = [];
  for (let i = 0; i < RAY_MAX; i++) {
    const b = pos.length / 3;
    for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) {
      pos.push(x, y, 0);
      ang.push(0); len.push(0); wid.push(0); seed.push(0);
    }
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aAngle', new THREE.Float32BufferAttribute(ang, 1));
  geo.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1));
  geo.setAttribute('aWidth', new THREE.Float32BufferAttribute(wid, 1));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(FX.gold) },
      uHot: { value: new THREE.Color(FX.goldHot) },
      uGrow: { value: 0 },
      uAlpha: { value: 0 },
      uSpin: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader:  `
      attribute float aAngle;
      attribute float aLen;
      attribute float aWidth;
      attribute float aSeed;
      uniform float uGrow;
      uniform float uSpin;
      uniform float uTime;
      uniform float uAlpha;
      varying vec2 vUv;
      varying float vAlpha;
      void main() {
        float a = aAngle + uSpin * (aSeed - 0.5) * 2.0;
        float L = aLen * uGrow;
        // 밑동은 가늘고 끝으로 갈수록 넓어져요 (빛이 퍼지는 모양)
        float w = aWidth * mix(0.3, 1.0, position.y);
        vec2 p = vec2(position.x * w, position.y * L);
        float c = cos(a), s = sin(a);
        p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        vUv = vec2(position.x + 0.5, position.y);
        // 줄기마다 조금씩 다르게 일렁여요
        vAlpha = uAlpha * (0.72 + 0.28 * sin(uTime * 7.0 + aSeed * 40.0)) * step(0.001, aLen);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
      }`,
    fragmentShader:  `
      uniform vec3 uColor;
      uniform vec3 uHot;
      varying vec2 vUv;
      varying float vAlpha;
      void main() {
        float across = 1.0 - abs(vUv.x * 2.0 - 1.0);
        across = across * across * (3.0 - 2.0 * across);
        float along = smoothstep(0.0, 0.06, vUv.y) * pow(1.0 - vUv.y, 1.15);
        float a = across * along * vAlpha;
        vec3 col = mix(uColor, uHot, (1.0 - vUv.y) * across * 0.6);
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  mat.toneMapped = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.name = 'reveal_rays';
  return { mesh, geo, mat };
}
function makePoints(max, kind) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(max * 3), 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(new Float32Array(max), 1));
  geo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(new Float32Array(max), 1));
  geo.setAttribute('aRot', new THREE.Float32BufferAttribute(new Float32Array(max), 1));
  geo.setDrawRange(0, 0);
  const star = kind === 'spark';
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uScale: { value: 400 },
      uColor: { value: new THREE.Color(star ? FX.gold : '#fffaf2') },
      uHot: { value: new THREE.Color('#fffbe8') },
    },
    vertexShader:  `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aRot;
      uniform float uScale;
      varying float vAlpha;
      varying float vRot;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / max(-mv.z, 0.05);
        vAlpha = aAlpha;
        vRot = aRot;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: star ?  `
      uniform vec3 uColor;
      uniform vec3 uHot;
      varying float vAlpha;
      varying float vRot;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float c = cos(vRot), s = sin(vRot);
        p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        float d = length(p);
        // 네 갈래 별: 가로 · 세로 가는 빛 + 가운데 둥근 빛
        float arms = exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 2.6) + exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 2.6);
        float core = exp(-d * d * 14.0);
        float a = (arms * 0.85 + core) * (1.0 - smoothstep(0.75, 1.0, d)) * vAlpha;
        gl_FragColor = vec4(mix(uColor, uHot, core), a);
        #include <colorspace_fragment>
      }` :  `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = length(p);
        float a = exp(-d * d * 3.2) * (1.0 - smoothstep(0.7, 1.0, d)) * vAlpha;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: star ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  mat.toneMapped = false;
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = star ? 6 : 4;
  pts.name = star ? 'reveal_sparks' : 'reveal_steam';
  return { pts, geo, mat, list: [], max };
}
export function createRevealFx({ scene, camera, renderer, reduceMotion }) {
  const reduce = () => (reduceMotion ? reduceMotion() : false);
  const root = new THREE.Group();
  root.name = 'reveal_fx';
  scene.add(root);
  const fan = new THREE.Group();
  root.add(fan);
  const rays = makeRays();
  fan.add(rays.mesh);
  fan.visible = false;
  const glowTex = radialTexture();
  const haloMat = new THREE.SpriteMaterial({ map: glowTex, color: FX.gold, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  haloMat.toneMapped = false;
  const halo = new THREE.Sprite(haloMat);
  halo.renderOrder = 4;
  halo.visible = false;
  root.add(halo);
  const leakGeo = new THREE.RingGeometry(FX.leak.r - FX.leak.w, FX.leak.r + FX.leak.w * 2.2, 64, 1);
  leakGeo.rotateX(-Math.PI / 2);
  const leakMat = new THREE.MeshBasicMaterial({ color: FX.gold, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  leakMat.toneMapped = false;
  const leakRing = new THREE.Mesh(leakGeo, leakMat);
  leakRing.renderOrder = 3;
  leakRing.visible = false;
  root.add(leakRing);
  const beamMeshes = [makeBeam('#ff6a2b'), makeBeam('#2bc4b4')];
  root.add(...beamMeshes);
  const sparks = makePoints(32, 'spark');
  const steam = makePoints(8, 'steam');
  root.add(sparks.pts, steam.pts);
  let rayT = -1;
  let rayLife = FX.rays.life;
  let rayAlpha = FX.rays.alpha;
  let haloT = -1;
  let haloPeak = FX.halo.peak;
  let rayBack = FX.rays.back;
  let settleOn = false;
  let time = 0;
  const center = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  function pointScale() {
    const h = renderer ? renderer.getDrawingBufferSize(new THREE.Vector2()).y : 720;
    return h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }
  function behind(p, d, out) {
    camDir.copy(camera.position).sub(p).normalize();
    return out.copy(p).addScaledVector(camDir, -d);
  }
  function setRays(n, spread, lenR, scale) {
    const A = rays.geo.attributes;
    for (let i = 0; i < RAY_MAX; i++) {
      const on = i < n;
      const u = n > 1 ? i / (n - 1) : 0.5;
      const a = (u * 2 - 1) * spread + rand(-0.06, 0.06);
      const mid = 1 - Math.abs(u * 2 - 1) * 0.45;
      const L = on ? pick(lenR) * mid * scale : 0;
      const W = on ? pick(FX.rays.width) * scale : 0;
      const sd = Math.random();
      for (let v = 0; v < 4; v++) {
        const j = i * 4 + v;
        A.aAngle.array[j] = a;
        A.aLen.array[j] = L;
        A.aWidth.array[j] = W;
        A.aSeed.array[j] = sd;
      }
    }
    for (const k of ['aAngle', 'aLen', 'aWidth', 'aSeed']) A[k].needsUpdate = true;
  }
  function emit(sys, n, make) {
    for (let i = 0; i < n; i++) {
      if (sys.list.length >= sys.max) sys.list.shift();
      sys.list.push(make(i));
    }
  }
  const api = {
    root,
    burst(c, opts = {}) {
      const big = !!opts.big;
      const scale = opts.scale ?? 1;
      const r = reduce();
      center.copy(c);
      rayBack = opts.back ?? FX.rays.back * scale;
      if (opts.rays !== false) {
        const n = r ? Math.round(FX.rays.n * 0.6) : big ? FX.rays.nBig : FX.rays.n;
        setRays(n, big ? FX.rays.spreadBig : FX.rays.spread, big ? FX.rays.lenBig : FX.rays.len, scale);
        rayLife = (big ? FX.rays.lifeBig : FX.rays.life) * (r ? 0.7 : 1);
        rayAlpha = (big ? FX.rays.alphaBig : FX.rays.alpha) * (r ? 0.7 : 1) * (opts.alpha ?? 1);
        rayT = 0;
        fan.visible = true;
      }
      const n = r ? FX.sparks.nReduce : big ? FX.sparks.nBig : FX.sparks.n;
      const sp = big ? FX.sparks.speedBig : FX.sparks.speed;
      const lf = big ? FX.sparks.lifeBig : FX.sparks.life;
      camDir.copy(camera.position).sub(c).normalize();
      const right = tmp.crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize().clone();
      const sc = opts.sparkAt || c;
      emit(sparks, n, (i) => {
        const a = ((i + Math.random() * 0.8) / n) * Math.PI * 1.6 - Math.PI * 0.8;
        const dir = new THREE.Vector3().addScaledVector(right, Math.sin(a)).add(new THREE.Vector3(0, Math.cos(a) * 0.9 + 0.25, 0)).addScaledVector(camDir, rand(-0.25, 0.35)).normalize();
        const v = dir.multiplyScalar(pick(sp) * scale * (r ? 0.6 : 1));
        return {
          p: sc.clone().addScaledVector(dir, 0.03 * scale).addScaledVector(camDir, opts.front ?? 0), v, t: -rand(0, 0.08), life: pick(lf),
          size: pick(FX.sparks.size) * scale * (big ? 1.15 : 1), rot: rand(0, Math.PI), spin: rand(-3, 3), tw: rand(9, 16), scale,
        };
      });
      haloPeak = FX.halo.peak * (r ? 0.7 : 1);
      halo.userData.size = (big ? FX.halo.sizeBig : FX.halo.size) * scale;
      haloT = 0;
      halo.visible = true;
    },
    steam(c, opts = {}) {
      const scale = opts.scale ?? 1;
      const n = opts.count ?? FX.steam.n;
      emit(steam, n, (i) => ({
        p: c.clone().add(new THREE.Vector3(rand(-0.04, 0.04) * scale, 0, rand(-0.03, 0.03) * scale)),
        v: new THREE.Vector3(rand(-0.01, 0.01), FX.steam.rise / 1.6, 0).multiplyScalar(scale),
        t: -i * 0.12, life: pick(FX.steam.life), size: pick(FX.steam.size) * scale, rot: 0, spin: 0, phase: rand(0, 6), scale,
      }));
    },
    leak(c, k, scale = 1) {
      if (c) leakRing.position.copy(c).add(new THREE.Vector3(0, 0.004, 0));
      leakRing.scale.setScalar(scale);
      leakMat.opacity = clamp01(k) * 0.85;
      leakRing.visible = k > 0.001;
    },
    beams(list) {
      for (let i = 0; i < beamMeshes.length; i++) {
        const m = beamMeshes[i];
        const b = list[i];
        const k = b ? Math.max(0, Math.min(1.3, b.k)) : 0;
        m.visible = k > 0.01;
        if (!m.visible) continue;
        m.position.set(b.at.x, b.at.y + FX.beam.top, b.at.z);
        m.scale.set(FX.beam.radius, FX.beam.top, FX.beam.radius);
        if (b.color) m.material.uniforms.uColor.value.copy(b.color);
        m.material.uniforms.uAlpha.value = FX.beam.alpha * k;
      }
    },
    settle(on) { settleOn = on; if (on && haloT < 0) { haloT = 1.5; halo.visible = true; } },
    clear() {
      rayT = -1; haloT = -1; settleOn = false;
      fan.visible = false; halo.visible = false; leakRing.visible = false;
      sparks.list.length = 0; steam.list.length = 0;
      sparks.geo.setDrawRange(0, 0); steam.geo.setDrawRange(0, 0);
    },
    get busy() { return rayT >= 0 || sparks.list.length > 0; },
    update(dt) {
      time += dt;
      const S = pointScale();
      sparks.mat.uniforms.uScale.value = S;
      steam.mat.uniforms.uScale.value = S;
      if (rayT >= 0) {
        rayT += dt;
        const U = rays.mat.uniforms;
        U.uGrow.value = easeOutCubic(clamp01(rayT / FX.rays.grow)) * (1 + 0.08 * clamp01((rayT - FX.rays.grow) / rayLife));
        const fadeIn = clamp01(rayT / FX.rays.peak);
        const fadeOut = 1 - clamp01((rayT - FX.rays.peak) / (rayLife - FX.rays.peak));
        U.uAlpha.value = rayAlpha * fadeIn * fadeOut * fadeOut;
        U.uSpin.value = reduce() ? 0 : FX.rays.spin * (rayT / rayLife);
        U.uTime.value = time;
        behind(center, rayBack, fan.position);
        fan.quaternion.copy(camera.quaternion);
        if (rayT >= rayLife) { rayT = -1; fan.visible = false; }
      }
      if (haloT >= 0) {
        haloT += dt;
        const base = settleOn ? FX.halo.settle : 0;
        const k = haloT < 0.12 ? haloT / 0.12 : Math.exp(-(haloT - 0.12) / 0.35);
        haloMat.opacity = Math.max(base, haloPeak * k);
        const s = (halo.userData.size || FX.halo.size) * (0.85 + 0.25 * Math.min(1, haloT / 0.2));
        halo.scale.set(s, s, 1);
        behind(center, rayBack * 0.6, halo.position);
        if (!settleOn && haloT > 2.5) { haloT = -1; halo.visible = false; }
      }
      {
        const P = sparks.geo.attributes;
        let j = 0;
        for (let i = sparks.list.length - 1; i >= 0; i--) {
          const s = sparks.list[i];
          s.t += dt;
          if (s.t >= s.life) { sparks.list.splice(i, 1); continue; }
          if (s.t < 0) continue;
          s.v.multiplyScalar(Math.exp(-FX.sparks.drag * dt));
          s.v.y += FX.sparks.gravity * s.scale * dt;
          s.p.addScaledVector(s.v, dt);
          s.rot += s.spin * dt;
        }
        for (const s of sparks.list) {
          if (s.t < 0) continue;
          const k = s.t / s.life;
          const tw = 0.7 + 0.3 * Math.sin(s.t * s.tw);
          const a = (k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88) * tw;
          P.position.setXYZ(j, s.p.x, s.p.y, s.p.z);
          P.aSize.setX(j, s.size * (k < 0.15 ? 0.5 + (k / 0.15) * 0.7 : 1.2 - 0.6 * k));
          P.aAlpha.setX(j, Math.max(0, a));
          P.aRot.setX(j, s.rot);
          j++;
        }
        sparks.geo.setDrawRange(0, j);
        if (j) for (const k of ['position', 'aSize', 'aAlpha', 'aRot']) P[k].needsUpdate = true;
      }
      {
        const P = steam.geo.attributes;
        let j = 0;
        for (let i = steam.list.length - 1; i >= 0; i--) {
          const s = steam.list[i];
          s.t += dt;
          if (s.t >= s.life) steam.list.splice(i, 1);
        }
        for (const s of steam.list) {
          if (s.t < 0) continue;
          const k = s.t / s.life;
          const x = Math.sin(s.t * 2.1 + s.phase) * 0.012 * s.scale;
          P.position.setXYZ(j, s.p.x + s.v.x * s.t + x, s.p.y + s.v.y * s.t, s.p.z);
          P.aSize.setX(j, s.size * (0.6 + 1.1 * k));
          P.aAlpha.setX(j, FX.steam.alpha * Math.sin(Math.min(1, k) * Math.PI) * (1 - k * 0.3));
          P.aRot.setX(j, 0);
          j++;
        }
        steam.geo.setDrawRange(0, j);
        if (j) for (const k of ['position', 'aSize', 'aAlpha']) P[k].needsUpdate = true;
      }
    },
    precompile() {
      const vis = [fan.visible, halo.visible, leakRing.visible, beamMeshes[0].visible, beamMeshes[1].visible];
      fan.visible = halo.visible = leakRing.visible = beamMeshes[0].visible = beamMeshes[1].visible = true;
      sparks.geo.setDrawRange(0, 1);
      steam.geo.setDrawRange(0, 1);
      renderer.compile(root, camera, scene);
      sparks.geo.setDrawRange(0, 0);
      steam.geo.setDrawRange(0, 0);
      [fan.visible, halo.visible, leakRing.visible, beamMeshes[0].visible, beamMeshes[1].visible] = vis;
    },
  };
  return api;
}
