import { createDuel } from 'app/duel.js';
import { A, sleep, clamp, lerp, easeOut, rnd, make, img, canvas, shake, cutLetters } from 'app/stagekit.js';
import { commandScene, images as commandImages } from 'app/scene_command.js';
import { bonesScene, images as bonesImages } from 'app/scene_bones.js';
import { paradeScene, images as paradeImages } from 'app/scene_parade.js';
export const HOMAGE_IMAGES = [
  'slash_orange', 'slash_violet', 'slash_both', 'slash_hunger', 'slash_shade_orange', 'slash_shade_violet', 'slash_shade_hunger', 'hs_gold_card', 'hs_gold_art',
  ...commandImages, ...bonesImages, ...paradeImages,
];
const SL = {
  W: 1600, H: 900, red: '#e60f0a', ink: '#0b0a0a', shard: '#ff4a12',
  papers: [['#ffffff', '#0b0a0a'], ['#0b0a0a', '#ffffff'], ['#ffffff', '#0b0a0a'], ['#e60f0a', '#ffffff']],
  wedge: [[-90, -90], [326, -90], [930, 430], [905, 462], [1330, 838], [1288, 856], [300, 548], [262, 500], [-90, 436]],
  hit: [950, 470],
  cracks: 11,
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
  const rush = kitchenRush(red, sfx, shadowO, shadowV, shadowFoe);
  let skipping = false, charged = false;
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
      if (!root.contains(foe) || charged || skipping) return;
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
    charged = true;
    if (!calm) {
      sfx.whoosh();
      for (let i = 0; i < 5; i++) cut(rnd(-200, 400), rnd(-80, 260) + i * 110, rnd(1300, 1800), rnd(500, 980) - i * 90, rnd(70, 190), 190);
      await sleep(80);
      red.classList.add('on');
      bits = []; claws = []; burst = null;
      root.querySelectorAll('.sl-letters, .sl-weak, .sl-hit, .sl-skill').forEach((o) => o.remove());
      const call = letters('총공격!', 'charge');
      await sleep(440);
      if (skipping) return;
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
      if (skipping) return;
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
      await sleep(490);
      panels.classList.add('out');
      cracks = null;
      gc.clearRect(0, 0, W, H);
      if (skipping) return;
      await rush.play();
      if (skipping) return;
    }
    // Keep the solid background behind the poster during its first transition frame.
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
    await sleep(calm ? 250 : 810);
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
    hurry() { skipping = true; rush.stop(); },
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
const EMOTES = {
  me: ['안녕하세요!', '고마워요!', '한 수 잘 봤어요!', '우와!', '아이쿠!', '제 불맛을 보여 드릴게요!'],
  foe: ['반가워요!', '감사합니다!', '멋진 한 수예요!', '놀라워요!', '이런…', '제 붓은 좀 매워요!'],
};
function tavernScene(c, G) {
  const { stage, root, sfx } = c;
  const tips = make('div', 'tv-tips', root, G.card.tips.map(([h, t]) => `<div><b>${h}</b>${t}</div>`).join(''));
  const goal = make('div', 'tv-goal', root), point = make('div', 'tv-point', root, '<svg viewBox="0 0 100 120"><defs><linearGradient id="tvGold" x1="0" x2="1"><stop offset="0" stop-color="#ffe98a"/><stop offset=".5" stop-color="#ffc62e"/><stop offset="1" stop-color="#e08a0c"/></linearGradient></defs><path d="M50 5 95 56H69v58H31V56H5z" fill="#5a2c04" stroke="#3a1a02" stroke-width="9" stroke-linejoin="round"/><path d="M50 6 93 55H68v57H32V55H7z" fill="url(#tvGold)" stroke="#fff3b0" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 18 78 49H61v56H50z" fill="#fff" opacity=".28"/></svg>');
  const veil = make('div', 'tv-veil', root);
  let duel = null, fire = null, last = null, flat = null, speaker = '', spot = { clawd: 'near', codex: 'far' }, emoN = 0, over = false, stopWait = null;
  const skipped = new Promise((r) => { stopWait = r; });
  const seat = () => { stage.dataset.seat = spot[speaker] || 'near'; };
  function emote(side, text = EMOTES[side][emoN++ % EMOTES[side].length]) {
    const old = root.querySelector(`.tv-emote.${side}`);
    if (old) old.remove();
    const e = make('div', `tv-emote ${side}`, root, text);
    setTimeout(() => e.remove(), 2200);
  }
  let turn = null, told = '';
  function voice(text, [x, y]) {
    const e = make('div', 'tv-emote kin', root, text);
    e.style.left = `${clamp(x + 1.5, 4, 74).toFixed(1)}%`; e.style.top = `${(y - 17).toFixed(1)}%`;
    setTimeout(() => e.remove(), 2200);
  }
  const GOALS = { gold: '전설 카드를 전장으로 끌어올리세요!', end: '턴 종료를 누르면 마나가 다시 차요!' };
  function showGuide() {
    const g = duel.guide, k = turn ? `${g.kind}${g.arrow ? '+' : ''}${g.busy ? '-' : ''}` : '';
    if (g.kind === 'gold' && g.arrow) point.style.left = `${(g.x + 6).toFixed(1)}%`; else if (point.style.left && g.kind === 'end') point.style.left = '';
    const tip = turn && g.tip > 0;
    if (tips.classList.contains('on') !== tip && turn) { tips.classList.toggle('on', tip); if (tip) tips.style.left = `${g.tip.toFixed(1)}%`; }
    if (k === told) return;
    told = k;
    if (g.kind && turn) { goal.textContent = GOALS[g.kind]; goal.dataset.kind = point.dataset.kind = g.kind; }
    goal.classList.toggle('on', !!(turn && g.kind && !g.busy)); point.classList.toggle('on', !!(turn && g.kind && g.arrow));
  }
  function flatCard() {
    if (flat) return;
    flat = make('div', 'tv-flat', root);
    img('hs_gold_art', 'art', flat);
    img('hs_gold_card', 'face', flat);
  }
  function broken(e) {
    console.info('카드 대전을 3D 로 못 열었어요:', e);
    const d = duel;
    duel = null;
    if (d) d.dispose();
    c.pause(false);
    stage.classList.add('duel-flat');
    flatCard();
  }
  const run = (name) => (duel ? duel[name]() : undefined);
  return {
    async enter() {
      void veil.offsetWidth;
      root.classList.add('in');
      sfx.swish(0.5, 0.2);
      const hint = setTimeout(() => make('p', '', veil, '전투 상대를 찾는 중…'), 800);
      const [d] = await Promise.all([Promise.race([c.duel(G), sleep(8000), skipped]), sleep(300)]);
      clearTimeout(hint);
      duel = d || null;
      if (duel) c.pause(true);
      else if (!over) broken('준비가 안 됐어요');
      fire = sfx.sample('fireplace', { vol: 0.2, loop: true, fade: 1.2 });
      root.classList.add('open');
      if (duel) { if (over) duel.rush(7); await duel.deal(); } else if (!over) await sleep(500);
      return !!duel;
    },
    cue(name) {
      if (!duel) { seat(); if (name === 'card' && flat) flat.classList.add('on'); return undefined; }
      if (name === 'rival') return run('rivalTurn').then(seat);
      if (name === 'fire') return run('ignite').then(() => { spot.clawd = 'left'; seat(); if (duel) tips.classList.add('on'); });
      if (name === 'card') { tips.classList.remove('on'); spot.clawd = 'near'; return run('summon').then(seat); }
      if (name === 'call') return run('call').then(() => { const x = duel ? duel.ally() : 57; spot = { clawd: 'near', codex: x > 61 ? 'ally2' : 'ally' }; stage.style.setProperty('--ally', `${x.toFixed(1)}%`); seat(); });
      return undefined;
    },
    async play(L, stop) {
      if (!duel) return 'skip';
      tips.classList.remove('on');
      const t = turn = duel.turn(stage, { say: (text) => emote('me', text), emote, voice });
      stop.then(t.stop);
      const how = await t.done;
      turn = null; tips.classList.remove('on'); tips.style.left = '';
      if (duel) showGuide();
      return how;
    },
    speak(who, L) { speaker = who; last = null; if (!(L && L.wait)) seat(); },
    onChar(who) { if (duel) duel.talk(who); },
    hurry() { over = true; stopWait(null); if (duel) duel.rush(7); },
    click(x, y, e) {
      if (!duel) return;
      if (duel.busy) { duel.nudge(); return; }
      const d = document.getElementById('dialog').getBoundingClientRect();
      if (e.clientX > d.left && e.clientX < d.right && e.clientY > d.top && e.clientY < d.bottom) return;
      const p = duel.hitAt(x, y);
      if (!p || p.key === last) { last = null; return; }
      last = p.key;
      const r = p.poke();
      if (r && r.emote) emote(r.emote);
      e.stopPropagation();
    },
    update(t, dt) {
      if (!duel) return;
      try { duel.frame(dt, c.mouse); } catch (e) { broken(e); return; }
      root.style.cursor = turn ? duel.hand : duel.hot ? 'pointer' : '';
      if (turn) showGuide();
    },
    async leave() {
      if (fire) fire.stop(0.4);
      if (turn) turn.stop();
      const d = duel;
      duel = null;
      tips.classList.remove('on');
      delete stage.dataset.seat;
      stage.style.removeProperty('--ally');
      stage.classList.remove('duel-flat');
      root.style.cursor = '';
      if (d) {
        try {
          const photo = make('canvas', 'tv-last'), view = document.getElementById('view');
          d.copyTo(photo);
          if (view) photo.style.filter = view.style.filter;
          const x = photo.getContext('2d'), g = x.createRadialGradient(0, 0, 0.52, 0, 0, 1);
          g.addColorStop(0, 'rgba(20,12,6,0)'); g.addColorStop(1, 'rgba(20,12,6,0.12)');
          x.translate(photo.width / 2, photo.height / 2); x.scale(photo.width / Math.SQRT2, photo.height / Math.SQRT2); x.fillStyle = g; x.fillRect(-1, -1, 2, 2);
          root.insertBefore(photo, veil);
        } catch (e) { console.info(e); }
      }
      await sleep(40);
      root.classList.add('out');
      await sleep(420);
      if (d) d.dispose();
    },
  };
}
function civScene({root}){
  const still=new Image();
  still.alt='문명 외교 화면 속 클로드 셰프';
  still.src=window.__EMBED['show/diplomacy.png'];
  root.append(still);
  return {
    async enter(){await still.decode()},
    update(){},
    speak(who,line){root.classList.toggle('offer',line.cue==='offer')},
    leave(){}
  };
}
const SCENES = { civ: civScene, command: commandScene, slash: slashScene, bones: bonesScene, tavern: tavernScene, parade: paradeScene };
export function createHomage(stage, opts) {
  const { sfx, dialog, fill = (s) => s, grabFrame = () => null, pauseRendering = () => {}, three = () => null } = opts;
  const root = make('div', 'homage');
  root.id = 'homage';
  root.hidden = true;
  stage.insertBefore(root, document.getElementById('choices'));
  const c = { stage, root, sfx, fill, grabFrame, reduce: () => (opts.reduceMotion ? opts.reduceMotion() : false), mouse: { x: 0.5, y: 0.4 }, next: () => dialog.advance(), pause: pauseRendering, duel: (G) => duelFor(G) };
  let duelP = null;
  function duelFor(G) {
    if (!duelP) duelP = createDuel({ three: three(), sfx, reduce: c.reduce }).catch((e) => { console.info('카드 대전을 못 만들었어요:', e); duelP = null; return null; });
    return duelP;
  }
  function dropDuel() { const p = duelP; duelP = null; if (p) p.then((d) => { if (d) d.dispose(); }); }
  let cur = null, raf = 0, last = 0, imagesP = null, backSkin = 'restaurant', halt = null;
  const nextBtn = make('button', 'play-next');
  nextBtn.type = 'button';
  nextBtn.hidden = true;
  nextBtn.onclick = () => { sfx.tick(); if (halt) halt(); };
  stage.insertBefore(nextBtn, document.getElementById('choices'));
  // In scenes with live controls, the animation clock owns the captions.
  // Moving a unit or a heart must never dismiss the line being read.
  function endCaption() {
    if (!cur?.caption) return;
    cur.caption.done();
    cur.caption = null;
  }
  // Remember the line under the pointer. Releasing after the timer expires
  // must not skip the following line or issue a move beneath the text.
  c.captionPress = e => {
    const line = cur?.caption;
    if (!line || !e.target.closest('#dialog-text')) return null;
    return () => {
      if (cur?.caption !== line || dialog.logOpen) return;
      if (dialog.typing) dialog.advance();
      endCaption();
    };
  };
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!cur) return;
    if (cur.caption && (dialog.logOpen || !dialog.settingsEl.hidden || document.querySelector('dialog[open]'))) return;
    cur.t += dt;
    cur.update(cur.t, dt);
    if (cur.caption && (cur.caption.left -= dt) <= 0) endCaption();
  }
  const aim = (e) => {
    const r = stage.getBoundingClientRect();
    c.mouse.x = clamp((e.clientX - r.left) / r.width);
    c.mouse.y = clamp((e.clientY - r.top) / r.height);
    c.mouse.off = false;
  };
  stage.addEventListener('pointermove', aim);
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(n, (e) => { if (n === 'pointerleave' || e.pointerType !== 'mouse') c.mouse.off = true; });
  stage.addEventListener('pointerdown', (e) => {
    if (!cur || !cur.click || cur.playing || e.target.closest('button, a, #player, #settings, #dialog-log')) return;
    const set = document.getElementById('settings');
    if (set && !set.hidden) return;
    aim(e);
    const r = stage.getBoundingClientRect();
    cur.click(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height), e);
  }, true);
  const api = {
    root,
    get active() { return cur ? cur.key : null; },
    get duel() { return duelP; },
    step: (now) => { if (cur && now - last > 30) { cancelAnimationFrame(raf); loop(now); } },
    preload() {
      if (!imagesP) imagesP = Promise.all(HOMAGE_IMAGES.map((n) => { const i = new Image(); i.src = A(n); return (i.decode ? i.decode() : Promise.resolve()).catch(() => console.info('그림을 못 열었어요:', n)); }));
      return imagesP;
    },
    prepare(G) { if (G && G.key === 'tavern') duelFor(G); },
    hurry() { endCaption(); if (cur && cur.hurry) cur.hurry(); if (halt) halt(); },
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
      if ((await cur.enter()) !== false) pauseRendering(true);
    },
    drop: dropDuel,
    cue(name, L) { return cur && name && cur.cue ? cur.cue(name, L) : undefined; },
    speak(who, L) { if (cur && cur.speak) cur.speak(who, L); },
    async say(L) {
      const text = fill(L.text);
      if (!cur?.captionTime) return dialog.say(L.who, text);
      const left = cur.captionTime(L);
      const elapsed = new Promise(done => { cur.caption = { left, done }; });
      await Promise.all([dialog.line(L.who, text), elapsed]);
    },
    async play(L) {
      const s = cur;
      if (!s || !s.play || dialog.auto) return 'skip';
      dialog.hide();
      const stop = new Promise((r) => { halt = () => r('skip'); });
      nextBtn.textContent = '다음으로 \u25b6\ufe0e';
      nextBtn.hidden = false;
      s.playing = true;
      try { return (await Promise.race([s.play(L, stop), stop.then(() => sleep(1600))])) || 'skip'; }
      catch (e) { console.info('놀이가 멈췄어요:', e); return 'skip'; }
      finally { halt = null; nextBtn.hidden = true; s.playing = false; }
    },
    onChar(who) { if (cur && cur.onChar) cur.onChar(who); },
    async leave() {
      if (!cur) return;
      endCaption();
      dialog.hide();
      pauseRendering(false);
      await cur.leave();
      if (cur.key === 'tavern') dropDuel();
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

// Two chefs take turns sweeping the table. Coordinates use the same 1600 x 900 stage as slashScene.
function kitchenRush(red, sfx, fork, spoon, hunger) {
  const ink = '#0a090a', gold = '#ffcf42', white = '#fffdee';
  const actors = [fork, spoon];
  // Onset, direction, tilt, height of contact, one-way travel time, curvature.
  const score = [
    [ 300,  1, -.37, 447, 258, -84],
    [ 521, -1,  .29, 407, 213,  62],
    [ 702,  1,  .09, 525, 192,  45],
    [ 875, -1, -.49, 403, 187, -68],
    [1026,  1,  .54, 389, 175, -76],
    [1160, -1, -.15, 478, 158,  44],
    [1540,  1, -.48, 436, 247, -60],
    [1540, -1,  .48, 436, 247, -60],
  ];
  let layer, g, done, raf, last, clock;
  const rand = i => {const k = Math.sin(i * 101.73 + 1.7) * 18037.9; return k - Math.floor(k)};
  const pi = Math.PI;
  function poly(color, coords) {
    g.fillStyle = color; g.beginPath(); g.moveTo(coords[0], coords[1]);
    for (let i=2; i<coords.length; i+=2) g.lineTo(coords[i], coords[i+1]);
    g.closePath(); g.fill();
  }
  function sprite(im,x,y,height,angle,mirror=1,squish=1) {
    if (!im.naturalWidth) return;
    const width = height * im.naturalWidth / im.naturalHeight;
    g.save();g.translate(x,y);g.rotate(angle);g.scale(mirror*squish,1/squish);
    g.drawImage(im,-width/2,-height/2,width,height);g.restore();
  }
  function glint(x,y,r,angle){
    g.save();g.translate(x,y);g.rotate(angle);
    for (const color of [gold,white]) {
      g.scale(.8,.8);
      const a=r*.071,b=r*.22;
      poly(color,[-r,0,-b,-a,-a,-a*1.6,0,-r*.73,a,-a*1.5,b,-a,r,0,b,a,a,a*1.6,0,r*.73,-a,a*1.6,-b,a]);
    }
    g.restore();
  }
  // A tapered, dry brush stroke follows each silhouette. Grain is fixed per pass.
  function sweep(i,u){
    if (u< -1 || u>1.24) return;
    const [,dir,tilt,y,,bend] = score[i], finale = i>=6;
    const dx = (u*.67+u*u*u*.33)*1170 - (finale ? 315*clamp(1-u*u*1.5) : 0);
    const dy = bend*u*u, h = (finale?97:69)*clamp((u+1)*4)*clamp((1.24-u)*2.8);
    g.save();g.translate(800,y);g.rotate(tilt);g.scale(dir,1);
    const tail = dx - 1510, wh = h*(1+u*.15)*(finale?.62:1);
    g.fillStyle=ink;
    g.beginPath();g.moveTo(dx+74,dy-4);
    g.quadraticCurveTo(dx-227,dy-wh*1.9,tail,dy+2*bend);
    g.quadraticCurveTo(dx-185,dy+wh*1.46,dx+74,dy-4);g.fill();
    for (let k=0;k<14;k++) {
      const a = k+i*31, y0 = dy+(rand(a)-.5)*wh*1.88;
      const x0=dx-50-rand(a+44)*300, x1=tail+rand(a+144)*655;
      const y1=y0+bend*(1+rand(a+81))+(rand(a+72)-.5)*74;
      poly(ink,[x0,y0,x1,y1,x0-144,y0+wh*(.035+.14*rand(a+123))]);
    }
    if (u<.99) sprite(actors[dir===1?0:1],dx,dy,(finale?358:236)+Math.sin((u+1)*pi/2)*55,
      (finale?.64:.37)+.36*u,1,1.06-.12*u);
    g.restore();
  }
  function contact(i,age) {
    if(age<0 || age>315) return;
    const [,dir,tilt,cy] = score[i];
    const x=800-dir*(i>=6?42:84), u=age/315, k=1-u;
    const size=i>=6?1.24:1;
    g.save();g.translate(x,cy);g.rotate(tilt);
    g.scale(size,size);
    if(age<124){
      const w=12*(1-age/124);
      poly(gold,[-735,0,-43,-w,0,-w*1.6,750,-3,23,w,-29,w*1.6]);
      poly(white,[-750,0,-40,-w*.53,740,-3,0,w*.72]);
    }
    for(let j=0;j<14;j++) {
      const seed=i*17+j, a=pi*2*(j+rand(seed)*.8)/14;
      const len=130+rand(seed+50)*417, r=len*(1-k*k), b=r+len*.39*k*k;
      g.save();g.rotate(a);
      poly(j%3===0?white:gold,[r,0,b,rand(seed+63)*28,r+18*k,10*k]);g.restore();
    }
    glint(0,0,k*k*258,-tilt*.7+.1);
    glint(dir*375*(1-k*k)+dir*75,0,k*94,-.08);
    g.restore();
  }
  // Final rice and steam spiral opens into the supplied restaurant poster.
  function finish(u) {
    const k = easeOut(u);
    for (let i=0;i<35;i++) {
      const a = i*2.4+k*.9, r=(132+rand(i)*910)*k;
      const size=(5+rand(i+58)*13)*(1-u);
      g.save();g.translate(800+r*Math.cos(a),436+r*Math.sin(a)*.68+u*u*174);
      g.rotate(a+u*6);g.fillStyle=i%4?white:ink;
      g.beginPath();g.ellipse(0,0,size*1.8,size*.77,0,0,pi*2);g.fill();g.restore();
    }
    for(let i=0;i<3;i++){
      g.save();g.translate(800,436);g.rotate(i*pi*2/3+u*1.92-.41);
      const r=35+k*742+u*u*494;
      g.scale(r,r);g.fillStyle=i===1?ink:white;
      g.beginPath();g.moveTo(-.94,-.1);
      g.bezierCurveTo(-1.1,-.93,-.11,-1.4,.75,-.67);
      g.bezierCurveTo(-.03,-1.12,-.79,-.71,-.94,-.1);
      g.fill();g.restore();
    }
  }
  function paint(t) {
    // Hold the meeting point for a beat before opening the frame.
    const v = t - clamp(t-1540,0,108);
    g.fillStyle = SL.red;g.fillRect(0,0,1600,900);
    if (v>1950) return;
    let dx=0,dy=0,lean=0,squish=1;
    for(const [hit,dir,tilt] of score) {
      const age=v-hit;
      if(age<0 || age>179) continue;
      const w=Math.sin((age+10)*pi/190)*(1-age/180);
      dx+=dir*w*86;dy+=w*tilt*78;lean+=dir*w*.28;squish+=w*.15;
    }
    const prep = clamp((v-1220)/215), end = clamp((v-1540)/410);
    const scale=(.48+.52*easeOut(v/142))*(1+prep*.15);
    if (v<1575) {
      sprite(hunger,800+dx,436+dy,scale*492,lean-.045,1,squish);
      if(v<165) glint(847,374,90*Math.sin(pi*v/165),-.22);
    }
    for(let i=0;i<score.length;i++){
      const [hit,,,,span] = score[i];
      sweep(i,(v-hit)/span);
    }
    for(let i=0;i<score.length;i++)contact(i,v-score[i][0]);
    if(end>0)finish(end);
  }
  function sound(from,t) {
    for(let i=0;i<score.length;i++) {
      const [hit,dir] = score[i];
      if(from<hit-98 && t>=hit-98) sfx.sample('slash',{vol:.29,rate:[1,1.25,1.46,1.18,1.55,1.68,.77,.9][i],pan:-dir*.63});
      if(from<hit && t>=hit && i<6) {
        sfx.thud(.25,dir*.33);
        if(i%2) sfx.clink(dir*.45,1+i*.06);
      }
    }
    if(from<1310 && t>=1310) sfx.swish(.24,0);
    if(from<1540 && t>=1540){sfx.thud(.83,0);sfx.sample('crash',{vol:.29,rate:1.2})}
    if(from<1680 && t>=1680) sfx.swish(.34,0);
  }
  function draw(now){
    const old=clock;
    clock+=Math.min(70,Math.max(0,now-last));last=now;
    if (clock>=2140){stop();return}
    sound(old,clock);paint(clock);
    raf=requestAnimationFrame(draw);
  }
  function stop(){
    cancelAnimationFrame(raf);
    layer?.remove();layer=null;g=null;
    if(done){const end=done;done=null;end()}
  }
  return {
    play(){
      layer=canvas('sl-rush',red,1600,900);
      layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      g=layer.getContext('2d',{alpha:false});
      last=performance.now();clock=0;paint(0);
      return new Promise(resolve=>{done=resolve;raf=requestAnimationFrame(draw)})
    },stop,
  };
}
