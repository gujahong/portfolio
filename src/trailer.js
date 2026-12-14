import { mediaUrl } from './dishvideo.js';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function createTrailer(stage, { sfx } = {}) {
  const el = document.createElement('div');
  el.id = 'trailer';
  el.hidden = true;
  el.innerHTML = '<video playsinline preload="auto" disablepictureinpicture></video><button type="button" class="tr-play" hidden>▶</button><button type="button" class="tour-skip"></button>';
  stage.appendChild(el);
  const video = el.querySelector('video');
  const playBtn = el.querySelector('.tr-play');
  const skip = el.querySelector('.tour-skip');
  let src = null;
  let close = null;
  const start = () => { const p = video.play(); if (p && p.catch) p.catch(() => { playBtn.hidden = false; }); };
  const toggle = () => { if (video.paused) start(); else video.pause(); };
  video.addEventListener('play', () => { playBtn.hidden = true; });
  video.addEventListener('pause', () => { if (close && !video.ended) playBtn.hidden = false; });
  video.addEventListener('ended', () => { if (close) close('played'); });
  video.addEventListener('error', () => { if (close) close('skipped'); });
  video.addEventListener('click', toggle);
  playBtn.addEventListener('click', toggle);
  skip.addEventListener('click', () => { if (close) close('skipped'); });
  window.addEventListener('keydown', (e) => {
    if (!close) return;
    if (e.code === 'Escape') close('skipped');
    else if (e.code === 'Space' && document.activeElement !== skip) { e.preventDefault(); toggle(); }
  });
  const api = {
    el,
    video,
    get opened() { return !!close; },
    prepare(T) { if (src !== T.video) { src = T.video; video.src = mediaUrl(T.video); video.load(); } },
    async open(T, { onCover, onLeave } = {}) {
      api.prepare(T);
      skip.textContent = T.skip;
      video.currentTime = 0;
      video.volume = T.volume ?? 1;
      el.hidden = false;
      void el.offsetWidth;
      el.classList.add('on');
      const done = new Promise((r) => { close = r; });
      await sleep(600);
      if (onCover) onCover();
      start();
      const how = await done;
      close = null;
      playBtn.hidden = true;
      video.pause();
      if (how === 'skipped' && sfx) sfx.tick();
      if (onLeave) onLeave();
      el.classList.remove('on');
      await sleep(600);
      el.hidden = true;
      return how;
    },
  };
  return api;
}
