export const DISH_VIDEO = {
  hideMs: 200,
};
const blobUrls = new Map();
export function mediaUrl(p) {
  const e = window.__EMBED && window.__EMBED[p];
  if (!e) return p;
  if (!e.startsWith('data:video/')) return e;
  if (!blobUrls.has(p)) {
    const comma = e.indexOf(',');
    const mime = e.slice(5, e.indexOf(';'));
    const bin = atob(e.slice(comma + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    blobUrls.set(p, URL.createObjectURL(new Blob([bytes], { type: mime })));
  }
  return blobUrls.get(p);
}
export function createDishVideo(stage, opts = {}) {
  const reduce = () => (opts.reduceMotion ? opts.reduceMotion() : false);
  const sfx = opts.sfx || null;
  const el = document.createElement('div');
  el.id = 'dish-video';
  el.className = 'dish-video';
  el.innerHTML = `
    <div class="dv-inner">
      <div class="dv-label">플레이 영상</div>
      <button type="button" class="dv-screen" aria-label="플레이 영상 멈추기">
        <video loop playsinline preload="auto" disablepictureinpicture></video>
        <span class="dv-play" aria-hidden="true">▶</span>
      </button>
    </div>`;
  stage.insertBefore(el, document.getElementById('choices'));
  const btn = el.querySelector('.dv-screen');
  const video = el.querySelector('video');
  video.muted = opts.sound === false;
  let src = null;
  let posterImg = null;
  let hideTimer = null;
  function markPaused() {
    const paused = video.paused;
    el.classList.toggle('paused', paused);
    btn.setAttribute('aria-label', paused ? '플레이 영상 재생' : '플레이 영상 멈추기');
  }
  video.addEventListener('play', markPaused);
  video.addEventListener('pause', markPaused);
  new MutationObserver(() => {
    if (el.classList.contains('on') && reduce() && !video.paused) { video.autoplay = false; video.pause(); }
  }).observe(stage, { attributes: true, attributeFilter: ['class'] });
  function play() {
    const p = video.play();
    if (p && p.catch) p.catch(() => markPaused());
  }
  btn.addEventListener('click', (e) => {
    if (!el.classList.contains('on')) return;
    if (video.paused) play(); else video.pause();
    if (sfx) sfx.tick();
    if (e.detail > 0) btn.blur();
  });
  function load(D) {
    if (!D || !D.video || src === D.video) return;
    src = D.video;
    video.poster = D.poster ? mediaUrl(D.poster) : '';
    video.src = mediaUrl(D.video);
    video.load();
    posterImg = null;
    if (D.poster) { const im = new Image(); im.src = mediaUrl(D.poster); posterImg = im; }
  }
  const api = {
    el,
    video,
    get shown() { return el.classList.contains('on'); },
    prepare(D) { if (!api.shown && !hideTimer) load(D); },
    show(D, { speed = 1 } = {}) {
      if (!D || !D.video) { api.hide(); return; }
      clearTimeout(hideTimer);
      hideTimer = null;
      el.style.setProperty('--spd', String(speed));
      load(D);
      el.classList.remove('on');
      void el.offsetWidth;
      el.classList.add('on');
      if (reduce()) {
        video.autoplay = false;
        video.pause();
      } else {
        video.autoplay = true;
        play();
      }
      markPaused();
    },
    hide() {
      if (!el.classList.contains('on')) return;
      el.classList.remove('on');
      video.autoplay = false;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        hideTimer = null;
        if (el.classList.contains('on')) return;
        video.pause();
        try { video.currentTime = 0; } catch (e) {   }
      }, DISH_VIDEO.hideMs / (parseFloat(el.style.getPropertyValue('--spd')) || 1));
    },
    drawTo(g, x, y, w, h) {
      const showPoster = video.readyState < 2 || (video.paused && video.currentTime === 0 && reduce());
      if (!showPoster) { try { g.drawImage(video, x, y, w, h); return true; } catch (e) {   } }
      if (posterImg && posterImg.complete && posterImg.naturalWidth) { g.drawImage(posterImg, x, y, w, h); return true; }
      return false;
    },
  };
  return api;
}
