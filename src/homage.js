import { embedUrl } from './dish.js';
const A = (n) => embedUrl(`assets/homage/${n}.webp`);
export const HOMAGE_IMAGES = [
  'command_field', 'command_console', 'command_orange', 'command_violet', 'command_orange_face', 'command_violet_face', 'command_orange_wire', 'command_violet_wire',
  'slash_orange', 'slash_violet', 'slash_both', 'slash_hunger', 'slash_shade_orange', 'slash_shade_violet', 'slash_shade_hunger',
  'tavern_hall', 'tavern_host', 'tavern_art', 'tavern_frame',
  'parade_meadow', 'parade_flat', 'parade_tumble',
  'parade_dumpling', 'parade_leek', 'parade_egg', 'parade_chili', 'parade_mushroom', 'parade_toast', 'parade_octopus', 'parade_pudding',
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function make(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
function img(name, cls, parent) {
  const i = make('img', cls, parent);
  i.src = A(name);
  i.alt = '';
  i.draggable = false;
  return i;
}
function canvas(cls, parent, w, h) {
  const c = make('canvas', cls, parent);
  c.width = w;
  c.height = h;
  return c;
}
function shake(el, amp = 1, ms = 260) {
  const t0 = performance.now();
  const go = () => {
    const k = (performance.now() - t0) / ms;
    if (k >= 1 || !el.isConnected) { el.style.translate = ''; return; }
    const a = amp * (1 - k) * (1 - k);
    el.style.translate = `${rnd(-a, a).toFixed(2)}cqw ${rnd(-a, a).toFixed(2)}cqw`;
    requestAnimationFrame(go);
  };
  go();
}
function cutLetters(parent, text, cls, papers) {
  const box = make('div', cls, parent);
  [...text].forEach((ch, i) => {
    if (ch === ' ') { make('span', 'gap', box); return; }
    const s = make('span', 'ltr', box);
    const p = papers[i % papers.length];
    s.textContent = ch;
    s.style.cssText = `--i:${i};--r:${rnd(-9, 9).toFixed(1)}deg;--y:${rnd(-0.5, 0.5).toFixed(2)}cqw;--s:${rnd(0.9, 1.16).toFixed(2)};background:${p[0]};color:${p[1]}`;
  });
  return box;
}
const CMD = {
  zoom: 1.12, off: [-6, -4],
  salts: [[81, 38], [76.5, 32], [85, 46], [86, 53], [70, 27]], door: [31.5, 43], home: { orange: [47, 45], violet: [58, 53] },
  squad: [[-6, 3], [6.5, 1.5], [-1, 7.5], [-8.5, 9], [6, 9]],
  miners: [[62, 36], [72, 37], [45, 41], [78, 47]],
  hp: { orange: '60/60', violet: '40/40' },
  paints: ['#c5281c', '#e2a21b', '#2f9d45', '#2f63d6', '#a63fc0'],
  spots: [[42, 39], [67, 51], [37, 52], [51, 58], [60, 38], [73, 45]],
  poke: {
    orange: ['주방, 준비 끝!', '접시 나릅니다!', '왜요? 저 바빠요.', '그만 좀 누르세요!', '…간지러워요.'],
    violet: ['색 장전 완료!', '어디에 칠할까요?', '그거 제 구름 머리예요.', '자꾸 누르면 보라색 됩니다?', '…한 번만 더요.'],
  },
};
const CMD_ICONS = [
  '<circle cx="12" cy="12" r="9.5" class="o"/><path d="M5 10h7V6l7 6-7 6v-4H5z"/>', '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z" class="o"/><path d="M7 10h10v4H7z"/>', '<path d="M10 2h4v4l2 3v11a2 2 0 01-2 2h-4a2 2 0 01-2-2V9l2-3z"/>',
  '<circle cx="5" cy="5" r="3"/><circle cx="19" cy="19" r="3"/><path d="M6 8l2-2 7 7 2-2v7h-7l2-2z"/>', '<path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/>', '<path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-4 3-7 2 1 3 2 4 4 1-3 1-6 0-10z"/>',
  '<path d="M2 19L16 2c5 4 5 9 1 12l-4 3-3-3-5 6z"/>', '', '<circle cx="12" cy="12" r="9.5" class="o"/><path d="M7 5l5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5-5-5z"/>',
];
function commandScene(c, G) {
  const { root, sfx } = c;
  const map = make('div', 'cm-map', root);
  img('command_field', 'cm-field', map);
  const stain = canvas('cm-layer', map, 1220, 686);
  const units = make('div', 'cm-units', map);
  const fx = canvas('cm-layer cm-fx', map, 1220, 686);
  make('div', 'cm-fog', root);
  const noise = canvas('cm-noise', root, 160, 90);
  const sel = make('div', 'cm-select', root);
  const goal = make('div', 'cm-goal', root, '임무 목표: 손님 한 분 배불리기');
  const res = make('div', 'cm-res', root, '<span><i class="salt"></i><b>8</b></span><span><i class="soup"></i><b>25</b></span><span><i class="seat"></i><b>1/9</b></span>');
  const saltEl = res.querySelector('b');
  const msgs = make('div', 'cm-msgs', root);
  const con = make('div', 'cm-console', root);
  const mini = canvas('cm-mini', con, 170, 135);
  const info = make('div', 'cm-info', con);
  const wire = img('command_orange_wire', '', info);
  const hpEl = make('b', '', info, CMD.hp.orange);
  const face = make('div', 'cm-face', con);
  const faceImg = img('command_orange_face', '', face);
  const faceNoise = canvas('', face, 64, 64);
  make('div', 'cm-cmds', con, CMD_ICONS.map((p) => `<i>${p ? `<svg viewBox="0 0 24 24">${p}</svg>` : ''}</i>`).join(''));
  img('command_console', 'cm-frame', con);
  let salt = 8, faceT = 0, talk = 0, miniT = 0, faceKey = 'orange', poked = { orange: 0, violet: 0 };
  const cam = { x: 0, y: 0 };
  const order = { x: -9, y: -9 };
  const shots = [], rings = [], sparks = [];
  const mapImg = new Image();
  mapImg.src = A('command_field');
  function unit(key, [x, y], speed) {
    const b = make('div', `cm-unit cm-${key}`, units, '<span class="ring"></span><span class="hp"></span>');
    const body = img(`command_${key}`, 'body', b);
    const carry = make('span', 'carry', b);
    const say = make('span', 'say', b);
    return { key, b, body, carry, say, x, y, tx: x, ty: y, speed, dir: 1, phase: 0, kick: 0, arrive: null, sayT: 0, busy: 0, after: null, sway: rnd(0, 6) };
  }
  function poke(u) {
    const list = CMD.poke[u.key];
    u.say.textContent = list[Math.min(poked[u.key]++, list.length - 1)];
    u.say.classList.add('on');
    u.sayT = 1.6;
    u.kick = 1;
    sfx.blip(u.key === 'orange' ? 300 : 620);
    sfx.sample('servo', { vol: 0.25, rate: u.key === 'orange' ? 0.9 : 1.3 });
  }
  const orange = unit('orange', CMD.home.orange, 12);
  const violet = unit('violet', CMD.home.violet, 13);
  const miners = CMD.miners.map((p) => unit('orange', p, rnd(10.5, 12.5)));
  const squad = CMD.squad.map((o) => unit('violet', [CMD.home.violet[0] + o[0], CMD.home.violet[1] + o[1]], rnd(11.5, 13.5)));
  const all = [orange, violet, ...miners, ...squad];
  const go = (u, x, y, arrive = null) => { u.tx = x; u.ty = y; u.arrive = arrive; };
  let mining = false;
  function mine(u, i, home = false) {
    if (!mining) return;
    const dig = () => {
      const [sx, sy] = CMD.salts[i];
      go(u, sx, sy, () => {
        u.busy = 1.1;
        u.after = () => { u.b.classList.add('carrying'); drop(); };
      });
    };
    const drop = () => go(u, CMD.door[0] + i * 0.9, CMD.door[1] + i * 0.8, () => {
      u.b.classList.remove('carrying');
      salt += 8;
      saltEl.textContent = salt;
      mine(u, i);
    });
    if (home) { u.b.classList.add('carrying'); drop(); } else dig();
  }
  function shoot(u, x, y, color) {
    u.kick = 1;
    u.dir = x < u.x ? 1 : -1;
    const sx = u.x - u.dir * 3.4, sy = u.y - 5;
    shots.push({ t: 0, sx, sy, x, y, color });
    for (let i = 0; i < 5; i++) sparks.push({ x: sx * 12.2, y: sy * 6.86, vx: -u.dir * rnd(40, 190), vy: rnd(-60, 60), g: 0, life: 0.12, t: 0, r: rnd(3, 7), color: i < 2 ? '#ffffff' : '#ffd24a' });
    sfx.pop(0.8);
  }
  function splat(x, y, color) {
    const g = stain.getContext('2d');
    g.save();
    g.translate(x * 12.2, y * 6.86);
    g.scale(0.72, 0.4);
    g.fillStyle = color;
    g.globalAlpha = 0.86;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rnd(-0.2, 0.2), d = rnd(16, 34), r = rnd(11, 22);
      g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, 7); g.fill();
    }
    g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill();
    for (let i = 0; i < 12; i++) { const a = rnd(0, 7), d = rnd(50, 96); g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, rnd(3, 9), rnd(2, 6), a, 0, 7); g.fill(); }
    g.globalAlpha = 0.22;
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(-12, -16, 13, 5, -0.4, 0, 7); g.fill();
    g.restore();
    for (let i = 0; i < 10; i++) sparks.push({ x: x * 12.2, y: y * 6.86, vx: rnd(-150, 150), vy: rnd(-220, -80), g: 720, life: rnd(0.3, 0.5), t: 0, r: rnd(2, 5), color });
    sfx.sample('splat', { vol: 0.5, rate: rnd(0.85, 1.25), pan: (x - 50) / 60 });
  }
  function message(text) {
    const m = make('div', 'cm-msg', msgs);
    m.textContent = text;
    sfx.sample('beep', { vol: 0.42, rate: 0.82 });
    setTimeout(() => m.remove(), 2600);
  }
  function drawNoise(cv, alpha = 1) {
    const g = cv.getContext('2d'), d = g.createImageData(cv.width, cv.height);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = v * 0.95; d.data[i + 1] = v; d.data[i + 2] = v * 0.86; d.data[i + 3] = 255 * alpha; }
    g.putImageData(d, 0, 0);
  }
  function drawMini() {
    const g = mini.getContext('2d'), W = mini.width, H = mini.height;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.85;
    if (mapImg.complete && mapImg.naturalWidth) g.drawImage(mapImg, 0, 0, W, H);
    g.globalAlpha = 1;
    g.fillStyle = '#35e04a';
    g.fillRect(0.12 * W, 0.16 * H, 22, 16);
    for (const u of all) g.fillRect(u.x / 100 * W - 2, u.y / 100 * H - 2, 4, 4);
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    const vx = -(CMD.off[0] + cam.x) / CMD.zoom / 100, vy = -(CMD.off[1] + cam.y) / CMD.zoom / 100;
    g.strokeRect(vx * W, vy * H, W / CMD.zoom, H * 0.66 / CMD.zoom);
  }
  function setFace(key) {
    if (key === faceKey && faceT <= 0) return;
    faceKey = key;
    faceT = 0.16;
    if (key === 'none') return;
    faceImg.src = A(`command_${key}_face`);
    wire.src = A(`command_${key}_wire`);
    hpEl.textContent = CMD.hp[key];
  }
  return {
    async enter() {
      drawNoise(noise);
      noise.classList.add('on');
      mining = true;
      miners.forEach((u, i) => mine(u, i, i === 0 || i === 2));
      sfx.sample('beep', { vol: 0.4, rate: 1.5 });
      await sleep(150);
      root.classList.add('in');
      noise.classList.remove('on');
      sfx.sample('servo', { vol: 0.4, rate: 0.8 });
      await sleep(400);
      sfx.sample('bonk', { vol: 0.55, rate: 0.8 });
      shake(con, 0.35, 180);
      await sleep(150);
      sel.classList.add('on');
      await sleep(360);
      for (const u of [orange, violet, ...squad]) u.b.classList.add('sel');
      sel.classList.add('off');
      sfx.sample('beep', { vol: 0.35, rate: 1.9 });
      mining = true;
      mine(orange, 4);
      await sleep(120);
    },
    cue(name) {
      if (name === 'paint') CMD.spots.forEach((p, i) => setTimeout(() => shoot([violet, ...squad][i % 6], p[0], p[1], CMD.paints[i % CMD.paints.length]), 250 + i * 260));
      if (name === 'short') {
        res.firstElementChild.classList.add('warn');
        [0, 620, 900, 1100, 1250].forEach((ms) => setTimeout(() => { if (root.isConnected && msgs.isConnected) message('소금이 부족합니다.'); }, ms));
      }
    },
    speak(who) { setFace(who === 'codex' ? 'violet' : who === 'none' ? 'none' : 'orange'); },
    onChar() { talk = 1; },
    click(x, y, e) {
      if (y > 0.64) return;
      const again = Math.hypot(x - order.x, y - order.y) < 0.025;
      const u = all.find((v) => v.b.contains(e.target));
      order.x = x; order.y = y;
      if (u) { poke(u); if (!again) e.stopPropagation(); return; }
      const mx = (x * 100 - CMD.off[0] - cam.x) / CMD.zoom, my = (y * 100 - CMD.off[1] - cam.y) / CMD.zoom;
      rings.push({ x: mx * 12.2, y: my * 6.86, t: 0 });
      go(orange, clamp(mx - 8, 28, 76), clamp(my + 3, 40, 58), () => setTimeout(() => mine(orange, 4), 900));
      orange.b.classList.remove('carrying');
      orange.after = null; orange.busy = 0;
      const tx = clamp(mx + 4, 36, 78), ty = clamp(my, 36, 54);
      go(violet, tx, ty);
      squad.forEach((v, i) => go(v, tx + CMD.squad[i][0], ty + CMD.squad[i][1]));
      sfx.tick();
    },
    update(t, dt) {
      cam.x = lerp(cam.x, (0.5 - c.mouse.x) * 7, 0.06);
      cam.y = lerp(cam.y, (0.5 - c.mouse.y) * 5, 0.06);
      map.style.left = `${CMD.off[0] + cam.x}%`;
      map.style.top = `${CMD.off[1] + cam.y}%`;
      for (const u of all) {
        if (u.busy > 0) {
          u.busy -= dt;
          if (Math.random() < 0.4) sparks.push({ x: (u.x + 2.6) * 12.2, y: (u.y - 4) * 6.86, vx: rnd(-90, 70), vy: rnd(-150, -30), g: 520, life: 0.3, t: 0, r: rnd(1.2, 3), color: Math.random() < 0.5 ? '#ffffff' : '#69c4ff' });
          if (u.busy <= 0 && u.after) { const f = u.after; u.after = null; f(); }
        }
        const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy * 0.5625);
        const walking = d > 0.3;
        if (walking) {
          const k = Math.min(1, (u.speed * dt) / d);
          u.x += dx * k;
          u.y += dy * k;
          const before = Math.floor(u.phase / Math.PI);
          u.phase += dt * 10;
          if (Math.floor(u.phase / Math.PI) !== before && u === orange) sfx.sample('servo', { vol: 0.07, rate: rnd(1.5, 1.8) });
          if (Math.abs(dx) > 0.4) u.dir = u.key === 'orange' ? (dx > 0 ? 1 : -1) : (dx > 0 ? -1 : 1);
        } else {
          u.phase = 0;
          if (u.arrive) { const f = u.arrive; u.arrive = null; f(); }
        }
        u.kick = Math.max(0, u.kick - dt * 6);
        const bob = walking ? -Math.abs(Math.sin(u.phase)) * 3 : Math.sin(t * 2.4 + u.sway) * 0.6;
        const tilt = walking ? Math.sin(u.phase) * 2.6 : (u.busy > 0 ? Math.sin(t * 22) * 2.4 : 0);
        u.body.style.transform = `translateY(${bob}%) rotate(${tilt}deg) scale(${u.dir * (1 + u.kick * 0.07)}, ${1 - u.kick * 0.08})`;
        u.b.style.left = `${u.x}%`;
        u.b.style.top = `${u.y}%`;
        u.b.style.zIndex = Math.round(u.y);
        if (u.sayT > 0) { u.sayT -= dt; if (u.sayT <= 0) u.say.classList.remove('on'); }
      }
      const g = fx.getContext('2d');
      g.clearRect(0, 0, fx.width, fx.height);
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.t += dt / 0.42;
        if (s.t >= 1) { shots.splice(i, 1); splat(s.x, s.y, s.color); continue; }
        g.fillStyle = s.color;
        for (let j = 0; j < 4; j++) {
          const k = Math.max(0, s.t - j * 0.05);
          g.globalAlpha = 1 - j * 0.23;
          g.beginPath();
          g.arc(lerp(s.sx, s.x, k) * 12.2, (lerp(s.sy, s.y, k) - Math.sin(k * Math.PI) * 9) * 6.86, 8 - j * 1.6, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.t += dt;
        if (s.t > s.life) { sparks.splice(i, 1); continue; }
        s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        g.globalAlpha = 1 - s.t / s.life;
        g.fillStyle = s.color;
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.t += dt / 0.5;
        if (r.t >= 1) { rings.splice(i, 1); continue; }
        g.strokeStyle = `rgba(60,235,80,${1 - r.t})`;
        g.lineWidth = 3;
        for (const k of [1 - r.t, 0.55 * (1 - r.t)]) { g.beginPath(); g.ellipse(r.x, r.y, 38 * k + 3, 20 * k + 2, 0, 0, 7); g.stroke(); }
      }
      talk = Math.max(0, talk - dt * 7);
      faceT = Math.max(0, faceT - dt);
      const n = faceT > 0 || faceKey === 'none';
      faceNoise.style.opacity = n ? 1 : 0.07;
      if (n || Math.random() < 0.3) drawNoise(faceNoise);
      faceImg.style.transform = `scale(${1.04 + talk * 0.03}) translateY(${talk * -1.2}%)`;
      miniT -= dt;
      if (miniT <= 0) { miniT = 0.1; drawMini(); }
    },
    async leave() {
      drawNoise(noise);
      noise.classList.add('on');
      sfx.sample('beep', { vol: 0.35, rate: 1.1 });
      await sleep(120);
    },
  };
}
const SL = {
  W: 1600, H: 900, red: '#e60f0a', ink: '#0b0a0a', shard: '#ff4a12',
  papers: [['#ffffff', '#0b0a0a'], ['#0b0a0a', '#ffffff'], ['#ffffff', '#0b0a0a'], ['#e60f0a', '#ffffff']],
  wedge: [[-90, -90], [326, -90], [930, 430], [905, 462], [1330, 838], [1288, 856], [300, 548], [262, 500], [-90, 436]],
  hit: [950, 470],
  cracks: 11, cuts: 7,
};
const slPts = (a) => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
function tornLine(x0, y0, x1, y1, n, amp, out = 0, spike = 0) {
  const a = [];
  for (let i = 0; i <= n; i++) {
    const t = clamp((i + (i && i < n ? rnd(-0.35, 0.35) : 0)) / n);
    const far = spike && Math.random() < 0.26 ? spike * rnd(0.5, 1) : 0;
    a.push([lerp(x0, x1, t) + (far ? rnd(-30, 30) : 0), lerp(y0, y1, t) + rnd(-amp, amp) + out * rnd(0.6, 1.15) + Math.sign(out || 1) * far]);
  }
  return a;
}
function slDate() {
  const d = new Date(), h = d.getHours();
  const part = h < 5 || h >= 21 ? '밤' : h < 11 ? '아침' : h < 17 ? '낮' : '저녁';
  const night = part === '밤' || part === '저녁';
  const sky = night ? '<path d="M62 14a38 38 0 1 0 24 56A42 42 0 0 1 62 14z"/>' : '<circle cx="50" cy="50" r="20"/><g>' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M46 22h8l-4-16z" transform="rotate(${a} 50 50)"/>`).join('') + '</g>';
  return `<span class="m">${d.getMonth() + 1}</span><i>/</i><span class="d">${d.getDate()}</span><svg viewBox="0 0 100 100">${sky}</svg><b class="w">${'일월화수목금토'[d.getDay()]}요일</b><b class="p">${part}</b>`;
}
function slashScene(c) {
  const { root, sfx } = c;
  const calm = c.reduce();
  const { W, H } = SL;
  const face = (id, name) => `<image id="${id}" href="${A(name)}" width="1600" height="900" preserveAspectRatio="none"/>`;
  const sides = (id) => `<use href="#${id}"/><use href="#${id}" transform="translate(3200 0) scale(-1 1)"/><use href="#${id}" transform="scale(-1 1)"/>`;
  const shotCv = canvas('sl-shot', root, 1280, 720);
  const shot = c.grabFrame();
  if (shot) shotCv.getContext('2d').drawImage(shot, 0, 0, 1280, 720);
  make('div', 'sl-bar t', root);
  make('div', 'sl-bar b', root);
  const foe = img('slash_hunger', 'sl-foe', root);
  const wedge = make('div', 'sl-wedge', root, `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${face('slOr', 'slash_orange')}<clipPath id="slWc"><polygon points="${slPts(SL.wedge)}"/></clipPath></defs>
    <polygon points="${slPts(SL.wedge)}" transform="translate(7 11)" fill="#0b0a0a" stroke="#0b0a0a" stroke-width="92" stroke-miterlimit="7"/>
    <polygon points="${slPts(SL.wedge)}" transform="translate(-2 2)" fill="#fff" stroke="#fff" stroke-width="46" stroke-miterlimit="7"/>
    <g clip-path="url(#slWc)"><rect width="${W}" height="${H}" fill="${SL.red}"/><g class="sl-face"><g transform="translate(250 314) rotate(20) scale(0.68) translate(-355 -600)">${sides('slOr')}</g></g></g>
    <polygon points="${slPts(SL.wedge)}" fill="none" stroke="#0b0a0a" stroke-width="11" stroke-miterlimit="7"/></svg>`);
  const date = make('div', 'sl-date', root, slDate());
  const tearBox = make('div', 'sl-tear', root);
  const red = make('div', 'sl-red', root);
  const gc = canvas('sl-crack', red, 1280, 720).getContext('2d');
  const shadowFoe = img('slash_shade_hunger', 'sl-shadow foe', red);
  const shadowO = img('slash_shade_orange', 'sl-shadow o', red);
  const shadowV = img('slash_shade_violet', 'sl-shadow v', red);
  const fx = canvas('sl-fx', root, 1280, 720);
  const panels = make('div', 'sl-panels', root);
  const poster = make('div', 'sl-poster', root);
  img('slash_both', 'pic', poster);
  img('slash_shade_hunger', 'down', poster);
  const flash = make('div', 'sl-flash', root);
  const g = fx.getContext('2d');
  const faceG = wedge.querySelector('.sl-face');
  let bits = [], cuts = [], claws = [], cracks = null, burst = null, tearG = null, tearT = 0;
  function flashOn(color, ms = 45) {
    if (calm) return;
    flash.style.background = color;
    flash.classList.add('on');
    setTimeout(() => flash.classList.remove('on'), ms);
  }
  const cut = (x0, y0, x1, y1, w = 26, ms = 130) => cuts.push({ x0, y0, x1, y1, w, t: 0, ms: ms / 1000 });
  const splinter = (x, y, vx, vy, size, color, life, drag = 3) => {
    const n = 3 + Math.floor(rnd(0, 2.4)), a0 = rnd(0, 7), shape = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2 + rnd(-0.35, 0.35), r = size * rnd(0.35, 1.25); shape.push([Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.75]); }
    bits.push({ x, y, vx, vy, r: rnd(-0.5, 0.5), vr: rnd(-2.2, 2.2), shape, color, t: 0, life, drag });
  };
  const dust = (x, y, n = 12) => { for (let i = 0; i < n; i++) bits.push({ x: x + rnd(-70, 70), y: y + rnd(-14, 10), vx: rnd(-420, 420), vy: rnd(-230, -20), r: 0, vr: 0, ball: rnd(16, 44), color: '#ffffff', t: 0, life: rnd(0.28, 0.5), drag: 4 }); };
  function letters(text, cls) {
    const L = cutLetters(root, text, `sl-letters ${cls}`, SL.papers);
    L.querySelectorAll('.ltr').forEach((s, i) => { if (s.textContent === '!') s.classList.add('ex'); s.style.clipPath = `polygon(${rnd(0, 7).toFixed(1)}% ${rnd(0, 9).toFixed(1)}%, ${rnd(93, 100).toFixed(1)}% ${rnd(0, 8).toFixed(1)}%, ${rnd(93, 100).toFixed(1)}% ${rnd(91, 100).toFixed(1)}%, ${rnd(0, 7).toFixed(1)}% ${rnd(92, 100).toFixed(1)}%)`; if (!calm) setTimeout(() => sfx.flip(0.8), i * 40); });
    return L;
  }
  function tear() {
    const top = [-60, 628, 1660, 118], bot = [-60, 716, 1660, 640];
    const inner = [...tornLine(...top, 40, 9), ...tornLine(...bot, 40, 8).reverse()];
    const paper = [...tornLine(...top, 58, 8, -26, 46), ...tornLine(...bot, 58, 7, 24, 40).reverse()];
    tearBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${face('slVi', 'slash_violet')}<clipPath id="slTc"><polygon points="${slPts(inner)}"/></clipPath></defs>
      <polygon points="${slPts(paper)}" transform="translate(5 15)" fill="#0b0a0a"/><polygon points="${slPts(paper)}" fill="#fff"/>
      <g clip-path="url(#slTc)"><rect width="${W}" height="${H}" fill="${SL.red}"/><g class="sl-face"><g transform="translate(742 506) rotate(-9) scale(0.88) translate(-595 -475)">${sides('slVi')}</g></g></g>
      <polygon points="${slPts(inner)}" fill="none" stroke="#0b0a0a" stroke-width="5"/></svg>`;
    tearG = tearBox.querySelector('.sl-face');
    tearT = 0;
    void tearBox.offsetWidth;
    tearBox.classList.add('on');
  }
  async function weak(L) {
    wedge.classList.add('off');
    date.classList.add('off');
    root.querySelectorAll('.sl-letters').forEach((o) => o.remove());
    shotCv.classList.add('dark');
    const skill = make('div', 'sl-skill', root, `<span>${(L && L.skill) || '갓 지은 밥'}</span>`);
    sfx.sample('slash', { vol: 0.75, rate: 0.82, pan: 0.4 });
    await sleep(70);
    flashOn('#ffffff');
    tear();
    sfx.sample('glass', { vol: 0.42, rate: 1.25 });
    sfx.swish(0.28, 0.5);
    if (!calm) shake(root, 0.9, 200);
    foe.classList.add('on');
    await sleep(640);
    tearBox.classList.add('rip');
    sfx.sample('slash', { vol: 0.6, rate: 1.35, pan: 0.3 });
    if (!calm) for (let i = 0; i < 34; i++) claws.push({ t: -rnd(0, 0.1), y: rnd(-0.06, 1.06), len: rnd(260, 760), w: rnd(6, 34), color: i % 5 === 0 ? SL.red : i % 3 === 0 ? SL.ink : '#ffffff', v: rnd(0.9, 1.35) });
    await sleep(150);
    sfx.sample('slash', { vol: 0.6, rate: 1.7, pan: -0.3 });
    foe.classList.add('hit');
    sfx.sample('bonk', { vol: 0.75, rate: 0.62, pan: 0.2 });
    sfx.sample('splat', { vol: 0.5, rate: 0.9, pan: 0.2 });
    sfx.sample('crash', { vol: 0.24, rate: 1.2 });
    burst = { x: SL.hit[0], y: SL.hit[1], t: 0, spikes: Array.from({ length: 22 }, (_, i) => (i % 2 ? rnd(0.3, 0.46) : rnd(0.75, 1.25))) };
    if (!calm) {
      shake(root, 1.5, 300);
      for (let i = 0; i < 62; i++) { const a = rnd(0, Math.PI * 2), v = rnd(1500, 3900); splinter(SL.hit[0] + Math.cos(a) * 60, SL.hit[1] + Math.sin(a) * 40, Math.cos(a) * v, Math.sin(a) * v * 0.72, rnd(22, 104), i % 7 === 0 ? SL.ink : i % 9 === 0 ? '#ffffff' : SL.shard, rnd(0.9, 2.1), 4.2); }
    }
    make('div', 'sl-weak', root, `<span>${(L && L.tag) || '약점!'}</span>`);
    const n = make('div', 'sl-hit', root);
    [...String((L && L.hit) || '9999')].forEach((ch, i) => { const s = make('span', '', n); s.textContent = ch; s.style.cssText = `--i:${i};--r:${rnd(-11, 11).toFixed(1)}deg;--y:${rnd(-0.5, 0.5).toFixed(2)}cqw`; });
    setTimeout(() => {
      if (!root.contains(foe)) return;
      letters((L && L.big) || '한 입 더!', 'more');
      sfx.stamp(-0.3);
      if (!calm) { shake(root, 0.8, 200); cut(-40, 560, 900, 110, 34, 170); }
    }, 420);
    await sleep(160);
    skill.classList.add('late');
  }
  function crackle() {
    const cx = 800, cy = 380, spokes = [];
    for (let k = 0; k < SL.cracks; k++) {
      let a = (k / SL.cracks) * Math.PI * 2 + rnd(-0.2, 0.2);
      const line = [[cx, cy]];
      for (const r of [rnd(90, 150), rnd(270, 380), rnd(540, 700), 1250]) { a += rnd(-0.13, 0.13); line.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8]); }
      spokes.push(line);
    }
    const rings = [];
    for (let k = 0; k < SL.cracks; k++) for (const j of [1, 2, 3]) if (Math.random() < 0.55) rings.push([spokes[k][j], spokes[(k + 1) % SL.cracks][j]]);
    cracks = { t: 0, cx, cy, spokes, rings };
  }
  async function allOut(L) {
    if (!calm) {
      sfx.whoosh();
      for (let i = 0; i < 5; i++) cut(rnd(-200, 400), rnd(-80, 260) + i * 110, rnd(1300, 1800), rnd(500, 980) - i * 90, rnd(70, 190), 190);
      await sleep(80);
      red.classList.add('on');
      bits = []; claws = []; burst = null;
      root.querySelectorAll('.sl-letters, .sl-weak, .sl-hit, .sl-skill').forEach((o) => o.remove());
      const call = letters('총공격!', 'charge');
      await sleep(440);
      call.classList.add('gone');
      crackle();
      sfx.sample('glass', { vol: 0.55, rate: 0.8 });
      shadowO.classList.add('land');
      await sleep(110);
      dust(470, 800); sfx.thud(0.5, -0.4);
      shadowV.classList.add('land');
      await sleep(110);
      dust(1130, 800); sfx.thud(0.5, 0.4); shake(root, 0.7, 160);
      await sleep(210);
      shadowO.classList.add('leap'); shadowV.classList.add('leap');
      dust(470, 810, 18); dust(1130, 810, 18);
      sfx.swish(0.25, 0);
      await sleep(130);
      root.querySelectorAll('.sl-letters').forEach((o) => o.remove());
      panels.innerHTML = `<i class="a"><b style="background-image:url('${A('slash_orange')}')"></b></i><i class="b"><b style="background-image:url('${A('slash_violet')}')"></b></i>`;
      void panels.offsetWidth;
      panels.classList.add('on');
      sfx.sample('slash', { vol: 0.5, rate: 1.1, pan: -0.5 });
      setTimeout(() => sfx.sample('slash', { vol: 0.5, rate: 1.3, pan: 0.5 }), 90);
      await sleep(430);
      panels.classList.add('out');
      shadowFoe.classList.add('in');
      for (let i = 0; i < SL.cuts; i++) {
        const a = rnd(-0.75, 0.75) + (i % 2 ? Math.PI : 0), x = 800 + rnd(-130, 130), y = 430 + rnd(-90, 90);
        cut(x - Math.cos(a) * 1150, y - Math.sin(a) * 1150, x + Math.cos(a) * 1150, y + Math.sin(a) * 1150, rnd(18, 42), 150);
        sfx.sample('slash', { vol: 0.42, rate: rnd(0.95, 1.75), pan: rnd(-0.6, 0.6) });
        shadowFoe.style.translate = `${rnd(-1.4, 1.4)}cqw ${rnd(-0.8, 0.8)}cqw`;
        await sleep(52);
      }
      flashOn('#0b0a0a', 80);
      await sleep(70);
    }
    red.classList.remove('on');
    cracks = null; cuts = []; bits = [];
    root.querySelectorAll('.sl-letters, .sl-weak, .sl-hit, .sl-skill').forEach((o) => o.remove());
    poster.classList.add('on');
    sfx.sample('bonk', { vol: 0.8, rate: 0.5 });
    sfx.sample('crash', { vol: 0.3, rate: 0.85 });
    if (!calm) { shake(root, 1.6, 340); for (let i = 0; i < 46; i++) bits.push({ x: rnd(620, 1500), y: rnd(240, 560), vx: rnd(-900, 900), vy: rnd(-1000, -120), r: rnd(0, 7), vr: rnd(-9, 9), grain: rnd(9, 17), color: '#ffffff', t: 0, life: 2.4, drag: 1.1, fall: 1500 }); }
    const big = (L && L.big) || ['잘', '먹었습니다!'];
    const T = make('div', 'sl-title', root);
    make('b', 'one', T).textContent = big[0];
    cutLetters(T, big[1], 'two', [SL.papers[0], SL.papers[1]]).querySelectorAll('.ltr').forEach((s, i) => { if (s.textContent === '!') s.classList.add('ex'); if (!calm) setTimeout(() => sfx.flip(0.7), 120 + i * 45); });
    if (sfx.boomTada) sfx.boomTada();
    await sleep(calm ? 250 : 520);
  }
  return {
    async enter() {
      if (calm) { wedge.classList.add('on'); date.classList.add('on'); return; }
      sfx.sample('slash', { vol: 0.75, rate: 1, pan: -0.4 });
      cut(-80, -70, 1700, 1130, 30, 170);
      await sleep(75);
      flashOn('#ffffff');
      sfx.sample('glass', { vol: 0.55, rate: 1 });
      wedge.classList.add('on');
      shotCv.classList.add('hit');
      shake(root, 1.2, 240);
      for (let i = 0; i < 26; i++) { const k = Math.random(); splinter(lerp(60, 1380, k), lerp(20, 880, k), rnd(-700, 900), rnd(-900, 700), rnd(10, 46), i % 3 ? '#ffffff' : SL.ink, rnd(0.35, 0.7), 3); }
      await sleep(150);
      date.classList.add('on');
      sfx.stamp(-0.5);
      await sleep(240);
    },
    cue(name, L) {
      if (name === 'weak') return weak(L);
      if (name === 'allout') return allOut(L);
      return undefined;
    },
    update(t, dt) {
      const mx = c.mouse.x - 0.5, my = c.mouse.y - 0.5;
      faceG.style.transform = `translate(${(mx * 16 + Math.min(t, 8) * 3).toFixed(1)}px, ${(my * 12 + Math.min(t, 8) * 1.1).toFixed(1)}px)`;
      tearT += dt;
      if (tearG) tearG.style.transform = `translate(${((1 - easeOut(tearT / 0.2)) * 300 - tearT * 46).toFixed(1)}px, ${((1 - easeOut(tearT / 0.2)) * -70 + tearT * 10).toFixed(1)}px)`;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, 1280, 720);
      g.setTransform(0.8, 0, 0, 0.8, 0, 0);
      if (cracks && !cracks.done) {
        cracks.t += dt;
        const k = clamp(cracks.t / 0.1);
        gc.setTransform(1, 0, 0, 1, 0, 0);
        gc.clearRect(0, 0, 1280, 720);
        gc.setTransform(0.8, 0, 0, 0.8, 0, 0);
        gc.strokeStyle = SL.ink;
        for (const s of cracks.spokes) for (let j = 1; j < s.length; j++) {
          const q = clamp(k * (s.length - 1) - (j - 1));
          if (!q) break;
          gc.lineWidth = [0, 15, 10, 7, 5][j];
          gc.beginPath(); gc.moveTo(s[j - 1][0], s[j - 1][1]); gc.lineTo(lerp(s[j - 1][0], s[j][0], q), lerp(s[j - 1][1], s[j][1], q)); gc.stroke();
        }
        if (k === 1) { gc.lineWidth = 5; for (const [a, b] of cracks.rings) { gc.beginPath(); gc.moveTo(a[0], a[1]); gc.lineTo(b[0], b[1]); gc.stroke(); } cracks.done = true; }
      }
      if (burst) {
        burst.t += dt;
        const k = burst.t / 0.2;
        if (k >= 1) burst = null;
        else {
          const R = 430 * easeOut(k) + 60;
          for (const [s, col] of [[1.12, SL.ink], [1, '#ffffff'], [k * 1.02, SL.red]]) {
            g.fillStyle = col; g.beginPath();
            burst.spikes.forEach((r, i) => { const a = (i / burst.spikes.length) * Math.PI * 2; g.lineTo(burst.x + Math.cos(a) * r * R * s, burst.y + Math.sin(a) * r * R * s * 0.82); });
            g.closePath(); g.fill();
          }
        }
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const p = bits[i];
        p.t += dt;
        if (p.t > p.life) { bits.splice(i, 1); continue; }
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vy = p.vy * d + (p.fall || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * d * dt;
        const left = clamp((p.life - p.t) / 0.22);
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.color;
        if (p.ball) { g.beginPath(); g.arc(0, 0, p.ball * left, 0, 7); g.fill(); }
        else if (p.grain) { g.beginPath(); g.ellipse(0, 0, p.grain, p.grain * 0.5, 0, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = SL.ink; g.stroke(); }
        else { g.scale(left, left); g.beginPath(); p.shape.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }
        g.restore();
      }
      for (let i = claws.length - 1; i >= 0; i--) {
        const p = claws[i];
        p.t += dt;
        const k = p.t / 0.3 * p.v;
        if (k > 1) { claws.splice(i, 1); continue; }
        if (k < 0) continue;
        const x = lerp(1760, -300, k), u = clamp((x + 60) / 1720, 0, 1.1), y = lerp(lerp(628, 118, u), lerp(716, 640, u), p.y), wd = p.w * Math.sin(Math.PI * clamp(k * 0.9 + 0.1));
        g.fillStyle = p.color; g.beginPath(); g.moveTo(x - p.len * 0.5, y + p.len * 0.1); g.lineTo(x + p.len * 0.1, y - wd * 0.6); g.lineTo(x + p.len * 0.62, y - p.len * 0.13); g.lineTo(x + p.len * 0.16, y + wd * 0.5); g.closePath(); g.fill();
      }
      for (let i = cuts.length - 1; i >= 0; i--) {
        const p = cuts[i];
        p.t += dt;
        const k = p.t / p.ms;
        if (k >= 1) { cuts.splice(i, 1); continue; }
        const a = Math.atan2(p.y1 - p.y0, p.x1 - p.x0), nx = -Math.sin(a), ny = Math.cos(a), w = p.w * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.12)), q = easeOut(k * 2.4);
        const ex = lerp(p.x0, p.x1, q), ey = lerp(p.y0, p.y1, q), mxx = lerp(p.x0, ex, 0.55), myy = lerp(p.y0, ey, 0.55);
        for (const [s, col] of [[1.5, SL.ink], [1, '#ffffff']]) { g.fillStyle = col; g.beginPath(); g.moveTo(p.x0, p.y0); g.lineTo(mxx + nx * w * s, myy + ny * w * s); g.lineTo(ex, ey); g.lineTo(mxx - nx * w * s, myy - ny * w * s); g.closePath(); g.fill(); }
      }
    },
    async leave() { make('div', 'sl-wipe', root, '<i></i><i></i><i></i>'); sfx.swish(0.35, 0); await sleep(250); root.classList.add('blank'); await sleep(230); },
  };
}
const BN = { W: 384, H: 216, fps: 30, flame: ['#ffffff', '#c4fbff', '#54d6ff', '#1f7bff', '#1838a8'], beat: 0.5 };
function drawBoneChef(g, { jaw = 0, hat = 0, lift = 0, lit = 0, t = 0 }) {
  const W = '#ffffff', S = '#aebdd2', K = '#000000', O = '#ff7a3d', O2 = '#c9502a';
  const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  for (const x of [17, 23, 31, 37]) { r(x, 50, 2, 5, W); r(x - 1, 55, 4, 2, W); r(x - 1, 56, 4, 1, S); }
  r(27, 41, 2, 9, W);
  r(18, 42, 20, 2, W); r(17, 43, 2, 2, W); r(37, 43, 2, 2, W);
  r(20, 45, 16, 2, W); r(19, 46, 2, 1, W); r(35, 46, 2, 1, W);
  r(21, 48, 14, 2, W); r(27, 41, 2, 9, S);
  r(13, 41, 5, 2, W); r(9, 39 - lift, 5, 2, W); r(6, 36 - lift, 4, 4, W);
  r(7, 18 - lift, 2, 19, S); r(3, 14 - lift, 9, 3, S); r(4, 17 - lift, 7, 2, S); r(5, 19 - lift, 5, 1, S); r(4, 14 - lift, 7, 1, W);
  r(38, 41, 5, 2, W); r(42, 42, 5, 2, W); r(46, 39, 3, 4, W); r(45, 38, 5, 1, W);
  r(14, 34 + jaw, 28, 5, W); r(16, 39 + jaw, 24, 1, S);
  for (let x = 17; x < 41; x += 4) r(x, 34 + jaw, 1, 4, K);
  r(11, 15, 34, 18, W); r(9, 17, 38, 14, W); r(8, 19, 40, 10, W);
  r(46, 20, 2, 9, S); r(11, 31, 34, 2, S); r(14, 33, 28, 2, W);
  for (let x = 17; x < 41; x += 4) r(x, 32, 1, 3, K);
  r(14, 35 + Math.max(0, jaw - 1), 28, jaw > 0 ? 1 : 0, K);
  for (const x of [15, 33]) { r(x, 19, 8, 10, K); r(x + 1, 18, 6, 12, K); }
  r(27, 27, 2, 1, K); r(26, 28, 4, 2, K);
  if (lit > 0) {
    const f = Math.floor(t * 12) % 3;
    for (const x of [17, 35]) { r(x, 22 + f % 2, 4, 5, '#1f7bff'); r(x + 1, 21 + f % 2, 2, 5, '#54d6ff'); r(x + 1, 24, 2, 2, W); if (f === 1) r(x, 20, 1, 2, '#54d6ff'); }
  } else { r(18, 23, 2, 2, W); r(36, 23, 2, 2, W); }
  r(16, 39 + jaw, 24, 2, O); r(25, 40 + jaw, 6, 3, O); r(24, 43 + jaw, 3, 3, O2); r(29, 43 + jaw, 3, 4, O2);
  r(15 + hat, 4, 26, 7, W); r(12 + hat, 5, 32, 5, W); r(18 + hat, 2, 8, 3, W); r(28 + hat, 1, 9, 4, W);
  r(17 + hat * 0.5, 10, 22, 6, W); r(17 + hat * 0.5, 14, 22, 1, S); r(22 + hat, 5, 1, 5, S); r(31 + hat, 4, 1, 6, S); r(12 + hat, 9, 5, 1, S); r(39 + hat, 9, 5, 1, S);
}
function bonesScene(c) {
  const { root, sfx } = c;
  const cv = canvas('bn-view', root, BN.W, BN.H);
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const sp = document.createElement('canvas');
  sp.width = 56; sp.height = 60;
  const sg = sp.getContext('2d');
  make('div', 'bn-status', root, '<span>손님</span><span>LV 1</span><span class="lab">배부름</span><span class="bar"><i></i></span><span class="num">0 / 20</span>');
  make('div', 'bn-menu', root, ['먹기', '말하기', '양념', '봐주기'].map((s) => `<span>${s}</span>`).join(''));
  const bar = root.querySelector('.bar i'), num = root.querySelector('.num');
  const menu = [...root.querySelectorAll('.bn-menu span')];
  const parts = [], drums = [], pops = [];
  let acc = 0, show = 0, jaw = 0, lit = 0, big = 0, wave = 0, full = 0, throwT = 0, blink = 0, chefX = 192, hop = 0;
  const spoon = { x: 192, y: 120 };
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function flame(x, y, n, spread, up, size) {
    for (let i = 0; i < n; i++) parts.push({ x: x + rnd(-spread, spread), y: y + rnd(-2, 2), vx: rnd(-5, 5), vy: -rnd(up * 0.6, up), t: 0, life: rnd(0.3, 0.75), s: rnd(size * 0.6, size) });
  }
  function bone(x, yTop, h, w = 4) {
    px(x, yTop, w, h, '#ffffff');
    px(x - 2, yTop - 2, 4, 4, '#ffffff'); px(x + w - 2, yTop - 2, 4, 4, '#ffffff');
    px(x + w - 1, yTop + 2, 1, h, '#aebdd2');
  }
  function drum(x, y, r) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(Math.round(r / 0.785) * 0.785);
    const b = (a, d, w, h, col) => { g.fillStyle = col; g.fillRect(a, d, w, h); };
    b(-8, -4, 9, 8, '#c8702a'); b(-7, -5, 7, 10, '#c8702a'); b(-6, -4, 3, 2, '#f0a85a'); b(1, -2, 2, 4, '#a3531c'); b(3, -1, 5, 2, '#ffffff'); b(7, -3, 2, 3, '#ffffff'); b(7, 1, 2, 2, '#ffffff');
    g.restore();
  }
  function step(t, dt) {
    g.fillStyle = '#000';
    g.fillRect(0, 0, BN.W, BN.H);
    show = Math.min(1, show + dt * 2.4);
    jaw = Math.max(0, jaw - dt * 14);
    hop = Math.max(0, hop - dt * 4);
    const beat = Math.abs(Math.sin((t * Math.PI) / BN.beat));
    const bx = chefX + Math.sin(t * 2.1) * 2 - 56;
    const by = 14 + beat * 2 - Math.sin(hop * Math.PI) * 10;
    if (wave > 0) {
      wave = Math.min(1, wave + dt * 1.6);
      for (let i = 0; i < 5; i++) {
        const a = Math.abs(Math.sin((t * Math.PI) / BN.beat / 2 + i * 0.55));
        const h = (30 + a * 120) * wave;
        bone(3 + i * 10, BN.H - h, h + 6);
        bone(BN.W - 7 - i * 10, BN.H - h, h + 6);
      }
    }
    if (show >= 1) {
      flame(bx + 92, by + 74, lit > 0 ? 3 : 1, 4, 52, lit > 0 ? 5 : 3);
      if (lit > 0) { flame(bx + 54, by + 8, 4, 20, 66, 5); for (const s of [-1, 1]) flame(192 + s * rnd(58, 112), 130, 5, 12, 130 + big * 130, 8); }
      if (big > 0) { big = Math.max(0, big - dt * 0.8); flame(192, 130, 14, 128, 220, 10); }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
      p.x += (p.vx + Math.sin(p.t * 14 + i) * 9) * dt;
      p.y += p.vy * dt;
      const k = p.t / p.life, s = Math.max(1, Math.round(p.s * (1 - k * 0.75)));
      px(p.x - s / 2, p.y - s / 2, s, s, BN.flame[Math.min(4, Math.floor(k * 5))]);
    }
    sg.clearRect(0, 0, 56, 60);
    drawBoneChef(sg, { jaw: Math.round(jaw * 2), hat: Math.round(Math.sin(t * 2.1 - 0.6) * 1.3), lift: Math.round(beat * 1.5), lit, t });
    if (show >= 1) g.drawImage(sp, 0, 0, 56, 60, Math.round(bx), Math.round(by), 112, 120);
    else for (let y = 0; y < 60; y++) if ((y * 7) % 10 < show * 10) g.drawImage(sp, 0, y, 56, 1, Math.round(bx), Math.round(by) + y * 2, 112, 2);
    if (throwT > 0) {
      throwT -= dt;
      if (throwT <= 0) { throwT = BN.beat; drums.push({ x: bx + 16, y: by + 34, t: 0, sx: bx + 16, sy: by + 34, tx: spoon.x + rnd(-14, 14), ty: spoon.y + rnd(-8, 8), r: rnd(0, 6) }); sfx.sample('slash', { vol: 0.16, rate: 1.7 }); }
    }
    for (let i = drums.length - 1; i >= 0; i--) {
      const d = drums[i];
      d.t += dt / 0.62;
      d.r += dt * 11;
      d.x = lerp(d.sx, d.tx, d.t);
      d.y = lerp(d.sy, d.ty, d.t) - Math.sin(clamp(d.t) * Math.PI) * 46;
      if (d.t >= 1) {
        drums.splice(i, 1);
        if (Math.hypot(spoon.x - d.tx, spoon.y - d.ty) < 26) {
          full += 5;
          blink = 0.5;
          const low = spoon.y > 131 && spoon.y < 197;
          pops.push({ x: low && Math.abs(spoon.x - BN.W / 2) < 52 ? 232 : spoon.x, y: low ? 122 : spoon.y - 10, t: 0 });
          bar.style.width = `${Math.min(100, (full / 20) * 100)}%`;
          num.textContent = `${full} / 20`;
          root.classList.toggle('over', full > 20);
          sfx.blip(220 + full * 6); sfx.sample('bonk', { vol: 0.25, rate: 1.6 });
        }
        continue;
      }
      drum(d.x, d.y, d.r);
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      p.t += dt;
      if (p.t > 0.7) { pops.splice(i, 1); continue; }
      g.font = '12px NeoDunggeunmo';
      const tx = Math.round(p.x + 8), ty = Math.round(p.y - p.t * 20);
      g.fillStyle = '#000';
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) g.fillText('냠! +5', tx + ox, ty + oy);
      g.fillStyle = '#ffe066';
      g.fillText('냠! +5', tx, ty);
    }
    blink = Math.max(0, blink - dt);
    if (show >= 1 && !(blink > 0 && Math.floor(blink * 16) % 2)) {
      const x = Math.round(spoon.x), y = Math.round(spoon.y), C1 = '#35e8c4', C2 = '#0f9d88';
      px(x - 3, y - 7, 6, 8, C1); px(x - 2, y - 8, 4, 10, C1); px(x - 1, y + 2, 2, 8, C1); px(x + 2, y - 6, 1, 6, C2); px(x - 2, y - 6, 1, 4, '#c9fff4');
    }
  }
  return {
    async enter() {
      root.classList.add('dark');
      sfx.tick();
      sfx.thud(0.2, 0);
      await sleep(c.reduce() ? 150 : 420);
      root.classList.add('in');
      sfx.sample('fire', { vol: 0.35, rate: 1.3 });
      await sleep(520);
    },
    cue(name) {
      if (name === 'flame') { lit = 1; big = 1; hop = 1; sfx.sample('fire', { vol: 0.75, rate: 0.85 }); shake(cv, 0.8, 300); menu[0].classList.add('on'); }
      if (name === 'bones') { wave = 0.01; throwT = 0.4; hop = 1; sfx.sample('bonk', { vol: 0.5, rate: 0.7 }); shake(cv, 0.8, 260); menu[0].classList.remove('on'); menu[3].classList.add('on'); }
    },
    onChar() { jaw = 1; },
    update(t, dt) {
      spoon.x = lerp(spoon.x, clamp(c.mouse.x, 0.03, 0.97) * BN.W, 0.35);
      spoon.y = lerp(spoon.y, clamp(c.mouse.y, 0.05, 0.95) * BN.H, 0.35);
      if (!root.classList.contains('in')) return;
      acc += dt;
      const s = 1 / BN.fps;
      if (acc >= s) { step(t, Math.min(acc, 0.1)); acc = 0; }
    },
    async leave() { root.classList.add('lit'); sfx.tick(); await sleep(110); },
  };
}
function tavernScene(c, G) {
  const { root, sfx, fill } = c;
  const room = make('div', 'tv-room', root);
  img('tavern_hall', 'tv-hall', room);
  const glow = make('div', 'tv-glow', room);
  const host = make('div', 'tv-host', room, '<span class="shadow"></span>');
  const hostImg = img('tavern_host', '', host);
  const dust = canvas('tv-dust', root, 960, 540);
  const C = G.card;
  const card = make('div', 'tv-card', root);
  make('i', 'rays', card);
  const inner = make('button', 'tv-inner', card);
  inner.type = 'button';
  inner.setAttribute('aria-label', '카드');
  const front = make('span', 'front', inner);
  img('tavern_art', 'art', front);
  img('tavern_frame', 'frame', front);
  make('span', 'cost', front).textContent = C.cost;
  make('span', 'name', front).textContent = fill(C.name);
  make('span', 'text', front, fill(C.text).replace(/^([^:]+:)/, '<b>$1</b>'));
  make('span', 'num l', front, `<b>${C.left}</b><em>${C.leftLabel}</em>`);
  make('span', 'num r', front, `<b>${C.right}</b><em>${C.rightLabel}</em>`);
  make('span', 'back', inner, '<i></i>');
  const shine = make('i', 'shine', front);
  shine.style.webkitMaskImage = shine.style.maskImage = `url("${A('tavern_frame')}")`;
  const embers = [], puffs = [];
  let cardOn = false, hop = 0, flick = 1, spin = 0, tilt = { x: 0, y: 0 }, fireSrc = null, emberT = 0;
  function slam() {
    sfx.sample('bonk', { vol: 0.8, rate: 0.7 });
    sfx.sample('mug', { vol: 0.5, rate: 0.9 });
    sfx.thud(0.95, 0.2);
    shake(root, 1.3, 320);
    hop = 1;
    card.classList.add('landed');
    for (let i = 0; i < 46; i++) { const a = rnd(0, 6.28); puffs.push({ x: 710 + Math.cos(a) * 80, y: 250 + Math.sin(a) * 120, vx: Math.cos(a) * rnd(60, 260), vy: Math.sin(a) * rnd(40, 170) - 30, t: 0, life: rnd(0.4, 0.9), r: rnd(6, 20), gold: Math.random() < 0.55 }); }
  }
  let spun = 0;
  inner.addEventListener('click', () => { if (!cardOn) return; spin = 360; hop = 1; sfx.sample('mug', { vol: 0.4, rate: 1.3 }); sfx.sparkleOne && sfx.sparkleOne(); inner.blur(); if (++spun > 1) c.next(); });
  return {
    async enter() {
      fireSrc = sfx.sample('fireplace', { vol: 0.5, loop: true, fade: 1.2 });
      sfx.thud(0.8, -0.2);
      root.classList.add('in');
      await sleep(260);
      sfx.sample('mug', { vol: 0.5 });
      hop = 1;
      await sleep(620);
    },
    cue(name) {
      if (name !== 'card' || cardOn) return;
      cardOn = true;
      card.classList.add('on');
      sfx.swish(0.5, 0.5);
      setTimeout(() => root.isConnected && slam(), c.reduce() ? 60 : 520);
    },
    onChar(who) { if (who === 'clawd') hop = Math.max(hop, 0.25); },
    update(t, dt) {
      flick = lerp(flick, 0.82 + Math.random() * 0.36, 0.14);
      glow.style.opacity = flick.toFixed(3);
      hop = Math.max(0, hop - dt * 3.2);
      const j = Math.sin(hop * Math.PI);
      hostImg.style.transform = `translateY(${-j * 9}%) rotate(${Math.sin(t * 1.7) * 1.6}deg) scale(${1 - j * 0.02}, ${1 + j * 0.04 + Math.sin(t * 3.4) * 0.008})`;
      const mx = c.mouse.x - 0.5, my = c.mouse.y - 0.5;
      room.style.transform = `scale(1.05) translate(${(-mx * 1.6).toFixed(2)}%, ${(-my * 1.2).toFixed(2)}%)`;
      if (cardOn && card.classList.contains('landed')) {
        tilt.x = lerp(tilt.x, (c.mouse.x - 0.74) * 44, 0.12);
        tilt.y = lerp(tilt.y, (0.42 - c.mouse.y) * 34, 0.12);
        spin = spin > 0.5 ? spin * (1 - dt * 5) : 0;
        inner.style.transform = `rotateX(${clamp(tilt.y, -18, 18).toFixed(1)}deg) rotateY(${(clamp(tilt.x, -24, 24) + spin).toFixed(1)}deg) translateY(${(Math.sin(t * 1.6) * 0.8).toFixed(2)}%)`;
        front.style.setProperty('--sx', `${(50 + tilt.x * 2.4).toFixed(0)}%`);
      }
      const g = dust.getContext('2d');
      g.clearRect(0, 0, 960, 540);
      emberT -= dt;
      if (emberT <= 0) { emberT = rnd(0.05, 0.16); embers.push({ x: rnd(120, 240), y: rnd(300, 330), vx: rnd(-8, 26), vy: rnd(-80, -34), t: 0, life: rnd(1.2, 3), r: rnd(1, 2.6) }); }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.t += dt;
        if (e.t > e.life) { embers.splice(i, 1); continue; }
        e.x += (e.vx + Math.sin(e.t * 3 + i) * 16) * dt; e.y += e.vy * dt;
        g.globalAlpha = (1 - e.t / e.life) * 0.9;
        g.fillStyle = e.t < 0.6 ? '#ffe9a8' : '#ff9a3d';
        g.beginPath(); g.arc(e.x, e.y, e.r, 0, 7); g.fill();
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.t += dt;
        if (p.t > p.life) { puffs.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3;
        const k = p.t / p.life;
        g.globalAlpha = (1 - k) * (p.gold ? 0.95 : 0.4);
        g.fillStyle = p.gold ? '#ffd76a' : '#e8d3ae';
        g.beginPath(); g.arc(p.x, p.y, p.gold ? p.r * 0.26 * (1 - k) : p.r * (0.6 + k), 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    },
    async leave() { if (fireSrc) fireSrc.stop(0.4); root.classList.add('out'); await sleep(330); },
  };
}
const PD = {
  kinds: ['dumpling', 'leek', 'egg', 'chili', 'mushroom', 'toast', 'octopus', 'pudding'],
  cry: { dumpling: '뿌에엥!', leek: '돌격이다 파!', egg: '여왕님 나가신다!', chili: '메롱!', mushroom: '…쿨쿨', toast: '멍!', octopus: '배달 늦었어요!', pudding: '말랑말랑!' },
  letters: ['#ff7aa8', '#ffb84d', '#5ec9b5', '#8d90ff', '#ff6b4a'],
};
function paradeScene(c) {
  const { root, sfx } = c;
  const field = make('div', 'pd-field', root);
  img('parade_meadow', 'pd-meadow', field);
  const crowd = make('div', 'pd-crowd', field);
  const dust = canvas('pd-dust', field, 960, 540);
  const flat = make('div', 'pd-flat', field);
  img('parade_flat', '', flat);
  flat.addEventListener('pointerdown', () => { flatK = 1; sfx.sample('squeak', { vol: 0.5, rate: rnd(0.7, 1.2) }); });
  const list = [], puffs = [], stars = [];
  let flatK = 0, stepT = 0, ended = false;
  function spawn(kind, o) {
    const b = make('div', 'pd-m', crowd);
    const im = img(`parade_${kind}`, '', b);
    const m = { kind, b, im, hop: rnd(0, 6), hopV: rnd(8, 12), hopH: rnd(5, 11), squash: 0, rot: 0, vr: 0, air: 0, vy: 0, z: 1, t: 0, ...o };
    b.style.width = `${m.size}%`;
    b.style.zIndex = Math.round(m.y * 10 + (m.front ? 400 : 0));
    b.addEventListener('pointerdown', () => poke(m));
    list.push(m);
    return m;
  }
  function poke(m) {
    m.squash = 1;
    m.vy = -70;
    m.vr = rnd(-400, 400);
    sfx.sample(pick(['boing', 'squeak', 'bounce']), { vol: 0.5, rate: rnd(0.9, 1.5) });
    const s = make('span', 'pd-cry', field);
    s.textContent = PD.cry[m.kind] || '뽁!';
    s.style.left = `${clamp(m.x, 8, 88)}%`;
    s.style.top = `${clamp(m.y - m.size * 0.9, 8, 60)}%`;
    s.style.color = pick(PD.letters);
    setTimeout(() => s.remove(), 900);
  }
  function wave(n, dir = 1) {
    for (let i = 0; i < n; i++) {
      const row = i % 3, front = i % 7 === 6;
      setTimeout(() => {
        if (!root.isConnected || ended) return;
        const size = front ? rnd(34, 42) : 11 + row * 5 + rnd(-1, 3);
        spawn(PD.kinds[(i * 3 + (dir > 0 ? 0 : 1)) % PD.kinds.length], { x: dir > 0 ? -size : 100 + size, y: front ? 112 : 56 + row * 12 + rnd(-3, 3), vx: dir * (front ? rnd(74, 96) : rnd(30, 46) + row * 6), dir, size, front });
        if (i % 2 === 0) sfx.sample(pick(['bounce', 'squeak', 'boing']), { vol: 0.22, rate: rnd(1, 1.8), pan: -dir * 0.7 });
      }, i * 130 + rnd(0, 70));
    }
  }
  function rain(n) {
    for (let i = 0; i < n; i++) setTimeout(() => {
      if (!root.isConnected || ended) return;
      spawn(pick(PD.kinds), { x: rnd(10, 90), y: rnd(60, 82), vx: rnd(-14, 14), dir: pick([-1, 1]), size: rnd(12, 19), air: 95, vy: rnd(0, 40), falling: true, vr: rnd(-260, 260) });
      if (i % 4 === 0) sfx.sample('whistle', { vol: 0.16, rate: rnd(1.1, 1.5) });
    }, i * 150);
  }
  function boom(text) {
    const L = make('div', 'pd-boom', field);
    [...text].forEach((ch, i) => { const s = make('span', '', L); s.textContent = ch; s.style.cssText = `--i:${i};--r:${rnd(-16, 16).toFixed(0)}deg;color:${PD.letters[i % PD.letters.length]}`; });
    setTimeout(() => L.classList.add('off'), 1250);
    setTimeout(() => L.remove(), 1900);
  }
  const puff = (x, y, n = 3, r = 20) => { for (let i = 0; i < n; i++) puffs.push({ x: x * 9.6 + rnd(-14, 14), y: y * 5.4 + rnd(-6, 6), vx: rnd(-50, 50), vy: rnd(-50, -8), r: rnd(r * 0.5, r), t: 0, life: rnd(0.35, 0.7) }); };
  return {
    async enter() {
      root.classList.add('in');
      sfx.sample('whistle', { vol: 0.35, rate: 1.4 });
      await sleep(c.reduce() ? 120 : 380);
      sfx.sample('bonk', { vol: 0.7 });
      shake(root, 1.2, 300);
      for (let i = 0; i < 14; i++) puff(i * 7.5, 99, 2, 34);
      await sleep(180);
    },
    cue(name) {
      if (name === 'wave') { boom('와창창!'); sfx.sample('crash', { vol: 0.6, rate: 1.15 }); shake(root, 1.5, 420); wave(17, 1); }
      if (name === 'wave2') {
        boom('우당탕탕!');
        sfx.sample('crash', { vol: 0.45, rate: 1.4 });
        shake(root, 1.2, 360);
        wave(12, -1);
        setTimeout(() => !ended && wave(9, 1), 500);
        rain(12);
        const m = spawn('tumble', { x: -14, y: 46, vx: 46, dir: 1, size: 19, hopH: 0, vr: 520, arc: true, front: true });
        m.kind = 'tumble';
        sfx.sample('whistle', { vol: 0.3, rate: 0.8 });
      }
      if (name === 'flat') {
        ended = true;
        for (const m of list) { m.vx = (m.x > 50 ? 1 : -1) * rnd(130, 190); m.dir = Math.sign(m.vx); }
        sfx.swish(0.4, 0);
        setTimeout(() => {
          if (!root.isConnected) return;
          flat.classList.add('on');
          flatK = 0.001;
          sfx.sample('squeak', { vol: 0.5, rate: 0.6 });
          for (let i = 0; i < 5; i++) stars.push({ a: (i / 5) * 6.28 });
        }, 420);
        setTimeout(() => { if (root.isConnected) spawn('mushroom', { x: -12, y: 72, vx: 27, dir: 1, size: 15, hopH: 4, hopV: 5, late: true, front: true }); }, 650);
      }
    },
    update(t, dt) {
      stepT += dt;
      for (let i = list.length - 1; i >= 0; i--) {
        const m = list[i];
        m.t += dt;
        m.x += m.vx * dt;
        m.hop += m.hopV * dt;
        m.squash = Math.max(0, m.squash - dt * 4);
        if (m.vr) { m.rot += m.vr * dt; if (!m.arc && !m.falling) { m.vr *= 1 - dt * 4; m.rot *= 1 - dt * 5; } }
        let up = Math.abs(Math.sin(m.hop)) * m.hopH, sq = 0;
        if (m.arc) up = Math.sin(clamp((m.x + 14) / 128) * Math.PI) * 34;
        else if (m.falling || m.air > 0 || m.vy) {
          m.vy += 260 * dt;
          m.air = Math.max(0, m.air - m.vy * dt);
          up = m.air;
          if (m.air <= 0) {
            if (m.vy > 60) { m.vy *= -0.42; m.air = 0.01; m.squash = 1; m.vr *= 0.4; puff(m.x, m.y, 3, 22); sfx.sample('bounce', { vol: 0.28, rate: rnd(0.9, 1.5), pan: (m.x - 50) / 60 }); } else { m.vy = 0; m.falling = false; if (Math.abs(m.vx) < 24) m.vx = m.dir * rnd(26, 44); }
          }
        } else if (up < 0.8) { sq = 0.1; if (!m.front && Math.random() < 0.1) puff(m.x - m.dir * m.size * 0.2, m.y, 1, 12); }
        const k = Math.max(sq, m.squash * 0.4);
        m.b.style.left = `${m.x}%`;
        m.b.style.top = `${m.y - up}%`;
        m.im.style.transform = `rotate(${(m.rot + Math.sin(m.hop) * 7).toFixed(1)}deg) scale(${(m.dir * (1 + k * 0.5)).toFixed(3)}, ${(1 - k).toFixed(3)})`;
        if (m.late && !m.stomped && m.x > 47) { m.stomped = true; flatK = 1; sfx.sample('squeak', { vol: 0.6, rate: 1.1 }); shake(flat, 0.6, 200); puff(50, 76, 4, 18); }
        if (m.x < -60 || m.x > 160) { m.b.remove(); list.splice(i, 1); }
      }
      if (flat.classList.contains('on')) {
        flatK = Math.max(0, flatK - dt * 3);
        flat.style.setProperty('--sq', (1 - flatK * 0.3).toFixed(3));
        flat.style.setProperty('--w', (1 + flatK * 0.16 + Math.sin(t * 3) * 0.012).toFixed(3));
      }
      const g = dust.getContext('2d');
      g.clearRect(0, 0, 960, 540);
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.t += dt;
        if (p.t > p.life) { puffs.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        const k = p.t / p.life;
        g.globalAlpha = (1 - k) * 0.9;
        g.fillStyle = '#fffaf0';
        g.strokeStyle = '#b98a63';
        g.lineWidth = 2;
        g.beginPath(); g.arc(p.x, p.y, p.r * (0.6 + k * 0.7), 0, 7); g.fill(); g.stroke();
      }
      g.globalAlpha = 1;
      g.font = '900 30px Pretendard';
      for (const s of stars) { s.a += dt * 3; g.fillStyle = '#ffc93d'; g.strokeStyle = '#a8651f'; g.lineWidth = 5; const x = 480 + Math.cos(s.a) * 120, y = 302 + Math.sin(s.a) * 24; g.strokeText('★', x - 14, y); g.fillText('★', x - 14, y); }
    },
    async leave() { ended = true; root.classList.add('drop'); sfx.sample('whistle', { vol: 0.25, rate: 1.3 }); await sleep(430); sfx.sample('bonk', { vol: 0.5 }); },
  };
}
const SCENES = { command: commandScene, slash: slashScene, bones: bonesScene, tavern: tavernScene, parade: paradeScene };
export function createHomage(stage, opts) {
  const { sfx, dialog, fill = (s) => s, grabFrame = () => null, pauseRendering = () => {} } = opts;
  const root = make('div', 'homage');
  root.id = 'homage';
  root.hidden = true;
  stage.insertBefore(root, document.getElementById('choices'));
  const c = { stage, root, sfx, fill, grabFrame, reduce: () => (opts.reduceMotion ? opts.reduceMotion() : false), mouse: { x: 0.5, y: 0.4 }, next: () => dialog.advance() };
  let cur = null, raf = 0, last = 0, imagesP = null, backSkin = 'restaurant';
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!cur) return;
    cur.t += dt;
    cur.update(cur.t, dt);
  }
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    c.mouse.x = clamp((e.clientX - r.left) / r.width);
    c.mouse.y = clamp((e.clientY - r.top) / r.height);
  });
  stage.addEventListener('pointerdown', (e) => {
    if (!cur || !cur.click || e.target.closest('button, a, #player, #settings, #dialog-log')) return;
    const r = stage.getBoundingClientRect();
    cur.click(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height), e);
  }, true);
  const api = {
    root,
    get active() { return cur ? cur.key : null; },
    step: (now) => { if (cur && now - last > 30) { cancelAnimationFrame(raf); loop(now); } },
    preload() {
      if (!imagesP) imagesP = Promise.all(HOMAGE_IMAGES.map((n) => { const i = new Image(); i.src = A(n); return (i.decode ? i.decode() : Promise.resolve()).catch(() => console.info('그림을 못 열었어요:', n)); }));
      return imagesP;
    },
    async enter(G) {
      await Promise.race([api.preload(), sleep(5000)]);
      sfx.loadSamples();
      dialog.hide();
      root.innerHTML = '';
      root.className = `homage hm-${G.key}`;
      root.hidden = false;
      backSkin = dialog.skin || backSkin;
      cur = SCENES[G.key](c, G);
      cur.key = G.key;
      cur.t = 0;
      last = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
      dialog.setSkin(G.key);
      await cur.enter();
      pauseRendering(true);
    },
    cue(name, L) { return cur && name && cur.cue ? cur.cue(name, L) : undefined; },
    speak(who) { if (cur && cur.speak) cur.speak(who); },
    onChar(who) { if (cur && cur.onChar) cur.onChar(who); },
    async leave() {
      if (!cur) return;
      dialog.hide();
      pauseRendering(false);
      await cur.leave();
      cur = null;
      cancelAnimationFrame(raf);
      root.hidden = true;
      root.innerHTML = '';
      root.className = 'homage';
      dialog.setSkin(backSkin);
    },
  };
  return api;
}
