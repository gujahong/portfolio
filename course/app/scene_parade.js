import { A, sleep, clamp, lerp, easeOut, rnd, pick, make, img, shake } from 'app/stagekit.js';
export const images = ['cheek_panic', 'cheek_smug', 'cheek_oops', 'cheek_head', 'cheek_ear', 'cheek_smile', 'cheek_lips', 'cheek_wince', 'cheek_wail', 'cheek_charm', 'cheek_body', 'cheek_tear', 'cheek_puller', 'cheek_mob', 'cheek_street', 'parade_dumpling', 'parade_leek', 'parade_egg', 'parade_chili', 'parade_mushroom', 'parade_toast', 'parade_octopus', 'parade_pudding'];
const PD = {
  W: 1600, H: 900,
  shout: '찾았다! 배고픈 손님이다!!!',
  kinds: ['dumpling', 'leek', 'egg', 'chili', 'mushroom', 'toast', 'octopus', 'pudding'],
  wide: { dumpling: 1.05, leek: 0.8, egg: 1.34, chili: 0.9, mushroom: 0.96, toast: 1.23, octopus: 1.13, pudding: 1.08 },
  cry: { dumpling: '뿌에엥!', leek: '돌격이다 파!', egg: '여왕님 나가신다!', chili: '메롱!', mushroom: '…쿨쿨', toast: '멍!', octopus: '배달 늦었어요!', pudding: '말랑말랑!' },
  chef: { clawd: { x: 536, y: 907, k: 0.645, hat: [455, 110, 190] }, codex: { x: 1096, y: 932, k: 0.625, hat: [735, 60, 120] } },
  shots: { one: [772, 1], push: [752, 1.035], caught: [884, 1.06], wild: [838, 0.9] },
  room: {
    x: 537, y: 160, k: 0.42, neck: [500, 1120], cheeks: [[215, 959, -1], [802, 960, 1]], tears: [[300, 806], [724, 806]], reach: [760, 400], grab: 215,
    head: [-10, -10, 1044, 1210], ear: [8, 776, 210, 228], flush: [372, 700, 276, 184],
    calm: { eye: ['cheek_smile', 351, 777, 190, 90, 1036], lips: ['cheek_lips', 438, 816, 164, 62] },
    ouch: { eye: ['cheek_wince', 348, 773, 152, 134, 1026], lips: ['cheek_wail', 394, 838, 234, 152] },
    charm: [246, 526, 176, 236, 0.636, 0.034],
  },
};
const VERT = `attribute vec2 q;uniform vec4 box,mat,hc[4],hd[4];uniform vec2 pos;uniform float bend;varying vec2 v;
void main(){v=q;vec2 p=q*box.xy,s=vec2(0.);
for(int i=0;i<4;i++){vec2 e=p-hc[i].xy,r=hc[i].zw;float d=hd[i].z;
if(d!=0.){float a=max(0.,-e.x*d)/r.x,k=1.-smoothstep(.06,1.,max(0.,-e.y)/r.y),m=(1.-smoothstep(0.,1.,a))*k;
s+=vec2(hd[i].x*m,hd[i].y*(1.-smoothstep(0.,1.,a*1.9))*k-e.y*m*hd[i].w);}
else s+=hd[i].xy*(1.-smoothstep(0.,1.,length(e/r)));}
p+=s;p.x+=bend*box.y*(1.-q.y)*(1.-q.y);p-=box.xy*box.zw;
gl_Position=vec4(mat.xy*p.x+mat.zw*p.y+pos,0.,1.);}`;
const FRAG = 'precision mediump float;varying vec2 v;uniform sampler2D pic;uniform vec2 ink;uniform float soft;void main(){vec4 c=texture2D(pic,v,soft);gl_FragColor=vec4(c.rgb*ink.x,c.a)*ink.y;}';
const step = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
function dragged(x, y, hold) {
  let dx = 0, dy = 0;
  for (const h of hold) {
    const ey = y - h.y, a = Math.max(0, -(x - h.x) * h.side) / h.rx, k = 1 - step(0.06, 1, Math.max(0, -ey) / h.ry), m = (1 - step(0, 1, a)) * k;
    dx += h.dx * m; dy += h.dy * (1 - step(0, 1, a * 1.9)) * k - ey * m * (h.thin || 0);
  }
  return [x + dx, y + dy];
}
function painter(cv) {
  const opt = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
  const gl = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt), pics = {};
  if (!gl) return flatPainter(cv);
  const two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(pr, 0, 'q'); gl.linkProgram(pr); gl.useProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) console.info('볼 셰이더:', gl.getProgramInfoLog(pr));
  const u = {};
  for (const n of ['box', 'mat', 'pos', 'bend', 'ink', 'soft', 'hc', 'hd']) u[n] = gl.getUniformLocation(pr, n);
  const NX = 34, NY = 46, pts = new Float32Array((NX + 1) * (NY + 1) * 2), idx = new Uint16Array(NX * NY * 6);
  let n = 0;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { pts[n++] = i / NX; pts[n++] = j / NY; }
  n = 0;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx[n++] = a; idx[n++] = b; idx[n++] = a + 1; idx[n++] = a + 1; idx[n++] = b; idx[n++] = b + 1; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const hc = new Float32Array(16), hd = new Float32Array(16);
  return {
    put(name, src) {
      const tx = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (two) gl.generateMipmap(gl.TEXTURE_2D);
      pics[name] = tx;
    },
    begin() { gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    draw(o) {
      const tx = pics[o.pic];
      if (!tx) return;
      const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), sx = o.sx === undefined ? 1 : o.sx, sy = o.sy === undefined ? 1 : o.sy;
      hc.fill(1); hd.fill(0);
      (o.hold || []).forEach((h, i) => { hc.set([h.x, h.y, h.rx, h.ry], i * 4); hd.set([h.dx, h.dy, h.side || 0, h.thin || 0], i * 4); });
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniform4f(u.box, o.w, o.h, o.ax === undefined ? 0.5 : o.ax, o.ay === undefined ? 1 : o.ay);
      gl.uniform4f(u.mat, c * sx / 800, -s * sx / 450, -s * sy / 800, -c * sy / 450);
      gl.uniform2f(u.pos, o.x / 800 - 1, 1 - o.y / 450);
      gl.uniform1f(u.bend, o.bend || 0);
      gl.uniform2f(u.ink, o.lum === undefined ? 1 : o.lum, o.alpha === undefined ? 1 : o.alpha);
      gl.uniform1f(u.soft, (two ? -0.4 : 0) + (o.soft || 0));
      gl.uniform4fv(u.hc, hc); gl.uniform4fv(u.hd, hd);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    },
    drop() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
function flatPainter(cv) {
  const g = cv.getContext('2d'), pics = {}, dark = {};
  return {
    put(name, src) { pics[name] = src; },
    begin() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); },
    draw(o) {
      let src = pics[o.pic];
      if (!src) return;
      const lum = o.lum === undefined ? 1 : Math.round(o.lum * 4) / 4;
      if (lum < 1) {
        const key = `${o.pic}${lum}`;
        if (!dark[key]) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const d = c.getContext('2d'); d.drawImage(src, 0, 0); d.globalCompositeOperation = 'source-atop'; d.fillStyle = `rgba(0,0,0,${1 - lum})`; d.fillRect(0, 0, c.width, c.height); dark[key] = c; }
        src = dark[key];
      }
      const z = cv.width / PD.W, c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), sx = o.sx === undefined ? 1 : o.sx, sy = o.sy === undefined ? 1 : o.sy;
      const hold = (o.hold || []).filter((h) => h.side), [l] = dragged(0, o.h * 0.79, hold), [r, b] = dragged(o.w, o.h * 0.79, hold);
      g.setTransform(z * c * sx, z * s * sx, -z * s * sy, z * c * sy, z * o.x, z * o.y);
      g.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
      g.drawImage(src, l - o.w * (o.ax === undefined ? 0.5 : o.ax), (b - o.h * 0.79) * 0.4 - o.h * (o.ay === undefined ? 1 : o.ay), r - l, o.h);
      g.globalAlpha = 1;
    },
    drop() {},
  };
}
function spring(s, to, w, z, dt) {
  const n = dt > 0.018 ? 3 : 1, h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (-(s.x - to) * w * w - 2 * z * w * s.v) * h; s.x += s.v * h; }
  return s.x;
}
const spr = (x = 0) => ({ x, v: 0 });
export function paradeScene(c) {
  const { stage, root, sfx } = c;
  const calm = c.reduce();
  make('div', '', root, '<svg width="0" height="0" style="position:absolute"><filter id="pd-round" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="1"/><feComponentTransfer><feFuncA type="linear" slope="4" intercept="-1.5"/></feComponentTransfer></filter></svg>');
  const blurEl = root.querySelector('feGaussianBlur');
  const street = make('div', 'pd-street', root);
  const sky = img('cheek_street', '', street);
  const room = make('div', 'pd-room', root, ROOM_HTML);
  const cv = make('canvas', 'pd-cv', root);
  const bar = make('div', 'pd-bar', root, BAR_HTML);
  const fast = make('div', 'pd-fast', root, '<i></i>'.repeat(7));
  const mob = make('div', 'pd-mob', root);
  const mobPic = img('cheek_mob', '', mob);
  const cloud = make('div', 'pd-cloud', mob, CLOUD_HTML);
  const shoutEl = cloud.querySelector('p');
  const fx = make('div', 'pd-fx', root);
  const load = make('div', 'pd-load', root, LOAD_HTML);
  img('cheek_smug', '', load.querySelector('.who'));
  const fill = make('div', 'pd-fill', root);
  const paint = painter(cv);
  let gone = false, rushed = false, mode = '', time = 0, frame = 0;
  const naps = new Set(), jobs = new Set();
  const nap = (ms) => new Promise((r) => { if (gone || rushed) { r(); return; } const o = { r }; o.id = setTimeout(() => { naps.delete(o); r(); }, ms); naps.add(o); });
  const wake = () => { for (const o of [...naps]) { clearTimeout(o.id); o.r(); } naps.clear(); };
  const later = (ms, fn) => { const id = setTimeout(() => { jobs.delete(id); if (!gone && root.isConnected) fn(); }, ms); jobs.add(id); };
  const line = (n) => { for (const k of [1, 2, 3]) stage.classList.toggle(`pd-l${k}`, k === n); };
  const hush = (on) => stage.classList.toggle('pd-hush', on);
  const play = (name, vol, rate = 1, pan = 0) => sfx.sample(name, { vol, rate, pan });
  async function cover() { fill.className = 'pd-fill in'; sfx.swish(0.3, -0.2); await nap(calm ? 160 : 250); }
  async function open() { fill.className = 'pd-fill out'; sfx.swish(0.3, 0.3); await nap(calm ? 160 : 260); }
  const GLPICS = images.filter((n) => n !== 'cheek_mob' && n !== 'cheek_street');
  let chefsUp = null;
  const chefsReady = new Promise((r) => { chefsUp = r; });
  async function loadPics() {
    for (const [name, size, paintIt] of [['dot', 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,226,150,1)'); r.addColorStop(0.35, 'rgba(255,170,70,.8)'); r.addColorStop(1, 'rgba(255,110,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }],
      ['puff', 64, (g) => { const r = g.createRadialGradient(32, 32, 6, 32, 32, 31); r.addColorStop(0, 'rgba(236,200,160,.85)'); r.addColorStop(0.7, 'rgba(214,160,120,.6)'); r.addColorStop(1, 'rgba(190,130,96,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }],
      ['flush', 192, (g) => {
        g.save(); g.scale(1, 0.667); const r = g.createRadialGradient(96, 96, 8, 96, 96, 94); r.addColorStop(0, 'rgba(255,92,80,.72)'); r.addColorStop(0.55, 'rgba(255,98,82,.42)'); r.addColorStop(1, 'rgba(255,110,84,0)'); g.fillStyle = r; g.fillRect(0, 0, 192, 192); g.restore();
        g.strokeStyle = 'rgba(232,66,58,.62)'; g.lineWidth = 4.2; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(38 + i * 20, 82 - (i % 2) * 5); g.lineTo(66 + i * 20, 44 - (i % 2) * 5); g.stroke(); }
      }]]) {
      const k = document.createElement('canvas'); k.width = size; k.height = name === 'flush' ? 128 : size; paintIt(k.getContext('2d')); paint.put(name, k);
    }
    for (const n of GLPICS) {
      const i = new Image();
      i.src = A(n);
      try { await i.decode(); if (gone) break; paint.put(n, i); } catch (e) { console.info('그림을 못 열었어요:', n); }
      if (n === 'cheek_oops') chefsUp();
    }
    chefsUp();
  }
  const cam = { x: spr(PD.shots.one[0]), z: spr(PD.shots.one[1]) };
  let shot = 'one', speaker = 'clawd', caught = false, wild = false, pokes = 0;
  const chefs = {};
  for (const k of ['clawd', 'codex']) chefs[k] = { lum: k === 'clawd' ? 1 : 0.48, sq: spr(), talk: 0, ...PD.chef[k] };
  const runs = [], puffs = [], embers = [];
  for (let i = 0; i < 26; i++) embers.push({ x: rnd(0, 1600), y: rnd(0, 900), v: rnd(26, 80), s: rnd(4, 11), p: rnd(0, 6.3), near: i % 5 === 0 });
  const sx = (x) => 800 + (x - cam.x.x) * cam.z.x, sy = (y) => 900 + (y - 900) * cam.z.x;
  const hatOf = (o) => [sx(o.x + (o.hat[0] - 512) * o.k), sy(o.y - 1520 * o.k + o.hat[1] * o.k), o.hat[2] * o.k * cam.z.x];
  function runner(o) {
    const kind = o.kind || pick(PD.kinds);
    const m = { kind, x: 0, y: 860, vx: 500, size: 220, lum: 1, hop: rnd(0, 3), hopV: rnd(9, 12.5), hopH: rnd(16, 34), sq: spr(), rot: 0, vr: 0, air: 0, vy: 0, ...o };
    runs.push(m);
    return m;
  }
  let runIn = 0, fallIn = 0, shadeIn = 0, turn = 0, wildT = 0;
  const din = (name, vol, rate, pan) => play(name, vol * clamp(1.5 - wildT / 8, 0.3, 1), rate, pan);
  const LANES = [{ y: 806, size: 178, v: 400, lum: 0.5, back: true }, { y: 868, size: 212, v: 520, lum: 0.92 }, { y: 934, size: 264, v: 640, lum: 1 }];
  function stampede(dt) {
    const slow = calm ? 0.5 : 1;
    runIn -= dt; fallIn -= dt; shadeIn -= dt; wildT += dt;
    if (runIn < 0 && runs.length < 17) {
      const l = LANES[turn % 3], dir = (turn + Math.floor(turn / 3)) % 2 ? -1 : 1;
      runner({ ...l, lane: turn % 3, kind: PD.kinds[(turn * 3 + 1) % PD.kinds.length], x: dir > 0 ? -190 : 1790, vx: dir * l.v * rnd(0.86, 1.2) * slow, y: l.y + rnd(-8, 8), size: l.size * rnd(0.92, 1.1) });
      if (turn % 3 === 0) din(pick(['bounce', 'squeak', 'boing']), 0.16, rnd(1.1, 1.8), -dir * 0.7);
      turn++;
      runIn = (calm ? 0.85 : 0.3) * rnd(0.7, 1.3);
    }
    if (calm) return;
    if (fallIn < 0) {
      const onto = pick(['clawd', 'codex', '']), h = onto ? hatOf(chefs[onto]) : [rnd(120, 1480), 0, 0];
      runner({ x: h[0] + rnd(-0.5, 0.5) * h[2], y: rnd(866, 930), air: 1100, vy: 0, vx: rnd(-40, 40), size: rnd(150, 190), falling: true, onto, vr: rnd(-3, 3), front: true });
      if (turn % 2) din('whistle', 0.13, rnd(1.2, 1.6));
      fallIn = rnd(1.0, 1.9);
    }
    if (shadeIn < 0) {
      const dir = pick([-1, 1]);
      runner({ kind: pick(['leek', 'octopus', 'toast', 'egg', 'chili']), shade: true, x: dir > 0 ? -380 : 1980, vx: dir * rnd(1500, 2100), y: rnd(1040, 1100), size: rnd(420, 540), lum: 0, hopH: 46, hopV: 15 });
      shadeIn = rnd(2.6, 4.6);
    }
  }
  function puff(x, y, n, s) { for (let i = 0; i < n && puffs.length < 34; i++) puffs.push({ x: x + rnd(-24, 24), y: y + rnd(-8, 6), vx: rnd(-70, 70), vy: rnd(-70, -14), s: s * rnd(0.6, 1.1), t: 0, life: rnd(0.35, 0.65) }); }
  function poke(m) {
    m.sq.v = 16; m.vy = -760; m.air = Math.max(m.air, 2); m.vr = rnd(-9, 9);
    play(pick(['boing', 'squeak', 'bounce']), 0.45, rnd(0.95, 1.5), m.x / 800 - 1);
    const s = make('span', 'pd-cry', fx);
    s.textContent = PD.cry[m.kind] || '뽁!';
    s.style.left = `${clamp(m.x / 16, 9, 88)}%`;
    s.style.top = `${clamp((m.y - m.air - m.size) / 9, 42, 84)}%`;
    later(1000, () => s.remove());
  }
  function chef(o, t, dt) {
    const z = cam.z.x, w = 1024 * o.k * z, orange = o === chefs.clawd, me = speaker === (orange ? 'clawd' : 'codex');
    const shiver = calm ? 0 : 1, beat = t * (orange ? 2.5 : 1.9);
    o.lum += ((me ? 1 : 0.48) - o.lum) * (1 - Math.exp(-dt * 16));
    o.talk = Math.max(0, o.talk - dt * 5);
    const q = o.sq.x, p = (x, y, r, dx, dy) => ({ x: x * o.k * z, y: y * o.k * z, rx: r * o.k * z, ry: r * o.k * z, dx: dx * o.k * z, dy: dy * o.k * z });
    const s1 = Math.sin(t * 19) * shiver, s2 = Math.sin(t * 19 + 2.2) * shiver;
    const hold = orange
      ? [p(95, 1060, 250, s1 * 8, -20 - s1 * 34), p(900, 1010, 250, -s2 * 8, -16 - s2 * 34), p(430, 190, 420, Math.sin(beat * 1.4) * 16, o.talk * -10)]
      : caught
        ? [p(330, 1080, 260, Math.sin(t * 7) * 8 * shiver, Math.sin(t * 5.3) * 10 * shiver), p(880, 960, 220, Math.sin(t * 13) * 12 * shiver, Math.sin(t * 13 + 1) * 7 * shiver), p(720, 170, 300, Math.sin(beat) * 12, o.talk * -10)]
        : [p(700, 170, 330, Math.sin(beat * 1.2) * 18, o.talk * -10), p(500, 1300, 330, Math.sin(beat * 1.2 + 1) * 8, 0)];
    paint.draw({
      pic: orange ? 'cheek_panic' : caught ? 'cheek_oops' : 'cheek_smug',
      x: sx(o.x) + (orange && me ? Math.sin(t * 47) * 1.6 * shiver : 0), y: sy(o.y) + Math.max(0, -q) * -10, w, h: 1520 * o.k * z, lum: o.lum,
      rot: (Math.sin(beat * 0.8) * (orange ? 0.006 : 0.012) + o.talk * 0.004 * Math.sin(t * 22)), bend: Math.sin(beat * 0.8 + 0.6) * 0.008,
      sx: 1 + q * 0.05 - Math.sin(beat) * 0.004, sy: 1 - q * 0.075 + Math.sin(beat) * 0.008 + o.talk * 0.012, hold,
    });
  }
  function drawStreet(t, dt) {
    const [tx, tz] = PD.shots[shot === 'one' && time > 2 ? 'push' : shot];
    const lazy = shot === 'one';
    if (calm) { cam.x.x = tx; cam.z.x = shot === 'wild' ? tz : 1; } else { spring(cam.x, tx, lazy ? 0.8 : 6.5, 1, dt); spring(cam.z, tz, lazy ? 0.8 : 5.5, 1, dt); }
    sky.style.transform = `translate3d(${(-(cam.x.x - 800) * 0.022).toFixed(2)}%, ${((cam.z.x - 1) * 5).toFixed(2)}%, 0) scale(${(1.14 + (cam.z.x - 1) * 0.5).toFixed(4)})`;
    for (const k in chefs) spring(chefs[k].sq, 0, 21, 0.17, dt);
    if (wild) stampede(dt);
    const ember = (e) => { e.y -= e.v * dt; e.x += Math.sin(t * 0.9 + e.p) * 22 * dt + 10 * dt; if (e.y < -20) { e.y = 920; e.x = rnd(0, 1600); } paint.draw({ pic: 'dot', x: e.x, y: e.y, w: e.s, h: e.s, ay: 0.5, alpha: 0.45 + 0.4 * Math.sin(t * 3 + e.p) }); };
    for (const e of embers) if (!e.near) ember(e);
    for (const m of runs) if (m.back) drawRun(m);
    const order = speaker === 'clawd' ? ['codex', 'clawd'] : ['clawd', 'codex'];
    for (const k of order) chef(chefs[k], t, dt);
    for (const p of puffs) { const k = p.t / p.life; paint.draw({ pic: 'puff', x: p.x, y: p.y, w: p.s * (0.7 + k), h: p.s * (0.7 + k), ay: 0.5, alpha: (1 - k) * 0.8 }); }
    for (const pass of [1, 2]) for (const m of runs) if (!m.back && !m.shade && !m.front && m.lane === pass) drawRun(m);
    for (const m of runs) if (m.front) drawRun(m);
    for (const e of embers) if (e.near) ember(e);
    for (const m of runs) if (m.shade) drawRun(m);
    moveRuns(dt);
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > p.life) puffs.splice(i, 1); }
  }
  function drawRun(m) {
    const dir = m.vx < 0 ? -1 : 1, up = m.air > 0 ? m.air : Math.abs(Math.sin(m.hop)) * m.hopH, flat = m.air > 0 ? 0 : clamp(1 - up / 9) * 0.1, q = m.sq.x * 0.09 + flat;
    paint.draw({ pic: `parade_${m.kind}`, x: m.x, y: m.y - up, w: m.size * PD.wide[m.kind], h: m.size, ay: 0.97, rot: m.rot + Math.sin(m.hop) * 0.11, sx: dir * (1 + q), sy: 1 - q, lum: m.lum, soft: m.shade ? 1.6 : 0 });
  }
  function moveRuns(dt) {
    for (let i = runs.length - 1; i >= 0; i--) {
      const m = runs[i];
      m.x += m.vx * dt; m.hop += m.hopV * dt; spring(m.sq, 0, 20, 0.2, dt);
      if (m.air > 0) {
        const before = m.y - m.air;
        m.vy += 2500 * dt; m.air -= m.vy * dt; m.rot += (m.vr || 0) * dt;
        if (m.onto && m.vy > 0) {
          const [hx, hy, hw] = hatOf(chefs[m.onto]);
          if (before < hy && m.y - m.air >= hy && Math.abs(m.x - hx) < hw) {
            m.air = m.y - hy; m.vy = -rnd(620, 820); m.vx = (m.x < 800 ? 1 : -1) * rnd(170, 330) * (Math.random() < 0.3 ? -1 : 1); m.vr = rnd(-7, 7); m.sq.v = 18; chefs[m.onto].sq.v = 15; m.onto = '';
            din('boing', 0.3, rnd(1, 1.4), hx / 800 - 1);
          }
        }
        if (m.air <= 0) {
          puff(m.x, m.y, 3, 90);
          din('bounce', 0.2, rnd(0.9, 1.5), m.x / 800 - 1);
          if (m.vy > 900) { m.vy *= -0.36; m.air = 1; m.sq.v = 20; m.vr *= 0.4; } else { m.air = 0; m.vy = 0; m.rot = 0; m.vr = 0; m.hop = 0; m.sq.v = 12; if (Math.abs(m.vx) < 260) m.vx = (m.vx < 0 ? -1 : 1) * rnd(360, 560); }
        }
      } else { m.rot *= 1 - Math.min(1, dt * 8); if (Math.sin(m.hop) * Math.sin(m.hop - m.hopV * dt) < 0 && !m.shade && Math.random() < 0.45) puff(m.x - Math.sign(m.vx) * m.size * 0.3, m.y - 4, 1, 56); }
      if (m.x < -420 || m.x > 2020) runs.splice(i, 1);
    }
  }
  const R = PD.room;
  const pulls = R.cheeks.map(([x, y, side]) => ({ x, y, side, dx: spr(), dy: spr(), by: null, tx: 0, ty: 0, far: 0, squeak: 0 }));
  const head = { rot: spr(), lift: spr(), ouch: 0, since: 99, a: 0, y: 0 }, swing = { ...spr(), px: 0, pv: 0 };
  const drops = [];
  let idle = 0, autoN = 0, auto = null, pulled = false;
  const holds = () => pulls.map((p) => ({ x: p.x, y: p.y, rx: R.reach[0], ry: R.reach[1], dx: p.dx.x, dy: p.dy.x, side: p.side, thin: clamp(p.dx.x * p.side / 620) * 0.24 }));
  function toRoom(x, y) { const a = head.a, dx = (x - R.neck[0]) * R.k, dy = (y - R.neck[1]) * R.k; return [R.x + R.neck[0] * R.k + dx * Math.cos(a) - dy * Math.sin(a), R.y + R.neck[1] * R.k + head.y + dx * Math.sin(a) + dy * Math.cos(a)]; }
  const rubber = (v, m) => Math.sign(v) * m * (1 - Math.exp(-Math.abs(v) / m));
  function tap(x, y, big) {
    const e = make('div', `pd-tap${big ? ' big' : ''}`, fx);
    e.style.left = `${x / 16}%`; e.style.top = `${y / 9}%`;
    for (let i = 0; i < (big ? 10 : 6); i++) { const a = rnd(0, 6.28), d = rnd(3.4, 6.4) * (big ? 1.4 : 1); make('i', '', e).style.cssText = `--x:${(Math.cos(a) * d).toFixed(2)}cqw;--y:${(Math.sin(a) * d).toFixed(2)}cqw;--r:${rnd(-200, 200).toFixed(0)}deg;--s:${rnd(0.6, 1.3).toFixed(2)}`; }
    later(560, () => e.remove());
  }
  function grab(p, by) {
    p.by = by; p.far = 0; p.squeak = 0; head.since = 0;
    if (!head.ouch) head.lift.v -= 90;
    head.ouch = 1;
  }
  function stretch(p, dx, dy) {
    p.tx = dx * p.side > 0 ? rubber(dx, 660) : rubber(dx, 150);
    p.ty = rubber(dy, 330);
    const far = Math.hypot(p.tx, p.ty);
    if (Math.abs(far - p.squeak) > 95) { play('squeak', p.by === 'auto' && autoN > 3 ? 0.09 : 0.2, 0.75 + far / 560, p.side * 0.3); p.squeak = far; }
    p.far = far;
  }
  function letGo(p) {
    if (p.by === null) return;
    const k = clamp(p.far / 420), loud = p.by === 'auto' && autoN > 3 ? 0.45 : 1;
    p.by = null; head.since = 0; idle = 0;
    p.dx.v *= 0.2; p.dy.v *= 0.2;
    head.rot.v += p.side * (1.2 + 2.6 * k); head.lift.v -= 120 + 190 * k;
    play('boing', (0.28 + 0.24 * k) * loud, 1.35 - 0.4 * k, p.side * 0.3);
    if (k > 0.35) { play('bounce', 0.18 * loud, 0.8); for (let i = 0; i < 7; i++) drop(i % 2, k); }
  }
  function drop(side, k) { const [x, y] = toRoom(R.tears[side][0], R.tears[side][1]); drops.push({ x, y, vx: (side ? 1 : -1) * rnd(80, 300) * k, vy: rnd(-460, -180) * k, s: rnd(15, 28), r: rnd(-1, 1), t: 0 }); }
  function startAuto(kind, i = autoN % 2) {
    if (auto || pulls.some((p) => p.by !== null)) return;
    auto = { kind, p: pulls[i], t: 0, step: 0, hx: 0, hy: 0, n: 0 };
    autoN++;
  }
  function stopAuto() { if (auto) { if (auto.p.by === 'auto') letGo(auto.p); auto = null; } }
  function runAuto(t, dt) {
    const a = auto, p = a.p, s = p.side;
    a.t += dt;
    if (a.kind === 'ring') {
      if (!a.step) { a.step = 1; const [x, y] = toRoom(p.x + s * 40, p.y); tap(x, y, true); sfx.pop(); grab(p, 'auto'); }
      if (a.t > 0.2) stretch(p, s * 760 * easeOut((a.t - 0.2) / 0.3), -70 + Math.sin(t * 40) * (calm ? 0 : 7));
      if (a.t > (calm ? 0.8 : 1.05)) { letGo(p); auto = null; }
      return;
    }
    const size = 296, rest = toRoom(p.x + s * 190, p.y + 36);
    if (a.step < 2) {
      const k = clamp(a.t / 0.95);
      a.hx = lerp(s < 0 ? -330 : 1930, rest[0], k); a.hy = rest[1] - Math.abs(Math.sin(k * 9.42)) * 62; a.rot = Math.sin(k * 9.42) * 0.1;
      if (Math.floor(k * 3) !== a.n && k < 1) { a.n = Math.floor(k * 3); play('bounce', 0.16, 1.5, s * 0.6); }
      if (k >= 1) { a.step = 2; a.t = 0; a.n = 0; grab(p, 'auto'); const [x, y] = toRoom(p.x + s * 120, p.y + 10); tap(x, y, true); play('squeak', 0.3, 1.2, s * 0.4); }
    } else if (a.step === 2) {
      const tug = Math.min(3, Math.floor(a.t / 0.42) + 1), k = easeOut((a.t % 0.42) / 0.2), go = a.t > 1.26 ? 3 : tug - 1 + k;
      if (tug !== a.n && a.t < 1.26) { a.n = tug; play('squeak', 0.16, 0.9 + tug * 0.2, s * 0.4); }
      stretch(p, s * (40 + go * 165), go * 14 + (calm ? 0 : Math.sin(t * 46) * 6));
      a.hx = rest[0] + p.dx.x * R.k; a.hy = rest[1] + p.dy.x * R.k; a.rot = -s * (0.05 + go * 0.03) + (calm ? 0 : Math.sin(t * 46) * 0.012);
      if (a.t > 1.85) { a.step = 3; a.t = 0; letGo(p); a.vx = s * 900; a.vy = -560; play('whistle', 0.14, 1.5, s * 0.6); }
    } else { a.hx += a.vx * dt; a.vy += 1500 * dt; a.hy += a.vy * dt; a.rot += s * 13 * dt; if (a.hx < -420 || a.hx > 2020 || a.t > 2) { auto = null; return; } }
    const spin = a.step === 3;
    paint.draw({ pic: 'cheek_puller', x: a.hx + (spin ? s * 120 : 0), y: a.hy + (spin ? 20 : 0), w: size, h: size, ax: spin ? 0.5 : 0.868, ay: spin ? 0.5 : 0.604, rot: a.rot, sx: s < 0 ? 1 : -1 });
  }
  function drawRoom(t, dt) {
    idle += dt; head.since += dt;
    const held = pulls.some((p) => p.by !== null);
    if (!held && !auto && idle > (pulled ? 8 : autoN === 0 ? 0.55 : 5)) { idle = 0; startAuto(autoN === 0 || calm || autoN % 3 === 2 ? 'ring' : 'fairy'); }
    if (head.ouch && !held && head.since > 2.35) { head.ouch = 0; head.lift.v -= 60; sfx.pop(); }
    let lean = 0;
    for (const p of pulls) {
      const on = p.by !== null;
      if (on) { p.dx.x += (p.tx - p.dx.x) * Math.min(1, dt * 26); p.dy.x += (p.ty - p.dy.x) * Math.min(1, dt * 26); p.dx.v = p.dy.v = 0; } else {
        const inward = p.dx.x * p.side < 0 ? 1.9 : 1;
        spring(p.dx, 0, (calm ? 18 : 27) * inward, calm ? 1 : 0.24, dt); spring(p.dy, 0, calm ? 18 : 25, calm ? 1 : 0.2, dt);
      }
      lean -= p.side * clamp(p.dx.x * p.side / 560) * 0.11 * (on ? 1 : 0);
    }
    spring(head.rot, lean, held ? 16 : 13, calm ? 1 : held ? 0.6 : 0.11, dt);
    spring(head.lift, 0, 15, calm ? 1 : 0.15, dt);
    const breath = Math.sin(t * 2.2), hold = holds(), K = R.k, face = head.ouch ? R.ouch : R.calm;
    head.a = head.rot.x + (head.ouch ? 0 : Math.sin(t * 1.1) * 0.011); head.y = head.lift.x - breath * 2.2;
    paint.draw({ pic: 'cheek_body', x: R.x + 500 * K, y: R.y + 1530 * K, w: 800 * K, h: 510 * K, sy: 1 + breath * 0.012 - head.lift.x * 0.0012, sx: 1 - breath * 0.004 + head.lift.x * 0.0008 });
    const part = (pic, [ox, oy, w, h], rubbery, flip) => paint.draw({
      pic, x: R.x + R.neck[0] * K, y: R.y + R.neck[1] * K + head.y, w: w * K, h: h * K, rot: head.a, sx: flip ? -1 : 1, ax: (flip ? ox + w - R.neck[0] : R.neck[0] - ox) / w, ay: (R.neck[1] - oy) / h,
      hold: rubbery ? hold.map((o) => ({ ...o, x: (o.x - ox) * K, y: (o.y - oy) * K, rx: o.rx * K, ry: o.ry * K, dx: o.dx * K, dy: o.dy * K })) : [],
    });
    part('cheek_ear', R.ear); part('cheek_ear', [1022 - R.ear[0] - R.ear[2], R.ear[1], R.ear[2], R.ear[3]], false, true);
    part('cheek_head', R.head, true);
    if (head.ouch) part('flush', R.flush, true);
    part(face.lips[0], face.lips.slice(1), true);
    const [cx, cy] = toRoom(R.charm[0], R.charm[1]), v = dt ? (cx - swing.px) / dt : 0;
    if (swing.px && !calm) swing.v += clamp(v - swing.pv, -500, 500) / 110;
    swing.px = cx; swing.pv = v;
    spring(swing, clamp(-pulls[0].dy.x / 330) * 0.9 + (calm ? 0 : Math.sin(t * 1.7) * 0.03), 10.5, held ? 0.3 : 0.075, dt);
    paint.draw({ pic: 'cheek_charm', x: cx, y: cy, w: R.charm[2] * K, h: R.charm[3] * K, ax: R.charm[4], ay: R.charm[5], rot: clamp(swing.x, -0.9, 0.9) });
    const [pic, ex, ey, ew, eh, both] = face.eye;
    for (const side of [0, 1]) {
      const x0 = side ? both - ex : ex, [x, y] = toRoom(...dragged(x0, ey, hold)), [xa, ya] = dragged(x0 - 50, ey, hold), [xb, yb] = dragged(x0 + 50, ey, hold);
      paint.draw({ pic, x, y, w: ew * K, h: eh * K, ay: 0.5, rot: head.a + Math.atan2(yb - ya, xb - xa) * 0.7, sx: side ? -1 : 1 });
    }
    for (const side of [0, 1]) {
      const p = pulls[side], want = head.ouch && p.by === null ? 1 : 0;
      p.tear = (p.tear || 0) + (want - (p.tear || 0)) * Math.min(1, dt * 12);
      if (p.tear < 0.05) continue;
      const [x, y] = toRoom(...dragged(R.tears[side][0], R.tears[side][1], hold)), j = p.tear * (1.12 + Math.sin(t * 17 + side) * 0.07 * (calm ? 0 : 1));
      paint.draw({ pic: 'cheek_tear', x, y, w: 104 * K, h: 72 * K, ax: 0.93, ay: 0.4, rot: head.a, sx: (side ? -1 : 1) * j, sy: j });
    }
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt; d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > 0.8) { drops.splice(i, 1); continue; } paint.draw({ pic: 'cheek_tear', x: d.x, y: d.y, w: d.s, h: d.s * 0.7, ay: 0.5, rot: Math.atan2(d.vy, d.vx) + 3.14, alpha: clamp((0.8 - d.t) * 4) }); }
    if (auto) runAuto(t, dt);
  }
  function cheekAt(x, y) {
    const hold = holds();
    let best = null, near = R.grab * R.k;
    for (const p of pulls) {
      const [a, b] = dragged(p.x, p.y, hold), [cx, cy] = toRoom(a, b), d = Math.hypot((x - cx) * 0.92, y - cy);
      if (d < near && p.by !== 'hand') { near = d; best = p; }
    }
    return best;
  }
  const where = (e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1600, (e.clientY - r.top) / r.height * 900]; };
  const hands = new Map();
  function onMove(e) {
    const h = hands.get(e.pointerId);
    if (!h) return;
    const [x, y] = where(e), ca = Math.cos(-head.rot.x), sa = Math.sin(-head.rot.x), mx = (x - h.x) / R.k, my = (y - h.y) / R.k;
    stretch(h.p, h.dx + mx * ca - my * sa, h.dy + mx * sa + my * ca);
    if (!pulled && h.p.far > 90) { pulled = true; room.classList.add('done'); }
  }
  function onUp(e) { const h = hands.get(e.pointerId); if (!h) return; hands.delete(e.pointerId); letGo(h.p); if (!hands.size) stage.classList.remove('pd-grab'); }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  room.querySelector('.again').addEventListener('click', () => { if (mode === 'room' && !hands.size) { stopAuto(); idle = 0; startAuto('ring'); } });
  let cw = 0;
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || w === cw) return;
    cw = w;
    const k = Math.min(1920 / w, window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    const px = w * 0.0205;
    blurEl.setAttribute('stdDeviation', (px * 0.026).toFixed(2));
    stage.classList.toggle('pd-soft', px >= 24);
  }
  function show(m) { mode = m; root.dataset.pd = m; if (!m) { paint.begin(); } }
  async function crowd() {
    shoutEl.innerHTML = '<span></span><i></i>';
    const [on, off] = shoutEl.children;
    off.textContent = PD.shout;
    mob.classList.add('on');
    load.classList.remove('on');
    sfx.sample('crash', { vol: 0.3, rate: 0.8 });
    play('fire', 0.2, 0.9);
    await open();
    for (let i = 1; i <= PD.shout.length; i++) {
      if (gone || rushed) break;
      on.textContent = PD.shout.slice(0, i); off.textContent = PD.shout.slice(i);
      if (PD.shout[i - 1].trim()) { for (let k = 0; k < 3; k++) sfx.blip(pick([300, 380, 460, 570, 700, 860])); if (i % 5 === 1) play('squeak', 0.12, rnd(1.2, 1.9), rnd(-0.6, 0.6)); }
      await nap(PD.shout[i - 1] === '!' && PD.shout[i] !== '!' ? 170 : 46);
    }
    on.textContent = PD.shout; off.textContent = '';
    cloud.classList.add('typed');
    await nap(900);
  }
  return {
    async enter() {
      fit();
      await cover();
      stage.classList.add('pd-on');
      load.classList.add('on');
      root.dataset.pd = 'load';
      play('bounce', 0.25, 1.3);
      loadPics();
    },
    async cue(name) {
      if (name === 'wave') {
        line(1);
        await nap(calm ? 700 : 1150);
        await Promise.race([Promise.all([mobPic.decode().catch(() => {}), sky.decode().catch(() => {})]), sleep(rushed ? 200 : 4000)]);
        if (gone) return;
        await crowd();
        await Promise.race([chefsReady, sleep(rushed ? 400 : 6000)]);
        if (gone) return;
        show('street');
        fit();
        mob.classList.remove('on');
        frame = 0; time = 0;
        chefs.clawd.sq.v = 14;
        play('bonk', 0.5, 1.05);
        if (!calm) shake(cv, 0.9, 260);
        await nap(330);
      }
      if (name === 'wave2') {
        line(2);
        if (mode !== 'street') { show('street'); mob.classList.remove('on'); load.classList.remove('on'); fill.className = 'pd-fill out'; }
        caught = true; pokes = 0;
        chefs.codex.sq.v = 17;
        shot = 'caught';
        play('bonk', 0.38, 1.5);
        later(rushed ? 0 : 560, () => {
          if (mode !== 'street') return;
          shot = 'wild'; wild = true; runIn = 0; fallIn = 0.9; shadeIn = 0.1;
          sfx.sample('crash', { vol: 0.4, rate: 1.35 });
          if (calm) return;
          fast.classList.add('on');
          shake(cv, 0.7, 380);
          for (let i = 0; i < 5; i++) { const dir = i % 2 ? -1 : 1, l = LANES[i % 3]; runner({ ...l, lane: i % 3, kind: PD.kinds[(i * 3 + 2) % 8], x: dir > 0 ? -150 - i * 60 : 1750 + i * 60, vx: dir * l.v * 1.35 }); }
          later(1500, () => fast.classList.remove('on'));
        });
      }
      if (name === 'flat') {
        hush(true);
        line(3);
        await cover();
        if (gone) return;
        wild = false; runs.length = puffs.length = 0;
        fast.classList.remove('on');
        show('room');
        fit();
        room.classList.add('on');
        idle = 0;
        hush(false);
        open();
      }
    },
    speak(who) { speaker = who; },
    onChar(who) {
      if (mode === 'street' && chefs[who]) chefs[who].talk = 1;
      else if (mode === 'room' && !head.ouch && !calm) head.lift.v -= 16;
    },
    hurry() { rushed = true; wake(); },
    click(x, y, e) {
      const X = x * 1600, Y = y * 900;
      if (!mode) { wake(); e.stopPropagation(); return; }
      if (mode === 'room') {
        const p = cheekAt(X, Y);
        if (p) {
          if (auto) { const same = auto.p === p; if (auto.kind === 'fairy' && auto.step === 2) { auto.step = 3; auto.t = 0; auto.vx = p.side * 900; auto.vy = -560; if (!same) letGo(auto.p); } else { if (!same) stopAuto(); auto = null; } }
          grab(p, 'hand');
          hands.set(e.pointerId, { p, x: X, y: Y, dx: p.dx.x, dy: p.dy.x });
          stretch(p, p.dx.x, p.dy.x);
          stage.classList.add('pd-grab');
          tap(X, Y, true);
          sfx.pop();
          e.stopPropagation();
          e.preventDefault();
          return;
        }
      }
      tap(X, Y);
      if (mode !== 'street') return;
      let hit = null;
      for (const m of runs) if (!m.shade && Math.abs(X - m.x) < m.size * 0.46 * PD.wide[m.kind] && Y < m.y - m.air + 10 && Y > m.y - m.air - m.size) hit = m;
      if (!hit) return;
      poke(hit);
      if (pokes++ < 3) e.stopPropagation();
    },
    update(t, dt) {
      frame++; time += dt;
      if (frame % 20 === 0) fit();
      if (!mode) return;
      paint.begin();
      if (mode === 'street') drawStreet(t, dt); else drawRoom(t, dt);
      if (mode === 'room' && !hands.size && frame % 4 === 0) stage.classList.toggle('pd-hot', !!cheekAt(c.mouse.x * 1600, c.mouse.y * 900));
    },
    async leave() {
      rushed = false;
      hands.clear();
      await cover();
      show('');
      stage.classList.remove('pd-on');
      for (const e of [street, room, mob, load, bar, fx]) e.remove();
      stage.classList.remove('pd-l1', 'pd-l2', 'pd-l3', 'pd-hush', 'pd-grab', 'pd-hot');
      await open();
      gone = true;
      wake();
      for (const id of jobs) clearTimeout(id);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      stage.classList.remove('pd-soft');
      delete root.dataset.pd;
      paint.drop();
    },
  };
}
const FACE = '<path d="M9 21c-5-1-6-9 0-9 0-7 22-7 22 0 6 0 5 8 0 9v9c0 4-22 4-22 0z"/><path d="M15 25v3M25 25v3M17.5 30h5"/>';
const LEAF = '<path d="M4 20C6 8 16 4 30 5 30 18 20 24 8 21M4 24C10 16 16 12 24 9"/>';
const CLOUD_HTML = `<svg viewBox="0 0 1675 405" preserveAspectRatio="none"><defs><linearGradient id="pd-cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdfc" stop-opacity=".93"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
<path fill="url(#pd-cl)" d="M165 50Q265 94 365 38Q478 98 590 42Q707 96 825 40Q942 96 1060 42Q1168 98 1275 40Q1375 94 1475 52Q1495 152 1605 130Q1545 196 1595 250Q1515 302 1540 385Q1462 336 1385 395Q1280 336 1175 395Q1062 334 950 393Q815 336 680 400Q565 336 450 400Q342 338 235 400Q162 342 90 385Q116 312 30 270Q92 210 40 145Q146 150 165 50Z"/></svg><b>음식 요정들</b><p></p><em>▼</em>`;
const LOAD_HTML = `<div class="who"></div><div class="say">요정 좀<br>그리느라<br>늦었어요~</div><b class="sub">붓을 든 수상한 셰프</b><div class="name">챗GPT</div><div class="go"><i></i><b></b></div>`;
const TYPES = [['#f0554e', 'M12 3c1 5 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 1 1 2 2 2 3 1-2 1-5 1-8z', '불맛'], ['#e8843c', 'M5 10c0-4 14-4 14 0 3 3-1 5-2 5v5H7v-5c-1 0-5-2-2-5z', '셰프'], ['#f2b632', 'M12 4l2.4 5 5.6.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.6-.8z', '주인공'], ['#4f9df0', 'M12 20C5 15 4 12 4 9a4 4 0 018-1 4 4 0 018 1c0 3-1 6-8 11z', '말랑']];
const MENU = [['정보', 'M12 5a7 7 0 017 7v5H5v-5a7 7 0 017-7zM9 12v2M15 12v2'], ['레벨업', 'M12 4l7 8h-4v7H9v-7H5z'], ['간식', 'M5 12c0-6 14-6 14 0v6H5zM9 13v3M13 13v3'], ['낮잠', 'M16 15A7 7 0 019 5a8 8 0 107 10z'], ['수다', 'M4 6h16v10h-8l-5 4v-4H4z'], ['비밀', 'M7 11V8a5 5 0 0110 0v3h1v9H6v-9zM12 14v3']];
const STATS = [['#e8503c', '불맛', '99'], ['#f08bb0', '단맛', '12'], ['#f0a93c', '손재주', '87'], ['#5fa8f0', '정신력', '3'], ['#9b7be8', '볼 탄력', 'MAX'], ['#4ec0a4', '눈물', '찔끔']];
const ROOM_HTML = `<div class="tile"></div><svg class="hill" viewBox="0 0 1600 900" preserveAspectRatio="none"><path d="M0 748C260 724 520 690 800 684C1080 680 1360 704 1600 736V900H0Z"/><path class="b" d="M760 900C980 850 1300 820 1600 836V900Z"/></svg>
<svg class="side" viewBox="0 0 600 900" preserveAspectRatio="none"><path class="in" d="M335 0C70 190 40 470 108 640C190 700 420 720 600 735V0Z"/><path class="ln" d="M335 -10C70 190 40 470 108 648"/></svg>
<div class="menu">${MENU.map(([n, d], i) => `<span${i ? '' : ' class="on"'}><svg viewBox="0 0 24 24"><path d="${d}"/></svg><b>${n}</b></span>`).join('')}</div>
<div class="stat"><div class="lv">Lv.5 <i>★★★★★</i></div><div class="pow"><span>요리력</span><b>9,999</b></div><div class="chips"><span>불조심</span><span>말랑형</span></div>${STATS.map(([c, n, v]) => `<div class="row"><i style="background:${c}"></i><span>${n}</span><b>${v}</b></div>`).join('')}</div>
<svg class="arr l" viewBox="0 0 40 60"><path d="M30 6L10 30 30 54"/></svg><svg class="arr r" viewBox="0 0 40 60"><path d="M10 6L30 30 10 54"/></svg><button type="button" class="again">볼 또 당기기</button><div class="hint">볼을 쭉 당겨 보세요</div>`;
const BAR_HTML = `<div class="plate"><svg class="seed" viewBox="0 0 40 40">${FACE}</svg><b>클로드</b>${TYPES.map(([c, d, n]) => `<span><svg viewBox="0 0 24 24" style="background:${c}"><path d="${d}"/></svg><small>${n}</small></span>`).join('')}</div>`;
