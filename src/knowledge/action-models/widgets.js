// Hands-on labs (I01–I09), quizzes, glossary, TOC, concept map and the closing exercise.
// All numbers come from calc.js; nothing here trains a model or calls a service.
import { s, rect, T, fmt, clamp, panels, frame, robot, polyD, arrow, drawArrow } from './engine.js';
import * as C from './calc.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };
const narrowMQ = window.matchMedia('(max-width: 600px)');
const redraws = [];
if (narrowMQ.addEventListener) narrowMQ.addEventListener('change', () => redraws.forEach((f) => f()));
const lin = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
const PI = Math.PI;

/** segmented control: buttons with data-v; cb(value, button) */
function segmented(group, cb) {
  if (!group) return { set() {} };
  const btns = $$('button', group);
  const set = (v, fire = false) => {
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
    if (fire) cb(v);
  };
  btns.forEach((b) => b.addEventListener('click', () => { set(b.dataset.v); cb(b.dataset.v, b); }));
  return { set };
}
/** "default example" vs "exploring" badge */
function modeBadge(lab) {
  const el = $('.lab-mode', lab);
  return (explore) => {
    if (!el) return;
    el.textContent = explore ? '探索中：你的参数（对应动画已暂停）' : '当前为默认值';
    el.classList.toggle('is-explore', explore);
  };
}
function vizPanels(svg, list) {
  clear(svg);
  return panels(svg, list, narrowMQ.matches, 16);
}
/** small helper to draw a labelled axis tick row */
function xTicks(g, sx, y, vals, fmtv = (v) => fmt(v, 2)) {
  for (const v of vals) {
    s('line', { x1: sx(v), y1: y, x2: sx(v), y2: y + 4, class: 'tick' }, g);
    T(g, sx(v), y + 16, fmtv(v), 'tag', 'middle');
  }
}
function diamond(g, x, y, r, cls) { return s('path', { d: `M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z`, class: cls }, g); }

/* ================= quizzes, glossary, toc ================= */
export function initQuizzes(root = document) {
  $$('.quiz', root).forEach((q) => {
    const opts = $$('.quiz-opts button', q);
    const fb = $('.quiz-fb', q);
    const retry = $('.quiz-retry', q);
    opts.forEach((b) => b.addEventListener('click', () => {
      const ok = b.hasAttribute('data-correct');
      opts.forEach((x) => {
        x.disabled = true;
        x.classList.toggle('is-correct', x.hasAttribute('data-correct'));
        x.classList.toggle('is-wrong', x === b && !ok);
        if (x === b) x.setAttribute('aria-pressed', 'true');
      });
      const why = !ok && b.dataset.why ? `<p>${b.dataset.why}</p>` : '';
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ 答对了。' : '✗ 还差一点。'}</p>${why}<p><strong>答案与原因：</strong>${q.dataset.explain}</p>`;
      fb.hidden = false;
      retry.hidden = false;
      fb.focus({ preventScroll: true });
    }));
    retry.addEventListener('click', () => {
      opts.forEach((x) => { x.disabled = false; x.classList.remove('is-correct', 'is-wrong'); x.removeAttribute('aria-pressed'); });
      fb.hidden = true; fb.innerHTML = ''; retry.hidden = true;
      opts[0].focus();
    });
  });
}

export function initGlossary() {
  const input = $('#glossary-search');
  const rows = $$('#glossary tbody tr');
  const count = $('#glossary-count');
  if (input) {
    const run = () => {
      const q = input.value.trim().toLowerCase();
      let n = 0;
      rows.forEach((r) => { const hit = !q || r.textContent.toLowerCase().includes(q); r.hidden = !hit; if (hit) n++; });
      count.textContent = q ? `找到 ${n} 个术语` : `共 ${rows.length} 个术语`;
    };
    input.addEventListener('input', run);
    run();
  }
  let from = null;
  $$('.am a.term').forEach((a) => a.addEventListener('click', () => {
    from = a;
    const row = document.getElementById(a.getAttribute('href').slice(1));
    if (!row) return;
    row.closest('details').open = true;
    if (input && row.hidden) { input.value = ''; input.dispatchEvent(new Event('input')); }
    $$('.term-back').forEach((x) => x.remove());
    const back = h('<button type="button" class="term-back">↩ 回到正文</button>');
    back.addEventListener('click', () => {
      if (!from) return;
      from.scrollIntoView({ block: 'center' });
      from.focus({ preventScroll: true });
      back.remove();
    });
    row.querySelector('td:last-child').appendChild(back);
    rows.forEach((r) => r.classList.toggle('is-target', r === row));
  }));
}

export function initToc() {
  const links = $$('.am .kb-toc a');
  const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const d = $('.am .kb-toc-d');
  const mq = window.matchMedia('(min-width: 1320px)');
  const sync = () => { if (d) d.open = mq.matches; };
  sync();
  if (mq.addEventListener) mq.addEventListener('change', sync);
  // reading progress
  const bar = $('.am .progress');
  const root = $('.kb.am');
  if (bar && root) {
    let pending = false;
    const upd = () => {
      pending = false;
      const r = root.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      bar.style.setProperty('--read', total > 0 ? clamp(-r.top / total).toFixed(4) : '1');
    };
    window.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }
  if (!('IntersectionObserver' in window) || !targets.length) return;
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-15% 0px -75% 0px' });
  targets.forEach((t) => io.observe(t));
}

/* ================= concept map ================= */
const NODES = {
  C01: ['Rung 1', '预测、损失与监督'], C02: ['Rung 3', '图文与注意力'],
  C03: ['Rung 1', '行为克隆与多峰'], C04: ['Rung 2', '动作到运动的积分'],
  C05: ['Rung 4', 'Flow Matching'], C06: ['选读', '蒸馏与 KL'],
  C07: ['选读', '策略梯度与 GRPO'], C08: ['Rung 5 · 架构', 'VLA 与动作专家'], C09: ['选读', '表征与世界模型'],
};
const FULL = {
  C01: '预测目标、损失与监督来源', C02: 'Attention 与 VLM', C03: '行为克隆与多峰输出', C04: '动作到运动的积分',
  C05: 'Flow Matching', C06: '蒸馏与 KL', C07: '策略梯度与 GRPO', C08: 'VLA 与动作专家', C09: '表征与潜在世界模型',
};
// [from, to, kind, label, bend]  kind: pre = 前置, cmp = 对比, opt = 可选组合
const EDGES = [
  ['C01', 'C02', 'pre', '前置', 0], ['C01', 'C03', 'pre', '前置', 0], ['C03', 'C04', 'pre', '前置：理解动作对象', 0],
  ['C01', 'C05', 'pre', '前置', 0], ['C03', 'C05', 'pre', '前置：理解生成需求', 0], ['C05', 'C06', 'pre', '前置', 0],
  ['C01', 'C07', 'pre', '前置', 0], ['C02', 'C08', 'pre', '前置', 0], ['C04', 'C08', 'pre', '前置：动作表示', 0],
  ['C05', 'C08', 'pre', '前置：生成动作', 0], ['C01', 'C09', 'pre', '前置', 0], ['C04', 'C09', 'pre', '前置：行动后果', 0],
  ['C06', 'C07', 'cmp', '对比：KL 的另一种用途', 0], ['C08', 'C09', 'opt', '组合：可接未来预测', 0],
];
const ORDER = ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09'];
const LAYOUT = {
  // C01 is a wide foundation bar; its five prerequisite edges drop straight down in free lanes.
  wide: {
    vb: [660, 450], w: 146, hgt: 48,
    pos: { C01: [330, 40], C02: [90, 140], C03: [255, 140], C07: [580, 140], C04: [255, 250], C05: [415, 250], C06: [580, 250], C08: [230, 370], C09: [497, 370] },
  },
  narrow: { vb: [340, 700], w: 172, hgt: 50 },
};
LAYOUT.narrow.pos = Object.fromEntries(ORDER.map((id, i) => [id, [96, 40 + i * 70]]));
function boundary(c, w, hh, tx, ty) {
  const dx = tx - c[0], dy = ty - c[1];
  const k = Math.min(Math.abs((w / 2) / (dx || 1e-9)), Math.abs((hh / 2) / (dy || 1e-9)));
  return [c[0] + dx * k, c[1] + dy * k];
}
/** Shrink an SVG text until it fits `max` px (font-size down to `min`, then squeeze glyph spacing). */
function fitText(el, max, min = 10) {
  if (!el || !el.getComputedTextLength) return 0;
  let len = el.getComputedTextLength();
  if (!len || len <= max) return len;
  const fs = parseFloat(getComputedStyle(el).fontSize) || 13;
  const next = Math.max(min, Math.floor(fs * (max / len) * 10) / 10);
  el.style.fontSize = `${next}px`;
  len = el.getComputedTextLength();
  if (len > max) { el.setAttribute('textLength', max); el.setAttribute('lengthAdjust', 'spacingAndGlyphs'); len = max; }
  return len;
}
export function initConceptMap() {
  const fig = $('#cmap');
  if (!fig) return;
  const svg = $('svg', fig);
  const panel = $('.cmap-panel', fig);
  let selected = null;
  const lk = (x) => `<a href="#${x.toLowerCase()}">${x} ${FULL[x]}</a>`;
  const show = (id) => {
    selected = id;
    const pre = EDGES.filter((e) => e[1] === id && e[2] === 'pre');
    const next = EDGES.filter((e) => e[0] === id && e[2] === 'pre');
    const other = EDGES.filter((e) => e[2] !== 'pre' && (e[0] === id || e[1] === id));
    panel.innerHTML = `<p><strong>${id} ${FULL[id]}</strong> <span class="small">${NODES[id][0]}</span></p>
      <dl><dt>必要前置</dt><dd>${pre.length ? pre.map((e) => lk(e[0]) + (e[3] !== '前置' ? `（${e[3].replace('前置：', '')}）` : '')).join('、') : '无，文内补齐'}</dd>
      <dt>支撑后续</dt><dd>${next.length ? next.map((e) => lk(e[1])).join('、') : '—'}</dd>
      ${other.length ? `<dt>非前置关系</dt><dd>${other.map((e) => `${e[3]}：${lk(e[0] === id ? e[1] : e[0])}`).join('；')}</dd>` : ''}</dl>
      <p><a class="cmap-go" href="#${id.toLowerCase()}">跳到 ${id} 章节 →</a></p>`;
    const preIds = pre.map((e) => e[0]);
    $$('.cm-node', svg).forEach((n) => { n.classList.toggle('is-sel', n.dataset.id === id); n.classList.toggle('is-pre', preIds.includes(n.dataset.id)); });
    $$('.cm-edge', svg).forEach((e) => {
      const on = e.dataset.to === id && e.dataset.kind === 'pre';
      e.classList.toggle('is-pre', on);
      e.classList.toggle('is-dim', !on && !(e.dataset.kind !== 'pre' && (e.dataset.to === id || e.dataset.from === id)));
      e.querySelector('path').setAttribute('marker-end', `url(#cm-arrow-${on ? 'hl' : e.dataset.kind})`);
    });
  };
  const draw = () => {
    const narrow = narrowMQ.matches;
    const L = narrow ? LAYOUT.narrow : LAYOUT.wide;
    clear(svg);
    svg.setAttribute('viewBox', `0 0 ${L.vb[0]} ${L.vb[1]}`);
    const defs = s('defs', {}, svg);
    for (const k of ['pre', 'cmp', 'opt', 'hl']) {
      const m = s('marker', { id: `cm-arrow-${k}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      s('path', { d: 'M0 0 L10 5 L0 10 Z', class: `cm-ah cm-ah-${k}` }, m);
    }
    const gE = s('g', {}, svg), gL = s('g', {}, svg), gN = s('g', {}, svg);
    for (const [a, b, kind, label, bend] of EDGES) {
      const A = L.pos[a], B = L.pos[b];
      let d, lx, ly;
      if (narrow) {
        const dist = Math.abs(ORDER.indexOf(b) - ORDER.indexOf(a));
        const x = A[0] + L.w / 2 + 2, bulge = 14 + dist * 13;
        const slot = (node, other) => {
          const att = EDGES.filter((q) => q[0] === node || q[1] === node).map((q) => (q[0] === node ? q[1] : q[0]))
            .sort((u, v) => ORDER.indexOf(u) - ORDER.indexOf(v));
          const k = att.indexOf(other), n = att.length;
          return n === 1 ? 0 : -18 + (36 * k) / (n - 1);
        };
        const y1 = A[1] + slot(a, b), y2 = B[1] + slot(b, a);
        d = `M${x} ${y1} C${x + bulge} ${y1} ${x + bulge} ${y2} ${x + 6} ${y2}`;
        lx = x + bulge * 0.75; ly = (y1 + y2) / 2;
      } else {
        const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        const nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len;
        const cx = mx + nx * bend, cy = my + ny * bend;
        const p0 = a === 'C01' ? [B[0], A[1] + L.hgt / 2 + 2] : boundary(A, L.w + 4, L.hgt + 4, bend ? cx : B[0], bend ? cy : B[1]);
        const p1 = a === 'C01' ? [B[0], B[1] - L.hgt / 2 - 4] : boundary(B, L.w + 8, L.hgt + 8, bend ? cx : A[0], bend ? cy : A[1]);
        d = bend ? `M${p0[0]} ${p0[1]} Q${cx} ${cy} ${p1[0]} ${p1[1]}` : `M${p0[0]} ${p0[1]} L${p1[0]} ${p1[1]}`;
        lx = bend ? 0.25 * p0[0] + 0.5 * cx + 0.25 * p1[0] : (p0[0] + p1[0]) / 2;
        ly = bend ? 0.25 * p0[1] + 0.5 * cy + 0.25 * p1[1] : (p0[1] + p1[1]) / 2;
      }
      const g = s('g', { class: `cm-edge cm-${kind}`, 'data-from': a, 'data-to': b, 'data-kind': kind }, gE);
      s('path', { d, 'marker-end': `url(#cm-arrow-${kind})` }, g);
      if (kind === 'pre') continue; // solid = 前置 (see legend); only the two non-prerequisite edges carry a label
      const txt = narrow ? (kind === 'cmp' ? '对比' : '可选') : (kind === 'cmp' ? '对比' : '可选组合');
      const lg = s('g', { class: `cm-elab cm-${kind}` }, gL);
      const box = rect(lg, lx, ly - 9, 0, 17, { rx: 8 });
      const tw = fitText(T(lg, lx, ly + 4, txt, 'cm-et', 'middle'), narrow ? 60 : 110) || txt.length * 11;
      box.setAttribute('x', lx - tw / 2 - 7); box.setAttribute('width', tw + 14);
    }
    // legend
    const lg = s('g', { class: 'cm-legend' }, svg);
    const ly0 = L.vb[1] - 12;
    const items = [['cm-lg-pre', '实线＝前置'], ['cm-lg-cmp', '虚线＝对比'], ['cm-lg-opt', '点线＝可选组合']];
    let x0 = narrow ? 8 : 14;
    items.forEach(([c, t]) => {
      s('line', { x1: x0, y1: ly0 - 4, x2: x0 + 24, y2: ly0 - 4, class: c }, lg);
      const tw = T(lg, x0 + 28, ly0, t, 'cm-et').getComputedTextLength() || t.length * 7;
      x0 += 28 + tw + 22;
    });
    for (const id of ORDER) {
      const [x, y] = L.pos[id];
      const g = s('g', { class: 'cm-node', 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${id} ${FULL[id]}，${NODES[id][0]}，查看前置知识` }, gN);
      const bw = !narrow && id === 'C01' ? 620 : L.w;
      rect(g, x - bw / 2, y - L.hgt / 2, bw, L.hgt, { rx: 10, class: 'cm-box' });
      const idw = T(g, x - bw / 2 + 10, y - 6, id, 'cm-id').getComputedTextLength() || 26;
      fitText(T(g, x + bw / 2 - 10, y - 6, NODES[id][2] || NODES[id][0], 'cm-rung', 'end'), bw - 28 - idw, 9);
      fitText(T(g, x, y + 15, NODES[id][1], 'cm-t', 'middle'), bw - 16, 11);
      g.addEventListener('click', () => show(id));
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); show(id); } });
    }
    if (selected) show(selected);
  };
  draw();
  redraws.push(draw);
  document.fonts?.ready.then(draw); // labels are measured, so redraw once web fonts are in
}

/* ================= I01 loss & supervision source ================= */
export function initI01() {
  const lab = $('#I01'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i01-viz', lab), out = $('.i01-out', lab);
  const sY = $('.i01-reg input', lab), oY = $('.i01-reg output', lab);
  const sA = $('.i01-cls input', lab), oA = $('.i01-cls output', lab);
  const D = { task: 'reg', src: 'human', yhat: 1, a: Math.log(4), prev: null };
  let st = { ...D };
  const task = segmented($('.i01-task', lab), (v) => { st.task = v; badge(true); draw(); });
  const src = segmented($('.i01-src', lab), (v) => { st.src = v; badge(true); draw(); });
  sY.addEventListener('input', () => { st.yhat = parseFloat(sY.value); st.prev = null; badge(true); draw(); });
  sA.addEventListener('input', () => { st.a = parseFloat(sA.value); badge(true); draw(); });
  $('.i01-step', lab).addEventListener('click', () => { st.prev = st.yhat; st.yhat = C.regStep(st.yhat); badge(true); draw(); });
  $('.i01-reset', lab).addEventListener('click', () => { st = { ...D }; task.set('reg'); src.set('human'); badge(false); draw(); });
  const srcTxt = () => (st.src === 'human'
    ? (st.task === 'reg' ? '人工标签：标注员根据测速仪记下“下一刻速度 y=3”。' : '人工标签：标注员看录像，标出示范者走了“左绕”。')
    : (st.task === 'reg' ? '从数据构造：把日志里 0.1 秒后的真实速度藏起来当目标 y=3（自监督）。' : '从数据构造：用轨迹后续实际偏向哪一侧，自动生成“左绕”标签（自监督）。'));
  function draw() {
    $('.i01-reg', lab).hidden = st.task !== 'reg';
    $('.i01-cls', lab).hidden = st.task !== 'cls';
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 250 }, { w: 320, h: 250 }]);
    const tagSrc = st.src === 'human' ? '目标来源：人工标签' : '目标来源：从数据构造';
    if (st.task === 'reg') {
      const y = st.yhat, L = C.regLoss(y), g = C.regGrad(y);
      sY.value = y; oY.textContent = fmt(y, 4);
      frame(g1, 320, 250, '回归：误差变成平方');
      const sx = lin(-1, 5, 30, 300), base = 215, u = 45;
      s('line', { x1: 30, y1: base, x2: 300, y2: base, class: 'axis' }, g1);
      xTicks(g1, sx, base, [-1, 0, 1, 2, 3, 4, 5], (v) => fmt(v, 0));
      const e = y - 3, side = Math.abs(e) * u;
      if (side > 0.5) rect(g1, Math.min(sx(y), sx(3)), base - Math.min(side, 150), side, Math.min(side, 150), { class: 'f-soft-err' });
      if (side > 56) T(g1, (sx(y) + sx(3)) / 2, base - Math.min(side, 150) / 2 + 5, `面积 ${fmt(L, 4)}`, 'lbl-num t-err', 'middle');
      s('line', { x1: sx(y), y1: base + 2, x2: sx(3), y2: base + 2, class: 'ln ln-err ln-dash' }, g1);
      diamond(g1, sx(3), base, 8, 'f-tgt');
      T(g1, sx(3), 48, '目标 y=3', 'lbl-s t-tgt', 'middle');
      s('circle', { cx: sx(y), cy: base, r: 7, class: 'f-act' }, g1);
      T(g1, 16, 44, `预测 ŷ=${fmt(y, 4)} · 误差 ${fmt(e, 4)}`, 'lbl-s t-act');
      T(g1, 306, 24, tagSrc, 'tag', 'end');
      frame(g2, 320, 250, '损失曲线 L=(ŷ−3)²');
      const px = lin(-1, 5, 36, 304), py = lin(0, 16, 220, 40);
      s('line', { x1: 36, y1: 220, x2: 304, y2: 220, class: 'axis' }, g2);
      s('line', { x1: 36, y1: 40, x2: 36, y2: 220, class: 'axis' }, g2);
      xTicks(g2, px, 220, [-1, 1, 3, 5], (v) => fmt(v, 0));
      const pts = []; for (let v = -1; v <= 5.0001; v += 0.05) pts.push([px(v), py(C.regLoss(v))]);
      s('path', { d: polyD(pts), class: 'ln ln-mut ln-thin' }, g2);
      if (st.prev !== null) {
        s('circle', { cx: px(st.prev), cy: py(C.regLoss(st.prev)), r: 5, class: 'f-mut' }, g2);
        const a = arrow(g2, px(st.prev), py(C.regLoss(st.prev)) - 8, px(y), py(L) - 8, 'arrow a-act'); drawArrow(a, 1);
      }
      s('circle', { cx: px(y), cy: py(L), r: 7, class: 'f-act' }, g2);
      T(g2, 306, 52, `L = ${fmt(L, 4)}`, 'lbl-num', 'end');
      T(g2, 306, 72, `梯度 2(ŷ−3) = ${fmt(g, 4)}`, 'lbl-s', 'end');
      out.innerHTML = `<dl><dt>预测 ŷ</dt><dd><b>${fmt(y, 6)}</b>${st.prev !== null ? `（由 ${fmt(st.prev, 6)} 更新而来）` : ''}</dd>
        <dt>损失 L</dt><dd><b>${fmt(L, 6)}</b>${st.prev !== null ? `（更新前 ${fmt(C.regLoss(st.prev), 6)}）` : ''}</dd>
        <dt>梯度</dt><dd>2(ŷ−3) = <b>${fmt(g, 6)}</b>；学习率 0.25 → 下一步 ŷ = <b>${fmt(C.regStep(y), 6)}</b></dd>
        <dt>目标来源</dt><dd>${srcTxt()}<br><span class="small">切换来源不改变上面任何数值。</span></dd></dl>`;
    } else {
      const { p, q, L } = C.clsLoss(st.a);
      oA.textContent = Math.abs(st.a - Math.log(4)) < 1e-12 ? 'ln 4 ≈ 1.3863' : fmt(st.a, 4);
      if (Math.abs(parseFloat(sA.value) - st.a) > 0.006) sA.value = st.a;
      frame(g1, 320, 250, '分类：logits → Softmax 概率');
      const bx = [70, 130, 200, 260];
      const lg = lin(-4, 4, 200, 60), zero = lg(0);
      s('line', { x1: 40, y1: zero, x2: 160, y2: zero, class: 'axis' }, g1);
      [[st.a, '左绕 ✓'], [0, '右绕']].forEach(([v, name], i) => {
        rect(g1, bx[i] - 18, Math.min(lg(v), zero), 36, Math.abs(lg(v) - zero), { class: i ? 'f-soft-mut' : 'f-soft-act' });
        T(g1, bx[i], 232, name, 'lbl-s', 'middle');
        T(g1, bx[i], Math.min(lg(v), zero) - 6, fmt(v, 3), 'lbl-num', 'middle');
      });
      T(g1, 100, 50, 'logits [a, 0]', 'tag', 'middle');
      const a = arrow(g1, 166, 130, 186, 130, 'arrow'); drawArrow(a, 1);
      const pb = lin(0, 1, 210, 60);
      s('line', { x1: 175, y1: 210, x2: 295, y2: 210, class: 'axis' }, g1);
      [[p, 'f-act'], [q, 'f-mut']].forEach(([v, c], i) => {
        rect(g1, bx[i + 2] - 18, pb(v), 36, 210 - pb(v), { class: c });
        T(g1, bx[i + 2], pb(v) - 6, fmt(v, 4), 'lbl-num', 'middle');
      });
      T(g1, 230, 50, '概率 [p, 1−p]', 'tag', 'middle');
      T(g1, 306, 24, tagSrc, 'tag', 'end');
      frame(g2, 320, 250, '交叉熵 L = −ln p（正确类）');
      const px = lin(0, 1, 40, 304), py = lin(0, 5, 220, 40);
      s('line', { x1: 40, y1: 220, x2: 304, y2: 220, class: 'axis' }, g2);
      s('line', { x1: 40, y1: 40, x2: 40, y2: 220, class: 'axis' }, g2);
      xTicks(g2, px, 220, [0.2, 0.5, 0.8, 1]);
      const pts = []; for (let v = 0.007; v <= 1.0001; v += 0.005) pts.push([px(v), py(-Math.log(v))]);
      s('path', { d: polyD(pts), class: 'ln ln-mut ln-thin' }, g2);
      s('circle', { cx: px(0.2), cy: py(-Math.log(0.2)), r: 4, class: 'f-mut' }, g2);
      T(g2, px(0.2) + 8, py(-Math.log(0.2)) + 4, 'p=0.2 → 1.6094', 'tag');
      s('circle', { cx: px(p), cy: py(Math.min(5, L)), r: 7, class: 'f-act' }, g2);
      T(g2, 306, 56, `p = ${fmt(p, 6)}`, 'lbl-num', 'end');
      T(g2, 306, 76, `L = ${fmt(L, 8)}`, 'lbl-num t-act', 'end');
      out.innerHTML = `<dl><dt>logits</dt><dd>[a, 0]，a = <b>${Math.abs(st.a - Math.log(4)) < 1e-12 ? 'ln 4' : fmt(st.a, 4)}</b></dd>
        <dt>正确类概率</dt><dd>p = sigmoid(a) = <b>${fmt(p, 8)}</b></dd>
        <dt>损失</dt><dd>L = −ln p = <b>${fmt(L, 8)}</b></dd>
        <dt>目标来源</dt><dd>${srcTxt()}<br><span class="small">切换来源不改变上面任何数值。</span></dd></dl>`;
    }
  }
  draw();
  redraws.push(draw);
}

/* ================= I02 attention ================= */
export function initI02() {
  const lab = $('#I02'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i02-viz', lab), out = $('.i02-out', lab);
  const sl = $('input[type=range]', lab), o = $('label.slider output', lab), mask = $('.i02-mask', lab);
  const D = { phi: 0, mask: false, src: 'self' };
  let st = { ...D };
  const preset = segmented($('.i02-preset', lab), (v) => { st.phi = v === 'q' ? PI / 4 : v === 'h' ? PI / 2 : 0; badge(true); draw(); });
  const src = segmented($('.i02-src', lab), (v) => { st.src = v; badge(true); draw(); });
  sl.addEventListener('input', () => { st.phi = (parseFloat(sl.value) * PI) / 180; preset.set(''); badge(true); draw(); });
  mask.addEventListener('change', () => { st.mask = mask.checked; badge(true); draw(); });
  $('.i02-reset', lab).addEventListener('click', () => { st = { ...D }; mask.checked = false; preset.set('0'); src.set('self'); badge(false); draw(); });
  function draw() {
    const r = C.attention(st.phi, st.mask);
    sl.value = Math.round((st.phi * 180) / PI);
    o.textContent = `${fmt((st.phi * 180) / PI, 2)}°`;
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 260 }, { w: 320, h: 260 }]);
    frame(g1, 320, 260, '查询 Q 与键 K 的匹配');
    const ox = 70, oy = 214, u = 84; // axes start below the two caption lines
    s('line', { x1: ox - 10, y1: oy, x2: ox + 150, y2: oy, class: 'axis' }, g1);
    s('line', { x1: ox, y1: oy + 10, x2: ox, y2: oy - 138, class: 'axis' }, g1);
    const k1 = arrow(g1, ox, oy, ox + u, oy, 'arrow a-img'); drawArrow(k1, 1);
    T(g1, ox + u + 4, oy + 18, 'K1=(1,0)', 'lbl-s t-img');
    const k2 = arrow(g1, ox, oy, ox, oy - u, 'arrow a-img' + (st.mask ? ' a-dash' : '')); drawArrow(k2, 1);
    if (st.mask) op2(k2, 0.4);
    // left of the axis, clear of Q; when masked, say so on a second line
    T(g1, ox - 6, oy - u + 4, st.mask ? 'K2' : 'K2=(0,1)', 'lbl-s ' + (st.mask ? 't-err' : 't-img'), 'end');
    if (st.mask) T(g1, ox - 6, oy - u + 20, '已屏蔽', 'lbl-s t-err', 'end');
    const qx = ox + u * Math.SQRT2 * Math.cos(st.phi), qy = oy - u * Math.SQRT2 * Math.sin(st.phi);
    // When Q is (nearly) parallel to K1 or K2, draw it 9px beside that key so both stay visible.
    const onK1 = Math.sin(st.phi) < 0.1, onK2 = Math.cos(st.phi) < 0.1;
    const dx = onK2 ? 9 : 0, dy = onK1 ? -9 : 0;
    const qa = arrow(g1, ox + dx, oy + dy, qx + dx, qy + dy, 'arrow a-act'); drawArrow(qa, 1);
    T(g1, qx + dx + 6, qy + dy - 4, 'Q', 'lbl-b t-act');
    // projections
    s('line', { x1: qx, y1: qy, x2: qx, y2: oy, class: 'ln ln-act ln-thin ln-dot' }, g1);
    s('line', { x1: qx, y1: qy, x2: ox, y2: qy, class: 'ln ln-act ln-thin ln-dot' }, g1);
    T(g1, 20, 46, st.src === 'self' ? 'Self：Q、K、V ← 同一序列' : 'Cross：Q ← 动作序列', 'tag');
    T(g1, 20, 62, st.src === 'self' ? '（图文与动作拼成一条）' : 'K、V ← 图文序列', 'tag');
    frame(g2, 320, 260, '分数 → 权重 → 输出');
    const rows = [['分数 Q·K/√2', r.masked.map((v) => (v === -Infinity ? '−∞' : fmt(v, 4)))], ['权重 softmax', r.w.map((v) => fmt(v, 4))], ['V', ['0', '10']], ['贡献 w·V', r.contrib.map((v) => fmt(v, 4))]];
    rows.forEach(([name, vals], i) => {
      const y = 62 + i * 38;
      T(g2, 14, y + 5, name, 'lbl-s');
      vals.forEach((v, j) => {
        const x = 150 + j * 80;
        rect(g2, x, y - 13, 68, 26, { rx: 6, class: j === 1 && st.mask ? 'cell-bad' : i === 1 ? 'f-soft-act' : i === 2 ? 'f-soft-img' : 'cell' });
        T(g2, x + 34, y + 5, v, 'lbl-num', 'middle');
      });
    });
    // weight bars
    r.w.forEach((w, j) => rect(g2, 150 + j * 80, 100 + 13, 68 * w, 4, { class: 'f-act' }));
    rect(g2, 150, 208, 148, 34, { rx: 8, class: 'f-soft-acc' });
    T(g2, 14, 230, '输出 = 10·w2', 'lbl-s');
    T(g2, 224, 231, fmt(r.out, 8), 'lbl-num t-acc', 'middle');
    out.innerHTML = `<dl><dt>Q</dt><dd>√2(cos φ, sin φ) = (<b>${fmt(r.Q[0], 4)}</b>, <b>${fmt(r.Q[1], 4)}</b>)</dd>
      <dt>缩放分数</dt><dd>[cos φ, sin φ] = [<b>${fmt(r.scaled[0], 6)}</b>, <b>${st.mask ? '−∞（屏蔽）' : fmt(r.scaled[1], 6)}</b>]</dd>
      <dt>权重</dt><dd>[<b>${fmt(r.w[0], 8)}</b>, <b>${fmt(r.w[1], 8)}</b>]</dd>
      <dt>输出</dt><dd>10·w2 = <b>${fmt(r.out, 8)}</b>${st.mask ? '：第二位置被屏蔽，它的 V 再大也读不到。' : ''}</dd>
      <dt>来源</dt><dd>${st.src === 'self' ? 'Self-attention：Q、K、V 都由同一条序列投影得到。' : 'Cross-attention：Q 来自动作序列，K、V 来自图文序列。'}张量相同，数值相同。</dd></dl>`;
  }
  draw();
  redraws.push(draw);
}
function op2(el, o) { el.setAttribute('opacity', o); }

/* ================= I03 multimodal & average ================= */
export function initI03() {
  const lab = $('#I03'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i03-viz', lab), out = $('.i03-out', lab);
  const sp = $('.i03-p', lab), sa = $('.i03-a', lab);
  const op = sp.parentElement.querySelector('output'), oa = sa.parentElement.querySelector('output');
  const D = { p: 0.5, a: 0 };
  let st = { ...D };
  const preset = segmented($('.i03-preset', lab), (v) => { st.p = parseFloat(v); badge(true); draw(); });
  sp.addEventListener('input', () => { st.p = parseFloat(sp.value); preset.set(''); badge(true); draw(); });
  sa.addEventListener('input', () => { st.a = parseFloat(sa.value); badge(true); draw(); });
  $('.i03-opt', lab).addEventListener('click', () => { st.a = C.aStar(st.p); badge(true); draw(); });
  $('.i03-reset', lab).addEventListener('click', () => { st = { ...D }; preset.set('0.5'); badge(false); draw(); });
  function draw() {
    const { p, a } = st, as = C.aStar(p), La = C.sectionLoss(a, p), Ls = C.sectionLoss(as, p), hit = C.hitsSection(as);
    sp.value = p; sa.value = a; op.textContent = fmt(p, 2); oa.textContent = fmt(a, 3);
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 260 }, { w: 320, h: 260 }]);
    frame(g1, 320, 260, '俯视：示范与平均路径');
    const sx = lin(0, 6, 24, 296), sy = lin(-2.7, 2.7, 236, 40);
    s('line', { x1: sx(0), y1: sy(0), x2: sx(6), y2: sy(0), class: 'ln ln-mut ln-thin ln-dot' }, g1);
    s('circle', { cx: sx(3), cy: sy(0), r: sx(3.5) - sx(3), class: 'obst' }, g1);
    T(g1, sx(3.4), sy(0.4), '箱', 'tag'); // beside the obstacle, off the mean path
    const curve = (f) => { const pts = []; for (let i = 0; i <= 60; i++) { const ss = i / 60; pts.push([sx(6 * ss), sy(f(ss))]); } return polyD(pts); };
    s('path', { d: curve((ss) => C.demoY(ss, 1)), class: 'ln ln-tgt', 'stroke-width': 1 + 5 * (1 - p), opacity: 0.35 + 0.65 * (1 - p) }, g1);
    s('path', { d: curve((ss) => C.demoY(ss, -1)), class: 'ln ln-tgt', 'stroke-width': 1 + 5 * p, opacity: 0.35 + 0.65 * p }, g1);
    T(g1, sx(1.4), sy(2.2), `+y 示范 ${fmt(100 * (1 - p), 1)}%`, 'lbl-s t-tgt', 'middle');
    T(g1, sx(1.4), sy(-2.2) + 10, `−y 示范 ${fmt(100 * p, 1)}%`, 'lbl-s t-tgt', 'middle');
    s('path', { d: curve((ss) => C.avgY(ss, p)), class: 'ln ln-act ln-thick' }, g1);
    s('line', { x1: sx(3), y1: sy(2.6), x2: sx(3), y2: sy(-2.6), class: 'ln ln-mut ln-thin ln-dash' }, g1);
    T(g1, sx(3) + 4, 56, 'x=3 截面', 'tag');
    s('circle', { cx: sx(3), cy: sy(as), r: 6, class: 'f-act' }, g1);
    s('circle', { cx: sx(3), cy: sy(a), r: 7, class: 'hl-ring' }, g1);
    s('circle', { cx: sx(0), cy: sy(0), r: 5, class: 'f-mut' }, g1); T(g1, sx(0) + 2, sy(0) - 8, '起点', 'tag');
    diamond(g1, sx(6), sy(0), 6, 'f-tgt'); T(g1, sx(6) - 2, sy(0) - 10, '终点', 'tag', 'end');
    T(g1, 306, 24, hit ? 'a* 落在障碍截面内' : 'a* 不在障碍截面内', hit ? 'lbl-s t-err' : 'lbl-s t-tgt', 'end');
    frame(g2, 320, 260, 'x=3 截面的平方误差 L(a)');
    const px = lin(-3, 3, 40, 300), py = lin(0, 26, 226, 44);
    s('line', { x1: 40, y1: 226, x2: 300, y2: 226, class: 'axis' }, g2);
    s('line', { x1: 40, y1: 44, x2: 40, y2: 226, class: 'axis' }, g2);
    xTicks(g2, px, 226, [-3, -2, -1, 0, 1, 2, 3], (v) => fmt(v, 0));
    rect(g2, px(-0.5), 44, px(0.5) - px(-0.5), 182, { class: 'f-soft-err', opacity: 0.6 });
    T(g2, px(0), 60, '障碍', 'tag', 'middle'); T(g2, px(0), 74, '截面', 'tag', 'middle');
    const pts = []; for (let v = -3; v <= 3.0001; v += 0.05) pts.push([px(v), py(C.sectionLoss(v, p))]);
    s('path', { d: polyD(pts), class: 'ln ln-mut' }, g2);
    s('circle', { cx: px(as), cy: py(Ls), r: 6, class: 'f-act' }, g2);
    T(g2, px(as), py(Ls) - 10, `a*=${fmt(as, 3)}`, 'lbl-num t-act', 'middle');
    s('circle', { cx: px(a), cy: py(La), r: 7, class: 'hl-ring' }, g2);
    T(g2, 296, 40 + 14, `你的 a：L=${fmt(La, 4)}`, 'lbl-s', 'end');
    out.innerHTML = `<dl><dt>最优截面值</dt><dd>a* = 2 − 4p = <b>${fmt(as, 6)}</b>，最小损失 L(a*) = <b>${fmt(Ls, 6)}</b></dd>
      <dt>你的预测</dt><dd>a = <b>${fmt(a, 4)}</b>，L(a) = p(a+2)² + (1−p)(a−2)² = <b>${fmt(La, 6)}</b></dd>
      <dt>平均路径</dt><dd>y = (2 − 4p) sin(πs) = <b>${fmt(as, 4)}</b>·sin(πs)</dd>
      <dt>x=3 截面</dt><dd>${hit ? `<span class="bad">|a*| = ${fmt(Math.abs(as), 4)} ≤ 0.5：最优平均落在障碍截面内</span>` : `<span class="ok">|a*| = ${fmt(Math.abs(as), 4)} > 0.5：不在障碍截面内</span>`}<br><span class="small">这只是截面测试，不是完整路径的安全验证。</span></dd></dl>`;
  }
  draw();
  redraws.push(draw);
}

/* ================= I04 kinematics ================= */
export function initI04() {
  const lab = $('#I04'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i04-viz', lab), out = $('.i04-out', lab);
  const sv = $('.i04-v', lab), sw = $('.i04-w', lab);
  const ov = sv.parentElement.querySelector('output'), ow = sw.parentElement.querySelector('output');
  const playBtn = $('.i04-play', lab);
  const D = { v: 1, w: PI / 2, dt: 0.5 };
  let st = { ...D };
  // three separate state variables: playhead (fraction of the playback), physical time t, and no generation time here
  let playhead = 1, raf = 0, last = 0;
  const PLAY_SECONDS = 3; // wall-clock seconds to show T = 1 s of motion
  const dtSeg = segmented($('.i04-dt', lab), (v) => { st.dt = parseFloat(v); stop(); playhead = 1; badge(true); draw(); });
  const preset = segmented($('.i04-preset', lab), (v) => { if (v === 'w0') st.w = 0; else st.v = 0; stop(); playhead = 1; badge(true); draw(); });
  sv.addEventListener('input', () => { st.v = parseFloat(sv.value); preset.set(''); stop(); playhead = 1; badge(true); draw(); });
  sw.addEventListener('input', () => { st.w = (parseFloat(sw.value) * PI) / 180; preset.set(''); stop(); playhead = 1; badge(true); draw(); });
  $('.i04-reset', lab).addEventListener('click', () => { st = { ...D }; stop(); playhead = 1; dtSeg.set('0.5'); preset.set(''); badge(false); draw(); });
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; playBtn.textContent = '▶ 播放运动过程'; }
  playBtn.addEventListener('click', () => {
    if (raf) { stop(); draw(); return; }
    if (playhead >= 1) playhead = 0;
    playBtn.textContent = '❚❚ 暂停';
    last = 0;
    const tick = (now) => {
      const d = last ? (now - last) / 1000 : 0; last = now;
      playhead = Math.min(1, playhead + d / PLAY_SECONDS);
      draw();
      if (playhead < 1) raf = requestAnimationFrame(tick); else stop();
    };
    raf = requestAnimationFrame(tick);
  });
  const wTxt = (w) => {
    const k = (w / PI) * 180;
    if (Math.abs(k - 90) < 1e-9) return 'π/2';
    if (Math.abs(k + 90) < 1e-9) return '−π/2';
    if (Math.abs(k) < 1e-9) return '0';
    return fmt(w, 4);
  };
  function draw() {
    const { v, w, dt } = st, T1 = 1;
    sv.value = v; sw.value = Math.round((w * 180) / PI);
    ov.textContent = `${fmt(v, 2)} m/s`; ow.textContent = `${wTxt(w)} rad/s`;
    const pts = C.eulerPath(v, w, dt, T1), ex = C.exactState(v, w, T1), eu = pts[pts.length - 1];
    const t = playhead * T1; // physical time shown by the playback
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }]);
    frame(g1, 320, 300, '俯视：解析轨迹与 Euler');
    const sx = lin(-0.4, 2.2, 22, 298), sy = lin(-1.45, 1.45, 286, 40);
    const grid = s('g', { class: 'grid' }, g1);
    for (let x = 0; x <= 2; x += 0.5) s('line', { x1: sx(x), y1: 40, x2: sx(x), y2: 286 }, grid);
    for (let y = -1; y <= 1; y += 0.5) s('line', { x1: 22, y1: sy(y), x2: 298, y2: sy(y) }, grid);
    T(g1, sx(2), sy(0) + 14, '2 m', 'tag', 'middle'); T(g1, sx(0) + 4, sy(1) - 4, 'y=1 m', 'tag');
    const ref = []; for (let i = 0; i <= 80; i++) { const S = C.exactState(v, w, (i / 80) * t); ref.push([sx(S.x), sy(S.y)]); }
    const refFull = []; for (let i = 0; i <= 80; i++) { const S = C.exactState(v, w, i / 80); refFull.push([sx(S.x), sy(S.y)]); }
    s('path', { d: polyD(refFull), class: 'ln ln-tgt ln-thin', opacity: 0.3 }, g1);
    s('path', { d: polyD(ref), class: 'ln ln-tgt' }, g1);
    const eAt = C.eulerAt(pts, t);
    const ePts = pts.filter((q) => q.t <= t + 1e-9).map((q) => [sx(q.x), sy(q.y)]);
    ePts.push([sx(eAt.x), sy(eAt.y)]);
    s('path', { d: polyD(pts.map((q) => [sx(q.x), sy(q.y)])), class: 'ln ln-act ln-thin', opacity: 0.25 }, g1);
    s('path', { d: polyD(ePts), class: 'ln ln-act' }, g1);
    pts.forEach((q) => { if (q.t <= t + 1e-9 && pts.length <= 21) s('circle', { cx: sx(q.x), cy: sy(q.y), r: 3, class: 'f-act' }, g1); });
    const rE = robot(g1, 10, 'robot r-act'); rE.set(sx(eAt.x), sy(eAt.y), (-eAt.th * 180) / PI);
    const S = C.exactState(v, w, t);
    const rX = robot(g1, 10, 'robot r-tgt'); rX.set(sx(S.x), sy(S.y), (-S.th * 180) / PI);
    T(g1, 306, 46, `物理时间 t = ${fmt(t, 2)} s`, 'lbl-num', 'end');
    T(g1, 14, 46, '绿：解析　紫：Euler', 'tag');
    frame(g2, 320, 300, '终点误差 vs 步长（同一控制输入）');
    const dts = [1, 0.5, 0.1, 0.05];
    const errs = dts.map((d) => C.dist(C.eulerPath(v, w, d, T1).at(-1), ex));
    const mx = Math.max(0.05, ...errs);
    dts.forEach((d, i) => {
      const y = 60 + i * 44, wBar = (errs[i] / mx) * 150;
      T(g2, 14, y + 16, `Δt=${d}`, 'lbl-s');
      rect(g2, 80, y, Math.max(1, wBar), 22, { rx: 4, class: d === dt ? 'f-err' : 'f-soft-err' });
      T(g2, 86 + wBar, y + 16, `${fmt(errs[i], 4)} m`, 'lbl-num');
    });
    T(g2, 14, 252, `播放进度 ${fmt(playhead * 100, 0)}%（画面）`, 'lbl-s');
    T(g2, 14, 272, `物理时间 t = ${fmt(t, 3)} s / T = 1 s`, 'lbl-s');
    T(g2, 14, 290, '这里没有生成时间 τ', 'tag');
    out.innerHTML = `<dl><dt>Euler 终点</dt><dd>(<b>${fmt(eu.x, 8)}</b>, <b>${fmt(eu.y, 8)}</b>)，θ = ${fmt(eu.th, 6)} rad，共 ${pts.length - 1} 步</dd>
      <dt>解析终点</dt><dd>(<b>${fmt(ex.x, 8)}</b>, <b>${fmt(ex.y, 8)}</b>)，θ = ${fmt(ex.th, 6)} rad${Math.abs(w) < 1e-8 ? '（ω=0：直线分支）' : ''}</dd>
      <dt>端点误差</dt><dd><b>${fmt(C.dist(eu, ex), 8)}</b> m</dd>
      <dt>说明</dt><dd>${v === 0 ? '<span class="ok">v=0：机器人原地转动，位置不变，朝向转到 ' + fmt(w, 4) + ' rad。</span>' : Math.abs(w) < 1e-8 ? '<span class="ok">ω=0：Euler 与解析都走直线，误差为 0。</span>' : '每步先用旧 θ 平移，再更新 θ；步长越小越贴近圆弧。'}</dd></dl>`;
  }
  draw();
  redraws.push(draw);
}

/* ================= I05 flow matching ================= */
export function initI05() {
  const lab = $('#I05'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i05-viz', lab), out = $('.i05-out', lab);
  const sTau = $('.i05-tau', lab), oTau = sTau.parentElement.querySelector('output');
  const playBtn = $('.i05-play', lab);
  const D = { mode: 'sample', z: -1, N: 8, tau: 0.5 };
  let st = { ...D };
  let playhead = 1, raf = 0, last = 0; // playhead = playback progress, distinct from τ
  const PLAY_SECONDS = 4;
  const mode = segmented($('.i05-mode', lab), (v) => { st.mode = v; stop(); badge(true); draw(); });
  const zSeg = segmented($('.i05-z', lab), (v) => { st.z = parseFloat(v); stop(); playhead = 1; badge(true); draw(); });
  const nSeg = segmented($('.i05-n', lab), (v) => { st.N = parseInt(v, 10); stop(); playhead = 1; badge(true); draw(); });
  sTau.addEventListener('input', () => { st.tau = parseFloat(sTau.value); badge(true); draw(); });
  $('.i05-reset', lab).addEventListener('click', () => { st = { ...D }; stop(); playhead = 1; mode.set('sample'); zSeg.set('-1'); nSeg.set('8'); badge(false); draw(); });
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; playBtn.textContent = '▶ 播放这条路径'; }
  playBtn.addEventListener('click', () => {
    if (raf) { stop(); draw(); return; }
    if (playhead >= 1) playhead = 0;
    playBtn.textContent = '❚❚ 暂停'; last = 0;
    const tick = (now) => {
      const d = last ? (now - last) / 1000 : 0; last = now;
      playhead = Math.min(1, playhead + d / PLAY_SECONDS);
      draw();
      if (playhead < 1) raf = requestAnimationFrame(tick); else stop();
    };
    raf = requestAnimationFrame(tick);
  });
  const field = (g, sx, sy) => {
    const fg = s('g', { class: 'field' }, g);
    for (let ti = 0; ti < 10; ti++) {
      const tau = 0.05 + ti * 0.1;
      for (let xi = -3; xi <= 3; xi += 0.75) {
        const v = C.fmVelocity(xi, tau);
        const dx = v * 0.06, dtau = 0.06;
        const x1 = sx(xi), y1 = sy(tau), x2 = sx(xi + dx), y2 = sy(tau + dtau);
        const L = Math.hypot(x2 - x1, y2 - y1), k = Math.min(1, 16 / L);
        const ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k;
        s('line', { x1, y1, x2: ex, y2: ey }, fg);
        const ang = (Math.atan2(ey - y1, ex - x1) * 180) / PI;
        s('path', { d: 'M0 0 L-5 -2.6 L-5 2.6 Z', transform: `translate(${ex} ${ey}) rotate(${ang})` }, fg);
      }
    }
  };
  function draw() {
    $('.i05-train', lab).hidden = st.mode !== 'train';
    $('.i05-sample', lab).hidden = st.mode !== 'sample';
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 320 }, { w: 320, h: 320 }]);
    const sx = lin(-3.2, 3.2, 30, 300), sy = lin(0, 1, 270, 60);
    const axes = (g) => {
      s('line', { x1: 30, y1: 270, x2: 300, y2: 270, class: 'axis' }, g);
      xTicks(g, sx, 270, [-2, -1, 0, 1, 2], (v) => fmt(v, 0));
      s('line', { x1: 30, y1: 60, x2: 300, y2: 60, class: 'ln ln-mut ln-thin ln-dot' }, g);
      T(g, 26, 274, 'τ=0', 'tag', 'end'); T(g, 26, 64, 'τ=1', 'tag', 'end');
    };
    if (st.mode === 'train') {
      sTau.value = st.tau; oTau.textContent = fmt(st.tau, 2);
      const { x, u } = C.fmTrain(-1, 2, st.tau);
      frame(g1, 320, 320, '训练：已知 z 和 a', 'pn-train');
      axes(g1);
      s('line', { x1: sx(-1), y1: sy(0), x2: sx(2), y2: sy(1), class: 'ln ln-tgt ln-dash' }, g1);
      s('circle', { cx: sx(-1), cy: sy(0), r: 6, class: 'f-mut' }, g1); T(g1, sx(-1) - 9, sy(0) - 6, 'z=−1', 'lbl-s', 'end');
      diamond(g1, sx(2), sy(1), 8, 'f-tgt'); T(g1, sx(2), sy(1) - 12, 'a=2', 'lbl-s t-tgt', 'middle');
      s('circle', { cx: sx(x), cy: sy(st.tau), r: 7, class: 'f-act' }, g1);
      const ar = arrow(g1, sx(x), sy(st.tau), sx(x + u * 0.25), sy(st.tau + 0.25), 'arrow a-tgt'); drawArrow(ar, 1);
      T(g1, sx(x) + 12, sy(st.tau) + 18, `xτ=${fmt(x, 4)}`, 'lbl-num t-act');
      T(g1, 306, 24, '监督 u=a−z=3（常量）', 'lbl-s t-tgt', 'end');
      frame(g2, 320, 320, '这条直线只属于这一对样本');
      T(g2, 14, 60, `τ = ${fmt(st.tau, 4)}`, 'lbl-num');
      T(g2, 14, 86, `xτ = (1−τ)(−1) + τ·2 = ${fmt(x, 6)}`, 'lbl-num');
      T(g2, 14, 112, `目标速度 u = ${fmt(u, 6)}`, 'lbl-num t-tgt');
      T(g2, 14, 150, '训练时知道 a，所以能直接算出 u。', 'lbl-s');
      T(g2, 14, 172, '其他配对也会穿过 x=0.5 附近，', 'lbl-s');
      T(g2, 14, 194, '速度各不相同；网络学的是它们', 'lbl-s');
      T(g2, 14, 216, '在 (xτ, τ) 处的条件平均。', 'lbl-s');
      T(g2, 14, 254, '推理时没有 a：切到“采样”看看。', 'lbl-s t-act');
      out.innerHTML = `<dl><dt>插值点</dt><dd>x<sub>τ</sub> = −1 + 3τ = <b>${fmt(x, 6)}</b></dd><dt>监督速度</dt><dd>u = a − z = <b>${fmt(u, 6)}</b>（与 τ 无关）</dd>
        <dt>注意</dt><dd>这是固定配对的训练监督，不是整个数据分布上的推理速度场。</dd></dl>`;
      return;
    }
    const states = C.fmSample(st.z, st.N), ref = C.fmSample(st.z, C.FM_REF);
    const end = states[states.length - 1].x, refEnd = ref[ref.length - 1].x;
    frame(g1, 320, 320, `采样：只知道噪声 z=${fmt(st.z, 1)}`, 'pn-sample');
    // densities
    const dg = []; for (let x = -3.2; x <= 3.2001; x += 0.05) dg.push([sx(x), 56 - C.targetDensity(x) * 22]);
    s('path', { d: polyD(dg), class: 'ln ln-tgt ln-thin' }, g1);
    T(g1, 300, 40, '目标分布', 'tag t-tgt', 'end');
    const ng = []; for (let x = -3.2; x <= 3.2001; x += 0.05) ng.push([sx(x), 300 - C.gauss(x, 0, 1) * 40]);
    s('path', { d: polyD(ng), class: 'ln ln-mut ln-thin' }, g1);
    T(g1, 300, 314, '噪声 N(0,1)', 'tag', 'end');
    field(g1, sx, sy);
    s('line', { x1: 30, y1: 270, x2: 300, y2: 270, class: 'axis' }, g1);
    T(g1, 26, 274, 'τ=0', 'tag', 'end'); T(g1, 26, 64, 'τ=1', 'tag', 'end');
    s('path', { d: polyD(ref.map((q) => [sx(q.x), sy(q.tau)])), class: 'ln ln-mut ln-dash ln-thin' }, g1);
    s('path', { d: polyD(states.map((q) => [sx(q.x), sy(q.tau)])), class: 'ln ln-act' }, g1);
    states.forEach((q) => { if (st.N <= 32) s('circle', { cx: sx(q.x), cy: sy(q.tau), r: st.N > 8 ? 2 : 3.5, class: 'f-act' }, g1); });
    // particle: interpolate position between computed states by playhead (τ shown is the last completed step)
    const f = playhead * st.N, k = Math.min(st.N - 1, Math.floor(f)), r = playhead >= 1 ? 1 : f - k;
    const a = states[k], b = states[k + 1];
    const px = a.x + (b.x - a.x) * r, ptau = a.tau + (b.tau - a.tau) * r;
    s('circle', { cx: sx(px), cy: sy(ptau), r: 7, class: 'hl-ring' }, g1);
    const stepDone = playhead >= 1 ? st.N : Math.floor(f);
    frame(g2, 320, 320, '终点：不同步数对比');
    const ex = lin(-2.6, 0.6, 30, 300);
    const rows = [...C.FM_STEPS, C.FM_REF];
    rows.forEach((N, i) => {
      const y = 62 + i * 34, e = C.fmSample(st.z, N).at(-1).x;
      T(g2, 14, y + 5, N === C.FM_REF ? '256（参考）' : `N=${N}`, N === st.N ? 'lbl-b t-act' : 'lbl-s');
      s('line', { x1: 110, y1: y, x2: 300, y2: y, class: 'ln ln-mut ln-thin ln-dot' }, g2);
      const cx = 110 + ((clamp(e, -2.6, 2.6) + 2.6) / 5.2) * 190;
      if (N === C.FM_REF) diamond(g2, cx, y, 6, 'f-mut'); else s('circle', { cx, cy: y, r: N === st.N ? 7 : 5, class: N === st.N ? 'f-act' : 'f-soft-act' }, g2);
      T(g2, 300, y - 8, fmt(e, 6), 'lbl-num', 'end');
    });
    void ex;
    T(g2, 14, 246, `播放进度 ${fmt(playhead * 100, 0)}%（画面）`, 'lbl-s');
    T(g2, 14, 268, `生成时间 τ = ${fmt(states[stepDone].tau, 4)}（第 ${stepDone}/${st.N} 步）`, 'lbl-s t-act');
    T(g2, 14, 290, '物理时间 t：不在这里（见 C04）', 'tag');
    out.innerHTML = `<dl><dt>N=${st.N} 终点</dt><dd><b>${fmt(end, 9)}</b></dd>
      <dt>256 步参考</dt><dd><b>${fmt(refEnd, 9)}</b>（更细数值参考，不是精确真解）</dd>
      <dt>与参考之差</dt><dd>${fmt(end - refEnd, 9)}</dd>
      <dt>说明</dt><dd>${st.z === 0 ? '<span class="unk">z=0 位于对称中心：两峰的拉力抵消，路径停在 0。这是对称特例，界面不强行把它分配到某个峰。</span>' : st.N === 1 ? '<span class="bad">N=1 只用 τ=0 处的速度走一大步，这不是一步蒸馏模型的结果（见 C06）。</span>' : '步数越多越接近参考线；这是数值积分误差的变化。'}</dd></dl>`;
  }
  draw();
  redraws.push(draw);
}

/* ================= I06 KL ================= */
export function initI06() {
  const lab = $('#I06'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i06-viz', lab), out = $('.i06-out', lab);
  const D = { q: 'A', dir: 'F', allow: 'AB' };
  let st = { ...D };
  const qs = segmented($('.i06-q', lab), (v) => { st.q = v; badge(true); draw(); });
  const ds = segmented($('.i06-dir', lab), (v) => { st.dir = v; badge(true); draw(); });
  const as = segmented($('.i06-allow', lab), (v) => { st.allow = v; badge(true); draw(); });
  $('.i06-reset', lab).addEventListener('click', () => { st = { ...D }; qs.set('A'); ds.set('F'); as.set('AB'); badge(false); draw(); });
  const BINS = ['左峰', '中间谷', '右峰'];
  function draw() {
    const P = C.KL_P, Q = C.KL_Q[st.q];
    const res = st.dir === 'F' ? C.forwardKL(P, Q) : C.reverseKL(P, Q);
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 250 }, { w: 320, h: 250 }]);
    frame(g1, 320, 250, `分布：目标 p 与候选 q${st.q}`);
    const py = lin(0, 1, 210, 50);
    s('line', { x1: 20, y1: 210, x2: 300, y2: 210, class: 'axis' }, g1);
    BINS.forEach((b, i) => {
      const cx = 65 + i * 95;
      rect(g1, cx - 34, py(P[i]), 30, 210 - py(P[i]), { class: 'f-tgt' });
      rect(g1, cx + 4, py(Q[i]), 30, 210 - py(Q[i]), { class: 'f-act' });
      T(g1, cx - 19, py(P[i]) - 5, fmt(P[i], 2), 'tag', 'middle');
      T(g1, cx + 19, py(Q[i]) - 5, fmt(Q[i], 2), 'tag', 'middle');
      T(g1, cx, 230, b, 'lbl-s', 'middle');
    });
    T(g1, 306, 24, '绿 p　紫 q', 'tag', 'end');
    frame(g2, 320, 250, st.dir === 'F' ? 'Forward 逐项 p·ln(p/q)' : 'Reverse 逐项 q·ln(q/p)');
    const mx = 1.4, zy = 140, sc = 70 / mx;
    s('line', { x1: 20, y1: zy, x2: 300, y2: zy, class: 'axis' }, g2);
    res.terms.forEach((v, i) => {
      const cx = 65 + i * 95, hh = Math.min(70, Math.abs(v) * sc);
      rect(g2, cx - 22, v >= 0 ? zy - hh : zy, 44, Math.max(1, hh), { class: v >= 0 ? 'f-soft-act' : 'f-soft-err' });
      T(g2, cx, v >= 0 ? zy - hh - 6 : zy + hh + 16, fmt(v, 6), 'lbl-num', 'middle');
      T(g2, cx, 232, BINS[i], 'lbl-s', 'middle');
    });
    T(g2, 14, 48, `总和 ${fmt(res.total, 9)} nats`, 'lbl-num t-acc'); // below the title, above the tallest bar
    const allowed = st.allow === 'AB' ? ['A', 'B'] : ['A', 'B', 'C'];
    const bF = C.bestCandidate('F', allowed), bR = C.bestCandidate('R', allowed);
    const rowsH = ['A', 'B', 'C'].map((k) => {
      const f = C.forwardKL(P, C.KL_Q[k]).total, r = C.reverseKL(P, C.KL_Q[k]).total;
      const dis = !allowed.includes(k);
      return `<tr class="${k === st.q ? 'is-sel' : ''}"><th>q${k}${dis ? ' <span class="small">（不允许）</span>' : ''}</th><td class="num">${fmt(f, 9)}${bF.k === k ? '&nbsp;★' : ''}</td><td class="num">${fmt(r, 9)}${bR.k === k ? '&nbsp;★' : ''}</td></tr>`;
    }).join('');
    out.innerHTML = `<p>当前：q${st.q}，${st.dir === 'F' ? 'Forward D(p‖q)' : 'Reverse D(q‖p)'} = <b>${fmt(res.total, 9)}</b> nats；逐项 [${res.terms.map((v) => fmt(v, 6)).join(', ')}]${res.terms.some((v) => v < 0) ? '，<span class="bad">含负项，未裁剪</span>' : ''}。</p>
      <div class="table-wrap"><table class="data"><thead><tr><th>候选</th><th class="num">Forward</th><th class="num">Reverse</th></tr></thead><tbody>${rowsH}</tbody></table></div>
      <p>${st.allow === 'AB' ? `只允许 A/B 时：Forward 选 <b>q${bF.k}</b>（不愿漏掉任何一个峰），Reverse 选 <b>q${bR.k}</b>（不愿在 p 很少出现的中间谷放概率）。两个方向的偏好不同。` : `允许精确匹配 C 时：两个方向都选 <b>q${bF.k}</b>，KL 都为 0。倾向取决于候选族与约束。`}</p>`;
  }
  draw();
  redraws.push(draw);
}

/* ================= I07 group advantage & clipping ================= */
export function initI07() {
  const lab = $('#I07'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i07-viz', lab), out = $('.i07-out', lab);
  const box = $('.i07-rewards', lab), sr = $('.i07-rho', lab), or = sr.parentElement.querySelector('output');
  const D = { r: [0, 0, 1, 1], pick: 2, rho: 1 };
  let st = { ...D, r: D.r.slice() };
  const sels = [0, 1, 2, 3].map((i) => {
    const lbl = h(`<label>回答 ${i + 1} 的奖励 <select aria-label="回答 ${i + 1} 的奖励">${[0, 0.5, 1, 1.5, 2].map((v) => `<option value="${v}">${v}</option>`).join('')}</select></label>`);
    box.appendChild(lbl);
    const sel = $('select', lbl);
    sel.addEventListener('change', () => { st.r[i] = parseFloat(sel.value); preset.set(''); badge(true); draw(); });
    return sel;
  });
  const pick = segmented($('.i07-pick', lab), (v) => { st.pick = parseInt(v, 10); badge(true); draw(); });
  const preset = segmented($('.i07-preset', lab), (v) => {
    if (v === 'same') st.r = [1, 1, 1, 1];
    else { st.r = [0, 0, 1, 1]; st.pick = 0; st.rho = 1.5; pick.set('0'); }
    badge(true); draw();
  });
  sr.addEventListener('input', () => { st.rho = parseFloat(sr.value); badge(true); draw(); });
  $('.i07-reset', lab).addEventListener('click', () => { st = { ...D, r: D.r.slice() }; pick.set('2'); preset.set(''); badge(false); draw(); });
  function draw() {
    const g = C.groupAdvantages(st.r);
    const A = g.A[st.pick], sur = C.surrogate(st.rho, A);
    sels.forEach((sel, i) => { sel.value = String(st.r[i]); });
    sr.value = st.rho; or.textContent = fmt(st.rho, 2);
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 260 }, { w: 320, h: 260 }]);
    frame(g1, 320, 260, '同题四个回答：奖励 → 优势');
    const ry = lin(0, 2, 200, 70);
    s('line', { x1: 40, y1: 200, x2: 40, y2: 70, class: 'axis' }, g1);
    [0, 1, 2].forEach((v) => T(g1, 34, ry(v) + 4, String(v), 'tag', 'end'));
    rect(g1, 44, ry(g.mean + g.std), 260, Math.max(0, ry(g.mean - g.std) - ry(g.mean + g.std)), { class: 'f-soft-mut', opacity: 0.5 });
    s('line', { x1: 44, y1: ry(g.mean), x2: 304, y2: ry(g.mean), class: 'ln ln-mut ln-dash' }, g1);
    T(g1, 304, ry(g.mean) - 5, `均值 ${fmt(g.mean, 4)}`, 'tag', 'end');
    st.r.forEach((v, i) => {
      const x = 80 + i * 62;
      s('circle', { cx: x, cy: ry(v), r: i === st.pick ? 9 : 7, class: g.A[i] > 0 ? 'f-tgt' : g.A[i] < 0 ? 'f-err' : 'f-mut' }, g1);
      if (i === st.pick) s('circle', { cx: x, cy: ry(v), r: 13, class: 'hl-ring' }, g1);
      T(g1, x, 226, `回答${i + 1}`, 'lbl-s', 'middle');
      T(g1, x, 246, `A=${fmt(g.A[i], 3)}`, 'lbl-num ' + (g.A[i] > 0 ? 't-tgt' : g.A[i] < 0 ? 't-err' : 't-mut'), 'middle');
    });
    T(g1, 16, 50, `std = ${fmt(g.std, 4)}（总体，÷4）`, 'tag');
    frame(g2, 320, 260, `回答${st.pick + 1}：s = min(ρA, clip(ρ)A)`);
    const px = lin(0.5, 1.5, 40, 300), lo = Math.min(-1.8, A * 1.6 - 0.2), hi = Math.max(1.8, A * 1.6 + 0.2), py = lin(lo, hi, 220, 50);
    rect(g2, px(0.8), 50, px(1.2) - px(0.8), 170, { class: 'clipband' });
    T(g2, px(1), 64, 'clip 区间 [0.8, 1.2]', 'tag', 'middle');
    s('line', { x1: 40, y1: py(0), x2: 300, y2: py(0), class: 'axis' }, g2);
    xTicks(g2, px, 220, [0.5, 0.8, 1, 1.2, 1.5]);
    const line = (f, cls) => { const pts = []; for (let r = 0.5; r <= 1.5001; r += 0.01) pts.push([px(r), py(f(r))]); s('path', { d: polyD(pts), class: cls }, g2); };
    line((r) => r * A, 'ln ln-mut ln-thin ln-dash');
    line((r) => C.clip(r, 0.8, 1.2) * A, 'ln ln-mut ln-thin ln-dot');
    line((r) => C.surrogate(r, A).s, 'ln ' + (A > 0 ? 'ln-tgt' : A < 0 ? 'ln-err' : 'ln-mut') + ' ln-thick');
    s('circle', { cx: px(st.rho), cy: py(sur.s), r: 7, class: 'f-act' }, g2);
    T(g2, 306, 24, `s = ${fmt(sur.s, 6)}`, 'lbl-num t-acc', 'end');
    out.innerHTML = `<dl><dt>组统计</dt><dd>mean = <b>${fmt(g.mean, 6)}</b>，std = <b>${fmt(g.std, 6)}</b></dd>
      <dt>优势 A</dt><dd>[${g.A.map((v) => `<b>${fmt(v, 6)}</b>`).join(', ')}]${g.flat ? '<br><span class="unk">std < 1e−12：本组没有相对优势信号，A 全为 0。这不代表其他组或正则项（如参考 KL）也没有梯度。</span>' : ''}</dd>
      <dt>两条分支</dt><dd>ρA = ${fmt(sur.unclipped, 6)}，clip(ρ, 0.8, 1.2)·A = ${fmt(sur.clipped, 6)}</dd>
      <dt>surrogate 单项</dt><dd>s = min(…) = <b>${fmt(sur.s, 6)}</b>${A > 0 && st.rho > 1.2 ? '：正优势在 ρ>1.2 后被压平，不再鼓励继续增大概率。' : A < 0 && st.rho > 1.2 ? '：负优势时 min 取未截断的 ρA，较大的 ρ 照样受到完整惩罚，clipping 不是无条件截断。' : ''}</dd></dl>`;
  }
  draw();
  redraws.push(draw);
}

/* ================= Optional prefix cache ================= */
export function initCacheLab() {
  const lab = $('#cache-lab'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i08-viz', lab), out = $('.i08-out', lab), log = $('.i08-log', lab);
  const leak = $('.i08-leak', lab), rebuildBtn = $('.i08-rebuild', lab);
  const D = { N: 4, leak: false, cache: 'valid', obs: 1 };
  let st = { ...D }, events = [];
  const nSeg = segmented($('.i08-n', lab), (v) => { st.N = parseInt(v, 10); badge(true); draw(); });
  const addEv = (t) => { events.push(t); if (events.length > 6) events.shift(); };
  leak.addEventListener('change', () => { st.leak = leak.checked; addEv(st.leak ? '打开“前缀读取动作”：前缀依赖每次迭代都变的动作，缓存不适用。' : '关闭“前缀读取动作”：前缀不再依赖动作，缓存条件重新成立。'); badge(true); draw(); });
  $('.i08-obs', lab).addEventListener('click', () => { st.obs++; st.cache = 'invalid'; addEv(`更换观察：相机画面 #${st.obs} 与旧缓存不符，两层前缀 K/V 全部失效。`); badge(true); draw(); });
  rebuildBtn.addEventListener('click', () => { if (st.cache !== 'invalid') return; st.cache = 'rebuilt'; addEv(`重建：两层各重新计算 ${C.CACHE.P} 个前缀位置，缓存与画面 #${st.obs} 一致，重建完成。`); badge(true); draw(); });
  $('.i08-reset', lab).addEventListener('click', () => { st = { ...D }; events = []; leak.checked = false; nSeg.set('4'); badge(false); draw(); });
  function draw() {
    const c = C.cacheCounts(st.N, st.leak);
    const status = st.leak ? 'na' : st.cache;
    rebuildBtn.disabled = st.cache !== 'invalid';
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 260 }, { w: 320, h: 260 }]);
    const stTxt = { valid: '缓存有效', invalid: '缓存失效：需重建', rebuilt: '重建完成：缓存有效', na: '缓存不适用' }[status];
    frame(g1, 320, 260, `前缀 K/V（画面 #${st.obs}）`);
    T(g1, 306, 24, stTxt, 'lbl-s ' + (status === 'invalid' ? 't-err' : status === 'na' ? 't-mut' : 't-tgt'), 'end');
    for (let L = 0; L < 2; L++) {
      const y = 150 - L * 62;
      T(g1, 14, y + 18, `层${L + 1}`, 'lbl-s');
      for (let i = 0; i < 6; i++) rect(g1, 54 + i * 32, y, 28, 26, { rx: 4, class: status === 'invalid' ? 'cell-bad' : status === 'na' ? 'cell-new' : 'cell-valid' });
      for (let j = 0; j < 2; j++) rect(g1, 254 + j * 30, y, 26, 26, { rx: 4, class: 'cell-new' });
    }
    for (let i = 0; i < 6; i++) { rect(g1, 54 + i * 32, 210, 28, 22, { rx: 4, class: i < 4 ? 'f-img' : 'f-lang' }); }
    for (let j = 0; j < 2; j++) s('circle', { cx: 267 + j * 30, cy: 221, r: 9, class: 'f-act' }, g1);
    T(g1, 54, 250, '前缀：4 图像块 + 2 词块（示意）', 'tag');
    T(g1, 306, 250, '动作 ×2', 'tag', 'end');
    T(g1, 54, 70, status === 'na' ? '紫＝每次迭代都要重算' : '绿＝算一次、反复读取', 'tag');
    frame(g2, 320, 260, `每层重算的位置数（N=${st.N}）`);
    const mx = 64, bw = (v) => (v / mx) * 200;
    [[c.none, '无缓存 N(P+H)', 'f-soft-mut'], [c.cached, st.leak ? '有缓存（不适用）' : '有缓存 P+NH', st.leak ? 'f-soft-mut' : 'f-soft-tgt']].forEach(([v, name, cls], i) => {
      const y = 70 + i * 70;
      T(g2, 14, y - 6, name, 'lbl-s');
      rect(g2, 14, y, Math.max(2, bw(v)), 28, { rx: 4, class: cls });
      T(g2, 20 + bw(v), y + 19, String(v), 'lbl-num');
    });
    T(g2, 14, 222, '教学简化：不是 FLOPs、GPU 时间或加速比', 'tag');
    T(g2, 14, 242, status === 'invalid' ? `先重建：额外 ${C.CACHE.P} 个前缀位置/层` : ' ', 'tag t-err');
    out.innerHTML = `<dl><dt>无缓存</dt><dd>N(P+H) = ${st.N}×(6+2) = <b>${c.none}</b></dd>
      <dt>有效缓存</dt><dd>${st.leak ? `<span class="unk">不适用：前缀会读取每次都变的动作，它的 K/V 也每次都变，计数回到 <b>${c.cached}</b>。</span>` : `P + NH = 6 + ${st.N}×2 = <b>${c.cached}</b>`}</dd>
      <dt>缓存状态</dt><dd>${status === 'invalid' ? '<span class="bad">失效：观察已改变，旧 K/V 不能再用，点“重建前缀缓存”。</span>' : status === 'rebuilt' ? '<span class="ok">重建完成，恢复有效。</span>' : status === 'na' ? '<span class="unk">不适用。</span>' : '<span class="ok">有效。</span>'}</dd>
      <dt>动作部分</dt><dd>动作 K/V 每次迭代都重算，不能沿用旧缓存；新动作的 Q 仍要读取前缀 K/V。</dd></dl>`;
    log.innerHTML = events.map((e) => `<li>${e}</li>`).join('') || '<li>尚无事件。试试“更换观察”，再“重建前缀缓存”。</li>';
  }
  draw();
  redraws.push(draw);
}

/* ================= I09 representation sufficiency ================= */
export function initI09() {
  const lab = $('#I09'); if (!lab) return;
  const badge = modeBadge(lab);
  const svg = $('.i09-viz', lab), out = $('.i09-out', lab);
  const sk = $('.i09-k', lab), ok = sk.parentElement.querySelector('output'), rev = $('.i09-reveal', lab);
  const D = { scene: 'A', rep: 'full', act: 'r', k: 2, reveal: false };
  let st = { ...D };
  const sc = segmented($('.i09-scene', lab), (v) => { st.scene = v; badge(true); draw(); });
  const rp = segmented($('.i09-rep', lab), (v) => { st.rep = v; badge(true); draw(); });
  const ac = segmented($('.i09-act', lab), (v) => { st.act = v; badge(true); draw(); });
  sk.addEventListener('input', () => { st.k = parseInt(sk.value, 10); badge(true); draw(); });
  rev.addEventListener('change', () => { st.reveal = rev.checked; badge(true); draw(); });
  $('.i09-reset', lab).addEventListener('click', () => { st = { ...D }; sc.set('A'); rp.set('full'); ac.set('r'); rev.checked = false; badge(false); draw(); });
  function scene(g, title, obst, nodes, showObst, unknown, cls) {
    frame(g, 320, 260, title, cls);
    const sx = lin(-0.5, 4.5, 30, 290), sy = lin(-0.6, 4.2, 236, 44);
    const grid = s('g', { class: 'grid' }, g);
    for (let x = 0; x <= 4; x++) s('line', { x1: sx(x), y1: sy(-0.5), x2: sx(x), y2: sy(4.1) }, grid);
    for (let y = 0; y <= 4; y++) s('line', { x1: sx(-0.4), y1: sy(y), x2: sx(4.4), y2: sy(y) }, grid);
    if (showObst) { rect(g, sx(obst.ox) - 14, sy(obst.oy) - 14, 28, 28, { rx: 3, class: 'obst' }); T(g, sx(obst.ox), sy(obst.oy) + 4, '箱', 'tag', 'middle'); }
    if (unknown) T(g, 160, 66, '障碍位置：表示里没有', 'lbl-s t-mut', 'middle');
    const pts = [[sx(0), sy(0)], ...nodes.map((n) => [sx(n.x), sy(n.y)])];
    s('path', { d: polyD(pts), class: 'ln ln-act ln-dash' }, g);
    nodes.forEach((n) => {
      s('circle', { cx: sx(n.x), cy: sy(n.y), r: 5, class: 'f-act' }, g);
      if (showObst && n.hit) { s('line', { x1: sx(n.x) - 9, y1: sy(n.y) - 9, x2: sx(n.x) + 9, y2: sy(n.y) + 9, class: 'xmark' }, g); s('line', { x1: sx(n.x) - 9, y1: sy(n.y) + 9, x2: sx(n.x) + 9, y2: sy(n.y) - 9, class: 'xmark' }, g); }
    });
    const rb = robot(g, 10, 'robot r-act'); const last = nodes[nodes.length - 1];
    rb.set(sx(last.x), sy(last.y), st.act === 'r' ? 0 : -90);
    const r0 = robot(g, 9, 'robot r-ghost'); r0.set(sx(0), sy(0), 0);
    return { sx, sy };
  }
  function draw() {
    sk.value = st.k; ok.textContent = String(st.k);
    const a = st.act === 'r' ? [1, 0] : [0, 1];
    const pr = C.predict(st.scene, st.rep, a, st.k);
    const roll = C.rollout(st.scene, a, st.k);
    const obst = C.SCENES[st.scene];
    const [g1, g2] = vizPanels(svg, [{ w: 320, h: 260 }, { w: 320, h: 260 }]);
    scene(g1, '预测器能看到的', obst, roll.nodes, st.rep === 'full', st.rep === 'pos', 'pn-sample');
    const feat = pr.features.map((v) => fmt(v, 2));
    T(g1, 306, 24, `[${feat.join(', ')}]`, 'lbl-num t-act', 'end');
    const colTxt = pr.collision === 'unknown' ? '碰撞：信息不足' : pr.collision.hit ? `碰撞：第 ${pr.collision.step} 步命中` : '碰撞：无命中';
    T(g1, 14, 252, `位置 (${pr.end.x}, ${pr.end.y}) · ${colTxt}`, 'lbl-s ' + (pr.collision === 'unknown' ? 't-mut' : pr.collision.hit ? 't-err' : 't-tgt'));
    if (st.reveal) {
      scene(g2, `真实场景 ${st.scene}（预测器看不到）`, obst, roll.nodes, true, false, 'pn-train');
      T(g2, 14, 252, `真实结果：${roll.firstHit ? `第 ${roll.firstHit} 步与障碍重合` : '没有与障碍重合'}`, 'lbl-s ' + (roll.firstHit ? 't-err' : 't-tgt'));
    } else {
      frame(g2, 320, 260, '真实场景（已遮住）');
      rect(g2, 20, 44, 280, 190, { rx: 8, class: 'f-soft-mut' });
      T(g2, 160, 136, '勾选“揭示真实场景结果”查看', 'lbl-s', 'middle');
      T(g2, 160, 158, '真实结果不会提供给预测器', 'tag', 'middle');
    }
    out.innerHTML = `<dl><dt>表示</dt><dd>${st.rep === 'full' ? `完整 [x, y, ox, oy] = [${feat.join(', ')}]，<b>4</b> 个标量` : `位置 [x, y] = [${feat.join(', ')}]，<b>2</b> 个标量；场景 A 与 B 的表示完全相同`}</dd>
      <dt>预测位置</dt><dd>r<sub>next</sub> = r + a，${st.k} 步后 = (<b>${pr.end.x}</b>, <b>${pr.end.y}</b>)${st.rep === 'pos' ? ' <span class="ok">位置仍可计算</span>' : ''}</dd>
      <dt>预测碰撞</dt><dd>${pr.collision === 'unknown' ? '<span class="unk">信息不足：表示里没有障碍位置，预测器无法判断</span>' : pr.collision.hit ? `<span class="bad">第 ${pr.collision.step} 步节点距障碍中心 ≤ 0.25 m</span>` : '<span class="ok">各节点距障碍中心都 > 0.25 m</span>'}</dd>
      <dt>元素计数</dt><dd>完整 4 个、位置 2 个；作为对比，一张 64×64 RGB 图是 ${C.RGB_ELEMS.toLocaleString('en-US')} 个通道值。只是元素数，不是实测压缩率。</dd></dl>`;
  }
  draw();
  redraws.push(draw);
}

/* ================= closing exercise ================= */
export function initFinal() {
  const lab = $('#final'); if (!lab) return;
  const boxes = $$('input[type=checkbox]', lab), outEl = $('.final-out', lab), retry = $('.final-retry', lab);
  const NEED = ['C01', 'C02', 'C03', 'C04', 'C05', 'C08'];
  $('.final-go', lab).addEventListener('click', () => {
    const got = boxes.filter((b) => b.checked).map((b) => b.value);
    const miss = NEED.filter((x) => !got.includes(x)), extra = got.filter((x) => !NEED.includes(x));
    const ok = !miss.length && !extra.length;
    outEl.innerHTML = `<p class="quiz-verdict">${ok ? '✓ 正好是最小集合。' : '✗ 还差一点。'}</p>
      ${miss.length ? `<p>漏选：${miss.join('、')}。</p>` : ''}${extra.length ? `<p>多选：${extra.join('、')}${extra.includes('C06') ? '（C06 可以选择性地加入，用来加速采样，但不是必须）' : ''}。</p>` : ''}
      <p><strong>答案与原因：</strong>最小解释需要 C01、C02、C03、C04、C05、C08；可以选择增加 C06 加速。C07 的奖励训练和 C09 的世界模型都不是逻辑上必须加入的模块——题目说了只用示范学习，也没有要求预测后果。这道题检验知识图是否被读成了强制组件清单。</p>`;
    outEl.hidden = false; retry.hidden = false;
    outEl.focus({ preventScroll: true });
  });
  retry.addEventListener('click', () => { boxes.forEach((b) => { b.checked = false; }); outEl.hidden = true; retry.hidden = true; boxes[0].focus(); });
}
