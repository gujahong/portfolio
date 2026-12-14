const KEY_TEXT = 'pfgame.textSize';
const KEY_MOTION = 'pfgame.reduceMotion';
const KEY_MUSIC = 'pfgame.music';
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, v) {
  try { localStorage.setItem(key, v); } catch {   }
}
const PHONE = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) && Math.min(window.screen.width, window.screen.height) < 500;
export function createSettings(stage) {
  const gear = document.getElementById('gear');
  const panel = document.getElementById('settings');
  const state = {
    text: read(KEY_TEXT) || (PHONE() ? 'large' : 'normal'),
    reduceMotion: read(KEY_MOTION) !== null
      ? read(KEY_MOTION) === 'on'
      : !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    music: read(KEY_MUSIC) !== 'off',
  };
  const musicFns = [];
  function apply() {
    stage.classList.toggle('text-large', state.text === 'large');
    stage.classList.toggle('reduce-motion', state.reduceMotion);
    for (const b of panel.querySelectorAll('button[data-set]')) {
      const on = (b.dataset.set === 'text' && b.dataset.val === state.text)
        || (b.dataset.set === 'music' && (b.dataset.val === 'on') === state.music)
        || (b.dataset.set === 'motion' && (b.dataset.val === 'on') === state.reduceMotion);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  gear.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.hidden = !panel.hidden;
    gear.classList.toggle('open', !panel.hidden);
    if (e.detail > 0) gear.blur();
  });
  panel.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button[data-set]');
    if (!b) return;
    if (b.dataset.set === 'text') { state.text = b.dataset.val; write(KEY_TEXT, state.text); }
    if (b.dataset.set === 'music') { state.music = b.dataset.val === 'on'; write(KEY_MUSIC, state.music ? 'on' : 'off'); for (const f of musicFns) f(state.music); }
    if (b.dataset.set === 'motion') { state.reduceMotion = b.dataset.val === 'on'; write(KEY_MOTION, state.reduceMotion ? 'on' : 'off'); }
    apply();
    if (e.detail > 0) b.blur();
  });
  window.addEventListener('pointerdown', (e) => {
    if (panel.hidden) return;
    if (e.target.closest('#settings') || e.target.closest('#gear')) return;
    panel.hidden = true;
    gear.classList.remove('open');
  });
  apply();
  return {
    get reduceMotion() { return state.reduceMotion; },
    get textSize() { return state.text; },
    get music() { return state.music; },
    onMusic(f) { musicFns.push(f); },
  };
}
