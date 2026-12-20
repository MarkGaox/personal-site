// Timeline engine for teaching animations, shared by the timeline articles (adapted from the Goodput article).
// Each animation is built for a layout (wide: panels side by side; narrow ≤600px: panels stacked),
// so phone text stays readable instead of shrinking a landscape picture.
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

/* ---------- UI strings ---------- */

// English is the default. An element inside a root whose lang starts with "zh" gets the Chinese table.
const UI = {
  en: {
    mode: { idle: '', auto: 'Auto demo', playing: 'Playing', paused: 'Paused · holding this frame', scrub: 'Scrubbing', step: 'Step by step', done: 'Finished · holding the final frame', reduced: 'Reduced motion: showing the final frame; use ‹ › to step' },
    play: 'Play', pause: 'Pause', replay: 'Replay default', replayAria: 'Replay the default example from the start',
    progress: 'Progress', seconds: (t) => `${t} seconds`, speed: 'Playback speed',
    steps: 'Step through', prev: 'Previous keyframe', next: 'Next keyframe', start: 'start',
    labPaused: 'Paused: you are exploring the lab below',
    termsFound: (n) => `${n} terms found`, terms: (n) => `${n} terms`, back: '↩ Back to text',
  },
  zh: {
    mode: { idle: '', auto: '自动演示', playing: '播放中', paused: '已暂停 · 停在这一帧', scrub: '拖动中', step: '逐步查看', done: '已播完 · 停在最后一帧', reduced: '已减少动态效果：显示最后一帧，可用 ‹ › 逐步查看' },
    play: '播放', pause: '暂停', replay: '重播默认示例', replayAria: '从头重播默认示例',
    progress: '进度', seconds: (t) => `${t} 秒`, speed: '播放速度',
    steps: '逐步查看', prev: '上一个关键帧', next: '下一个关键帧', start: '起始画面',
    labPaused: '已暂停：你正在操作下方的动手区',
    termsFound: (n) => `找到 ${n} 个术语`, terms: (n) => `共 ${n} 个术语`, back: '↩ 回到正文',
  },
};
/** String table for the language of the nearest ancestor that declares one. */
export function uiStrings(el) {
  const host = el && el.closest ? el.closest('[lang]') : null;
  return /^zh\b/i.test((host && host.getAttribute('lang')) || '') ? UI.zh : UI.en;
}

/* ---------- player ---------- */

const narrowMQ = window.matchMedia('(max-width: 600px)');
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
    this.ui = uiStrings(fig);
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
    this.mode = 'idle';
    this.buildControls();
    players.push(this);
    this.layout();
    if (reduceMotion()) this.setMode('reduced');
    this.seek(reduceMotion() ? this.duration : 0);
    if (narrowMQ.addEventListener) narrowMQ.addEventListener('change', () => { this.layout(); this.seek(this.t); });
  }

  /** (Re)build the drawing for the current layout. Rendering is a pure function of t, so a rebuild keeps the frame. */
  layout() {
    while (this.svg.firstChild) this.svg.removeChild(this.svg.firstChild);
    s('defs', {}, this.svg);
    this.narrow = narrowMQ.matches;
    this.render = this.def.build(this.svg, this, this.narrow);
  }

  setMode(m) {
    this.mode = m;
    const txt = this.ui.mode[m] || '';
    if (this.modeEl) this.modeEl.textContent = txt;
    this.fig.dataset.mode = m;
  }

  buildControls() {
    const bar = this.fig.querySelector('.anim-controls');
    const id = this.uid;
    const ui = this.ui;
    bar.innerHTML = `
      <button type="button" class="ac-btn ac-play" aria-label="${ui.play}"><span class="ac-ico" aria-hidden="true"></span><span class="ac-txt">${ui.play}</span></button>
      <button type="button" class="ac-btn ac-replay" aria-label="${ui.replayAria}"><span aria-hidden="true">↺</span><span class="ac-txt">${ui.replay}</span></button>
      <label class="ac-range"><span class="sr-only">${ui.progress}</span>
        <input type="range" min="0" max="${this.duration}" step="0.05" value="0" aria-valuetext="${ui.seconds(0)}">
      </label>
      <span class="ac-time" aria-hidden="true">0.0 / ${this.duration.toFixed(1)} s</span>
      <label class="ac-speed"><span class="sr-only">${ui.speed}</span>
        <select>
          <option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option>
        </select>
      </label>
      <span class="ac-mode" aria-live="polite"></span>
      <div class="ac-steps" role="group" aria-label="${ui.steps}">
        <button type="button" class="ac-btn ac-prev" aria-label="${ui.prev}">‹</button>
        <span class="ac-step" aria-live="polite"></span>
        <button type="button" class="ac-btn ac-next" aria-label="${ui.next}">›</button>
      </div>`;
    this.btnPlay = bar.querySelector('.ac-play');
    this.range = bar.querySelector('input[type=range]');
    this.timeEl = bar.querySelector('.ac-time');
    this.stepEl = bar.querySelector('.ac-step');
    this.modeEl = bar.querySelector('.ac-mode');
    this.btnPlay.addEventListener('click', () => (this.playing ? this.pause(true) : this.play(true)));
    bar.querySelector('.ac-replay').addEventListener('click', () => { this.seek(0); this.play(true); });
    this.range.addEventListener('input', () => { this.pause(true); this.seek(parseFloat(this.range.value)); this.setMode('scrub'); });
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
    this.pause(true);
    this.setMode('step');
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
    this.autoplayed = true;
    this.userPaused = false;
    this.setMode(user ? 'playing' : 'auto');
    active.add(this);
    this.syncButton();
    startLoop();
  }
  /** user = true when the reader paused on purpose: then scrolling back never restarts it. */
  pause(user = false) {
    const was = this.playing;
    this.playing = false;
    active.delete(this);
    if (user) { this.userPaused = true; this.resumeOnEnter = false; }
    if (was || user) this.setMode(user ? 'paused' : 'paused');
    this.syncButton();
  }
  advance(dt) {
    const t = this.t + dt * this.speed;
    if (t >= this.duration) { this.seek(this.duration); this.pause(); this.setMode('done'); return; }
    this.seek(t);
  }
  seek(t) {
    this.t = clamp(t, 0, this.duration);
    this.render(this.t);
    this.range.value = this.t;
    this.range.setAttribute('aria-valuetext', this.ui.seconds(this.t.toFixed(1)));
    this.timeEl.textContent = `${this.t.toFixed(1)} / ${this.duration.toFixed(1)} s`;
    const k = this.keyIndex();
    const n = this.keys.length;
    this.stepEl.textContent = k >= 0 ? `${k + 1}/${n} ${this.keys[k].label}` : `0/${n} ${this.ui.start}`;
    this.fig.style.setProperty('--prog', (this.t / this.duration).toFixed(4));
  }
  syncButton() {
    const txt = this.playing ? this.ui.pause : this.ui.play;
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
        if (!p.autoplayed && !p.userPaused && !reduceMotion()) { p.autoplayed = true; p.play(); }
        else if (p.resumeOnEnter && !p.userPaused) { p.resumeOnEnter = false; p.play(); }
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
    if (mq.matches) made.forEach((p) => { p.pause(true); p.seek(p.duration); p.setMode('reduced'); });
  });
  return made;
}

/** Pause the animation inside a figure (used when the reader starts exploring a lab). */
export function pauseFigure(id) {
  const p = players.find((x) => x.fig.id === id);
  if (p && p.playing) { p.pause(true); p.setMode('paused'); if (p.modeEl) p.modeEl.textContent = p.ui.labPaused; }
}

/* ---------- shared drawing helpers ---------- */

/** Format with at most d decimals, trimming zeros. Full precision stays in the caller. */
export const fmt = (x, d = 4) => {
  if (x === -Infinity) return '−∞';
  if (x === Infinity) return '∞';
  const v = Number((+x).toFixed(d));
  return (Object.is(v, -0) ? 0 : v).toString().replace('-', '−');
};
export function rect(parent, x, y, w, h, attrs = {}) {
  return s('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), ...attrs }, parent);
}
export function T(parent, x, y, text, cls = 'lbl', anchor = 'start') {
  return s('text', { x, y, class: cls, 'text-anchor': anchor, text }, parent);
}
/** Panel placement: wide = side by side, narrow = stacked. Returns {groups, vb}. */
export function panels(svg, list, narrow, gap = 20) {
  let x = 0, y = 0, W = 0, H = 0;
  const groups = list.map((p) => {
    const g = s('g', { class: 'panel', transform: `translate(${x} ${y})` }, svg);
    if (narrow) { y += p.h + gap; W = Math.max(W, p.w); H = y - gap; }
    else { x += p.w + gap; H = Math.max(H, p.h); W = x - gap; }
    return g;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  return groups;
}
/** Panel frame with a title chip. */
export function frame(g, w, h, title, cls = '') {
  rect(g, 0.5, 0.5, w - 1, h - 1, { rx: 12, class: 'pn-box ' + cls });
  if (title) T(g, 14, 24, title, 'pn-title');
}
/** robot: circle body + heading wedge, drawn at origin; place with robot.set(x, y, thetaRad) in screen coords */
export function robot(parent, r = 11, cls = 'robot') {
  const g = s('g', { class: cls }, parent);
  s('circle', { r, class: 'rb-body' }, g);
  s('path', { d: `M${r * 0.2} ${-r * 0.55} L${r * 1.45} 0 L${r * 0.2} ${r * 0.55} Z`, class: 'rb-nose' }, g);
  g.set = (x, y, thDeg = 0) => g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${thDeg.toFixed(2)})`);
  return g;
}
/** cubic in-out between keyed values: piecewise interpolation helper */
export function keyed(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1], [t1, v1] = pts[i];
      return lerp(v0, v1, easeIO((t - t0) / (t1 - t0)));
    }
  }
  return pts[pts.length - 1][1];
}
export function polyD(pts) {
  return pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' ');
}
/** reveal a path progressively with dash offset (path must have its length computed) */
export function growPath(el, p) {
  if (!el._len) { el._len = el.getTotalLength ? el.getTotalLength() || 1 : 1; el.setAttribute('stroke-dasharray', `${el._len} ${el._len}`); }
  el.setAttribute('stroke-dashoffset', (el._len * (1 - clamp(p))).toFixed(2));
  op(el, p > 0 ? 1 : 0);
}
/** prefix of a polyline up to fraction p of its points (linear in index), end point interpolated */
export function partialPts(pts, p) {
  if (p <= 0 || pts.length < 2) return pts.slice(0, 1);
  if (p >= 1) return pts.slice();
  const f = p * (pts.length - 1), i = Math.floor(f), r = f - i;
  const out = pts.slice(0, i + 1);
  const a = pts[i], b = pts[i + 1];
  out.push([a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r]);
  return out;
}
