import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const SET = {
  key: 'fine',
  dir: 'assets/fine',
  place: 'restaurant',
  files: ['clawd', 'codex', 'props', 'restaurant', 'service'],
  vertexAO: true,
};
export const embedUrl = (p) => (window.__EMBED && window.__EMBED[p]) || p;
function paletteTex(tex) {
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
function whiteTexture() {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
export function whiteVertexColors(geo) {
  if (geo.getAttribute('color')) return geo;
  const n = geo.getAttribute('position').count;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return geo;
}
export async function loadAssets(renderer, onProgress) {
  const loader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  let done = 0;
  const total = SET.files.length + 2;
  const step = (x) => { done += 1; if (onProgress) onProgress(done / total); return x; };
  const [gltfs, clayTex, manifest] = await Promise.all([
    Promise.all(SET.files.map((f) => loader.loadAsync(embedUrl(`${SET.dir}/${f}.glb`)).then(step))),
    texLoader.loadAsync(embedUrl(`${SET.dir}/palette_clay.png`)).then((t) => step(paletteTex(t))),
    (window.__EMBED_MANIFEST ? Promise.resolve(window.__EMBED_MANIFEST) : fetch('assets/manifest.json').then((r) => r.json())).then(step),
  ]);
  const byName = Object.fromEntries(SET.files.map((f, i) => [f, gltfs[i]]));
  let colorTex = null;
  let emitTex = null;
  byName[SET.place].scene.traverse((o) => {
    if (o.isMesh && o.material.name === 'palette' && !colorTex) {
      colorTex = paletteTex(o.material.map);
      emitTex = paletteTex(o.material.emissiveMap);
    }
  });
  const roomMat = new THREE.MeshStandardMaterial({
    name: 'room_palette',
    map: clayTex,
    emissiveMap: emitTex,
    emissive: 0xffffff,
    emissiveIntensity: 0,
    roughness: 0.85,
    metalness: 0,
    vertexColors: SET.vertexAO,
  });
  const charMat = new THREE.MeshStandardMaterial({
    name: 'char_palette',
    map: colorTex,
    emissiveMap: emitTex,
    emissive: 0xffffff,
    emissiveIntensity: 1,
    roughness: 0.8,
    metalness: 0,
    vertexColors: SET.vertexAO,
  });
  roomMat.userData.role = 'room';
  charMat.userData.role = 'char';
  const white = whiteTexture();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const dyn = [];
  function makeCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAniso);
    return { canvas, ctx: canvas.getContext('2d'), tex };
  }
  function dynMaterial(canvasTex, clayHex, lit = true) {
    const mat = lit
      ? new THREE.MeshStandardMaterial({ map: canvasTex, roughness: 0.9, metalness: 0 })
      : new THREE.MeshBasicMaterial({ map: canvasTex, toneMapped: false });
    mat.userData.colorMap = canvasTex;
    mat.userData.clay = new THREE.Color(clayHex);
    dyn.push(mat);
    return mat;
  }
  let lookMode = 'clay';
  function setLook(mode) {
    lookMode = mode;
    const clay = mode === 'clay';
    roomMat.map = clay ? clayTex : colorTex;
    roomMat.emissiveIntensity = clay ? 0 : 1;
    for (const m of dyn) {
      m.map = clay ? white : m.userData.colorMap;
      if (clay) m.color.copy(m.userData.clay);
      else m.color.setRGB(1, 1, 1);
    }
  }
  function adopt(root, mat) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.material && o.material.name === 'palette') o.material = mat;
    });
  }
  adopt(byName.clawd.scene, charMat);
  adopt(byName.codex.scene, charMat);
  for (const f of SET.files) if (f !== 'clawd' && f !== 'codex') adopt(byName[f].scene, roomMat);
  let tris = 0;
  for (const g of gltfs) {
    g.scene.traverse((o) => {
      if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    });
  }
  const setInfo = manifest[`${SET.key}_set`] || {};
  const cellList = (setInfo.palette && setInfo.palette.cells) || [];
  const cells = Object.fromEntries(cellList.map((c) => [c.name, c.index]));
  const placeInfo = manifest.files[`${SET.key}/${SET.place}.glb`] || {};
  return {
    set: SET.key,
    clawd: byName.clawd.scene,
    codex: byName.codex.scene,
    props: byName.props.scene,
    place: byName[SET.place].scene,
    service: byName.service.scene,
    dropOrder: placeInfo.drop_order || [],
    roomMat,
    charMat,
    sets: {},
    colorTex,
    clayTex,
    emitTex,
    cells,
    cellList,
    info: setInfo,
    makeCanvas,
    dynMaterial,
    setLook,
    get look() { return lookMode; },
    triangles: Math.round(tris),
  };
}
