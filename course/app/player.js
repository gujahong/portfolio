const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const YT = 'https://www.youtube-nocookie.com';
const WEB = /^http/.test(location.protocol);
const RELAY = 'https://gujahong.github.io';
const YT_FROM = WEB ? YT : RELAY;
const ytUrl = (id) => (WEB ? `${YT}/embed/${id}?enablejsapi=1&playsinline=1&rel=0&controls=1&origin=${encodeURIComponent(location.origin)}` : `${RELAY}/portfolio/song.html#${id}`);
const READY_MS = [2200, 6000];
const AGAIN_MS = 8000;
export function createPlayer(stage, { sfx, music, dialog, text, reduceMotion = () => false }) {
  const box = document.createElement('div');
  box.id = 'player';
  stage.insertBefore(box, document.getElementById('dialog'));
  const made = new Map();
  const files = new Map();
  let now = null;
  let lastTab = -1e9;
  function size() { box.style.setProperty('--ps', Math.min(1.5, Math.max(0.62, (stage.clientWidth * 0.33) / 400)).toFixed(3)); }
  window.addEventListener('resize', () => setTimeout(size, 0));
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab') lastTab = performance.now(); }, true);
  function hasFile(path) {
    if (!path) return Promise.resolve(false);
    if (!files.has(path)) {
      files.set(path, window.__EMBED
        ? Promise.resolve(!!window.__EMBED[path])
        : fetch(path, { method: 'HEAD' }).then((r) => r.ok).catch(() => false));
    }
    return files.get(path);
  }
  async function reach(url) {
    if (navigator.onLine === false) return false;
    try {
      await Promise.race([fetch(url, { mode: 'no-cors', cache: 'no-store' }), sleep(7000).then(() => { throw new Error('slow'); })]);
      return true;
    } catch (e) { return false; }
  }
  function build(G) {
    const M = G.music;
    const el = document.createElement('div');
    el.className = 'pl';
    el.inert = true;
    el.innerHTML = `
      <div class="pl-head"><span></span></div>
      <div class="pl-frame"><div class="pl-wait">노래를 가져오는 중…</div><div class="pl-secret"><i>?</i><div><b></b><span></span></div></div></div>
      <div class="pl-foot"><button type="button" data-k="quiet"></button><button type="button" data-k="skip"></button></div>`;
    el.querySelector('.pl-head span').textContent = `♪ ${text.secretGame}`;
    el.querySelector('.pl-secret b').textContent = text.secret;
    el.querySelector('.pl-secret span').textContent = text.secretSub;
    el.querySelector('[data-k="quiet"]').textContent = text.quiet;
    el.querySelector('[data-k="skip"]').textContent = text.skip;
    box.appendChild(el);
    const p = { G, el, frame: el.querySelector('.pl-frame'), kind: null, iframe: null, arrived: false, loaded: false, playing: false, done: null, stop: [] };
    p.ready = (async () => {
      if (!document.getElementById('online-track')?.checked) { setKind(p, 'loop'); return; }
      if (await hasFile(M.file)) { setKind(p, 'file'); return; }
      if (M.youtube && (await reach(`${YT}/embed/${M.youtube}`))) { setKind(p, 'youtube'); return; }
      if (M.embed) { setKind(p, 'embed'); if (!(await reach(M.embed)) && p.kind === 'embed') setKind(p, 'loop'); return; }
      setKind(p, 'loop');
    })();
    return p;
  }
  function setKind(p, kind) {
    if (p.gone) return;
    p.kind = kind;
    p.el.classList.remove('kind-embed', 'kind-youtube', 'kind-file', 'kind-loop', 'loaded');
    p.el.classList.add(`kind-${kind}`);
    if (p.iframe) { p.iframe.remove(); p.iframe = null; }
    const old = p.frame.querySelector('.pl-own');
    if (old) old.remove();
    if (kind === 'embed' || kind === 'youtube') {
      const f = document.createElement('iframe');
      f.title = '노래 플레이어';
      f.allow = 'autoplay *; encrypted-media *;';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      if (kind === 'youtube') p.el.style.setProperty('--fh', '225px');
      const t0 = performance.now();
      f.addEventListener('load', () => {
        p.arrived = true;
        if (kind === 'youtube') { open(p); ytSend(p, { event: 'listening', id: 1, channel: 'widget' }); return; }
        setTimeout(() => { if (p.iframe === f) open(p); }, Math.min(READY_MS[1], Math.max(READY_MS[0], (performance.now() - t0) * 0.9)));
      });
      f.src = kind === 'embed' ? p.G.music.embed : ytUrl(p.G.music.youtube);
      p.frame.appendChild(f);
      p.iframe = f;
    } else open(p);
    if (kind !== 'embed') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pl-own';
      b.innerHTML = `<small>${text.secret}</small>${text.play}`.replace(/▶(?!︎)/g, '▶︎');
      b.addEventListener('click', () => press(p));
      p.frame.appendChild(b);
    }
    if (now === p && p.done) arm(p);
  }
  function open(p) { p.loaded = true; p.el.classList.add('loaded'); if (p.hint) p.hint.hidden = false; }
  function ytSend(p, o) { try { p.iframe.contentWindow.postMessage(JSON.stringify(o), YT_FROM); } catch (e) {   } }
  window.addEventListener('message', (e) => {
    if (e.origin !== YT_FROM || !now || !now.iframe || e.source !== now.iframe.contentWindow) return;
    let d = null;
    try { d = JSON.parse(e.data); } catch (err) { return; }
    const o = d && d.info;
    if (!o || typeof o !== 'object') return;
    if (o.playerState !== undefined) now.state = o.playerState;
    if (now.state === 1 && o.currentTime > 0.2) now.playing = true;
    else if (now.playing && now.state === -1 && !now.own) { setKind(now, 'loop'); own(now); }
  });
  async function press(p) {
    if (!p.done || p.pressed) return;
    p.pressed = true;
    sfx.tick();
    if (p.kind === 'youtube') {
      p.frame.querySelector('.pl-own').remove();
      for (let i = 0; i < 30 && !p.playing; i++) {
        if (i % 6 === 0) ytSend(p, { event: 'command', func: 'playVideo', args: [] });
        await sleep(100);
      }
      if (!p.playing) { setKind(p, 'loop'); own(p); }
    } else own(p);
    finish(p, 'play');
  }
  function own(p) {
    p.own = true;
    music.play(p.kind === 'file' ? p.G.music.file : p.G.music.loop, { level: p.kind === 'file' ? 0.35 : 0.6, fade: 0.15, loop: true });
    p.el.classList.add('silent');
  }
  function arm(p) {
    disarm(p);
    if (p.kind !== 'embed') return;
    let byKey = false;
    const check = () => {
      if (!p.loaded || document.activeElement !== p.iframe) { byKey = false; return; }
      if (performance.now() - lastTab < 700) byKey = true;
      if (byKey) return;
      disarm(p);
      finish(p, 'play', 420);
    };
    const onBlur = () => setTimeout(check, 0);
    window.addEventListener('blur', onBlur);
    const id = setInterval(check, 120);
    p.stop.push(() => { window.removeEventListener('blur', onBlur); clearInterval(id); });
    const hint = document.createElement('div');
    hint.className = 'pl-point';
    hint.textContent = text.hint;
    hint.hidden = !p.loaded;
    p.hint = hint;
    p.el.querySelector('.pl-foot').appendChild(hint);
    p.stop.push(() => { hint.remove(); p.hint = null; });
  }
  function disarm(p) { for (const f of p.stop.splice(0)) f(); }
  async function finish(p, how, delay = 0) {
    const done = p.done;
    if (!done) return;
    p.done = null;
    disarm(p);
    if (!p.own) music.duck(0, 0.25);
    if (delay) await sleep(delay);
    if (how === 'play') {
      p.el.querySelector('.pl-head span').textContent = `♪ ${p.G.title}`;
      p.el.classList.add('tucked');
      if (p.kind === 'embed') { giveBack(p); if (!p.el.classList.contains('silent')) again(p); }
    }
    done(how);
  }
  function giveBack(p) {
    const back = () => { if (document.activeElement === p.iframe) { p.iframe.blur(); window.focus(); } };
    back();
    const id = setInterval(() => { if (document.activeElement === p.iframe) { if (p.again) p.again(); setTimeout(back, 450); } }, 500);
    p.stop.push(() => clearInterval(id));
  }
  function again(p) {
    const tag = document.createElement('div');
    tag.className = 'pl-again';
    tag.textContent = text.again.replace(/▶(?!︎)/g, '▶︎');
    p.el.appendChild(tag);
    const id = setTimeout(() => p.again && p.again(), AGAIN_MS);
    p.again = () => { p.again = null; clearTimeout(id); tag.classList.add('off'); setTimeout(() => tag.remove(), 300); };
  }
  stage.addEventListener('pointerdown', (e) => {
    if (!now || !now.done || dialog.typing || e.target.closest('#player, #settings, #gear, #dialog, .tour-skip')) return;
    now.el.classList.remove('nudge');
    void now.el.offsetWidth;
    now.el.classList.add('nudge');
  });
  size();
  return {
    get kind() { return now ? now.kind : null; },
    get waiting() { return !!(now && now.done); },
    prepare(G) {
      if (!G || made.has(G.key)) return;
      size();
      made.set(G.key, build(G));
    },
    async ask(G) {
      this.remove();
      this.prepare(G);
      const p = made.get(G.key);
      now = p;
      size();
      await Promise.race([p.ready, sleep(1200)]);
      p.el.inert = false;
      p.el.classList.add('on');
      sfx.pop && sfx.pop(0.6);
      return new Promise((resolve) => {
        p.done = resolve;
        p.el.querySelector('[data-k="quiet"]').onclick = () => { sfx.tick(); p.el.classList.add('silent'); finish(p, 'play'); };
        p.el.querySelector('[data-k="skip"]').onclick = () => { sfx.tick(); finish(p, 'skip'); };
        arm(p);
        setTimeout(() => { if (p.done && !p.arrived && p.kind === 'embed') setKind(p, 'loop'); }, 9000);
        if (dialog.auto) setTimeout(() => { p.el.classList.add('silent'); finish(p, 'play'); }, 500);
      });
    },
    remove() {
      const p = now;
      now = null;
      if (!p) return;
      p.gone = true;
      disarm(p);
      p.el.remove();
      made.delete(p.G.key);
      if (p.own) music.stop(0.5);
    },
    clear() { this.remove(); for (const p of made.values()) { p.gone = true; disarm(p); p.el.remove(); } made.clear(); },
  };
}
