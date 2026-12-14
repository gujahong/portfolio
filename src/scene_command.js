import { A, sleep, clamp, lerp, rnd, pick, make, img, canvas } from './stagekit.js';
export const images = ['command_field', 'command_console', 'command_sprites', 'command_wires', 'command_items', 'command_orange_face', 'command_violet_face'];
const W = 1390, H = 782, VH = 626, S = 1.8;
const SP = { a0: [197, 526, 83, 125, 41.9, 105.2], a1: [565, 526, 87, 123, 42.1, 104.3], a2: [826, 526, 106, 122, 58, 104.9], a3: [193, 664, 95, 114, 48.1, 102.3], a4: [654, 526, 84, 123, 42.2, 104.2], b0: [282, 526, 83, 125, 42.2, 105.2], b1: [934, 526, 89, 122, 45, 104.4], b2: [1025, 526, 106, 121, 58.2, 104.3], b3: [0, 664, 94, 120, 46.7, 102.3], b4: [740, 526, 84, 123, 42.4, 103.9], base: [0, 0, 399, 314, 201.4, 263.5], c0: [677, 316, 193, 139, 97.4, 113], c1: [872, 316, 191, 136, 95.9, 110], c2: [480, 316, 195, 140, 96.8, 113.5], c3: [0, 526, 195, 136, 97.5, 110.6], c4: [367, 526, 196, 124, 98, 97.5], c5: [276, 316, 202, 147, 101.2, 121], depot: [0, 316, 274, 208, 137, 153.9], oven: [766, 0, 393, 301, 196.2, 237.9], s0: [588, 786, 161, 83, 82.4, 40.5], s1: [751, 786, 161, 83, 80.8, 40.7], s2: [0, 786, 166, 91, 82.7, 45.2], s3: [265, 786, 163, 84, 80.6, 41.7], s4: [430, 786, 156, 84, 78.2, 42.5], s5: [914, 786, 161, 79, 81.9, 39.3], soup: [401, 0, 363, 304, 184.2, 254.2], t0: [476, 664, 81, 111, 41.6, 106.4], t1: [389, 664, 85, 112, 41.9, 104.6], t2: [96, 664, 95, 114, 55.2, 106.1], t3: [643, 664, 86, 110, 45.9, 103], t4: [559, 664, 82, 111, 41.5, 104], w0: [731, 664, 103, 109, 54.6, 94.9], w1: [290, 664, 97, 112, 48.8, 92.7], w2: [836, 664, 80, 95, 41.5, 92.9], w3: [168, 786, 95, 90, 44.7, 88.2], w4: [918, 664, 93, 92, 49.1, 90.5] };
const FR = [[2, -1], [1, -1], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [3, -1]];
const MUZ = [[-3, -14], [-20, -19], [-29, -25], [-24, -31], [-9, -32]];
const CLAW = [[23, -5], [23, -11], [-15, -5], [-22, -7], [0, -20]];
const JET = [[0, -30], [17, -34], [20, -22], [21, -20], [0, -14]];
const BASE = { n: 'base', x: 915, y: 322, cy: -34, rx: 102, ry: 52, hp: 1500 };
const SOUP = { n: 'soup', x: 690, y: 172, cy: -20, rx: 98, ry: 50 };
const DEPOTS = [{ n: 'depot', x: 112, y: 262, cy: -14, rx: 74, ry: 38 }, { n: 'depot', x: 112, y: 366, cy: -14, rx: 74, ry: 38 }];
const OVEN = { n: 'oven', x: 900, y: 642, cy: -14, rx: 100, ry: 50 };
const SALTS = [[1206, 166, 5], [1264, 220, 1], [1198, 266, 2], [1256, 322, 0], [1194, 368, 3], [1260, 420, 4], [1202, 464, 5], [1264, 516, 1]];
const ROCKS = SALTS.flatMap(([x, y, i], j) => [{ n: `c${i}`, x, y, k: 0.96 }, { n: `c${(i + 2) % 6}`, x: x + (j % 2 ? -26 : 30), y: y - 17, f: -1, k: 0.74 }]);
const SQUAD = [[-70, -54], [-14, -62], [42, -54], [-102, -12], [-46, -16], [12, -13], [68, -14], [-72, 31], [-16, 34], [44, 28]];
const SPOTS = [[340, 312], [392, 208], [256, 246], [424, 392], [310, 350], [352, 258]];
const SAUCE = [['#d8261a', ['s0', 's1']], ['#f1b31c', ['s2']], ['#6f9416', ['s3']], ['#2b45c4', ['s4']], ['#9b2fa8', ['s5']]];
const POKE = {
  w: ['주방, 준비 끝!', '접시 나릅니다!', '왜요? 저 바빠요.', '그만 좀 누르세요!', '…간지러워요.'],
  t: ['색 장전 완료!', '어디에 칠할까요?', '그거 제 구름 머리예요.', '자꾸 누르면 보라색 됩니다?', '…한 번만 더요.'],
};
const RING = '<circle cx="21" cy="21" r="18" class="o"/>';
const ICON = {
  move: `${RING}<path d="M8 17.8h14v-7.6L35 21 22 31.8v-7.6H8z"/>`,
  stop: `${RING}<path d="M13.2 9.2l7.8 7.8 7.8-7.8 4 4-7.8 7.8 7.8 7.8-4 4-7.8-7.8-7.8 7.8-4-4 7.8-7.8-7.8-7.8z"/>`,
  aim: '<path d="M1 1h12v4.5H5.5V13H1zM29 1h12v12h-4.5V5.5H29zM1 29h4.5v7.5H13V41H1zM36.5 29H41v12H29v-4.5h7.5zM17 1h8v9h-8zM17 32h8v9h-8zM1 17h9v8H1zM32 17h9v8h-9zM21 14.5c3 4 4.6 5.8 4.6 8.2a4.6 4.6 0 01-9.2 0c0-2.4 1.6-4.2 4.6-8.2z"/>',
  fix: '<path d="M4 9.5a6 6 0 019.5-4.8 6 6 0 012.2 7.3L21 17.3l9.6-9.6 1-5.2 3.4 3.4L38.6 2.4 41 4.8 37.5 8.4 41 11.8l-5.2 1L26.2 22.4 38.5 34.7a3.4 3.4 0 01-4.8 4.8L21.4 27.2 9.5 39.1a3.4 3.4 0 01-4.8-4.8L16.6 22.4 11 16.8A6 6 0 014 9.5z"/>',
  salt: '<path d="M2 40l1-9 2.5 2L6 24l4 6 2-9 3.5 8 4-4-.5 7.5 5-1.5-3 5 4 4zM29 2.5l10.5 10.5-6 6L23 8.5zM23 11.5l7.5 7.5-3 1.5-6-6zM20 17.5l2 2-2.5 2.5-2-2zM9 12l2.5 2.5L9 17l-2.5-2.5zM13.5 5.5l2 2-2 2-2-2zM25 25l2 2-2 2-2-2z"/>',
  serve: '<path d="M16.5 2.8v5.7A13 13 0 009.2 27l4-2.6V37L2.5 31l3-1.9A18.6 18.6 0 0116.5 2.8zM25.5 39.2v-5.7A13 13 0 0032.8 15l-4 2.6V5L39.5 11l-3 1.9a18.6 18.6 0 01-11 26.3z"/><circle cx="21" cy="5.5" r="4.5"/><circle cx="21" cy="36.5" r="4.5"/><ellipse cx="21" cy="21" rx="7" ry="4.2"/>',
  pot: '<path d="M18 4h6v3.5h-6zM7 9h28v4H7zM8 15h26v17a6 6 0 01-6 6H14a6 6 0 01-6-6zM1 18h5v9H1zM36 18h5v9h-5z"/>',
  hat: '<path d="M10 24A8.5 8.5 0 0111 7.5a10.5 10.5 0 0120 0A8.5 8.5 0 0132 24v4H10zM10 31h22v7H10z"/>',
  patrol: `${RING}<path d="M9.5 20.5L20 10l3 3 3.5-3.5.5 10.5L16.5 19.5 20 16l-7.5 7.5zM32.5 21.5L22 32l-3-3-3.5 3.5L15 22l10.5.5L22 26l7.5-7.5z"/>`,
  hold: `${RING}<path d="M21 17.5l-4.5-7.5h9zM24.5 21l7.5-4.5v9zM21 24.5l4.5 7.5h-9zM17.5 21L10 25.5v-9z"/>`,
  spice: '<path d="M27 2.5c2.5.5 4 2 4 4.5 5 1.5 7.5 5 7.5 9.5C38.5 29 24 40 3 39.5 15.5 35.5 20 28 20 18c0-6 2.5-10 7-11 .5-1.8.5-3 0-4.5z"/>',
  rally: '<circle cx="7.5" cy="8" r="6"/><circle cx="34.5" cy="34" r="6"/><path d="M12.5 12.5L25 14l-3.9 3.9 8.3 8.2-4.2 4.2-8.2-8.3-3.9 3.9z"/>',
  cancel: `${RING}<path d="M31.5 7.5l3.8 3.8-24.6 24.6-3.8-3.8z"/>`,
};
const CARD = { worker: ['move', 'stop', 'aim', 'fix', 'salt', 'serve', 'pot', 'hat'], group: ['move', 'stop', 'aim', 'patrol', 'hold', 0, 'spice'], base: ['robot', 0, 0, 0, 0, 'rally', 0, 0, 'cancel'], none: [] };
const O = 'M3 0H7Q10 0 10 3V11Q10 14 7 14H3Q0 14 0 11V3Q0 0 3 0Z';
const DIG = { 0: O, 1: 'M3.5 2.8L7 0V14', 2: 'M0 3.4V3Q0 0 3 0H7Q10 0 10 3V4Q10 7 7 7H3Q0 7 0 10V14H10', 3: 'M0 3Q0 0 3 0H7Q10 0 10 3V4Q10 6.8 7.5 6.8H4.5M7.5 6.8Q10 6.8 10 10V11Q10 14 7 14H3Q0 14 0 11', 4: 'M8 14V0L0 9.6H10.6', 5: 'M10 0H.4V6H7Q10 6 10 9V11Q10 14 7 14H3Q0 14 0 11', 6: 'M10 3Q10 0 7 0H3Q0 0 0 3V11Q0 14 3 14H7Q10 14 10 11V9.4Q10 6.4 7 6.4H0', 7: 'M0 0H10V1.2L4 14', 8: 'M3 0H7Q9.6 0 9.6 2.4V4.4Q9.6 6.8 7 6.8H3Q.4 6.8 .4 4.4V2.4Q.4 0 3 0ZM3 6.8H7Q10 6.8 10 9.6V11.2Q10 14 7 14H3Q0 14 0 11.2V9.6Q0 6.8 3 6.8Z', 9: 'M0 11Q0 14 3 14H7Q10 14 10 11V3Q10 0 7 0H3Q0 0 0 3V4.6Q0 7.6 3 7.6H10', '/': 'M0 14L6.5 0', ':': 'M1 4V5.4M1 9.4V10.8' };
function num(el, text) {
  text = String(text);
  if (el._t === text) return;
  el._t = text;
  let x = 0, p = '';
  for (const ch of text) { p += `<path transform="translate(${x})" d="${DIG[ch]}"/>`; x += ch === '/' ? 10.5 : ch === ':' ? 5.5 : 14; }
  el.innerHTML = `<svg viewBox="-2 -2 ${x} 18"><g class="e">${p}</g><g>${p}</g></svg>`;
}
const WIDE = ['M3 4H28Q31 4 31 7V10Q31 13 27 13H13M27 13Q31 13 31 16V19Q31 22 28 22H3', 'M25 24V3L4 17H32', 'M31 4H5V11H27Q31 11 31 15V18Q31 22 27 22H3'];
const at = (x, y, w, h) => `style="--x:${x};--y:${y};--w:${w};--h:${h}"`;
const toward = (dx, dy) => (Math.round(Math.atan2(dy / 0.8, dx) / (Math.PI / 4)) + 8) & 7;
const rim = (b, x, y, pad = 0) => { const dx = x - b.x, dy = y - (b.y + b.cy), k = 1 / Math.hypot(dx / (b.rx + pad), dy / (b.ry + pad)); return [b.x + dx * k, b.y + b.cy + dy * k]; };
function blob(stops) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  c.width = c.height = 64;
  stops.forEach(([k, col]) => r.addColorStop(k, col));
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return c;
}
export function commandScene(c, G) {
  const { root, sfx, stage } = c;
  let gone = false, fast = false, T = 0;
  root.style.setProperty('--wires', `url("${A('command_wires')}")`);
  root.style.setProperty('--items', `url("${A('command_items')}")`);
  const view = make('div', 'cm-view', root);
  img('command_field', '', view).decoding = 'sync';
  const world = canvas('', view, W, VH), g = world.getContext('2d');
  const say = make('div', 'cm-say', root);
  const res = [...make('div', 'cm-res', root, [0, 1, 2].map((i) => `<span><i class="cm-item" style="--n:${i}"></i><b class="cm-num"></b></span>`).join('')).children].map((s) => s.lastChild);
  const con = make('div', 'cm-con', root);
  img('command_console', 'cm-frame', con).decoding = 'sync';
  const mini = canvas('cm-at', con, 316, 315), panel = make('div', 'cm-panel', con), face = canvas('cm-at cm-face', con, 161, 182);
  mini.style.cssText = '--x:8;--y:565;--w:211.5;--h:210.5';
  face.style.cssText = '--x:680;--y:675.5;--w:80.5;--h:91';
  make('div', '', con, `<svg class="cm-at cm-sign" ${at(33, 534, 51, 16)} viewBox="0 0 51 16"><path d="M0 1h3v14H0zM5 1h9v14H5zM15 3l6-1.5 5 2-5 4 3 2.5 5-3 8 5-2 2.5-1.5-1-1 2-2-1-1 1.5-2.5-1.5-2 1-8-3h-1.5zM27 3l3-1.5 7 1.5v8L29 5.5l-4 2.5-1-1zM38 1h1.5v14H38zM41 1h10v14H41zM43 3v10h2V3zM47 3v10h2V3z" fill-rule="evenodd"/></svg>
    <svg class="cm-at cm-sign" ${at(140, 534, 47, 16)} viewBox="0 0 47 16"><circle cx="23.5" cy="7" r="3.2"/><path d="M22 10h3v6h-3z"/><path class="w" d="M17 3q-3 5 0 10M30 3q3 5 0 10M12 2q-4 6 0 12M35 2q4 6 0 12M7 1q-5 7 0 14M40 1q5 7 0 14M2.5 .5q-4 7.5 0 15M44.5 .5q4 7.5 0 15"/></svg>
    <b class="cm-at cm-num cm-speed" ${at(364, 593, 34, 13)}></b><b class="cm-at cm-num cm-clock" ${at(547, 593, 46, 13)}></b>`);
  const speedEl = con.querySelector('.cm-speed'), clockEl = con.querySelector('.cm-clock');
  const cells = Array.from({ length: 9 }, (_, i) => make('i', 'cm-at cm-cell', con));
  cells.forEach((e, i) => { e.style.cssText = `--x:${[826, 900, 975][i % 3]};--y:${[583, 649, 713][(i / 3) | 0]};--w:58.5;--h:56.5`; });
  const noise = canvas('cm-noise', root, 320, 180);
  const pic = (n) => { const i = new Image(); i.src = A(n); return i; };
  const sheet = pic('command_sprites'), items = pic('command_items'), faces = { orange: pic('command_orange_face'), violet: pic('command_violet_face') };
  let atlas = null, dark = null;
  function bake() {
    if (dark || !sheet.naturalWidth) return;
    const copy = (black) => { const a = canvas('', null, sheet.naturalWidth, sheet.naturalHeight), q = a.getContext('2d'); q.drawImage(sheet, 0, 0); if (black) { q.globalCompositeOperation = 'source-in'; q.fillRect(0, 0, a.width, a.height); } return a; };
    atlas = copy();
    dark = copy(true);
  }
  const JETS = blob([[0, 'rgba(255,244,200,1)'], [0.18, 'rgba(255,206,96,.96)'], [0.42, 'rgba(244,150,36,.62)'], [0.7, 'rgba(214,104,16,.2)'], [1, 'rgba(190,84,8,0)']]);
  const ARC = blob([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(190,232,255,.95)'], [0.5, 'rgba(70,150,255,.35)'], [1, 'rgba(40,110,255,0)']]);
  const PUFF = { green: blob([[0, 'rgba(150,220,70,.55)'], [0.5, 'rgba(96,180,40,.3)'], [1, 'rgba(60,140,30,0)']]), white: blob([[0, 'rgba(236,238,236,.5)'], [0.5, 'rgba(210,212,212,.24)'], [1, 'rgba(190,190,190,0)']]) };
  function spr(n, x, y, f = 1, k = 1) {
    const s = SP[n], q = k / S;
    if (f > 0) { g.drawImage(atlas, s[0], s[1], s[2], s[3], x - s[4] * q, y - s[5] * q, s[2] * q, s[3] * q); return; }
    g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(atlas, s[0], s[1], s[2], s[3], -s[4] * q, -s[5] * q, s[2] * q, s[3] * q); g.restore();
  }
  function shadow(n, x, y, f = 1, up = 0, k = 1) {
    if (!dark) return;
    const s = SP[n];
    g.save(); g.translate(x - up * 0.7, y - up * 0.15); g.transform(f * k, 0, 0.56 * k, 0.36 * k, 0, 0);
    g.drawImage(dark, s[0], s[1], s[2], s[3], -s[4] / S, -s[5] / S, s[2] / S, s[3] / S);
    g.restore();
  }
  const plan = [];
  const after = (sec, f) => plan.push([T + sec, f]);
  const count = { salt: 26, soup: 96, served: 0, painted: 0 };
  const team = [];
  function unit(k, x, y, more) {
    const u = { k, x, y, tx: x, ty: y, dir: 3, face: 3, turn: 0, v: 0, walk: 0, kick: 0, look: rnd(1, 7), sway: rnd(0, 7), hp: 1, pokes: 0, spd: k === 'w' ? rnd(158, 176) : rnd(96, 108), ...more };
    team.push(u);
    return u;
  }
  const go = (u, x, y, then = null) => { u.tx = x; u.ty = y; u.then = then; };
  function work(u, back = false) {
    const j = u.job;
    if (back) { u.carry = j.carry; go(u, ...j.to, () => { u.carry = 0; j.done(u); u.wait = j.rest || 0.08; u.next = () => work(u); }); return; }
    go(u, ...j.from, () => { u.face = j.look; u.wait = j.dig; u.busy = !j.hide; u.hide = j.hide; u.next = () => { u.busy = u.hide = false; work(u, true); }; });
  }
  const worker = (job) => unit('w', ...job.to, { job, mined: 0 });
  const one = worker({ from: [206, 372], to: [BASE.x - 122, BASE.y + 26], dig: 0.7, rest: 0.35, look: 4, carry: 8, quiet: true, done: (u) => { count.served++; if (picked === u) line(); } });
  one.name = '조리 로봇 1호';
  function miner(i) {
    const [sx, sy] = SALTS[i], from = [sx - 58, sy - 4 + (i % 2 ? 6 : 0)];
    return worker({ from, to: rim(BASE, sx, sy - 10, 15), dig: rnd(2.5, 3.1), look: 0, carry: 9, done: (u) => { u.mined += 8; if (picked === u) line(); count.salt += 8; if (count.salt >= 50) count.salt -= 50; } });
  }
  const miners = [0, 2, 3, 4, 5, 6].map(miner);
  const cooks = [0, 1].map((i) => worker({ from: [SOUP.x + 70, SOUP.y + 22], to: rim(BASE, 800 + i * 20, 210, 14), dig: 1.5, hide: true, look: 4, carry: 10, done: () => { count.soup += 8; } }));
  const squadAt = { x: 592, y: 300 };
  const squad = SQUAD.map(([x, y], i) => unit('t', squadAt.x + x, squadAt.y + y, { face: pick([2, 3, 3, 4]), hp: i === 4 ? 0.5 : i === 8 ? 0.85 : 1 }));
  const patrol = [[-52, -12], [-8, -18], [36, -12], [-34, 18], [10, 16], [54, 20]].map(([x, y]) => unit('t', 330 + x, 112 + y, { ox: x, oy: y }));
  [[214, 448], [262, 432], [238, 482], [298, 470], [322, 440]].forEach(([x, y]) => unit('t', x, y, { face: pick([1, 2, 3]) }));
  function march(i = 0) { const [x, y] = [[500, 96], [300, 118]][i % 2]; patrol.forEach((u) => go(u, x + u.ox, y + u.oy)); after(rnd(6.5, 8), () => march(i + 1)); }
  let picked = null, card = 'none', hot = -1, faceKey = '', faceT = 0, talk = 0, build = 0.35;
  const wire = (n, p, cls = '') => `<i class="cm-at cm-wire ${cls}" data-n="${n}" ${p}></i>`;
  const info = (name, rows) => `<p class="cm-at cm-name" ${at(400, 632, 230, 20)}>${name}</p>${rows.map((r, i) => `<p class="cm-at" ${at(400, 659 + i * 23, 230, 18)}>${r}</p>`).join('')}`;
  const gear = (x, n) => `<i class="cm-at cm-up" ${at(x, 716, 57, 57)}><i class="cm-item" style="--n:${n}"></i><b class="cm-num" data-t="0"></b></i>`;
  const PANEL = {
    none: () => '',
    worker: (u) => wire('orange', at(287, 634, 88, 101)) + `<b class="cm-at cm-num cm-hp" data-t="60/60" ${at(285, 739, 72, 13)}></b>` + info(u.name || '조리 로봇', ['견습', `나른 ${u.job.quiet ? '접시' : '소금'}:&nbsp;<b class="cm-n"></b>`]) + gear(394, 3) + gear(459, 4),
    trooper: (u) => wire('violet', at(292, 634, 77, 101)) + `<b class="cm-at cm-num cm-hp" data-t="${Math.round(u.hp * 40)}/40" ${at(285, 739, 72, 13)}></b>` + info('소스 대포병', ['보조', '칠한 바닥:&nbsp;<b class="cm-n"></b>']) + gear(394, 3) + gear(459, 5),
    group: () => squad.map((u, i) => `<i class="cm-at cm-box" ${at(274 + 58.4 * (i % 6), 645 + 60 * ((i / 6) | 0), 53, 54)}></i>${wire('mini', at(282.5 + 58.4 * (i % 6), 648.5 + 60 * ((i / 6) | 0), 36, 46.7), u.hp < 0.6 ? 'hurt' : '')}`).join(''),
    base: () => wire('base', at(275, 641, 110, 88)) + `<b class="cm-at cm-num cm-hp" data-t="1500/1500" ${at(268, 739, 108, 13)}></b>` + info('냄비 사령부', ['']) + `<p class="cm-at" ${at(462, 666, 172, 18)}>조리 중</p><i class="cm-at cm-bar" ${at(462, 697, 173, 13)}><i></i></i>`
      + [0, 1, 2, 3, 4].map((i) => `<i class="cm-at cm-q${i === 0 ? ' down' : i === 4 ? ' end' : ''}" ${at(i ? 397.5 + 63.7 * (i - 1) : 397.5, i ? 720 : 656, 56, 56)}>${i < 2 ? '<i class="cm-item" style="--n:6"></i>' : `<svg viewBox="0 0 34 26"><path d="${WIDE[i - 2]}"/></svg>`}${i === 1 ? '<b class="cm-num" data-t="2"></b>' : ''}</i>`).join(''),
  };
  function line() { const n = panel.querySelector('.cm-n'); if (n) n.textContent = card === 'worker' ? (picked.job.quiet ? count.served : picked.mined) : count.painted; }
  function select(kind, u = null) {
    for (const v of team) v.sel = kind === 'group' ? squad.includes(v) : v === u;
    BASE.sel = kind === 'base';
    picked = u;
    card = kind;
    barN = -1;
    panel.innerHTML = PANEL[kind](u);
    panel.querySelectorAll('[data-t]').forEach((e) => num(e, e.dataset.t));
    line();
    const set = CARD[kind === 'trooper' ? 'group' : kind];
    cells.forEach((e, i) => { const n = set[i]; e.classList.toggle('on', !!n); e.innerHTML = !n ? '' : n === 'robot' ? '<i class="cm-item" style="--n:6"></i>' : `<svg viewBox="0 0 42 42">${ICON[n]}</svg>`; });
    press(-1);
  }
  function press(i) { if (i === hot) return; hot = i; cells.forEach((e, k) => e.classList.toggle('hot', k === i)); }
  const portrait = (k) => { if (k === faceKey) return; faceKey = k; faceT = 0.2; };
  const shots = [], flashes = [], stains = [], bits = [], marks = [], puffs = [];
  function fire(u, x, y, hue) {
    u.face = u.dir = toward(x - u.x, y - u.y);
    u.kick = 1;
    const [n, f] = FR[u.dir], sx = u.x + MUZ[n][0] * f, sy = u.y + MUZ[n][1], d = Math.hypot(x - sx, y - sy);
    shots.push({ sx, sy, x, y, hue, t: 0, d: 0.14 + d / 900, up: 14 + d * 0.11 });
    flashes.push({ x: sx, y: sy, a: Math.atan2(y - sy, x - sx), t: 0 });
  }
  function land(s) {
    const [col, list] = SAUCE[s.hue];
    stains.push({ n: pick(list), x: s.x, y: s.y, f: Math.random() < 0.5 ? 1 : -1, k: rnd(0.72, 1.12), t: 0 });
    if (stains.length > 46) stains.splice(0, stains.length - 46);
    count.painted++;
    for (let i = 0; i < 7; i++) { const a = rnd(0, 6.28), v = rnd(30, 95); bits.push({ x: s.x, y: s.y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rnd(50, 120), r: rnd(1.1, 2.8), col, t: 0, d: 0.6 }); }
    for (let i = 0; i < 4; i++) { const a = rnd(0, 6.28); bits.push({ x: s.x, y: s.y - 2, z: 0, vx: Math.cos(a) * rnd(60, 150), vy: Math.sin(a) * rnd(40, 90), vz: 20, r: 0, col: '#ffd98a', t: 0, d: 0.2 }); }
  }
  let volleys = 0, painting = false, shotT = -9;
  function shoot(x, y) {
    const hue = volleys % SAUCE.length, loud = [1, 1, 1, 0.5, 0.5, 0.5][volleys] || 0.22;
    volleys++;
    shotT = T;
    marks.push({ x, y, t: 0 });
    if (card === 'group') press(2);
    squad.forEach((u, i) => { for (const k of [0, 1]) after(0.2 + k * 0.62 + i * 0.045 + rnd(0, 0.04), () => {
      const a = rnd(0, 6.28), q = Math.sqrt(Math.random());
      fire(u, x + Math.cos(a) * q * 72, y + Math.sin(a) * q * 36, hue);
      if (i % 4 === 0 && loud > 0.4) sfx.pop();
    }); });
    [0.55, 0.85, 1.2].forEach((t) => after(t, () => sfx.sample('splat', { vol: 0.36 * loud, rate: rnd(0.85, 1.2), pan: (x / W - 0.5) * 1.2 })));
    after(1.9, () => { if (card === 'group') press(1); });
  }
  function volley() { if (!painting) return; if (T - shotT > 3.3) shoot(...SPOTS[volleys % SPOTS.length]); after(0.25, volley); }
  let ptr = null, drag = null;
  function step(dt) {
    T += dt;
    for (let i = plan.length - 1; i >= 0; i--) if (plan[i][0] <= T) plan.splice(i, 1)[0][1]();
    for (const u of team) {
      if (u.wait > 0) { u.wait -= dt; if (u.wait <= 0 && u.next) { const f = u.next; u.next = null; f(); } }
      const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy), run = d > 1.2 && !(u.wait > 0);
      u.v = lerp(u.v, run ? (u.k === 'w' ? Math.min(u.spd, 46 + d * 5) : u.spd) : 0, Math.min(1, dt * (u.k === 'w' ? 7 : 16)));
      if (run) {
        u.face = toward(dx, dy);
        const m = Math.min(d, u.v * dt);
        u.x += dx / d * m; u.y += dy / d * m; u.walk += m;
        if (!u.job || u.away) for (const b of [BASE, SOUP, ...DEPOTS]) {
          const px = u.x - b.x, py = u.y - (b.y + b.cy), k = Math.hypot(px / (b.rx + 14), py / (b.ry + 10));
          if (k < 1 && k > 0) { const s = (dx * -py + dy * px) > 0 ? 1 : -1; u.x = b.x + px / k + -py / (b.ry + 10) * s * 1.4; u.y = b.y + b.cy + py / k + px / (b.rx + 14) * s * 1.4; }
        }
      } else {
        if (u.then && !(u.wait > 0)) { const f = u.then; u.then = null; f(); }
        if (u.k === 't' && (u.look -= dt) < 0) { u.look = rnd(2.5, 8); if (!painting || !u.sel) u.face = (u.face + pick([-1, 1]) + 8) & 7; }
      }
      u.turn -= dt;
      if (u.dir !== u.face && u.turn <= 0) { u.dir = (u.dir + (((u.face - u.dir + 8) & 7) <= 4 ? 1 : 7)) & 7; u.turn = 0.045; }
      u.kick = Math.max(0, u.kick - dt * 9);
      if (u.busy && u.k === 'w' && !u.job.quiet && Math.random() < dt * 14) { const [n, f] = FR[u.dir], a = rnd(0, 6.28); bits.push({ x: u.x + CLAW[n][0] * f, y: u.y + CLAW[n][1], z: 0, vx: Math.cos(a) * 60, vy: Math.sin(a) * 40, vz: 40, r: 0, col: '#bfe6ff', t: 0, d: 0.22 }); }
    }
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt / s.d; if (s.t >= 1) { shots.splice(i, 1); land(s); } }
    const old = (list, f) => { for (let i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (list[i].t > (f || list[i].d)) list.splice(i, 1); } };
    old(flashes, 0.1); old(stains, 11); old(bits); old(marks, 0.55); old(puffs);
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 320 * dt; b.z = Math.max(0, b.z + b.vz * dt); if (b.r && b.z === 0) b.vx = b.vy = 0; }
    if (Math.random() < dt * 5) puffs.push({ c: 'green', x: SOUP.x + 34 + rnd(-16, 16), y: SOUP.y - 62, vy: -15, r: rnd(12, 20), t: 0, d: 2.6 });
    if (Math.random() < dt * 3) puffs.push({ c: 'white', x: BASE.x - 34, y: BASE.y - 142, vy: -17, r: rnd(8, 13), t: 0, d: 2.2 });
    if (Math.random() < dt * 4) puffs.push({ c: 'white', x: OVEN.x + pick([50, 76]), y: OVEN.y - 124, vy: -15, r: rnd(9, 14), t: 0, d: 2.2 });
    for (const p of puffs) { p.y += p.vy * dt; p.x -= 5 * dt; }
    build += dt / 14;
    if (build >= 1) build = 0;
  }
  const life = (x, y, w, n, k) => {
    g.fillStyle = '#040805'; g.fillRect(x - w / 2 - 1.2, y, w + 2.4, 6.8);
    const s = w / n;
    for (let i = 0; i < n; i++) { const on = i / n < k; g.fillStyle = on ? (k < 0.6 ? '#b9a72a' : '#229140') : '#1b2a1c'; g.fillRect(x - w / 2 + i * s + 0.4, y + 1.2, s - 0.9, 4.4); if (on) { g.fillStyle = 'rgba(190,255,190,.28)'; g.fillRect(x - w / 2 + i * s + 0.4, y + 1.2, s - 0.9, 1.7); } }
  };
  const loop = (x, y, rx, ry, col, w) => { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = w + 1.3; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  function draw() {
    const k = world.width / W;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, VH);
    if (!dark) return;
    for (const s of stains) { g.globalAlpha = clamp((11 - s.t) / 1.6) * 0.95; const p = s.t < 0.11 ? 0.45 + s.t / 0.11 * 0.65 : 1.1 - 0.1 * clamp((s.t - 0.11) / 0.12); spr(s.n, s.x, s.y, s.f, s.k * p); }
    g.globalAlpha = 0.46;
    for (const b of [BASE, SOUP, ...DEPOTS, OVEN]) shadow(b.n, b.x, b.y);
    ROCKS.forEach((o) => shadow(o.n, o.x, o.y, 1, 0, o.k));
    const shown = team.filter((u) => !u.hide);
    for (const u of shown) {
      const [n, f] = FR[u.dir];
      u.pose = `${u.k === 'w' ? 'w' : u.v > 30 ? ['a', 't', 'b', 't'][Math.floor(u.walk / 13) % 4] : 't'}${n}`;
      u.f = f; u.n0 = n;
      u.up = u.k === 'w' ? 5 + Math.sin(T * 3.2 + u.sway) * 1.3 : 0;
      shadow(u.pose, u.x, u.y, f, u.up);
    }
    g.globalAlpha = 1;
    if (BASE.sel) loop(BASE.x, BASE.y + BASE.cy, 116, 62, '#2c9a45', 1.2);
    for (const u of shown) if (u.sel) loop(u.x, u.y - 1, 23, 13.5, '#2bb548', 1.3);
    const all = [BASE, SOUP, ...DEPOTS, OVEN, ...ROCKS, ...shown].sort((a, b) => a.y - b.y);
    for (const o of all) {
      if (o.n) { spr(o.n, o.x, o.y, o.f || 1, o.k || 1); continue; }
      const y = o.y - o.up, ux = o.kick * -Math.cos(o.dir * Math.PI / 4) * 2.6, uy = o.kick * -Math.sin(o.dir * Math.PI / 4) * 1.6;
      const jet = o.k === 'w' && o.v > 24, back = o.n0 < 3 && o.n0 !== 2;
      const glow = () => { const r = (20 + (c.reduce() ? 0 : Math.sin(T * 41 + o.sway) * 2.5)) * clamp(o.v / 120, 0.5, 1); g.drawImage(JETS, o.x + JET[o.n0][0] * o.f - r, y + JET[o.n0][1] - r * 0.75, r * 2, r * 1.8); };
      const load = () => { const s = o.carry === 8 ? 25 : 21, [cx, cy] = [[0, 2], [-17, -2], [-24, -8], [-18, -17], [0, -24]][o.n0]; g.drawImage(items, o.carry * 80, 0, 80, 80, o.x + cx * o.f - s / 2, y + cy - s * 0.8, s, s); };
      if (jet && back) glow();
      if (o.carry && o.n0 > 2) load();
      spr(o.pose, o.x + ux, y + uy, o.f);
      if (o.carry && o.n0 < 3) load();
      if (jet && !back) glow();
    }
    g.globalCompositeOperation = 'lighter';
    for (const u of shown) if (u.busy && !u.job.quiet) { const r = c.reduce() ? 12 : 8 + Math.random() * 13; g.drawImage(ARC, u.x + CLAW[u.n0][0] * u.f - r + 4, u.y - u.up + CLAW[u.n0][1] - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over';
    for (const p of puffs) { const q = p.t / p.d, r = p.r * (0.6 + q); g.globalAlpha = Math.sin(Math.PI * Math.sqrt(q)) * 0.85; g.drawImage(PUFF[p.c], p.x - r, p.y - r, r * 2, r * 2); }
    g.globalAlpha = 1;
    if (BASE.sel) life(BASE.x, BASE.y + 40, 178, 40, 1);
    for (const u of shown) if (u.sel) life(u.x, u.y + 15, 37, 7, u.hp);
    for (const s of shots) {
      for (let j = 3; j >= 0; j--) { const q = Math.max(0, s.t - j * 0.055), r = 5.4 - j * 1.15; g.globalAlpha = 1 - j * 0.2; g.fillStyle = SAUCE[s.hue][0]; g.beginPath(); g.arc(lerp(s.sx, s.x, q), lerp(s.sy, s.y, q) - Math.sin(q * Math.PI) * s.up, r, 0, 7); g.fill(); if (!j) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(lerp(s.sx, s.x, q) - 1.5, lerp(s.sy, s.y, q) - Math.sin(q * Math.PI) * s.up - 1.9, 1.4, 0, 7); g.fill(); } }
      g.globalAlpha = 1;
    }
    for (const b of bits) {
      g.globalAlpha = 1 - (b.t / b.d) ** 2;
      if (b.r) { g.fillStyle = b.col; g.beginPath(); g.arc(b.x, b.y - b.z, b.r, 0, 7); g.fill(); } else { g.strokeStyle = b.col; g.lineWidth = 1.3; g.beginPath(); g.moveTo(b.x, b.y - b.z); g.lineTo(b.x - b.vx * 0.03, b.y - b.z - b.vy * 0.03); g.stroke(); }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';
    if (!c.reduce()) for (const f of flashes) {
      g.save(); g.translate(f.x, f.y); g.rotate(f.a); const r = 1 - f.t / 0.12; g.drawImage(JETS, -9 * r, -7 * r, 34 * r, 14 * r); g.drawImage(JETS, -9 * r, -9 * r, 18 * r, 18 * r); g.restore();
    }
    g.globalCompositeOperation = 'source-over';
    for (const m of marks) { const q = (m.t / 0.275) % 1; loop(m.x, m.y, 20 - q * 8, 11.5 - q * 4.6, '#2fdc4e', 3.2); g.fillStyle = '#2fdc4e'; g.fillRect(m.x - 1, m.y - 1, 2, 2); }
    if (drag) { g.strokeStyle = '#2fdc4e'; g.lineWidth = 1.5; g.strokeRect(drag[0], drag[1], ptr[0] - drag[0], ptr[1] - drag[1]); }
    if (ptr) { g.save(); g.translate(...ptr); g.fillStyle = '#2f8f44'; g.strokeStyle = '#6fe08a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(27, 22); g.lineTo(13, 20); g.lineTo(3, 33); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  const land2 = canvas('', null, 212, 211);
  {
    const q = land2.getContext('2d'), d = q.createImageData(212, 211), h = (x, y) => { const s = Math.sin(x * 12.9 + y * 78.2) * 43758.5; return s - Math.floor(s); };
    const soft = (k) => k * k * (3 - 2 * k), v = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = soft(x - a), w = soft(y - b); return lerp(lerp(h(a, b), h(a + 1, b), u), lerp(h(a, b + 1), h(a + 1, b + 1), u), w); };
    const pit = (x, y, a, b, rx, ry) => soft(clamp((Math.hypot((x - a) / rx, (y - b) / ry) - 0.62) / 0.5));
    for (let y = 0; y < 211; y++) for (let x = 0; x < 212; x++) {
      const n = v(x / 34 + 3, y / 34) * 0.7 + v(x / 13 + 9, y / 13) * 0.3, far = Math.min(pit(x + n * 22, y, 98, 24, 64, 46), pit(x, y + n * 16, 4, 124, 34, 34), pit(x, y + n * 10, 214, 126, 30, 26), pit(x, y, 116, 214, 22, 44));
      const home = soft(clamp((x - 150 - y * 0.22 + n * 22) / 16)) * soft(clamp((92 - y + n * 20) / 22)), hill = soft(clamp((n + 0.16 * soft(clamp((x - 112) / 60)) * soft(clamp((y - 112) / 60)) - 0.58) / 0.2));
      const t = lerp(4 + far * (16 + n * 22 + hill * 22), 84 + n * 62, home), i = (y * 212 + x) * 4;
      d.data[i] = t; d.data[i + 1] = t * 1.02; d.data[i + 2] = t * 1.01; d.data[i + 3] = 255;
    }
    q.putImageData(d, 0, 0);
  }
  const DOTS = [['#33c9d8', [[8, 25, 7, 2], [9, 63, 4, 2], [12, 67, 6, 2], [22, 66, 5, 2], [158, 25, 4, 2], [161, 28, 3, 2], [7, 147, 7, 3], [4, 151, 4, 3], [2, 156, 3, 5], [184, 139, 5, 2], [194, 145, 5, 2], [199, 148, 4, 2], [203, 153, 3, 3], [53, 183, 3, 4], [56, 187, 3, 4], [60, 191, 8, 3], [96, 199, 5, 2], [118, 199, 4, 2], [193, 185, 7, 3], [201, 188, 4, 3]]],
    ['#d8372a', [[29, 147, 3, 3], [32, 151, 3, 3], [22, 145, 3, 2], [3, 178, 5, 4], [9, 176, 4, 4], [14, 180, 4, 4], [4, 184, 6, 4], [11, 186, 4, 3], [16, 187, 4, 4], [4, 190, 4, 4], [9, 192, 6, 4], [17, 194, 4, 4], [5, 198, 4, 4], [12, 199, 5, 4], [19, 201, 3, 3]]],
    ['#27c43f', [[170, 4, 4, 4], [177, 3, 5, 5], [184, 5, 4, 4], [190, 3, 5, 5], [197, 4, 5, 5], [204, 3, 4, 5], [175, 11, 4, 4], [182, 12, 5, 4], [190, 11, 4, 4], [196, 13, 6, 5], [204, 12, 5, 4], [186, 19, 4, 4], [193, 21, 5, 4], [201, 20, 4, 4], [206, 27, 4, 5], [199, 29, 4, 3], [204, 78, 4, 4], [198, 84, 4, 3]]]];
  function drawMini() {
    const q = mini.getContext('2d'), z = mini.width / 211, vx = 161, vy = 43, s = 46 / W;
    q.drawImage(land2, 0, 0, mini.width, mini.height);
    for (const [col, list] of DOTS) { q.fillStyle = col; for (const [x, y, a, b] of list) q.fillRect(x * z, y * z, a * z, b * z); }
    q.fillStyle = '#33c9d8';
    for (const [x, y] of SALTS) q.fillRect((vx + x * s - 1) * z, (vy + y * s - 2) * z, 3.4 * z, 1.6 * z);
    q.fillStyle = '#27c43f';
    for (const b of [BASE, SOUP, OVEN, ...DEPOTS]) q.fillRect((vx + b.x * s - 2.6) * z, (vy + (b.y + b.cy) * s - 2) * z, 5.2 * z, 4 * z);
    for (const u of team) if (!u.hide) q.fillRect((vx + u.x * s - 0.7) * z, (vy + u.y * s - 1.6) * z, 1.6 * z, 1.6 * z);
    q.strokeStyle = '#e4e6e2'; q.lineWidth = 1.5 * z;
    q.strokeRect(vx * z, vy * z, 46 * z, H * s * z);
  }
  function snow(cv, tint = 1) {
    const q = cv.getContext('2d'), w = cv.width, hh = cv.height, d = q.createImageData(w, hh);
    for (let y = 0; y < hh; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, o = tint > 1 && ((x & 1) || (y & 1)) ? ((y & ~1) * w + (x & ~1)) * 4 : i;
      if (o !== i) { d.data[i] = d.data[o]; d.data[i + 1] = d.data[o + 1]; d.data[i + 2] = d.data[o + 2]; d.data[i + 3] = 255; continue; }
      const v = Math.random() ** 1.6 * 225; d.data[i] = v * 0.88; d.data[i + 1] = v; d.data[i + 2] = v * 0.98; d.data[i + 3] = 255;
    }
    q.putImageData(d, 0, 0);
  }
  let snowT = 0, hiss = 0;
  const fuzz = (on) => { clearInterval(hiss); noise.classList.toggle('on', on); if (on) { snow(noise); hiss = setInterval(() => snow(noise), 60); } };
  function drawFace(t, dt) {
    const q = face.getContext('2d'), w = face.width, hh = face.height;
    faceT = Math.max(0, faceT - dt);
    talk = Math.max(0, talk - dt * 5);
    if (!faceKey) { q.fillStyle = '#0b0c0b'; q.fillRect(0, 0, w, hh); return; }
    if (faceT > 0 || faceKey === 'none') { if ((snowT -= dt) <= 0) { snowT = c.reduce() ? 0.6 : 0.07; snow(face, 2); } return; }
    const p = faces[faceKey];
    if (!p.complete || !p.naturalWidth) return;
    const z = w / 330 * (1 + talk * 0.015), sx = Math.sin(t * 0.9) * 5 + Math.sin(t * 2.3) * 1.5, sy = Math.sin(t * 1.3 + 1) * 3 - talk * (4 + Math.sin(t * 26) * 4), oy = faceKey === 'orange' ? -6 : 6;
    q.setTransform(z, 0, Math.sin(t * 0.7) * 0.012, z, w / 2 + sx * 0.3, hh / 2 + sy * 0.3);
    q.drawImage(p, -200, -200 + oy);
    if (faceKey === 'orange') {
      const b = t % 3.4; if (b < 0.13) { q.fillStyle = '#c9501c'; q.fillRect(-63, -12 + oy, 31, 50); q.fillRect(33, -12 + oy, 31, 50); q.fillStyle = '#1a0f0a'; q.fillRect(-59, 11 + oy, 23, 5); q.fillRect(37, 11 + oy, 23, 5); }
    } else {
      q.fillStyle = '#0c0e14';
      if (talk > 0.05) { q.fillRect(-2, 10 + oy, 32, 26); q.fillStyle = '#f2f6ff'; for (let i = 0; i < 4; i++) { const v = 4 + Math.abs(Math.sin(t * 19 + i * 1.9)) * 15; q.fillRect(i * 7, 21 + oy - v / 2, 4, v); } } else if (t % 1.1 > 0.6) q.fillRect(-3, 14 + oy, 34, 18);
    }
    q.setTransform(1, 0, 0, 1, 0, 0);
    if (talk > 0.3 && Math.random() < 0.3) { q.fillStyle = 'rgba(160,200,210,.06)'; q.fillRect(0, 0, w, hh); }
  }
  const roof = (x) => (x < 174 ? 570 : x < 430 ? 511 : x < 832 ? 584 : x < 975 ? 608 : x < 1216 ? 543 : 532);
  const unitAt = (x, y) => team.filter((u) => !u.hide && Math.abs(u.x - x) < 25 && y < u.y + 8 && y > u.y - 58).sort((a, b) => b.y - a.y)[0];
  const baseAt = (x, y) => Math.hypot((x - BASE.x) / 108, (y - BASE.y + 52) / 78) < 1;
  let sayT = 0, sayU = null, cursor = '';
  function poke(u) {
    const list = POKE[u.k];
    say.textContent = list[Math.min(u.pokes++, list.length - 1)];
    sayU = u; sayT = 2;
    say.classList.add('on');
    talk = 1;
    sfx.blip(u.k === 'w' ? 300 : 620);
    sfx.sample('servo', { vol: 0.25, rate: u.k === 'w' ? 0.9 : 1.3 });
  }
  const last = { x: -9, y: -9 };
  const tell = (u, x, y) => { u.away = true; u.carry = u.job ? 0 : u.carry; u.wait = 0; u.next = null; u.busy = u.hide = false; go(u, x, y, () => { u.away = false; if (u.job) { u.wait = 1.2; u.next = () => work(u); } }); };
  let hudT = 0, clock = 708, speed = 356, miniT = 0, sizeT = 0, barN = -1;
  function hud(dt) {
    clock += dt;
    if ((hudT -= dt) <= 0) { hudT = c.reduce() ? 1.2 : rnd(0.25, 0.5); speed = clamp(Math.round(speed + rnd(-7, 7)), 338, 372); num(speedEl, speed); }
    const s = Math.floor(clock), two = (v) => String(v).padStart(2, '0');
    num(clockEl, `${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`);
    num(res[0], count.salt); num(res[1], count.soup); num(res[2], `${team.length}/38`);
    if (card === 'worker' && picked) press(picked.busy ? 4 : picked.carry ? 5 : 0);
    const seg = Math.floor(build * 42);
    if (card === 'base' && seg !== barN) { barN = seg; panel.querySelector('.cm-bar > i').style.width = `${seg / 42 * 98}%`; }
    if ((miniT -= dt) <= 0) { miniT = 0.12; drawMini(); }
  }
  function fit() {
    const w = clamp(Math.round(root.clientWidth * Math.min(window.devicePixelRatio || 1, 2)), 640, matchMedia('(pointer: coarse)').matches ? 1280 : 1920);
    if (world.width !== w) { world.width = w; world.height = Math.round(w * VH / W); }
  }
  return {
    async enter() {
      const still = c.reduce();
      stage.classList.add('cm-mute');
      if (!still) { fuzz(true); sfx.swish(0.16); root.classList.add('in'); }
      const t0 = performance.now();
      if (!sheet.complete) await Promise.race([new Promise((r) => { sheet.onload = sheet.onerror = r; }), sleep(1500)]);
      if (gone) return;
      sheet.onload = bake;
      bake();
      miners.forEach((u, i) => { u.x += i * 34; work(u, i % 3 === 0); });
      cooks.forEach((u, i) => work(u, i === 1));
      march();
      work(one);
      for (let i = 0; i < 200; i++) step(0.04);
      one.x = 560; one.y = 384; one.wait = 0; one.next = null; one.busy = false; one.dir = one.face = 0; count.served = 3; work(one, true);
      fit();
      await sleep(Math.max(0, 150 - (performance.now() - t0)));
      if (gone) return;
      root.classList.add('in');
      fuzz(false);
      sfx.sample('servo', { vol: 0.3, rate: 0.8 });
      if (fast) return select('worker', one);
      const from = [760, 300], k0 = T;
      ptr = [...from];
      while (T - k0 < 0.42 && !gone && !fast) { const k = clamp((T - k0) / 0.36), e = 1 - (1 - k) ** 3; ptr = [lerp(from[0], one.x + 4, e), lerp(from[1], one.y - 30, e)]; await sleep(16); }
      if (gone) return;
      ptr = null;
      select('worker', one);
      portrait('orange');
      sfx.tick();
      sfx.sample('servo', { vol: 0.25, rate: 1.1 });
      await sleep(fast ? 0 : 160);
    },
    speak(who) {
      stage.classList.remove('cm-now', 'cm-mute');
      painting = painting && who === 'codex';
      if (who === 'clawd') { if (card !== 'worker') select('worker', one); portrait('orange'); }
      if (who === 'codex') portrait('violet');
      if (who === 'none') portrait('none');
    },
    cue(name) {
      if (name === 'paint') {
        const a = [squadAt.x - 138, squadAt.y - 136], b = [squadAt.x + 112, squadAt.y + 54], k0 = T, dur = fast || c.reduce() ? 0.01 : 0.36;
        one.sel = false;
        squad.forEach((u, i) => { u.away = false; go(u, squadAt.x + SQUAD[i][0], squadAt.y + SQUAD[i][1]); });
        const pull = () => {
          if (gone) return;
          const k = clamp((T - k0) / dur), e = k * k * (3 - 2 * k);
          drag = a; ptr = [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
          if (k < 1) { after(0, pull); return; }
          drag = ptr = null;
          select('group');
          press(1);
          sfx.tick();
          sfx.sample('servo', { vol: 0.22, rate: 1.35 });
          painting = true;
          after(fast ? 0.1 : 0.45, volley);
        };
        pull();
      }
      if (name === 'short') {
        painting = false;
        drag = ptr = null;
        count.salt = 8;
        select('base');
        press(0);
        after(0.3, () => { if (card === 'base') press(-1); });
        res[0].parentNode.classList.add('warn');
        after(2.6, () => res[0].parentNode.classList.remove('warn'));
        sfx.sample('beep', { vol: 0.42, rate: 0.82 });
        stage.classList.add('cm-now');
        setTimeout(() => { if (!gone) c.next(); }, 0);
      }
    },
    onChar() { talk = 1; },
    click(x, y, e) {
      const px = x * W, py = y * H;
      if (py > roof(px)) return;
      const again = Math.hypot(x - last.x, y - last.y) < 0.025, u = unitAt(px, py);
      last.x = x; last.y = y;
      if (u || baseAt(px, py)) {
        if (u) { if (!(card === 'group' && u.sel)) { select(u.k === 'w' ? 'worker' : 'trooper', u); if (faceKey !== 'none') portrait(u.k === 'w' ? 'orange' : 'violet'); } poke(u); } else if (card !== 'base') { select('base'); sfx.tick(); }
        if (!again) e.stopPropagation();
        return;
      }
      if (card !== 'group') marks.push({ x: px, y: py, t: 0 });
      sfx.tick();
      const ty = clamp(py, 60, 470), tx = clamp(px, 60, W - 60);
      if (card === 'group') { if (T - shotT > 0.7) shoot(tx, ty); } else if (picked) tell(picked, tx, ty);
    },
    update(t, dt) {
      if ((sizeT -= dt) <= 0) { sizeT = 0.5; fit(); }
      step(dt);
      draw();
      drawFace(t, dt);
      hud(dt);
      const x = c.mouse.x * W, y = c.mouse.y * H, want = y < roof(x) && (unitAt(x, y) || baseAt(x, y)) ? 'on' : '';
      if (want !== cursor) { cursor = want; root.classList.toggle('over', !!want); }
      if (sayT > 0) { sayT -= dt; if (sayT <= 0) say.classList.remove('on'); else { say.style.left = `${clamp(sayU.x / W * 100, 8, 92)}%`; say.style.top = `${Math.max(7, (sayU.y - 62) / H * 100)}%`; } }
    },
    hurry() { fast = true; },
    async leave() {
      if (!c.reduce()) { fuzz(true); sfx.swish(0.12); }
      await sleep(fast ? 40 : 120);
      gone = true;
      clearInterval(hiss);
      stage.classList.remove('cm-now', 'cm-mute');
      ['--wires', '--items'].forEach((n) => root.style.removeProperty(n));
    },
  };
}
