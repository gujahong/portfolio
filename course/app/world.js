import * as THREE from 'three';
import { COUNTER_TOP } from 'app/places.js';
const GRID_FN =  `
float gridLine(vec2 p, float size, float thick) {
  vec2 q = p / size;
  vec2 g = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), vec2(1e-4));
  float l = min(g.x, g.y) / thick;
  return 1.0 - min(l, 1.0);
}`;
const lin = (hex) => new THREE.Color(hex);
function makeFloor(colors) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uFloor: { value: lin(colors.floor) },
      uMinor: { value: lin(colors.minor) },
      uMajor: { value: lin(colors.major) },
      uBg: { value: lin(colors.horizon) },
      uAxisX: { value: lin('#d9534f') },
      uAxisZ: { value: lin('#4a78d8') },
      uOrigin: { value: new THREE.Vector2(-1.6, -2.5) },
    },
    vertexShader:  `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader:  `
      uniform vec3 uFloor, uMinor, uMajor, uBg, uAxisX, uAxisZ;
      uniform vec2 uOrigin;
      varying vec3 vW;
      ${GRID_FN}
      void main() {
        vec2 p = vW.xz - uOrigin;
        vec3 col = uFloor;
        col = mix(col, uMinor, gridLine(p, 0.5, 1.0) * 0.6);
        col = mix(col, uMajor, gridLine(p, 5.0, 1.4) * 0.85);
        float ax = 1.0 - min(abs(p.y) / max(fwidth(p.y), 1e-4) / 1.8, 1.0);
        float az = 1.0 - min(abs(p.x) / max(fwidth(p.x), 1e-4) / 1.8, 1.0);
        col = mix(col, uAxisX, ax);
        col = mix(col, uAxisZ, az);
        float d = length(vW.xz - cameraPosition.xz);
        col = mix(col, uBg, smoothstep(5.0, 55.0, d));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.01;
  return mesh;
}
function makeSky(colors) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: lin(colors.top) },
      uHorizon: { value: lin(colors.horizon) },
    },
    vertexShader:  `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader:  `
      uniform vec3 uTop, uHorizon;
      varying vec3 vW;
      void main() {
        float h = normalize(vW - cameraPosition).y;
        vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.55, h));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), mat);
  mesh.renderOrder = -1;
  return mesh;
}
let gridTex = null;
function getGridTexture(renderer) {
  if (gridTex) return gridTex;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#c7cacf';
  g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(120,126,134,0.55)';
  for (let i = 0; i < 4; i++) {
    g.fillRect(i * (S / 4), 0, 2, S);
    g.fillRect(0, i * (S / 4), S, 2);
  }
  g.fillStyle = 'rgba(100,106,114,0.95)';
  g.fillRect(0, 0, 4, S);
  g.fillRect(0, 0, S, 4);
  gridTex = new THREE.CanvasTexture(c);
  gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return gridTex;
}
function boxWithMeterUV(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const faceSize = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * faceSize[f][0], uv.getY(k) * faceSize[f][1]);
    }
  }
  return geo;
}
export function buildWorld(renderer) {
  const colors = {
    top: '#9aa0a8',
    horizon: '#c4c8cd',
    floor: '#b3b7bd',
    minor: '#9da2a9',
    major: '#878c94',
  };
  const root = new THREE.Group();
  root.name = 'engine_world';
  const sky = makeSky(colors);
  root.add(sky);
  const floor = makeFloor(colors);
  root.add(floor);
  const shadowCatcher = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.ShadowMaterial({ opacity: 0.22 }),
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.set(0, -0.005, -0.5);
  shadowCatcher.receiveShadow = true;
  root.add(shadowCatcher);
  const proto = new THREE.MeshStandardMaterial({ map: getGridTexture(renderer), roughness: 0.9, metalness: 0 });
  const counter = new THREE.Group();
  counter.name = 'engine_counter';
  const base = new THREE.Mesh(boxWithMeterUV(3.6, COUNTER_TOP - 0.05, 0.75), proto);
  base.position.set(0, (COUNTER_TOP - 0.05) / 2, 0.05);
  const slab = new THREE.Mesh(boxWithMeterUV(3.7, 0.05, 0.86), proto);
  slab.position.set(0, COUNTER_TOP - 0.025, 0.08);
  for (const m of [base, slab]) { m.castShadow = true; m.receiveShadow = true; counter.add(m); }
  root.add(counter);
  const cube = new THREE.Mesh(boxWithMeterUV(1, 1, 1), proto);
  cube.position.set(2.1, 0.5, -4.2);
  cube.rotation.y = 0.5;
  const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.0, 8, 24), proto);
  capsule.position.set(-2.6, 0.9, -6.0);
  for (const m of [cube, capsule]) { m.castShadow = true; m.receiveShadow = true; root.add(m); }
  return {
    root,
    counter,
    shadowCatcher,
    setExtras(v) { cube.visible = v; capsule.visible = v; },
    update(_t, camera) {
      sky.position.copy(camera.position);
    },
  };
}
