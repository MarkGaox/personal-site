// Teaching animations A07–A12, Chinese edition: the same drawing code as ../vae-en/anims-b.js with Chinese labels.
// Same contract as anims-a.js: build once, render(t) is a pure function of t.
import { s, op, lerp, prog, rect, T, panels, frame, arrow, drawArrow, polyD, keyed, clamp } from '../shared/engine.js';
import * as C from '../vae-en/calc.js';
import { sc, fade, fx, pct, TS, box, bar, setW } from './draw.js';

/* ================= A07 the two KLs ================= */
export const A07 = {
  duration: 22,
  keys: [
    { t: 0, label: '展开到后验的 KL' },
    { t: 5, label: '用贝叶斯公式拆开分母' },
    { t: 10, label: '给各项命名：G = K + R + ln p(x)' },
    { t: 14, label: 'ln p(x) 固定不动，ELBO 向它靠近' },
    { t: 18, label: '60% → 90%：R 下降，损失上升' },
    { t: 20, label: '回到恰好 2/3：差距为 0，K 仍是 0.5108' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 330 }, { w: 320, h: 330 }], narrow);
    frame(g1, 320, 330, '展开到后验的 KL');
    const L = [
      TS(g1, 16, 56, [['G = KL( q(z) ‖ '], ['p(z|x)', 't-post'], [' )']]),
      TS(g1, 16, 84, [['G = E_q[ ln q(z) − ln '], ['p(z|x)', 't-post'], [' ]']]),
      TS(g1, 16, 122, [['贝叶斯：'], ['p(z|x)', 't-post'], [' = '], ['p(x|z)', 't-lik'], [' · '], ['p(z)', 't-prior'], [' / '], ['p(x)', 't-ev']]),
      TS(g1, 16, 158, [['G = E_q[ ln q(z) − ln '], ['p(z)', 't-prior']]),
      TS(g1, 68, 180, [['− ln '], ['p(x|z)', 't-lik'], [' + ln '], ['p(x)', 't-ev'], [' ]']]),
      TS(g1, 16, 220, [['K', 't-strong'], [' = KL( q(z) ‖ '], ['p(z)', 't-prior'], [' )']]),
      TS(g1, 16, 244, [['R', 't-strong'], [' = E_q[ − ln '], ['p(x|z)', 't-lik'], [' ]']]),
      TS(g1, 16, 268, [['ln '], ['p(x)', 't-ev'], [' 不含 z：可以提到 E_q 外面']]),
    ];
    const fin = s('g', {}, g1);
    rect(fin, 12, 286, 296, 32, { rx: 8, class: 'f-soft-acc' });
    TS(fin, 160, 307, [['G = K + R + ln '], ['p(x)', 't-ev']], 'eq eq-b', 'middle');

    frame(g2, 320, 330, '亮帧：只调编码器');
    const aT = T(g2, 16, 54, '', 'lbl-num');
    const x0 = 126, k = 96;
    const names = [['R', 78], ['K', 106], ['R+K', 140]];
    const vals = names.map(([n, y]) => { T(g2, 16, y + 13, n, 'lbl-s'); return T(g2, 118, y + 13, '', 'lbl-num', 'end'); });
    const bR = bar(g2, x0, 78, 18, 'f-lik'), bK = bar(g2, x0, 106, 18, 'f-prior');
    const bR2 = bar(g2, x0, 140, 18, 'f-lik'), bK2 = bar(g2, x0, 140, 18, 'f-prior');
    const floorX = x0 - C.LOG_EVIDENCE * k;
    const floor = s('g', {}, g2);
    s('line', { x1: floorX, y1: 132, x2: floorX, y2: 168, class: 'ln ln-ev ln-dash ln-thin' }, floor);
    T(floor, 304, 184, `下限：−ln p(x) = ${fx(-C.LOG_EVIDENCE)}`, 'tag t-ev', 'end');
    const gT = T(g2, 16, 214, '', 'lbl-num t-post');
    const gNote = T(g2, 304, 214, '不计入损失', 'tag', 'end');
    // signed axis: ELBO and log evidence
    const AX = sc(-1.9, -1.4, 30, 290);
    const axis = s('g', {}, g2);
    s('line', { x1: 30, y1: 270, x2: 290, y2: 270, class: 'axis' }, axis);
    for (const v of [-1.9, -1.4]) { s('line', { x1: AX(v), y1: 266, x2: AX(v), y2: 274, class: 'tick' }, axis); }
    T(axis, 30, 258, '−1.90', 'tag', 'middle');
    s('line', { x1: AX(C.LOG_EVIDENCE), y1: 250, x2: AX(C.LOG_EVIDENCE), y2: 282, class: 'ln ln-ev ln-dash' }, axis);
    T(axis, 304, 244, `ln p(x) = ${fx(C.LOG_EVIDENCE, 6)}（固定）`, 'tag t-ev', 'end');
    const mark = s('path', { d: 'M0 0 L-6 10 L6 10 Z', class: 'f-q' }, g2);
    const elboT = T(g2, 160, 304, '', 'lbl-num t-q', 'middle');
    const gapLine = s('line', { y1: 270, y2: 270, class: 'ln ln-post ln-thick' }, g2);
    const p2 = [aT, ...vals, bR, bK, bR2, bK2, gT, gNote, mark, elboT, gapLine];
    return (t) => {
      fade(L[0], t, 0.2, 1); fade(L[1], t, 2, 3);
      fade(L[2], t, 5, 6); fade(L[3], t, 7, 8); fade(L[4], t, 7.6, 8.6);
      fade(L[5], t, 10, 10.8); fade(L[6], t, 10.9, 11.7); fade(L[7], t, 11.8, 12.6); fade(fin, t, 12.8, 13.6);
      const a = keyed(t, [[14, 0.2], [17.4, 0.6], [18, 0.6], [19.6, 0.9], [20.2, 0.9], [21.6, C.POSTERIOR_ON]]);
      const v = C.brightFrame(a);
      const vis = prog(t, 14, 14.8);
      p2.forEach((el) => op(el, vis)); op(floor, prog(t, 14.4, 15.2)); op(axis, prog(t, 14.4, 15.2));
      aT.textContent = `编码器认为灯开：a = ${pct(a)}`;
      vals[0].textContent = fx(v.R); vals[1].textContent = fx(v.K); vals[2].textContent = fx(v.loss);
      setW(bR, v.R * k); setW(bK, v.K * k); setW(bR2, v.R * k); setW(bK2, v.K * k, x0 + v.R * k);
      gT.textContent = `差距 G = ${fx(v.G)}`;
      const ex = AX(v.elbo);
      mark.setAttribute('transform', `translate(${ex.toFixed(2)} 272)`);
      elboT.setAttribute('x', clamp(ex, 70, 250).toFixed(2));
      elboT.textContent = `ELBO = ${fx(v.elbo)}`;
      gapLine.setAttribute('x1', ex.toFixed(2)); gapLine.setAttribute('x2', AX(C.LOG_EVIDENCE).toFixed(2));
    };
  },
};

/* ================= A08 fit the width ================= */
export function densityPath(mu, sigma, X, Y, lo, hi, n = 120) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const z = lo + ((hi - lo) * i) / n; pts.push([X(z), Y(C.normalPdf(z, mu, sigma))]); }
  return polyD(pts);
}
export const A08 = {
  duration: 16,
  keys: [
    { t: 0, label: '同一坐标系里三条带名称的密度曲线' },
    { t: 4, label: '移动中心、收窄曲线：面积不变' },
    { t: 8.5, label: '把 σ 从 0.5 加宽到 √0.5' },
    { t: 13, label: 'K 的精确公式' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 346 }, { w: 320, h: 346 }], narrow);
    frame(g1, 320, 346, 'z 上的密度（观测到 x = 2）');
    const X = sc(-3, 4, 30, 300), Y = sc(0, 1, 250, 60);
    s('line', { x1: 30, y1: 250, x2: 300, y2: 250, class: 'axis' }, g1);
    s('line', { x1: 30, y1: 56, x2: 30, y2: 250, class: 'axis' }, g1);
    for (const v of [-2, 0, 2, 4]) { s('line', { x1: X(v), y1: 250, x2: X(v), y2: 254, class: 'tick' }, g1); T(g1, X(v), 268, String(v).replace('-', '−'), 'tag', 'middle'); }
    for (const v of [0.5, 1]) { s('line', { x1: 26, y1: Y(v), x2: 30, y2: Y(v), class: 'tick' }, g1); T(g1, 22, Y(v) + 4, String(v), 'tag', 'end'); }
    T(g1, 300, 282, 'z', 'tag', 'end'); T(g1, 36, 50, '密度', 'tag');
    const prior = s('path', { d: densityPath(0, 1, X, Y, -3, 4), class: 'ln ln-prior' }, g1);
    const post = s('path', { d: densityPath(C.POST_MU, Math.sqrt(C.POST_VAR), X, Y, -3, 4), class: 'ln ln-post' }, g1);
    const enc = s('path', { class: 'ln ln-q' }, g1);
    const lg = (y, cls, text, tcls) => { const g = s('g', {}, g1); s('line', { x1: 40, y1: y - 4, x2: 66, y2: y - 4, class: 'ln ' + cls }, g); T(g, 74, y, text, 'tag ' + tcls); return g; };
    const lgPrior = lg(300, 'ln-prior', '先验 N(0, 1)', 't-prior');
    const lgPost = lg(317, 'ln-post', '后验 N(1, 0.5)', 't-post');
    const lgEnc = lg(334, 'ln-q', '编码器 q', 't-q');
    frame(g2, 320, 346, '这个编码器的各项损失');
    const pT = T(g2, 16, 54, '', 'lbl-num');
    const x0 = 126, k = 52;
    const names = [['R', 74], ['K', 102], ['R+K', 136]];
    const vals = names.map(([n, y]) => { T(g2, 16, y + 13, n, 'lbl-s'); return T(g2, 118, y + 13, '', 'lbl-num', 'end'); });
    const bR = bar(g2, x0, 74, 18, 'f-lik'), bK = bar(g2, x0, 102, 18, 'f-prior');
    const bR2 = bar(g2, x0, 136, 18, 'f-lik'), bK2 = bar(g2, x0, 136, 18, 'f-prior');
    const fl = x0 + C.NLL_EVIDENCE * k;
    s('line', { x1: fl, y1: 128, x2: fl, y2: 164, class: 'ln ln-ev ln-dash ln-thin' }, g2);
    T(g2, 304, 180, `下限：−ln p(2) = ${fx(C.NLL_EVIDENCE)}`, 'tag t-ev', 'end');
    const gT = T(g2, 16, 210, '', 'lbl-num t-post'); T(g2, 304, 210, '不计入损失', 'tag', 'end');
    const f1 = T(g2, 160, 252, 'K = ½ ( μ² + σ² − 1 − ln σ² )', 'lbl-b', 'middle');
    const f2 = T(g2, 160, 276, '两个 ½·ln(2π) 项已消去', 'tag', 'middle');
    return (t) => {
      fade(prior, t, 0.2, 1.2); fade(lgPrior, t, 0.4, 1.2);
      fade(post, t, 1.4, 2.4); fade(lgPost, t, 1.6, 2.4);
      fade(enc, t, 2.6, 3.6); fade(lgEnc, t, 2.8, 3.6);
      const mu = keyed(t, [[4, 0], [6.6, 1]]);
      const sigma = keyed(t, [[4.6, 1], [7.6, 0.5], [8.8, 0.5], [12.4, Math.SQRT1_2]]);
      enc.setAttribute('d', densityPath(mu, sigma, X, Y, -3, 4));
      const v = C.gaussFrame(mu, sigma);
      pT.textContent = `μ = ${fx(mu, 2)}   σ = ${fx(sigma, 4)}   σ² = ${fx(v.v, 4)}`;
      vals[0].textContent = fx(v.R); vals[1].textContent = fx(v.K); vals[2].textContent = fx(v.loss);
      setW(bR, v.R * k); setW(bK, v.K * k); setW(bR2, v.R * k); setW(bK2, v.K * k, x0 + v.R * k);
      gT.textContent = `差距 G = ${fx(v.G)}`;
      fade(f1, t, 13, 14); fade(f2, t, 14, 15);
    };
  },
};

/* ================= A09 hold the noise still ================= */
export const A09 = {
  duration: 15,
  keys: [
    { t: 0, label: '三个输入：μ、σ 和 ε' },
    { t: 3, label: 'ε 固定为 −1.2：缩放、平移，z = 0.4' },
    { t: 7.5, label: '反向传播：NLL → z → μ 和 σ' },
    { t: 11, label: '加上 KL 的直接梯度' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 310 }, { w: 320, h: 310 }], narrow);
    frame(g1, 320, 310, '前向：ε 固定为 −1.2');
    const nMu = box(g1, 16, 46, 84, 32, 'μ = 1', 'f-soft-q'), nSg = box(g1, 16, 110, 84, 32, 'σ = 0.5', 'f-soft-q');
    const nEp = box(g1, 16, 204, 84, 32, 'ε = −1.2', 'f-soft-lik');
    const epT = s('g', {}, g1);
    T(epT, 16, 254, '噪声 ~ N(0, 1)', 'tag t-lik'); T(epT, 16, 270, '没有连到编码器权重的边', 'tag');
    const eMu = arrow(g1, 102, 62, 196, 86, 'arrow a-q'), eSg = arrow(g1, 102, 128, 142, 148, 'arrow a-q'), eEp = arrow(g1, 102, 214, 146, 166, 'arrow a-lik');
    const mul = s('g', {}, g1); s('circle', { cx: 152, cy: 154, r: 12, class: 'box' }, mul); T(mul, 152, 159, '×', 'lbl-b', 'middle');
    const mulT = T(g1, 170, 182, 'σ·ε = −0.6', 'tag');
    const eAdd = arrow(g1, 160, 144, 198, 104, 'arrow');
    const add = s('g', {}, g1); s('circle', { cx: 206, cy: 92, r: 12, class: 'box' }, add); T(add, 206, 97, '+', 'lbl-b', 'middle');
    const eZ = arrow(g1, 219, 90, 238, 78, 'arrow');
    const nZ = box(g1, 240, 46, 66, 32, 'z = 0.4', 'box');
    const eL = arrow(g1, 273, 80, 273, 200, 'arrow');
    const nL = box(g1, 226, 204, 84, 32, 'NLL ℓ', 'f-soft-lik');
    const lT = T(g1, 304, 254, 'ℓ = 2.1989', 'tag', 'end');
    const back = s('g', {}, g1);
    T(back, 264, 146, '∂ℓ/∂z = −1.6', 'tag t-acc', 'end');
    s('path', { d: 'M281 198 L281 84', class: 'ln ln-acc ln-dash ln-thin' }, back);
    s('path', { d: 'M0 0 L-8 -4.5 L-8 4.5 Z', transform: 'translate(281 82) rotate(-90)', class: 'f-acc' }, back);
    const gMu = T(g1, 16, 96, '∂ℓ/∂μ = −1.6', 'tag t-acc'), gSg = T(g1, 16, 160, '∂ℓ/∂σ = 1.92', 'tag t-acc');

    frame(g2, 320, 310, '反向：这次采样的梯度');
    T(g2, 206, 58, '∂ / ∂μ', 'tag', 'middle'); T(g2, 272, 58, '∂ / ∂σ', 'tag', 'middle');
    const row = (y, name, a, b, cls, sub) => {
      const g = s('g', {}, g2);
      T(g, 16, y, name, 'lbl-s'); T(g, 206, y, a, 'lbl-num ' + cls, 'middle'); T(g, 272, y, b, 'lbl-num ' + cls, 'middle');
      if (sub) T(g, 16, y + 18, sub, 'tag');
      return g;
    };
    const r1 = row(92, '经过样本 z', '−1.6', '1.92', 't-lik', '(z − 2) × 1 和 (z − 2) × ε');
    const r2 = row(150, '直接来自 KL', '+1', '−1.5', 't-prior', 'μ 和 σ − 1/σ');
    const r3 = s('g', {}, g2);
    s('line', { x1: 16, y1: 184, x2: 304, y2: 184, class: 'axis' }, r3);
    T(r3, 16, 210, '合计', 'lbl-b'); T(r3, 206, 210, '−0.6', 'lbl-xl', 'middle'); T(r3, 272, 210, '0.42', 'lbl-xl', 'middle');
    const end = s('g', {}, g2);
    T(end, 16, 256, '改动 μ 或 σ，z 会跟着动。', 'lbl-s'); T(end, 16, 278, '噪声不动。', 'lbl-s');
    return (t) => {
      fade(nMu, t, 0.2, 0.9); fade(nSg, t, 0.8, 1.5); fade(nEp, t, 1.4, 2.1); fade(epT, t, 1.8, 2.6);
      drawArrow(eSg, prog(t, 3, 3.6)); drawArrow(eEp, prog(t, 3, 3.6)); fade(mul, t, 3.4, 3.9); fade(mulT, t, 3.7, 4.3);
      drawArrow(eAdd, prog(t, 4.3, 4.8)); drawArrow(eMu, prog(t, 4.3, 4.9)); fade(add, t, 4.7, 5.1);
      drawArrow(eZ, prog(t, 5, 5.4)); fade(nZ, t, 5.3, 5.9);
      drawArrow(eL, prog(t, 6, 6.8)); fade(nL, t, 6.6, 7.2); fade(lT, t, 6.8, 7.4);
      fade(back, t, 7.6, 8.6); fade(gMu, t, 8.8, 9.6); fade(gSg, t, 9.4, 10.2); fade(r1, t, 9, 10);
      fade(r2, t, 11, 12); fade(r3, t, 12.6, 13.6); fade(end, t, 13.8, 14.6);
    };
  },
};

/* ================= A10 one draw versus the expectation ================= */
export const A10 = {
  duration: 16,
  keys: [
    { t: 0, label: '逐行跟着 vae_loss 走' },
    { t: 5.4, label: '2.198939 + 0.818147 = 3.017086' },
    { t: 10.6, label: '精确的期望损失仍是 2.362086' },
    { t: 12.6, label: '噪声取 2 得到 1.737086' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 340 }, { w: 320, h: 340 }], narrow);
    frame(g1, 320, 340, 'vae_loss，按执行顺序');
    frame(g2, 320, 340, 'x = 2、ε = −1.2 时的数值');
    const d = C.oneDraw(1, 0.5, -1.2), d2 = C.oneDraw(1, 0.5, 2), g = C.gaussFrame(1, 0.5);
    const lines = [
      ['mu, logvar = encoder(x)', `mu = 1, logvar = ${fx(Math.log(0.25), 6)}`],
      ['std = exp(0.5 * logvar)', 'std = 0.5'],
      ['z = mu + std * eps', `z = 1 + 0.5·(−1.2) = ${fx(d.z, 1)}`],
      ['x_mean = decoder(z)', `x_mean = ${fx(d.z, 1)}`],
      ['nll = 0.5*((x - x_mean)**2', `nll = ${fx(d.nll, 6)}`],
      ['recon = nll.flatten(1).sum(1)', `recon = ${fx(d.nll, 6)}`],
      ['kl = 0.5*(mu**2 + exp(logvar)', `kl = ${fx(d.K, 6)}`],
      ['loss = (recon + beta*kl).mean()', `loss = ${fx(d.loss, 6)}`],
    ];
    const cont = { 4: '          + log(2*pi))', 6: '          - 1 - logvar)' };
    const ys = [];
    let y = 52;
    lines.forEach((_, i) => { ys.push(y); y += cont[i] ? 40 : 26; });
    const hl = rect(g1, 8, 0, 304, 22, { rx: 5, class: 'f-soft-acc' });
    const code = lines.map(([c], i) => { const el = s('g', {}, g1); T(el, 14, ys[i], c, 'code-t'); if (cont[i]) T(el, 14, ys[i] + 15, cont[i], 'code-t'); return el; });
    const out = lines.map(([, v], i) => T(g2, 16, ys[i], v, i === 7 ? 'lbl-num t-strong' : 'lbl-num'));
    const exp = T(g2, 16, 290, `精确期望损失 = ${fx(g.loss, 6)}`, 'lbl-num t-q');
    const again = s('g', {}, g2);
    T(again, 16, 310, `取 ε = 2：loss = ${fx(d2.loss, 6)}`, 'lbl-num t-lik');
    T(again, 16, 328, `低于 −ln p(x) = ${fx(C.NLL_EVIDENCE, 6)}`, 'tag');
    const note = T(g1, 14, 310, '每次调用只采样一个 eps', 'tag t-lik');
    const T0 = 0.4, DT = 1.25;
    return (t) => {
      const i = clamp(Math.floor((t - T0) / DT), 0, 7);
      hl.setAttribute('y', (ys[i] - 15).toFixed(1)); hl.setAttribute('height', cont[i] ? 37 : 22);
      op(hl, t >= T0 && t < T0 + 8 * DT + 0.4 ? 1 : 0);
      code.forEach((el, j) => fade(el, t, 0, 0.4 + j * 0.05));
      out.forEach((el, j) => fade(el, t, T0 + j * DT + 0.3, T0 + j * DT + 0.9));
      fade(note, t, 2.9, 3.6); fade(exp, t, 10.6, 11.4); fade(again, t, 12.6, 13.6);
    };
  },
};

/* ================= A11 what does beta buy ================= */
export const A11 = {
  duration: 14,
  keys: [
    { t: 0, label: 'β = 1：90% 这个候选胜出' },
    { t: 3, label: 'β → 4：20% 这个候选胜出' },
    { t: 8, label: 'β → 0.25：90% 再次胜出' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }], narrow);
    frame(g1, 320, 300, '这两个候选里谁胜出？');
    const k = 46, x0 = 16;
    const cand = [0.2, 0.9].map((a, i) => {
      const y = 50 + i * 104, v = C.brightFrame(a);
      T(g1, 16, y + 8, `编码器 ${pct(a, 0)}`, 'lbl-b');
      const win = T(g1, 304, y + 8, '两者中胜出', 'tag t-post', 'end');
      const bR = bar(g1, x0, y + 18, 18, 'f-lik'), bK = bar(g1, x0, y + 18, 18, 'f-prior');
      setW(bR, v.R * k);
      const tot = T(g1, 0, y + 32, '', 'lbl-num');
      T(g1, 16, y + 56, `R = ${fx(v.R)}   K = ${fx(v.K)}`, 'tag');
      const bk = T(g1, 16, y + 73, '', 'tag');
      return { a, v, bK, tot, win, bk };
    });
    T(g1, 16, 268, 'R 和 K 保持原始大小。', 'tag'); T(g1, 16, 284, '只有 β·K 被缩放。', 'tag');
    frame(g2, 320, 300, 'β：偏离先验的价格');
    const bT = T(g2, 160, 86, '', 'lbl-xl', 'middle');
    const BX = (b) => 40 + ((Math.log(b) - Math.log(0.25)) / (Math.log(4) - Math.log(0.25))) * 240;
    s('line', { x1: 40, y1: 116, x2: 280, y2: 116, class: 'axis' }, g2);
    for (const b of [0.25, 1, 4]) { s('line', { x1: BX(b), y1: 112, x2: BX(b), y2: 120, class: 'tick' }, g2); T(g2, BX(b), 136, String(b), 'tag', 'middle'); }
    const knob = s('circle', { cy: 116, r: 7, class: 'f-acc' }, g2);
    const l1 = T(g2, 16, 180, '', 'lbl-num'), l2 = T(g2, 16, 204, '', 'lbl-num');
    const wT = T(g2, 16, 240, '', 'lbl-b');
    T(g2, 16, 270, '在所有概率里的最优解', 'tag'); T(g2, 16, 286, '不一定是这两个候选之一。', 'tag');
    return (t) => {
      const lb = keyed(t, [[2.6, 0], [6, Math.log(4)], [8, Math.log(4)], [12.4, Math.log(0.25)]]);
      const beta = Math.exp(lb);
      const L = cand.map((c) => c.v.R + beta * c.v.K);
      cand.forEach((c, i) => {
        setW(c.bK, beta * c.v.K * k, x0 + c.v.R * k);
        c.tot.setAttribute('x', (x0 + L[i] * k + 6).toFixed(1));
        c.tot.textContent = fx(L[i]);
        c.bk.textContent = `β·K = ${fx(beta, 2)} × ${fx(c.v.K)} = ${fx(beta * c.v.K)}`;
        op(c.win, L[i] <= Math.min(...L) ? 1 : 0);
      });
      bT.textContent = `β = ${fx(beta, 2)}`;
      knob.setAttribute('cx', BX(beta).toFixed(2));
      l1.textContent = `L(20%) = ${fx(L[0])}`; l2.textContent = `L(90%) = ${fx(L[1])}`;
      wT.textContent = `两者之中：${L[0] < L[1] ? '20%' : '90%'} 胜出`;
    };
  },
};

/* ================= A12 which tensor reaches the decoder ================= */
export const PATHS = [
  { title: '重建', steps: [['输入图像 x', 'f-soft-mut'], ['编码器 → μ, σ', 'f-soft-q'], ['采样 z ~ q(z | x)', 'f-soft-q'], ['解码器', 'box'], ['像素：重建结果', 'f-soft-mut']] },
  { title: 'VAE 生成', steps: [['没有输入图像', 'box-dash'], ['先验 N(0, I)', 'f-soft-prior'], ['采样 z ~ p(z)', 'f-soft-prior'], ['解码器', 'box'], ['像素：新图像', 'f-soft-mut']] },
  { title: '潜空间扩散（示意）', steps: [['初始噪声', 'f-soft-lik'], ['文本 + 迭代生成器', 'box'], ['最终潜变量（已缩放）', 'f-soft-acc'], ['图像解码器', 'box'], ['像素：生成的图像', 'f-soft-mut']] },
];
export const A12 = {
  duration: 15,
  keys: [
    { t: 0, label: '重建：z 来自 q(z | x)' },
    { t: 5, label: 'VAE 生成：z 来自先验' },
    { t: 10, label: '潜空间扩散：噪声 → 生成器 → 潜变量' },
  ],
  build(svg, P, narrow) {
    const w = narrow ? 320 : 212, bh = narrow ? 28 : 34, gap = narrow ? 14 : 18, h = 44 + 5 * bh + 4 * gap + 30;
    const gs = panels(svg, PATHS.map(() => ({ w, h })), narrow, 12);
    const built = PATHS.map((p, i) => {
      const g = gs[i];
      frame(g, w, h, p.title);
      const items = p.steps.map(([text, cls], j) => {
        const y = 40 + j * (bh + gap);
        const b = box(g, 16, y, w - 32, bh, text, cls, j === 3 ? 'lbl-b' : 'lbl-s');
        const ar = j ? arrow(g, w / 2, y - gap + 2, w / 2, y - 2, 'arrow') : null;
        return { b, ar };
      });
      const y3 = 40 + 2 * (bh + gap);
      const ring = rect(g, 13, y3 - 3, w - 26, bh + 6, { rx: 10, class: 'hl-ring' });
      const tag = T(g, w / 2, h - 10, '描边框 = 解码器的输入', 'tag', 'middle');
      return { items, ring, tag };
    });
    return (t) => {
      built.forEach((p, i) => {
        const t0 = i * 5;
        p.items.forEach((it, j) => { fade(it.b, t, t0 + 0.2 + j * 0.8, t0 + 0.7 + j * 0.8); if (it.ar) drawArrow(it.ar, prog(t, t0 + j * 0.8 - 0.2, t0 + 0.3 + j * 0.8)); });
        fade(p.ring, t, t0 + 3.8, t0 + 4.4); fade(p.tag, t, t0 + 4, t0 + 4.6);
      });
    };
  },
};
void lerp;
