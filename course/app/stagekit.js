import { embedUrl } from 'app/dish.js';
export const A = (n) => embedUrl(`assets/homage/${n}.webp`);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function make(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
export function img(name, cls, parent) {
  const i = make('img', cls, parent);
  i.src = A(name);
  i.alt = '';
  i.draggable = false;
  return i;
}
export function canvas(cls, parent, w, h) {
  const c = make('canvas', cls, parent);
  c.width = w;
  c.height = h;
  return c;
}
export function shake(el, amp = 1, ms = 260) {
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
export function cutLetters(parent, text, cls, papers) {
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
export function takeInput(stage, h) {
  let id = null;
  const at = (e) => { const r = stage.getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height), button: e.button, touch: e.pointerType !== 'mouse', shift: e.shiftKey, e }; };
  const away = (e) => { const s = document.getElementById('settings'); return (s && !s.hidden) || (e.target.closest && e.target.closest('button, a, #player, #settings, #dialog-log')); };
  const down = (e) => {
    if (id !== null || away(e)) return;
    id = e.pointerId;
    e.preventDefault(); e.stopPropagation();
    try { stage.setPointerCapture(id); } catch {   }
    if (h.down) h.down(at(e));
  };
  const move = (e) => { if (id !== null && e.pointerId !== id) return; if (h.move) h.move(at(e)); };
  const up = (e) => { if (e.pointerId !== id) return; id = null; e.stopPropagation(); if (h.up) h.up(at(e), e.type === 'pointercancel'); };
  const menu = (e) => e.preventDefault();
  const key = (on) => (e) => {
    const b = document.activeElement, s = document.getElementById('settings');
    if (e.ctrlKey || e.metaKey || e.altKey || (s && !s.hidden)) return;
    if (b && b.tagName === 'BUTTON' && /^(Enter|Space|Tab)$/.test(e.code)) return;
    if (h.key && h.key(e.code, on, e)) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  const kd = key(true), ku = key(false), lost = () => { if (h.lost) h.lost(); };
  const touch = stage.style.touchAction;
  stage.style.touchAction = 'none';
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  stage.addEventListener('pointerdown', down, true); stage.addEventListener('pointermove', move, true);
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, up, true);
  stage.addEventListener('contextmenu', menu); window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true); window.addEventListener('blur', lost);
  return () => {
    stage.style.touchAction = touch;
    if (id !== null) { try { stage.releasePointerCapture(id); } catch {   } id = null; }
    stage.removeEventListener('pointerdown', down, true); stage.removeEventListener('pointermove', move, true);
    for (const n of ['pointerup', 'pointercancel']) stage.removeEventListener(n, up, true);
    stage.removeEventListener('contextmenu', menu); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); window.removeEventListener('blur', lost);
  };
}
