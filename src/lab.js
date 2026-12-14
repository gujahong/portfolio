const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LAB = { base: 1280 };
let blobUrl = null;
function pageUrl(path) {
  const e = window.__EMBED && window.__EMBED[path];
  if (!e) return path;
  if (!blobUrl) {
    const bin = atob(e.slice(e.indexOf(',') + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'text/html;charset=utf-8' }));
  }
  return blobUrl;
}
export function createLab(stage, { sfx }) {
  const el = document.createElement('div');
  el.id = 'lab';
  el.hidden = true;
  el.innerHTML = '<div class="lab-bar"><button type="button" class="lab-back"></button><div class="lab-title"></div></div><div class="lab-view"></div>';
  stage.appendChild(el);
  const back = el.querySelector('.lab-back');
  const view = el.querySelector('.lab-view');
  let frame = null;
  let close = null;
  function fit() {
    if (!frame) return;
    const k = Math.max(0.5, view.clientWidth / LAB.base);
    frame.style.width = `${view.clientWidth / k}px`;
    frame.style.height = `${view.clientHeight / k}px`;
    frame.style.transform = `scale(${k})`;
  }
  window.addEventListener('resize', () => setTimeout(fit, 0));
  back.addEventListener('click', () => { if (close) close(); });
  window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && close) close(); });
  window.addEventListener('message', (e) => { if (close && frame && e.source === frame.contentWindow && e.data && e.data.lab === 'close') close(); });
  return {
    get opened() { return !!close; },
    get frame() { return frame; },
    async open(T, { onCover, onLeave } = {}) {
      back.textContent = T.back;
      el.querySelector('.lab-title').textContent = T.title || '';
      frame = document.createElement('iframe');
      frame.title = '게임 용어 백과사전 실험실';
      frame.src = pageUrl(T.page) + (T.hash || '');
      view.appendChild(frame);
      el.hidden = false;
      fit();
      void el.offsetWidth;
      el.classList.add('on');
      if (sfx) sfx.swish(0.4, 0);
      const cover = setTimeout(() => { if (frame) frame.focus(); if (onCover) onCover(); }, 460);
      await new Promise((r) => { close = r; });
      close = null;
      clearTimeout(cover);
      if (onLeave) onLeave();
      if (sfx) sfx.tick();
      el.classList.remove('on');
      await sleep(420);
      frame.remove();
      frame = null;
      el.hidden = true;
    },
  };
}
