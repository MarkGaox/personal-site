// Hands-on labs I00–I13, the check questions and the derivation stepper.
// All numbers come from calc.js, computed in double precision and rounded only for display.
// Nothing here trains a model or calls a service.
import { s, rect, T, clamp, polyD, arrow, drawArrow } from '../action-models-en/engine.js';
import * as C from './calc.js';
import { sc, fx, pct, pixel, sw } from './draw.js';
import { drawFrameGrid } from './anims-a.js';
import { densityPath, PATHS } from './anims-b.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };
const ui = (id) => $(`#${id} .lab-ui`);
const ln = Math.log;

/** Segmented control: buttons with data-v. Returns { set(value) }. */
function segmented(group, cb) {
  const btns = $$('button', group);
  const set = (v) => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  btns.forEach((b) => b.addEventListener('click', () => { set(b.dataset.v); cb(b.dataset.v); }));
  return { set };
}
const seg = (label, opts, cur) => `<div class="seg-ctl" role="group" aria-label="${label}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div>`;
const slider = (cls, label, min, max, step, value) => `<label class="slider"><span>${label}</span><input type="range" class="${cls}" min="${min}" max="${max}" step="${step}" value="${value}"><output></output></label>`;
/** Axes for a small chart. Returns the two scales. */
function axes(svg, { w = 320, h = 230, x, y, xt = [], yt = [], xl = '', yl = '', pad = [46, 14, 20, 38] }) {
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const [l, r, t, b] = pad;
  const X = sc(x[0], x[1], l, w - r), Y = sc(y[0], y[1], h - b, t);
  s('line', { x1: l, y1: h - b, x2: w - r, y2: h - b, class: 'axis' }, svg);
  s('line', { x1: l, y1: t, x2: l, y2: h - b, class: 'axis' }, svg);
  for (const v of xt) { s('line', { x1: X(v), y1: h - b, x2: X(v), y2: h - b + 4, class: 'tick' }, svg); T(svg, X(v), h - b + 16, String(v).replace('-', '−'), 'tag', 'middle'); }
  for (const v of yt) { s('line', { x1: l - 4, y1: Y(v), x2: l, y2: Y(v), class: 'tick' }, svg); T(svg, l - 7, Y(v) + 4, String(v).replace('-', '−'), 'tag', 'end'); }
  if (xl) T(svg, (l + w - r) / 2, h - 4, xl, 'tag', 'middle');
  if (yl) T(svg, l + 4, t - 6, yl, 'tag');
  return { X, Y };
}
const curve = (f, lo, hi, X, Y, n = 160, cap = Infinity) => {
  const pts = [];
  for (let i = 0; i <= n; i++) { const v = lo + ((hi - lo) * i) / n; pts.push([X(v), Y(Math.min(cap, f(v)))]); }
  return polyD(pts);
};

/* ================= check questions ================= */
export function initQuizzes(root = document) {
  const score = $('.i13-score');
  const results = new Map();
  const showScore = () => {
    if (!score) return;
    const done = [...results.values()];
    score.textContent = done.length ? `Answered correctly: ${done.filter(Boolean).length} of 5 (${done.length} attempted). These are preset exercises.` : 'These are preset exercises. Pick an answer, or open “Show the answer” first.';
  };
  $$('.quiz', root).forEach((q) => {
    const opts = $$('.quiz-opts button', q), fb = $('.quiz-fb', q), retry = $('.quiz-retry', q), ans = $('.quiz-ans', q);
    opts.forEach((b) => b.addEventListener('click', () => {
      const ok = b.hasAttribute('data-correct');
      opts.forEach((x) => {
        x.disabled = true;
        x.classList.toggle('is-correct', x.hasAttribute('data-correct'));
        x.classList.toggle('is-wrong', x === b && !ok);
        if (x === b) x.setAttribute('aria-pressed', 'true');
      });
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ Correct.' : '✗ Not quite.'}</p>${!ok && b.dataset.why ? `<p>${b.dataset.why}</p>` : ''}`;
      fb.hidden = false; retry.hidden = false; ans.open = true;
      if (q.classList.contains('i13-q')) { results.set(q, ok); showScore(); }
      fb.focus({ preventScroll: true });
    }));
    retry.addEventListener('click', () => {
      opts.forEach((x) => { x.disabled = false; x.classList.remove('is-correct', 'is-wrong'); x.removeAttribute('aria-pressed'); });
      fb.hidden = true; fb.innerHTML = ''; retry.hidden = true; ans.open = false;
      opts[0].focus();
    });
  });
  showScore();
}

/* ================= derivation stepper (4.7) ================= */
export function initDeriv() {
  const box = $('#deriv'); if (!box) return;
  const steps = $$('.deriv-steps > li', box);
  const start = $('.deriv-step-btn', box), next = $('.deriv-next', box), all = $('.deriv-all', box), count = $('.deriv-count', box);
  let k = steps.length;
  const show = () => {
    steps.forEach((li, i) => { li.hidden = i >= k; li.classList.toggle('is-current', i === k - 1 && k < steps.length); });
    const stepping = k < steps.length;
    next.hidden = !stepping; all.hidden = !stepping;
    start.textContent = stepping || start.dataset.used ? 'Start again from step 1' : 'Step through the derivation';
    count.textContent = stepping ? `Step ${k} of ${steps.length}` : '';
  };
  start.addEventListener('click', () => { k = 1; start.dataset.used = '1'; show(); });
  next.addEventListener('click', () => { k = Math.min(steps.length, k + 1); show(); if (k === steps.length) start.focus(); });
  all.addEventListener('click', () => { k = steps.length; show(); start.focus(); });
  show();
}

/* ================= I00 two directions ================= */
export function initI00() {
  const box = ui('I00'); if (!box) return;
  box.innerHTML = `${seg('Direction', [['gen', 'Generate a frame'], ['exp', 'Explain this frame']], 'gen')}
    <svg class="lab-viz viz-sm" role="img" aria-label="Switch, light and pixel with the direction of the question"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const svg = $('svg', box), panel = $('.lab-panel', box);
  const draw = (mode) => {
    clear(svg); svg.setAttribute('viewBox', '0 0 320 120');
    const gen = mode === 'gen';
    sw(svg, 30, 38, true, gen);
    T(svg, 53, 28, 'hidden z', 'tag', 'middle');
    pixel(svg, 246, 31, 36, true);
    T(svg, 264, 22, 'observed x', 'tag', 'middle');
    if (!gen) { rect(svg, 22, 32, 62, 34, { rx: 8, class: 'cover' }); T(svg, 53, 55, '?', 'lbl-b', 'middle'); T(svg, 53, 82, 'covered', 'tag', 'middle'); }
    const hl = gen ? [24, 32, 58, 34] : [240, 25, 48, 48];
    rect(svg, ...hl, { rx: 8, class: 'hl-ring' });
    const a = gen ? arrow(svg, 96, 49, 232, 49, 'arrow a-lik') : arrow(svg, 232, 49, 96, 49, 'arrow a-post a-dash');
    drawArrow(a, 1);
    T(svg, 164, 40, gen ? 'p(x | z)' : 'p(z | x)', gen ? 'lbl-b t-lik' : 'lbl-b t-post', 'middle');
    T(svg, 164, 106, gen ? 'known: the switch → asked: the pixel' : 'known: the pixel → asked: the switch', 'tag', 'middle');
    panel.innerHTML = gen
      ? '<p><strong>Generate a frame.</strong> The switch is known. The question runs left to right: how likely is each pixel reading? That is the likelihood <b>p(x | z)</b>. With the light on, the pixel reads BRIGHT 80% of the time.</p>'
      : '<p><strong>Explain this frame.</strong> The pixel is known and the switch is covered. The question runs backwards: how likely is each switch state? That is the posterior <b>p(z | x)</b>. Section 4.5 works it out by counting frames.</p>';
  };
  segmented($('.seg-ctl', box), draw);
  draw('gen');
}

/* ================= I01 two code assignments ================= */
export function initI01() {
  const box = ui('I01'); if (!box) return;
  box.innerHTML = `${seg('Trained pair', [['A', 'Pair A'], ['B', 'Pair B']], 'A')}
    <div class="lab-bar"><button type="button" class="btn i01-try">Try z = 0</button>
    <label><input type="checkbox" class="i01-lin"> Assume the decoder interpolates linearly between its two codes</label>
    <button type="button" class="link-btn i01-reset">Reset</button></div>
    <svg class="lab-viz" role="img" aria-label="Codes on a shared global axis and a local zoom"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const svg = $('svg', box), panel = $('.lab-panel', box), lin = $('.i01-lin', box);
  const PAIRS = { A: { codes: [-4, 4], zoom: [-6, 6] }, B: { codes: [100, 101], zoom: [98, 103] } };
  let pair = 'A', tried = false;
  const draw = () => {
    clear(svg); svg.setAttribute('viewBox', '0 0 320 190');
    const p = PAIRS[pair], G = sc(-10, 110, 24, 296), Z = sc(p.zoom[0], p.zoom[1], 24, 296);
    T(svg, 24, 22, 'Global axis (both pairs use this scale)', 'tag');
    s('line', { x1: 24, y1: 50, x2: 296, y2: 50, class: 'axis' }, svg);
    for (const v of [0, 50, 100]) { s('line', { x1: G(v), y1: 50, x2: G(v), y2: 55, class: 'tick' }, svg); T(svg, G(v), 70, String(v), 'tag', 'middle'); }
    p.codes.forEach((z) => s('circle', { cx: G(z), cy: 50, r: 5, class: 'dot-z' }, svg));
    T(svg, G((p.codes[0] + p.codes[1]) / 2), 38, 'trained codes', 'tag t-q', 'middle');
    T(svg, 24, 104, `Local zoom: ${fx(p.zoom[0], 0)} to ${fx(p.zoom[1], 0)}`, 'tag');
    s('line', { x1: 24, y1: 140, x2: 296, y2: 140, class: 'axis' }, svg);
    p.codes.forEach((z, i) => {
      s('circle', { cx: Z(z), cy: 140, r: 6, class: 'dot-z' }, svg);
      pixel(svg, Z(z) - 10, 112, 20, i === 1, false);
      T(svg, Z(z), 160, `z = ${fx(z, 0)}`, 'tag t-q', 'middle');
      T(svg, Z(z), 176, i ? 'BRIGHT' : 'DARK', 'tag', 'middle');
    });
    if (tried) {
      s('circle', { cx: G(0), cy: 50, r: 9, class: 'hl-ring' }, svg);
      T(svg, G(0), 90, 'z = 0', 'tag t-acc', 'middle');
      if (pair === 'A') { s('circle', { cx: Z(0), cy: 140, r: 9, class: 'hl-ring' }, svg); T(svg, Z(0), 126, '?', 'lbl-b t-acc', 'middle'); }
      else T(svg, 296, 104, '← z = 0 is off this zoom', 'tag t-acc', 'end');
    }
    const [zd, zb] = p.codes;
    let out = `<p><strong>Pair ${pair}.</strong> dark → z = ${fx(zd, 0)}, bright → z = ${fx(zb, 0)}. Both training images reconstruct with error 0.</p>`;
    if (tried && !lin.checked) out += '<p>Decoder output at z = 0: <b>?</b> Neither training image constrains this point, so the lab does not draw a pixel for it.</p>';
    if (tried && lin.checked) {
      const v = (0 - zd) / (zb - zd);
      out += `<p><span class="scope">Assumed function, not learned</span><br>brightness(z) = (z − z<sub>dark</sub>) / (z<sub>bright</sub> − z<sub>dark</sub>), with dark = 0 and bright = 1.</p>
        <p>At z = 0: (0 − (${fx(zd, 0)})) / (${fx(zb, 0)} − (${fx(zd, 0)})) = <b>${fx(v, 2)}</b>. ${v >= 0 && v <= 1 ? 'Under this assumption that is a mid-gray pixel. The training data did not ask for it; the assumption did.' : 'That is far outside the valid range from 0 to 1. The assumption gives nonsense this far from the trained codes.'}</p>`;
    }
    if (!tried) out += '<p>Press “Try z = 0” to ask the decoder about a code it never saw.</p>';
    panel.innerHTML = out;
  };
  const sg = segmented($('.seg-ctl', box), (v) => { pair = v; draw(); });
  $('.i01-try', box).addEventListener('click', () => { tried = true; draw(); });
  lin.addEventListener('change', () => { if (lin.checked) tried = true; draw(); });
  $('.i01-reset', box).addEventListener('click', () => { pair = 'A'; tried = false; lin.checked = false; sg.set('A'); draw(); });
  draw();
}

/* ================= I02 expectation vs running average ================= */
export function initI02() {
  const box = ui('I02'); if (!box) return;
  box.innerHTML = `${slider('i02-p', 'P(heads)', 0, 1, 0.01, 0.9)}
    <div class="lab-bar"><button type="button" class="btn" data-n="1">Draw 1</button><button type="button" class="btn" data-n="10">Draw 10</button><button type="button" class="btn" data-n="1000">Draw 1,000</button><button type="button" class="link-btn i02-reset">Reset</button></div>
    <svg class="lab-viz" role="img" aria-label="Running average of the payout against the expected payout"></svg>
    <div class="lab-panel" aria-live="polite"></div>
    <p class="small"><span class="scope">Preset example</span> The animation’s ten tosses are fixed: H H H T H H H H T H, so 80 / 10 = 8. They are not drawn here.</p>`;
  const inp = $('.i02-p', box), out = $('output', box), svg = $('svg', box), panel = $('.lab-panel', box);
  let p = 0.9, n = 0, heads = 0, means = [];
  const draw = () => {
    out.textContent = p.toFixed(2);
    clear(svg);
    const xmax = Math.max(10, n);
    const { X, Y } = axes(svg, { x: [1, xmax], y: [0, 10], xt: [1, xmax], yt: [0, 5, 10], xl: 'number of tosses', yl: 'average payout' });
    const e = C.expectedPayout(p);
    s('line', { x1: X(1), y1: Y(e), x2: X(xmax), y2: Y(e), class: 'ln ln-acc ln-dash ln-thin' }, svg);
    T(svg, X(xmax), Y(e) + (e > 5 ? 14 : -6), `expectation = ${fx(e, 2)}`, 'tag t-acc', 'end');
    if (n > 1) s('path', { d: polyD(means.map((m, i) => [X(i + 1), Y(m)])), class: 'ln ln-q ln-thin' }, svg);
    if (n) s('circle', { cx: X(n), cy: Y(means[n - 1]), r: 3.5, class: 'f-q' }, svg);
    panel.innerHTML = `<p>Expectation under this coin: ${fx(p, 2)} × 10 + ${fx(1 - p, 2)} × 0 = <b>${fx(e, 2)}</b> points. It does not depend on the draws.</p>
      <p>${n ? `Your draws: ${heads.toLocaleString('en-US')} heads in ${n.toLocaleString('en-US')} tosses. Sample average = ${(heads * 10).toLocaleString('en-US')} / ${n.toLocaleString('en-US')} = <b>${fx((heads * 10) / n, 3)}</b> points.` : 'No draws yet. Press a Draw button.'}</p>`;
  };
  const reset = () => { n = 0; heads = 0; means = []; };
  inp.addEventListener('input', () => { p = +inp.value; reset(); draw(); });
  $$('button[data-n]', box).forEach((b) => b.addEventListener('click', () => {
    for (let i = 0; i < +b.dataset.n; i++) { if (Math.random() < p) heads++; n++; means.push((heads * 10) / n); }
    draw();
  }));
  $('.i02-reset', box).addEventListener('click', () => { p = 0.9; inp.value = 0.9; reset(); draw(); });
  draw();
}

/* ================= I03 log loss on ten fixed flips ================= */
export function initI03() {
  const box = ui('I03'); if (!box) return;
  box.innerHTML = `${slider('i03-q', 'Predicted Q(heads)', 0.01, 0.99, 0.01, 0.9)}
    <div class="lab-bar"><button type="button" class="btn i03-fair">Predict 50/50</button></div>
    <div class="coins" role="group" aria-label="Ten fixed outcomes; pick one to see its loss">${C.FAIR_TEN.map((u, i) => `<button type="button" class="coin-btn ${u === 'H' ? 'is-h' : 'is-t'}" data-i="${i}" aria-pressed="false" aria-label="Flip ${i + 1}: ${u === 'H' ? 'heads' : 'tails'}">${u}</button>`).join('')}</div>
    <svg class="lab-viz" role="img" aria-label="Average log loss on these ten flips as a function of the predicted probability of heads"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const inp = $('.i03-q', box), out = $('output', box), svg = $('svg', box), panel = $('.lab-panel', box);
  let q = 0.9, sel = -1;
  const draw = () => {
    out.textContent = q.toFixed(2);
    clear(svg);
    const { X, Y } = axes(svg, { x: [0, 1], y: [0, 2.5], xt: [0, 0.5, 1], yt: [0, 1, 2], xl: 'predicted probability of heads, Q(H)', yl: 'average log loss (nats)' });
    s('path', { d: curve((v) => C.avgLogLoss(C.FAIR_TEN, v), 0.01, 0.99, X, Y, 196, 2.5), class: 'ln ln-q' }, svg);
    s('line', { x1: X(0.5), y1: Y(0), x2: X(0.5), y2: Y(ln(2)), class: 'ln ln-mut ln-dot ln-thin' }, svg);
    T(svg, X(0.5) + 6, Y(0.2), 'lowest: 0.6931 at 0.5', 'tag');
    const L = C.avgLogLoss(C.FAIR_TEN, q);
    s('circle', { cx: X(q), cy: Y(Math.min(2.5, L)), r: 5, class: 'f-acc' }, svg);
    const lh = C.logLoss(q), lt = C.logLoss(1 - q);
    let detail = '<p>Pick a coin above to expand its term.</p>';
    if (sel >= 0) { const u = C.FAIR_TEN[sel]; detail = `<p>Flip ${sel + 1} landed <b>${u === 'H' ? 'heads' : 'tails'}</b>. Its loss is −ln Q(${u}) = −ln(${fx(u === 'H' ? q : 1 - q, 2)}) = <b>${fx(u === 'H' ? lh : lt)}</b> nats.</p>`; }
    panel.innerHTML = `${detail}<p>All ten: (5 × ${fx(lh)} + 5 × ${fx(lt)}) / 10 = <b>${fx(L)}</b> nats per flip.${L > 2.5 ? ' The dot is drawn at the top edge of the chart; the value in this line is exact.' : ''}</p>`;
    $$('.coin-btn', box).forEach((b, i) => b.setAttribute('aria-pressed', String(i === sel)));
  };
  inp.addEventListener('input', () => { q = +inp.value; draw(); });
  $('.i03-fair', box).addEventListener('click', () => { q = 0.5; inp.value = 0.5; draw(); });
  $$('.coin-btn', box).forEach((b) => b.addEventListener('click', () => { sel = sel === +b.dataset.i ? -1 : +b.dataset.i; draw(); }));
  draw();
}

/* ================= I04 KL in both orders ================= */
export function initI04() {
  const box = ui('I04'); if (!box) return;
  box.innerHTML = `${slider('i04-p', 'P(heads)', 0.01, 0.99, 0.01, 0.5)}${slider('i04-q', 'Q(heads)', 0.01, 0.99, 0.01, 0.9)}
    <div class="lab-bar"><button type="button" class="btn i04-match">Match P</button><button type="button" class="link-btn i04-reset">Reset</button></div>
    <div class="i04-out" aria-live="polite"></div>
    <details class="howto"><summary>What if Q gives tails zero?</summary>
      <p>Take Q = (1, 0) while P still gives tails 0.5. The tails term of KL(P‖Q) is 0.5 · ln(0.5 / 0), which is infinite, so KL(P‖Q) = ∞: an outcome P produces half the time was declared impossible.</p>
      <p>In the other order, KL(Q‖P) = 1 · ln(1 / 0.5) + 0 · ln(0 / 0.5) = 0.6931, using the convention 0 · ln 0 = 0. The sliders stop at 0.01 and 0.99, so this lab never has to print a NaN.</p></details>`;
  const ip = $('.i04-p', box), iq = $('.i04-q', box), outs = $$('output', box), out = $('.i04-out', box);
  let p = 0.5, q = 0.9;
  const sbar = (v) => `<span class="sbar" aria-hidden="true"><i class="${v < 0 ? 'neg' : 'pos'}" style="width:${clamp(Math.abs(v) / 4, 0, 0.5) * 100}%"></i></span>`;
  const table = (name, a, b, an, bn) => {
    const k = C.klTerms(a, b);
    const row = (o, w, v, t) => `<tr><th scope="row">${o}</th><td class="num">${fx(w, 2)}</td><td class="num i04-lr"><span>ln(${fx(w, 2)}/${fx(v, 2)})</span> <span>= ${fx(ln(w / v))}</span></td><td class="num">${fx(t)}</td><td>${sbar(t)}</td></tr>`;
    return `<div class="i04-col"><p class="i04-h"><strong>${name}</strong> <span class="small">weights from ${an}</span></p>
      <div class="table-wrap"><table class="data"><thead><tr><th scope="col">Outcome</th><th scope="col" class="num">Weight ${an}</th><th scope="col" class="num">ln(${an}/${bn})</th><th scope="col" class="num">Term</th><th scope="col"><span class="sr-only">Signed bar</span></th></tr></thead>
      <tbody>${row('Heads', a, b, k.t1)}${row('Tails', 1 - a, 1 - b, k.t0)}</tbody></table></div>
      <p class="sum">${fx(k.t1)} ${k.t0 < 0 ? '−' : '+'} ${fx(Math.abs(k.t0))} = <b>${fx(Math.max(0, k.total))}</b> nats</p></div>`;
  };
  const draw = () => {
    outs[0].textContent = p.toFixed(2); outs[1].textContent = q.toFixed(2);
    out.innerHTML = `<div class="i04-cols">${table('KL(P‖Q)', p, q, 'P', 'Q')}${table('KL(Q‖P)', q, p, 'Q', 'P')}</div>
      <p class="small">${p === q ? 'P and Q coincide: every log ratio is ln 1 = 0, so both totals are 0.' : 'The two totals differ because each order averages under a different distribution.'}</p>`;
  };
  ip.addEventListener('input', () => { p = +ip.value; draw(); });
  iq.addEventListener('input', () => { q = +iq.value; draw(); });
  $('.i04-match', box).addEventListener('click', () => { q = p; iq.value = q; draw(); });
  $('.i04-reset', box).addEventListener('click', () => { p = 0.5; q = 0.9; ip.value = p; iq.value = q; draw(); });
  draw();
}

/* ================= I05 which frames stay in the room ================= */
export function initI05() {
  const box = ui('I05'); if (!box) return;
  box.innerHTML = `${seg('Condition', [['on', 'Given ON'], ['bright', 'Given BRIGHT'], ['dark', 'Given DARK']], 'on')}
    <div class="lab-bar"><label><input type="checkbox" class="i05-better"> Better sensor: only 4 reflection frames</label></div>
    <div class="lab-row"><svg class="i05-grid" role="img" aria-label="100 frames; the selected ones form the denominator and the ticked ones the numerator"></svg>
    <div class="lab-col"><div class="lab-panel" aria-live="polite"></div></div></div>
    <p class="small">Filled = BRIGHT, hollow = DARK, dot = light ON. Outlined frames are the denominator; ticked frames are the numerator.</p>`;
  const svg = $('svg', box), panel = $('.lab-panel', box), better = $('.i05-better', box);
  let given = 'on';
  const draw = () => {
    const fb = better.checked ? 4 : 8, c = C.frameCounts(fb), r = C.conditional(given, fb);
    clear(svg); svg.setAttribute('viewBox', '0 0 268 268');
    const cells = drawFrameGrid(svg, 5, 5, 26, fb);
    cells.forEach((cell, i) => {
      const k = cell.kind;
      const den = given === 'on' ? k.on : given === 'bright' ? k.bright : !k.bright;
      const num = den && (given === 'on' ? k.bright : k.on);
      cell.sel.setAttribute('opacity', den ? 1 : 0); cell.sel.style.visibility = den ? '' : 'hidden';
      cell.tick.setAttribute('opacity', num ? 1 : 0); cell.tick.style.visibility = num ? '' : 'hidden';
      cell.firstChild.setAttribute('opacity', den ? 1 : 0.3);
      s('title', { text: `Frame ${i + 1}: light ${k.on ? 'ON' : 'OFF'}, pixel ${k.bright ? 'BRIGHT' : 'DARK'}` }, cell);
    });
    const hr = given === 'on' ? 0 : -1, hc = given === 'bright' ? 0 : given === 'dark' ? 1 : -1;
    const cell = (v, rr, cc) => `<td class="num${rr === hr || cc === hc ? ' is-hl' : ''}">${v}</td>`;
    const words = { on: ['bright frames among them', 'frames with the light ON'], bright: ['light-ON frames among them', 'BRIGHT frames'], dark: ['light-ON frames among them', 'DARK frames'] }[given];
    panel.innerHTML = `<p><strong>${r.label}</strong></p>
      <p>Denominator: the ${words[1]}, <b>${r.den}</b>.<br>Numerator: the ${words[0]}, <b>${r.num}</b>.</p>
      <p class="frac"><b>${r.num} / ${r.den} = ${pct(r.num / r.den, 2)}</b></p>
      <div class="table-wrap"><table class="data mini"><thead><tr><th></th><th class="num">Bright</th><th class="num">Dark</th><th class="num">All</th></tr></thead><tbody>
      <tr><th scope="row">On</th>${cell(c.onBright, 0, 0)}${cell(c.onDark, 0, 1)}${cell(c.on, 0, 2)}</tr>
      <tr><th scope="row">Off</th>${cell(c.offBright, 1, 0)}${cell(c.offDark, 1, 1)}${cell(c.off, 1, 2)}</tr>
      <tr><th scope="row">All</th>${cell(c.bright, 2, 0)}${cell(c.dark, 2, 1)}${cell(c.all, 2, 2)}</tr></tbody></table></div>
      ${better.checked ? '<p class="small">Better sensor: 4 of the 80 light-off frames are bright, so there are 20 bright frames in all.</p>' : ''}`;
  };
  segmented($('.seg-ctl', box), (v) => { given = v; draw(); });
  better.addEventListener('change', draw);
  draw();
}

/* ================= I06 hide the posterior ================= */
export function initI06() {
  const box = ui('I06'); if (!box) return;
  box.innerHTML = `<div class="lab-bar"><label><input type="checkbox" class="i06-show"> Show exact answer</label></div>
    <div class="i06-table" aria-live="polite"></div>
    <p class="small" style="margin-top:1rem">Latent coordinates in a naive grid with ten values each:</p>
    ${seg('Number of latent coordinates', [['1', '1'], ['2', '2'], ['8', '8'], ['128', '128']], '1')}
    <div class="lab-panel i06-grid" aria-live="polite"></div>`;
  const show = $('.i06-show', box), tbl = $('.i06-table', box), grid = $('.i06-grid', box);
  const draw = () => {
    const on = show.checked, cov = '<td class="num is-cov" colspan="2">? covered</td>';
    tbl.innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th scope="col">Bright frame, x = 1</th><th scope="col" class="num">z = ON</th><th scope="col" class="num">z = OFF</th></tr></thead><tbody>
      <tr><th scope="row" class="c-prior">Prior p(z)</th><td class="num">0.2</td><td class="num">0.8</td></tr>
      <tr><th scope="row" class="c-lik">Likelihood p(x = 1 | z)</th><td class="num">0.8</td><td class="num">0.1</td></tr>
      <tr><th scope="row">Product p(x = 1 | z) p(z)</th><td class="num">0.16</td><td class="num">0.08</td></tr>
      <tr><th scope="row">Evidence p(x = 1), the denominator</th>${on ? '<td class="num" colspan="2">0.16 + 0.08 = 0.24</td>' : cov}</tr>
      <tr><th scope="row" class="c-post">Posterior p(z | x = 1)</th>${on ? '<td class="num">0.6667</td><td class="num">0.3333</td>' : cov}</tr>
      <tr><th scope="row" class="c-q">Encoder q(z | x = 1)</th><td class="num">0.6</td><td class="num">0.4</td></tr></tbody></table></div>
      <p class="small">What q is for: it supplies the distribution we average under when we estimate the objective in 4.7. Averaging the likelihood under q gives 0.6 × 0.8 + 0.4 × 0.1 = 0.52, which is not the evidence 0.24. In general that average does not recover the evidence.</p>`;
  };
  const drawGrid = (d) => {
    grid.innerHTML = `<p><span class="scope">Naive grid</span> ${d} coordinate${d === '1' ? '' : 's'} × 10 values each = 10<sup>${d}</sup> = <b>${C.gridPoints(+d)}</b> grid points to evaluate.</p><p class="small">This counts the cells of a brute-force grid. It is not the number of samples a VAE needs; a VAE typically draws one z per image per step.</p>`;
  };
  show.addEventListener('change', draw);
  segmented($('.seg-ctl', box), drawGrid);
  draw(); drawGrid('1');
}

/* ================= I07 the two KLs ================= */
export function initI07() {
  const box = ui('I07'); if (!box) return;
  box.innerHTML = `${slider('i07-a', 'Encoder says ON: a = q(z = 1 | x = 1)', 0.001, 0.999, 0.001, 0.6)}
    ${seg('Exact presets', [['prior', 'Prior 20%'], ['enc', 'Encoder 60%'], ['post', 'Posterior ⅔'], ['conf', 'Confident 90%']], 'enc')}
    <div class="lab-bar"><button type="button" class="link-btn i07-reset">Reset to the standard bright-pixel case</button></div>
    <div class="viz-pair"><svg class="lab-viz i07-loss" role="img" aria-label="R, K and R plus K as functions of the encoder probability a"></svg>
    <svg class="lab-viz i07-gap" role="img" aria-label="ELBO and log evidence on a signed axis, with the gap between them"></svg></div>
    <div class="lab-panel" aria-live="polite"></div>`;
  const inp = $('.i07-a', box), out = $('output', box), sLoss = $('.i07-loss', box), sGap = $('.i07-gap', box), panel = $('.lab-panel', box);
  const PRE = { prior: C.PRIOR_ON, enc: 0.6, post: C.POSTERIOR_ON, conf: 0.9 };
  let a = 0.6;                                                   // one float shared by the slider and the buttons; ⅔ is stored as 2/3
  const sg = segmented($('.seg-ctl', box), (v) => { a = PRE[v]; inp.value = a; draw(); });
  function draw() {
    const v = C.brightFrame(a);
    out.textContent = pct(a, 1);
    sg.set(Object.keys(PRE).find((k) => PRE[k] === a) || '');
    // loss terms
    clear(sLoss);
    const { X, Y } = axes(sLoss, { h: 250, x: [0, 1], y: [0, 2.6], xt: [0, 0.2, 0.5, 1], yt: [0, 1, 2], xl: 'encoder probability a', yl: 'nats' });
    const f = (k) => (x) => C.brightFrame(x)[k];
    s('path', { d: curve(f('R'), 0.001, 0.999, X, Y, 200, 2.6), class: 'ln ln-lik ln-thin' }, sLoss);
    s('path', { d: curve(f('K'), 0.001, 0.999, X, Y, 200, 2.6), class: 'ln ln-prior' }, sLoss);
    s('path', { d: curve(f('loss'), 0.001, 0.999, X, Y, 200, 2.6), class: 'ln ln-q ln-thick' }, sLoss);
    T(sLoss, X(0.03), Y(2.42), 'R', 'tag t-lik'); T(sLoss, X(0.97), Y(1.52), 'K', 'tag t-prior', 'end'); T(sLoss, X(0.36), Y(1.82), 'R + K', 'tag t-q');
    s('line', { x1: X(0.2), y1: Y(0), x2: X(0.2), y2: Y(0.62), class: 'ln ln-prior ln-thin' }, sLoss);
    T(sLoss, X(0.2) + 4, Y(0.42), 'K = 0', 'tag t-prior');
    s('line', { x1: X(2 / 3), y1: Y(0), x2: X(2 / 3), y2: Y(0.34), class: 'ln ln-post ln-thin' }, sLoss);
    T(sLoss, X(2 / 3) + 4, Y(0.14), 'G = 0', 'tag t-post');
    s('line', { x1: X(a), y1: Y(0), x2: X(a), y2: Y(Math.min(2.6, v.loss)), class: 'ln ln-acc ln-thin' }, sLoss);
    for (const [k, c] of [['R', 'f-lik'], ['K', 'f-prior'], ['loss', 'f-q']]) s('circle', { cx: X(a), cy: Y(Math.min(2.6, v[k])), r: 4, class: c }, sLoss);
    // signed axis
    clear(sGap); sGap.setAttribute('viewBox', '0 0 320 250');
    const AX = sc(-2.6, -1.3, 24, 296);
    T(sGap, 24, 24, 'ELBO and log evidence (nats, signed)', 'tag');
    s('line', { x1: 24, y1: 130, x2: 296, y2: 130, class: 'axis' }, sGap);
    for (const t of [-2.5, -2, -1.5]) { s('line', { x1: AX(t), y1: 130, x2: AX(t), y2: 135, class: 'tick' }, sGap); T(sGap, AX(t), 150, fx(t, 1), 'tag', 'middle'); }
    const ex = AX(v.elbo), lx = AX(v.logEvidence);
    s('line', { x1: lx, y1: 84, x2: lx, y2: 136, class: 'ln ln-ev ln-dash' }, sGap);
    T(sGap, 296, 76, `ln p(x) = ${fx(v.logEvidence, 6)}`, 'tag t-ev', 'end');
    T(sGap, 296, 60, 'fixed: it does not depend on a', 'tag', 'end');
    s('line', { x1: ex, y1: 118, x2: lx, y2: 118, class: 'ln ln-post ln-thick' }, sGap);
    s('path', { d: `M${ex} 130 L${ex - 6} 118 L${ex + 6} 118 Z`, class: 'f-q' }, sGap);
    T(sGap, Math.max(ex - 10, 96), 106, `ELBO = ${fx(v.elbo, 6)}`, 'tag t-q', 'end');
    T(sGap, 24, 186, `gap G = ln p(x) − ELBO = ${fx(v.G, 6)}`, 'lbl-num t-post');
    T(sGap, 24, 208, 'The green segment above is the gap.', 'tag');
    T(sGap, 24, 226, 'It is not one of the terms the code adds up.', 'tag');
    const A = fx(a, 4), B = fx(1 - a, 4), id = Math.abs(v.logEvidence - v.elbo - v.G);
    panel.innerHTML = `<p class="mono">R = −${A}·ln 0.8 − ${B}·ln 0.1 = <b>${fx(v.R, 6)}</b><br>
      K = ${A}·ln(${A}/0.2) + ${B}·ln(${B}/0.8) = <b>${fx(v.K, 6)}</b><br>
      ELBO = −R − K = <b>${fx(v.elbo, 6)}</b> &nbsp; loss R + K = <b>${fx(v.loss, 6)}</b><br>
      G = ${A}·ln(${A}/⅔) + ${B}·ln(${B}/⅓) = <b>${fx(v.G, 6)}</b></p>
      <p class="small">Check: |ln p(x) − ELBO − G| = ${id.toExponential(1)} ${id < 1e-10 ? '<span class="ok">✓ below 1e−10</span>' : '<span class="bad">✗</span>'}. Values are computed in double precision from a = ${a === C.POSTERIOR_ON ? '2/3 (exact)' : a}, then rounded for display.</p>
      <p class="small">${a === C.PRIOR_ON ? 'At the prior, K is exactly 0 and the gap is 0.4596: the encoder ignores the pixel.' : a === C.POSTERIOR_ON ? 'At the posterior, the gap is exactly 0 and K is still 0.510826: that is what using the bright pixel costs.' : v.loss > C.brightFrame(0.6).loss && a > 2 / 3 ? 'Past ⅔, R keeps falling but K rises faster, so the loss goes up.' : 'Two different zeros: K vanishes at 20%, G vanishes at ⅔.'}</p>`;
  }
  inp.addEventListener('input', () => { a = +inp.value; draw(); });
  $('.i07-reset', box).addEventListener('click', () => { a = 0.6; inp.value = a; draw(); });
  draw();
}

/* ================= I08 fit the width ================= */
export function initI08() {
  const box = ui('I08'); if (!box) return;
  box.innerHTML = `${slider('i08-mu', 'Encoder mean μ', -2, 3, 0.05, 1)}${slider('i08-sg', 'Encoder standard deviation σ', 0.2, 2, 0.01, 0.5)}
    <div class="lab-bar"><button type="button" class="btn i08-prior">Match prior</button><button type="button" class="btn i08-post">Match posterior</button><button type="button" class="link-btn i08-reset">Reset</button></div>
    <svg class="lab-viz" role="img" aria-label="Prior, posterior and encoder densities over z on shared axes"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const im = $('.i08-mu', box), is = $('.i08-sg', box), outs = $$('output', box), svg = $('svg', box), panel = $('.lab-panel', box);
  let mu = 1, sigma = 0.5;
  const draw = () => {
    const v = C.gaussFrame(mu, sigma);
    outs[0].textContent = fx(mu, 2); outs[1].textContent = `${fx(sigma, 4)} (σ² = ${fx(v.v, 4)})`;
    clear(svg);
    const lo = Math.min(-4, Math.floor(mu - 4 * sigma)), hi = Math.max(5, Math.ceil(mu + 4 * sigma));
    const top = Math.max(1, Math.ceil(C.normalPdf(mu, mu, sigma) * 10.5) / 10);
    const xt = []; for (let t = Math.ceil(lo / 2) * 2; t <= hi; t += 2) xt.push(t);
    const { X, Y } = axes(svg, { w: 640, h: 250, x: [lo, hi], y: [0, top], xt, yt: [0, top / 2, top].map((t) => +t.toFixed(2)), xl: 'z', yl: 'density (same axes for all three curves)' });
    s('path', { d: densityPath(0, 1, X, Y, lo, hi, 240), class: 'ln ln-prior' }, svg);
    s('path', { d: densityPath(C.POST_MU, Math.sqrt(C.POST_VAR), X, Y, lo, hi, 240), class: 'ln ln-post' }, svg);
    s('path', { d: densityPath(mu, sigma, X, Y, lo, hi, 240), class: 'ln ln-q' }, svg);
    [['ln-prior', 'prior N(0, 1)', 't-prior'], ['ln-post', 'posterior N(1, 0.5)', 't-post'], ['ln-q', `encoder N(${fx(mu, 2)}, ${fx(v.v, 4)})`, 't-q']].forEach(([c, t, tc], i) => {
      s('line', { x1: 452, y1: 30 + i * 18, x2: 476, y2: 30 + i * 18, class: 'ln ' + c }, svg);
      T(svg, 482, 34 + i * 18, t, 'tag ' + tc);
    });
    const id = Math.abs(v.R + v.K - v.nllEvidence - v.G);
    panel.innerHTML = `<p class="mono">R = ½(ln 2π + (2 − μ)² + σ²) = <b>${fx(v.R, 6)}</b><br>
      K = ½(μ² + σ² − 1 − ln σ²) = <b>${fx(v.K, 6)}</b><br>
      loss R + K = <b>${fx(v.loss, 6)}</b> &nbsp; floor −ln p(2) = ${fx(v.nllEvidence, 6)}<br>
      gap G = <b>${fx(v.G, 6)}</b></p>
      <p class="small">Check: |R + K − (−ln p(2)) − G| = ${id.toExponential(1)} ${id < 1e-10 ? '<span class="ok">✓ below 1e−10</span>' : '<span class="bad">✗</span>'}. The plot spans z from ${fx(lo, 0)} to ${fx(hi, 0)}, at least four standard deviations either side of the encoder mean.</p>`;
  };
  const setv = (m, sg) => { mu = m; sigma = sg; im.value = m; is.value = sg; draw(); };
  im.addEventListener('input', () => { mu = +im.value; draw(); });
  is.addEventListener('input', () => { sigma = +is.value; draw(); });
  $('.i08-prior', box).addEventListener('click', () => setv(0, 1));
  $('.i08-post', box).addEventListener('click', () => setv(C.POST_MU, Math.sqrt(C.POST_VAR)));
  $('.i08-reset', box).addEventListener('click', () => setv(1, 0.5));
  draw();
}

/* ================= I09 hold the noise still ================= */
export function initI09() {
  const box = ui('I09'); if (!box) return;
  box.innerHTML = `${slider('i09-mu', 'Encoder mean μ', -2, 3, 0.05, 1)}${slider('i09-sg', 'Encoder standard deviation σ', 0.2, 2, 0.01, 0.5)}
    <div class="lab-bar"><label><input type="checkbox" class="i09-freeze" checked> Freeze noise</label>
      <label>ε = <input type="number" class="i09-eps" step="0.1" value="-1.2"></label>
      <button type="button" class="btn i09-resample">Resample</button><button type="button" class="link-btn i09-reset">Reset</button></div>
    ${seg('Parameter for the width gradient', [['sigma', 'Gradient w.r.t. σ'], ['logvar', 'Gradient w.r.t. log variance']], 'sigma')}
    <div class="lab-panel" aria-live="polite"></div>`;
  const im = $('.i09-mu', box), is = $('.i09-sg', box), ie = $('.i09-eps', box), fr = $('.i09-freeze', box), outs = $$('output', box), panel = $('.lab-panel', box);
  let mu = 1, sigma = 0.5, eps = -1.2, mode = 'sigma', seed = 7, drawn = 0;
  const fresh = () => { drawn++; return C.normals(seed + drawn * 7919, 1)[0]; };
  const draw = () => {
    const d = C.oneDraw(mu, sigma, eps), lv = mode === 'logvar';
    outs[0].textContent = fx(mu, 2); outs[1].textContent = fx(sigma, 2);
    const wr = lv ? d.logvar.recon : d.recon.sigma, wk = lv ? d.logvar.kl : d.kl.sigma, wt = lv ? d.logvar.total : d.total.sigma;
    panel.innerHTML = `<p class="mono">z = μ + σ·ε = ${fx(mu, 2)} + ${fx(sigma, 2)}·(${fx(eps, 4)}) = <b>${fx(d.z, 4)}</b><br>
      d = ∂ℓ/∂z = z − 2 = <b>${fx(d.d, 4)}</b></p>
      <div class="table-wrap"><table class="data"><thead><tr><th scope="col">Path</th><th scope="col" class="num">∂ / ∂μ</th><th scope="col" class="num">∂ / ∂${lv ? 'v, v = ln σ²' : 'σ'}</th></tr></thead><tbody>
      <tr><th scope="row" class="c-lik">Through the sample z</th><td class="num">d = ${fx(d.recon.mu, 4)}</td><td class="num">d·ε${lv ? '·σ/2' : ''} = ${fx(wr, 4)}</td></tr>
      <tr><th scope="row" class="c-prior">Directly from the KL</th><td class="num">μ = ${fx(d.kl.mu, 4)}</td><td class="num">(σ − 1/σ)${lv ? '·σ/2' : ''} = ${fx(wk, 4)}</td></tr>
      <tr><th scope="row">Total</th><td class="num"><b>${fx(d.total.mu, 4)}</b></td><td class="num"><b>${fx(wt, 4)}</b></td></tr></tbody></table></div>
      <p class="small">${fr.checked ? 'Noise is frozen: moving μ or σ changes z and the gradients, and ε stays where it is.' : 'Noise is not frozen: every change of μ or σ now also draws a new ε, which is why the numbers jump.'} ${Math.abs(eps) > 3 ? 'This ε is more than three standard deviations out; it is shown as drawn, not clipped.' : ''}</p>`;
  };
  const moved = () => { if (!fr.checked) { eps = fresh(); ie.value = eps.toFixed(4); } draw(); };
  im.addEventListener('input', () => { mu = +im.value; moved(); });
  is.addEventListener('input', () => { sigma = +is.value; moved(); });
  ie.addEventListener('input', () => { const v = parseFloat(ie.value); if (Number.isFinite(v)) { eps = v; draw(); } });
  fr.addEventListener('change', draw);
  $('.i09-resample', box).addEventListener('click', () => { eps = fresh(); ie.value = eps.toFixed(4); draw(); });
  const sg = segmented($('.seg-ctl', box), (v) => { mode = v; draw(); });
  $('.i09-reset', box).addEventListener('click', () => { mu = 1; sigma = 0.5; eps = -1.2; mode = 'sigma'; im.value = 1; is.value = 0.5; ie.value = '-1.2'; fr.checked = true; sg.set('sigma'); draw(); });
  draw();
}

/* ================= I10 one draw versus the expectation ================= */
export function initI10() {
  const box = ui('I10'); if (!box) return;
  box.innerHTML = `<div class="lab-bar"><label>Noise ε for the single draw = <input type="number" class="i10-eps" step="0.1" value="-1.2"></label>
      <button type="button" class="btn i10-two">Use ε = 2</button><button type="button" class="link-btn i10-reset">Reset</button></div>
    <div class="lab-panel i10-one" aria-live="polite"></div>
    <div class="lab-bar"><button type="button" class="btn" data-n="10">Estimate with 10 samples</button><button type="button" class="btn" data-n="100">Estimate with 100 samples</button><button type="button" class="btn" data-n="10000">Estimate with 10,000 samples</button><button type="button" class="btn i10-seed">New seed</button></div>
    <div class="lab-panel i10-est" aria-live="polite"></div>
    <details class="howto" id="I10-reduction"><summary>Reduction bug: sum versus mean over image entries</summary><div class="i10-red"></div></details>`;
  const ie = $('.i10-eps', box), one = $('.i10-one', box), est = $('.i10-est', box);
  const exact = C.gaussFrame(1, 0.5);
  let eps = -1.2, seed = 20261219, rows = new Map();
  const drawOne = () => {
    const d = C.oneDraw(1, 0.5, eps);
    one.innerHTML = `<p><span class="scope">One fixed draw</span> x = 2, μ = 1, σ = 0.5</p>
      <p class="mono">z = 1 + 0.5·(${fx(eps, 4)}) = ${fx(d.z, 4)}<br>NLL = ½(ln 2π + (2 − z)²) = <b>${fx(d.nll, 6)}</b><br>KL (analytic) = <b>${fx(d.K, 6)}</b><br>one-draw loss = <b>${fx(d.loss, 6)}</b></p>
      <p class="small"><span class="scope">Theory</span> exact expected loss = <b>${fx(exact.loss, 6)}</b>; −ln p(x) = ${fx(C.NLL_EVIDENCE, 6)}. ${d.loss < C.NLL_EVIDENCE ? 'This single draw is <b>below</b> −ln p(x). The bound is about the expectation, not about each draw.' : d.loss < exact.loss ? 'This draw is below the expected loss and above −ln p(x).' : 'This draw is above the expected loss.'}</p>`;
  };
  const drawEst = () => {
    const body = [...rows.keys()].sort((a, b) => a - b).map((n) => { const r = rows.get(n); return `<tr><td class="num">${n.toLocaleString('en-US')}</td><td class="num">${fx(r.recon, 6)}</td><td class="num">${fx(r.K, 6)}</td><td class="num"><b>${fx(r.loss, 6)}</b></td><td class="num">${(r.loss - exact.loss >= 0 ? '+' : '') + fx(r.loss - exact.loss, 6)}</td></tr>`; }).join('');
    est.innerHTML = `<p><span class="scope">Empirical</span> seed ${seed}. Each estimate uses the first n values of the same stream of N(0, 1) draws, computes z<sub>i</sub> = 1 + 0.5·ε<sub>i</sub> for each, averages the NLL, and adds the analytic KL once.</p>
      ${body ? `<div class="table-wrap"><table class="data"><thead><tr><th scope="col" class="num">Samples n</th><th scope="col" class="num">Mean NLL</th><th scope="col" class="num">KL</th><th scope="col" class="num">Loss estimate</th><th scope="col" class="num">Minus exact 2.362086</th></tr></thead><tbody>${body}</tbody></table></div>` : '<p>No estimate yet. Press one of the buttons above.</p>'}`;
  };
  ie.addEventListener('input', () => { const v = parseFloat(ie.value); if (Number.isFinite(v)) { eps = v; drawOne(); } });
  $('.i10-two', box).addEventListener('click', () => { eps = 2; ie.value = '2'; drawOne(); });
  $('.i10-reset', box).addEventListener('click', () => { eps = -1.2; ie.value = '-1.2'; seed = 20261219; rows = new Map(); drawOne(); drawEst(); });
  $$('button[data-n]', box).forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.n; rows.set(n, C.estimateLoss(1, 0.5, C.normals(seed, n))); drawEst(); }));
  $('.i10-seed', box).addEventListener('click', () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; rows = new Map(); drawEst(); });
  const r = C.reductionDemo();
  $('.i10-red', box).innerHTML = `<p><span class="scope">Preset example</span> One fixed batch of <code>[8, 3, 64, 64]</code> images. Every entry has the same squared-error term, ½·(0.1)² = ${r.perEntry}, and the KL is ${r.kl} nats per image. The reconstructions are identical in both rows; only the reduction changes.</p>
    <div class="table-wrap"><table class="data"><thead><tr><th scope="col">Reduction over image entries</th><th scope="col" class="num">Reconstruction term</th><th scope="col" class="num">KL</th><th scope="col" class="num">Logged loss</th></tr></thead><tbody>
    <tr><th scope="row">Sum over 12,288 entries</th><td class="num">${fx(r.sum, 2)}</td><td class="num">${fx(r.kl, 2)}</td><td class="num">${fx(r.lossSum, 2)}</td></tr>
    <tr><th scope="row">Mean over 12,288 entries</th><td class="num">${fx(r.mean, 3)}</td><td class="num">${fx(r.kl, 2)}</td><td class="num">${fx(r.lossMean, 3)}</td></tr></tbody></table></div>
    <p class="small">The reconstruction term shrank by a factor of ${r.shrink.toLocaleString('en-US')} with the same images, so relative to it the KL became ${r.shrink.toLocaleString('en-US')} times as strong. This table uses squared error without the Gaussian constant; do not expect it to equal an NLL that includes ½·ln 2π per entry.</p>`;
  drawOne(); drawEst();
}

/* ================= I11 the price of KL ================= */
export function initI11() {
  const box = ui('I11'); if (!box) return;
  const toBeta = (u) => 0.25 * Math.pow(16, u), toU = (b) => Math.log(b / 0.25) / Math.log(16);
  box.innerHTML = `${slider('i11-b', 'β (log scale, 0.25 to 4)', 0, 1, 0.005, 0.5)}
    ${seg('Exact presets', [['0.25', 'β = 0.25'], ['1', 'β = 1'], ['4', 'β = 4']], '1')}
    <svg class="lab-viz" role="img" aria-label="R plus beta K as a function of the encoder probability, with two fixed candidates and the optimum"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const inp = $('.i11-b', box), out = $('output', box), svg = $('svg', box), panel = $('.lab-panel', box);
  let beta = 1;
  const sg = segmented($('.seg-ctl', box), (v) => { beta = +v; inp.value = toU(beta); draw(); });
  function draw() {
    out.textContent = fx(beta, 3);
    sg.set([0.25, 1, 4].includes(beta) ? String(beta) : '');
    clear(svg);
    const L = (a) => C.betaLoss(a, beta).loss, top = 6;
    const { X, Y } = axes(svg, { w: 640, h: 260, x: [0, 1], y: [0, top], xt: [0, 0.2, 0.5, 0.9, 1], yt: [0, 2, 4, 6], xl: 'encoder probability a', yl: 'R(a) + β·K(a), nats' });
    s('path', { d: curve(L, 0.001, 0.999, X, Y, 300, top), class: 'ln ln-q' }, svg);
    const as = C.betaOptimum(beta), c2 = L(0.2), c9 = L(0.9), ls = L(as);
    [[0.2, c2], [0.9, c9]].forEach(([a, v]) => {
      rect(svg, X(a) - 5, Y(Math.min(top, v)) - 5, 10, 10, { class: 'cand' });
    });
    // Labels live in a fixed legend so they never sit on the curve or on each other.
    rect(svg, X(0.03), Y(5.75) - 9, 10, 10, { class: 'cand' });
    T(svg, X(0.03) + 16, Y(5.75), `fixed candidates: L(20%) = ${fx(c2)}, L(90%) = ${fx(c9)}`, 'tag');
    s('circle', { cx: X(0.03) + 5, cy: Y(5.2) - 4, r: 5, class: 'f-acc' }, svg);
    T(svg, X(0.03) + 16, Y(5.2), `optimum over all a: a* = ${pct(as, 2)}, L = ${fx(ls)}`, 'tag t-acc');
    s('circle', { cx: X(as), cy: Y(ls), r: 6, class: 'f-acc' }, svg);
    const slope = C.betaSlope(as, beta);
    panel.innerHTML = `<p><strong>Of the two fixed candidates:</strong> L(20%) = ${fx(c2)} and L(90%) = ${fx(c9)}, so <b>${c2 < c9 ? '20%' : '90%'}</b> wins <em>among these two</em>. Their R and K never change: R = 1.8867, K = 0 and R = 0.4311, K = 1.1457.</p>
      <p><strong>Over all probabilities:</strong> a* = 1 / (1 + 4·8<sup>−1/β</sup>) = <b>${pct(as, 2)}</b>, with L = ${fx(ls)}. Slope there: −ln 8 + β·ln(4a/(1 − a)) = ${Math.abs(slope) < 5e-10 ? '0.0000' : fx(slope)}.</p>
      <p class="small"><span class="scope">This binary example only</span> ${beta === 1 ? 'At β = 1 the optimum is the exact posterior, ⅔.' : beta > 1 ? 'With β above 1 the optimum is pulled from ⅔ toward the prior’s 20%.' : 'With β below 1 the optimum moves past ⅔ toward certainty.'}</p>`;
  }
  inp.addEventListener('input', () => { beta = toBeta(+inp.value); draw(); });
  inp.value = toU(1);
  draw();
}

/* ================= I12 which tensor reaches the decoder ================= */
export function initI12() {
  const box = ui('I12'); if (!box) return;
  const INFO = [
    { tensor: 'A sample z drawn from the encoder’s distribution q(z | x). Using the mean μ instead gives a deterministic reconstruction.', source: 'The encoder network, which read the input image and produced μ and log variance.', shape: '<code>[8, 128]</code> for a batch of 8 and a 128-dimensional latent', dep: 'Yes. Without the input image there is no q(z | x) to sample from.' },
    { tensor: 'A sample z drawn from the model prior p(z) = N(0, I).', source: 'No network: the prior is fixed. A random number generator supplies the draw.', shape: '<code>[8, 128]</code>, the same shape as in reconstruction', dep: 'No. Nothing is encoded.' },
    { tensor: 'The final latent produced by the iterative generator, rescaled by the system’s scaling convention.', source: 'A separate learned generative process that starts from noise and is conditioned on the text prompt.', shape: '<code>[4, 64, 64]</code> per image in the size comparison below', dep: 'No, for text-to-image. The starting tensor is noise, not an encoded image.' },
  ];
  box.innerHTML = `${seg('Path', [['0', 'Reconstruction'], ['1', 'VAE generation'], ['2', 'Latent diffusion']], '0')}
    <div class="lab-panel" aria-live="polite"></div>
    <p class="small">Size comparison: a <code>[3, 512, 512]</code> image has 3 × 512 × 512 = <b>${C.IMG_ENTRIES_512.toLocaleString('en-US')}</b> scalar entries; a <code>[4, 64, 64]</code> latent has 4 × 64 × 64 = <b>${C.LATENT_ENTRIES.toLocaleString('en-US')}</b>. That is ${C.IMG_ENTRIES_512 / C.LATENT_ENTRIES} times fewer numbers, not a ${C.IMG_ENTRIES_512 / C.LATENT_ENTRIES}× speedup.</p>`;
  const panel = $('.lab-panel', box);
  const draw = (v) => {
    const p = PATHS[+v], d = INFO[+v];
    panel.innerHTML = `<p><strong>${p.title}</strong>${+v === 2 ? ' <span class="scope">Flow sketch: it does not reuse the weights of the other two paths</span>' : ''}</p>
      <ol class="flow">${p.steps.map(([t], i) => `<li${i === 2 ? ' class="is-key"' : ''}>${t}${i === 2 ? ' <span class="small">← this is what the decoder receives</span>' : ''}</li>`).join('')}</ol>
      <dl><dt>Tensor</dt><dd>${d.tensor}</dd><dt>Where it comes from</dt><dd>${d.source}</dd><dt>Illustrative shape</dt><dd>${d.shape}</dd><dt>Needs an input image?</dt><dd>${d.dep}</dd></dl>`;
  };
  segmented($('.seg-ctl', box), draw);
  draw('0');
}
