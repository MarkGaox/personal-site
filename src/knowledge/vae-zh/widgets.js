// Hands-on labs I00–I13, the check questions and the derivation stepper, Chinese edition:
// the same code as ../vae-en/widgets.js with Chinese interface text.
// All numbers come from calc.js, computed in double precision and rounded only for display.
// Nothing here trains a model or calls a service.
import { s, rect, T, clamp, polyD, arrow, drawArrow } from '../shared/engine.js';
import * as C from '../vae-en/calc.js';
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
    score.textContent = done.length ? `答对 ${done.filter(Boolean).length} / 5 题（已作答 ${done.length} 题）。这些都是预设练习。` : '这些都是预设练习。可以直接选一个答案，也可以先展开「查看答案」。';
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
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ 答对了。' : '✗ 还差一点。'}</p>${!ok && b.dataset.why ? `<p>${b.dataset.why}</p>` : ''}`;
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

/* ================= derivation stepper (section 7) ================= */
export function initDeriv() {
  const box = $('#deriv'); if (!box) return;
  const steps = $$('.deriv-steps > li', box);
  const start = $('.deriv-step-btn', box), next = $('.deriv-next', box), all = $('.deriv-all', box), count = $('.deriv-count', box);
  let k = steps.length;
  const show = () => {
    steps.forEach((li, i) => { li.hidden = i >= k; li.classList.toggle('is-current', i === k - 1 && k < steps.length); });
    const stepping = k < steps.length;
    next.hidden = !stepping; all.hidden = !stepping;
    start.textContent = stepping || start.dataset.used ? '从第 1 步重新开始' : '逐步查看推导';
    count.textContent = stepping ? `第 ${k} 步，共 ${steps.length} 步` : '';
  };
  start.addEventListener('click', () => { k = 1; start.dataset.used = '1'; show(); });
  next.addEventListener('click', () => { k = Math.min(steps.length, k + 1); show(); if (k === steps.length) start.focus(); });
  all.addEventListener('click', () => { k = steps.length; show(); start.focus(); });
  show();
}

/* ================= I00 two directions ================= */
export function initI00() {
  const box = ui('I00'); if (!box) return;
  box.innerHTML = `${seg('方向', [['gen', '生成一帧'], ['exp', '解释这一帧']], 'gen')}
    <svg class="lab-viz viz-sm" role="img" aria-label="开关、灯和像素，以及提问的方向"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const svg = $('svg', box), panel = $('.lab-panel', box);
  const draw = (mode) => {
    clear(svg); svg.setAttribute('viewBox', '0 0 320 120');
    const gen = mode === 'gen';
    sw(svg, 30, 38, true, gen);
    T(svg, 53, 28, '隐藏的 z', 'tag', 'middle');
    pixel(svg, 246, 31, 36, true);
    T(svg, 264, 22, '观测到的 x', 'tag', 'middle');
    if (!gen) { rect(svg, 22, 32, 62, 34, { rx: 8, class: 'cover' }); T(svg, 53, 55, '?', 'lbl-b', 'middle'); T(svg, 53, 82, '已遮住', 'tag', 'middle'); }
    const hl = gen ? [24, 32, 58, 34] : [240, 25, 48, 48];
    rect(svg, ...hl, { rx: 8, class: 'hl-ring' });
    const a = gen ? arrow(svg, 96, 49, 232, 49, 'arrow a-lik') : arrow(svg, 232, 49, 96, 49, 'arrow a-post a-dash');
    drawArrow(a, 1);
    T(svg, 164, 40, gen ? 'p(x | z)' : 'p(z | x)', gen ? 'lbl-b t-lik' : 'lbl-b t-post', 'middle');
    T(svg, 164, 106, gen ? '已知：开关 → 要问：像素' : '已知：像素 → 要问：开关', 'tag', 'middle');
    panel.innerHTML = gen
      ? '<p><strong>生成一帧。</strong>开关已知，问题从左往右问：像素出现每种读数的可能性有多大？这就是似然 <b>p(x | z)</b>。灯开着时，像素有 80% 的时候读数为「亮」。</p>'
      : '<p><strong>解释这一帧。</strong>像素已知，开关被遮住，问题反过来问：开关处于每种状态的可能性有多大？这就是后验 <b>p(z | x)</b>。第 5 节会用数帧的办法把它算出来。</p>';
  };
  segmented($('.seg-ctl', box), draw);
  draw('gen');
}

/* ================= I01 two code assignments ================= */
export function initI01() {
  const box = ui('I01'); if (!box) return;
  box.innerHTML = `${seg('训练得到的编码组', [['A', 'A 组'], ['B', 'B 组']], 'A')}
    <div class="lab-bar"><button type="button" class="btn i01-try">试试 z = 0</button>
    <label><input type="checkbox" class="i01-lin"> 假设解码器在两个编码之间做线性插值</label>
    <button type="button" class="link-btn i01-reset">重置</button></div>
    <svg class="lab-viz" role="img" aria-label="全局坐标轴上的编码，以及局部放大图"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const svg = $('svg', box), panel = $('.lab-panel', box), lin = $('.i01-lin', box);
  const PAIRS = { A: { codes: [-4, 4], zoom: [-6, 6] }, B: { codes: [100, 101], zoom: [98, 103] } };
  let pair = 'A', tried = false;
  const draw = () => {
    clear(svg); svg.setAttribute('viewBox', '0 0 320 190');
    const p = PAIRS[pair], G = sc(-10, 110, 24, 296), Z = sc(p.zoom[0], p.zoom[1], 24, 296);
    T(svg, 24, 22, '全局坐标轴（两组用同一个刻度）', 'tag');
    s('line', { x1: 24, y1: 50, x2: 296, y2: 50, class: 'axis' }, svg);
    for (const v of [0, 50, 100]) { s('line', { x1: G(v), y1: 50, x2: G(v), y2: 55, class: 'tick' }, svg); T(svg, G(v), 70, String(v), 'tag', 'middle'); }
    p.codes.forEach((z) => s('circle', { cx: G(z), cy: 50, r: 5, class: 'dot-z' }, svg));
    T(svg, G((p.codes[0] + p.codes[1]) / 2), 38, '训练过的编码', 'tag t-q', 'middle');
    T(svg, 24, 104, `局部放大：${fx(p.zoom[0], 0)} 到 ${fx(p.zoom[1], 0)}`, 'tag');
    s('line', { x1: 24, y1: 140, x2: 296, y2: 140, class: 'axis' }, svg);
    p.codes.forEach((z, i) => {
      s('circle', { cx: Z(z), cy: 140, r: 6, class: 'dot-z' }, svg);
      pixel(svg, Z(z) - 10, 112, 20, i === 1, false);
      T(svg, Z(z), 160, `z = ${fx(z, 0)}`, 'tag t-q', 'middle');
      T(svg, Z(z), 176, i ? '亮' : '暗', 'tag', 'middle');
    });
    if (tried) {
      s('circle', { cx: G(0), cy: 50, r: 9, class: 'hl-ring' }, svg);
      T(svg, G(0), 90, 'z = 0', 'tag t-acc', 'middle');
      if (pair === 'A') { s('circle', { cx: Z(0), cy: 140, r: 9, class: 'hl-ring' }, svg); T(svg, Z(0), 126, '?', 'lbl-b t-acc', 'middle'); }
      else T(svg, 296, 104, '← z = 0 不在这段放大范围内', 'tag t-acc', 'end');
    }
    const [zd, zb] = p.codes;
    let out = `<p><strong>${pair} 组。</strong>暗 → z = ${fx(zd, 0)}，亮 → z = ${fx(zb, 0)}。两张训练图像的重建误差都是 0。</p>`;
    if (tried && !lin.checked) out += '<p>解码器在 z = 0 处的输出：<b>?</b> 两张训练图像都没有约束这个点，所以动手区不为它画像素。</p>';
    if (tried && lin.checked) {
      const v = (0 - zd) / (zb - zd);
      out += `<p><span class="scope">假设的函数，不是学出来的</span><br>亮度(z) = (z − z<sub>暗</sub>) / (z<sub>亮</sub> − z<sub>暗</sub>)，其中暗 = 0，亮 = 1。</p>
        <p>在 z = 0 处：(0 − (${fx(zd, 0)})) / (${fx(zb, 0)} − (${fx(zd, 0)})) = <b>${fx(v, 2)}</b>。${v >= 0 && v <= 1 ? '按这个假设，它是一个中灰像素。这不是训练数据要求的，而是假设带来的。' : '这远远超出了 0 到 1 的有效范围。离训练过的编码这么远，这个假设给出的结果毫无意义。'}</p>`;
    }
    if (!tried) out += '<p>点「试试 z = 0」，问问解码器一个它从没见过的编码。</p>';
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
  box.innerHTML = `${slider('i02-p', 'P(正面)', 0, 1, 0.01, 0.9)}
    <div class="lab-bar"><button type="button" class="btn" data-n="1">抽 1 次</button><button type="button" class="btn" data-n="10">抽 10 次</button><button type="button" class="btn" data-n="1000">抽 1,000 次</button><button type="button" class="link-btn i02-reset">重置</button></div>
    <svg class="lab-viz" role="img" aria-label="得分的累计平均值与期望得分的对比"></svg>
    <div class="lab-panel" aria-live="polite"></div>
    <p class="small"><span class="scope">预设示例</span> 动画里的十次抛掷是固定的：H H H T H H H H T H，所以 80 / 10 = 8。它们不是在这里抽出来的。</p>`;
  const inp = $('.i02-p', box), out = $('output', box), svg = $('svg', box), panel = $('.lab-panel', box);
  let p = 0.9, n = 0, heads = 0, means = [];
  const draw = () => {
    out.textContent = p.toFixed(2);
    clear(svg);
    const xmax = Math.max(10, n);
    const { X, Y } = axes(svg, { x: [1, xmax], y: [0, 10], xt: [1, xmax], yt: [0, 5, 10], xl: '抛掷次数', yl: '平均得分' });
    const e = C.expectedPayout(p);
    s('line', { x1: X(1), y1: Y(e), x2: X(xmax), y2: Y(e), class: 'ln ln-acc ln-dash ln-thin' }, svg);
    T(svg, X(xmax), Y(e) + (e > 5 ? 14 : -6), `期望 = ${fx(e, 2)}`, 'tag t-acc', 'end');
    if (n > 1) s('path', { d: polyD(means.map((m, i) => [X(i + 1), Y(m)])), class: 'ln ln-q ln-thin' }, svg);
    if (n) s('circle', { cx: X(n), cy: Y(means[n - 1]), r: 3.5, class: 'f-q' }, svg);
    panel.innerHTML = `<p>这枚硬币的期望：${fx(p, 2)} × 10 + ${fx(1 - p, 2)} × 0 = <b>${fx(e, 2)}</b> 分。它与抽到的结果无关。</p>
      <p>${n ? `你的抽样：${n.toLocaleString('en-US')} 次抛掷中有 ${heads.toLocaleString('en-US')} 次正面。样本平均值 = ${(heads * 10).toLocaleString('en-US')} / ${n.toLocaleString('en-US')} = <b>${fx((heads * 10) / n, 3)}</b> 分。` : '还没有抽样。点任意一个「抽」按钮。'}</p>`;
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
  box.innerHTML = `${slider('i03-q', '预测的 Q(正面)', 0.01, 0.99, 0.01, 0.9)}
    <div class="lab-bar"><button type="button" class="btn i03-fair">预测 50/50</button></div>
    <div class="coins" role="group" aria-label="十个固定结果；选一个查看它的损失">${C.FAIR_TEN.map((u, i) => `<button type="button" class="coin-btn ${u === 'H' ? 'is-h' : 'is-t'}" data-i="${i}" aria-pressed="false" aria-label="第 ${i + 1} 次：${u === 'H' ? '正面' : '反面'}">${u}</button>`).join('')}</div>
    <svg class="lab-viz" role="img" aria-label="这十次抛掷的平均对数损失，随预测的正面概率变化"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const inp = $('.i03-q', box), out = $('output', box), svg = $('svg', box), panel = $('.lab-panel', box);
  let q = 0.9, sel = -1;
  const draw = () => {
    out.textContent = q.toFixed(2);
    clear(svg);
    const { X, Y } = axes(svg, { x: [0, 1], y: [0, 2.5], xt: [0, 0.5, 1], yt: [0, 1, 2], xl: '预测的正面概率 Q(H)', yl: '平均对数损失（nat）' });
    s('path', { d: curve((v) => C.avgLogLoss(C.FAIR_TEN, v), 0.01, 0.99, X, Y, 196, 2.5), class: 'ln ln-q' }, svg);
    s('line', { x1: X(0.5), y1: Y(0), x2: X(0.5), y2: Y(ln(2)), class: 'ln ln-mut ln-dot ln-thin' }, svg);
    T(svg, X(0.5) + 6, Y(0.2), '最低点：0.5 处为 0.6931', 'tag');
    const L = C.avgLogLoss(C.FAIR_TEN, q);
    s('circle', { cx: X(q), cy: Y(Math.min(2.5, L)), r: 5, class: 'f-acc' }, svg);
    const lh = C.logLoss(q), lt = C.logLoss(1 - q);
    let detail = '<p>点上面的一枚硬币，展开它对应的那一项。</p>';
    if (sel >= 0) { const u = C.FAIR_TEN[sel]; detail = `<p>第 ${sel + 1} 次抛出<b>${u === 'H' ? '正面' : '反面'}</b>，损失是 −ln Q(${u}) = −ln(${fx(u === 'H' ? q : 1 - q, 2)}) = <b>${fx(u === 'H' ? lh : lt)}</b> nat。</p>`; }
    panel.innerHTML = `${detail}<p>十次合计：(5 × ${fx(lh)} + 5 × ${fx(lt)}) / 10 = 每次 <b>${fx(L)}</b> nat。${L > 2.5 ? '圆点画在图表的上边缘；这一行里的数值是精确的。' : ''}</p>`;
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
  box.innerHTML = `${slider('i04-p', 'P(正面)', 0.01, 0.99, 0.01, 0.5)}${slider('i04-q', 'Q(正面)', 0.01, 0.99, 0.01, 0.9)}
    <div class="lab-bar"><button type="button" class="btn i04-match">让 Q 等于 P</button><button type="button" class="link-btn i04-reset">重置</button></div>
    <div class="i04-out" aria-live="polite"></div>
    <details class="howto"><summary>如果 Q 给反面的概率是 0 呢？</summary>
      <p>取 Q = (1, 0)，而 P 仍给反面 0.5。KL(P‖Q) 的反面项是 0.5 · ln(0.5 / 0)，它是无穷大，所以 KL(P‖Q) = ∞：P 有一半时间会产生的结果，被 Q 判成了不可能。</p>
      <p>换一个顺序，KL(Q‖P) = 1 · ln(1 / 0.5) + 0 · ln(0 / 0.5) = 0.6931，这里用了约定 0 · ln 0 = 0。滑块只能到 0.01 和 0.99，所以这个动手区永远不需要显示 NaN。</p></details>`;
  const ip = $('.i04-p', box), iq = $('.i04-q', box), outs = $$('output', box), out = $('.i04-out', box);
  let p = 0.5, q = 0.9;
  const sbar = (v) => `<span class="sbar" aria-hidden="true"><i class="${v < 0 ? 'neg' : 'pos'}" style="width:${clamp(Math.abs(v) / 4, 0, 0.5) * 100}%"></i></span>`;
  const table = (name, a, b, an, bn) => {
    const k = C.klTerms(a, b);
    const row = (o, w, v, t) => `<tr><th scope="row">${o}</th><td class="num">${fx(w, 2)}</td><td class="num i04-lr"><span>ln(${fx(w, 2)}/${fx(v, 2)})</span> <span>= ${fx(ln(w / v))}</span></td><td class="num">${fx(t)}</td><td>${sbar(t)}</td></tr>`;
    return `<div class="i04-col"><p class="i04-h"><strong>${name}</strong> <span class="small">权重来自 ${an}</span></p>
      <div class="table-wrap"><table class="data"><thead><tr><th scope="col">结果</th><th scope="col" class="num">权重 ${an}</th><th scope="col" class="num">ln(${an}/${bn})</th><th scope="col" class="num">该项</th><th scope="col"><span class="sr-only">带符号的条形</span></th></tr></thead>
      <tbody>${row('正面', a, b, k.t1)}${row('反面', 1 - a, 1 - b, k.t0)}</tbody></table></div>
      <p class="sum">${fx(k.t1)} ${k.t0 < 0 ? '−' : '+'} ${fx(Math.abs(k.t0))} = <b>${fx(Math.max(0, k.total))}</b> nat</p></div>`;
  };
  const draw = () => {
    outs[0].textContent = p.toFixed(2); outs[1].textContent = q.toFixed(2);
    out.innerHTML = `<div class="i04-cols">${table('KL(P‖Q)', p, q, 'P', 'Q')}${table('KL(Q‖P)', q, p, 'Q', 'P')}</div>
      <p class="small">${p === q ? 'P 和 Q 重合：每个对数比值都是 ln 1 = 0，所以两个合计都是 0。' : '两个合计不同，因为两种顺序是在不同的分布下取平均。'}</p>`;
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
  box.innerHTML = `${seg('条件', [['on', '给定灯开'], ['bright', '给定像素亮'], ['dark', '给定像素暗']], 'on')}
    <div class="lab-bar"><label><input type="checkbox" class="i05-better"> 更好的传感器：只有 4 帧反光</label></div>
    <div class="lab-row"><svg class="i05-grid" role="img" aria-label="100 帧；描边的帧构成分母，打勾的帧构成分子"></svg>
    <div class="lab-col"><div class="lab-panel" aria-live="polite"></div></div></div>
    <p class="small">实心 = 亮，空心 = 暗，圆点 = 灯开。描边的帧是分母，打勾的帧是分子。</p>`;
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
      s('title', { text: `第 ${i + 1} 帧：灯${k.on ? '开' : '关'}，像素${k.bright ? '亮' : '暗'}` }, cell);
    });
    const hr = given === 'on' ? 0 : -1, hc = given === 'bright' ? 0 : given === 'dark' ? 1 : -1;
    const cell = (v, rr, cc) => `<td class="num${rr === hr || cc === hc ? ' is-hl' : ''}">${v}</td>`;
    const words = { on: ['其中像素亮的帧', '灯开着的帧'], bright: ['其中灯开着的帧', '像素亮的帧'], dark: ['其中灯开着的帧', '像素暗的帧'] }[given];
    panel.innerHTML = `<p><strong>${r.label}</strong></p>
      <p>分母：${words[1]}，共 <b>${r.den}</b> 帧。<br>分子：${words[0]}，共 <b>${r.num}</b> 帧。</p>
      <p class="frac"><b>${r.num} / ${r.den} = ${pct(r.num / r.den, 2)}</b></p>
      <div class="table-wrap"><table class="data mini"><thead><tr><th></th><th class="num">亮</th><th class="num">暗</th><th class="num">合计</th></tr></thead><tbody>
      <tr><th scope="row">灯开</th>${cell(c.onBright, 0, 0)}${cell(c.onDark, 0, 1)}${cell(c.on, 0, 2)}</tr>
      <tr><th scope="row">灯关</th>${cell(c.offBright, 1, 0)}${cell(c.offDark, 1, 1)}${cell(c.off, 1, 2)}</tr>
      <tr><th scope="row">合计</th>${cell(c.bright, 2, 0)}${cell(c.dark, 2, 1)}${cell(c.all, 2, 2)}</tr></tbody></table></div>
      ${better.checked ? '<p class="small">更好的传感器：80 帧灯关的帧里有 4 帧像素亮，所以亮帧一共 20 帧。</p>' : ''}`;
  };
  segmented($('.seg-ctl', box), (v) => { given = v; draw(); });
  better.addEventListener('change', draw);
  draw();
}

/* ================= I06 hide the posterior ================= */
export function initI06() {
  const box = ui('I06'); if (!box) return;
  box.innerHTML = `<div class="lab-bar"><label><input type="checkbox" class="i06-show"> 显示精确答案</label></div>
    <div class="i06-table" aria-live="polite"></div>
    <p class="small" style="margin-top:1rem">朴素网格里每个坐标取十个值，潜变量的坐标数：</p>
    ${seg('潜变量的坐标数', [['1', '1'], ['2', '2'], ['8', '8'], ['128', '128']], '1')}
    <div class="lab-panel i06-grid" aria-live="polite"></div>`;
  const show = $('.i06-show', box), tbl = $('.i06-table', box), grid = $('.i06-grid', box);
  const draw = () => {
    const on = show.checked, cov = '<td class="num is-cov" colspan="2">? 已遮住</td>';
    tbl.innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th scope="col">亮帧，x = 1</th><th scope="col" class="num">z = 开</th><th scope="col" class="num">z = 关</th></tr></thead><tbody>
      <tr><th scope="row" class="c-prior">先验 p(z)</th><td class="num">0.2</td><td class="num">0.8</td></tr>
      <tr><th scope="row" class="c-lik">似然 p(x = 1 | z)</th><td class="num">0.8</td><td class="num">0.1</td></tr>
      <tr><th scope="row">乘积 p(x = 1 | z) p(z)</th><td class="num">0.16</td><td class="num">0.08</td></tr>
      <tr><th scope="row">证据 p(x = 1)，也就是分母</th>${on ? '<td class="num" colspan="2">0.16 + 0.08 = 0.24</td>' : cov}</tr>
      <tr><th scope="row" class="c-post">后验 p(z | x = 1)</th>${on ? '<td class="num">0.6667</td><td class="num">0.3333</td>' : cov}</tr>
      <tr><th scope="row" class="c-q">编码器 q(z | x = 1)</th><td class="num">0.6</td><td class="num">0.4</td></tr></tbody></table></div>
      <p class="small">q 的用处：在第 7 节估计目标函数时，它提供我们取平均所用的分布。在 q 下对似然取平均得到 0.6 × 0.8 + 0.4 × 0.1 = 0.52，这不是证据 0.24。一般来说，这个平均值并不能还原出证据。</p>`;
  };
  const drawGrid = (d) => {
    grid.innerHTML = `<p><span class="scope">朴素网格</span> ${d} 个坐标 × 每个 10 个值 = 10<sup>${d}</sup> = <b>${C.gridPoints(+d)}</b> 个需要计算的网格点。</p><p class="small">这数的是暴力网格的格子数，不是 VAE 需要的样本数；VAE 通常每一步对每张图像只采样一个 z。</p>`;
  };
  show.addEventListener('change', draw);
  segmented($('.seg-ctl', box), drawGrid);
  draw(); drawGrid('1');
}

/* ================= I07 the two KLs ================= */
export function initI07() {
  const box = ui('I07'); if (!box) return;
  box.innerHTML = `${slider('i07-a', '编码器认为灯开：a = q(z = 1 | x = 1)', 0.001, 0.999, 0.001, 0.6)}
    ${seg('精确预设', [['prior', '先验 20%'], ['enc', '编码器 60%'], ['post', '后验 ⅔'], ['conf', '自信 90%']], 'enc')}
    <div class="lab-bar"><button type="button" class="link-btn i07-reset">重置为标准的亮像素示例</button></div>
    <div class="viz-pair"><svg class="lab-viz i07-loss" role="img" aria-label="R、K 以及 R 加 K 随编码器概率 a 的变化"></svg>
    <svg class="lab-viz i07-gap" role="img" aria-label="带符号坐标轴上的 ELBO 和对数证据，以及二者之间的差距"></svg></div>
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
    const { X, Y } = axes(sLoss, { h: 250, x: [0, 1], y: [0, 2.6], xt: [0, 0.2, 0.5, 1], yt: [0, 1, 2], xl: '编码器概率 a', yl: 'nat' });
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
    T(sGap, 24, 24, 'ELBO 与对数证据（nat，带符号）', 'tag');
    s('line', { x1: 24, y1: 130, x2: 296, y2: 130, class: 'axis' }, sGap);
    for (const t of [-2.5, -2, -1.5]) { s('line', { x1: AX(t), y1: 130, x2: AX(t), y2: 135, class: 'tick' }, sGap); T(sGap, AX(t), 150, fx(t, 1), 'tag', 'middle'); }
    const ex = AX(v.elbo), lx = AX(v.logEvidence);
    s('line', { x1: lx, y1: 84, x2: lx, y2: 136, class: 'ln ln-ev ln-dash' }, sGap);
    T(sGap, 296, 76, `ln p(x) = ${fx(v.logEvidence, 6)}`, 'tag t-ev', 'end');
    T(sGap, 296, 60, '固定：它不依赖 a', 'tag', 'end');
    s('line', { x1: ex, y1: 118, x2: lx, y2: 118, class: 'ln ln-post ln-thick' }, sGap);
    s('path', { d: `M${ex} 130 L${ex - 6} 118 L${ex + 6} 118 Z`, class: 'f-q' }, sGap);
    T(sGap, Math.max(ex - 10, 96), 106, `ELBO = ${fx(v.elbo, 6)}`, 'tag t-q', 'end');
    T(sGap, 24, 186, `差距 G = ln p(x) − ELBO = ${fx(v.G, 6)}`, 'lbl-num t-post');
    T(sGap, 24, 208, '上面的绿色线段就是差距。', 'tag');
    T(sGap, 24, 226, '它不是代码里相加的任何一项。', 'tag');
    const A = fx(a, 4), B = fx(1 - a, 4), id = Math.abs(v.logEvidence - v.elbo - v.G);
    panel.innerHTML = `<p class="mono">R = −${A}·ln 0.8 − ${B}·ln 0.1 = <b>${fx(v.R, 6)}</b><br>
      K = ${A}·ln(${A}/0.2) + ${B}·ln(${B}/0.8) = <b>${fx(v.K, 6)}</b><br>
      ELBO = −R − K = <b>${fx(v.elbo, 6)}</b> &nbsp; 损失 R + K = <b>${fx(v.loss, 6)}</b><br>
      G = ${A}·ln(${A}/⅔) + ${B}·ln(${B}/⅓) = <b>${fx(v.G, 6)}</b></p>
      <p class="small">校验：|ln p(x) − ELBO − G| = ${id.toExponential(1)} ${id < 1e-10 ? '<span class="ok">✓ 小于 1e−10</span>' : '<span class="bad">✗</span>'}。所有数值都由 a = ${a === C.POSTERIOR_ON ? '2/3（精确值）' : a} 以双精度算出，显示时才四舍五入。</p>
      <p class="small">${a === C.PRIOR_ON ? '在先验处，K 恰好为 0，差距是 0.4596：编码器没有理会这个像素。' : a === C.POSTERIOR_ON ? '在后验处，差距恰好为 0，而 K 仍是 0.510826：这就是利用亮像素要付出的代价。' : v.loss > C.brightFrame(0.6).loss && a > 2 / 3 ? '超过 ⅔ 之后，R 继续下降，但 K 上升得更快，所以损失变大。' : '两个不同的零点：K 在 20% 处为零，G 在 ⅔ 处为零。'}</p>`;
  }
  inp.addEventListener('input', () => { a = +inp.value; draw(); });
  $('.i07-reset', box).addEventListener('click', () => { a = 0.6; inp.value = a; draw(); });
  draw();
}

/* ================= I08 fit the width ================= */
export function initI08() {
  const box = ui('I08'); if (!box) return;
  box.innerHTML = `${slider('i08-mu', '编码器均值 μ', -2, 3, 0.05, 1)}${slider('i08-sg', '编码器标准差 σ', 0.2, 2, 0.01, 0.5)}
    <div class="lab-bar"><button type="button" class="btn i08-prior">对齐先验</button><button type="button" class="btn i08-post">对齐后验</button><button type="button" class="link-btn i08-reset">重置</button></div>
    <svg class="lab-viz" role="img" aria-label="同一坐标系里，先验、后验和编码器在 z 上的密度"></svg>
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
    const { X, Y } = axes(svg, { w: 640, h: 250, x: [lo, hi], y: [0, top], xt, yt: [0, top / 2, top].map((t) => +t.toFixed(2)), xl: 'z', yl: '密度（三条曲线共用坐标轴）' });
    s('path', { d: densityPath(0, 1, X, Y, lo, hi, 240), class: 'ln ln-prior' }, svg);
    s('path', { d: densityPath(C.POST_MU, Math.sqrt(C.POST_VAR), X, Y, lo, hi, 240), class: 'ln ln-post' }, svg);
    s('path', { d: densityPath(mu, sigma, X, Y, lo, hi, 240), class: 'ln ln-q' }, svg);
    [['ln-prior', '先验 N(0, 1)', 't-prior'], ['ln-post', '后验 N(1, 0.5)', 't-post'], ['ln-q', `编码器 N(${fx(mu, 2)}, ${fx(v.v, 4)})`, 't-q']].forEach(([c, t, tc], i) => {
      s('line', { x1: 452, y1: 30 + i * 18, x2: 476, y2: 30 + i * 18, class: 'ln ' + c }, svg);
      T(svg, 482, 34 + i * 18, t, 'tag ' + tc);
    });
    const id = Math.abs(v.R + v.K - v.nllEvidence - v.G);
    panel.innerHTML = `<p class="mono">R = ½(ln 2π + (2 − μ)² + σ²) = <b>${fx(v.R, 6)}</b><br>
      K = ½(μ² + σ² − 1 − ln σ²) = <b>${fx(v.K, 6)}</b><br>
      损失 R + K = <b>${fx(v.loss, 6)}</b> &nbsp; 下限 −ln p(2) = ${fx(v.nllEvidence, 6)}<br>
      差距 G = <b>${fx(v.G, 6)}</b></p>
      <p class="small">校验：|R + K − (−ln p(2)) − G| = ${id.toExponential(1)} ${id < 1e-10 ? '<span class="ok">✓ 小于 1e−10</span>' : '<span class="bad">✗</span>'}。图中 z 的范围是 ${fx(lo, 0)} 到 ${fx(hi, 0)}，在编码器均值两侧各至少覆盖四个标准差。</p>`;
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
  box.innerHTML = `${slider('i09-mu', '编码器均值 μ', -2, 3, 0.05, 1)}${slider('i09-sg', '编码器标准差 σ', 0.2, 2, 0.01, 0.5)}
    <div class="lab-bar"><label><input type="checkbox" class="i09-freeze" checked> 冻结噪声</label>
      <label>ε = <input type="number" class="i09-eps" step="0.1" value="-1.2"></label>
      <button type="button" class="btn i09-resample">重新采样</button><button type="button" class="link-btn i09-reset">重置</button></div>
    ${seg('宽度梯度所用的参数', [['sigma', '对 σ 求梯度'], ['logvar', '对对数方差求梯度']], 'sigma')}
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
      <div class="table-wrap"><table class="data"><thead><tr><th scope="col">路径</th><th scope="col" class="num">∂ / ∂μ</th><th scope="col" class="num">∂ / ∂${lv ? 'v, v = ln σ²' : 'σ'}</th></tr></thead><tbody>
      <tr><th scope="row" class="c-lik">经过样本 z</th><td class="num">d = ${fx(d.recon.mu, 4)}</td><td class="num">d·ε${lv ? '·σ/2' : ''} = ${fx(wr, 4)}</td></tr>
      <tr><th scope="row" class="c-prior">直接来自 KL</th><td class="num">μ = ${fx(d.kl.mu, 4)}</td><td class="num">(σ − 1/σ)${lv ? '·σ/2' : ''} = ${fx(wk, 4)}</td></tr>
      <tr><th scope="row">合计</th><td class="num"><b>${fx(d.total.mu, 4)}</b></td><td class="num"><b>${fx(wt, 4)}</b></td></tr></tbody></table></div>
      <p class="small">${fr.checked ? '噪声已冻结：移动 μ 或 σ 会改变 z 和梯度，ε 保持不变。' : '噪声未冻结：现在每次改动 μ 或 σ 都会重新抽一个 ε，所以数字会跳动。'} ${Math.abs(eps) > 3 ? '这个 ε 偏离了三个标准差以上；这里按抽到的原值显示，不做截断。' : ''}</p>`;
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
  box.innerHTML = `<div class="lab-bar"><label>单次采样的噪声 ε = <input type="number" class="i10-eps" step="0.1" value="-1.2"></label>
      <button type="button" class="btn i10-two">取 ε = 2</button><button type="button" class="link-btn i10-reset">重置</button></div>
    <div class="lab-panel i10-one" aria-live="polite"></div>
    <div class="lab-bar"><button type="button" class="btn" data-n="10">用 10 个样本估计</button><button type="button" class="btn" data-n="100">用 100 个样本估计</button><button type="button" class="btn" data-n="10000">用 10,000 个样本估计</button><button type="button" class="btn i10-seed">换一个种子</button></div>
    <div class="lab-panel i10-est" aria-live="polite"></div>
    <details class="howto" id="I10-reduction"><summary>reduction 错误：对图像元素求和，还是取平均</summary><div class="i10-red"></div></details>`;
  const ie = $('.i10-eps', box), one = $('.i10-one', box), est = $('.i10-est', box);
  const exact = C.gaussFrame(1, 0.5);
  let eps = -1.2, seed = 20261219, rows = new Map();
  const drawOne = () => {
    const d = C.oneDraw(1, 0.5, eps);
    one.innerHTML = `<p><span class="scope">一次固定的采样</span> x = 2，μ = 1，σ = 0.5</p>
      <p class="mono">z = 1 + 0.5·(${fx(eps, 4)}) = ${fx(d.z, 4)}<br>NLL = ½(ln 2π + (2 − z)²) = <b>${fx(d.nll, 6)}</b><br>KL（解析）= <b>${fx(d.K, 6)}</b><br>单次采样损失 = <b>${fx(d.loss, 6)}</b></p>
      <p class="small"><span class="scope">理论值</span> 精确期望损失 = <b>${fx(exact.loss, 6)}</b>；−ln p(x) = ${fx(C.NLL_EVIDENCE, 6)}。${d.loss < C.NLL_EVIDENCE ? '这一次采样<b>低于</b> −ln p(x)。下界说的是期望，不是每一次采样。' : d.loss < exact.loss ? '这次采样低于期望损失，高于 −ln p(x)。' : '这次采样高于期望损失。'}</p>`;
  };
  const drawEst = () => {
    const body = [...rows.keys()].sort((a, b) => a - b).map((n) => { const r = rows.get(n); return `<tr><td class="num">${n.toLocaleString('en-US')}</td><td class="num">${fx(r.recon, 6)}</td><td class="num">${fx(r.K, 6)}</td><td class="num"><b>${fx(r.loss, 6)}</b></td><td class="num">${(r.loss - exact.loss >= 0 ? '+' : '') + fx(r.loss - exact.loss, 6)}</td></tr>`; }).join('');
    est.innerHTML = `<p><span class="scope">实测值</span> 种子 ${seed}。每次估计都取同一串 N(0, 1) 采样的前 n 个值，对每个值计算 z<sub>i</sub> = 1 + 0.5·ε<sub>i</sub>，对 NLL 取平均，再加一次解析的 KL。</p>
      ${body ? `<div class="table-wrap"><table class="data"><thead><tr><th scope="col" class="num">样本数 n</th><th scope="col" class="num">NLL 均值</th><th scope="col" class="num">KL</th><th scope="col" class="num">损失估计</th><th scope="col" class="num">减去精确值 2.362086</th></tr></thead><tbody>${body}</tbody></table></div>` : '<p>还没有估计值。点上面任意一个按钮。</p>'}`;
  };
  ie.addEventListener('input', () => { const v = parseFloat(ie.value); if (Number.isFinite(v)) { eps = v; drawOne(); } });
  $('.i10-two', box).addEventListener('click', () => { eps = 2; ie.value = '2'; drawOne(); });
  $('.i10-reset', box).addEventListener('click', () => { eps = -1.2; ie.value = '-1.2'; seed = 20261219; rows = new Map(); drawOne(); drawEst(); });
  $$('button[data-n]', box).forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.n; rows.set(n, C.estimateLoss(1, 0.5, C.normals(seed, n))); drawEst(); }));
  $('.i10-seed', box).addEventListener('click', () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; rows = new Map(); drawEst(); });
  const r = C.reductionDemo();
  $('.i10-red', box).innerHTML = `<p><span class="scope">预设示例</span> 一个固定的 batch，图像形状为 <code>[8, 3, 64, 64]</code>。每个元素的平方误差项都相同，½·(0.1)² = ${r.perEntry}，KL 是每张图像 ${r.kl} nat。两行的重建结果完全相同，变的只有 reduction。</p>
    <div class="table-wrap"><table class="data"><thead><tr><th scope="col">对图像元素的 reduction</th><th scope="col" class="num">重建项</th><th scope="col" class="num">KL</th><th scope="col" class="num">日志里的损失</th></tr></thead><tbody>
    <tr><th scope="row">对 12,288 个元素求和</th><td class="num">${fx(r.sum, 2)}</td><td class="num">${fx(r.kl, 2)}</td><td class="num">${fx(r.lossSum, 2)}</td></tr>
    <tr><th scope="row">对 12,288 个元素取平均</th><td class="num">${fx(r.mean, 3)}</td><td class="num">${fx(r.kl, 2)}</td><td class="num">${fx(r.lossMean, 3)}</td></tr></tbody></table></div>
    <p class="small">图像没变，重建项却缩小为原来的 ${r.shrink.toLocaleString('en-US')} 分之一，所以相对于它，KL 的强度变成了原来的 ${r.shrink.toLocaleString('en-US')} 倍。这张表用的是不含高斯常数的平方误差；不要指望它等于每个元素都带 ½·ln 2π 的 NLL。</p>`;
  drawOne(); drawEst();
}

/* ================= I11 the price of KL ================= */
export function initI11() {
  const box = ui('I11'); if (!box) return;
  const toBeta = (u) => 0.25 * Math.pow(16, u), toU = (b) => Math.log(b / 0.25) / Math.log(16);
  box.innerHTML = `${slider('i11-b', 'β（对数刻度，0.25 到 4）', 0, 1, 0.005, 0.5)}
    ${seg('精确预设', [['0.25', 'β = 0.25'], ['1', 'β = 1'], ['4', 'β = 4']], '1')}
    <svg class="lab-viz" role="img" aria-label="R 加 β 乘 K 随编码器概率的变化，标出两个固定候选和最优点"></svg>
    <div class="lab-panel" aria-live="polite"></div>`;
  const inp = $('.i11-b', box), out = $('output', box), svg = $('svg', box), panel = $('.lab-panel', box);
  let beta = 1;
  const sg = segmented($('.seg-ctl', box), (v) => { beta = +v; inp.value = toU(beta); draw(); });
  function draw() {
    out.textContent = fx(beta, 3);
    sg.set([0.25, 1, 4].includes(beta) ? String(beta) : '');
    clear(svg);
    const L = (a) => C.betaLoss(a, beta).loss, top = 6;
    const { X, Y } = axes(svg, { w: 640, h: 260, x: [0, 1], y: [0, top], xt: [0, 0.2, 0.5, 0.9, 1], yt: [0, 2, 4, 6], xl: '编码器概率 a', yl: 'R(a) + β·K(a)，nat' });
    s('path', { d: curve(L, 0.001, 0.999, X, Y, 300, top), class: 'ln ln-q' }, svg);
    const as = C.betaOptimum(beta), c2 = L(0.2), c9 = L(0.9), ls = L(as);
    [[0.2, c2], [0.9, c9]].forEach(([a, v]) => {
      rect(svg, X(a) - 5, Y(Math.min(top, v)) - 5, 10, 10, { class: 'cand' });
    });
    // Labels live in a fixed legend so they never sit on the curve or on each other.
    rect(svg, X(0.03), Y(5.75) - 9, 10, 10, { class: 'cand' });
    T(svg, X(0.03) + 16, Y(5.75), `固定候选：L(20%) = ${fx(c2)}，L(90%) = ${fx(c9)}`, 'tag');
    s('circle', { cx: X(0.03) + 5, cy: Y(5.2) - 4, r: 5, class: 'f-acc' }, svg);
    T(svg, X(0.03) + 16, Y(5.2), `所有 a 中的最优点：a* = ${pct(as, 2)}，L = ${fx(ls)}`, 'tag t-acc');
    s('circle', { cx: X(as), cy: Y(ls), r: 6, class: 'f-acc' }, svg);
    const slope = C.betaSlope(as, beta);
    panel.innerHTML = `<p><strong>两个固定候选之中：</strong>L(20%) = ${fx(c2)}，L(90%) = ${fx(c9)}，所以<em>在这两者之中</em> <b>${c2 < c9 ? '20%' : '90%'}</b> 胜出。它们的 R 和 K 始终不变：一个是 R = 1.8867、K = 0，另一个是 R = 0.4311、K = 1.1457。</p>
      <p><strong>在所有概率之中：</strong>a* = 1 / (1 + 4·8<sup>−1/β</sup>) = <b>${pct(as, 2)}</b>，此时 L = ${fx(ls)}。该点的斜率：−ln 8 + β·ln(4a/(1 − a)) = ${Math.abs(slope) < 5e-10 ? '0.0000' : fx(slope)}。</p>
      <p class="small"><span class="scope">仅限这个二值示例</span> ${beta === 1 ? 'β = 1 时，最优点就是精确后验 ⅔。' : beta > 1 ? 'β 大于 1 时，最优点从 ⅔ 被拉向先验的 20%。' : 'β 小于 1 时，最优点越过 ⅔，朝着完全确定的方向移动。'}</p>`;
  }
  inp.addEventListener('input', () => { beta = toBeta(+inp.value); draw(); });
  inp.value = toU(1);
  draw();
}

/* ================= I12 which tensor reaches the decoder ================= */
export function initI12() {
  const box = ui('I12'); if (!box) return;
  const INFO = [
    { tensor: '从编码器的分布 q(z | x) 中抽出的一个样本 z。改用均值 μ，得到的就是确定性的重建。', source: '编码器网络：它读入输入图像，输出 μ 和对数方差。', shape: '<code>[8, 128]</code>，对应大小为 8 的 batch 和 128 维的潜变量', dep: '需要。没有输入图像，就没有可供采样的 q(z | x)。' },
    { tensor: '从模型先验 p(z) = N(0, I) 中抽出的一个样本 z。', source: '不来自任何网络：先验是固定的，样本由随机数生成器给出。', shape: '<code>[8, 128]</code>，与重建时的形状相同', dep: '不需要。没有任何东西被编码。' },
    { tensor: '迭代生成器产生的最终潜变量，并按系统的缩放约定重新缩放。', source: '另一个单独学出来的生成过程：它从噪声出发，并以文本提示词为条件。', shape: '在下面的规模对比里，每张图像是 <code>[4, 64, 64]</code>', dep: '文生图时不需要。起始张量是噪声，不是编码后的图像。' },
  ];
  box.innerHTML = `${seg('路径', [['0', '重建'], ['1', 'VAE 生成'], ['2', '潜空间扩散']], '0')}
    <div class="lab-panel" aria-live="polite"></div>
    <p class="small">规模对比：一张 <code>[3, 512, 512]</code> 的图像有 3 × 512 × 512 = <b>${C.IMG_ENTRIES_512.toLocaleString('en-US')}</b> 个标量元素；一个 <code>[4, 64, 64]</code> 的潜变量有 4 × 64 × 64 = <b>${C.LATENT_ENTRIES.toLocaleString('en-US')}</b> 个。数字的个数是原来的 ${C.IMG_ENTRIES_512 / C.LATENT_ENTRIES} 分之一，但这不等于 ${C.IMG_ENTRIES_512 / C.LATENT_ENTRIES}× 的加速。</p>`;
  const panel = $('.lab-panel', box);
  const draw = (v) => {
    const p = PATHS[+v], d = INFO[+v];
    panel.innerHTML = `<p><strong>${p.title}</strong>${+v === 2 ? ' <span class="scope">流程示意：它不复用另外两条路径的权重</span>' : ''}</p>
      <ol class="flow">${p.steps.map(([t], i) => `<li${i === 2 ? ' class="is-key"' : ''}>${t}${i === 2 ? ' <span class="small">← 解码器收到的就是它</span>' : ''}</li>`).join('')}</ol>
      <dl><dt>张量</dt><dd>${d.tensor}</dd><dt>它从哪里来</dt><dd>${d.source}</dd><dt>示意形状</dt><dd>${d.shape}</dd><dt>需要输入图像吗？</dt><dd>${d.dep}</dd></dl>`;
  };
  segmented($('.seg-ctl', box), draw);
  draw('0');
}
