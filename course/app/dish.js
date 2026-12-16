import * as THREE from 'three';
const FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
export const embedUrl = (p) => (window.__EMBED && window.__EMBED[p]) || p;
export function loadImages(paths) {
  return Promise.all(paths.map((p) => new Promise((res) => {
    const img = new Image();
    img.onload = () => res([p, img]);
    img.onerror = () => { console.warn('그림을 못 불러왔어요', p); res([p, null]); };
    img.src = embedUrl(p);
  }))).then((pairs) => Object.fromEntries(pairs));
}
const PW = 0.74;
const PH = PW / 1.6;
const BORDER = 0.035;
const DEPTH = 0.03;
const CEIL = 2.75;
const easeInQuad = (k) => k * k;
const CW = 1024, CH = 640, CM = 22, CIW = CW - CM * 2, CIH = Math.round(CIW / (16 / 9));
function drawPicture(ctx, img, title) {
  const W = CW, H = CH, m = CM, iw = CIW, ih = CIH;
  ctx.fillStyle = '#f2ede3';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(m, m, iw, ih);
  if (img) ctx.drawImage(img, m, m, iw, ih);
  ctx.fillStyle = '#2b2622';
  ctx.font = `800 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, W / 2, m + ih + (H - m - ih) / 2 + 1);
}
export function createFrames({ parent, list, images, centerX, z = -1.4, restY = 1.6, gap = 0.9, onLand }) {
  const wood = new THREE.MeshStandardMaterial({ color: '#2d2a28', roughness: 0.65, metalness: 0.05, flatShading: true });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#45484e', roughness: 0.5, metalness: 0.5 });
  const geos = [];
  const mats = [wood, wireMat];
  const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); geos.push(g); return g; };
  const wireGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 1, 6);
  geos.push(wireGeo);
  const items = list.map((F, i) => {
    const g = new THREE.Group();
    g.name = `dish_frame_${F.key}`;
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 640;
    drawPicture(canvas.getContext('2d'), images[F.image], F.title);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const picMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    mats.push(picMat);
    const pg = new THREE.PlaneGeometry(PW, PH);
    geos.push(pg);
    const pic = new THREE.Mesh(pg, picMat);
    pic.position.z = DEPTH * 0.5 + 0.001;
    g.add(pic);
    let vid = null;
    if (F.video) {
      const el = document.createElement('video');
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';
      el.src = embedUrl(F.video);
      const vtex = new THREE.VideoTexture(el);
      vtex.colorSpace = THREE.SRGBColorSpace;
      const vmat = new THREE.MeshBasicMaterial({ map: vtex, toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
      mats.push(vmat);
      const s = PW / CW;
      const vg = new THREE.PlaneGeometry(CIW * s, CIH * s);
      geos.push(vg);
      const vm = new THREE.Mesh(vg, vmat);
      vm.position.set(0, (CH / 2 - (CM + CIH / 2)) * s, pic.position.z + 0.003);
      vm.visible = false;
      g.add(vm);
      vid = { el, mat: vmat, mesh: vm, on: false };
    }
    const parts = [
      [box(PW + BORDER * 2, BORDER, DEPTH), 0, PH / 2 + BORDER / 2],
      [box(PW + BORDER * 2, BORDER, DEPTH), 0, -PH / 2 - BORDER / 2],
      [box(BORDER, PH, DEPTH), -PW / 2 - BORDER / 2, 0],
      [box(BORDER, PH, DEPTH), PW / 2 + BORDER / 2, 0],
      [box(PW, PH, DEPTH * 0.6), 0, 0],
    ];
    for (const [geo, x, y] of parts) {
      const m = new THREE.Mesh(geo, wood);
      m.position.set(x, y, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    const wires = [-1, 1].map((s) => {
      const w = new THREE.Mesh(wireGeo, wireMat);
      w.position.x = s * PW * 0.32;
      g.add(w);
      return w;
    });
    g.position.set(centerX + (i - (list.length - 1) / 2) * gap, restY, z);
    g.visible = false;
    parent.add(g);
    return { g, picMat, wires, vid, t: null, landed: false, dim: 1, dimTo: 1 };
  });
  const DROP_H = 1.5;
  const FALL = 0.38;
  const LIFT = 0.45;
  function pose(it) {
    const T = it.t;
    let y = restY;
    let rz = 0;
    if (T < FALL) {
      y = restY + DROP_H * (1 - easeInQuad(T / FALL));
    } else {
      if (!it.landed) { it.landed = true; if (onLand) onLand(it.g); }
      const u = T - FALL;
      y = restY + Math.exp(-u / 0.09) * Math.cos(u * 34) * -0.04;
      rz = Math.exp(-u / 0.5) * Math.sin(u * 9) * 0.05;
    }
    if (it.up !== null && it.up !== undefined) y += DROP_H * easeInQuad(Math.min(it.up / LIFT, 1));
    it.g.position.y = y;
    it.g.rotation.z = rz;
    const top = PH / 2 + BORDER;
    const len = Math.max(0.01, CEIL - (y + top));
    for (const w of it.wires) { w.scale.y = len; w.position.y = top + len / 2; }
  }
  return {
    drop(i, delay = 0) {
      const it = items[i];
      it.t = -delay;
      it.landed = false;
    },
    focus(i) { items.forEach((it, j) => { it.dimTo = i < 0 || i === j ? 1 : 0.45; }); },
    play(i) {
      items.forEach((it, j) => {
        if (!it.vid) return;
        const v = it.vid;
        v.on = i === 'all' || i === j;
        if (v.on) {
          v.mesh.visible = true;
          const p = v.el.play();
          if (p && p.catch) p.catch((e) => console.warn('영상을 못 틀었어요', e));
        } else {
          v.el.pause();
        }
      });
    },
    hasVideo(i) { return !!(items[i] && items[i].vid); },
    screenRect(i, camera, w, h) {
      const it = items[i];
      if (!it) return null;
      const s = PW / CW;
      const cy = (CH / 2 - (CM + CIH / 2)) * s;
      const hw = (CIW * s) / 2, hh = (CIH * s) / 2;
      it.g.updateWorldMatrix(true, false);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of [[-hw, cy - hh], [hw, cy - hh], [-hw, cy + hh], [hw, cy + hh]]) {
        const p = new THREE.Vector3(x, y, DEPTH * 0.5).applyMatrix4(it.g.matrixWorld).project(camera);
        const sx = (p.x * 0.5 + 0.5) * w, sy = (-p.y * 0.5 + 0.5) * h;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
      return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
    },
    videoReady(i) { const v = items[i] && items[i].vid; return !!v && v.el.readyState >= 2 && v.mat.opacity > 0.98; },
    update(dt) {
      for (const it of items) {
        if (it.t === null) continue;
        it.t += dt;
        if (it.up !== null && it.up !== undefined) it.up += dt;
        if (it.t < 0) continue;
        it.g.visible = true;
        pose(it);
        it.dim += (it.dimTo - it.dim) * (1 - Math.exp(-dt * 8));
        it.picMat.color.setScalar(it.dim);
        if (it.vid) {
          const v = it.vid;
          const want = v.on && v.el.readyState >= 2 ? 1 : 0;
          v.mat.opacity += (want - v.mat.opacity) * (1 - Math.exp(-dt * 12));
          if (Math.abs(want - v.mat.opacity) < 0.01) v.mat.opacity = want;
          v.mesh.visible = v.mat.opacity > 0.001;
          v.mat.color.setScalar(it.dim);
        }
      }
    },
    lift() {
      items.forEach((it) => { it.up = 0; });
      return new Promise((res) => setTimeout(res, LIFT * 1000 + 50));
    },
    get busy() { return items.some((it) => it.t !== null && it.t < FALL + 0.5); },
    get center() { return new THREE.Vector3(centerX, restY, z); },
    pos(i) { return items[i].g.getWorldPosition(new THREE.Vector3()); },
    remove() {
      for (const it of items) {
        parent.remove(it.g);
        if (it.vid) { it.vid.el.pause(); it.vid.el.removeAttribute('src'); it.vid.el.load(); }
      }
      for (const g of geos) g.dispose();
      for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); }
    },
  };
}
