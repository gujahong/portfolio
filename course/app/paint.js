import * as THREE from 'three';






export const ASPECT = 16 / 9;



export const STROKES = [
  [1.9, 0.93, -0.12, 0.72, 0.0, 0.8, 0.15, 0.03],
  [-0.12, 0.42, 1.9, 0.62, 0.28, 0.8, 0.15, 0.03],
  [1.9, 0.3, -0.12, 0.1, 0.56, 0.8, 0.16, 0.025],
  [0.18, 1.08, 1.15, -0.08, 0.92, 0.7, 0.14, 0.04],
  [1.0, 1.08, 1.8, -0.05, 1.12, 0.7, 0.14, 0.04],
  [-0.12, 0.86, 1.9, 0.9, 1.32, 0.8, 0.12, 0.02],
  [-0.12, 0.54, 1.9, 0.46, 1.52, 0.8, 0.12, 0.02],
  [1.9, 0.2, -0.12, 0.26, 1.72, 0.8, 0.12, 0.02],
  [-0.05, -0.08, 0.62, 1.08, 1.92, 0.7, 0.13, 0.03],
];
export const FILL_START = 2.55;
export const FILL_DUR = 0.55;
export const PAINT_TOTAL = FILL_START + FILL_DUR;

const N = STROKES.length;

const vertexShader =  `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const fragmentShader =  `
  uniform sampler2D tPaint;
  uniform float uTime;
  uniform float uFill;
  uniform float uAspect;
  uniform vec3 uInk;
  uniform float uLevels;
  uniform vec4 uA[${N}];
  uniform vec4 uB[${N}];
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  float strokeMask(vec2 p, vec4 A, vec4 B, float idx) {
    float start = B.x, dur = B.y, w = B.z, wob = B.w;
    float pr = clamp((uTime - start) / dur, 0.0, 1.0);
    if (pr <= 0.0) return 0.0;
    pr = 1.0 - pow(1.0 - pr, 2.2);
    vec2 p0 = A.xy, p1 = A.zw;
    vec2 d = p1 - p0;
    float L = length(d);
    vec2 dir = d / L;
    vec2 nrm = vec2(-dir.y, dir.x);
    vec2 q = p - p0;
    float t = dot(q, dir) / L;
    float s = dot(q, nrm);
    float center = sin(t * 3.6 + idx * 1.7) * wob;
    float edge = w * (0.8 + 0.3 * noise(vec2(t * L * 5.0, idx * 3.1)));
    float dist = abs(s - center);
    float bristle = noise(vec2(t * L * 2.2, s / w * 24.0 + idx * 7.0));
    float body = 1.0 - smoothstep(edge * 0.78, edge, dist);
    float dry = smoothstep(edge * 0.5, edge, dist);
    body *= mix(1.0, smoothstep(0.3, 0.62, bristle), dry);
    float head = pr * 1.08;
    float feather = 0.05 + 0.06 * noise(vec2(s / w * 9.0, idx));
    float along = (1.0 - smoothstep(head - feather, head, t)) * smoothstep(-0.08, 0.02, t);
    return body * along;
  }

  void main() {
    float m = 0.0;
    if (uTime >= 0.0) {
      vec2 p = vec2(vUv.x * uAspect, vUv.y);
      for (int i = 0; i < ${N}; i++) {
        m = max(m, strokeMask(p, uA[i], uB[i], float(i)));
      }
    }
    m = clamp(max(m, uFill), 0.0, 1.0);
    if (m <= 0.002) discard;
    vec3 col = texture2D(tPaint, vUv).rgb;
    // 물감이 마르기 전 테두리: 조금 진하고 붓 색이 비쳐요
    float wet = smoothstep(0.0, 0.45, m) * (1.0 - smoothstep(0.45, 1.0, m)) * (1.0 - uFill);
    col = mix(col, col * 0.78 + uInk * 0.16, wet);
    gl_FragColor = vec4(col, m);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // 픽셀 그림체일 때만: 빛깔 단계를 줄여요
    if (uLevels > 0.0) gl_FragColor.rgb = floor(gl_FragColor.rgb * uLevels + 0.5) / uLevels;
  }`;

export class PaintCompositor {
  constructor() {

    this.rtFull = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });

    this.rtPix = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    });
    this.rt = this.rtFull;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tPaint: { value: this.rt.texture },
        uTime: { value: -1 },
        uFill: { value: 0 },
        uAspect: { value: ASPECT },
        uInk: { value: new THREE.Color('#e9b97a') },
        uLevels: { value: 0 },
        uA: { value: STROKES.map((s) => new THREE.Vector4(s[0], s[1], s[2], s[3])) },
        uB: { value: STROKES.map((s) => new THREE.Vector4(s[4], s[5], s[6], s[7])) },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.time = -1;
    this.running = false;
    this.done = false;
  }

  setSize(w, h, pixW = w, pixH = h) {
    this.rtFull.setSize(w, h);
    this.rtPix.setSize(pixW, pixH);
  }


  useTarget(pixel, levels = 0) {
    this.rt = pixel ? this.rtPix : this.rtFull;
    this.mat.uniforms.tPaint.value = this.rt.texture;
    this.mat.uniforms.uLevels.value = pixel ? levels : 0;
    return this.rt;
  }
  setInk(hex) { this.mat.uniforms.uInk.value.set(hex); }

  begin() {
    this.time = 0;
    this.running = true;
    this.done = false;
    this.mat.uniforms.uTime.value = 0;
    this.mat.uniforms.uFill.value = 0;
  }

  tick(dt) {
    if (!this.running) return;
    this.time += dt;
    const u = this.mat.uniforms;
    u.uTime.value = this.time;
    const f = THREE.MathUtils.clamp((this.time - FILL_START) / FILL_DUR, 0, 1);
    u.uFill.value = f * f * (3 - 2 * f);
    if (this.time >= PAINT_TOTAL) {
      this.running = false;
      this.done = true;
      u.uFill.value = 1;
    }
  }

  get progress() { return THREE.MathUtils.clamp(this.time / PAINT_TOTAL, 0, 1); }


  headUV() {
    let idx = -1;
    for (let i = 0; i < N; i++) {
      const [, , , , st, du] = STROKES[i];
      if (this.time >= st && this.time < st + du) idx = i;
    }
    if (idx < 0) return null;
    const [x0, y0, x1, y1, st, du, , wob] = STROKES[idx];
    let pr = (this.time - st) / du;
    pr = 1 - Math.pow(1 - pr, 2.2);
    const head = Math.min(pr * 1.08, 1);
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L;
    const c = Math.sin(head * 3.6 + idx * 1.7) * wob;
    const x = x0 + dx * head + nx * c;
    const y = y0 + dy * head + ny * c;
    return { u: x / ASPECT, v: y };
  }
}
