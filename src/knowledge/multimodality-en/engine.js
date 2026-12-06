// Small timeline engine for the article's teaching animations.
// Every animation is a pure function of time: render(t) draws the frame at t seconds.
// Scrubbing, replay and speed changes only move t, so replays never stack instances.

export const NS = 'http://www.w3.org/2000/svg';

export function s(tag, attrs = {}, parent) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) {
    if (attrs[k] === undefined || attrs[k] === null) continue;
    if (k === 'text') el.textContent = attrs[k];
    else el.setAttribute(k, attrs[k]);
  }
  if (parent) parent.appendChild(el);
  return el;
}

export function set(el, attrs) {
  for (const k in attrs) {
    if (k === 'text') { if (el.textContent !== String(attrs[k])) el.textContent = attrs[k]; }
    else el.setAttribute(k, attrs[k]);
  }
  return el;
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, p) => a + (b - a) * p;
export const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x) => 1 - Math.pow(1 - x, 3);
/** eased progress of t through [a, b] */
export const prog = (t, a, b, e = easeIO) => e(clamp((t - a) / (b - a)));
/** linear progress */
export const lin = (t, a, b) => clamp((t - a) / (b - a));

export function op(el, o) {
  const v = clamp(o);
  el.setAttribute('opacity', v.toFixed(3));
  el.style.visibility = v <= 0.001 ? 'hidden' : '';
}
export function tr(el, x, y, sx = 1, sy = sx) {
  el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`);
}

// Deterministic pseudo-random numbers so every frame is reproducible.
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Teaching vector values in [-1, 1] */
export function vecValues(seed, n = 5) {
  const r = rng(seed * 9973 + 17);
  return Array.from({ length: n }, () => Math.round((r() * 2 - 1) * 100) / 100);
}
export function vecColor(v) {
  // blue for positive, sand for negative; lightness also encodes magnitude
  const m = Math.abs(v);
  return v >= 0 ? `hsl(218 72% ${Math.round(78 - m * 38)}%)` : `hsl(32 70% ${Math.round(80 - m * 32)}%)`;
}

/* ---------- reusable visual grammar ---------- */

/** Vector bar: a vertical stack of cells inside a rounded frame. Origin at top-left. */
export function vecBar(parent, seed, { n = 5, w = 14, h = 56, cls = '' } = {}) {
  const g = s('g', { class: 'vec ' + cls }, parent);
  const vals = vecValues(seed, n);
  const ch = h / n;
  vals.forEach((v, i) => s('rect', { x: 0, y: i * ch, width: w, height: ch, style: `fill:${vecColor(v)}` }, g));
  s('rect', { x: 0, y: 0, width: w, height: h, rx: 3, class: 'vec-frame' }, g);
  g.vals = vals;
  return g;
}

/** Discrete id pill: dashed outline + monospace "#123" */
export function idPill(parent, text, { w = 52, h = 24 } = {}) {
  const g = s('g', { class: 'idp' }, parent);
  s('rect', { x: 0, y: 0, width: w, height: h, rx: h / 2, class: 'idp-box' }, g);
  g.label = s('text', { x: w / 2, y: h / 2 + 5, 'text-anchor': 'middle', class: 'idp-t', text }, g);
  return g;
}

/** Model module box with Chinese label and English sub label */
export function moduleBox(parent, x, y, w, h, label, sub) {
  const g = s('g', { class: 'mod', transform: `translate(${x} ${y})` }, parent);
  g.box = s('rect', { x: 0, y: 0, width: w, height: h, rx: 12, class: 'mod-box' }, g);
  s('rect', { x: 6, y: 6, width: w - 12, height: 3, rx: 1.5, class: 'mod-stripe' }, g);
  g.label = s('text', { x: w / 2, y: sub ? h / 2 + 2 : h / 2 + 6, 'text-anchor': 'middle', class: 'mod-t', text: label }, g);
  if (sub) g.sub = s('text', { x: w / 2, y: h / 2 + 20, 'text-anchor': 'middle', class: 'mod-s', text: sub }, g);
  g.w = w; g.h = h; g.x = x; g.y = y;
  return g;
}

/** Text token box (solid outline, sans text) */
export function tokBox(parent, text, { w, h = 28, cls = '' } = {}) {
  const width = w || Math.max(30, 16 + [...text].reduce((a, ch) => a + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 17 : 8.6), 0));
  const g = s('g', { class: 'tok ' + cls }, parent);
  s('rect', { x: 0, y: 0, width, height: h, rx: 6, class: 'tok-box' }, g);
  g.label = s('text', { x: width / 2, y: h / 2 + 6, 'text-anchor': 'middle', class: 'tok-t', text }, g);
  g.w = width;
  return g;
}

export function label(parent, x, y, text, cls = 'lbl', anchor = 'start') {
  return s('text', { x, y, class: cls, 'text-anchor': anchor, text }, parent);
}

export function lockIcon(parent) {
  const g = s('g', { class: 'lock' }, parent);
  s('path', { d: 'M3 9 V6 a5 5 0 0 1 10 0 V9', class: 'lock-shackle' }, g);
  s('rect', { x: 0, y: 9, width: 16, height: 12, rx: 2.5, class: 'lock-body' }, g);
  return g;
}

/** Arrow from (x1,y1) to (x2,y2). Returns <g>; use drawArrow(g, p) to grow it. */
export function arrow(parent, x1, y1, x2, y2, cls = 'arrow') {
  const g = s('g', { class: cls }, parent);
  const len = Math.hypot(x2 - x1, y2 - y1);
  g.line = s('line', { x1, y1, x2, y2, 'stroke-dasharray': `${len} ${len}`, 'stroke-dashoffset': len }, g);
  const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  g.head = s('path', { d: 'M0 0 L-9 -5 L-9 5 Z', transform: `translate(${x2} ${y2}) rotate(${ang})`, class: 'arrow-head' }, g);
  g.len = len;
  return g;
}
export function drawArrow(g, p) {
  g.line.setAttribute('stroke-dashoffset', (g.len * (1 - clamp(p))).toFixed(2));
  op(g.head, p >= 0.98 ? 1 : 0);
  op(g, p > 0 ? 1 : 0);
}

/** Cut an art symbol into rows x cols patches. Each patch can be moved and squashed. */
export function makePatches(svg, parent, artId, W, H, rows, cols, uid) {
  const defs = svg.querySelector('defs');
  const pw = W / cols, ph = H / rows;
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = `${uid}-clip-${r}-${c}`;
      const cp = s('clipPath', { id }, defs);
      s('rect', { x: c * pw, y: r * ph, width: pw, height: ph }, cp);
      const g = s('g', { class: 'patch' }, parent);
      const inner = s('g', { 'clip-path': `url(#${id})` }, g);
      s('use', { href: '#' + artId }, inner);
      s('rect', { x: c * pw, y: r * ph, width: pw, height: ph, class: 'patch-edge' }, g);
      const p = { g, r, c, pw, ph };
      // place patch with its own top-left at (x, y), scaled by sx, sy
      p.place = (x, y, sx = 1, sy = sx) => tr(g, x - c * pw * sx, y - r * ph * sy, sx, sy);
      out.push(p);
    }
  }
  return out;
}

/** Grid lines over a rect, revealed progressively (p from 0 to 1) */
export function gridLines(parent, x, y, W, H, rows, cols, cls = 'grid') {
  const g = s('g', { class: cls }, parent);
  const lines = [];
  for (let i = 1; i < cols; i++) lines.push(s('line', { x1: x + (W * i) / cols, y1: y, x2: x + (W * i) / cols, y2: y + H }, g));
  for (let j = 1; j < rows; j++) lines.push(s('line', { x1: x, y1: y + (H * j) / rows, x2: x + W, y2: y + (H * j) / rows }, g));
  g.reveal = (p) => {
    const n = lines.length;
    lines.forEach((l, i) => op(l, clamp(p * n - i)));
  };
  return g;
}

/* ---------- player ---------- */

const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const active = new Set();
let raf = 0;
let last = 0;
function loop(now) {
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  for (const p of active) p.advance(dt);
  if (active.size) raf = requestAnimationFrame(loop);
  else { raf = 0; last = 0; }
}
function startLoop() { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }

const players = [];

export class Player {
  constructor(fig, def) {
    this.fig = fig;
    this.def = def;
    this.duration = def.duration;
    this.keys = def.keys || [];
    this.t = 0;
    this.speed = 1;
    this.playing = false;
    this.autoplayed = false;
    this.visible = false;
    this.svg = fig.querySelector('svg.stage');
    this.uid = fig.id || 'anim' + players.length;
    if (!this.svg.querySelector('defs')) s('defs', {}, this.svg);
    this.render = def.build(this.svg, this);
    this.buildControls();
    players.push(this);
    this.seek(reduceMotion() ? this.duration : 0);
  }

  buildControls() {
    const bar = this.fig.querySelector('.anim-controls');
    const id = this.uid;
    bar.innerHTML = `
      <button type="button" class="ac-btn ac-play" aria-label="Play"><span class="ac-ico" aria-hidden="true"></span><span class="ac-txt">Play</span></button>
      <button type="button" class="ac-btn ac-replay" aria-label="Replay from the start"><span aria-hidden="true">↺</span><span class="ac-txt">Replay</span></button>
      <label class="ac-range"><span class="sr-only">Progress</span>
        <input type="range" min="0" max="${this.duration}" step="0.05" value="0" aria-valuetext="0 seconds">
      </label>
      <span class="ac-time" aria-hidden="true">0.0 / ${this.duration.toFixed(1)} s</span>
      <label class="ac-speed"><span class="sr-only">Playback speed</span>
        <select>
          <option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option>
        </select>
      </label>
      <div class="ac-steps" role="group" aria-label="Step through">
        <button type="button" class="ac-btn ac-prev" aria-label="Previous keyframe">‹</button>
        <span class="ac-step" aria-live="polite"></span>
        <button type="button" class="ac-btn ac-next" aria-label="Next keyframe">›</button>
      </div>`;
    this.btnPlay = bar.querySelector('.ac-play');
    this.range = bar.querySelector('input[type=range]');
    this.timeEl = bar.querySelector('.ac-time');
    this.stepEl = bar.querySelector('.ac-step');
    this.btnPlay.addEventListener('click', () => (this.playing ? this.pause() : this.play(true)));
    bar.querySelector('.ac-replay').addEventListener('click', () => { this.seek(0); this.play(true); });
    this.range.addEventListener('input', () => { this.pause(); this.seek(parseFloat(this.range.value)); });
    bar.querySelector('select').addEventListener('change', (e) => { this.speed = parseFloat(e.target.value); });
    bar.querySelector('.ac-prev').addEventListener('click', () => this.stepKey(-1));
    bar.querySelector('.ac-next').addEventListener('click', () => this.stepKey(1));
    void id;
  }

  keyIndex(t = this.t) {
    let k = -1;
    this.keys.forEach((key, i) => { if (t >= key.t - 0.01) k = i; });
    return k;
  }
  stepKey(dir) {
    this.pause();
    if (!this.keys.length) return;
    let k = this.keyIndex();
    // a keyframe's "complete" moment is just before the next key starts (or the end)
    const ends = this.keys.map((key, i) => (i + 1 < this.keys.length ? this.keys[i + 1].t - 0.05 : this.duration));
    if (dir > 0) {
      // move to the end of the next step
      let target = ends.findIndex((e) => e > this.t + 0.06);
      if (target < 0) target = this.keys.length - 1;
      this.seek(ends[target]);
    } else {
      let target = -1;
      for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < this.t - 0.06) { target = i; break; }
      this.seek(target < 0 ? 0 : ends[target]);
    }
    void k;
  }

  play(user = false) {
    if (this.t >= this.duration - 0.01) this.seek(0);
    // only one teaching animation runs at a time
    for (const p of active) if (p !== this) p.pause();
    this.playing = true;
    if (user) this.autoplayed = true;
    active.add(this);
    this.syncButton();
    startLoop();
  }
  pause() {
    this.playing = false;
    active.delete(this);
    this.syncButton();
  }
  advance(dt) {
    const t = this.t + dt * this.speed;
    if (t >= this.duration) { this.seek(this.duration); this.pause(); return; }
    this.seek(t);
  }
  seek(t) {
    this.t = clamp(t, 0, this.duration);
    this.render(this.t);
    this.range.value = this.t;
    this.range.setAttribute('aria-valuetext', `${this.t.toFixed(1)} seconds`);
    this.timeEl.textContent = `${this.t.toFixed(1)} / ${this.duration.toFixed(1)} s`;
    const k = this.keyIndex();
    const n = this.keys.length;
    this.stepEl.textContent = k >= 0 ? `${k + 1}/${n} ${this.keys[k].label}` : `0/${n} Start`;
    this.fig.style.setProperty('--prog', (this.t / this.duration).toFixed(4));
  }
  syncButton() {
    const txt = this.playing ? 'Pause' : (this.t >= this.duration - 0.01 ? 'Play' : 'Play');
    this.btnPlay.querySelector('.ac-txt').textContent = txt;
    this.btnPlay.setAttribute('aria-label', txt);
    this.btnPlay.classList.toggle('is-playing', this.playing);
    this.fig.classList.toggle('is-playing', this.playing);
  }
}

export function initPlayers(defs, root = document) {
  const figs = [...root.querySelectorAll('figure.anim[data-anim]')];
  const made = [];
  for (const fig of figs) {
    const def = defs[fig.dataset.anim];
    if (!def) continue;
    try { made.push(new Player(fig, def)); }
    catch (err) { console.error('animation failed', fig.dataset.anim, err); }
  }
  if (!('IntersectionObserver' in window)) return made;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const p = made.find((x) => x.fig === e.target);
      if (!p) continue;
      p.visible = e.isIntersecting && e.intersectionRatio >= 0.45;
      if (p.visible) {
        if (!p.autoplayed && !reduceMotion()) { p.autoplayed = true; p.play(); }
        else if (p.resumeOnEnter) { p.resumeOnEnter = false; p.play(); }
      } else if (p.playing && (!e.isIntersecting || e.intersectionRatio < 0.15)) {
        p.resumeOnEnter = true;
        p.pause();
      }
    }
  }, { threshold: [0, 0.15, 0.45, 0.7] });
  made.forEach((p) => io.observe(p.fig));
  // When the user turns on reduced motion mid-read, stop everything on the final frame.
  const mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  mq && mq.addEventListener && mq.addEventListener('change', () => {
    if (mq.matches) made.forEach((p) => { p.pause(); p.seek(p.duration); });
  });
  return made;
}
