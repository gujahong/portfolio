import * as THREE from 'three';
import { COUNTER_TOP } from 'app/places.js';
import { whiteVertexColors } from 'app/assets.js';
const FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const C = {
  cream: '#fbf6ea', frame: '#d8c3a0', ink: '#3b2f2a', ink2: '#5c4d42', fade: '#8a7765', dots: '#c4ae8d', dotsFade: '#e4d9c8',
  orn: '#e3d3b8', green: '#2b2723', greenDark: '#1d1a17', gold: '#e2c48a', red: '#c4493a',
};
const CW = 768;
const S = CW / 464;
const PAPER_W = 0.16;
const LEAN = -0.12;
const CELL_NAMES = { wood_dark: 'oak_deep', spot_cream: 'spot_cream', chalk_green: 'terracotta', ink: 'ink', brass: 'gilt' };
const CELL_FALLBACK = { wood_dark: 0, spot_cream: 13, chalk_green: 20, ink: 21, brass: 22 };
let CELL = { ...CELL_FALLBACK };
function useCells(cells) {
  CELL = Object.fromEntries(Object.entries(CELL_NAMES).map(([k, name]) => [k, cells && cells[name] != null ? cells[name] : CELL_FALLBACK[k]]));
}
const cellUV = (i) => [((i % 8) + 0.5) / 8, (Math.floor(i / 8) + 0.5) / 8];
function paintUV(geo, cell) {
  const [u, v] = cellUV(cell);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  uv.needsUpdate = true;
  return whiteVertexColors(geo);
}
function roundedBox(w, h, d, r, cell, seg = 3) {
  const N = seg * 2 + 1;
  const g = new THREE.BoxGeometry(1, 1, 1, N, N, N).toNonIndexed();
  const pos = g.attributes.position.array;
  const nrm = g.attributes.normal.array;
  const half = 0.5 / N;
  r = Math.min(r, w / 2, h / 2, d / 2);
  const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    n.set(x - Math.sign(x) * half, y - Math.sign(y) * half, z - Math.sign(z) * half).normalize();
    pos[i] = bx * Math.sign(x) + n.x * r;
    pos[i + 1] = by * Math.sign(y) + n.y * r;
    pos[i + 2] = bz * Math.sign(z) + n.z * r;
    nrm[i] = n.x;
    nrm[i + 1] = n.y;
    nrm[i + 2] = n.z;
  }
  return paintUV(g, cell);
}
const cyl = (r, h, cell, segs = 18) => paintUV(new THREE.CylinderGeometry(r, r, h, segs), cell);
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function dotLine(ctx, x0, x1, y, d, color) {
  ctx.fillStyle = color;
  for (let x = x0 + d / 2; x <= x1 - d / 2; x += d * 2) {
    ctx.beginPath();
    ctx.arc(x, y, d / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}
function spacedText(ctx, text, cx, y, spacing) {
  const chars = [...text];
  const ws = chars.map((ch) => ctx.measureText(ch).width);
  let x = cx - (ws.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)) / 2;
  ctx.textAlign = 'left';
  chars.forEach((ch, i) => { ctx.fillText(ch, x, y); x += ws[i] + spacing; });
}
function layout(data) {
  const L = { stops: [], stopIndex: {} };
  let y = 28 * S;
  L.ribTop = y; y += 71 * S; L.ribBot = y;
  y += 14 * S; L.subMid = y + 13.5 * S; y += 27 * S;
  L.stopIndex.head = L.stops.push(y + 6 * S) - 1;
  y += 10 * S;
  L.rows = data.items.map((it) => {
    const row = { ...it, mid: y + 21 * S };
    y += 42 * S;
    row.subs = (it.parts || []).map((p) => { const s = { ...p, mid: y + 15 * S }; y += 30 * S; return s; });
    L.stops.push(y + 4 * S);
    return row;
  });
  y += 16 * S; L.ornMid = y + 13.5 * S; y += 27 * S + 8 * S;
  L.tlTop = y; L.tlMid = y + 14.5 * S; y += 29 * S;
  L.tnTop = y; y += 73 * S; L.tnBot = y;
  L.stopIndex.total = L.stops.push(y + 6 * S) - 1;
  const totalStop = y + 6 * S;
  y += 6 * S; L.noteMid = y + 10.5 * S; y += 21 * S;
  L.stops.push(y + 6 * S);
  const liftAt = totalStop + 70 * S;
  L.contact = !!(data.contact || data.contactTitle);
  if (L.contact) {
    y += 22 * S; L.ctRule = y; y += 3 * S + 14 * S;
    L.ctTitleMid = y + 14 * S; y += 28 * S + 4 * S;
    L.ctValMid = y + 16 * S; y += 32 * S;
  }
  y += 62 * S;
  L.H = Math.ceil(y);
  L.stopIndex.lift = L.stops.push(Math.min(liftAt, L.H - 4 * S)) - 1;
  L.stopIndex.end = L.stops.push(L.H) - 1;
  return L;
}
function drawPaper(ctx, W, H, data, L) {
  ctx.clearRect(0, 0, W, H);
  const R = 18 * S, sc = 13 * S;
  ctx.fillStyle = C.cream;
  roundRectPath(ctx, 0, 0, W, H + R, R);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  for (let k = -12; k <= 12; k++) {
    const cx = W / 2 + k * 2 * sc;
    ctx.moveTo(cx + sc, H);
    ctx.arc(cx, H, sc, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = C.frame;
  ctx.lineWidth = 3 * S;
  const ins = 12.5 * S;
  roundRectPath(ctx, ins, ins, W - ins * 2, H - ins - 24 * S, 6 * S);
  ctx.stroke();
  const rx = 28 * S, rw = W - 56 * S, rh = L.ribBot - L.ribTop;
  ctx.fillStyle = C.greenDark;
  roundRectPath(ctx, rx, L.ribTop, rw, rh, 12 * S);
  ctx.fill();
  ctx.fillStyle = C.green;
  roundRectPath(ctx, rx, L.ribTop, rw, rh - 4 * S, 12 * S);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.textBaseline = 'middle';
  const ribMid = L.ribTop + (rh - 4 * S) / 2 + 2 * S;
  ctx.font = `700 ${38 * S}px ${FONT}`;
  spacedText(ctx, data.title, W / 2, ribMid, 8 * S);
  ctx.font = `700 ${20 * S}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('✦', rx + 34 * S, ribMid);
  ctx.fillText('✦', rx + rw - 34 * S, ribMid);
  ctx.fillStyle = C.ink2;
  ctx.font = `700 ${20 * S}px ${FONT}`;
  ctx.fillText(data.sub, W / 2, L.subMid);
  const x0 = 40 * S, x1 = W - 40 * S;
  for (const row of L.rows) {
    const ink = row.eaten ? C.ink : C.fade;
    const ink2 = row.eaten ? C.ink2 : C.fade;
    const dots = row.eaten ? C.dots : C.dotsFade;
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = `700 ${26 * S}px ${FONT}`;
    ctx.fillText(row.name, x0, row.mid);
    const nameW = ctx.measureText(row.name).width;
    let val, valW;
    ctx.textAlign = 'right';
    if (row.text) {
      val = row.text;
      ctx.font = `700 ${24 * S}px ${FONT}`;
      ctx.fillStyle = ink;
    } else if (row.count != null) {
      val = row.count.toLocaleString('ko-KR') + (row.unit || '');
      ctx.font = `700 ${26 * S}px ${FONT}`;
      ctx.fillStyle = ink;
    } else {
      val = data.making;
      ctx.font = `400 ${22 * S}px ${FONT}`;
      ctx.fillStyle = ink2;
    }
    ctx.fillText(val, x1, row.mid);
    valW = ctx.measureText(val).width;
    dotLine(ctx, x0 + nameW + 10 * S, x1 - valW - 10 * S, row.mid + 7 * S, 3 * S, dots);
    for (const sub of row.subs) {
      ctx.font = `400 ${20 * S}px ${FONT}`;
      ctx.fillStyle = ink2;
      ctx.textAlign = 'left';
      ctx.fillText(sub.name, x0 + 22 * S, sub.mid);
      const sw = ctx.measureText(sub.name).width;
      const sv = sub.count.toLocaleString('ko-KR');
      ctx.textAlign = 'right';
      ctx.fillText(sv, x1, sub.mid);
      const svw = ctx.measureText(sv).width;
      dotLine(ctx, x0 + 22 * S + sw + 10 * S, x1 - svw - 10 * S, sub.mid + 5 * S, 2 * S, dots);
    }
  }
  ctx.fillStyle = C.orn;
  ctx.fillRect(x0, L.ornMid - 1.5 * S, W / 2 - 22 * S - x0, 3 * S);
  ctx.fillRect(W / 2 + 22 * S, L.ornMid - 1.5 * S, x1 - W / 2 - 22 * S, 3 * S);
  ctx.fillStyle = C.dots;
  ctx.textAlign = 'center';
  ctx.font = `400 ${20 * S}px ${FONT}`;
  ctx.fillText('✦', W / 2, L.ornMid);
  ctx.textAlign = 'left';
  ctx.fillStyle = C.ink;
  ctx.font = `600 ${22 * S}px ${FONT}`;
  ctx.fillText(data.totalLabel, x0, L.tlMid);
  ctx.fillStyle = C.ink;
  ctx.font = `600 ${16 * S}px ${FONT}`;
  ctx.fillText(data.note, x0, L.noteMid);
  if (!L.contact) return;
  dotLine(ctx, x0, x1, L.ctRule + 1.5 * S, 3 * S, C.dots);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.ink2;
  ctx.font = `400 ${21 * S}px ${FONT}`;
  ctx.fillText(data.contactTitle, W / 2, L.ctTitleMid);
  ctx.fillStyle = C.ink;
  ctx.font = `700 ${24 * S}px ${FONT}`;
  ctx.fillText(data.contact, W / 2, L.ctValMid);
}
function drawSeal(ctx, N, lines) {
  const k = N / 124;
  ctx.clearRect(0, 0, N, N);
  ctx.strokeStyle = C.red;
  ctx.fillStyle = C.red;
  ctx.lineWidth = 6 * k;
  ctx.beginPath();
  ctx.arc(N / 2, N / 2, N / 2 - 3 * k - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.arc(N / 2, N / 2, N / 2 - 12 * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `700 ${29 * k}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lh = 29 * 1.12 * k;
  lines.forEach((t, i) => ctx.fillText(t, N / 2, N / 2 + (i - (lines.length - 1) / 2) * lh + 1 * k));
  ctx.globalCompositeOperation = 'destination-out';
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1100; i++) {
    const x = rnd() * N, y = rnd() * N;
    ctx.globalAlpha = 0.3 + rnd() * 0.7;
    ctx.beginPath();
    ctx.arc(x, y, (0.5 + rnd() * 1.5) * k * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
function paperMaterial(tex, clip, transparent) {
  const m = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.9, metalness: 0,
    emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32,
    clippingPlanes: [clip],
  });
  if (transparent) { m.transparent = true; m.depthWrite = false; } else { m.alphaTest = 0.5; }
  return m;
}
const smooth = (k) => k * k * (3 - 2 * k);
export function createPrinter({ parent, assets, data, spot, sfx, reduceMotion }) {
  const group = new THREE.Group();
  group.name = 'receipt_printer';
  const rest = parent.worldToLocal(new THREE.Vector3(spot.x, COUNTER_TOP, spot.z));
  group.position.copy(rest);
  group.rotation.y = spot.yaw || 0;
  group.visible = false;
  parent.add(group);
  useCells(assets.cells);
  const mat = assets.roomMat;
  const owned = [];
  const part = (geo, x, y, z, into = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    into.add(m);
    owned.push(geo);
    return m;
  };
  const FOOT = 0.01, BASE = 0.018, BW = 0.205, BH = 0.085, BD = 0.145;
  const TOP = FOOT + BASE + BH;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(cyl(0.012, FOOT, CELL.brass, 12), sx * 0.08, FOOT / 2, sz * 0.05);
  part(roundedBox(0.215, BASE, 0.155, 0.008, CELL.brass), 0, FOOT + BASE / 2, 0);
  part(roundedBox(BW, BH, BD, 0.024, CELL.chalk_green), 0, FOOT + BASE + BH / 2, 0);
  part(roundedBox(0.16, 0.011, 0.006, 0.003, CELL.brass), 0, FOOT + BASE + 0.021, BD / 2 + 0.0005);
  const slotZ = 0.026;
  part(roundedBox(0.182, 0.012, 0.016, 0.005, CELL.ink), 0, TOP - 0.004, slotZ);
  const paperRoll = part(cyl(0.03, 0.168, CELL.spot_cream, 22), 0, TOP - 0.004, -0.036);
  paperRoll.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) {
    const cap = part(cyl(0.034, 0.008, CELL.brass, 22), sx * 0.088, TOP - 0.004, -0.036);
    cap.rotation.z = Math.PI / 2;
  }
  const crank = new THREE.Group();
  crank.position.set(BW / 2 + 0.004, FOOT + BASE + BH * 0.52, 0.005);
  group.add(crank);
  const disk = part(cyl(0.021, 0.008, CELL.brass, 18), 0, 0, 0, crank);
  disk.rotation.z = Math.PI / 2;
  part(roundedBox(0.006, 0.03, 0.008, 0.0025, CELL.brass), 0.006, 0.012, 0, crank);
  part(paintUV(new THREE.SphereGeometry(0.0085, 14, 10), CELL.wood_dark), 0.012, 0.026, 0, crank);
  const lampMat = new THREE.MeshBasicMaterial({ color: '#6e5a3c' });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 14, 10), lampMat);
  lamp.position.set(0.068, FOOT + BASE + BH * 0.6, BD / 2 + 0.001);
  lamp.scale.z = 0.6;
  group.add(lamp);
  owned.push(lamp.geometry, lampMat);
  const ring = part(cyl(0.0125, 0.004, CELL.brass, 16), 0.068, FOOT + BASE + BH * 0.6, BD / 2 - 0.001);
  ring.rotation.x = Math.PI / 2;
  const L = layout(data);
  const H = L.H;
  const PX = PAPER_W / CW;
  const PH = H * PX;
  const clip = new THREE.Plane();
  const { canvas, ctx, tex } = assets.makeCanvas(CW, H);
  tex.flipY = true;
  drawPaper(ctx, CW, H, data, L);
  tex.needsUpdate = true;
  const paperMat = paperMaterial(tex, clip, false);
  const paperGroup = new THREE.Group();
  paperGroup.position.set(0, TOP + 0.001, slotZ);
  paperGroup.rotation.x = LEAN;
  group.add(paperGroup);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(PAPER_W, PH), paperMat);
  paper.visible = false;
  paperGroup.add(paper);
  owned.push(paper.geometry, paperMat, tex);
  const local = (px, py) => [(px / CW - 0.5) * PAPER_W, (0.5 - py / H) * PH];
  const NW = Math.round(CW - 80 * S), NH = Math.round(L.tnBot - L.tnTop);
  const num = assets.makeCanvas(NW, NH);
  num.tex.flipY = true;
  const numMat = paperMaterial(num.tex, clip, true);
  const numPlane = new THREE.Mesh(new THREE.PlaneGeometry(NW * PX, NH * PX), numMat);
  numPlane.position.set(...local(40 * S + NW / 2, L.tnTop + NH / 2), 0.0006);
  paper.add(numPlane);
  owned.push(numPlane.geometry, numMat, num.tex);
  function drawNumber(n) {
    const g = num.ctx;
    g.clearRect(0, 0, NW, NH);
    if (n != null) {
      g.fillStyle = C.ink;
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
      g.font = `700 ${66 * S}px ${FONT}`;
      const txt = n.toLocaleString('ko-KR');
      const base = NH * 0.8;
      g.fillText(txt, 0, base);
      const w = g.measureText(txt).width;
      g.font = `700 ${28 * S}px ${FONT}`;
      g.fillText(data.unit, w + 5 * S, base);
    }
    num.tex.needsUpdate = true;
  }
  drawNumber(null);
  const SN = 256;
  const sealC = assets.makeCanvas(SN, SN);
  sealC.tex.flipY = true;
  drawSeal(sealC.ctx, SN, data.seal);
  sealC.tex.needsUpdate = true;
  const sealMat = paperMaterial(sealC.tex, clip, true);
  sealMat.opacity = 0;
  const SEAL = 124 * S * PX;
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(SEAL, SEAL), sealMat);
  seal.position.set(...local(CW - 34 * S - 62 * S, (L.tlTop + L.tnBot) / 2), 0.0012);
  seal.rotation.z = THREE.MathUtils.degToRad(12);
  seal.visible = false;
  paper.add(seal);
  owned.push(seal.geometry, sealMat, sealC.tex);
  let time = 0;
  let out = 0;
  let nextStop = 0;
  let queue = [];
  let seg = null;
  let gap = 0;
  let printDone = null;
  let lampMode = 'idle';
  let drop = null;
  let roll = null;
  let stamp = null;
  let jolt = -1;
  const q = new THREE.Quaternion();
  const n = new THREE.Vector3();
  const p = new THREE.Vector3();
  const pan = THREE.MathUtils.clamp(spot.x / 1.5, -0.7, 0.7);
  function updateClip() {
    paperGroup.updateWorldMatrix(true, false);
    paperGroup.getWorldQuaternion(q);
    n.set(0, 1, 0).applyQuaternion(q);
    paperGroup.getWorldPosition(p);
    clip.setFromNormalAndCoplanarPoint(n, p);
  }
  return {
    group,
    paperFrame() {
      group.updateWorldMatrix(true, true);
      const center = new THREE.Vector3(0, PH / 2, 0).applyMatrix4(paperGroup.matrixWorld);
      paperGroup.getWorldQuaternion(q);
      return {
        center,
        normal: new THREE.Vector3(0, 0, 1).applyQuaternion(q),
        right: new THREE.Vector3(1, 0, 0).applyQuaternion(q),
        height: PH,
        width: PAPER_W,
      };
    },
    worldPos() { return group.getWorldPosition(new THREE.Vector3()); },
    totalWorldPos(out = new THREE.Vector3()) {
      group.updateWorldMatrix(true, true);
      return out.setFromMatrixPosition(numPlane.matrixWorld);
    },
    drop() {
      group.visible = true;
      return new Promise((r) => { drop = { t: 0, r, landed: false }; });
    },
    printTo(name) {
      const target = typeof name === 'number' ? name : L.stopIndex[name];
      const segs = [];
      let from = out;
      for (let i = nextStop; i <= target; i++) {
        const to = L.stops[i];
        segs.push({ from, to, dur: THREE.MathUtils.clamp(0.1 + (to - from) / 1500, 0.12, 0.45) });
        from = to;
      }
      nextStop = Math.max(nextStop, target + 1);
      if (reduceMotion() && segs.length) segs.splice(0, segs.length, { from: segs[0].from, to: from, dur: 0.5 });
      paper.visible = true;
      lampMode = 'print';
      return new Promise((r) => {
        if (!segs.length) { r(); return; }
        queue = segs;
        printDone = r;
      });
    },
    rollTotal(dur) {
      return new Promise((r) => { roll = { t: 0, dur, r, last: -1, tick: 0 }; });
    },
    stamp(onImpact) {
      seal.visible = true;
      return new Promise((r) => { stamp = { t: 0, r, onImpact, hit: false }; });
    },
    update(dt) {
      time += dt;
      if (drop) {
        drop.t += dt;
        const FALL = 0.32, HIGH = 0.5;
        if (drop.t < FALL) {
          const k = drop.t / FALL;
          group.position.y = rest.y + HIGH * (1 - k * k);
          const st = 1 + 0.5 * 0.16 * Math.max(0, (k - 0.55) / 0.45);
          group.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
        } else {
          group.position.y = rest.y;
          if (!drop.landed) { drop.landed = true; sfx.thud(0.35, pan); }
          const u = drop.t - FALL;
          const s = reduceMotion() ? 0 : 0.16 * Math.exp(-u / 0.07) * Math.cos(u * 26);
          const sy = 1 - s, sxz = 1 / Math.sqrt(Math.max(0.5, sy));
          group.scale.set(sxz, sy, sxz);
          if (u > 0.3) { group.scale.set(1, 1, 1); const r = drop.r; drop = null; r(); }
        }
      }
      if (gap > 0) gap -= dt;
      if (!seg && queue.length && gap <= 0) {
        seg = queue.shift();
        seg.t = 0;
        sfx.printer(seg.dur, pan);
      }
      if (seg) {
        seg.t += dt;
        const k = Math.min(seg.t / seg.dur, 1);
        out = seg.from + (seg.to - seg.from) * smooth(k);
        crank.rotation.x -= dt * 16;
        if (k >= 1) { seg = null; gap = 0.07; }
      }
      if (printDone && !seg && !queue.length && gap <= 0) {
        const r = printDone;
        printDone = null;
        lampMode = nextStop >= L.stops.length ? 'on' : 'idle';
        r();
      }
      paper.position.y = out * PX - PH / 2;
      if (roll) {
        roll.t += dt;
        const k = Math.min(roll.t / roll.dur, 1);
        const v = Math.round(data.total * (1 - Math.pow(1 - k, 3)));
        roll.tick -= dt;
        if (v !== roll.last) {
          roll.last = v;
          drawNumber(v);
          if (roll.tick <= 0) { sfx.rollTick(); roll.tick = 0.06; }
        }
        if (k >= 1) { drawNumber(data.total); const r = roll.r; roll = null; r(); }
      }
      if (stamp) {
        stamp.t += dt;
        const FALL = reduceMotion() ? 0.2 : 0.14, HOLD = 0.05;
        if (stamp.t < FALL) {
          const k = stamp.t / FALL;
          seal.scale.setScalar(reduceMotion() ? 1 : 1.6 - 0.6 * k * k);
          sealMat.opacity = Math.min(1, k * 2) * 0.92;
        } else {
          if (!stamp.hit) {
            stamp.hit = true;
            seal.scale.setScalar(1);
            sealMat.opacity = 0.92;
            sfx.stamp(pan);
            if (!reduceMotion()) jolt = 0;
            if (stamp.onImpact) stamp.onImpact();
          }
          const u = stamp.t - FALL - HOLD;
          if (u > 0 && !reduceMotion()) seal.scale.setScalar(1 + 0.025 * (1 - Math.exp(-u / 0.06)));
          if (stamp.t > FALL + 0.4) { const r = stamp.r; stamp = null; r(); }
        }
      }
      let lean = LEAN;
      if (jolt >= 0) {
        jolt += dt;
        lean -= 0.05 * Math.exp(-jolt / 0.12) * Math.cos(jolt * 28);
        if (jolt > 0.6) jolt = -1;
      }
      paperGroup.rotation.x = lean;
      const lit = lampMode === 'on' || (lampMode === 'print' && (time * 7) % 1 < 0.5);
      lampMat.color.set(lit ? '#ffd27a' : '#6e5a3c');
      updateClip();
    },
    remove() {
      group.parent && group.parent.remove(group);
      for (const o of owned) o.dispose && o.dispose();
    },
  };
}
