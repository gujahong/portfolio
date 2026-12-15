import { sleep, clamp, lerp, easeOut, rnd, canvas, make, takeInput } from './stagekit.js';
export const images = [];
const W = 854, H = 480, OX = 107;
const MENU = [32, 250, 608, 390], SMALL = [241, 226, 406, 391], WIDE = [133, 250, 507, 390];
const BTN = [32, 185, 345, 501];
const C = { on: '#ff7f27', sel: '#ffff40', hp: '#ffff00', kr: '#ff00ff', low: '#c00000', red: '#ff0000', blue: '#003cff', ice: '#14a5ff', heal: '#18d018', miss: '#b8b8b8' };
const EYE = ['#00dcff', '#fff000'];
const DOWN = [0, 1], RIGHT = [1, 0];
const G = 640;
const Q = Math.PI / 2;
const PAL = { '#': '#ffffff', o: '#000000' };
function spr(text, k = 2, pal = PAL, half = 0) {
  const rows = text.trim().split(/\s+/), w = half || Math.max(...rows.map((r) => r.length));
  const cv = document.createElement('canvas');
  cv.width = (half ? w * 2 : w) * k; cv.height = rows.length * k;
  const g = cv.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = pal[ch] || pal['#'];
    g.fillRect(x * k, y * k, k, k);
    if (half) g.fillRect((w * 2 - 1 - x) * k, y * k, k, k);
  }));
  return cv;
}
const pad = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; return [cv, g]; };
let P = null;
function paints() {
  if (P) return P;
  P = { hat: spr(HAT), skull: spr(SKULL), body: spr(BODY), legs: spr(LEGS, 2, PAL, 21), arm: { up: spr(ARM_UP), mid: spr(ARM_MID), down: spr(ARM_DOWN) } };
  const [b2, g2] = pad(P.body.width, P.body.height);
  g2.drawImage(P.body, 0, 0); g2.clearRect(0, 0, 40, 48); g2.drawImage(spr(SIDE), 16, 0);
  P.body2 = b2;
  P.lid = spr(LID); P.flame = FLAME.map((f, i) => spr(f, 2, { '#': EYE[i], o: '#000000' }));
  P.red = spr(HEART, 1, { '#': C.red });
  const blue = spr(HEART, 1, { '#': C.blue });
  P.blue = new Map([[DOWN, 0], [RIGHT, -Q]].map(([d, a]) => { const [cv, g] = pad(16, 16); g.translate(8, 8); g.rotate(a); g.drawImage(blue, -8, -8); return [d, cv]; }));
  P.drum = spr(DRUM, 2, { '#': C.heal });
  const jaw = JAW.trim().split(/\s+/), edge = jaw.map((r) => r.search(/[^.]/));
  P.fish = [0, 0.12, 0.24, 0.37, 0.5].map((k) => {
    const [cv, g] = pad(128, 120), want = edge.map((e, i) => e - i * k), even = (i) => Math.round((want[Math.max(0, i - 1)] + want[i] + want[Math.min(25, i + 1)]) / 3);
    const half = (r, y, d) => [...r].forEach((ch, x) => { if (ch === '.') return; g.fillStyle = PAL[ch]; const v = r.length - x + d; g.fillRect((31 + v) * 2, y * 2, 2, 2); g.fillRect((32 - v) * 2, y * 2, 2, 2); });
    jaw.forEach((r, i) => half(r, 33 + i, k ? edge[i] - even(i) : 0));
    FISH.trim().split(/\s+/).forEach((r, i) => half(r, i, 0));
    return cv;
  });
  const [tex, tg] = pad(40, 40); tg.fillStyle = '#fff'; tg.fillRect(4, 4, 32, 32); P.tex = tex;
  P.ch = (col) => (P.chs[col] = P.chs[col] || Object.fromEntries(Object.entries(CH).map(([k, v]) => [k, spr(v, 2, { '#': col })]))); P.chs = {};
  P.btn = WORDS.map(([word, gap], i) => [C.on, C.sel].map((col) => {
    const [cv, g] = pad(110, 42), gl = word.map((w) => GLY[w]), len = gl.reduce((s, v) => s + v[0] + gap, -gap);
    g.fillStyle = col; g.fillRect(0, 0, 110, 42); g.clearRect(2, 2, 106, 38);
    let x = len > 70 ? 104 - len : 36;
    for (const [w, rs] of gl) { for (const r of rs) g.fillRect(x + r[0], 7 + r[1], r[2], r[3]); x += w + gap; }
    if (col === C.on) g.drawImage(spr(ICON[i], 1, { '#': col }), ...[[6, 9], [7, 10], [5, 9], [3, 9]][i]);
    return cv;
  }));
  P.plate = plate();
  P.miss = Object.fromEntries(['M', 'I', 'S'].map((k) => [k, spr(CH[k], 3, { '#': C.miss })]));
  return P;
}
function plate() {
  const [cv, g] = pad(566, 130), L = '#a6e01c', R = '#e8202a', Y = '#ffe600', D = '#12a050', hi = (x) => 52 * Math.pow(Math.max(0, Math.sin((Math.PI * (x - 30)) / 436)), 0.72);
  const b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  for (let x = 30; x < 466; x += 4) { const a = hi(x), n = hi(x + 4), t = Math.max(a, n), k = Math.max(4, Math.abs(a - n) + 3); b(x, 65 - t, 4, k, L); b(x, 65 + t - k, 4, k, L); }
  for (let i = 0; i < 9; i++) { b(458 + i * 8, 62 - i * 5, 10, 6, L); b(458 + i * 8, 62 + i * 5, 10, 6, L); }
  for (let i = 0; i < 8; i++) { b(526 - Math.min(i, 7 - i) * 6, 25 + i * 10, 6, 11, L); }
  b(62, 48, 10, 4, L); b(62, 58, 10, 4, L); b(58, 51, 4, 8, L); b(72, 51, 4, 8, L);
  for (const [x, c] of [[104, R], [388, R], [176, Y], [316, Y]]) { const t = Math.min(hi(x), hi(x + 9)) - 9; b(x, 65 - t, 9, t * 2, c); }
  b(230, 14, 36, 102, L); b(236, 20, 24, 90, D); b(243, 26, 10, 78, '#062a14');
  for (const [x0, n, c] of [[122, 3, R], [334, 3, R], [194, 2, Y], [276, 2, Y]]) for (let i = 0; i < n; i++) for (const y of [38, 65, 92]) { const x = x0 + i * 17; b(x, y - 7, 4, 3, c); b(x + 3, y - 5, 3, 10, c); b(x, y + 4, 4, 3, c); }
  return cv;
}
function bubble(w, h) {
  const [cv, g] = pad(w + 34, h + 8), R = 18;
  const shape = (o, col) => {
    g.fillStyle = col;
    for (let y = -o; y < h + o; y++) { const e = Math.max(0, R + o - 1 - Math.min(y + o, h + o - 1 - y)), in_ = Math.round(R + o - Math.sqrt(Math.max(0, (R + o) ** 2 - e * e))); g.fillRect(28 - o + in_, 4 + y, w + o * 2 - in_ * 2, 1); }
    for (let x = 0; x < 26; x++) { const t = Math.round(x * 0.46) + (o ? 4 : 1); g.fillRect(28 - 24 + x - o, 4 + 33 - Math.round(x * 0.2) - (o ? 3 : 0), 1, t); }
  };
  shape(4, '#000'); shape(0, '#fff');
  return cv;
}
export function bonesScene(c) {
  const { root, sfx, stage } = c, p = paints();
  const cv = canvas('bn-view', root, W, H), g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const dlg = document.getElementById('dialog'), nextEl = document.getElementById('dialog-next'), reading = () => dlg.classList.contains('log-open');
  let calm = c.reduce(), gone = false, fast = false, phase = 'intro', T = 0, look = 0;
  let big = null, bub = null;
  const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const nap = (ms) => sleep(fast ? 10 : ms);
  const box = [...MENU]; let boxTo = MENU;
  const heart = { x: 320, y: 240, v: 0, g: null, thrown: false, ground: false, on: false, hit: 0, moved: 0 };
  let sel = -1, hp = 20, kr = 0, krT = 0, hurtT = 0, hurtS = 0, quake = 0, loud = 1;
  let face = 'open', pose = null, winkT = 3, dodge = 0, beat = 0, idle = 0;
  const user = { x: 0.5, y: 0.4, t: -9, hold: null }, stab = { x: 0, u: -1, wait: 0 };
  let show = null, st = 0;
  let pl = null, ready = false, later = false, want = -1, hatY = 0, bubP = null;
  const bones = [], beams = [], food = []; let spike = null, goal = null;
  const play = (list) => { show = { list, i: 0 }; st = 0; bones.length = beams.length = food.length = 0; spike = goal = null; pose = null; };
  const snd = (name, vol, rate, pan = 0) => { if (!fast && loud > 0) sfx.sample(name, { vol: vol * loud, rate, pan }); };
  const raise = (how) => () => { face = 'glow'; pose = how; if (!fast) sfx.clink(0, 1.5); };
  const slam = (d, how) => () => { pose = how; heart.g = d; heart.v = 0; heart.thrown = true; heart.ground = false; snd('slash', 0.3, 0.7); };
  const grow = (d, size, hold = 0.45) => () => { spike = { d, size, hold, t: 0, up: false }; };
  const free = () => { heart.g = null; heart.v = 0; heart.thrown = false; pose = null; face = 'none'; };
  const tunnel = (n, amp) => () => { goal = 'gap'; for (let i = 0; i < n; i++) bones.push({ x: box[0] - 14 - i * 24, v: 230, gap: 308 + Math.sin(i * 0.46) * amp, half: 20 }); };
  const pair = (low) => () => { for (const s of [-1, 1]) bones.push({ x: s < 0 ? 128 : 512, v: -s * 150, low, gap: 375 - low, half: 10, jump: low + 2 }); };
  const train = (n) => () => { for (let i = 0; i < n; i++) bones.push({ x: 512 + i * 220, v: -170, ice: 97 }, { x: 581 + i * 220, v: -170, stub: 18, jump: 28 }); };
  const drum = () => { food.push({ x: box[0] - 16, t: 0, y: 308 }); };
  const room = (b) => () => { boxTo = b; };
  const blast = (ats, w, safe, size = 1, wait = 0.9) => () => {
    for (const [x, y, a, lone] of ats) { const top = x + y < 640; beams.push({ x, y, a, w, lone, s: size, t: 0, tf: wait, on: pl ? 0.23 : 0.42, safe, sx: top ? -60 + rnd(-40, 40) : 690 + rnd(-40, 40), sy: top ? -80 : 560, sa: a + (top ? -2.4 : 2.4) }); }
    snd('servo', 0.34, 1.9);
  };
  const ROSE = [[262, 167, 0], [380, 449, Math.PI], [189, 244, -Q], [452, 368, Q]];
  const aimed = (k) => () => {
    const x = clamp(heart.x, 262, 385), y = clamp(heart.y, 250, 366), up = y > 308 ? -1 : 1, side = x > 323 ? -1 : 1;
    if (k % 2) blast([[k % 4 === 1 ? 189 : 456, y, k % 4 === 1 ? -Q : Q]], 34, [clamp(x + side * 20, 262, 385), y + up * 58], 1, 0.62)();
    else blast([[x, 449, Math.PI]], 34, [x + side * 58, y], 1, 0.62)();
  };
  const FIRST = [
    [0, () => { boxTo = SMALL; heart.on = true; heart.g = null; heart.x = 323; heart.y = 320; face = 'open'; }],
    [0.45, raise('up')], [0.85, slam(DOWN, 'down')], [1.2, grow(DOWN, 54)],
    [2.2, free], [2.21, () => { pose = 'mid'; }], [2.22, tunnel(22, 34)],
    [5.6, () => { goal = null; pose = null; face = 'open'; }],
    [6.5, raise('up')], [6.9, slam(RIGHT, 'mid')], [7.25, grow(RIGHT, 60)],
    [8.5, free], [8.6, room(WIDE)], [9.1, raise('up')], [9.45, slam(DOWN, 'down')],
    [9.8, pair(18)], [10.6, pair(18)], [11.4, pair(26)], [12.6, train(2)],
    [16.5, free], [16.6, room(SMALL)], [16.7, () => { face = 'open'; winkT = 0.2; }], [16.9, drum], [19.6, () => {}],
  ];
  const THIRD = [
    [0, () => { boxTo = SMALL; free(); heart.on = true; }],
    [0.2, blast(ROSE, 52, [321, 306])],
    [1.1, blast([[150, 142, -Math.PI / 4], [449, 438, Math.PI * 0.75], [184, 438, -Math.PI * 0.75, true]], 52, [322, 244])],
    [2.0, blast(ROSE, 80, [321, 306])],
    [2.9, blast([[140, 307, -Q], [507, 307, Q]], 118, [323, 240], 1.5)],
    [4.5, () => { goal = null; face = 'open'; winkT = 0.15; }],
    [5.6, () => { face = 'none'; }],
    ...[1, 2, 3, 4, 5].map((k) => [5.6 + k * 0.62, aimed(k)]),
    [10.2, () => { goal = null; face = 'open'; winkT = 0.3; }], [10.5, drum], [13.2, () => {}],
  ];
  const rest = () => [box[0] + 13, box[1] + 13, box[2] - 13, box[3] - 13];
  function hurt(dt) {
    hurtT += dt; heart.hit = 0.5;
    if (pl) return scorch();
    if (hurtT < 0.085) return;
    hurtT = 0;
    if (hp > 1) { hp--; kr = Math.min(kr + 1, 12, hp - 1); }
    if (T - hurtS > 0.22) { hurtS = T; if (!fast) sfx.thud(0.12, 0); }
  }
  function target() {
    const ux = user.x * W - OX, uy = user.y * H;
    if (user.hold || (T - user.t < 2.5 && ux > box[0] - 110 && ux < box[2] + 110 && uy > box[1] - 100 && uy < box[3] + 80)) return [ux, uy, true];
    const next = beams.find((b) => b.t < b.tf + 0.42);
    if (next) return [...next.safe, false];
    if (goal === 'gap') { let b = null; for (const q of bones) if (!b || Math.abs(q.x - heart.x + 6) < Math.abs(b.x - heart.x + 6)) b = q; return [322, b ? b.gap : 308, false]; }
    if (food[0] && food[0].x > 296) return [food[0].x + 6, food[0].y, false];
    return [(box[0] + box[2]) / 2 + Math.sin(T * 1.1) * 26, (box[1] + box[3]) / 2 + Math.sin(T * 1.7) * 16, false];
  }
  function moveHeart(dt) {
    if (pl) { steer(dt); return; }
    const [x0, y0, x1, y1] = rest(), [tx, ty, mine] = target(), ox = heart.x, oy = heart.y;
    if (!heart.g) {
      const dx = tx - heart.x, dy = ty - heart.y, d = Math.hypot(dx, dy), s = Math.min(d, 215 * dt);
      if (d > 0.5) { heart.x += (dx / d) * s; heart.y += (dy / d) * s; }
    } else {
      const [gx, gy] = heart.g, far = gx ? (heart.x - tx) * gx : heart.y - ty;
      if (heart.thrown) heart.v = 980;
      else if (heart.ground) {
        let h = 0;
        if (mine) h = far > 16 ? 84 : 0;
        else if (spike && spike.t > (spike.d === DOWN && hp > 12 ? 0.64 : 0.42) && spike.t < 0.9) h = 84;
        else { const b = bones.filter((q) => q.jump && (q.x - heart.x) * q.v < 0).sort((a, q) => Math.abs(a.x - heart.x) - Math.abs(q.x - heart.x))[0]; if (b && Math.abs((b.x - heart.x) / b.v) <= Math.sqrt((2 * b.jump) / G) + 0.02) h = b.jump; }
        if (h) { heart.v = -Math.sqrt(2 * G * h); heart.ground = false; }
      } else { heart.v = Math.min(430, heart.v + G * dt); if (mine && far < 4 && heart.v < -60) heart.v = -60; }
      heart.x += gx * heart.v * dt; heart.y += gy * heart.v * dt;
      const side = clamp(gx ? ty - heart.y : (mine ? tx : (box[0] + box[2]) / 2) - heart.x, -190 * dt, 190 * dt);
      if (gx) heart.y += side; else heart.x += side;
      const land = gx > 0 ? heart.x >= x1 : gx < 0 ? heart.x <= x0 : heart.y >= y1;
      if (land) {
        if (heart.thrown) { heart.thrown = false; quake = 1; snd('bonk', 0.5, 0.8, gx * 0.4); if (!fast) sfx.thud(0.5 * loud, gx * 0.4); }
        heart.v = 0; heart.ground = true;
      } else if (heart.v > 0) heart.ground = false;
    }
    heart.x = clamp(heart.x, x0, x1); heart.y = clamp(heart.y, y0, y1);
    heart.moved = Math.hypot(heart.x - ox, heart.y - oy) / Math.max(dt, 0.001);
  }
  function battle(dt) {
    if (show) {
      st += dt;
      while (show.i < show.list.length && st >= show.list[show.i][0]) show.list[show.i++][1]();
      if (show.i >= show.list.length) { if (pl) { show = null; return; } loud = Math.max(0.35, loud * 0.6); const l = show.list; show.i = 1; st = l[1][0] - 0.05; }
    }
    for (let i = 0; i < 4; i++) box[i] += clamp(boxTo[i] - box[i], -760 * dt, 760 * dt);
    if (heart.on) moveHeart(dt);
    let hit = false;
    for (let i = bones.length - 1; i >= 0; i--) {
      const b = bones[i]; b.x += b.v * dt;
      if (b.v > 0 ? b.x > box[2] + 12 : b.x < box[0] - 12) { bones.splice(i, 1); continue; }
      if (Math.abs(b.x - heart.x) > 7) continue;
      if (b.ice) { if (heart.y > box[3] - 5 - b.ice && heart.moved > 12) hit = true; } else if (b.stub) { if (heart.y > box[3] - 9 - b.stub) hit = true; } else if (Math.abs(heart.y - b.gap) > b.half - 4) hit = true;
    }
    if (spike) {
      spike.t += dt;
      if (!spike.up && spike.t > 0.6) { spike.up = true; snd('slash', 0.26, 1.5); }
      const k = spikeLen(), [gx] = spike.d;
      if (spike.up && k > 6 && (gx > 0 ? heart.x > box[2] - 5 - k : heart.y > box[3] - 5 - k)) hit = true;
      if (spike.t > 0.6 + spike.hold + 0.16) spike = null;
    }
    for (let i = food.length - 1; i >= 0; i--) {
      const f = food[i]; f.t += dt; f.x += 52 * dt; f.y = 308 + Math.sin(f.t * 2.6) * 26;
      if (Math.hypot(f.x - heart.x, f.y - heart.y) < 15) { food.splice(i, 1); hp = Math.min(20, hp + 9); kr = 0; if (!fast) { sfx.pop(); sfx.clink(0, 1.2); } } else if (f.x > box[2] + 14) food.splice(i, 1);
    }
    let shot = 0;
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i], was = b.t; b.t += dt;
      if (was < b.tf && b.t >= b.tf) shot = Math.max(shot, b.w);
      const u = b.t - b.tf;
      if (u > 0.95) { beams.splice(i, 1); continue; }
      if (u > 0.02 && u < b.on) { const dx = heart.x - b.x, dy = heart.y - b.y, a = b.a, along = dy * Math.cos(a) - dx * Math.sin(a), off = dx * Math.cos(a) + dy * Math.sin(a); if (along > 0 && Math.abs(off) < b.w / 2 + 2) hit = true; }
    }
    if (shot) { quake = Math.min(1.6, shot / 48); snd('fire', 0.4 + shot * 0.003, shot > 100 ? 1.0 : 1.5); if (!fast) sfx.thud((0.25 + shot * 0.005) * loud, 0); }
    if (hit) hurt(dt); else hurtT = Math.min(hurtT, 0.05);
  }
  function fight() { phase = 'fight'; stab.x = 40; stab.u = -1; stab.wait = 0.6; stage.classList.add('bn-hush'); sfx.tick(); if (!nextEl.classList.contains('on')) c.next(); }
  function strike() { if (stab.u >= 0) return; if (stab.wait > 0) { stab.wait = 0.001; return; } stab.u = 0; sfx.sample('slash', { vol: 0.6, rate: 1.1 }); sfx.swish(0.22, -0.4); }
  function fighting(dt) {
    if (stab.wait > 0) { stab.wait -= dt; if (stab.wait <= 0) { sel = -1; sfx.tick(); } return; }
    if (stab.u < 0) { stab.x += 540 * dt; if (stab.x > 588) strike(); return; }
    const u = (stab.u += dt);
    if (pl && pl.nap) { dodge = calm ? 0 : Math.round(Math.sin(u * 60) * 7 * clamp(1 - (u - 0.2) / 0.7) * clamp(u * 9)); return; }
    dodge = -104 * (u < 0.62 ? easeOut(u / 0.17) : 1 - easeOut((u - 0.62) / 0.22));
    if (pl) return;
    if (u > 1.02) { if (nextEl.classList.contains('on')) phase = 'menu'; c.next(); }
  }
  const spikeLen = () => { const u = spike.t - 0.6; return spike.size * clamp(Math.min(u / 0.07, (spike.hold + 0.16 - u) / 0.12)); };
  function drawChef(dt) {
    const x0 = 260 + Math.round(dodge), y0 = Math.round(box[1]) - 190, doze = (phase === 'menu' && idle > 18) || (pl && pl.nap && !(phase === 'fight' && stab.u > 0.1)), a = (beat += dt * (doze ? 2 : 5)), k = calm ? 0.6 : 1;
    const tx = Math.round(Math.sin(a) * 1.7 * k), ty = Math.round(Math.sin(a * 2) * 1.2 * k), hx = Math.round(Math.sin(a - 0.5) * 2.2 * k), hy = Math.round(Math.sin(a * 2 - 0.7) * 1.4 * k), cx = Math.round(Math.sin(a - 1.1) * 2.6 * k);
    const at = (im, cx_, cy_, dx, dy) => g.drawImage(im, x0 + cx_ * 2 + dx, y0 + cy_ * 2 + dy);
    at(p.legs, 9, 76, 0, 0);
    at(pose ? p.body2 : p.body, 4, 41, tx, ty);
    if (pose === 'up') at(p.arm.up, -26, 4, tx, ty); else if (pose === 'mid') at(p.arm.mid, -44, 44, tx, ty); else if (pose === 'down') at(p.arm.down, -34, 44, tx, ty);
    at(p.skull, 9, 19, hx, hy);
    winkT -= dt;
    const shut = face === 'open' && winkT < 0 ? (winkT > -0.14 ? 'shut' : winkT > -0.95 && look > 0.5 ? 'wink' : '') : '';
    if (winkT < -0.95 || (winkT < -0.14 && look <= 0.5)) { winkT = rnd(2.2, 4.6); look = Math.random(); }
    const ex = x0 + hx, ey = y0 + hy, eye = (n) => r(ex + n * 2, ey + 52, 6, 6, '#fff'), lid = (n) => { r(ex + n * 2 - 2, ey + 46, 18, 20, '#fff'); g.drawImage(p.lid, ex + n * 2, ey + 54); };
    if (face === 'glow') g.drawImage(p.flame[calm ? 0 : Math.floor(T * 7) % 2], ex + 68, ey + 48);
    else if (face === 'open') { const s = Math.round(clamp((user.x - 0.5) * 3, -1, 1)) * 2; if (doze || shut === 'shut') lid(19); else eye(21 + s / 2); if (doze || shut) lid(34); else eye(36 + s / 2); }
    if (pl && pl.n > 2 && !pl.nap && pl.wink === undefined && phase === 'menu') { const d = (T * 9) % 26; r(ex + 98, ey + 30 + d, 4, 6, C.ice); r(ex + 96, ey + 34 + d, 8, 4, C.ice); }
    at(p.hat, 10, 0, cx, hy + Math.round(hatY));
    if (doze) for (let i = 0; i < 3; i++) { const u = (T * 0.32 + i / 3) % 1, z = u < 0.5 ? 2 : 3, zx = 380 + Math.round(u * 44 + Math.sin(u * 9) * 4), zy = 122 - Math.round(u * 80); if (u > 0.05 && u < 0.94) for (const [bx, by, bw] of [[0, 0, 5], [3, 1, 1], [2, 2, 1], [1, 3, 1], [0, 4, 5]]) r(zx + bx * z, zy + by * z, bw * z, z, '#fff'); }
  }
  function bone(x, y0, y1, col = '#fff') {
    if (y1 - y0 < 4) return;
    x = Math.round(x); y0 = Math.round(y0); y1 = Math.round(y1);
    g.fillStyle = col; g.fillRect(x - 3, y0 + 2, 6, y1 - y0 - 4);
    for (const [y, s] of [[y0, 0], [y1 - 6, 1]]) { g.fillRect(x - 5, y + (s ? 2 : 0), 4, 4); g.fillRect(x + 1, y + (s ? 2 : 0), 4, 4); g.fillRect(x - 5, y + (s ? 0 : 2), 10, 4); }
  }
  function lying(y, x0, x1) {
    if (x1 - x0 < 4) return;
    y = Math.round(y); x0 = Math.round(x0); x1 = Math.round(x1);
    g.fillStyle = '#fff'; g.fillRect(x0 + 2, y - 3, x1 - x0 - 4, 6);
    for (const [x, s] of [[x0, 0], [x1 - 6, 1]]) { g.fillRect(x + (s ? 2 : 0), y - 5, 4, 4); g.fillRect(x + (s ? 2 : 0), y + 1, 4, 4); g.fillRect(x + (s ? 0 : 2), y - 5, 4, 10); }
  }
  function drawHeart() { if (heart.on && !(heart.hit > 0 && !calm && Math.floor(T * 12) % 2)) { g.globalAlpha = heart.hit > 0 && calm ? 0.6 : 1; g.drawImage(heart.g ? p.blue.get(heart.g) : p.red, Math.round(heart.x) - 8, Math.round(heart.y) - 8); g.globalAlpha = 1; } }
  function drawBox() {
    const [x0, y0, x1, y1] = box.map(Math.round);
    r(x0, y0, x1 - x0, y1 - y0, '#fff'); r(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10, '#000');
    if (pl && phase === 'menu') { if (pl.list) { const q = pl.list.pos[pl.i]; g.drawImage(p.red, q[0] - 36, q[1] + 11); } } else if (phase === 'fight' && stab.wait > 0) {
      g.drawImage(p.red, 64, 280); g.font = "32px 'NeoDunggeunmo'"; g.fillStyle = '#fff';
      const m = g.measureText('*'); g.fillText('* 뼈 셰프', 100, Math.round(290 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2));
    } else if (phase === 'fight') {
      g.drawImage(p.plate, 37, 255);
      const on = stab.u < 0 || calm || Math.floor(stab.u * 9) % 2;
      r(stab.x - 8, 257, 16, 126, '#000'); r(stab.x - 5, 259, 10, 122, on ? '#fff' : '#555');
    }
    if (phase !== 'battle') return;
    g.save(); g.beginPath(); g.rect(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10); g.clip();
    const top = y0 + 5, bot = y1 - 5;
    for (const b of bones) {
      if (b.ice) bone(b.x, bot - b.ice, bot, C.ice); else if (b.stub) bone(b.x, bot - b.stub, bot);
      else { bone(b.x, top + 2, b.gap - b.half); bone(b.x, b.gap + b.half, bot); }
    }
    if (spike) {
      const side = spike.d[0] > 0, s = spike.size;
      if (!spike.up) { g.strokeStyle = C.red; g.lineWidth = 2; if (calm || Math.floor(spike.t * 10) % 2 === 0 || spike.t > 0.3) g.strokeRect(side ? x1 - 5 - s : x0 + 8, side ? y0 + 8 : bot - s, side ? s - 3 : x1 - x0 - 16, side ? y1 - y0 - 16 : s - 3); } else {
        const k = spikeLen();
        if (side) for (let y = top + 7; y < bot; y += 12) lying(y, x1 - 5 - k, x1 + 4); else for (let x = x0 + 12; x < x1 - 5; x += 12) bone(x, bot - k, bot + 8);
      }
    }
    for (const f of food) g.drawImage(p.drum, Math.round(f.x) - 11, Math.round(f.y) - 10);
    drawHeart();
    g.restore();
  }
  function text(str, x, y, col, step = 15) { const m = p.ch(col); for (const ch of str) { if (ch !== ' ') g.drawImage(m[ch], x, y); x += ch === ' ' ? 10 : step; } }
  function drawStatus() {
    const m = p.ch('#ffffff');
    g.drawImage(m['손'], 31, 404); g.drawImage(m['님'], 54, 404); text('LV', 88, 404, '#ffffff'); text('1', 127, 404, '#ffffff');
    if (big) { text('HP', 224, 404, '#ffffff', 14); text('KR', 371, 404, '#ffffff', 14); } else { text('hp', 225, 406, '#ffffff', 13); text('kr', 376, 406, '#ffffff', 13); }
    const w = (v) => Math.round((v / 20) * 110);
    r(256, 400, 110, 21, C.low); r(256, 400, w(hp), 21, C.kr); r(256, 400, w(hp - kr), 21, C.hp);
    const col = kr > 0 ? C.kr : '#ffffff', s = String(hp).padStart(2, '0');
    text(s, 416, 404, col); text('/', 455, 404, col); text('20', 479, 404, col);
    BTN.forEach((x, i) => g.drawImage(p.btn[i][sel === i ? 1 : 0], x, 432));
    if (sel >= 0 && phase === 'menu' && !(pl && pl.list)) g.drawImage(p.red, BTN[sel] + 9, 446);
  }
  const fillTex = (x, y, w, h) => g.drawImage(p.tex, x - w / 8, y - h / 8, w * 1.25, h * 1.25);
  function drawBeams() {
    for (const ray of [1, 0]) for (const b of beams) {
      const k = easeOut(b.t / 0.42), u = b.t - b.tf, back = u > 0 ? u * u * 1250 : 0, s = b.s;
      if (ray && u <= 0) continue;
      g.save(); g.translate(Math.round(lerp(b.sx, b.x, k)), Math.round(lerp(b.sy, b.y, k))); g.rotate(lerp(b.sa, b.a, k));
      if (!ray) g.drawImage(p.fish[u < -0.16 ? 0 : Math.round(clamp((u + 0.16) / 0.13) * 4)], -64 * s, -60 * s - back, 128 * s, 120 * s);
      else {
        const fade = clamp((u - b.on + 0.06) / 0.34), w = b.w * clamp(u / (calm ? 0.22 : 0.07)) * (1 - fade * 0.55) * (calm ? 1 : 1 + Math.sin(u * 42) * 0.04), y = 16 * s - back, L = 900 + back;
        g.globalAlpha = (1 - fade) * (calm ? 0.8 : 1);
        if (fade > 0) { g.globalAlpha *= b.lone ? 0.82 : 0.6; fillTex(-w / 2, y, w, L); fillTex(-w * 0.36, y, w * 0.72, L); } else { fillTex(-w * 0.28, y, w * 0.56, L); fillTex(-w * 0.4, y + 12 * s, w * 0.8, L); fillTex(-w / 2, y + 24 * s, w, L); }
      }
      g.restore();
    }
  }
  function draw(dt) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const q = calm ? 0 : quake * quake * 4.4;
    g.translate(OX + Math.round(rnd(-q, q)), Math.round(rnd(-q, q)));
    if (phase === 'intro' || phase === 'out') { if (heart.on) g.drawImage(p.red, Math.round(heart.x) - 8, Math.round(heart.y) - 8); return; }
    if (phase === 'black') return;
    if (phase === 'dead') { drawDead(dt); return; }
    drawChef(dt); if (!reading()) drawBox(); drawStatus(); drawBeams(); if (pl && phase === 'battle' && beams.length) drawHeart();
    if (phase === 'fight' && stab.u >= 0) {
      const u = stab.u, k = clamp(u / 0.13), e = clamp((u - 0.13) / 0.16);
      if (e < 1) for (const o of [-18, 0, 18]) for (let i = Math.floor(e * 26); i < k * 26; i++) r(352 + o - i * 2.6, 92 + i * 4.4 + Math.abs(o) * 0.4, 5, 6, C.red);
      if (pl && pl.nap) drawCrit(u);
      else if (u > 0.1) { const y = 30 - Math.round(Math.sin(clamp((u - 0.1) / 0.3) * Math.PI) * 10); let x = 276; for (const ch of 'MISS') { g.drawImage(p.miss[ch], x, y); x += p.miss[ch].width + 4; } }
    }
    g.setTransform(1, 0, 0, 1, OX, 0);
    if (pl ? pl.talk : phase === 'battle' && bub && !reading()) g.drawImage(pl ? bubP : bub, 387, 80);
  }
  let checkT = 0, sized = '';
  function check() {
    const b = stage.classList.contains('text-large');
    calm = c.reduce();
    if (b !== big) { big = b; bub = b ? bubble(276, 104) : bubble(210, 101); bubP = b ? bubble(276, 136) : bub; }
    const k = devicePixelRatio || 1, sh = stage.clientHeight, sw = stage.clientWidth, size = `${sw} ${sh} ${k}`;
    if (size === sized) return;
    sized = size;
    const odd = (v, bad) => { v = Math.ceil(v) | 1; while (bad.some((d) => v % d === 0)) v += 2; return v; };
    const h = odd(sh * k, [3, 5]), w = odd((h * W) / H, [7, 61]);
    cv.style.cssText = `width:${w / k}px;height:${h / k}px;left:${Math.round((sw * k - w) / 2) / k}px`;
    cv.classList.toggle('soft', h < H);
  }
  const btnAt = (x, y) => (y > 428 && y < 478 ? BTN.findIndex((b) => x > b - 4 && x < b + 114) : -1);
  const setEl = document.getElementById('settings');
  const say = { box: make('div', 'bn-text', root), list: make('div', 'bn-list', root), talk: make('div', 'bn-say', root), hint: make('div', 'bn-hint', root) };
  const ink = { runs: [], i: 0, n: 0, wait: 0, voice: 0, on: false };
  function write(el, str, voice = 300) {
    el.textContent = '';
    ink.runs = str.split('\n').map((line) => { const q = make('p', '', el), done = document.createTextNode(''), rest = make('span', '', q); q.prepend(done); rest.textContent = line; return { line, done, rest }; });
    ink.i = ink.n = 0; ink.wait = 0; ink.voice = voice; ink.on = true;
  }
  function inkAll() { for (const q of ink.runs) { q.done.data = q.line; q.rest.textContent = ''; } ink.on = false; }
  function inkStep(dt) {
    ink.wait -= dt;
    while (ink.on && ink.wait <= 0) {
      const q = ink.runs[ink.i];
      if (!q) { ink.on = false; break; }
      const ch = q.line[ink.n++];
      if (ch === undefined) { ink.i++; ink.n = 0; ink.wait += 0.12; continue; }
      q.done.data = q.line.slice(0, ink.n); q.rest.textContent = q.line.slice(ink.n);
      if (ch !== ' ' && ink.n % 2) sfx.blip(ink.voice);
      ink.wait += '.?!…'.includes(ch) ? 0.16 : ch === ',' ? 0.1 : 0.032;
    }
  }
  const hush = () => { for (const k of ['box', 'list', 'talk']) say[k].textContent = ''; ink.on = false; ink.runs = []; if (pl) { pl.list = null; pl.talk = false; } };
  function hint(...lines) {
    const b = phase === 'battle' ? boxTo : null;
    say.hint.classList.toggle('side', !!b); say.hint.classList.remove('warm');
    say.hint.style.cssText = b ? `right:calc(50% + ${320 - b[0] + 14} * var(--n));top:calc(${(b[1] + b[3]) / 2 - 22} * var(--n));text-align:right` : '';
    say.hint.textContent = ''; for (const s of lines) make('p', '', say.hint, s);
  }
  const ROOM = [167, 238, 473, 390];
  const fence = (s, gap, n = 2, half = 28, v = 135) => () => { for (let i = 0; i < n; i++) bones.push({ x: s < 0 ? box[0] - 12 - i * 16 : box[2] + 12 + i * 16, v: -s * v, gap, half }); };
  const still = (s, v = 135) => () => { bones.push({ x: s < 0 ? box[0] - 12 : box[2] + 12, v: -s * v, ice: 140 }); };
  const hop = (s, h, n = 1, v = 150) => () => { for (let i = 0; i < n; i++) bones.push({ x: (s < 0 ? box[0] - 12 - i * 14 : box[2] + 12 + i * 14), v: -s * v, stub: h }); };
  const doors = (low = 18, top = 320, n = 2) => () => { const end = box[3] - 5 - low, half = (end - top) / 2; for (const s of [-1, 1]) for (let i = 0; i < n; i++) bones.push({ x: s < 0 ? box[0] - 12 - i * 14 : box[2] + 12 + i * 14, v: -s * 150, gap: end - half, half, low }); };
  const ray = (from, w = 36, wait = 0.8) => () => {
    const x = clamp(heart.x, 254, 393), y = clamp(heart.y, 239, 378);
    blast([{ L: [189, y, -Q], R: [456, y, Q], U: [x, 167, 0], D: [x, 449, Math.PI] }[from]], w, null, 1, wait)();
  };
  const both = (a, b) => () => { a(); b(); };
  const WAVES = [null,
    { room: ROOM, list: [[0.1, () => { face = 'open'; }], [0.2, fence(-1, 284)], [1.05, fence(1, 344)], [1.9, fence(-1, 280)], [2.6, () => { face = 'glow'; sfx.clink(0, 1.5); }], [2.7, still(1)], [3.0, still(1)], [3.9, () => { face = 'open'; }], [4.0, both(fence(-1, 344), fence(1, 344))], [6.4, () => {}]] },
    { room: WIDE, list: [[0.1, raise('up')], [0.5, slam(DOWN, 'down')], [0.7, hop(1, 18)], [1.75, doors()], [2.85, hop(1, 24, 3)], [3.6, doors()], [4.2, hop(-1, 42, 2)], [5.0, raise('up')], [5.15, () => { pose = 'down'; grow(DOWN, 26, 0.1)(); }], [6.3, free], [6.4, () => {}]] },
    { room: SMALL, list: [[0.1, () => { face = 'glow'; }], [0.2, ray('L')], [1.2, ray('U')], [2.2, ray('R')], [3.15, both(ray('L'), ray('D'))], [4.3, blast([[140, 307, -Q], [507, 307, Q]], 98, null, 1.5, 1.05)], [5.7, () => { face = 'open'; }], [6.2, () => {}]] },
  ];
  const WARN = [null, '파란 뼈는 가만히 있으면 안 아파요.', '하트가 파래지면 위로 폴짝 뛰세요.', '생선구이 나가요. 눈이 마주치면 비키세요!'];
  const MENUS = [null, '* 이번에는 손님 차례예요!', '* 솥에서 사골 냄새가 나요.', '* 뼈 셰프가 하품을 참고 있어요.', '* 뼈 셰프가 서서 졸고 있어요.\n* 먹을까요? 봐줄까요?'];
  const ACTS = [
    { name: '살펴보기', text: ['* 뼈 셰프. 손맛 1, 뱃살 0.\n* 제일 만만한 셰프예요.\n* 칼질보다 낮잠을 잘해요.'], back: ['뱃살은요… 뼈라서 그래요.'] },
    { name: '농담하기', nice: 1, text: ['* 뼈 때리는 농담을 했어요.\n* 셰프가 뼈도 못 추리고 웃어요!', '* 사골 농담을 또 우려먹었어요.\n* 두 번째가 더 진해요.'], back: ['하하! 웃다가 갈비뼈 빠질 뻔했어요.', '우려낼수록 깊은 맛이죠.'] },
    { name: '칭찬하기', nice: 1, text: ['* 국물이 뼛속까지 따뜻하다고\n  말해 줬어요.', '* 모자가 잘 어울린다고 했어요.\n* 셰프가 모자를 고쳐 써요.'], back: ['볼이 없는데 볼이 빨개졌어요.', '머리가 뼈라서 모자가 잘 맞아요.'] },
    { name: '메뉴 묻기', nice: 1, text: ['* 오늘의 메뉴를 물어봤어요.\n* 사골국, 뼈해장국, 갈비찜.\n* 왠지 전부 본인 이야기 같아요.', '* 숨은 메뉴를 물어봤어요.\n* 뼈 없는 닭발이래요.'], back: ['뼈를 갈아 넣었어요. 정말로요.', '저한테는 좀 무서운 메뉴예요.'] },
  ];
  const FOODS = [['호박 파이', '를', 20], ['별사탕', '을', 8], ['김밥 한 줄', '을', 14]];
  const MISSED = ['포크가 안 박히죠? 살이 없거든요.', '또요? 저는 뼈밖에 없다니까요.', '헉헉… 피하는 것도 일이네요.'];
  const ATE = ['제 앞에서 다른 집 음식을 드세요?', '맛있어요? 저는 먹으면 다 새요.', '그건 인정이에요. 한입만요.'];
  const FULL = ['디저트가 아직 남았는데요?', '조금만 더 드시고 가세요.'];
  const btnNear = (x, y, touch) => { if (!touch) return btnAt(x, y); if (y < 396) return -1; let n = 0; BTN.forEach((b, i) => { if (Math.abs(b + 55 - x) < Math.abs(BTN[n] + 55 - x)) n = i; }); return n; };
  function rowAt(L, x, y, touch) {
    let n = -1, d0 = 1e9;
    L.pos.forEach((q, i) => { const dy = Math.abs(y - q[1] - 19), dx = Math.max(q[0] - 50 - x, x - q[0] - 190, 0), d = dy + dx * 2; if (dy < (touch ? 34 : 24) && dx < (touch ? 60 : 24) && d < d0) { d0 = d; n = i; } });
    return n;
  }
  const unit = (q) => [q.x * W - OX, q.y * H];
  const DIRS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyX: 'slow', ShiftLeft: 'slow', ShiftRight: 'slow' };
  const hands = {
    down(q) {
      const [x, y] = unit(q); pl.idle = idle = 0; pl.touch = q.touch; pl.mouse = !q.touch;
      if (q.button === 2) { pl.q.push({ k: 'back' }); return; }
      pl.q.push({ k: 'down', x, y }); pl.press = true;
      if (q.touch) { pl.by = 'touch'; pl.grab = [x, y, heart.x, heart.y]; pl.to = [heart.x, heart.y]; }
    },
    move(q) {
      const [x, y] = unit(q);
      const K = pl.held;
      if (Math.hypot(x - pl.px, y - pl.py) < (pl.by === 'key' && pl.steer ? 14 : 2) || (pl.steer && !q.touch && (K.l || K.r || K.u || K.d))) return;
      pl.px = x; pl.py = y; pl.idle = idle = 0;
      if (q.touch) {
        if (!pl.grab) return;
        const G0 = pl.grab, b = rest(), far = 1.35;
        for (const i of [0, 1]) { const v = G0[i + 2] + ([x, y][i] - G0[i]) * far, c1 = clamp(v, b[i], b[i + 2]); pl.to[i] = c1; G0[i] += (v - c1) / far; }
        return;
      }
      pl.by = 'ptr'; pl.to = [x, y]; pl.q.push({ k: 'over', x, y });
    },
    up() { pl.press = false; pl.grab = null; },
    key(code, on, e) {
      const d = DIRS[code], ok = code === 'KeyZ' || code === 'Enter' || code === 'Space';
      if (!d && !ok) return code === 'Escape';
      if (d) pl.held[d] = on ? 1 : 0; else if (code === 'Space') pl.held.j = on ? 1 : 0;
      if (!on || e.repeat) return true;
      pl.idle = idle = 0; pl.touch = pl.mouse = false;
      if (d && d !== 'slow') pl.by = 'key';
      pl.q.push(ok ? { k: 'ok' } : d === 'slow' ? { k: 'back' } : { k: 'dir', dx: (d === 'r') - (d === 'l'), dy: (d === 'd') - (d === 'u') });
      return true;
    },
    lost() { pl.held = { l: 0, r: 0, u: 0, d: 0, slow: 0, j: 0 }; pl.press = false; pl.grab = null; },
  };
  function steer(dt) {
    const [x0, y0, x1, y1] = rest(), ox = heart.x, oy = heart.y, K = pl.held, by = pl.steer ? pl.by : '', sp = K.slow ? 75 : 150;
    if (!heart.g) {
      if (by === 'key') { heart.x += (K.r - K.l) * sp * dt; heart.y += (K.d - K.u) * sp * dt; } else if (by && (by === 'ptr' || pl.grab)) { const dx = clamp(pl.to[0], x0, x1) - heart.x, dy = clamp(pl.to[1], y0, y1) - heart.y, d = Math.hypot(dx, dy), s = Math.min(d, (by === 'ptr' ? 230 : 330) * dt); if (d > 0.3) { heart.x += (dx / d) * s; heart.y += (dy / d) * s; } }
    } else {
      const high = by === 'ptr' && pl.to[1] < heart.y - (heart.ground ? 14 : 3), up1 = (by === 'key' && K.u) || K.j || (by !== 'key' && pl.press) || high;
      if (heart.thrown) heart.v = 980;
      else if (heart.ground) { if (up1) { heart.v = -180; heart.ground = false; sfx.pull(1); } } else {
        if (!up1 && heart.v < -30) heart.v = -30;
        heart.v += (heart.v < -120 ? 180 : heart.v < -30 ? 450 : heart.v <= 15 ? 180 : heart.v < 240 ? 540 : 0) * dt;
      }
      heart.y += heart.v * dt;
      if (by === 'key') heart.x += (K.r - K.l) * sp * dt; else if (by && (by === 'ptr' || pl.grab)) heart.x += clamp(pl.to[0] - heart.x, -190 * dt, 190 * dt);
      if (heart.y >= y1) {
        if (heart.thrown) { heart.thrown = false; quake = 1; pl.press = false; snd('bonk', 0.5, 0.8); sfx.thud(0.5, 0); }
        heart.v = 0; heart.ground = true;
      }
    }
    heart.x = clamp(heart.x, x0, x1); heart.y = clamp(heart.y, y0, y1);
    heart.moved = Math.hypot(heart.x - ox, heart.y - oy) / Math.max(dt, 0.001);
  }
  function scorch() {
    if (hurtT < 0.1 || pl.dead) return;
    hurtT = 0; hp--;
    if (++pl.burn % 3 === 0) kr = Math.min(kr + 1, 6);
    kr = Math.min(kr, Math.max(0, hp - 1));
    if (T - hurtS > 0.13) { hurtS = T; sfx.sample('bonk', { vol: 0.42, rate: 1.9 }); }
    if (hp <= 0) { hp = 0; pl.dead = true; }
  }
  function* hold(s) { while (s > 0) { s -= yield; pl.q.length = 0; } }
  function* tell(el, str, voice, auto) {
    write(el, str, voice);
    for (let t = 0; ;) {
      const dt = yield; let e;
      while ((e = pl.q.shift())) if (e.k === 'ok' || e.k === 'back' || e.k === 'down') { if (!ink.on) { sfx.tick(); return; } inkAll(); t = 0; }
      if (!ink.on && (t += dt) > auto) return;
    }
  }
  function* chat(str) { pl.talk = true; yield* tell(say.talk, str, 150, 1.1 + str.length * 0.05); say.talk.textContent = ''; pl.talk = false; }
  function show1(names, pos) {
    say.list.textContent = ''; pl.i = 0; pl.list = { pos: pos.slice(0, names.length) };
    names.forEach(([n, warm], i) => { const q = make('span', warm ? 'warm' : '', say.list); q.textContent = n; q.style.cssText = `left:calc(50% + ${pos[i][0] - 320} * var(--n));top:calc(${pos[i][1]} * var(--n))`; });
  }
  function* ask(names, pos, two) {
    show1(names, pos);
    for (;;) {
      yield; let e;
      while ((e = pl.q.shift())) {
        if (e.k === 'ok') { sfx.tick(); sfx.pull(4); return pl.i; }
        if (e.k === 'back' && two) return -1;
        if (e.k === 'dir') { const n = e.dy ? pl.i + e.dy * 2 : pl.i ^ 1; if (n >= 0 && n < names.length) { pl.i = n; sfx.tick(); } }
        if (e.k === 'over' || e.k === 'down') {
          const n = rowAt(pl.list, e.x, e.y, pl.touch);
          if (n >= 0) { if (n !== pl.i) { pl.i = n; if (e.k === 'over') sfx.tick(); } if (e.k === 'down') { sfx.tick(); sfx.pull(4); return n; } } else if (e.k === 'down' && two) { const b = btnNear(e.x, e.y, pl.touch); if (b >= 0) return b === sel ? -1 : -2 - b; }
        }
      }
    }
  }
  const spare = () => pl.kind > 1 || pl.n > 2;
  const PLACE = [[100, 271], [356, 271], [100, 309], [356, 309]];
  function* pick() {
    const text = pl.n > 3 ? MENUS[4] : hp < 7 && pl.food.length ? '* 배고파요. 양념이 필요해요!' : pl.n > 1 && spare() ? `${MENUS[pl.n]}\n* 이제 봐줄 수 있을 것 같아요.` : MENUS[pl.n];
    phase = 'menu'; boxTo = MENU; sel = pl.last; heart.on = false; pose = null; face = 'open'; idle = 0;
    if (pl.first) { write(say.box, text); inkAll(); } else { while (box[1] !== MENU[1] || box[0] !== MENU[0]) yield; pl.q.length = 0; write(say.box, text); }
    if (!pl.told) hint(...(pl.touch ? ['눌러서 고르기'] : ['← → 고르기 · Enter 확인', '마우스로 눌러도 돼요']));
    let open = pl.first ? want : -1; pl.first = false; want = -1;
    const go = (n) => { if (n !== sel) { sel = n; sfx.tick(); } };
    for (;;) {
      if (open >= 0) {
        go(open); sfx.pull(4); pl.told = true; hint();
        const L = [[['* 뼈 셰프', spare()]], ACTS.map((a) => [`* ${a.name}`]), pl.food.map((f) => [`* ${FOODS[f][0]}`]), [['* 봐주기', spare()]]][open];
        if (L.length) {
          inkAll(); say.box.style.visibility = 'hidden';
          const i = yield* ask(L, PLACE, true);
          say.list.textContent = ''; pl.list = null; say.box.style.visibility = '';
          if (i >= 0) { pl.last = sel; sel = -1; say.box.textContent = ''; return [open, i]; }
          sfx.tick(); open = -2 - i;
          if (i < -1) continue;
        } else write(say.box, '* 양념통이 텅 비었어요.');
        open = -1;
      }
      yield; let e;
      while (open < 0 && (e = pl.q.shift())) {
        if (e.k === 'dir' && e.dx) go((sel + e.dx + 4) % 4);
        if (e.k === 'ok') open = sel;
        if (e.k === 'back') inkAll();
        if (e.k === 'over' || e.k === 'down') { const b = btnNear(e.x, e.y, pl.touch); if (b < 0) { if (e.k === 'down') { if (ink.on) inkAll(); else { sfx.tick(); hint('아래 단추를 하나 눌러 보세요'); say.hint.classList.add('warm'); } } } else if (e.k === 'down') open = b; else go(b); }
      }
    }
  }
  function* stabbing() {
    hush(); phase = 'fight'; sel = -1; stab.x = 40; stab.u = -1; stab.wait = 0; pl.q.length = 0;
    let was = false;
    while (stab.u < (pl.nap ? 2.1 : 1.02)) {
      yield; let e;
      while ((e = pl.q.shift())) if ((e.k === 'ok' || e.k === 'down') && stab.x > 130) strike();
      if (stab.u > 0.1 && !was) { was = true; if (pl.nap) { const d = Math.abs(stab.x - 285); pl.hit = d < 26 ? '9999999' : d < 110 ? '999999' : '99999'; sfx.sample('bonk', { vol: 0.5, rate: 0.9 }); sfx.sample('crash', { vol: 0.14, rate: 1.6 }); quake = 0.8; } }
      if (pl.nap && was) winkT = 1;
      hatY = pl.nap && stab.u > 0.1 ? -30 * Math.sin(clamp((stab.u - 0.1) / 0.55) * Math.PI) : 0;
    }
    dodge = hatY = 0;
  }
  function* burnt() {
    phase = 'dead'; play([]); show = null; kr = 0; quake = 0; hush(); hint(); pl.gone = 0; pl.bits = null;
    yield* hold(0.55); pl.gone = 1; sfx.sample('glass', { vol: 0.42, rate: 1.7 });
    yield* hold(0.85); pl.gone = 2; sfx.sample('crash', { vol: 0.36, rate: 1.7 });
    pl.bits = Array.from({ length: 6 }, (_, i) => ({ x: heart.x + (i % 3 - 1) * 5, y: heart.y + (i > 2 ? 4 : -4), vx: (i % 3 - 1) * 70 + rnd(-30, 30), vy: rnd(-170, -70), r: rnd(0, 6) }));
    yield* hold(1.1);
    say.box.classList.add('over');
    yield* tell(say.box, pl.falls++ % 2 ? '조금만 더 끓이면 돼요.\n거의 다 왔어요.' : '탄 냄비도 닦으면 새 냄비예요.\n다시 불을 켜 볼까요?', 150, 0.15);
    const i = yield* ask([['다시 하기'], ['그만하기']], [[154, 322], [394, 322]], false);
    say.box.classList.remove('over'); hush();
    return i;
  }
  function* wave(lines) {
    const A = WAVES[pl.n];
    for (;;) {
      hush(); phase = 'battle'; boxTo = A.room; sel = -1; pose = null; face = 'open'; loud = 1;
      Object.assign(heart, { on: true, x: (A.room[0] + A.room[2]) / 2, y: (A.room[1] + A.room[3]) / 2, v: 0, g: null, thrown: false, ground: false, hit: 0 });
      yield* hold(0.3);
      if (pl.n === 1) hint(...(pl.touch ? ['화면 아무 데나', '밀어서 피하기'] : pl.mouse ? ['마우스로 피하기', '↑ ↓ ← → 도 돼요'] : ['↑ ↓ ← → 피하기', '마우스도 돼요']));
      if (pl.n === 2) hint(...[pl.touch ? '톡 = 점프' : pl.mouse ? '누르면 점프' : '↑ 점프', '길게 = 더 높이']);
      for (const s of lines) yield* chat(s);
      yield* hold(0.12);
      pl.steer = true; pl.by = ''; pl.burn = 0; pl.grab = null; pl.press = false; hurtT = 0; play(A.list);
      for (let t = 0; show && !pl.dead;) { t += yield; pl.q.length = 0; if (t > 2.6 && say.hint.firstChild) hint(); }
      pl.steer = false; hint();
      if (!pl.dead) { play([]); show = null; free(); heart.on = false; return true; }
      if ((yield* burnt()) === 1) return false;
      pl.dead = false; hp = 20; kr = 0; lines = ['식기 전에\n한 그릇 더!'];
    }
  }
  function* bow(str) {
    hush(); phase = 'menu'; boxTo = MENU; sel = -1; face = 'open'; pl.wink = 0; sfx.swish(0.2, 0); sfx.sparkle();
    yield* chat(str);
    yield* hold(0.25);
    return 'win';
  }
  function* turns() {
    for (;;) {
      const [b, i] = yield* pick(), lines = [];
      if (b === 0) {
        yield* stabbing();
        if (pl.nap) { pl.nap = false; return yield* bow('앗! 저 방금 뼈 맞았어요?\n…잘 먹었습니다.'); }
        lines.push(MISSED[pl.n - 1]);
      } else if (b === 1) {
        const a = ACTS[i], k = (pl.acts[i] = (pl.acts[i] || 0) + 1) - 1; if (a.nice) pl.kind++;
        yield* tell(say.box, a.text[k % a.text.length], 300, 3);
        lines.push(a.back[k % a.back.length]);
      } else if (b === 2) {
        const f = pl.food.splice(i, 1)[0], [name, to, n] = FOODS[f], was = hp;
        hp = Math.min(20, hp + n); kr = 0; sfx.pop(); pl.chime = 0.2;
        yield* tell(say.box, `* ${name}${to} 먹었어요.\n* HP가 ${hp === 20 ? '가득' : hp - was} 찼어요!`, 300, 2.4);
        lines.push(ATE[f]);
      } else if (spare()) { if (pl.nap) pl.nap = false; return yield* bow('헤헤, 저도 봐드릴게요. 배고프면 또 오세요!'); } else {
        yield* tell(say.box, '* 손님 배가 아직 덜 불러 보여요.', 300, 2.2);
        lines.push(FULL[(pl.n - 1) % 2]);
      }
      say.box.textContent = '';
      if (pl.nap) { yield* tell(say.box, '* 셰프는 대답 대신 코를 골아요.', 300, 2); continue; }
      if (!(yield* wave([...lines, WARN[pl.n]]))) return 'lose';
      if (++pl.n > 3) pl.nap = true;
    }
  }
  function myTurn() {
    later = ready = true; want = -1; show = null; bones.length = beams.length = food.length = 0; spike = goal = null; heart.g = null; heart.on = false; pose = null; face = 'open'; kr = 0;
    phase = 'menu'; boxTo = MENU; sel = 0; idle = 0; loud = 1;
    stage.classList.remove('bn-talk', 'bn-hush'); stage.classList.add('bn-box'); sfx.tick();
  }
  function waiting(dt, stop) {
    if (stop) { if (pl && !pl.paused) { pl.paused = true; hands.lost(); } return; }
    if (pl && pl.paused) { pl.paused = false; pl.by = ''; const b = document.activeElement; if (b && b.classList.contains('gear')) b.blur(); }
    if (phase !== 'battle') for (let i = 0; i < 4; i++) { const v = (pl ? 900 : 4000) * dt; box[i] += clamp(boxTo[i] - box[i], -v, v); }
    if (phase === 'menu') idle += dt;
    if (!pl) { if (ready) { if (hp < 20 && (krT += dt) > 0.04) { krT = 0; hp++; } if (want >= 0 && nextEl.classList.contains('on')) c.next(); const i = btnAt(user.x * W - OX, user.y * H); if (i >= 0 && i !== sel && T - user.t < 0.2) { sel = i; sfx.tick(); } } return; }
    if (pl.chime > 0 && (pl.chime -= dt) <= 0) sfx.sparkle();
    if (pl.wink !== undefined) { pl.wink += dt; look = 1; winkT = pl.wink < 0.45 ? 1 : -0.5; hatY = pl.wink < 0.4 ? -12 * Math.sin((pl.wink / 0.4) * Math.PI) : 0; }
    inkStep(dt);
    if ((pl.idle += dt) > 90) { pl.end('skip'); return; }
    const r1 = pl.run.next(dt);
    if (pl && r1.done) pl.end(r1.value);
  }
  function guest(stop) {
    return new Promise((res) => {
      const me = (pl = { q: [], held: { l: 0, r: 0, u: 0, d: 0, slow: 0, j: 0 }, by: '', to: [320, 320], px: user.x * W - OX, py: user.y * H, touch: matchMedia('(pointer: coarse)').matches, idle: 0, n: 1, last: 0, kind: 0, acts: [], food: [0, 1, 2], falls: 0, burn: 0, first: true, run: turns() });
      ready = false; hp = 20; kr = 0; pl.last = sel < 0 ? 0 : sel;
      const letGo = takeInput(stage, hands);
      me.end = (how) => {
        if (pl !== me) return;
        letGo(); hush(); hint(); say.box.classList.remove('over'); say.box.style.visibility = ''; pl = null;
        play([]); show = null; free(); heart.on = false; heart.hit = 0; kr = 0; hp = how === 'lose' || me.dead ? 20 : Math.max(1, hp); hatY = dodge = 0; quake = 0; idle = 0; winkT = 2.5;
        if (!gone) { phase = 'menu'; boxTo = MENU; for (let i = 0; i < 4; i++) box[i] = MENU[i]; sel = -1; face = 'open'; }
        res(how);
      };
      me.run.next(0);
      stop.then(() => me.end('skip'));
    });
  }
  function drawDead(dt) {
    if (!pl || pl.gone === undefined) return;
    const x = Math.round(heart.x), y = Math.round(heart.y);
    if (pl.gone === 0) g.drawImage(p.red, x - 8, y - 8);
    if (pl.gone === 1) { g.drawImage(p.red, 0, 0, 8, 16, x - 10, y - 8, 8, 16); g.drawImage(p.red, 8, 0, 8, 16, x + 2, y - 8, 8, 16); [0, 1, 0, -1, 0, 1].forEach((d, i) => { r(x - 2 + d * 2, y - 6 + i * 2, 2, 2, C.red); r(x + 2 + d * 2, y - 6 + i * 2, 1, 2, '#000'); }); }
    if (pl.bits) for (const b of pl.bits) { b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 9; const w = 3 + Math.round(Math.abs(Math.sin(b.r)) * 6), h = 3 + Math.round(Math.abs(Math.cos(b.r)) * 6); if (b.y < 500) r(b.x - w / 2, b.y - h / 2, w, h, C.red); }
    if (pl.list) { const q = pl.list.pos[pl.i]; g.drawImage(p.red, q[0] - 32, q[1] + 11); }
  }
  function drawCrit(u) {
    if (u < 0.1 || !pl.hit) return;
    if (!p.crit) p.crit = spr(CH['9'], 3, { '#': C.red });
    const w = 22 * pl.hit.length - 4, y = 14 - Math.round(Math.sin(clamp((u - 0.1) / 0.3) * Math.PI) * 12);
    for (let i = 0; i < pl.hit.length; i++) g.drawImage(p.crit, Math.round(320 - w / 2) + i * 22, y);
    r(238, 42, 164, 14, '#000'); r(240, 44, 160, 10, '#404040'); r(240, 44, 160 * (1 - clamp((u - 0.2) / 0.8)), 10, '#00ff00');
  }
  if (/[?&]dev=1/.test(location.search)) root.bn = { get pl() { return pl; }, get s() { return { phase, n: pl && pl.n, hp, kr, sel, steer: !!(pl && pl.steer), dead: !!(pl && pl.dead), talk: !!(pl && pl.talk), list: pl && pl.list ? pl.list.pos : null, i: pl && pl.i, box, heart, bones, beams, spike, st, spare: !!(pl && spare()), text: say.box.textContent, typing: ink.on }; } };
  const up = () => { const h = user.hold; if (!h) return; user.hold = null; user.t = T - 1.3; if (performance.now() - h < 260 && !gone) c.next(); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  check();
  return {
    async enter() {
      stage.classList.add('bn-box');
      await nap(130);
      if (!calm) for (let i = 0; i < 2; i++) { heart.on = true; sfx.tick(); await nap(115); heart.on = false; await nap(95); }
      heart.on = true; if (!calm) sfx.tick();
      await nap(70);
      const t0 = performance.now(), ms = calm || fast ? 10 : 330; sfx.swish(0.25, -0.2);
      heart.go = () => { const k = clamp((performance.now() - t0) / ms); heart.x = lerp(320, BTN[0] + 17, k); heart.y = lerp(240, 454, k); };
      await nap(ms + 60);
      heart.go = null; heart.on = false; phase = 'menu'; sel = 0; winkT = 2.4;
      sfx.thud(0.3, 0); sfx.clink(0, 0.8);
    },
    cue(name) {
      if (name === 'turn') { myTurn(); return; }
      phase = 'battle'; sel = -1; dodge = 0; loud = 1;
      stage.classList.remove('bn-box', 'bn-hush'); stage.classList.add('bn-talk');
      if (!heart.on) { heart.on = true; heart.x = 323; heart.y = 320; }
      sfx.tick();
      if (name === 'flame') play(FIRST); else play(THIRD);
    },
    click(x, y, e) {
      const px = x * W - OX, py = y * H;
      if (reading()) return;
      if (later) { if (ready) want = btnAt(px, py); return; }
      if (phase === 'fight') { e.stopPropagation(); strike(); return; }
      if (phase === 'menu' && btnAt(px, py) === 0) { e.stopPropagation(); fight(); return; }
      user.x = c.mouse.x = x; user.y = c.mouse.y = y; user.t = T;
      if (phase === 'battle' && e.pointerType === 'touch' && px > box[0] - 30 && px < box[2] + 30 && py > box[1] - 20 && py < box[3] + 10) { e.stopPropagation(); user.hold = performance.now(); }
    },
    hurry() { fast = true; },
    play: (line, stop) => guest(stop),
    update(t, dt) {
      T = t;
      if ((checkT -= dt) < 0) { checkT = 0.4; check(); }
      if (c.mouse.x !== user.x || c.mouse.y !== user.y) { user.x = c.mouse.x; user.y = c.mouse.y; user.t = t; idle = 0; }
      const stop = reading() || (pl && !setEl.hidden);
      if (heart.go) heart.go();
      if (later) waiting(dt, stop);
      else if (phase === 'menu' && !stop) { idle += dt; const i = btnAt(user.x * W - OX, user.y * H); if (i >= 0 && i !== sel && t - user.t < 0.2) { sel = i; sfx.tick(); } }
      if (phase === 'battle' && !stop) battle(dt * (calm ? 0.75 : 1));
      if (phase === 'fight' && !stop) fighting(dt);
      quake = Math.max(0, quake - dt * 3.4); heart.hit = Math.max(0, heart.hit - dt);
      if (kr > 0 && !stop && (krT += dt) > (pl ? 0.5 : 0.8)) { krT = 0; kr--; hp = Math.max(1, hp - 1); }
      const aim = phase === 'battle' && !stop && !(pl && !pl.steer) && Math.abs(user.x * W - OX - 323) < (box[2] - box[0]) / 2 && user.y * H > box[1] && user.y * H < box[3];
      if (aim !== root.classList.contains('aim')) root.classList.toggle('aim', aim);
      draw(dt);
    },
    async leave() {
      gone = true; if (pl) pl.end('skip'); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      stage.classList.remove('bn-box', 'bn-talk', 'bn-hush');
      if (sel >= 0) { heart.x = BTN[sel] + 17; heart.y = 454; } else if (later) { heart.x = 320; heart.y = 320; }
      heart.on = true; phase = 'out'; sfx.tick(); await sleep(fast ? 40 : 170);
      phase = 'black'; await sleep(fast ? 20 : 110);
    },
  };
}
const ring = (x, y, w, h, v = 5, t = 3) => [[x + 2, y, w - 4, t], [x + 2, y + h - t, w - 4, t], [x, y + 2, v, h - 4], [x + w - v, y + 2, v, h - 4]];
const GLY = {
  먹: [32, [[0, 0, 17, 3], [0, 11, 17, 3], [0, 0, 5, 14], [12, 0, 5, 14], [27, 0, 5, 16], [20, 5, 7, 4], [3, 18, 29, 4], [27, 18, 5, 10]]],
  기: [30, [[0, 1, 18, 4], [13, 1, 5, 12], [12, 11, 5, 6], [9, 15, 6, 5], [6, 18, 6, 5], [2, 21, 7, 4], [0, 23, 5, 3], [25, 0, 5, 28]]],
  기_: [21, [[0, 1, 13, 4], [8, 1, 5, 12], [7, 11, 5, 6], [5, 15, 5, 5], [2, 19, 5, 4], [0, 22, 4, 4], [16, 0, 5, 28]]],
  말: [25, [[0, 0, 14, 3], [0, 10, 14, 3], [0, 0, 4, 13], [10, 0, 4, 13], [17, 0, 5, 14], [22, 5, 3, 4], [2, 15, 20, 3], [17, 15, 5, 7], [2, 20, 20, 3], [2, 20, 5, 8], [2, 25, 20, 3]]],
  하: [26, [[4, 0, 7, 3], [0, 5, 15, 3], ...ring(0, 11, 15, 15, 4, 3), [18, 0, 5, 28], [23, 11, 3, 4]]],
  양: [31, [...ring(0, 0, 17, 14), [21, 0, 5, 15], [26, 2, 5, 3], [26, 8, 5, 3], ...ring(5, 17, 22, 11)]],
  념: [31, [[0, 0, 5, 14], [0, 11, 15, 3], [25, 0, 5, 15], [16, 2, 9, 3], [16, 7, 9, 3], [4, 17, 26, 3], [4, 25, 26, 3], [4, 17, 5, 11], [25, 17, 5, 11]]],
  봐: [27, [[1, 0, 4, 12], [11, 0, 4, 12], [1, 4, 14, 3], [1, 10, 14, 3], [6, 14, 4, 7], [0, 21, 17, 4], [19, 0, 5, 28], [24, 11, 3, 4]]],
  주: [22, [[1, 0, 20, 4], [8, 4, 6, 3], [6, 6, 5, 3], [11, 6, 5, 3], [3, 8, 5, 3], [14, 8, 5, 3], [1, 10, 4, 2], [17, 10, 4, 2], [0, 15, 22, 4], [9, 19, 5, 9]]],
};
const WORDS = [[['먹', '기'], 5], [['말', '하', '기_'], 2], [['양', '념'], 5], [['봐', '주', '기_'], 3]];
const HAT = `
................########
............####oooooooo#####
......######ooooooooooooooooo####
...###oooooo#oooooooooooooooo#ooo###
..##ooooooooo#oooooooooooooooo#ooooo##
.##ooooooooooo#ooooooooooooooo#ooooooo##
##oooooooooooo#oooooooooooooo#ooooooooo#
##ooooooooooooo#ooooooooooooo#ooooooooo##
##ooooooooooooo#ooooooooooooo#ooooooooo##
##oooo#oooooooo#oooooooooooo#ooooo#oooo##
.##oooo#oooooooo#ooooooooooo#ooooo#oooo#
..###oo#oooooooo#ooooooooooo#oooo#ooo##
....###o#ooooooo#ooooooooooo#oooo#o###
.......##ooooooo#ooooooooooo#ooo###
.......oooooooooooooooooooooooooo
......############################
......############################
......############################
.......##########################`;
const SKULL = `
......oooooooooooooooooooooooooooo
......############################
....################################
...##################################
...#######ooooo##########ooooo#######
...######ooooooo########ooooooo######
...######ooooooo########ooooooo######
...######ooooooo########ooooooo######
...######ooooooo########ooooooo######
###o#####ooooooo########ooooooo#####o###
###o#####ooooooo########ooooooo#####o###
###o#####ooooooo########ooooooo#####o###
###o#####ooooooo###oo###ooooooo#####o###
###o######ooooo###oooo###ooooo######o###
###o##oo##########o##o##########oo##o###
.....##oo######################oo##
.....##o#oo##################oo#o##
.....###oo#oooooooooooooooooo#oo###
......##oo#o###o###oo###o###o#oo##
......###ooo###o###oo###o###ooo###
.......##ooo###o###oo###o###ooo##
.......####oooooooooooooooooo####
........########################
.........######################
............################`;
const BODY = `
.........###............................###
........#####..........................#####
........######........................######
........#########oooooooooooooooooo##########
.......#ooo####ooo################ooo####oooo#
......#ooooooo####ooo#o######o#ooo####oooooooo#
.....#oooooooooooo####o######o####ooooooooooooo#
....#oooooooooooooooooo######ooooo#ooooooooooooo#
....#ooooo#ooooooooooo##oooo##oooo#ooooooooooooo#
...#oooooo#oooooooooo###oooo###ooo#oooooo#oooooo#
..#ooooooo#ooooooooo###oooooo###ooo#ooooo#ooooooo#
..#ooooooo#oooooooo###ooooooooo##oo#ooooo#ooooooo#
..#ooooooo#oooooooooooooooooooooooo#ooooo#oooooooo#
.#oooooooo#oooooooooo##oooooo##oooo#ooooo#ooooo#oo#
.#oo#ooooo#oooooooooo##oooooo##oooo#oooo#ooooo#ooo#
##ooo#ooooo#ooooooooooooooooooooooo#oooo#oooo#oooo##
##oooo#ooooo#oooooooooooooooooooooo#ooo#oooooooooo##
##ooooooooooooooooooo##oooooo##ooooooooooooooooooo##
##oooooooooooo####ooo##oooooo##oo####ooooooo###ooo##
##ooo###ooooo#####ooooooooooooooo#####oooooooooooo#
.####oooooooo#####oo############o#####ooooooooo###
..##ooooooooo#####oo############o#####ooooooo###
....###oooooo#####ooooooooooooooo#####ooooo##
.......###ooo##########################ooo#
.........#ooo#oooooooooooooooooooooooo#ooo#
.........#ooo#oooooooooooooooooooooooo#ooo#
........o#ooo#oooooooo##ooo##ooooooooo#ooo#
........#oooo#ooooooooo#####oooooooooo#ooo#o
........#oooo#oooooooo##ooo##ooooooooo#oooo#
........#oooo#oooooooooooooooooooooooo#oooo#
........#oooo#oooooooooooooooooooooooo#oooo#
........#ooooo########################ooooo#
.......#ooooooooooooooooooooooooooooooooooo#o
.......#oooo##oooooooooooo#ooooooooooo##oooo#
.......#ooo#oooooooooooooo#ooooooooooooo#ooo#
.......######################################`;
const SIDE = `
.###
#####
######
.########ooo
.#o####ooo##
.#oooo####oo
.#oooooooo##
.#oooooooooo
.#oooooooooo
.#oooooooooo
.#oooooooooo
.#ooooooooo#
.#oooooooooo
.#oooooooooo
.#oooooooooo
.#oooooooooo
.#oooooooooo
.#oooooooooo
.#oooooooooo
.#oooooooooo
.###########
.###########
.#oooooooooo
.#ooo#######`;
const LEGS = `
......#o#o#o#o#
......o#o#o#o#o
......#o#o#o#o#
......o#o#o#o#o
...###########
.######o##o###o
###############
################
oooooooooooooooo
################`;
const ARM_UP = `
.....###
..########
.##oooooo##
.#oooooooo##
#o######oo##
#########oo##
#########oo##
#########oo##
#########o###
#########o##
.###########
.##########
...#########
.....##...###
...........###
............###
.............###
..............##
..............###o###
...............###o###
...............oo#oo###
...............#oo#o###
...............##o######..o
...............#########oo##
................########o####
.................#####oo######
..................###oo#######
....................oo########
..................oo########oo#
.................oo########ooo##
..................#######oooooo##
...................#####oooooooo##
....................###oooooooooo##
.....................##ooooooooooo##
.......................#ooooooooooo##
.......................##ooooooooooo#
........................##ooooooooo#o#
.........................#ooooooooo#oo#
..........................#o###oooo#ooo#
..........................##oooooooooooo#
...........................##ooooooooooo##
............................#oooooooooooo##
.............................#oooooooooooo##
..............................#oooooooooooo##
..............................##oooooooooooo
...............................##oooooooooooo
................................#oooooooooooo
.................................#ooooooooo
.................................##ooooooo
..................................##ooooo
...................................#oooo
.....................................oo`;
const ARM_MID = `
..............................oo#####...........###########
..............................oo#####################oooooooo
........................#####.oo#####oooooooooo#ooooooooooooo
##############.........#######oo#####ooooooooooo#oooooooooooo
#oooooooooooo#........oooo#####o#####oooooooooooo#ooooooooooo
#######################ooo#####o#####oooooooooooooooooooooooo
###############################o#####oooooooooooooooooooooooo
##############........oooo#####o#####oooooooooooooooooooooooo
.############..........########o#####oooooooo#ooooooooooooooo
.############...........######oo#####ooooooo#oooooooooooooooo
..##########..................oo##################ooooooooooo
....#######...................oo#####........##############
.....####`;
const ARM_DOWN = `
............................................#.oo
...........................................##oooo
..........................................##ooooo
.........................................##ooooooo
........................................#oooooooooo
......................................##oooooooooooo
.....................................##oooooooooooooo
....................................##ooooooooooooooo
...................................###oooooooooooooo
..................................#ooo##oooooooooo##
................................##ooooooooooooooo##
...............................##ooooooooooooooo#
..............................##oooooooooooooo##
.............................##oooooooooooooo##
..........................###oooooooooo#ooo##
.........................###ooooooooooo#oo##
........................#####oooooooooo#o#
......................oo######ooooooooo##
.......................oo######ooooooo##
........................o######ooooo##
......................###o######ooo##
.....................#####o######o##
....................######oo######
...................########oo#####
...................##o######o####
...................oo######.oo##
...................###o####..oo
..................###o####
................####o####
...............####
..............###
....######...###
..#############
.###ooooo#####
.##ooo###o###
##ooo########
##oo#########
#ooo#########
#oo##########
.#o##########
.#oo#########
..#o########
...##o#####
....#####`;
const FISH = `
..............####.....
...............####....
................#####..
.................######
..................#####
....................###
......................#
................##....#
.................######
....................###
..............##......#
...............########
..................#####
......................#
...................####
.......#.........######
.......##......########
.......###....#########
..#....###...##########
..##...###o.##########o
..###..###oo##########o
..###.####o###########o
..########o###########o
#..######o##oo########o
##.o#####o##oooo######o
####o###oo##ooooo#####o
.#######oo#ooo##oo####o
..######oo#oo####oo###o
...#####oo#oo#o##ooo##o
##..####oo#oo#o###oo##o
.#######.o#oo#o###oo##o
..#####..o#ooo####oo##o
...###...o##ooo##ooo##o
..........o#ooooooo###o
..........o###ooooo####
...........############
............######oo###
............######ooo##
.............#####ooo##
.............######oo##
.............##########
..............#########
..............##o###o##
..............##o###o##
..............##o##.o##
...............#.##..##
...............#.##...#
...............#.##...#
.................##....
..................#....
..................#....
..................#....`;
const JAW = `
..###............
.###.............
####.............
####.............
####.............
####.............
####.............
####.............
#####............
.####............
.#####...........
.#######.........
..####...........
..####...........
...####..........
...######........
....###..........
....####.........
.....###.........
.....######......
......####.......
.......####......
.......#####.#...
........#######..
..........#######
.............####`;
const LID = `
o.....o
oo...oo
.ooooo.`;
const FLAME = [`
...#...
..##.#.
.#####.
#######
##oo##.
##oo##.
.#####.
..###..`, `
..#....
.##.#..
.######
#######
.##oo##
.##oo##
.#####.
..###..`];
const HEART = `
...###....###...
..#####..#####..
.######..######.
.##############.
################
################
################
################
.##############.
.##############.
..############..
...##########...
....########....
.....######.....
......####......
.......##.......`;
const DRUM = `
......####.
....#######
...####.###
...###.####
...########
..########.
..#######..
.##.###....
###........
.##........`;
const ICON = [`
.#..#..#.......##.......
.#..#..#.......###......
.#..#..#.......###......
.#..#..#.......####.....
.#..#..#.......####.....
.#..#..#.......####.....
.#..#..#.......####.....
.##.#.##.......####.....
..#####........####.....
...###.........####.....
...###.........####.....
...###.........###......
...###.........###......
...###.........##.......
...###.........##.......
...###........####......
...###........####......
...###........####......
...###........####......
...###........####......
...###........####......
...###........####......
...###........####......
....#..........##.......`, `
...........#.....
...........##....
...........##....
............##...
.......##....##..
.......##....##..
........##...##..
...##...##....#..
...##....##...##.
....##...##...##.
....##...##...##.
....##...##...##.
....##...##...##.
...##....##...##.
...##...##....#..
........##...##..
.......##....##..
.......##....##..
............##...
...........##....
...........##....
...........#.....`, `
.........####...........
........######..........
........######..........
.........####...........
.........#..#...........
.........#..#...........
........##..##..........
.......##....##.........
......##......##........
......#........#........
.....##........##.......
.....#..........#.......
.....############.......
.....############.......
.....####....####.......
.....###..##..###.......
.....###.####.###.......
.....###..##..###.......
.....####....####.......
.....############.......
.....############.......
.....#..........#.......
.....##........##.......
......##########........`, `
........................
........................
.....##.........##......
.....##.........##......
......##.......##.......
......###......##.......
.......##.....##........
.......###...###........
........##...##.........
........###.##..........
.........####...........
.........###............
..........##............
.........####...........
........##.##...........
........##..##..........
.......##...###.........
......###....##.........
......##......##........
.....##.......###.......
.....##........##.......
....##..........##......
....##..........##......
........................`];
const CH = {
  '손': `
....##....
...####...
.###..###.
....##....
##########
.##.......
.##.......
.#########`,
  '님': `
##.....##
##.....##
##.....##
######.##
.......##
.########
.##....##
.########`,
  'L': `
##....
##....
##....
##....
##....
##....
######
######`,
  'V': `
##..##
##..##
##..##
##..##
##..##
######
.####.
..##..`,
  '0': `
.####.
######
##..##
##..##
##..##
##..##
######
.####.`,
  '1': `
..###.
.####.
#####.
..###.
..###.
..###.
######
######`,
  '2': `
#####.
######
...###
.#####
#####.
###...
######
######`,
  '3': `
#####.
######
...###
.#####
...###
...###
######
#####.`,
  '4': `
##.###
##.###
##.###
######
######
...###
...###
...###`,
  '5': `
######
######
###...
#####.
######
...###
######
#####.`,
  '6': `
.#####
######
###...
#####.
######
##.###
######
.####.`,
  '7': `
######
######
...###
...###
..###.
..###.
.###..
.###..`,
  '8': `
.####.
######
##..##
.####.
######
##..##
######
.####.`,
  '9': `
.####.
######
###.##
######
.#####
...###
######
#####.`,
  '/': `
.....#
....#.
....#.
...#..
..#...
.#....
.#....
#.....`,
  'H': `
##..##
##..##
##..##
######
######
##..##
##..##
##..##`,
  'P': `
#####.
######
##..##
##..##
######
#####.
##....
##....`,
  'K': `
##..##
##.###
#####.
####..
####..
#####.
##.###
##..##`,
  'R': `
#####.
######
##..##
##..##
#####.
#####.
##.###
##..##`,
  'h': `
##.##
##.##
#####
##.##
##.##`,
  'p': `
####.
##.##
####.
##...
##...`,
  'k': `
##.##
####.
###..
####.
##.##`,
  'r': `
####.
##.##
####.
####.
##.##`,
  'M': `
##...##
###.###
#######
#######
##.#.##
##...##
##...##
##...##`,
  'I': `
####
####
.##.
.##.
.##.
.##.
####
####`,
  'S': `
.#####
######
###...
#####.
.#####
...###
######
#####.`,
};
