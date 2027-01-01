// Labs I01–I09, quizzes, glossary, table of contents and the concept map.
// All maths runs at full precision; only the displayed numbers are rounded (fmt / pct).
import { s, set, fmt, pct, rect, T, hatches, arrow, drawArrow } from './engine.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };

/** Segmented buttons: one pressed at a time. Calls cb(value) on change and once at start. */
function segmented(group, cb) {
  const btns = $$('button', group);
  const pick = (b, fire = true) => {
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (fire) cb(b.dataset.v, b);
  };
  btns.forEach((b) => b.addEventListener('click', () => pick(b)));
  const init = btns.find((b) => b.getAttribute('aria-pressed') === 'true');
  if (init) pick(init);
  return { pick: (v) => { const b = btns.find((x) => x.dataset.v === v); if (b) pick(b); } };
}

/* ---------- quizzes ---------- */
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

/* ---------- glossary search and back links ---------- */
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
  $$('a.term').forEach((a) => a.addEventListener('click', () => {
    from = a;
    const row = document.getElementById(a.getAttribute('href').slice(1));
    if (!row) return;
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

/* ---------- TOC active state ---------- */
export function initToc() {
  const links = $$('.kb-toc a');
  const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const d = $('.kb-toc-d');
  const mq = window.matchMedia('(min-width: 1320px)');
  const sync = () => { if (d) d.open = mq.matches; };
  sync();
  if (mq.addEventListener) mq.addEventListener('change', sync);
  if (!('IntersectionObserver' in window) || !targets.length) return;
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
    });
    const on = $('.kb-toc a[aria-current]');
    if (on) $('.kb-toc').scrollTop = on.offsetTop - window.innerHeight / 3;
  }, { rootMargin: '-15% 0px -75% 0px' });
  targets.forEach((t) => io.observe(t));
}

/* ---------- concept map ---------- */
const NODES = {
  C01: 'Goodput 与计量口径', C02: 'Scheduling 凑齐资源', C03: 'Runtime 保留进展', C04: 'Checkpoint 取舍',
  C05: 'Program 程序更快', C06: '联合诊断与取舍', C07: 'Pollux 对照', C08: '其他指标地图', C09: '时间 成本 能耗',
};
const FULL = {
  C01: 'Goodput 与共同计量口径', C02: 'Scheduling：先有全部资源', C03: 'Runtime：保留有效进展', C04: 'Checkpoint：保存与重做的平衡',
  C05: 'Program：加速实际程序', C06: '联合诊断与优化取舍', C07: 'Pollux：吞吐乘统计效率', C08: '指标地图：MFU、HFU 与其他计量', C09: '相同目标下的时间、成本和能耗',
};
// [from, to, kind, bend]   kind: pre = 前置, cmp = 对比
const EDGES = [
  ['C01', 'C02', 'pre', 0], ['C01', 'C03', 'pre', 0], ['C01', 'C05', 'pre', 0],
  ['C03', 'C04', 'pre', 0],
  ['C02', 'C06', 'pre', 0], ['C03', 'C06', 'pre', 0], ['C04', 'C06', 'pre', 0], ['C05', 'C06', 'pre', 0],
  ['C01', 'C07', 'cmp', -30],
  ['C05', 'C08', 'pre', 0], ['C06', 'C08', 'pre', 0], ['C07', 'C08', 'cmp', 0],
  ['C08', 'C09', 'pre', 0],
];
const ORDER = ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09'];
const LAYOUT = {
  wide: { vb: [640, 470], w: 148, hgt: 50, pos: { C01: [320, 40], C02: [82, 145], C03: [245, 145], C05: [408, 145], C07: [565, 145], C04: [82, 250], C06: [290, 335], C08: [500, 335], C09: [500, 428] } },
  // narrow screens: one readable column, edges drawn as arcs on the right
  narrow: { vb: [360, 590], w: 180, hgt: 46, pos: Object.fromEntries(ORDER.map((id, i) => [id, [100, 30 + i * 61]])) },
};
function boundary(c, w, hh, tx, ty) {
  const dx = tx - c[0], dy = ty - c[1];
  const sx = Math.abs(dx) > 1e-6 ? (w / 2) / Math.abs(dx) : Infinity;
  const sy = Math.abs(dy) > 1e-6 ? (hh / 2) / Math.abs(dy) : Infinity;
  const k = Math.min(sx, sy);
  return [c[0] + dx * k, c[1] + dy * k];
}
export function initConceptMap() {
  const fig = $('#cmap');
  if (!fig) return;
  const svg = $('svg', fig);
  const panel = $('.cmap-panel', fig);
  let selected = null;
  const mq = window.matchMedia('(max-width: 560px)');
  const show = (id) => {
    selected = id;
    const pre = EDGES.filter((e) => e[1] === id && e[2] === 'pre').map((e) => e[0]);
    const cmp = EDGES.filter((e) => e[2] === 'cmp' && (e[0] === id || e[1] === id)).map((e) => (e[0] === id ? e[1] : e[0]));
    const next = EDGES.filter((e) => e[0] === id && e[2] === 'pre').map((e) => e[1]);
    const lk = (x) => `<a href="#${x.toLowerCase()}">${x} ${FULL[x]}</a>`;
    panel.innerHTML = `<p><strong>${id} ${FULL[id]}</strong>${id === 'C08' || id === 'C09' ? ' <span class="ext-pill">延伸</span>' : ''}</p>
      <dl><dt>前置知识</dt><dd>${pre.length ? pre.map(lk).join('、') : '无，文内补齐'}</dd>
      ${cmp.length ? `<dt>对比关系</dt><dd>${cmp.map(lk).join('、')}${id === 'C07' ? '（定义对照，不是 Google 第四层）' : ''}</dd>` : ''}
      <dt>支撑后续</dt><dd>${next.length ? next.map(lk).join('、') : '—'}</dd></dl>
      <p><a class="cmap-go" href="#${id.toLowerCase()}">跳到 ${id} 章节 →</a></p>`;
    $$('.cm-node', svg).forEach((n) => n.classList.toggle('is-sel', n.dataset.id === id));
    $$('.cm-node', svg).forEach((n) => n.classList.toggle('is-pre', pre.includes(n.dataset.id)));
    $$('.cm-edge', svg).forEach((e) => e.classList.toggle('is-pre', e.dataset.to === id || (e.dataset.kind === 'cmp' && (e.dataset.to === id || e.dataset.from === id))));
  };
  const draw = () => {
    const L = mq.matches ? LAYOUT.narrow : LAYOUT.wide;
    clear(svg);
    svg.setAttribute('viewBox', `0 0 ${L.vb[0]} ${L.vb[1]}`);
    const defs = s('defs', {}, svg);
    for (const k of ['pre', 'cmp', 'hl']) {
      const m = s('marker', { id: `cm-arrow-${k}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      s('path', { d: 'M0 0 L10 5 L0 10 Z', class: `cm-ah cm-ah-${k}` }, m);
    }
    const gE = s('g', {}, svg), gL = s('g', {}, svg), gN = s('g', {}, svg);
    const narrow = mq.matches;
    for (const e of EDGES) {
      const [a, b, kind, bend] = e;
      const A = L.pos[a], B = L.pos[b];
      let d, lx, ly;
      if (narrow) {
        const dist = Math.abs(ORDER.indexOf(b) - ORDER.indexOf(a));
        const x = A[0] + L.w / 2 + 2, bulge = 18 + dist * 15;
        // fan out the attachment points along each node's right edge
        const slot = (node, other) => {
          const att = EDGES.filter((q) => q[0] === node || q[1] === node).map((q) => (q[0] === node ? q[1] : q[0]))
            .sort((u, v) => ORDER.indexOf(u) - ORDER.indexOf(v));
          const k = att.indexOf(other), n = att.length;
          return node === other ? 0 : (n === 1 ? 0 : -16 + (32 * k) / (n - 1));
        };
        const y1 = A[1] + slot(a, b), y2 = B[1] + slot(b, a);
        d = `M${x} ${y1} C${x + bulge} ${y1} ${x + bulge} ${y2} ${x + 6} ${y2}`;
        lx = x + bulge * 0.75; ly = (y1 + y2) / 2;
      } else {
        const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
        const nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len;
        const cx = mx + nx * bend, cy = my + ny * bend;
        const p0 = boundary(A, L.w + 4, L.hgt + 4, bend ? cx : B[0], bend ? cy : B[1]);
        const p1 = boundary(B, L.w + 8, L.hgt + 8, bend ? cx : A[0], bend ? cy : A[1]);
        d = bend ? `M${p0[0]} ${p0[1]} Q${cx} ${cy} ${p1[0]} ${p1[1]}` : `M${p0[0]} ${p0[1]} L${p1[0]} ${p1[1]}`;
        lx = bend ? 0.25 * p0[0] + 0.5 * cx + 0.25 * p1[0] : (p0[0] + p1[0]) / 2;
        ly = bend ? 0.25 * p0[1] + 0.5 * cy + 0.25 * p1[1] : (p0[1] + p1[1]) / 2;
      }
      const g = s('g', { class: `cm-edge cm-${kind}`, 'data-from': a, 'data-to': b, 'data-kind': kind }, gE);
      s('path', { d, 'marker-end': `url(#cm-arrow-${kind})`, ...(kind === 'cmp' ? { 'marker-start': `url(#cm-arrow-${kind})` } : {}) }, g);
      const txt = kind === 'pre' ? '前置' : '对比';
      if (narrow && kind === 'pre') continue; // narrow: solid arrow = 前置 (legend below), only 对比 labelled
      const lg = s('g', { class: `cm-elab cm-${kind}` }, gL);
      rect(lg, lx - 15, ly - 9, 30, 17, { rx: 8 });
      T(lg, lx, ly + 4, txt, 'cm-et', 'middle');
    }
    if (narrow) {
      const lg = s('g', { class: 'cm-legend' }, svg);
      s('line', { x1: 14, y1: 574, x2: 44, y2: 574, class: 'cm-lg-pre' }, lg); T(lg, 50, 579, '实线箭头＝前置', 'cm-et');
      s('line', { x1: 160, y1: 574, x2: 190, y2: 574, class: 'cm-lg-cmp' }, lg); T(lg, 196, 579, '虚线＝对比（非第四层）', 'cm-et');
    }
    for (const id of Object.keys(NODES)) {
      const [x, y] = L.pos[id];
      const ext = id === 'C08' || id === 'C09';
      const g = s('g', { class: `cm-node${ext ? ' is-ext' : ''}${id === 'C07' ? ' is-cmp' : ''}`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${id} ${FULL[id]}${ext ? '（延伸）' : ''}，查看前置知识` }, gN);
      rect(g, x - L.w / 2, y - L.hgt / 2, L.w, L.hgt, { rx: 10, class: 'cm-box' });
      T(g, x, y - 4, id + (ext ? ' · 延伸' : ''), 'cm-id', 'middle');
      T(g, x, y + 15, NODES[id], 'cm-t', 'middle');
      g.addEventListener('click', () => show(id));
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); show(id); } });
    }
    if (selected) show(selected);
  };
  draw();
  if (mq.addEventListener) mq.addEventListener('change', draw);
}

/* ---------- I01: three-layer multiplication ---------- */
export function initI01() {
  const box = $('#I01'); if (!box) return;
  const inputs = $$('input[type=range]', box);
  const get = (k) => +inputs.find((i) => i.dataset.k === k).value / 100;
  const svg = $('.i01-viz', box);
  const H = hatches(svg, 'I01');
  void H;
  const K = 3.5, X0 = 118;
  const rows = [['C 总机会', 'f-cap'], ['A = C × SG', 'f-ready'], ['P = A × RG', 'f-prod'], ['I = P × PG', 'f-ideal']].map(([name, cls], i) => {
    const y = 12 + i * 44;
    T(svg, 8, y + 19, name, 'lbl-s');
    rect(svg, X0, y, 100 * K, 28, { class: 'track' });
    const bar = rect(svg, X0, y, 0, 28, { rx: 3, class: cls });
    const v = T(svg, 0, y + 19, '', 'lbl-num');
    return { bar, v };
  });
  const out = $('.i01-out', box);
  const presets = { base: [80, 75, 50], rg: [80, 90, 50], pg: [80, 75, 60] };
  const pbtn = $$('.i01-presets button', box);
  const update = () => {
    inputs.forEach((i) => { i.nextElementSibling.textContent = i.value + '%'; });
    const C = 100, sg = get('sg'), rg = get('rg'), pg = get('pg');
    const A = C * sg, P = A * rg, I = P * pg, mpg = I / C;
    [C, A, P, I].forEach((v, i) => {
      set(rows[i].bar, { width: (v * K).toFixed(2) });
      set(rows[i].v, { x: (X0 + v * K + 8).toFixed(1), text: `${fmt(v)} chip-h${i === 3 ? '（理想等效）' : ''}` });
    });
    out.innerHTML = `<dl>
      <dt>原始量</dt><dd>C = 100，A = 100 × ${fmt(sg)} = <b>${fmt(A)}</b>，P = ${fmt(A)} × ${fmt(rg)} = <b>${fmt(P)}</b>，I = ${fmt(P)} × ${fmt(pg)} = <b>${fmt(I)}</b>（chip-h）</dd>
      <dt>三个分数</dt><dd>SG = A/C = ${pct(sg)}，RG = P/A = ${pct(rg)}，PG = I/P = ${pct(pg)}</dd>
      <dt>结果</dt><dd class="big">MPG = I / C = ${fmt(I)} / 100 = <b>${pct(mpg)}</b></dd></dl>`;
    const cur = [sg, rg, pg].map((x) => Math.round(x * 100));
    pbtn.forEach((b) => b.setAttribute('aria-pressed', String(presets[b.dataset.p].every((v, i) => v === cur[i]))));
  };
  inputs.forEach((i) => i.addEventListener('input', update));
  pbtn.forEach((b) => b.addEventListener('click', () => {
    const p = presets[b.dataset.p];
    ['sg', 'rg', 'pg'].forEach((k, i) => { inputs.find((x) => x.dataset.k === k).value = p[i]; });
    update();
  }));
  update();
}

/* ---------- I02: the last worker ---------- */
export function initI02() {
  const box = $('#I02'); if (!box) return;
  const r = $('.i02-r', box);
  const svg = $('.i02-viz', box);
  const H = hatches(svg, 'I02');
  const X0 = 90, K = 46;
  const band = rect(svg, X0, 4, 0, 172, { class: 'allready-band' });
  const rows = [0, 1, 2, 3].map((i) => {
    const y = 12 + i * 40;
    T(svg, 8, y + 19, `W${i + 1}`, 'lbl-b');
    rect(svg, X0, y, 10 * K, 26, { class: 'track' });
    const wait = rect(svg, X0, y, 0, 26, { fill: H('gray'), class: 'f-edge' });
    const busy = rect(svg, X0, y, 0, 26, { class: 'f-ready' });
    const lab = T(svg, 0, y + 18, '', 'lbl-tag lbl-inv');
    return { wait, busy, lab };
  });
  const ax = s('g', { class: 'axis' }, svg);
  s('line', { x1: X0, y1: 180, x2: X0 + 10 * K, y2: 180 }, ax);
  for (let v = 0; v <= 10; v += 2) { s('line', { x1: X0 + v * K, y1: 180, x2: X0 + v * K, y2: 185 }, ax); T(ax, X0 + v * K, 200, `${v} h`, 'lbl-tag', 'middle'); }
  const bandT = T(svg, 0, 214, '', 'lbl-tag lbl-em', 'middle');
  const out = $('.i02-out', box);
  const update = () => {
    const ready = [0, 2, 4, +r.value];
    r.nextElementSibling.textContent = `${fmt(ready[3])} h`;
    ready.forEach((rd, i) => {
      set(rows[i].wait, { width: (rd * K).toFixed(1) });
      set(rows[i].busy, { x: (X0 + rd * K).toFixed(1), width: ((10 - rd) * K).toFixed(1) });
      set(rows[i].lab, { x: (X0 + rd * K + 6).toFixed(1), text: `ready ${fmt(rd)} h` });
    });
    const mx = Math.max(...ready);
    const occ = ready.reduce((a, rd) => a + (10 - rd), 0) / 40;
    const sg = (10 - mx) / 10;
    set(band, { x: (X0 + mx * K).toFixed(1), width: ((10 - mx) * K).toFixed(1) });
    set(bandT, { x: (X0 + ((mx + 10) / 2) * K).toFixed(1), text: `全部就绪 ${fmt(10 - mx)} h` });
    out.innerHTML = `<dl>
      <dt>单体占用</dt><dd>Σ(10 − readyᵢ) / 40 = (${ready.map((x) => fmt(10 - x)).join(' + ')}) / 40 = <b>${pct(occ)}</b></dd>
      <dt>SG</dt><dd>(10 − max readyᵢ) / 10 = (10 − ${fmt(mx)}) / 10 = <b>${pct(sg)}</b></dd></dl>
      <p class="small">两者相差 ${fmt((occ - sg) * 100)} 个百分点：最后一个 worker 拖住了全部 worker。</p>`;
  };
  r.addEventListener('input', update);
  update();
}

/* ---------- I03: runtime ledger ---------- */
export function initI03() {
  const box = $('#I03'); if (!box) return;
  const A = 80;
  const iO = $('.i03-o', box), iL = $('.i03-l', box);
  const err = $('.i03-err', box), out = $('.i03-out', box);
  const svg = $('.i03-viz', box);
  const H = hatches(svg, 'I03');
  const X0 = 10, K = 7.2;
  rect(svg, X0, 20, A * K, 34, { class: 'track' });
  const bP = rect(svg, X0, 20, 0, 34, { class: 'f-prod' });
  const bO = rect(svg, X0, 20, 0, 34, { fill: H('amber'), class: 'f-edge' });
  const bL = rect(svg, X0, 20, 0, 34, { fill: H('red'), class: 'f-edge' });
  const tP = T(svg, 0, 42, '', 'lbl-tag lbl-inv', 'middle');
  const tO = T(svg, 0, 74, '', 'lbl-tag', 'middle');
  const tL = T(svg, 0, 92, '', 'lbl-tag lbl-bad', 'middle');
  T(svg, X0, 12, 'A = 80 h（资源全部就绪的时间）', 'lbl-tag');
  const read = (inp, name) => {
    const raw = inp.value.trim();
    if (raw === '') return { e: `${name} 不能为空。` };
    const v = Number(raw);
    if (!Number.isFinite(v)) return { e: `${name} 必须是数字。` };
    if (v < 0 || v > 30) return { e: `${name} = ${raw} 超出 0–30 h 的范围。` };
    return { v };
  };
  const update = () => {
    const o = read(iO, '阻塞开销 O'), l = read(iL, '回滚损失 L');
    let msg = o.e || l.e || '';
    if (!msg && o.v + l.v > A) msg = `O + L = ${fmt(o.v + l.v)} h 超过 A = 80 h。`;
    iO.setAttribute('aria-invalid', String(!!o.e)); iL.setAttribute('aria-invalid', String(!!l.e || (!o.e && !l.e && !!msg)));
    if (msg) {
      err.hidden = false; err.textContent = `输入无效：${msg} 结果未更新，请修改输入。`;
      svg.classList.add('is-stale'); out.classList.add('is-stale');
      return;
    }
    err.hidden = true; svg.classList.remove('is-stale'); out.classList.remove('is-stale');
    const P = A - o.v - l.v, rg = P / A;
    set(bP, { width: (P * K).toFixed(1) });
    set(bO, { x: (X0 + P * K).toFixed(1), width: (o.v * K).toFixed(1) });
    set(bL, { x: (X0 + (P + o.v) * K).toFixed(1), width: (l.v * K).toFixed(1) });
    set(tP, { x: (X0 + (P * K) / 2).toFixed(1), text: `P 保留 ${fmt(P)} h` }); tP.style.visibility = P > 8 ? '' : 'hidden';
    set(tO, { x: (X0 + (P + o.v / 2) * K).toFixed(1), text: `O 阻塞 ${fmt(o.v)} h` }); tO.style.visibility = o.v > 0 ? '' : 'hidden';
    set(tL, { x: (X0 + (P + o.v + l.v / 2) * K).toFixed(1), text: `L 丢失 ${fmt(l.v)} h` }); tL.style.visibility = l.v > 0 ? '' : 'hidden';
    out.innerHTML = `<dl><dt>P</dt><dd>A − O − L = 80 − ${fmt(o.v)} − ${fmt(l.v)} = <b>${fmt(P)} h</b></dd>
      <dt>RG</dt><dd>P / A = ${fmt(P)} / 80 = <b>${pct(rg)}</b></dd></dl>`;
  };
  [iO, iL].forEach((i) => i.addEventListener('input', update));
  $('.i03-nofail', box).addEventListener('click', () => { iL.value = 0; update(); });
  $('.i03-reset', box).addEventListener('click', () => { iO.value = 12; iL.value = 8; update(); });
  update();
}

/* ---------- I04: checkpoint interval ---------- */
export function initI04() {
  const box = $('#I04'); if (!box) return;
  const selC = $('.i04-c', box), selM = $('.i04-m', box);
  const out = $('.i04-out', box), tbody = $('.i04-table tbody', box);
  let tau = 20;
  const W = (t, c, m) => ({ save: c / t, roll: t / (2 * m) });
  const update = () => {
    const c = +selC.value, m = +selM.value;
    const w = W(tau, c, m);
    const tot = w.save + w.roll;
    const K = 1000; // px-ish percentage width in CSS units
    void K;
    const all = [10, 20, 40].map((t) => ({ t, ...W(t, c, m) }));
    const minW = Math.min(...all.map((x) => x.save + x.roll));
    out.innerHTML = `<p>c = ${fmt(c)} min，m = ${fmt(m)} min，τ = ${tau} min：</p>
      <div class="stack" role="img" aria-label="保存项 ${pct(w.save)} 加回滚项 ${pct(w.roll)}">
        <span class="stk stk-save" style="width:${(w.save * 400).toFixed(2)}%"><i>保存 ${pct(w.save)}</i></span><span class="stk stk-roll" style="width:${(w.roll * 400).toFixed(2)}%"><i>回滚 ${pct(w.roll)}</i></span>
      </div>
      <p class="sum">W(${tau}) = c/τ + τ/(2m) = ${fmt(c)}/${tau} + ${tau}/(2 × ${fmt(m)}) = ${pct(w.save)} + ${pct(w.roll)} = <b>${pct(tot)}</b></p>
      <p class="small">${Math.abs(tot - minW) < 1e-12 ? '在这组 c、m 下，这是三个候选里最小（或并列最小）的 W。' : `三个候选里最小的 W 是 ${pct(minW)}。`}两项压力方向相反：τ 越小保存项越大，τ 越大回滚项越大。</p>`;
    tbody.innerHTML = all.map((x) => `<tr class="${x.t === tau ? 'is-sel' : ''}"><td>${x.t}</td><td>${pct(x.save)}</td><td>${pct(x.roll)}</td><td><b>${pct(x.save + x.roll)}</b></td></tr>`).join('');
  };
  segmented($('.i04-tau', box), (v) => { tau = +v; update(); });
  selC.addEventListener('change', update); selM.addEventListener('change', update);
  update();
}

/* ---------- I05: overlap needs independence ---------- */
export function initI05() {
  const box = $('#I05'); if (!box) return;
  const ia = $('.i05-a', box), ib = $('.i05-b', box);
  const svg = $('.i05-viz', box), out = $('.i05-out', box);
  let mode = 'ind';
  const X0 = 100, K = 32;
  T(svg, 8, 38, '计算', 'lbl-b'); T(svg, 8, 84, '通信', 'lbl-b'); T(svg, 8, 172, '理想', 'lbl-b lbl-ideal');
  rect(svg, X0, 18, 14 * K, 30, { class: 'track' }); rect(svg, X0, 64, 14 * K, 30, { class: 'track' });
  const bc = rect(svg, X0, 18, 0, 30, { rx: 4, class: 'f-prod' });
  const bm = rect(svg, X0, 64, 0, 30, { rx: 4, class: 'f-comm' });
  const dep = arrow(svg, 0, 50, 0, 62, 'arrow arrow-em');
  const ax = s('g', { class: 'axis' }, svg);
  s('line', { x1: X0, y1: 104, x2: X0 + 14 * K, y2: 104 }, ax);
  for (let v = 0; v <= 14; v += 2) { s('line', { x1: X0 + v * K, y1: 104, x2: X0 + v * K, y2: 109 }, ax); T(ax, X0 + v * K, 123, `${v}`, 'lbl-tag', 'middle'); }
  T(ax, X0 + 14 * K + 8, 123, 'ms', 'lbl-tag');
  const crit = s('line', { x1: X0, y1: 138, x2: X0, y2: 138, class: 'crit-line' }, svg);
  const critT = T(svg, 0, 143, '', 'lbl-num lbl-strong');
  T(svg, 8, 143, '关键路径', 'lbl-tag');
  rect(svg, X0, 156, 2 * K, 22, { rx: 3, class: 'f-ideal' });
  T(svg, X0 + 2 * K + 8, 172, '2 ms（固定）', 'lbl-tag');
  const update = () => {
    const a = +ia.value, b = +ib.value;
    ia.nextElementSibling.textContent = `${fmt(a)} ms`; ib.nextElementSibling.textContent = `${fmt(b)} ms`;
    const start = mode === 'ind' ? 0 : a;
    const t = mode === 'ind' ? Math.max(a, b) : a + b;
    set(bc, { width: (a * K).toFixed(1) });
    set(bm, { x: (X0 + start * K).toFixed(1), width: (b * K).toFixed(1) });
    if (mode === 'dep') {
      const x = X0 + a * K;
      set(dep.line, { x1: x, x2: x, y1: 49, y2: 62, 'stroke-dasharray': 'none' });
      set(dep.head, { transform: `translate(${x} 63) rotate(90)` });
      drawArrow(dep, 1); dep.line.setAttribute('stroke-dashoffset', 0);
    } else op0(dep);
    set(crit, { x2: (X0 + t * K).toFixed(1) });
    set(critT, { x: (X0 + t * K + 8).toFixed(1), text: `${fmt(t)} ms` });
    out.innerHTML = `<dl><dt>模式</dt><dd>${mode === 'ind' ? '计算和通信互不依赖，可以重叠：t = max(a, b)' : '通信依赖计算完成：必须等计算结束，t = a + b'}</dd>
      <dt>执行时间</dt><dd>t = ${mode === 'ind' ? `max(${fmt(a)}, ${fmt(b)})` : `${fmt(a)} + ${fmt(b)}`} = <b>${fmt(t)} ms</b></dd>
      <dt>PG</dt><dd>2 / ${fmt(t)} = <b>${pct(2 / t)}</b></dd></dl>`;
  };
  function op0(g) { g.setAttribute('opacity', 0); g.style.visibility = 'hidden'; }
  segmented($('.i05-mode', box), (v) => { mode = v; update(); });
  [ia, ib].forEach((i) => i.addEventListener('input', update));
  update();
}

/* ---------- I06: which improvement first ---------- */
export function initI06() {
  const box = $('#I06'); if (!box) return;
  const base = 0.8 * 0.75 * 0.5;
  const plans = [
    { n: 'SG 改 90%', v: [0.9, 0.75, 0.5] },
    { n: 'RG 改 90%', v: [0.8, 0.9, 0.5] },
    { n: 'PG 改 60%', v: [0.8, 0.75, 0.6] },
    { n: '三项 90%、90%、60%', v: [0.9, 0.9, 0.6] },
  ].map((p) => { const m = p.v[0] * p.v[1] * p.v[2]; return { ...p, m, pp: (m - base) * 100, rel: (m - base) / base }; });
  const tbody = $('.i06-table tbody', box), out = $('.i06-out', box);
  let sel = 0;
  tbody.innerHTML = plans.map((p, i) => `<tr data-i="${i}"><td>${p.n}</td><td class="num">${pct(p.m)}</td><td class="num">${fmt(p.pp)}</td><td class="num">${pct(p.rel)}</td>
    <td><label class="sr-only" for="i06-cost-${i}">${p.n} 的相对工程成本</label><input type="number" id="i06-cost-${i}" min="0" step="1" placeholder="自填" inputmode="decimal"> <span class="i06-per small"></span></td></tr>`).join('');
  const update = () => {
    const p = plans[sel];
    $$('tr', tbody).forEach((tr) => tr.classList.toggle('is-sel', +tr.dataset.i === sel));
    out.innerHTML = `<p><strong>${p.n}</strong>：MPG = ${p.v.map((x) => pct(x)).join(' × ')} = <b>${pct(p.m)}</b></p>
      <p>相对基线 30%：增加 <b>${fmt(p.pp)} 个百分点</b>，相对提升 <b>${pct(p.rel)}</b>（= ${fmt(p.pp)} / 30）。</p>`;
    $$('tr', tbody).forEach((tr) => {
      const i = +tr.dataset.i, inp = $('input', tr), per = $('.i06-per', tr);
      const c = inp.value.trim() === '' ? NaN : Number(inp.value);
      per.textContent = Number.isFinite(c) && c >= 0 ? `≈ ${fmt(c / plans[i].pp, 2)} / 百分点` : (inp.value.trim() ? '请输入非负数' : '');
    });
  };
  segmented($('.i06-sel', box), (v) => { sel = +v; update(); });
  tbody.addEventListener('input', update);
  $('.i06-wtable tbody', box).innerHTML = [{ n: '基线 80/75/50', m: base }, ...plans]
    .map((p) => `<tr><td>${p.n}</td><td class="num">${pct(p.m)}</td><td class="num">${fmt(30 / p.m)} h</td></tr>`).join('');
  update();
}

/* ---------- I07: which Goodput is this ---------- */
const I07 = {
  g: { kind: 'Google MPG（比例链）', unit: '%：无量纲比例，分子分母都是同口径 chip-time', why: '80% × 75% × 50% 是 SG × RG × PG：A/C × P/A × I/P = I/C = 30/100。它说明总机会里最终保留了多少理想等效产出。', miss: '还需写清窗口、资源规模、硬件与有效工作标准；它本身不说明模型质量或样本效率。' },
  p: { kind: 'Pollux 口径（速度链）', unit: '等效 samples/s：以基准统计效率折算的训练速度', why: '1600 samples/s 是吞吐，0.5 是相对统计效率，800 是 Pollux Definition 3.1 意义下的 goodput。', miss: '依赖基准和统计效率估计；不包含资源是否凑齐、回滚丢失等 Google 三层里的账。不能和 30% 直接相乘。' },
  b: { kind: '无法直接得出任何完整 Goodput', unit: '%：某个设备计数器定义的忙碌率', why: '忙碌率只说明设备在采样窗口里有多活跃，不说明全部资源是否同时就绪、进展有没有被回滚、执行离理想有多远，也不包含统计效率。', miss: '缺少 SG、RG、理想工作模型（PG）以及统计效率。它最多是一个诊断线索。' },
};
export function initI07() {
  const box = $('#I07'); if (!box) return;
  const out = $('.i07-out', box);
  const group = $('.i07-sel', box);
  $$('button', group).forEach((b) => b.addEventListener('click', () => {
    $$('button', group).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const d = I07[b.dataset.v];
    out.innerHTML = `<p><strong>判断：${d.kind}</strong></p><dl><dt>单位</dt><dd>${d.unit}</dd><dt>理由</dt><dd>${d.why}</dd><dt>缺失条件</dt><dd>${d.miss}</dd></dl>`;
  }));
}

/* ---------- I08: MFU vs HFU ---------- */
export function initI08() {
  const box = $('#I08'); if (!box) return;
  const presets = [{ n: 'A', extra: 0, t: 2 }, { n: 'B', extra: 50, t: 2 }, { n: 'C', extra: 0, t: 1.6 }];
  const svg = $('.i08-viz', box), out = $('.i08-out', box);
  const H = hatches(svg, 'I08');
  const X0 = 80, K = 2;
  T(svg, 8, 50, '容量', 'lbl-b'); T(svg, 8, 68, '峰值 × t', 'lbl-tag');
  const cap = rect(svg, X0, 26, 0, 52, { rx: 6, class: 'cap-box' });
  const nec = rect(svg, X0 + 3, 30, 100 * K, 44, { rx: 3, class: 'f-prod' });
  T(svg, X0 + 50 * K, 57, '必要 100', 'lbl-b lbl-inv', 'middle');
  const ext = rect(svg, X0 + 3 + 100 * K, 30, 0, 44, { fill: H('amber'), class: 'f-edge' });
  const extT = T(svg, X0 + 125 * K, 100, '', 'lbl-tag lbl-em', 'middle');
  const capT = T(svg, 0, 57, '', 'lbl-num');
  const tT = T(svg, X0, 16, '', 'lbl-tag');
  let sel = 0, view = 'all';
  const update = () => {
    const p = presets[sel];
    const capF = 100 * p.t, fexec = 100 + p.extra;
    const mfu = 100 / capF, hfu = fexec / capF;
    set(cap, { width: (capF * K + 6).toFixed(1) });
    set(ext, { width: (p.extra * K).toFixed(1) });
    set(extT, { text: p.extra ? `额外重计算 ${p.extra}` : '' });
    set(capT, { x: (X0 + capF * K + 14).toFixed(1), text: `${fmt(capF)} TFLOP` });
    set(tT, { text: `t = ${fmt(p.t)} s · 容量 = 100 TFLOP/s × ${fmt(p.t)} s` });
    const hfuLine = `<dt>HFU</dt><dd>F<sub>executed</sub> / (100 × ${fmt(p.t)}) = ${fmt(fexec)} / ${fmt(capF)} = <b>${pct(hfu)}</b></dd>`;
    if (view === 'hfu') {
      out.innerHTML = `<dl>${hfuLine}</dl><p class="small">只看 HFU 时，B 的 75% 看起来最高。但这里看不到：分子里有多少是额外重计算、MFU 是否变化、完成同样工作用了多久。单独一个 HFU 不能说明系统更高效。</p>`;
    } else {
      out.innerHTML = `<dl><dt>时间</dt><dd>t = <b>${fmt(p.t)} s</b></dd>
        <dt>MFU</dt><dd>F<sub>model</sub> / (100 × ${fmt(p.t)}) = 100 / ${fmt(capF)} = <b>${pct(mfu)}</b></dd>${hfuLine}</dl>
        <p class="small">分母相同（峰值 × 时间），分子不同：MFU 只计必要模型工作，HFU 把额外重计算也计入。${p.extra ? '这里 HFU 比 MFU 高出的部分全部来自额外重计算。' : '没有额外工作时两者相等。'}</p>`;
    }
  };
  segmented($('.i08-sel', box), (v) => { sel = +v; update(); });
  segmented($('.i08-view', box), (v) => { view = v; update(); });
}

/* ---------- I09: same target, choose the goal ---------- */
export function initI09() {
  const box = $('#I09'); if (!box) return;
  const PRICE = 2, PUE = 1.2;
  const plans = [
    { n: 'A', ok: true, gpu: 4, exec: 8, q: 1, kw: 4 },
    { n: 'B', ok: true, gpu: 8, exec: 5, q: 2, kw: 7 },
    { n: 'C', ok: false, gpu: 8, exec: 4, q: 0, kw: 7 },
  ];
  let goal = 'exec', ci = 0.4;
  const thead = $('.i09-table thead', box), tbody = $('.i09-table tbody', box), out = $('.i09-out', box);
  const cols = [
    { k: 'exec', name: '执行时长', u: 'h', f: (p) => p.exec, how: (p) => `${p.exec} h` },
    { k: 'jct', name: 'JCT', u: 'h', f: (p) => p.q + p.exec, how: (p) => `排队 ${p.q} + 执行 ${p.exec} = ${p.q + p.exec} h` },
    { k: 'gpuh', name: 'GPU-hours', u: 'GPU-h', f: (p) => p.gpu * p.exec, how: (p) => `${p.gpu} × ${p.exec} = ${p.gpu * p.exec} GPU-h` },
    { k: 'cost', name: '执行资源成本', u: '货币单位', f: (p) => p.gpu * p.exec * PRICE, how: (p) => `${p.gpu * p.exec} GPU-h × ${PRICE} = ${fmt(p.gpu * p.exec * PRICE)}` },
    { k: 'energy', name: '设施能耗', u: 'kWh', f: (p) => p.kw * p.exec * PUE, how: (p) => `IT ${p.kw} kW × ${p.exec} h = ${fmt(p.kw * p.exec)} kWh；× PUE ${PUE} = ${fmt(p.kw * p.exec * PUE)} kWh` },
    { k: 'co2', name: '运行碳排', u: 'kgCO₂e', f: (p) => p.kw * p.exec * PUE * ci, how: (p) => `${fmt(p.kw * p.exec * PUE)} kWh × ${ci} = ${fmt(p.kw * p.exec * PUE * ci)} kgCO₂e` },
  ];
  const render = () => {
    thead.innerHTML = `<tr><th>方案</th><th>达标</th><th class="num">GPU</th>${cols.map((c) => `<th class="num${c.k === goal ? ' is-col' : ''}">${c.name}<br><span class="small">${c.u}</span></th>`).join('')}</tr>`;
    tbody.innerHTML = plans.map((p) => `<tr class="${p.ok ? '' : 'is-fail'}"><td>${p.n}</td><td>${p.ok ? '✓ 是' : '✗ 否'}</td><td class="num">${p.gpu}</td>${cols.map((c) => {
      let v = fmt(c.f(p));
      if (!p.ok && (c.k === 'exec' || c.k === 'jct')) v = `${p.exec} h 后停止`;
      return `<td class="num${c.k === goal ? ' is-col' : ''}">${v}</td>`;
    }).join('')}</tr>`).join('');
    const c = cols.find((x) => x.k === goal);
    const [A, B] = plans;
    const va = c.f(A), vb = c.f(B);
    const win = va < vb ? 'A' : vb < va ? 'B' : null;
    const verb = goal === 'exec' || goal === 'jct' ? '更快' : '更少';
    out.innerHTML = `<p><strong>按「${c.name}」比较 A 与 B：</strong></p>
      <dl><dt>A</dt><dd>${c.how(A)}</dd><dt>B</dt><dd>${c.how(B)}</dd></dl>
      <p>${win ? `在给定条件下，<b>方案 ${win} ${verb}</b>（${fmt(Math.min(va, vb))} vs ${fmt(Math.max(va, vb))} ${c.u}）。` : '两者相同。'}换一个目标，答案可能不同；这里不合成总冠军。</p>
      <p class="small">C 未达到质量目标，只是 4 h 后停止，不参与 time-to-target 的赢家比较。${goal === 'co2' ? `切换 CI 只改变排放，能耗保持 ${fmt(A.kw * A.exec * PUE)} / ${fmt(B.kw * B.exec * PUE)} kWh 不变。` : ''}</p>`;
  };
  segmented($('.i09-goal', box), (v) => { goal = v; render(); });
  segmented($('.i09-ci', box), (v) => { ci = +v; render(); });
}
