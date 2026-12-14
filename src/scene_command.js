import { A, sleep, clamp, lerp, rnd, pick, make, img, canvas, takeInput } from './stagekit.js';
export const images = ['command_field', 'command_console', 'command_sprites', 'command_wires', 'command_items', 'command_orange_face', 'command_violet_face', 'command_bug'];
const W = 1390, H = 782, VH = 626, S = 1.8;
const SP = { a0: [197, 526, 83, 125, 41.9, 105.2], a1: [565, 526, 87, 123, 42.1, 104.3], a2: [826, 526, 106, 122, 58, 104.9], a3: [193, 664, 95, 114, 48.1, 102.3], a4: [654, 526, 84, 123, 42.2, 104.2], b0: [282, 526, 83, 125, 42.2, 105.2], b1: [934, 526, 89, 122, 45, 104.4], b2: [1025, 526, 106, 121, 58.2, 104.3], b3: [0, 664, 94, 120, 46.7, 102.3], b4: [740, 526, 84, 123, 42.4, 103.9], base: [0, 0, 399, 314, 201.4, 263.5], c0: [677, 316, 193, 139, 97.4, 113], c1: [872, 316, 191, 136, 95.9, 110], c2: [480, 316, 195, 140, 96.8, 113.5], c3: [0, 526, 195, 136, 97.5, 110.6], c4: [367, 526, 196, 124, 98, 97.5], c5: [276, 316, 202, 147, 101.2, 121], depot: [0, 316, 274, 208, 137, 153.9], oven: [766, 0, 393, 301, 196.2, 237.9], s0: [588, 786, 161, 83, 82.4, 40.5], s1: [751, 786, 161, 83, 80.8, 40.7], s2: [0, 786, 166, 91, 82.7, 45.2], s3: [265, 786, 163, 84, 80.6, 41.7], s4: [430, 786, 156, 84, 78.2, 42.5], s5: [914, 786, 161, 79, 81.9, 39.3], soup: [401, 0, 363, 304, 184.2, 254.2], t0: [476, 664, 81, 111, 41.6, 106.4], t1: [389, 664, 85, 112, 41.9, 104.6], t2: [96, 664, 95, 114, 55.2, 106.1], t3: [643, 664, 86, 110, 45.9, 103], t4: [559, 664, 82, 111, 41.5, 104], w0: [731, 664, 103, 109, 54.6, 94.9], w1: [290, 664, 97, 112, 48.8, 92.7], w2: [836, 664, 80, 95, 41.5, 92.9], w3: [168, 786, 95, 90, 44.7, 88.2], w4: [918, 664, 93, 92, 49.1, 90.5] };
const BUGS = { a0: [0, 0, 60, 66, 30.8, 60], a1: [62, 0, 93, 64, 42.8, 55], a2: [157, 0, 103, 52, 48.1, 46], a3: [262, 0, 86, 65, 42.1, 56], a4: [350, 0, 50, 68, 24.4, 62], b0: [0, 70, 47, 61, 22.9, 55], b1: [49, 70, 73, 59, 36, 50], b2: [124, 70, 85, 53, 39.9, 47], b3: [211, 70, 64, 60, 31.1, 51], b4: [277, 70, 48, 60, 22.9, 54] };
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
const ANS = {
  pick: ['소스 장전!', '부르셨어요?', '네, 셰프!', '어디로 갈까요?'], go: ['갑니다!', '알겠습니다!', '자리 옮길게요!'], hit: ['뿌려!', '한 방 먹여요!', '소스 나갑니다!', '바삭하게!'], hot: ['으아, 맵다!', '후하, 후하!', '입에서 불 나요!', '물… 물 주세요!'], w: ['네, 나릅니다!', '갑니다, 가요!'],
};
const WAR = { hp: 40, dmg: 6, cool: 0.62, range: 212, walk: 122, hot: 8, bug: 30, bite: 4, gnaw: 0.37, chew: 5, run: 214, see: 165, waves: [[0.8, 6, 0], [8.5, 0, 8], [16, 9, 0], [23.5, 5, 7]], calm: 5, end: 50 };
const ROADS = [[[170, 478], [430, 494], [600, 530], [745, 452]], [[640, 528], [752, 462]]];
const POST = { squad: [548, 236], patrol: [316, 190] };
const FIRES = [[-58, -84, 1], [48, -80, 1.1], [2, -56, 1.2], [74, -72, 0.9], [-36, -52, 1]];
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
  const goal = make('div', 'cm-goal', root), note = make('p', 'cm-note', root), box = make('div', 'cm-end', root);
  BASE.hp = 1500; BASE.sel = false;
  const pic = (n) => { const i = new Image(); i.src = A(n); return i; };
  const sheet = pic('command_sprites'), bugPic = pic('command_bug'), items = pic('command_items'), faces = { orange: pic('command_orange_face'), violet: pic('command_violet_face') };
  let atlas = null, dark = null;
  function bake() {
    if (dark || !sheet.naturalWidth || !bugPic.complete) return;
    const top = sheet.naturalHeight;
    for (const n in BUGS) { const [x, y, ...r] = BUGS[n]; SP[`bug_${n}`] = [x, y + top, ...r]; }
    const copy = (black) => { const a = canvas('', null, sheet.naturalWidth, top + 132), q = a.getContext('2d'); q.drawImage(sheet, 0, 0); if (bugPic.naturalWidth) q.drawImage(bugPic, 0, top); if (black) { q.globalCompositeOperation = 'source-in'; q.fillRect(0, 0, a.width, a.height); } return a; };
    atlas = copy();
    dark = copy(true);
  }
  const JETS = blob([[0, 'rgba(255,244,200,1)'], [0.18, 'rgba(255,206,96,.96)'], [0.42, 'rgba(244,150,36,.62)'], [0.7, 'rgba(214,104,16,.2)'], [1, 'rgba(190,84,8,0)']]);
  const ARC = blob([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(190,232,255,.95)'], [0.5, 'rgba(70,150,255,.35)'], [1, 'rgba(40,110,255,0)']]);
  const FIRE = { red: blob([[0, 'rgba(255,128,22,.95)'], [0.45, 'rgba(232,74,12,.72)'], [0.8, 'rgba(170,34,6,.2)'], [1, 'rgba(120,20,4,0)']]), hot: blob([[0, 'rgba(255,250,206,1)'], [0.35, 'rgba(255,214,84,.92)'], [0.7, 'rgba(255,150,30,.35)'], [1, 'rgba(255,110,10,0)']]) };
  const PUFF = { green: blob([[0, 'rgba(150,220,70,.55)'], [0.5, 'rgba(96,180,40,.3)'], [1, 'rgba(60,140,30,0)']]), white: blob([[0, 'rgba(236,238,236,.5)'], [0.5, 'rgba(210,212,212,.24)'], [1, 'rgba(190,190,190,0)']]), steam: blob([[0, 'rgba(250,250,248,.92)'], [0.45, 'rgba(232,234,234,.55)'], [1, 'rgba(210,212,212,0)']]), heat: blob([[0, 'rgba(255,120,50,.75)'], [0.5, 'rgba(255,70,30,.32)'], [1, 'rgba(255,50,20,0)']]), dark: blob([[0, 'rgba(30,27,25,.6)'], [0.5, 'rgba(38,35,33,.3)'], [1, 'rgba(50,48,46,0)']]) };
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
  let alarm = false;
  const squad = SQUAD.map(([x, y], i) => unit('t', squadAt.x + x, squadAt.y + y, { face: pick([2, 3, 3, 4]), hp: i === 4 ? 0.5 : i === 8 ? 0.85 : 1 }));
  const patrol = [[-52, -12], [-8, -18], [36, -12], [-34, 18], [10, 16], [54, 20]].map(([x, y]) => unit('t', 330 + x, 112 + y, { ox: x, oy: y }));
  const guards = [[214, 448], [262, 432], [238, 482], [298, 470], [322, 440]].map(([x, y]) => unit('t', x, y, { face: pick([1, 2, 3]) }));
  function march(i = 0) { if (alarm) return; const [x, y] = [[500, 96], [300, 118]][i % 2]; patrol.forEach((u) => go(u, x + u.ox, y + u.oy)); after(rnd(6.5, 8), () => march(i + 1)); }
  let picked = null, card = 'none', hot = -1, faceKey = '', faceT = 0, talk = 0, build = 0.35, crew = [], keys = [], war = null;
  const tone = (hp) => (hp > 0.6 ? '' : hp > 0.3 ? 'hurt' : 'bad');
  const wire = (n, p, cls = '') => `<i class="cm-at cm-wire ${cls}" data-n="${n}" ${p}></i>`;
  const info = (name, rows) => `<p class="cm-at cm-name" ${at(400, 632, 230, 20)}>${name}</p>${rows.map((r, i) => `<p class="cm-at" ${at(400, 659 + i * 23, 230, 18)}>${r}</p>`).join('')}`;
  const gear = (x, n) => `<i class="cm-at cm-up" ${at(x, 716, 57, 57)}><i class="cm-item" style="--n:${n}"></i><b class="cm-num" data-t="0"></b></i>`;
  const PANEL = {
    none: () => '',
    worker: (u) => wire('orange', at(287, 634, 88, 101)) + `<b class="cm-at cm-num cm-hp" data-t="60/60" ${at(285, 739, 72, 13)}></b>` + info(u.name || '조리 로봇', ['견습', `나른 ${u.job.quiet ? '접시' : '소금'}:&nbsp;<b class="cm-n"></b>`]) + gear(394, 3) + gear(459, 4),
    trooper: (u) => wire('violet', at(292, 634, 77, 101)) + `<b class="cm-at cm-num cm-hp" data-t="${Math.round(u.hp * 40)}/40" ${at(285, 739, 72, 13)}></b>` + info('소스 대포병', ['보조', `${war ? '처치' : '칠한 바닥'}:&nbsp;<b class="cm-n"></b>`]) + gear(394, 3) + gear(459, 5),
    group: () => crew.map((u, i) => `<i class="cm-at cm-box" ${at(274 + 58.4 * (i % 6), 645 + 60 * ((i / 6) | 0), 53, 54)}></i>${wire(u.k === 'w' ? 'orange' : 'mini', at(282.5 + 58.4 * (i % 6), 648.5 + 60 * ((i / 6) | 0), 36, u.k === 'w' ? 41.3 : 46.7), tone(u.hp))}`).join(''),
    base: () => wire('base', at(275, 641, 110, 88)) + `<b class="cm-at cm-num cm-hp" data-t="1500/1500" ${at(268, 739, 108, 13)}></b>` + info('냄비 사령부', ['']) + `<p class="cm-at" ${at(462, 666, 172, 18)}>조리 중</p><i class="cm-at cm-bar" ${at(462, 697, 173, 13)}><i></i></i>`
      + [0, 1, 2, 3, 4].map((i) => `<i class="cm-at cm-q${i === 0 ? ' down' : i === 4 ? ' end' : ''}" ${at(i ? 397.5 + 63.7 * (i - 1) : 397.5, i ? 720 : 656, 56, 56)}>${i < 2 ? '<i class="cm-item" style="--n:6"></i>' : `<svg viewBox="0 0 34 26"><path d="${WIDE[i - 2]}"/></svg>`}${i === 1 ? '<b class="cm-num" data-t="2"></b>' : ''}</i>`).join(''),
  };
  function line() { const n = panel.querySelector('.cm-n'); if (n) n.textContent = card === 'worker' ? (picked.job.quiet ? count.served : picked.mined) : war ? picked.kills || 0 : count.painted; }
  function select(kind, u = null, list = squad) {
    crew = kind === 'group' ? list.slice(0, 12) : u ? [u] : [];
    for (const v of team) v.sel = crew.includes(v);
    BASE.sel = kind === 'base';
    picked = u;
    card = kind;
    barN = -1;
    panel.innerHTML = PANEL[kind](u);
    panel.querySelectorAll('[data-t]').forEach((e) => num(e, e.dataset.t));
    line();
    deck(CARD[kind === 'trooper' || (kind === 'group' && crew[0] && crew[0].k === 't') ? 'group' : kind === 'group' ? 'worker' : kind]);
    press(-1);
  }
  function deck(set) {
    keys = set;
    cells.forEach((e, i) => { const n = set[i]; e.classList.toggle('on', !!n); e.innerHTML = !n ? '' : n === 'robot' ? '<i class="cm-item" style="--n:6"></i>' : `<svg viewBox="0 0 42 42">${ICON[n]}</svg>`; });
  }
  function press(i) { if (i === hot) return; hot = i; cells.forEach((e, k) => e.classList.toggle('hot', k === i)); }
  const portrait = (k) => { if (k === faceKey) return; faceKey = k; faceT = 0.2; };
  const shots = [], flashes = [], stains = [], bits = [], marks = [], puffs = [], bugs = [], darts = [], arcs = [], hats = [], scraps = [];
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
  let pulls = 0;
  function volley() { if (!painting) return; if (T - shotT > 3.3) shoot(...SPOTS[volleys % SPOTS.length]); after(0.25, volley); }
  let ptr = null, drag = null;
  const WALLS = [BASE, SOUP, ...DEPOTS];
  function skirt(u, dx, dy, pad = 14) {
    for (const b of WALLS) {
      const px = u.x - b.x, py = u.y - (b.y + b.cy), rx = b.rx + pad, ry = b.ry + pad - 4, k = Math.hypot(px / rx, py / ry);
      if (k < 1 && k > 0) { const s = (dx * -py + dy * px) > 0 ? 1 : -1; u.x = b.x + px / k + -py / ry * s * 1.4; u.y = b.y + b.cy + py / k + px / rx * s * 1.4; }
    }
  }
  function step(dt) {
    T += dt;
    for (let i = plan.length - 1; i >= 0; i--) if (plan[i][0] <= T) plan.splice(i, 1)[0][1]();
    if (war) battle(dt);
    for (const u of team) {
      if (u.wait > 0) { u.wait -= dt; if (u.wait <= 0 && u.next) { const f = u.next; u.next = null; f(); } }
      const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy), run = d > 1.2 && !(u.wait > 0);
      u.v = lerp(u.v, run ? (u.k === 'w' ? Math.min(u.spd, 46 + d * 5) : u.spd) : 0, Math.min(1, dt * (u.k === 'w' ? 7 : 16)));
      if (run) {
        u.face = toward(dx, dy);
        const m = Math.min(d, u.v * dt);
        u.x += dx / d * m; u.y += dy / d * m; u.walk += m;
        if (!u.job || u.away) skirt(u, dx, dy);
      } else {
        if (u.then && !(u.wait > 0)) { const f = u.then; u.then = null; f(); }
        if (u.k === 't' && (u.look -= dt) < 0) { u.look = rnd(2.5, 8); if ((!painting || !u.sel) && !u.foe) u.face = (u.face + pick([-1, 1]) + 8) & 7; }
      }
      u.turn -= dt;
      if (u.dir !== u.face && u.turn <= 0) { u.dir = (u.dir + (((u.face - u.dir + 8) & 7) <= 4 ? 1 : 7)) & 7; u.turn = 0.045; }
      u.kick = Math.max(0, u.kick - dt * 9);
      if (u.busy && u.k === 'w' && (u.mend || !u.job.quiet) && Math.random() < dt * 14) { const [n, f] = FR[u.dir], a = rnd(0, 6.28); bits.push({ x: u.x + CLAW[n][0] * f, y: u.y + CLAW[n][1], z: 0, vx: Math.cos(a) * 60, vy: Math.sin(a) * 40, vz: 40, r: 0, col: '#bfe6ff', t: 0, d: 0.22 }); }
    }
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt / s.d; if (s.t >= 1) { shots.splice(i, 1); land(s); } }
    const old = (list, f) => { for (let i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (list[i].t > (f || list[i].d)) list.splice(i, 1); } };
    old(flashes, 0.1); old(stains, 11); old(bits); old(marks, 0.55); old(puffs); old(arcs, 0.13); old(hats, 3.4); old(scraps, 9);
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 320 * dt; b.z = Math.max(0, b.z + b.vz * dt); if (b.r && b.z === 0) b.vx = b.vy = 0; }
    if (Math.random() < dt * 5) puffs.push({ c: 'green', x: SOUP.x + 34 + rnd(-16, 16), y: SOUP.y - 62, vy: -15, r: rnd(12, 20), t: 0, d: 2.6 });
    ruin(dt);
    if (Math.random() < dt * 3) puffs.push({ c: 'white', x: BASE.x - 34, y: BASE.y - 142, vy: -17, r: rnd(8, 13), t: 0, d: 2.2 });
    if (Math.random() < dt * 4) puffs.push({ c: 'white', x: OVEN.x + pick([50, 76]), y: OVEN.y - 124, vy: -15, r: rnd(9, 14), t: 0, d: 2.2 });
    for (const p of puffs) { p.y += p.vy * dt; p.x -= 5 * dt; }
    build += dt / 14;
    if (build >= 1) build = 0;
  }
  const life = (x, y, w, n, k) => {
    g.fillStyle = '#040805'; g.fillRect(x - w / 2 - 1.2, y, w + 2.4, 6.8);
    const s = w / n;
    for (let i = 0; i < n; i++) { const on = i / n < k; g.fillStyle = on ? (k > 0.6 ? '#229140' : k > 0.3 ? '#b9a72a' : '#c23a22') : '#1b2a1c'; g.fillRect(x - w / 2 + i * s + 0.4, y + 1.2, s - 0.9, 4.4); if (on) { g.fillStyle = 'rgba(190,255,190,.28)'; g.fillRect(x - w / 2 + i * s + 0.4, y + 1.2, s - 0.9, 1.7); } }
  };
  const loop = (x, y, rx, ry, col, w) => { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = w + 1.3; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  function draw() {
    const k = world.width / W;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, VH);
    if (!dark) return;
    for (const s of stains) { g.globalAlpha = clamp((11 - s.t) / 1.6) * 0.95; const p = s.t < 0.11 ? 0.45 + s.t / 0.11 * 0.65 : 1.1 - 0.1 * clamp((s.t - 0.11) / 0.12); spr(s.n, s.x, s.y, s.f, s.k * p); }
    drawScraps();
    g.globalAlpha = 0.46;
    for (const b of [BASE, SOUP, ...DEPOTS, OVEN]) shadow(b.n, b.x, b.y);
    ROCKS.forEach((o) => shadow(o.n, o.x, o.y, 1, 0, o.k));
    const shown = team.filter((u) => !u.hide);
    for (const u of shown) {
      const [n, f] = FR[u.dir];
      u.pose = `${u.k === 'w' ? 'w' : u.v > 30 ? ['a', 't', 'b', 't'][Math.floor(u.walk / 13) % 4] : 't'}${n}`;
      u.f = f; u.n0 = n;
      u.up = u.k === 'w' ? 5 + Math.sin(T * 3.2 + u.sway) * 1.3 : u.hop > T ? Math.abs(Math.sin((u.hop - T) * 9)) * 13 : 0;
      shadow(u.pose, u.x, u.y, f, u.up);
    }
    for (const b of bugs) { poseBug(b); shadow(b.pose, b.x, b.y, b.f, b.up); }
    g.globalAlpha = 1;
    for (const b of bugs) if (b.mark > T && (b.mark - T) % 0.22 > 0.09) loop(b.x, b.y - 2, 25, 14, '#ff4330', 1.8);
    if (BASE.sel) loop(BASE.x, BASE.y + BASE.cy, 116, 62, '#2c9a45', 1.2);
    for (const u of shown) if (u.sel) loop(u.x, u.y - 1, 23, 13.5, '#2bb548', 1.3);
    const all = [BASE, SOUP, ...DEPOTS, OVEN, ...ROCKS, ...shown, ...bugs].sort((a, b) => a.y - b.y);
    for (const o of all) {
      if (o.bug) { drawBug(o); continue; }
      if (o.n) { spr(o.n, o.x, o.y, o.f || 1, o.k || 1); if (o === BASE) drawRuin(); continue; }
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
    for (const u of shown) if (u.busy && (u.mend || !u.job.quiet)) { const r = c.reduce() ? 12 : 8 + Math.random() * 13; g.drawImage(ARC, u.x + CLAW[u.n0][0] * u.f - r + 4, u.y - u.up + CLAW[u.n0][1] - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over';
    for (const p of puffs) { const q = p.t / p.d, r = p.r * (0.6 + q); g.globalAlpha = Math.sin(Math.PI * Math.sqrt(q)) * 0.85; g.drawImage(PUFF[p.c], p.x - r, p.y - r, r * 2, r * 2); }
    g.globalAlpha = 1;
    if (BASE.sel || (war && war.sore > T)) life(BASE.x, BASE.y + 40, 178, 40, BASE.hp / 1500);
    for (const u of shown) if (u.sel) life(u.x, u.y + 15, 37, 7, u.hp);
    drawFight();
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
    for (const m of marks) { const q = (m.t / 0.275) % 1; const col = m.col || '#2fdc4e', z = m.z || 1; loop(m.x, m.y, (20 - q * 8) * z, (11.5 - q * 4.6) * z, col, 3.2); g.fillStyle = col; g.fillRect(m.x - 1, m.y - 1, 2, 2); }
    if (drag) { g.strokeStyle = '#2fdc4e'; g.lineWidth = 1.5; g.strokeRect(drag[0], drag[1], ptr[0] - drag[0], ptr[1] - drag[1]); }
    if (ptr) { g.save(); g.translate(...ptr); g.fillStyle = '#2f8f44'; g.strokeStyle = '#6fe08a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(27, 22); g.lineTo(13, 20); g.lineTo(3, 33); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    if (war) drawHand();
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
    q.fillStyle = '#ff3b28';
    for (const b of bugs) q.fillRect((vx + b.x * s - 0.9) * z, (vy + b.y * s - 1.8) * z, 2 * z, 2 * z);
    drawPing(q, z, vx, vy, s);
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
    talk = war && war.talkT > T ? 1 : Math.max(0, talk - dt * 5);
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
  const drop = (list, x) => { const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); };
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const nearest = (list, u, r) => { let best = null; for (const b of list) { const d = far(u, b); if (d < r && !(b.bug && (b.x < 8 || b.y > roof(b.x) + 6))) { r = d; best = b; } } return best; };
  const troops = () => team.filter((u) => u.k === 't');
  let ping = null, potOpen = 0, lid = null, snap = 0, gnawT = 0, biteT = 0;
  function siren() { [0, 0.2, 0.4].forEach((t, i) => after(t, () => sfx.sample('beep', { vol: 0.34, rate: i % 2 ? 1.02 : 1.28 }))); }
  function station() {
    alarm = true;
    squad.forEach((u, i) => { u.hp = 1; go(u, POST.squad[0] + SQUAD[i][0], POST.squad[1] + SQUAD[i][1]); });
    patrol.forEach((u) => go(u, POST.patrol[0] + u.ox, POST.patrol[1] + u.oy));
  }
  function tip(text, sec = 2.4) { note.textContent = text; note.classList.add('on'); if (war) war.noteT = T + sec; }
  function rest(u, ord = '') { u.ord = ord; u.foe = u.aim = u.goal = u.loop = null; u.tx = u.x; u.ty = u.y; u.post = [u.x, u.y]; }
  function arrive(u) { if (u.loop) { const back = u.goal; u.goal = u.loop; u.loop = back; } else rest(u); }
  function think(u, dt) {
    u.cool -= dt;
    u.heat = Math.max(0, u.heat - dt);
    u.spd = WAR.walk * (u.heat ? 1.5 : 1);
    if (u.heat && Math.random() < dt * 5) puffs.push({ c: 'heat', x: u.x + rnd(-8, 8), y: u.y - 52, vy: -34, r: rnd(5, 9), t: 0, d: 0.6 });
    if (u.foe && u.foe.dead) u.foe = null;
    if (u.rat && (u.ratT -= dt) < 0) { u.rat--; u.ratT = 0.07; if (u.foe && u.ord !== 'move' && u.dir === u.face) spit(u, u.foe, false); }
    if (u.goal && (u.stuck += dt) > 0.5) {
      const moved = Math.hypot(u.x - u.px, u.y - u.py);
      u.stuck = 0; u.px = u.x; u.py = u.y;
      if (!u.foe && moved < 12 && Math.hypot(u.goal[0] - u.x, u.goal[1] - u.y) < 120) arrive(u);
    }
    if (u.ord === 'hit') { if (u.aim && !u.aim.dead) u.foe = u.aim; else rest(u); }
    else if (u.ord === 'move') u.foe = null;
    else if ((u.scan -= dt) < 0) {
      u.scan = rnd(0.08, 0.18);
      if (!u.foe || far(u, u.foe) > WAR.range) u.foe = nearest(bugs, u, WAR.range + (u.ord === 'amove' ? 45 : u.ord === 'hold' ? 0 : war.orders ? 110 : 16));
    }
    const b = u.foe;
    if (b) {
      if (far(u, b) <= WAR.range) {
        u.tx = u.x; u.ty = u.y;
        u.face = toward(b.x - u.x, b.y - u.y);
        if (u.cool <= 0 && u.dir === u.face) zap(u, b);
        return;
      }
      if (u.ord !== 'hold' && (u.ord || Math.hypot(u.x - u.post[0], u.y - u.post[1]) < (war.orders ? 170 : 90))) { u.tx = b.x; u.ty = b.y; return; }
      u.foe = null;
    }
    if (u.goal) { [u.tx, u.ty] = u.goal; if (Math.hypot(u.tx - u.x, u.ty - u.y) < 5) arrive(u); }
  }
  function zap(u, b) {
    u.cool = WAR.cool * (u.heat ? 0.5 : 1) * rnd(0.94, 1.06);
    u.rat = 2; u.ratT = 0.07;
    spit(u, b, true);
  }
  function spit(u, b, real) {
    u.kick = real ? 1 : 0.6;
    const [n, f] = FR[u.dir], sx = u.x + MUZ[n][0] * f, sy = u.y + MUZ[n][1], x = b.x + rnd(-8, 8), y = b.y - 13 + rnd(-6, 5);
    flashes.push({ x: sx, y: sy, a: Math.atan2(y - sy, x - sx), t: 0 });
    darts.push({ sx, sy, x, y, b, u, real, hot: u.heat > 0, t: 0, d: 0.045 + Math.hypot(x - sx, y - sy) / 2600 });
    if (T - snap > 0.075) { snap = T; sfx._noiseBurst({ dur: 0.08, from: rnd(1700, 2300), to: 380, peak: 0.5, q: 0.7, pan: clamp(sx / W * 1.4 - 0.7, -0.7, 0.7) }); }
  }
  function splash(s) {
    const col = s.hot ? '#ff7a1c' : '#f1b31c', b = s.b;
    for (let i = 0; i < (s.real ? 4 : 1); i++) { const a = rnd(0, 6.28), v = rnd(30, 110); bits.push({ x: s.x, y: s.y + 12, z: 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rnd(20, 110), r: rnd(0.9, 2.2), col, t: 0, d: 0.4 }); }
    if (!s.real) return;
    if (Math.random() < 0.16) { stains.push({ n: 's2', x: s.x + rnd(-14, 14), y: s.y + 16 + rnd(-6, 8), f: Math.random() < 0.5 ? 1 : -1, k: rnd(0.2, 0.34), t: 5 }); while (stains.length > 16) stains.shift(); }
    if (b.dead) return;
    b.hp -= WAR.dmg;
    b.flash = 0.07;
    if (b.hp <= 0) crumble(b, s.u);
  }
  function crumble(b, by) {
    b.dead = true;
    drop(bugs, b);
    for (let i = 0; i < 13; i++) { const a = rnd(0, 6.28), v = rnd(25, 125); bits.push({ x: b.x + rnd(-10, 10), y: b.y + rnd(-4, 4), z: rnd(4, 22), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rnd(40, 170), r: rnd(1.2, 3.6), col: pick(['#2f211a', '#4a3226', '#6b452c', '#c98b46', '#e2b06a']), t: 0, d: rnd(0.6, 1) }); }
    for (let i = 0; i < 7; i++) { const a = rnd(0, 6.28); bits.push({ x: b.x, y: b.y - 8, z: 4, vx: Math.cos(a) * rnd(60, 170), vy: Math.sin(a) * rnd(40, 100), vz: rnd(60, 160), r: 0, col: pick(['#ffb347', '#ff7a2a', '#ffe08a']), t: 0, d: 0.34 }); }
    puffs.push({ c: 'dark', x: b.x, y: b.y - 8, vy: -14, r: 17, t: 0, d: 0.7 });
    if (!by) return;
    scraps.push({ n: (Math.random() * 3) | 0, x: b.x, y: b.y, f: Math.random() < 0.5 ? 1 : -1, t: 0 });
    if (scraps.length > 14) scraps.shift();
    by.kills = (by.kills || 0) + 1;
    if (war) war.killed++;
    if (picked === by) line();
    const pan = clamp(b.x / W * 1.4 - 0.7, -0.7, 0.7);
    sfx.sample('splat', { vol: 0.6, rate: rnd(1.5, 1.9), pan });
    if (Math.random() < 0.45) sfx.sample('squeak', { vol: 0.32, rate: rnd(1.5, 2), pan });
  }
  function faint(u) {
    u.dead = true;
    for (const l of [team, squad, patrol, guards]) drop(l, u);
    for (let i = 0; i < 6; i++) puffs.push({ c: 'steam', x: u.x + rnd(-14, 14), y: u.y - rnd(8, 42), vy: rnd(-40, -12), r: rnd(11, 20), t: 0, d: rnd(0.45, 0.8) });
    hats.push({ x: u.x, y: u.y, z: 52, vx: rnd(-26, 26), vz: 130, r: 0, vr: rnd(-7, 7), t: 0 });
    sfx.pop();
    if (!u.sel) return;
    const left = crew.filter((v) => v !== u);
    if (left.length) pickUp(left, true);
    else { const next = war && war.pro !== 2 ? nearby(u) : []; if (next.length) pickUp(next, true); else select('none'); }
  }
  const nearby = (u) => troops().sort((a, b) => far(a, u) - far(b, u)).slice(0, 12);
  function hatch(n, way) {
    for (let i = 0; i < n; i++) bugs.push({ bug: true, road: ROADS[way], x: way ? 570 + (i % 3) * 30 + rnd(-6, 6) : -40 - i * 17 - rnd(0, 10), y: way ? 630 + i * 13 : 424 + (i % 3 - 1) * 11 + rnd(-3, 3), off: [rnd(-34, 34), rnd(-30, 22)], hp: WAR.bug, spd: WAR.run * rnd(0.93, 1.07), dir: 0, face: 0, turn: 0, v: 0, walk: rnd(0, 50), cool: rnd(0, 0.2), scan: rnd(0, 0.25), leg: 0, slot: -1, kick: 0, flash: 0, up: 0 });
  }
  function swarm(b, dt, men) {
    b.cool -= dt; b.flash -= dt;
    b.kick = Math.max(0, b.kick - dt * 6.5);
    let x, y, on = null;
    if (b.flee) { x = -400; y = b.y + b.flee * 60; } else {
      if ((b.scan -= dt) < 0) {
        b.scan = rnd(0.16, 0.28);
        let r = war.t > 40 && war.orders ? 3000 : WAR.see * (b.prey ? 1.25 : 1);
        const old = b.prey;
        b.prey = null;
        for (const u of men) { const k = far(b, u) - (u === old ? 30 : 0); if (k < r && !u.dead && (u === old || u.ring < 6)) { r = k; b.prey = u; } }
        const a = b.prey ? Math.atan2(b.y - b.prey.y, b.x - b.prey.x) : Math.atan2((b.y - BASE.y - BASE.cy) / BASE.ry, (b.x - BASE.x) / BASE.rx), n = b.prey ? 8 : 18;
        let best = 99;
        for (let i = 0; i < n; i++) {
          const s = i / n * 6.283, cut = Math.abs(Math.atan2(Math.sin(s - a), Math.cos(s - a)));
          let full = 0;
          for (const o of bugs) if (o !== b && o.prey === b.prey && o.slot === s && (o.prey || o.leg >= o.road.length)) full++;
          if (cut + full * 2.2 < best) { best = cut + full * 2.2; b.slot = s; }
        }
      }
      if (b.prey && b.prey.dead) { b.prey = null; b.scan = 0; }
      if (b.prey) {
        x = b.prey.x + Math.cos(b.slot) * 30; y = b.prey.y + Math.sin(b.slot) * 22;
        if (far(b, b.prey) < 43) on = b.prey;
      } else {
        const way = b.road;
        while (b.leg < way.length && (b.x > way[b.leg][0] - 30 || Math.hypot(way[b.leg][0] + b.off[0] - b.x, way[b.leg][1] + b.off[1] - b.y) < 24)) b.leg++;
        if (b.leg < way.length) { x = way[b.leg][0] + b.off[0]; y = way[b.leg][1] + b.off[1] * (b.leg ? 1 : 0.3); }
        else {
          x = BASE.x + Math.cos(b.slot) * (BASE.rx + 13); y = BASE.y + BASE.cy + Math.sin(b.slot) * (BASE.ry + 12);
          if (Math.hypot((b.x - BASE.x) / (BASE.rx + 24), (b.y - BASE.y - BASE.cy) / (BASE.ry + 22)) < 1) on = BASE;
        }
      }
    }
    const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), run = d > 5 && !(on && (on !== BASE || d < 26));
    b.v = lerp(b.v, run ? b.spd * (b.flee ? 2.6 : 1) : 0, Math.min(1, dt * 14));
    if (run) {
      const m = Math.min(d, b.v * dt);
      b.x += dx / d * m; b.y += dy / d * m; b.walk += m;
      b.face = toward(dx, dy);
      if (!b.flee) skirt(b, dx, dy, 9);
    }
    if (on) {
      const ty = on === BASE ? BASE.y + BASE.cy : on.y;
      b.face = toward(on.x - b.x, ty - b.y);
      if (b.cool <= 0) {
        b.cool = WAR.gnaw * rnd(0.93, 1.07);
        b.kick = 1;
        const a = Math.atan2(ty - b.y, on.x - b.x);
        b.hit = a;
        arcs.push({ x: b.x + Math.cos(a) * 27, y: b.y - 17 + Math.sin(a) * 19, a, f: Math.random() < 0.5 ? 1 : -1, t: 0 });
        if (on === BASE) chew(); else { on.hp -= WAR.bite / WAR.hp; if (on.hp < 0.001 && !on.dead) faint(on); }
        if (T - biteT > 0.16) { biteT = T; sfx.sample('slash', { vol: 0.4, rate: rnd(1.6, 2), pan: clamp(b.x / W * 1.4 - 0.7, -0.7, 0.7) }); }
      }
    }
    b.turn -= dt;
    if (b.dir !== b.face && b.turn <= 0) { b.dir = (b.dir + (((b.face - b.dir + 8) & 7) <= 4 ? 1 : 7)) & 7; b.turn = 0.028; }
  }
  function chew() {
    BASE.hp = Math.max(0, BASE.hp - WAR.chew);
    war.sore = T + 1.6;
    if (T - gnawT > 0.42) { gnawT = T; sfx.sample('bonk', { vol: 0.36, rate: rnd(1.5, 1.9), pan: 0.3 }); }
    if (!war.cried) { war.cried = true; tip('냄비 사령부가 공격받고 있습니다!'); siren(); ping = { x: BASE.x - 90, y: BASE.y, t: 0 }; }
  }
  const shove = (u, x, y) => { u.x += x; u.y += y; if (!u.bug && (!u.goal || u.foe)) { u.tx += x; u.ty += y; } };
  function spread(men) {
    const n = men.length, all = n + bugs.length, who = (i) => (i < n ? men[i] : bugs[i - n]);
    for (let i = 0; i < all; i++) for (let j = i + 1; j < all; j++) {
      const a = who(i), b = who(j), gap = a.bug || b.bug ? 26 : 37, dx = b.x - a.x, dy = (b.y - a.y) * 1.35;
      if (dx > gap || dx < -gap || dy > gap || dy < -gap) continue;
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= gap) continue;
      const push = (gap - d) * 0.32, wa = a.bug === b.bug ? 0.5 : a.bug ? 1 : 0, ux = dx / d, uy = dy / d / 1.35;
      shove(a, -ux * push * wa, -uy * push * wa); shove(b, ux * push * (1 - wa), uy * push * (1 - wa));
    }
  }
  function battle(dt) {
    war.t += dt;
    const men = troops();
    for (const u of men) u.ring = 0;
    for (const b of bugs) if (b.prey) b.prey.ring++;
    if (!war.over) {
      for (const u of men) think(u, dt);
      const next = WAR.waves[war.wave];
      if (next && (war.t > next[0] || (war.wave && !bugs.length && war.t > war.calm + WAR.calm))) {
        hatch(next[1], 0); hatch(next[2], 1);
        if (war.wave) { tip(war.wave === WAR.waves.length - 1 ? '마지막 벌레떼입니다!' : '벌레떼가 더 옵니다!'); sfx.sample('beep', { vol: 0.42, rate: 1.28 }); }
        war.wave++;
        ping = next[1] ? { x: 10, y: 430, t: 0 } : { x: 600, y: 560, t: 0 };
      }
      if (bugs.length) war.calm = war.t;
    }
    for (const b of [...bugs]) swarm(b, dt, men);
    spread(men);
    for (let i = darts.length - 1; i >= 0; i--) { const s = darts[i]; s.t += dt / s.d; if (s.t >= 1) { darts.splice(i, 1); splash(s); } }
    if (one.mend) { one.busy = BASE.hp < 1500 && !potOpen && one.v < 20; if (one.busy && BASE.hp > 0) BASE.hp = Math.min(1500, BASE.hp + dt * (war.over ? 500 : 9)); }
    if (war.noteT && T > war.noteT) { war.noteT = 0; note.classList.remove('on'); }
    if ((war.vital -= dt) < 0) { war.vital = 0.1; vitals(); }
    if (!war.over) {
      const left = troops().length;
      if (war.wave === WAR.waves.length && !bugs.length) finish('win');
      else if (BASE.hp <= 0 || !left) finish('lose');
      else if (war.t > WAR.end) finish(war.orders && bugs.length < 4 && left > 3 ? 'win' : 'lose');
      else guide();
    }
  }
  function finish(how) {
    war.over = how;
    war.free(); war.free = () => {};
    war.box = null;
    if (war.arm) arm(null);
    ptr = drag = null;
    goal.classList.remove('on');
    const men = troops(), win = how === 'win';
    if (win) {
      for (const b of [...bugs]) crumble(b);
      men.forEach((u) => { rest(u); u.face = 2; u.look = 9; after(rnd(0, 0.18), () => { u.hop = T + 1.05; }); });
      sfx.sparkle();
    } else {
      potOpen = T;
      lid = { x: 0, y: -116, vx: -92, vy: -330, r: 0, t: 0 };
      for (const b of bugs) { b.flee = rnd(-1, 1) || 0.5; b.prey = null; }
      for (let i = 0; i < 14; i++) puffs.push({ c: 'steam', x: BASE.x + rnd(-26, 26), y: BASE.y - 118 + rnd(-8, 8), vy: rnd(-120, -40), r: rnd(16, 30), t: 0, d: rnd(0.8, 1.5) });
      men.forEach((u) => rest(u));
      sfx.sample('crash', { vol: 0.55, rate: 0.8 });
      sfx.steam(1.2, 0.2);
    }
    portrait('violet');
    after(win ? 0.2 : 0.45, () => { if (!war) return; note.classList.remove('on'); box.innerHTML = `<b>${win ? '승리!' : '다음에는 막아요!'}</b><span>잡은 벌레 ${war.killed} · 남은 대원 ${men.length}</span>`; box.className = `cm-end on ${how}`;
      const under = (y) => men.filter((u) => Math.abs(u.x - 570) < 190 && u.y > y - 66 && u.y - 55 < y + 66).length;
      box.style.top = `${[258, 118, 400].sort((a, b) => under(a) - under(b))[0] / H * 100}%`; });
    after(win ? 1.75 : 2.1, () => { if (war) war.out(how); });
  }
  const vitals = () => {
    if (card === 'group') panel.querySelectorAll('.cm-wire').forEach((e, i) => { const t = crew[i] ? tone(crew[i].hp) : ''; if (!e.classList.contains(t || 'ok')) { e.classList.remove('ok', 'hurt', 'bad'); e.classList.add(t || 'ok'); } });
    const hp = panel.querySelector('.cm-hp'), k = card === 'base' ? BASE.hp / 1500 : picked ? picked.hp : 1;
    if (hp && card !== 'worker') { num(hp, card === 'base' ? `${Math.ceil(BASE.hp)}/1500` : `${Math.round(k * 40)}/40`); hp.style.color = { hurt: '#d8c53a', bad: '#ee4a34' }[tone(k)] || ''; }
    if (war && crew[0] && crew[0].k === 't') { const u = crew[0]; cells[6].classList.toggle('tip', !war.over && !war.hotOnce && war.wave > 1 && bugs.length > 2 && !war.arm); press(war.arm ? -1 : war.spiceT > T ? 6 : u.loop ? 3 : { move: 0, amove: 2, hit: 2, hold: 4 }[u.ord] ?? 1); }
  };
  function guide() {
    if (war.touched || war.shown) return;
    if (!war.from) { if (war.t < 4 || !squad.length || !nearest(bugs, squad[0], 9999)) return; war.from = war.t; }
    const k = war.t - war.from;
    if (!war.frame) { const xs = squad.map((u) => u.x), ys = squad.map((u) => u.y); war.frame = [Math.min(...xs) - 34, Math.min(...ys) - 74, Math.max(...xs) + 34, Math.max(...ys) + 24]; }
    const [x0, y0, x1, y1] = war.frame, ease = (q) => { q = clamp(q); return q * q * (3 - 2 * q); }, b = nearest(bugs, squad[0], 9999);
    if (b && k < 2) war.mark = [b.x, b.y];
    const [bx, by] = war.mark || [300, 470];
    if (k < 1.1) { const e = ease(k / 0.85); drag = [x0, y0]; ptr = [lerp(x0, x1, e), lerp(y0, y1, e)]; war.hint = '끌어서 고르고'; }
    else if (k < 2) { const e = ease((k - 1.15) / 0.75); drag = null; ptr = [lerp(x1, bx, e), lerp(y1, by - 6, e)]; war.hint = '벌레를 눌러요'; }
    else {
      ptr = [bx, by - 6];
      if (k > 2 + (war.taps || 0) * 0.8 && (war.taps || 0) < 2) { war.taps = (war.taps || 0) + 1; marks.push({ x: bx, y: by, t: 0, col: '#ff4330' }); }
      if (k > 4) { war.shown = true; ptr = null; }
    }
  }
  function voice(kind, u = crew[0]) {
    if (!u || u.dead || (kind !== 'hot' && T - (war.said || -9) < (kind === 'pick' ? 0.9 : 2.2))) { sfx.tick(); return; }
    war.said = T;
    say.textContent = pick(ANS[u.k === 'w' ? 'w' : kind]);
    sayU = u; sayT = 1.3; talk = 1; war.talkT = T + 0.7;
    say.classList.add('on');
    portrait(u.k === 'w' ? 'orange' : 'violet');
    sfx.blip(u.k === 'w' ? 300 : 620);
    sfx.sample('servo', { vol: 0.28, rate: u.k === 'w' ? 0.9 : 1.3 });
  }
  function pickUp(list, quiet = false) {
    if (list.some((u) => u.k === 't')) list = list.filter((u) => u.k === 't');
    if (!list.length) return;
    if (list.length > 1) select('group', null, list); else select(list[0].k === 'w' ? 'worker' : 'trooper', list[0]);
    vitals();
    if (!quiet) voice('pick', pick(crew)); else portrait(crew[0].k === 'w' ? 'orange' : 'violet');
  }
  function order(ord, x, y, foe = null, z = 1) {
    const list = crew.filter((u) => u.k === 't'), red = ord === 'amove' || ord === 'hit';
    crew.forEach((u) => { if (u.k === 'w') { u.mend = false; tell(u, x, y); } });
    if (foe) foe.mark = T + 0.8;
    marks.push({ x, y, t: 0, col: red ? '#ff4330' : 0, z });
    war.orders++;
    if (war.orders > 1) goal.classList.remove('on');
    if (list.length) {
      const cx = list.reduce((a, u) => a + u.x, 0) / list.length, cy = list.reduce((a, u) => a + u.y, 0) / list.length;
      const wide = Math.max(...list.map((u) => Math.hypot(u.x - cx, u.y - cy))), k = wide > 125 ? 110 / wide : 1;
      for (const u of list) {
        const from = [u.x, u.y];
        rest(u, ord === 'patrol' ? 'amove' : ord);
        const gx = clamp(x + (u.x - cx) * k, 30, 1160);
        u.goal = [gx, clamp(y + (u.y - cy) * k, 60, roof(gx) - 8)];
        if (ord === 'patrol') u.loop = from;
        if (ord === 'hit') u.aim = foe;
        u.stuck = 0; u.px = u.x; u.py = u.y; u.scan = 0;
      }
    }
    voice(red ? 'hit' : 'go', pick(crew));
    vitals();
  }
  function arm(kind) {
    war.arm = kind;
    hot = -1;
    if (kind) { deck([0, 0, 0, 0, 0, 0, 0, 0, 'cancel']); tip(kind === 'move' ? '옮길 곳을 고르세요' : kind === 'patrol' ? '순찰할 곳을 고르세요' : '공격할 곳을 고르세요', 99); return; }
    note.classList.remove('on'); war.noteT = 0;
    deck(CARD[!crew[0] ? card : crew[0].k === 't' ? 'group' : 'worker']);
    vitals();
  }
  function command(name) {
    const men = crew.filter((u) => u.k === 't');
    if (name === 'cancel') { if (war.arm) { arm(null); sfx.tick(); } return; }
    if (name === 'robot') { tip('소금이 부족합니다. 소금을 더 채취하십시오.'); sfx.sample('beep', { vol: 0.36, rate: 0.82 }); return; }
    if (!crew.length) return;
    sfx.tick();
    if (name === 'fix' || name === 'salt' || name === 'serve') { crew.forEach((u) => { if (name === 'fix') repair(u); else { u.mend = u.away = u.busy = false; u.wait = 0; work(u); } }); voice('go'); return; }
    if (name === 'move' || ((name === 'aim' || name === 'patrol') && men.length)) { arm(name); return; }
    if (!men.length) { if (name === 'stop') crew.forEach((u) => tell(u, u.x, u.y)); return; }
    if (name === 'stop') { men.forEach((u) => rest(u)); war.orders++; }
    if (name === 'hold') { men.forEach((u) => rest(u, 'hold')); war.orders++; }
    if (name === 'spice') {
      const ok = men.filter((u) => u.hp > 0.26);
      if (!ok.length) { tip('체력이 부족합니다.'); sfx.sample('beep', { vol: 0.3, rate: 0.82 }); return; }
      ok.forEach((u) => { u.hp -= 10 / WAR.hp; u.heat = WAR.hot; for (let i = 0; i < 4; i++) puffs.push({ c: 'heat', x: u.x + rnd(-10, 10), y: u.y - 46, vy: rnd(-60, -25), r: rnd(8, 14), t: 0, d: 0.6 }); });
      war.spiceT = T + 0.3;
      voice('hot', pick(ok));
      sfx.sizzle(0.5);
    }
    if (name === 'spice') { war.hotOnce = true; cells[6].classList.remove('tip'); }
    vitals();
  }
  function repair(u) {
    u.mend = u.away = true; u.carry = 0; u.wait = 0; u.next = null; u.busy = u.hide = false;
    go(u, ...rim(BASE, u === one ? 1004 : u.x, u === one ? 378 : u.y, 14), () => { u.face = toward(BASE.x - u.x, BASE.y + BASE.cy - u.y); });
  }
  const bugAt = (x, y, r = 0) => { let best = null, d = 1; for (const b of bugs) { const k = Math.hypot((x - b.x) / (27 + r), (y - b.y + 14) / (23 + r)); if (k < d) { d = k; best = b; } } return best; };
  const wired = (x, y) => crew.find((u, i) => Math.abs(x - 474.5 - 58.4 * (i % 6)) < 28 && Math.abs(y - 672 - 60 * ((i / 6) | 0)) < 28);
  const inMini = (x, y) => { const mx = x - 182, my = y - 565; return mx > 159 && mx < 209 && my > 41 && my < 64 ? [(mx - 161) * W / 46, (my - 43) * W / 46] : null; };
  function hand() {
    let lastUp = -9, lx = 0, ly = 0;
    function put(kind, x, y, p) {
      const b = bugAt(x, y, p.touch ? 24 : 4), z = p.touch ? 1.7 : 1;
      if (kind === 'right') {
        if (!crew.length) return;
        if (crew[0].k === 'w' && baseAt(x, y)) command('fix'); else if (b && crew[0].k === 't') order('hit', b.x, b.y, b, z); else order('move', x, y, null, z);
      } else if (kind === 'aim' && b) order('hit', b.x, b.y, b, z);
      else order(kind === 'left' || kind === 'aim' ? 'amove' : kind, x, y, b, z);
    }
    function panelTap(x, y, p) {
      let best = -1, d = p.touch ? 46 : 33;
      cells.forEach((e, i) => { const k = Math.max(Math.abs(x - [1029, 1103, 1178][i % 3]), Math.abs(y - [611, 677, 741][(i / 3) | 0])); if (k < d) { d = k; best = i; } });
      if (best >= 0) { if (keys[best]) command(keys[best]); return; }
      const u = card === 'group' && wired(x, y), m = inMini(x, y);
      if (u) pickUp(p.shift ? crew.filter((v) => v !== u) : [u]);
      if (m && war.arm) { const a = war.arm; arm(null); put(a, ...m, p); }
    }
    function click(x, y, p) {
      const twice = !p.shift && T - lastUp < 0.36 && Math.hypot(x - lx, y - ly) < (p.touch ? 46 : 22), near = bugAt(x, y, p.touch ? 24 : 4), men = crew.some((u) => u.k === 't');
      lastUp = twice ? -9 : T; lx = x; ly = y;
      let u = near ? null : unitAt(x, y);
      if (!u && p.touch && !near) u = nearest(troops(), { x, y: y + 26 }, 36);
      if (u && !twice && !war.pro && men && u.k === 't' && crew.length > 1 && nearest(bugs, { x, y }, 200)) u = null;
      if (u) {
        if (twice || p.e.ctrlKey || p.e.metaKey) { const kin = team.filter((v) => v.k === u.k && !v.hide).sort((a, b) => far(a, u) - far(b, u)); pickUp((p.shift ? [...new Set([...crew, ...kin])] : kin).slice(0, 12)); return; }
        if (p.shift) { war.pro = 2; const l = crew.includes(u) ? crew.filter((v) => v !== u) : crew.length < 12 ? [...crew, u] : crew; pickUp(l.length ? l : [u]); return; }
        if (crew.length === 1 && crew[0] === u) poke(u); else pickUp([u]);
        return;
      }
      if (!near && baseAt(x, y) && (war.pro || !men || !bugs.length)) { select('base'); vitals(); portrait('none'); sfx.tick(); return; }
      if (!men) { if (war.pro === 2 || (war.pro && crew.length)) return; pickUp(nearby({ x, y }), true); }
      put('left', x, y, p);
    }
    const CODE = { KeyM: 'move', KeyS: 'stop', KeyA: 'aim', KeyP: 'patrol', KeyH: 'hold', KeyT: 'spice', Escape: 'cancel' }, sets = { 1: squad, 2: patrol, 3: guards };
    const group = (e) => {
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), s = document.getElementById('settings');
      if (!n || !e.ctrlKey || e.altKey || e.metaKey || !war || (s && !s.hidden)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat || !crew.length) return;
      war.touched = true; war.pro = 2; ptr = drag = null;
      sets[n[1]] = [...crew];
      sfx.tick();
    };
    window.addEventListener('keydown', group, true);
    const free = takeInput(stage, {
      down(p) {
        const x = p.x * W, y = p.y * H;
        if (p.button === 1) return;
        war.touched = true; ptr = drag = null;
        if (p.button === 2) {
          war.pro = war.pro || 1;
          const m = y > roof(x) && inMini(x, y);
          if (war.arm) arm(null); else if (m) put('right', ...m, p); else if (y < roof(x)) put('right', x, y, p);
        } else if (y >= roof(x)) panelTap(x, y, p);
        else if (war.arm) { const a = war.arm; arm(null); put(a, x, y, p); } else war.box = { x0: x, y0: y, x, y, on: false };
      },
      move(p) {
        const b = war && war.box;
        if (!b) return;
        b.x = p.x * W; b.y = Math.min(p.y * H, roof(b.x) - 2);
        if (Math.hypot(b.x - b.x0, b.y - b.y0) > (p.touch ? 17 : 8)) b.on = true;
      },
      up(p, off) {
        const b = war && war.box;
        if (!b) return;
        war.box = null;
        if (off) return;
        if (b.on) {
          const x0 = Math.min(b.x0, b.x), x1 = Math.max(b.x0, b.x), y0 = Math.min(b.y0, b.y), y1 = Math.max(b.y0, b.y);
          let l = team.filter((u) => !u.hide && u.x > x0 - 10 && u.x < x1 + 10 && u.y > y0 && u.y - 48 < y1);
          if (l.some((u) => u.k === 't')) l = l.filter((u) => u.k === 't');
          if (p.shift && l.length) l = [...new Set([...crew.filter((u) => u.k === l[0].k), ...l])];
          if (l.length) { pickUp(l.slice(0, 12)); return; }
          if (x1 - x0 + y1 - y0 > 44) return;
        }
        click(b.x0, b.y0, p);
      },
      key(code, on, e) {
        const n = /^(?:Digit|Numpad)([1-9])$/.exec(code), name = CODE[code];
        if (!name && !(n && (sets[n[1]] || e.shiftKey))) return false;
        if (name === 'cancel' && !war.arm) return false;
        if (!on || e.repeat) return true;
        war.touched = true; war.pro = 2; ptr = drag = null;
        if (!n) { if (keys.includes(name)) command(name); return true; }
        const old = (sets[n[1]] || []).filter((u) => !u.dead);
        if (e.shiftKey) sets[n[1]] = [...new Set([...old, ...crew])].slice(0, 12); else pickUp(old.slice(0, 12));
        return true;
      },
      lost() { if (war) war.box = null; },
    });
    return () => { window.removeEventListener('keydown', group, true); free(); };
  }
  function play(L, stop) {
    goal.innerHTML = `<span><b>임무 목표:</b> 냄비 사령부를 지키세요</span><span>끌어서 고르고, 누른 곳으로 보내요</span><small>${matchMedia('(pointer: coarse)').matches ? '매운 고추 단추' : '<i>T</i> 매운 고추'}: 잠깐 두 배로 빨리 쏴요</small>`;
    goal.classList.add('on');
    stage.classList.remove('cm-now');
    return new Promise((done) => {
      const out = (how) => {
        if (!war) return;
        war.free();
        if (war.arm) arm(null);
        cells[6].classList.remove('tip');
        war = null;
        for (const b of [...bugs]) crumble(b);
        darts.length = arcs.length = 0;
        ptr = drag = ping = null;
        for (const e of [goal, note, box]) e.classList.remove('on');
        for (const u of troops()) { rest(u); u.heat = 0; u.spd = 102; }
        if (one.mend) { one.mend = one.busy = one.away = false; work(one); }
        if (card !== 'worker') select('none');
        done(how);
      };
      war = { t: 0, wave: 0, calm: 0, killed: 0, orders: 0, vital: 0, noteT: 0, spiceT: 0, sore: 0, free() {}, out };
      alarm = true;
      for (const u of troops()) {
        const to = [u.tx, u.ty];
        Object.assign(u, { hp: 1, kills: 0, heat: 0, cool: rnd(0, 0.5), scan: 0, then: null, away: false });
        rest(u);
        if (Math.hypot(to[0] - u.x, to[1] - u.y) > 4) { u.ord = 'move'; u.goal = to; u.stuck = 0; u.px = u.x; u.py = u.y; }
      }
      repair(one);
      pickUp(squad, true);
      ping = { x: 10, y: 430, t: 0 };
      siren();
      war.free = hand();
      stop.then(() => out('skip'));
      if (window.__dev) window.__dev.cm = { get war() { return war; }, get crew() { return crew; }, team, bugs, BASE, squad, one, WAR };
    });
  }
  const SCRAP = [0, 1, 2].map(() => {
    const e = canvas('', null, 120, 72), q = e.getContext('2d');
    q.save(); q.translate(60, 36); q.scale(1, 0.55);
    for (let i = 0; i < 6; i++) q.drawImage(PUFF.dark, rnd(-46, -22), rnd(-46, -22), 68, 68);
    q.restore();
    for (let i = 0; i < 24; i++) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()), x = 60 + Math.cos(a) * r * 48, y = 36 + Math.sin(a) * r * 24, z = rnd(1.4, 4.6) * (1.2 - r * 0.6); q.fillStyle = '#1c130e'; q.fillRect(x - z - 0.8, y - z * 0.7 - 0.2, z * 2 + 1.6, z * 1.4 + 1.6); q.fillStyle = pick(['#4a3226', '#33241c', '#8a5a33', '#c98b46']); q.fillRect(x - z, y - z * 0.7, z * 2, z * 1.4); }
    return e;
  });
  function drawScraps() { for (const s of scraps) { const w = 62 * Math.min(1, 0.6 + s.t * 5); g.globalAlpha = clamp((9 - s.t) / 2) * 0.9; g.save(); g.translate(s.x, s.y - 2); g.scale(s.f, 1); g.drawImage(SCRAP[s.n], -w / 2, -w * 0.3, w, w * 0.6); g.restore(); } g.globalAlpha = 1; }
  function poseBug(b) {
    const [n, f] = FR[b.dir], run = b.v > 40, beat = b.walk / 25;
    b.f = f;
    b.pose = `bug_${(run && Math.floor(beat) % 2) || b.kick > 0.45 ? 'a' : 'b'}${n}`;
    b.up = run ? Math.abs(Math.sin(beat * Math.PI)) * 4 : 0;
  }
  function drawBug(b) {
    const k = b.kick ? Math.sin(b.kick * Math.PI) * 11 : 0, x = b.x + (k && Math.cos(b.hit) * k), y = b.y - b.up + (k && Math.sin(b.hit) * k * 0.7);
    spr(b.pose, x, y, b.f);
    if (b.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; spr(b.pose, x, y, b.f); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
  const fires = () => (potOpen ? 5 : BASE.hp < 500 ? 4 : BASE.hp < 1000 ? 2 : 0);
  function ruin(dt) {
    const n = fires();
    for (let i = 0; i < n; i++) if (Math.random() < dt * 5) puffs.push({ c: 'dark', x: BASE.x + FIRES[i][0] + rnd(-4, 4), y: BASE.y + FIRES[i][1] - 34, vy: -34, r: rnd(11, 19), t: 0, d: 1.7 });
    if (potOpen && Math.random() < dt * 15) puffs.push({ c: 'steam', x: BASE.x + rnd(-18, 18), y: BASE.y - 122, vy: rnd(-75, -45), r: rnd(13, 22), t: 0, d: 1.5 });
    for (const h of hats) { h.vz -= 330 * dt; h.z += h.vz * dt; h.x += h.vx * dt; if (h.z < 0) { h.z = 0; h.vz *= -0.35; h.vx *= 0.4; h.vr *= 0.3; if (Math.abs(h.vz) < 14) h.vz = h.vr = 0; } h.r += h.vr * dt; }
    if (!lid || lid.down) return;
    lid.vy += 520 * dt; lid.x += lid.vx * dt; lid.y += lid.vy * dt; lid.r -= 5.2 * dt;
    if (lid.vy < 0 || lid.y < 92) return;
    if (lid.vy > 120) { lid.vy *= -0.32; lid.vx *= 0.5; sfx.sample('crash', { vol: 0.14, rate: 1.7 }); } else { lid.down = true; lid.r = -0.12; }
  }
  function flame(x, y, s, q) {
    const t = c.reduce() ? 0.3 : T;
    g.globalAlpha = 0.9; g.drawImage(PUFF.dark, x - 19 * s, y - 10 * s, 38 * s, 17 * s);
    for (const [im, n, wide, high, big] of [[FIRE.red, 10, 9, 46, 13], [FIRE.hot, 10, 5, 30, 10]]) for (let i = 0; i < n; i++) {
      const k = (t * (1.25 + (i % 3) * 0.17) + i / n + q * 0.37) % 1, w = Math.sin(i * 2.4 + q) * wide * (1 - k * 0.75) + Math.sin(t * 6 + i * 1.7 + q) * 2.6 * k, r = big * (1 - k * 0.72) * (0.5 + 0.5 * Math.min(1, k * 5)) * s;
      g.globalAlpha = Math.min(1, (1 - k) * 1.7);
      g.drawImage(im, x + w * s - r, y - 3 * s - k * high * s - r * 1.25, r * 2, r * 2.9);
    }
    g.globalAlpha = 1;
  }
  function drawRuin() {
    const n = fires(), x = BASE.x, y = BASE.y;
    if (potOpen) {
      g.fillStyle = '#1b120c'; g.beginPath(); g.ellipse(x - 0.8, y - 116, 27.5, 13.6, 0, 0, 7); g.fill();
      g.fillStyle = '#7a3512'; g.beginPath(); g.ellipse(x - 0.8, y - 113, 23, 9.6, 0, 0, 7); g.fill();
      g.globalCompositeOperation = 'lighter'; g.drawImage(JETS, x - 26, y - 128, 52, 28); g.globalCompositeOperation = 'source-over';
      flame(x - 8, y - 110, 0.95, 9); flame(x + 9, y - 109, 0.8, 4);
    }
    for (let i = 0; i < n; i++) flame(x + FIRES[i][0], y + FIRES[i][1], FIRES[i][2], i);
  }
  function drawFight() {
    for (const h of hats) {
      g.globalAlpha = clamp((3.4 - h.t) / 0.6);
      g.save(); g.translate(h.x, h.y - h.z - 5); g.rotate(h.r); g.strokeStyle = '#4b4640'; g.lineWidth = 2; g.fillStyle = '#fbf7ee';
      g.beginPath();
      for (const [x, y, r] of [[-5, -4.6, 4.6], [5, -4.6, 4.6], [0, -7, 5.4]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
      g.rect(-6, -3, 12, 6.6); g.stroke(); g.fill();
      g.fillStyle = '#d3cabb'; g.fillRect(-6, 0.6, 12, 1.2); g.fillRect(-2.4, -6, 0.9, 4.6); g.fillRect(2, -6, 0.9, 4.6); g.restore();
    }
    g.globalAlpha = 1;
    for (const a of arcs) {
      const q = a.t / 0.13;
      g.save(); g.translate(a.x, a.y); g.rotate(a.a); g.scale(1, a.f); g.globalAlpha = 1 - q * 0.8; g.fillStyle = '#fff6dc';
      g.beginPath(); g.arc(-9, 0, 17, -1.15 + q * 0.5, 0.5 + q * 0.7); g.arc(-13, -1, 16, 0.45 + q * 0.7, -1 + q * 0.5, true); g.fill(); g.restore();
    }
    g.globalAlpha = 1; g.lineCap = 'round';
    for (const s of darts) {
      const a = Math.max(0, s.t - 0.42), x0 = lerp(s.sx, s.x, a), y0 = lerp(s.sy, s.y, a), x1 = lerp(s.sx, s.x, s.t), y1 = lerp(s.sy, s.y, s.t);
      g.strokeStyle = s.hot ? '#ff6a14' : '#f3ae12'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = s.hot ? '#ffd9a0' : '#fff0ae'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(lerp(x0, x1, 0.4), lerp(y0, y1, 0.4)); g.lineTo(x1, y1); g.stroke();
    }
    g.lineCap = 'butt';
    if (lid) {
      g.save(); g.translate(BASE.x + lid.x, BASE.y + lid.y); g.rotate(lid.r); g.beginPath(); g.ellipse(0, 0, 28.5, 14.6, 0, 0, 7); g.clip();
      g.drawImage(atlas, SP.base[0] + 148, SP.base[1] + 26, 104, 56, -29, -15.6, 57.8, 31.1); g.restore();
    }
  }
  function drawHand() {
    const b = war.box;
    if (b && b.on) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.strokeRect(b.x0, b.y0, b.x - b.x0, b.y - b.y0); g.strokeStyle = '#2fdc4e'; g.lineWidth = 1.5; g.strokeRect(b.x0, b.y0, b.x - b.x0, b.y - b.y0); }
    if (ptr && war.hint) { g.font = `600 ${Math.max(20, 12.5 * W / Math.max(1, root.clientWidth))}px Pretendard, 'Malgun Gothic', sans-serif`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.85)'; g.fillStyle = '#7bf095'; g.strokeText(war.hint, ptr[0] + 32, ptr[1] + 30); g.fillText(war.hint, ptr[0] + 32, ptr[1] + 30); }
  }
  function drawPing(q, z, vx, vy, s) {
    if (!ping) return;
    ping.t += 0.12;
    if (ping.t > 3.6) { if (war) ping = null; else ping.t = 0; return; }
    const x = (vx + ping.x * s) * z, y = (vy + ping.y * s) * z, r = (4 + (1 - (ping.t % 1.2) / 1.2) * 52) * z, odd = Math.floor(ping.t / 0.24) % 2;
    if (ping.t > 2.4 && odd) return;
    q.strokeStyle = ping.t > 2.4 || odd ? '#ff3b28' : '#ffd9d2'; q.lineWidth = 1.6 * z;
    q.strokeRect(x - r, y - r, r * 2, r * 2);
    q.beginPath(); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { q.moveTo(x + a * r * 1.7, y + b * r * 1.7); q.lineTo(x + a * r, y + b * r); } q.stroke();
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
    if (card === 'worker' && picked) press(picked.mend ? 3 : picked.busy ? 4 : picked.carry ? 5 : 0);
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
      if (!sheet.complete || !bugPic.complete) await Promise.race([Promise.all([sheet, bugPic].map((p) => p.decode().catch(() => 0))), sleep(1500)]);
      if (gone) return;
      sheet.onload = bugPic.onload = bugPic.onerror = bake;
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
      if (who === 'clawd') { if (card !== 'worker' || (alarm && picked !== one)) select('worker', one); portrait('orange'); }
      if (who === 'codex') portrait('violet');
      if (who === 'none') portrait('none');
    },
    cue(name) {
      if (name === 'paint') {
        const a = [squadAt.x - 138, squadAt.y - 136], b = [squadAt.x + 112, squadAt.y + 54], k0 = T, my = ++pulls, dur = fast || c.reduce() ? 0.01 : 0.36;
        one.sel = false;
        squad.forEach((u, i) => { u.away = false; go(u, squadAt.x + SQUAD[i][0], squadAt.y + SQUAD[i][1]); });
        const pull = () => {
          if (gone || my !== pulls) return;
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
        pulls++;
        drag = ptr = null;
        station();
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
      if (name === 'rush') {
        painting = false;
        pulls++;
        drag = ptr = null;
        station();
        guards.forEach((u) => { u.face = 4; u.look = 30; });
        for (const s of stains) s.t = Math.max(s.t, 8.6);
        siren();
        ping = { x: 30, y: 430, t: 0 };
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
    play,
    update(t, dt) {
      if ((sizeT -= dt) <= 0) { sizeT = 0.5; fit(); }
      const set = war && !war.over && document.getElementById('settings');
      if (!set || set.hidden) step(dt);
      draw();
      drawFace(t, dt);
      hud(dt);
      const x = c.mouse.x * W, y = c.mouse.y * H, want = war && war.arm ? 'aim' : y >= roof(x) ? '' : war && bugAt(x, y) ? 'foe' : unitAt(x, y) || baseAt(x, y) ? 'over' : '';
      if (want !== cursor) { if (cursor) root.classList.remove(cursor); cursor = want; if (want) root.classList.add(want); }
      if (sayT > 0) { sayT -= dt; if (sayT <= 0) say.classList.remove('on'); else { say.style.left = `${clamp(sayU.x / W * 100, 8, 92)}%`; say.style.top = `${Math.max(7, (sayU.y - 62) / H * 100)}%`; } }
    },
    hurry() { fast = true; },
    async leave() {
      if (war) war.out('skip');
      if (!c.reduce()) { fuzz(true); sfx.swish(0.12); }
      await sleep(fast ? 40 : 120);
      gone = true;
      if (window.__dev) window.__dev.cm = null;
      clearInterval(hiss);
      stage.classList.remove('cm-now', 'cm-mute');
      ['--wires', '--items'].forEach((n) => root.style.removeProperty(n));
    },
  };
}
