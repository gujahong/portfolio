export const CARD = {
  roll: 1.2,
  rollDelay: 0.3,
  tick: 0.06,
  gap: 420,
  fitMin: 0.9,
};
const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
export function createCard(stage, opts = {}) {
  const sfx = opts.sfx || null;
  const reduce = () => (opts.reduceMotion ? opts.reduceMotion() : false);
  const el = document.createElement('div');
  el.id = 'card';
  el.className = 'card';
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `
    <div class="card-inner">
      <div class="card-head card-rev">
        <div class="card-no"></div>
        <div class="card-name"></div>
        <div class="card-sub"></div>
      </div>
      <div class="card-slots"></div>
    </div>`;
  stage.insertBefore(el, document.getElementById('choices'));
  const q = (s) => el.querySelector(s);
  let roll = null;
  let rollDone = Promise.resolve();
  let rollDoneR = null;
  let folds = new Map();
  let numEl = null;
  let people = null;
  let speed = 1;
  let nextAt = 0;
  let showId = 0;
  function slot(label, cls = '') {
    const d = document.createElement('section');
    d.className = `card-slot ${cls}`.trim();
    const l = document.createElement('div');
    l.className = 'card-label';
    l.textContent = label;
    d.appendChild(l);
    return d;
  }
  const stick = (t) => String(t).replace(/ ([·→]) /g, '\u00a0$1 ').replace(/%(?=[가-힣])/g, '%\u2060');
  function line(parent, text, cls = 'card-val') {
    if (!text) return null;
    const v = document.createElement('div');
    v.className = cls;
    v.textContent = stick(text);
    parent.appendChild(v);
    return v;
  }
  function fold(child) {
    const f = document.createElement('div');
    f.className = 'card-fold';
    const inner = document.createElement('div');
    inner.className = 'card-fold-in';
    inner.appendChild(child);
    f.appendChild(inner);
    return f;
  }
  function openFold(f) {
    if (!f || f.classList.contains('open')) return false;
    f.classList.add('open');
    setTimeout(() => f.classList.add('done'), 420 / speed);
    return true;
  }
  function fit() {
    let k = 1;
    el.classList.add('measure');
    el.classList.remove('fit-nosub');
    el.style.setProperty('--fit', '1');
    const over = () => el.scrollHeight > el.clientHeight + 1;
    if (over()) el.classList.add('fit-nosub');
    for (let i = 0; i < 10 && over() && k > CARD.fitMin; i++) {
      k = Math.max(CARD.fitMin, k - 0.025);
      el.style.setProperty('--fit', String(k));
    }
    api.overflow = over();
    el.classList.remove('measure');
    return k;
  }
  let lastLarge = stage.classList.contains('text-large');
  new MutationObserver(() => {
    const lg = stage.classList.contains('text-large');
    if (lg !== lastLarge) { lastLarge = lg; if (el.classList.contains('on')) fit(); }
  }).observe(stage, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', () => { if (el.classList.contains('on')) fit(); });
  function startRoll() {
    const p = people;
    if (!p) return;
    people = null;
    if (numEl && !reduce()) roll = { t: 0, delay: CARD.rollDelay, to: p.count, last: -1, tick: 0, numEl };
    else roll = { t: 0, delay: 0.5, to: null, numEl: null };
  }
  function openSlot(key) {
    const list = folds.get(key);
    if (!list) return false;
    let opened = false;
    for (const f of list) opened = openFold(f) || opened;
    if (opened && sfx) sfx.flip(0.9);
    if (opened && key === 'people') startRoll();
    return opened;
  }
  const api = {
    el,
    overflow: false,
    show(D, { labels: baseLabels, fill = (s) => s, marker, link = null, speed: sp = 1 } = {}) {
      showId += 1;
      const C = D.card;
      const labels = { ...baseLabels, ...(C.labels || {}) };
      speed = sp;
      nextAt = 0;
      el.style.setProperty('--spd', String(speed));
      q('.card-no').textContent = marker || D.no || '';
      q('.card-name').textContent = D.name;
      q('.card-sub').textContent = D.sub || '';
      const slots = q('.card-slots');
      slots.innerHTML = '';
      folds = new Map();
      const add = (key, node) => { slots.appendChild(node); folds.set(key, [...(folds.get(key) || []), node]); };
      const what = slot(labels.what);
      line(what, fill(C.what));
      add('what', fold(what));
      const strength = slot(labels.strength);
      line(strength, fill(C.strength));
      add('strength', fold(strength));
      const story = slot(labels.story, 'card-story');
      (C.story || []).forEach((s, i) => {
        const item = document.createElement('div');
        item.className = 'card-val card-item';
        item.textContent = stick(fill(s));
        if (i === 0) { story.appendChild(item); return; }
        const f = fold(item);
        story.appendChild(f);
        folds.set(`story${i + 1}`, [f]);
      });
      const storyFold = fold(story);
      slots.appendChild(storyFold);
      folds.set('story1', [storyFold]);
      for (const [k, list] of folds) if (/^story[2-9]$/.test(k)) list.unshift(storyFold);
      const p = C.people || null;
      const pe = slot(labels.people, 'card-people');
      const big = document.createElement('div');
      big.className = 'card-big';
      numEl = null;
      if (p && p.count != null) {
        numEl = document.createElement('span');
        numEl.className = 'card-num';
        numEl.textContent = reduce() ? p.count.toLocaleString('ko-KR') : '0';
        const unit = document.createElement('span');
        unit.className = 'card-unit';
        unit.textContent = p.unit || '';
        big.append(numEl, unit);
      } else if (p) {
        const t = document.createElement('span');
        t.className = 'card-num card-num-text';
        t.textContent = fill(p.text || '');
        big.appendChild(t);
      }
      pe.appendChild(big);
      if (p) line(pe, [p.label, p.note && fill(p.note)].filter(Boolean).join(' · '), 'card-note');
      people = p;
      if (link && link.href) {
        const foot = document.createElement('div');
        foot.className = 'card-foot';
        const a = document.createElement('a');
        a.className = 'card-link';
        a.href = link.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = `${link.label} ↗`;
        a.title = link.href;
        a.addEventListener('click', () => { if (sfx) sfx.tick(); a.classList.add('done'); });
        foot.appendChild(a);
        pe.appendChild(foot);
      }
      if (p) add('people', fold(pe));
      el.classList.remove('on');
      void el.offsetWidth;
      el.classList.add('on');
      stage.classList.add('card-on');
      fit();
      roll = null;
      if (rollDoneR) rollDoneR();
      rollDone = new Promise((r) => { rollDoneR = r; });
      if (!p) rollDoneR();
    },
    reveal(key) {
      if (!el.classList.contains('on') || !folds.has(key)) return;
      const now = performance.now();
      const at = Math.max(now, nextAt);
      nextAt = at + CARD.gap / speed;
      if (at <= now) { openSlot(key); return; }
      const id = showId;
      setTimeout(() => { if (id === showId && el.classList.contains('on')) openSlot(key); }, at - now);
    },
    revealAll() { for (const [key, list] of folds) if (list.some((f) => !f.classList.contains('open'))) api.reveal(key); },
    hide() {
      el.classList.remove('on');
      stage.classList.remove('card-on');
      if (roll && roll.numEl) roll.numEl.textContent = roll.to.toLocaleString('ko-KR');
      roll = null;
      people = null;
      if (rollDoneR) rollDoneR();
    },
    get shown() { return el.classList.contains('on'); },
    get rollDone() { return rollDone; },
    update(dt) {
      if (!roll) return;
      roll.t += dt;
      if (!roll.numEl) { if (roll.t >= roll.delay) { roll = null; if (rollDoneR) rollDoneR(); } return; }
      if (roll.t < roll.delay) return;
      const k = Math.min((roll.t - roll.delay) / CARD.roll, 1);
      const v = Math.round(roll.to * easeOutCubic(k));
      roll.tick -= dt;
      if (v !== roll.last) {
        roll.last = v;
        roll.numEl.textContent = v.toLocaleString('ko-KR');
        if (roll.tick <= 0 && sfx) { sfx.rollTick(); roll.tick = CARD.tick; }
      }
      if (k >= 1) {
        roll.numEl.textContent = roll.to.toLocaleString('ko-KR');
        roll.numEl.parentElement.classList.add('landed');
        roll = null;
        if (rollDoneR) rollDoneR();
      }
    },
  };
  return api;
}
