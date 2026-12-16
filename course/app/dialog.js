import { CHEFS } from 'app/script.js';
export const SPEAKERS = {
  claude: { name: CHEFS.clawd, cls: 'claude', blip: 540 },
  clawd: { name: CHEFS.clawd, cls: 'claude', blip: 540 },
  codex: { name: CHEFS.codex, cls: 'codex', blip: 880 },
  owner: { name: '', cls: 'owner', blip: 400 },
  none: { name: '', cls: '', blip: null },
  bones: { name: '', cls: '', blip: 150 },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export class Dialog {
  constructor({ stage, sfx, onChar, speed = 1 }) {
    this.stage = stage;
    this.box = document.getElementById('dialog');
    this.nameEl = document.getElementById('dialog-name');
    this.textEl = document.getElementById('dialog-text');
    this.nextEl = document.getElementById('dialog-next');
    this.choicesEl = document.getElementById('choices');
    this.settingsEl = document.getElementById('settings');
    this.sfx = sfx;
    this.onChar = onChar || (() => {});
    this.speed = speed;
    this.typing = false;
    this.finishNow = false;
    this.waiter = null;
    this.options = null;
    this.auto = null;
    this.logEl = document.getElementById('dialog-log');
    this.logBtn = document.getElementById('dialog-log-btn');
    this.history = [];
    this.logOpen = false;
    if (this.logBtn) this.logBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleLog();
      if (e.detail > 0) this.logBtn.blur();
    });
    stage.addEventListener('pointerdown', (e) => {
      if (this.skin === 'bones' || (this.skin === 'command' && e.button === 2)) return;
      if (e.target.closest('button')) return;
      if (e.target.closest('a')) return;
      if (e.target.closest('#dish-video')) return;
      if (e.target.closest('#settings')) return;
      if (e.target.closest('#dialog-log')) return;
      if (e.target.closest('#player, #lab')) return;
      if (this.settingsEl && !this.settingsEl.hidden) return;
      this.advance();
    });
    window.addEventListener('pointerdown', (e) => {
      if (this.skin === 'bones' || (this.skin === 'command' && e.button === 2)) return;
      if (stage.contains(e.target) || (e.target.closest && e.target.closest('button, a, #start'))) return;
      if (this.settingsEl && !this.settingsEl.hidden) return;
      this.advance();
    });
    window.addEventListener('keydown', (e) => {
      if(document.querySelector('dialog[open]'))return;
      if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (this.box.classList.contains('on')) this.toggleLog();
        return;
      }
      if (e.code === 'Escape' && this.logOpen) { this.toggleLog(false); return; }
      if (e.code === 'Space' || e.code === 'Enter') {
        const ae = document.activeElement;
        if (ae && ae.closest && ae.closest('#start:not(.gone) button, .pl button, #choices button'))return;
        if (ae && (ae === this.logBtn || (ae.closest && ae.closest('.tour-skip, #gear, #settings')))) return;
        if (e.code === 'Enter' && ae && ae.closest && ae.closest('#card, #dish-video') && (ae.tagName === 'A' || ae.tagName === 'BUTTON')) return;
        if (ae && ae.tagName === 'BUTTON' && !this.waiter && !this.typing) return;
        e.preventDefault();
        this.advance();
      } else if (this.options && /^(Digit|Numpad)[1-9]$/.test(e.code)) {
        const i = Number(e.code.slice(-1)) - 1;
        if (this.options[i]) this.options[i].press();
      } else if ((e.code === 'ArrowRight' || e.code === 'ArrowDown') && !this.options) {
        e.preventDefault();
        this.advance();
      }
    });
  }
  advance() {
    if (this.typing) {
      this.finishNow = true;
      return;
    }
    if (this.waiter) {
      const w = this.waiter;
      this.waiter = null;
      w();
    }
  }
  setSkin(skin) {
    for (const c of [...this.stage.classList]) if (c.startsWith('skin-')) this.stage.classList.remove(c);
    this.skin = skin;
    this.stage.classList.add(`skin-${skin}`);
  }
  toggleLog(force) {
    const open = force === undefined ? !this.logOpen : !!force;
    if (open === this.logOpen) return;
    this.logOpen = open;
    this.box.classList.toggle('log-open', open);
    if (this.logEl) this.logEl.hidden = !open;
    if (this.logBtn) {
      this.logBtn.textContent = open ? '로그 닫기' : '로그';
      this.logBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (this.sfx && this.sfx.tick) this.sfx.tick();
    if (open) this.renderLog();
  }
  renderLog() {
    if (!this.logEl) return;
    const past = this.history.slice(0, -1);
    this.logEl.textContent = '';
    if (!past.length) {
      const p = document.createElement('div');
      p.className = 'log-empty';
      p.textContent = '아직 지나간 대사가 없어요.';
      this.logEl.appendChild(p);
    }
    for (const h of past) {
      const row = document.createElement('div');
      row.className = 'log-line';
      if (h.name) {
        const n = document.createElement('span');
        n.className = `log-name ${h.cls}`;
        n.textContent = h.name;
        row.appendChild(n);
      }
      const t = document.createElement('span');
      t.className = 'log-text';
      t.textContent = h.text;
      row.appendChild(t);
      this.logEl.appendChild(row);
    }
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }
  hide() {
    this.toggleLog(false);
    this.box.classList.remove('on');
    this.nextEl.classList.remove('on');
  }
  async say(speaker, text, opts = {}) {
    await this._type(speaker, text, opts.name);
    if (opts.onTyped) opts.onTyped();
    this.nextEl.classList.add('on');
    if (this.auto) setTimeout(() => this.advance(), 450 / this.speed);
    await new Promise((r) => { this.waiter = r; });
    this.nextEl.classList.remove('on');
  }
  line(speaker, text, opts = {}) {
    this.nextEl.classList.remove('on');
    return this._type(speaker, text, opts.name);
  }
  async choose(speaker, text, options, opts = {}) {
    this.toggleLog(false);
    await this._type(speaker, text);
    if (opts.onTyped) opts.onTyped();
    return new Promise((resolve) => {
      this.choicesEl.innerHTML = '';
      let picked = false;
      this.options = options.map((opt, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        const label = String(opt.label).replace(/([▶◀])(?!︎)/g, '$1︎');
        b.innerHTML = `<span class="key">${i + 1}</span>${label}`;
        if (opt.done) b.classList.add('done');
        if (opt.href) {
          b.classList.add('link');
          b.title = opt.href;
          const open = () => {
            if (picked) return;
            this.sfx.tick();
            if (!this.auto) window.open(opt.href, '_blank', 'noopener,noreferrer');
            b.classList.add('done');
            if (opts.onLink) opts.onLink(opt.key);
          };
          b.press = open;
          b.addEventListener('click', open);
          this.choicesEl.appendChild(b);
          return b;
        }
        const press = () => {
          if (picked) return;
          picked = true;
          this.sfx.tick();
          b.classList.add('pressed');
          if (opts.onHover) opts.onHover(opt.key);
          setTimeout(() => {
            this.options = null;
            this.choicesEl.innerHTML = '';
            if (opts.onHover) opts.onHover(null);
            resolve(opt.key);
          }, 140 / this.speed);
        };
        b.press = press;
        b.addEventListener('click', press);
        if (opts.onHover) {
          b.addEventListener('pointerenter', () => opts.onHover(opt.key));
          b.addEventListener('focus', () => opts.onHover(opt.key));
          b.addEventListener('pointerleave', () => { if (!picked) opts.onHover(null); });
        }
        this.choicesEl.appendChild(b);
        return b;
      });
      if (this.auto) {
        const want = opts.auto !== undefined ? opts.auto : this.auto;
        let i = options.findIndex((o) => o.key === want);
        if (i < 0 || options[i].href) i = Math.max(0, options.findIndex((o) => !o.href));
        setTimeout(() => this.options && this.options[i] && this.options[i].press(), (opts.autoDelay || 600) / this.speed);
      }
    });
  }
  async _type(speakerKey, raw, nameOverride) {
    const text = String(raw).replace(/([%」』])(?=[가-힣])/g, '$1\u2060');
    const id = (this._typeId = (this._typeId || 0) + 1);
    const sp = SPEAKERS[speakerKey] || SPEAKERS.none;
    this.nameEl.textContent = nameOverride !== undefined ? nameOverride : sp.name;
    this.history.push({ name: this.nameEl.textContent, cls: sp.cls, text: raw });
    if (this.history.length > 300) this.history.shift();
    if (this.logOpen) this.renderLog();
    this.nameEl.className = `dialog-name ${sp.cls}`;
    this.textEl.textContent = '';
    this.box.classList.add('on');
    this.typing = true;
    this.finishNow = false;
    const done = document.createTextNode('');
    const rest = document.createElement('span');
    rest.className = 'dialog-rest';
    rest.setAttribute('aria-hidden', 'true');
    rest.textContent = text;
    this.textEl.append(done, rest);
    let shown = '';
    for (let i = 0; i < text.length; i++) {
      if (this.finishNow || id !== this._typeId) break;
      const ch = text[i];
      shown += ch;
      done.data = shown;
      rest.textContent = text.slice(i + 1);
      if (ch.trim()) {
        if (sp.blip && i % 2 === 0) this.sfx.blip(sp.blip);
        this.onChar(speakerKey);
      }
      let delay = 32;
      if ('.?!…'.includes(ch)) delay = 220;
      else if (ch === ',') delay = 120;
      await sleep(delay / this.speed);
    }
    if (id !== this._typeId) return;
    this.textEl.textContent = text;
    this.typing = false;
    this.finishNow = false;
  }
}
