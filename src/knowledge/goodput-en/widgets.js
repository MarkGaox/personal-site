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
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ Correct.' : '✗ Not quite.'}</p>${why}<p><strong>Answer and why: </strong>${q.dataset.explain}</p>`;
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
      count.textContent = q ? `${n} term${n === 1 ? '' : 's'} found` : `${rows.length} terms`;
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
    const back = h('<button type="button" class="term-back">↩ Back to text</button>');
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
  C01: 'Goodput & accounting', C02: 'Scheduling: all ready', C03: 'Runtime: keep progress', C04: 'Checkpoint trade-off',
  C05: 'Program: run faster', C06: 'Joint diagnosis', C07: 'Pollux comparison', C08: 'Other metrics map', C09: 'Time, cost, energy',
};
const FULL = {
  C01: 'Goodput and a shared accounting basis', C02: 'Scheduling: get all resources first', C03: 'Runtime: keep useful progress', C04: 'Checkpoint: balancing saving vs. redoing',
  C05: 'Program: speed up the actual program', C06: 'Joint diagnosis and optimization trade-offs', C07: 'Pollux: throughput × statistical efficiency', C08: 'Metrics map: MFU, HFU and other measures', C09: 'Time, cost and energy for the same target',
};
// [from, to, kind, bend]   kind: pre = prerequisite, cmp = comparison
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
    panel.innerHTML = `<p><strong>${id} ${FULL[id]}</strong>${id === 'C08' || id === 'C09' ? ' <span class="ext-pill">Extension</span>' : ''}</p>
      <dl><dt>Prerequisites</dt><dd>${pre.length ? pre.map(lk).join(', ') : 'None; covered in the text'}</dd>
      ${cmp.length ? `<dt>Compared with</dt><dd>${cmp.map(lk).join(', ')}${id === 'C07' ? ' (a definitional comparison, not a fourth Google layer)' : ''}</dd>` : ''}
      <dt>Leads to</dt><dd>${next.length ? next.map(lk).join(', ') : '—'}</dd></dl>
      <p><a class="cmap-go" href="#${id.toLowerCase()}">Jump to section ${id} →</a></p>`;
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
      const txt = kind === 'pre' ? 'pre' : 'vs';
      if (narrow && kind === 'pre') continue; // narrow: solid arrow = prerequisite (legend below), only comparisons labelled
      const lg = s('g', { class: `cm-elab cm-${kind}` }, gL);
      rect(lg, lx - 15, ly - 9, 30, 17, { rx: 8 });
      T(lg, lx, ly + 4, txt, 'cm-et', 'middle');
    }
    if (narrow) {
      const lg = s('g', { class: 'cm-legend' }, svg);
      s('line', { x1: 14, y1: 574, x2: 44, y2: 574, class: 'cm-lg-pre' }, lg); T(lg, 50, 579, 'Solid = prereq', 'cm-et');
      s('line', { x1: 160, y1: 574, x2: 190, y2: 574, class: 'cm-lg-cmp' }, lg); T(lg, 196, 579, 'Dashed = comparison', 'cm-et');
    }
    for (const id of Object.keys(NODES)) {
      const [x, y] = L.pos[id];
      const ext = id === 'C08' || id === 'C09';
      const g = s('g', { class: `cm-node${ext ? ' is-ext' : ''}${id === 'C07' ? ' is-cmp' : ''}`, 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `${id} ${FULL[id]}${ext ? ' (extension)' : ''}: show prerequisites` }, gN);
      rect(g, x - L.w / 2, y - L.hgt / 2, L.w, L.hgt, { rx: 10, class: 'cm-box' });
      T(g, x, y - 4, id + (ext ? ' · ext.' : ''), 'cm-id', 'middle');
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
  const rows = [['C total', 'f-cap'], ['A = C × SG', 'f-ready'], ['P = A × RG', 'f-prod'], ['I = P × PG', 'f-ideal']].map(([name, cls], i) => {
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
      set(rows[i].v, { x: (X0 + v * K + 8).toFixed(1), text: `${fmt(v)} chip-h${i === 3 ? ' (ideal-equivalent)' : ''}` });
    });
    out.innerHTML = `<dl>
      <dt>Raw quantities</dt><dd>C = 100, A = 100 × ${fmt(sg)} = <b>${fmt(A)}</b>, P = ${fmt(A)} × ${fmt(rg)} = <b>${fmt(P)}</b>, I = ${fmt(P)} × ${fmt(pg)} = <b>${fmt(I)}</b> (chip-h)</dd>
      <dt>Three fractions</dt><dd>SG = A/C = ${pct(sg)}, RG = P/A = ${pct(rg)}, PG = I/P = ${pct(pg)}</dd>
      <dt>Result</dt><dd class="big">MPG = I / C = ${fmt(I)} / 100 = <b>${pct(mpg)}</b></dd></dl>`;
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
    set(bandT, { x: (X0 + ((mx + 10) / 2) * K).toFixed(1), text: `All ready ${fmt(10 - mx)} h` });
    out.innerHTML = `<dl>
      <dt>Per-worker occupancy</dt><dd>Σ(10 − readyᵢ) / 40 = (${ready.map((x) => fmt(10 - x)).join(' + ')}) / 40 = <b>${pct(occ)}</b></dd>
      <dt>SG</dt><dd>(10 − max readyᵢ) / 10 = (10 − ${fmt(mx)}) / 10 = <b>${pct(sg)}</b></dd></dl>
      <p class="small">The two differ by ${fmt((occ - sg) * 100)} percentage points: the last worker holds back all of them.</p>`;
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
  T(svg, X0, 12, 'A = 80 h (time with all resources ready)', 'lbl-tag');
  const read = (inp, name) => {
    const raw = inp.value.trim();
    if (raw === '') return { e: `${name} cannot be empty.` };
    const v = Number(raw);
    if (!Number.isFinite(v)) return { e: `${name} must be a number.` };
    if (v < 0 || v > 30) return { e: `${name} = ${raw} is outside the 0–30 h range.` };
    return { v };
  };
  const update = () => {
    const o = read(iO, 'Blocking overhead O'), l = read(iL, 'Rollback loss L');
    let msg = o.e || l.e || '';
    if (!msg && o.v + l.v > A) msg = `O + L = ${fmt(o.v + l.v)} h exceeds A = 80 h.`;
    iO.setAttribute('aria-invalid', String(!!o.e)); iL.setAttribute('aria-invalid', String(!!l.e || (!o.e && !l.e && !!msg)));
    if (msg) {
      err.hidden = false; err.textContent = `Invalid input: ${msg} The result was not updated; please fix the input.`;
      svg.classList.add('is-stale'); out.classList.add('is-stale');
      return;
    }
    err.hidden = true; svg.classList.remove('is-stale'); out.classList.remove('is-stale');
    const P = A - o.v - l.v, rg = P / A;
    set(bP, { width: (P * K).toFixed(1) });
    set(bO, { x: (X0 + P * K).toFixed(1), width: (o.v * K).toFixed(1) });
    set(bL, { x: (X0 + (P + o.v) * K).toFixed(1), width: (l.v * K).toFixed(1) });
    set(tP, { x: (X0 + (P * K) / 2).toFixed(1), text: `P kept ${fmt(P)} h` }); tP.style.visibility = P > 8 ? '' : 'hidden';
    set(tO, { x: (X0 + (P + o.v / 2) * K).toFixed(1), text: `O blocked ${fmt(o.v)} h` }); tO.style.visibility = o.v > 0 ? '' : 'hidden';
    set(tL, { x: (X0 + (P + o.v + l.v / 2) * K).toFixed(1), text: `L lost ${fmt(l.v)} h` }); tL.style.visibility = l.v > 0 ? '' : 'hidden';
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
    out.innerHTML = `<p>c = ${fmt(c)} min, m = ${fmt(m)} min, τ = ${tau} min:</p>
      <div class="stack" role="img" aria-label="Save term ${pct(w.save)} plus rollback term ${pct(w.roll)}">
        <span class="stk stk-save" style="width:${(w.save * 400).toFixed(2)}%"><i>Save ${pct(w.save)}</i></span><span class="stk stk-roll" style="width:${(w.roll * 400).toFixed(2)}%"><i>Rollback ${pct(w.roll)}</i></span>
      </div>
      <p class="sum">W(${tau}) = c/τ + τ/(2m) = ${fmt(c)}/${tau} + ${tau}/(2 × ${fmt(m)}) = ${pct(w.save)} + ${pct(w.roll)} = <b>${pct(tot)}</b></p>
      <p class="small">${Math.abs(tot - minW) < 1e-12 ? 'For this c and m, this is the smallest (or tied smallest) W of the three candidates. ' : `The smallest W among the three candidates is ${pct(minW)}. `}The two pressures pull in opposite directions: a smaller τ grows the save term, a larger τ grows the rollback term.</p>`;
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
  T(svg, 8, 38, 'Compute', 'lbl-b'); T(svg, 8, 84, 'Comm', 'lbl-b'); T(svg, 8, 172, 'Ideal', 'lbl-b lbl-ideal');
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
  T(svg, 8, 143, 'Crit. path', 'lbl-tag');
  rect(svg, X0, 156, 2 * K, 22, { rx: 3, class: 'f-ideal' });
  T(svg, X0 + 2 * K + 8, 172, '2 ms (fixed)', 'lbl-tag');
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
    out.innerHTML = `<dl><dt>Mode</dt><dd>${mode === 'ind' ? 'Compute and communication don’t depend on each other, so they may overlap: t = max(a, b)' : 'Communication depends on the computation: it must wait for compute to finish, t = a + b'}</dd>
      <dt>Execution time</dt><dd>t = ${mode === 'ind' ? `max(${fmt(a)}, ${fmt(b)})` : `${fmt(a)} + ${fmt(b)}`} = <b>${fmt(t)} ms</b></dd>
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
    { n: 'SG to 90%', v: [0.9, 0.75, 0.5] },
    { n: 'RG to 90%', v: [0.8, 0.9, 0.5] },
    { n: 'PG to 60%', v: [0.8, 0.75, 0.6] },
    { n: 'All three: 90%, 90%, 60%', v: [0.9, 0.9, 0.6] },
  ].map((p) => { const m = p.v[0] * p.v[1] * p.v[2]; return { ...p, m, pp: (m - base) * 100, rel: (m - base) / base }; });
  const tbody = $('.i06-table tbody', box), out = $('.i06-out', box);
  let sel = 0;
  tbody.innerHTML = plans.map((p, i) => `<tr data-i="${i}"><td>${p.n}</td><td class="num">${pct(p.m)}</td><td class="num">${fmt(p.pp)}</td><td class="num">${pct(p.rel)}</td>
    <td><label class="sr-only" for="i06-cost-${i}">Relative engineering cost of ${p.n}</label><input type="number" id="i06-cost-${i}" min="0" step="1" placeholder="yours" inputmode="decimal"> <span class="i06-per small"></span></td></tr>`).join('');
  const update = () => {
    const p = plans[sel];
    $$('tr', tbody).forEach((tr) => tr.classList.toggle('is-sel', +tr.dataset.i === sel));
    out.innerHTML = `<p><strong>${p.n}</strong>: MPG = ${p.v.map((x) => pct(x)).join(' × ')} = <b>${pct(p.m)}</b></p>
      <p>Versus the 30% baseline: <b>+${fmt(p.pp)} percentage points</b>, a relative gain of <b>${pct(p.rel)}</b> (= ${fmt(p.pp)} / 30).</p>`;
    $$('tr', tbody).forEach((tr) => {
      const i = +tr.dataset.i, inp = $('input', tr), per = $('.i06-per', tr);
      const c = inp.value.trim() === '' ? NaN : Number(inp.value);
      per.textContent = Number.isFinite(c) && c >= 0 ? `≈ ${fmt(c / plans[i].pp, 2)} per point` : (inp.value.trim() ? 'Enter a non-negative number' : '');
    });
  };
  segmented($('.i06-sel', box), (v) => { sel = +v; update(); });
  tbody.addEventListener('input', update);
  $('.i06-wtable tbody', box).innerHTML = [{ n: 'Baseline 80/75/50', m: base }, ...plans]
    .map((p) => `<tr><td>${p.n}</td><td class="num">${pct(p.m)}</td><td class="num">${fmt(30 / p.m)} h</td></tr>`).join('');
  update();
}

/* ---------- I07: which Goodput is this ---------- */
const I07 = {
  g: { kind: 'Google MPG (a chain of ratios)', unit: '%: a dimensionless ratio; numerator and denominator are both chip-time on the same basis', why: '80% × 75% × 50% is SG × RG × PG: A/C × P/A × I/P = I/C = 30/100. It says how much ideal-equivalent output was finally kept out of the total opportunity.', miss: 'You still need to state the window, resource scale, hardware and what counts as useful work; on its own it says nothing about model quality or sample efficiency.' },
  p: { kind: 'Pollux definition (a chain of rates)', unit: 'equivalent samples/s: training speed converted at the reference statistical efficiency', why: '1600 samples/s is throughput, 0.5 is relative statistical efficiency, and 800 is goodput in the sense of Pollux Definition 3.1.', miss: 'It depends on the reference and on the statistical-efficiency estimate; it does not include the Google three-layer accounting such as whether resources were all ready or progress lost to rollback. It cannot be multiplied directly with 30%.' },
  b: { kind: 'No complete goodput can be derived from this', unit: '%: a busy rate defined by some device counter', why: 'A busy rate only says how active the device was during the sampling window. It does not say whether all resources were ready together, whether progress was rolled back, or how far execution was from ideal, and it does not include statistical efficiency.', miss: 'It lacks SG, RG, an ideal-work model (PG) and statistical efficiency. At most it is a diagnostic clue.' },
};
export function initI07() {
  const box = $('#I07'); if (!box) return;
  const out = $('.i07-out', box);
  const group = $('.i07-sel', box);
  $$('button', group).forEach((b) => b.addEventListener('click', () => {
    $$('button', group).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const d = I07[b.dataset.v];
    out.innerHTML = `<p><strong>Verdict: ${d.kind}</strong></p><dl><dt>Unit</dt><dd>${d.unit}</dd><dt>Reason</dt><dd>${d.why}</dd><dt>What is missing</dt><dd>${d.miss}</dd></dl>`;
  }));
}

/* ---------- I08: MFU vs HFU ---------- */
export function initI08() {
  const box = $('#I08'); if (!box) return;
  const presets = [{ n: 'A', extra: 0, t: 2 }, { n: 'B', extra: 50, t: 2 }, { n: 'C', extra: 0, t: 1.6 }];
  const svg = $('.i08-viz', box), out = $('.i08-out', box);
  const H = hatches(svg, 'I08');
  const X0 = 80, K = 2;
  T(svg, 8, 50, 'Capacity', 'lbl-b').style.fontSize = '14px'; T(svg, 8, 68, 'peak × t', 'lbl-tag');
  const cap = rect(svg, X0, 26, 0, 52, { rx: 6, class: 'cap-box' });
  const nec = rect(svg, X0 + 3, 30, 100 * K, 44, { rx: 3, class: 'f-prod' });
  T(svg, X0 + 50 * K, 57, 'Required 100', 'lbl-b lbl-inv', 'middle');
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
    set(extT, { text: p.extra ? `Extra recompute ${p.extra}` : '' });
    set(capT, { x: (X0 + capF * K + 14).toFixed(1), text: `${fmt(capF)} TFLOP` });
    set(tT, { text: `t = ${fmt(p.t)} s · capacity = 100 TFLOP/s × ${fmt(p.t)} s` });
    const hfuLine = `<dt>HFU</dt><dd>F<sub>executed</sub> / (100 × ${fmt(p.t)}) = ${fmt(fexec)} / ${fmt(capF)} = <b>${pct(hfu)}</b></dd>`;
    if (view === 'hfu') {
      out.innerHTML = `<dl>${hfuLine}</dl><p class="small">Looking at HFU alone, B's 75% seems highest. What you cannot see here: how much of the numerator is extra recomputation, whether MFU changed, and how long the same work took. A single HFU number does not show that a system is more efficient.</p>`;
    } else {
      out.innerHTML = `<dl><dt>Time</dt><dd>t = <b>${fmt(p.t)} s</b></dd>
        <dt>MFU</dt><dd>F<sub>model</sub> / (100 × ${fmt(p.t)}) = 100 / ${fmt(capF)} = <b>${pct(mfu)}</b></dd>${hfuLine}</dl>
        <p class="small">Same denominator (peak × time), different numerators: MFU counts only required model work, while HFU also counts extra recomputation. ${p.extra ? 'Here, everything by which HFU exceeds MFU comes from extra recomputation.' : 'With no extra work the two are equal.'}</p>`;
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
    { k: 'exec', name: 'Exec time', u: 'h', f: (p) => p.exec, how: (p) => `${p.exec} h` },
    { k: 'jct', name: 'JCT', u: 'h', f: (p) => p.q + p.exec, how: (p) => `queue ${p.q} + exec ${p.exec} = ${p.q + p.exec} h` },
    { k: 'gpuh', name: 'GPU-hours', u: 'GPU-h', f: (p) => p.gpu * p.exec, how: (p) => `${p.gpu} × ${p.exec} = ${p.gpu * p.exec} GPU-h` },
    { k: 'cost', name: 'Resource cost', u: 'currency units', f: (p) => p.gpu * p.exec * PRICE, how: (p) => `${p.gpu * p.exec} GPU-h × ${PRICE} = ${fmt(p.gpu * p.exec * PRICE)}` },
    { k: 'energy', name: 'Facility energy', u: 'kWh', f: (p) => p.kw * p.exec * PUE, how: (p) => `IT ${p.kw} kW × ${p.exec} h = ${fmt(p.kw * p.exec)} kWh; × PUE ${PUE} = ${fmt(p.kw * p.exec * PUE)} kWh` },
    { k: 'co2', name: 'Operational CO₂', u: 'kgCO₂e', f: (p) => p.kw * p.exec * PUE * ci, how: (p) => `${fmt(p.kw * p.exec * PUE)} kWh × ${ci} = ${fmt(p.kw * p.exec * PUE * ci)} kgCO₂e` },
  ];
  const render = () => {
    thead.innerHTML = `<tr><th>Plan</th><th>Met</th><th class="num">GPU</th>${cols.map((c) => `<th class="num${c.k === goal ? ' is-col' : ''}">${c.name}<br><span class="small">${c.u}</span></th>`).join('')}</tr>`;
    tbody.innerHTML = plans.map((p) => `<tr class="${p.ok ? '' : 'is-fail'}"><td>${p.n}</td><td>${p.ok ? '✓ Yes' : '✗ No'}</td><td class="num">${p.gpu}</td>${cols.map((c) => {
      let v = fmt(c.f(p));
      if (!p.ok && (c.k === 'exec' || c.k === 'jct')) v = `stopped ${p.exec} h`;
      return `<td class="num${c.k === goal ? ' is-col' : ''}">${v}</td>`;
    }).join('')}</tr>`).join('');
    const c = cols.find((x) => x.k === goal);
    const [A, B] = plans;
    const va = c.f(A), vb = c.f(B);
    const win = va < vb ? 'A' : vb < va ? 'B' : null;
    const verb = goal === 'exec' || goal === 'jct' ? 'is faster' : 'is lower';
    out.innerHTML = `<p><strong>Comparing A and B by “${c.name}”:</strong></p>
      <dl><dt>A</dt><dd>${c.how(A)}</dd><dt>B</dt><dd>${c.how(B)}</dd></dl>
      <p>${win ? `Under these conditions, <b>plan ${win} ${verb}</b> (${fmt(Math.min(va, vb))} vs ${fmt(Math.max(va, vb))} ${c.u}). ` : 'The two are equal. '}Pick a different goal and the answer can change; there is no overall winner here.</p>
      <p class="small">C never reached the quality target; it simply stopped after 4 h, so it is not part of the time-to-target comparison.${goal === 'co2' ? ` Switching CI only changes emissions; energy stays at ${fmt(A.kw * A.exec * PUE)} / ${fmt(B.kw * B.exec * PUE)} kWh.` : ''}</p>`;
  };
  segmented($('.i09-goal', box), (v) => { goal = v; render(); });
  segmented($('.i09-ci', box), (v) => { ci = +v; render(); });
}
