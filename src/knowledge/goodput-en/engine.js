// Small timeline engine for the Goodput article's teaching animations (adapted from the multimodality article).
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

/** Pause the animation inside a figure (used when the reader starts exploring a lab). */
export function pauseFigure(id) {
  const p = players.find((x) => x.fig.id === id);
  if (p && p.playing) { p.pause(); p.resumeOnEnter = false; }
}

/* ---------- Goodput helpers ---------- */

/** Format a number with at most d decimals, trimming trailing zeros. Full precision stays in the caller. */
export const fmt = (x, d = 4) => String(Number((+x).toFixed(d)));
/** Ratio (0-1) as a percentage string. */
export const pct = (x, d = 4) => fmt(x * 100, d) + '%';

export function rect(parent, x, y, w, h, attrs = {}) {
  return s('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), ...attrs }, parent);
}
export function T(parent, x, y, text, cls = 'lbl', anchor = 'start') {
  return s('text', { x, y, class: cls, 'text-anchor': anchor, text }, parent);
}
/** Hatch patterns (texture, not only colour, tells categories apart). Returns name -> url(). */
export function hatches(svg, uid) {
  const defs = svg.querySelector('defs') || s('defs', {}, svg);
  for (const name of ['gray', 'amber', 'red', 'green']) {
    const p = s('pattern', { id: `${uid}-h-${name}`, patternUnits: 'userSpaceOnUse', width: 7, height: 7, patternTransform: 'rotate(45)' }, defs);
    s('rect', { width: 7, height: 7, class: `hp-bg hp-${name}` }, p);
    s('line', { x1: 1, y1: 0, x2: 1, y2: 7, class: `hp-ln hp-${name}` }, p);
  }
  return (name) => `url(#${uid}-h-${name})`;
}
/** Small "chip" icon: a square die with pins. */
export function chipIcon(parent, x, y, size = 26) {
  const g = s('g', { class: 'chip-ico', transform: `translate(${x} ${y})` }, parent);
  const n = 3, step = size / (n + 1);
  for (let i = 1; i <= n; i++) {
    s('line', { x1: i * step, y1: -4, x2: i * step, y2: 0 }, g);
    s('line', { x1: i * step, y1: size, x2: i * step, y2: size + 4 }, g);
    s('line', { x1: -4, y1: i * step, x2: 0, y2: i * step }, g);
    s('line', { x1: size, y1: i * step, x2: size + 4, y2: i * step }, g);
  }
  rect(g, 0, 0, size, size, { rx: 4, class: 'chip-die' });
  return g;
}
/** Lightning bolt "failure" icon centred at (x, y). */
export function bolt(parent, x, y, k = 1) {
  return s('path', { d: 'M3 -14 L-7 2 L-1 2 L-4 14 L7 -3 L1 -3 Z', transform: `translate(${x} ${y}) scale(${k})`, class: 'bolt' }, parent);
}
/** Flag marker (checkpoint) with pole bottom at (x, y). */
export function flag(parent, x, y) {
  const g = s('g', { class: 'ckpt', transform: `translate(${x} ${y})` }, parent);
  s('line', { x1: 0, y1: 0, x2: 0, y2: -30 }, g);
  s('path', { d: 'M0 -30 L16 -25 L0 -20 Z' }, g);
  return g;
}
