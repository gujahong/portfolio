import * as THREE from 'three';
const FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const BOARD_LOOK = {
  paper: { bg: '#f4eee4', dust: false, title: '#1d1a17', rule: '#c8553d', text: '#1d1a17', dim: '#a39a8f',
    hi: '#c8553d', hiBg: 'rgba(200,85,61,0.10)', tag: '#8a8178', done: '#c8553d', dots: 'rgba(29,26,23,0.28)', glow: 0, frame: '#d8c3a0' },
  chalk: { bg: '#2e4639', dust: true, title: '#f3cf73', rule: 'rgba(243,240,230,0.55)', text: '#f3f0e6', dim: 'rgba(243,240,230,0.55)',
    hi: '#f3cf73', hiBg: 'rgba(243,207,115,0.16)', tag: '#f3cf73', done: '#9fd39a', dots: 'rgba(243,240,230,0.35)', glow: 0 },
  neon: { bg: '#0d0b1a', dust: false, title: '#27e8ff', rule: 'rgba(255,47,168,0.8)', text: '#ffd7f0', dim: 'rgba(255,215,240,0.5)',
    hi: '#ff5fbf', hiBg: 'rgba(255,47,168,0.18)', tag: '#ffb347', done: '#7aff5a', dots: 'rgba(155,92,255,0.6)', glow: 14 },
};
export function createMenuBoard(placeRoot, assets, title, look = 'paper') {
  const face = placeRoot.getObjectByName('menu_board_face');
  const { canvas, ctx, tex } = assets.makeCanvas(1024, 768);
  const C = BOARD_LOOK[look] || BOARD_LOOK.chalk;
  const mat = assets.dynMaterial(tex, '#77797c', look !== 'neon');
  face.material = mat;
  face.castShadow = false;
  let items = [];
  let hover = null;
  const W = canvas.width, H = canvas.height;
  const dust = [];
  for (let i = 0; i < 420; i++) dust.push([Math.random() * W, Math.random() * H, Math.random() * 2 + 0.5, Math.random() * 0.06]);
  function draw() {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    if (C.frame) {
      ctx.strokeStyle = C.frame;
      ctx.lineWidth = 6;
      ctx.strokeRect(34, 34, W - 68, H - 68);
    }
    if (C.dust) {
      for (const [x, y, r, a] of dust) {
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fillRect(x, y, r, r);
      }
    }
    ctx.shadowBlur = C.glow;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = C.title;
    ctx.shadowColor = C.title;
    ctx.font = `800 84px ${FONT}`;
    ctx.fillText(title, W / 2, 100);
    ctx.fillStyle = C.rule;
    ctx.shadowColor = C.rule;
    ctx.fillRect(150, 162, W - 300, 4);
    const top = 236;
    const gap = (H - top - 40) / Math.max(items.length, 1);
    items.forEach((it, i) => {
      const y = top + gap * i;
      const on = hover === it.key;
      if (on) {
        ctx.fillStyle = C.hiBg;
        ctx.fillRect(70, y - gap * 0.42, W - 140, gap * 0.84);
      }
      ctx.textAlign = 'left';
      ctx.font = `700 60px ${FONT}`;
      ctx.fillStyle = on ? C.hi : (it.done ? C.dim : C.text);
      ctx.shadowColor = ctx.fillStyle;
      ctx.fillText(`${on ? '▶ ' : ''}${it.name}`, 110, y);
      const nameW = ctx.measureText(`${on ? '▶ ' : ''}${it.name}`).width;
      ctx.textAlign = 'right';
      ctx.font = `700 44px ${FONT}`;
      const tag = it.done ? '✓' : (it.tag || '');
      ctx.fillStyle = it.done ? C.done : C.tag;
      ctx.shadowColor = ctx.fillStyle;
      ctx.fillText(tag, W - 110, y + 2);
      const tagW = tag ? ctx.measureText(tag).width + 24 : 0;
      ctx.fillStyle = C.dots;
      ctx.shadowBlur = 0;
      for (let x = 110 + nameW + 24; x < W - 110 - tagW; x += 18) ctx.fillRect(x, y + 14, 6, 4);
      ctx.shadowBlur = C.glow;
    });
    ctx.shadowBlur = 0;
    tex.needsUpdate = true;
  }
  return {
    setItems(list) { items = list.map((x) => ({ ...x })); draw(); },
    setHover(key) { if (hover !== key) { hover = key; draw(); } },
    markDone(key) { const it = items.find((x) => x.key === key); if (it && !it.done) { it.done = true; draw(); } },
    get node() { return face; },
  };
}
export const FLIP_END = -5.585;
function drawPage(ctx, W, H, date) {
  ctx.fillStyle = '#fbf6ea';
  ctx.fillRect(0, 0, W, H);
  if (!date) return;
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const wd = date.getDay();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7a6a5e';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(`${y}년 ${m}월`, W / 2, 56);
  ctx.fillStyle = wd === 0 ? '#c4493a' : '#3b2f2a';
  ctx.font = `900 196px ${FONT}`;
  ctx.fillText(String(d), W / 2, H * 0.56);
  ctx.fillStyle = wd === 0 ? '#c4493a' : '#7a6a5e';
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(`${WEEK[wd]}요일`, W / 2, H - 40);
}
export function createCalendar(placeRoot, assets) {
  const cal = placeRoot.getObjectByName('calendar');
  const pages = [];
  for (let i = 1; i <= 6; i++) pages.push(cal.getObjectByName(`calendar_page_0${i}`));
  const W = 512, H = 366;
  function faceMeshOf(page) {
    let found = null;
    page.traverse((o) => { if (o.isMesh && o.material && o.material.name !== 'room_palette') found = o; });
    return found;
  }
  function makeSheet(page) {
    const { canvas, ctx, tex } = assets.makeCanvas(W, H);
    const mat = assets.dynMaterial(tex, '#d0d2d8');
    const mesh = faceMeshOf(page);
    mesh.material = mat;
    let current = undefined;
    return {
      page,
      set(date) {
        const key = date ? date.toDateString() : 'blank';
        if (key === current) return;
        current = key;
        drawPage(ctx, W, H, date);
        tex.needsUpdate = true;
      },
    };
  }
  const front = makeSheet(pages[1]);
  for (let i = 2; i < 6; i++) makeSheet(pages[i]).set(null);
  const backMat = new THREE.MeshStandardMaterial({
    color: '#efe6d2', roughness: 0.9, metalness: 0, emissive: '#efe6d2', emissiveIntensity: 0.7,
  });
  const fliers = [];
  const first = makeSheet(pages[0]);
  fliers.push({ sheet: first, t: -1, dur: 0.5 });
  for (let i = 0; i < 7; i++) {
    const clone = pages[0].clone(true);
    cal.add(clone);
    fliers.push({ sheet: makeSheet(clone), t: -1, dur: 0.5 });
  }
  for (const f of fliers) {
    f.sheet.page.visible = false;
    f.sheet.page.traverse((o) => { if (o.isMesh && o.material && o.material.name === 'room_palette') o.material = backMat; });
  }
  let shown = null;
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  return {
    show(date) {
      shown = date;
      front.set(date);
    },
    flip(next, dur = 0.5) {
      let f = fliers.find((x) => x.t < 0);
      if (!f) {
        f = fliers.reduce((a, b) => (a.t > b.t ? a : b));
      }
      f.sheet.set(shown);
      f.sheet.page.rotation.x = 0;
      f.sheet.page.visible = true;
      f.t = 0;
      f.dur = dur;
      shown = next;
      front.set(next);
    },
    update(dt) {
      for (const f of fliers) {
        if (f.t < 0) continue;
        f.t += dt;
        const k = Math.min(f.t / f.dur, 1);
        f.sheet.page.rotation.x = FLIP_END * ease(k);
        if (k >= 1) {
          f.t = -1;
          f.sheet.page.visible = false;
        }
      }
    },
    get busy() { return fliers.some((f) => f.t >= 0); },
    get node() { return cal; },
  };
}
