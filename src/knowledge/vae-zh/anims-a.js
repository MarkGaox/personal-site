// Teaching animations A00–A06, Chinese edition: the same drawing code as ../vae-en/anims-a.js with Chinese labels.
// Each build(svg, player, narrow) draws once and returns render(t),
// a pure function of the timeline position t (seconds). Every number shown comes from calc.js.
import { s, set, op, lerp, prog, rect, T, panels, frame, arrow, drawArrow, polyD } from '../shared/engine.js';
import * as C from '../vae-en/calc.js';
import { sc, fade, fx, pixel, sw, lamp, box, bar, setW } from './draw.js';

/* ================= A00 one frame, two questions ================= */
export const A00 = {
  duration: 13,
  keys: [
    { t: 0, label: '灯开 → 像素亮' },
    { t: 4, label: '遮住开关：第二种原因' },
    { t: 8, label: '从像素反推开关' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 290 }, { w: 320, h: 290 }], narrow);
    frame(g1, 320, 290, '生成一帧：开关 → 像素');
    const c1 = T(g1, 16, 56, '一种原因：灯开着', 'tag');
    const s1 = sw(g1, 20, 72, true);
    const l1 = lamp(g1, 124, 83, true);
    const ar1 = arrow(g1, 150, 83, 232, 83, 'arrow a-lik');
    const lik1 = T(g1, 191, 73, 'p(x | z)', 'tag t-lik', 'middle');
    const p1 = pixel(g1, 240, 65, 36, true);
    const cover = s('g', {}, g1);
    rect(cover, 12, 64, 62, 52, { rx: 8, class: 'cover' });
    T(cover, 43, 96, '?', 'lbl-xl', 'middle');
    const coverTag = T(g1, 16, 134, '开关被遮住：z 看不到', 'tag');
    const c2 = T(g1, 16, 176, '另一种原因：灯关着', 'tag');
    const s2 = sw(g1, 20, 192, false);
    const l2 = lamp(g1, 124, 203, false);
    const refl = s('g', {}, g1);
    s('path', { d: 'M204 156 L220 190 L236 203', class: 'ln ln-lik ln-dash' }, refl);
    T(refl, 212, 150, '反光', 'tag t-lik');
    const p2 = pixel(g1, 240, 185, 36, true);

    frame(g2, 320, 290, '解释这一帧：像素 → 开关');
    const px = pixel(g2, 142, 44, 36, true);
    const obs = T(g2, 190, 66, '观测到的 x', 'tag');
    const a1 = arrow(g2, 148, 100, 92, 160, 'arrow a-post a-dash');
    const a2 = arrow(g2, 172, 100, 228, 160, 'arrow a-post a-dash');
    const post = T(g2, 160, 140, 'p(z | x)', 'tag t-post', 'middle');
    const b1 = s('g', {}, g2);
    rect(b1, 20, 164, 132, 66, { rx: 8, class: 'box' });
    sw(b1, 30, 176, true, false); T(b1, 86, 192, '灯开', 'lbl-s');
    T(b1, 30, 220, '灯光直射', 'tag');
    const b2 = s('g', {}, g2);
    rect(b2, 168, 164, 132, 66, { rx: 8, class: 'box' });
    sw(b2, 178, 176, false, false); T(b2, 234, 192, '灯关', 'lbl-s');
    T(b2, 178, 220, '外加一次反光', 'tag');
    const q = T(g2, 160, 266, '灯开着的情况占多少？', 'lbl-b', 'middle');
    return (t) => {
      fade(c1, t, 0, 0.5); op(s1, prog(t, 0.2, 0.8) * (1 - prog(t, 4, 4.8))); fade(l1, t, 0.8, 1.5);
      drawArrow(ar1, prog(t, 1.5, 2.6)); fade(lik1, t, 1.8, 2.6); fade(p1, t, 2.6, 3.4);
      fade(cover, t, 4, 4.8); fade(coverTag, t, 4.2, 5);
      fade(c2, t, 5, 5.6); fade(s2, t, 5.2, 5.9); fade(l2, t, 5.6, 6.2); fade(refl, t, 6.2, 7); fade(p2, t, 6.8, 7.6);
      fade(px, t, 8, 8.7); fade(obs, t, 8.2, 8.9);
      drawArrow(a1, prog(t, 9, 10)); drawArrow(a2, prog(t, 9.3, 10.3)); fade(post, t, 9.6, 10.4);
      fade(b1, t, 9.8, 10.6); fade(b2, t, 10.1, 10.9); fade(q, t, 11.2, 12.2);
    };
  },
};

/* ================= A01 the decoder with no image ================= */
export const A01 = {
  duration: 12,
  keys: [
    { t: 0, label: 'A 组：编码 −4 和 4，误差 0' },
    { t: 4, label: 'B 组：编码 100 和 101，误差 0' },
    { t: 8, label: '拿走图像' },
  ],
  build(svg, P, narrow) {
    const [gA, gB] = panels(svg, [{ w: 320, h: 290 }, { w: 320, h: 290 }], narrow);
    const side = (g, title, lo, hi, codes, ends) => {
      frame(g, 320, 290, title);
      const X = sc(lo, hi, 30, 290);
      const inputs = s('g', {}, g), rest = s('g', {}, g);
      s('line', { x1: 30, y1: 150, x2: 290, y2: 150, class: 'axis' }, rest);
      for (const v of ends) { s('line', { x1: X(v), y1: 150, x2: X(v), y2: 155, class: 'tick' }, rest); T(rest, X(v), 170, String(v).replace('-', '−'), 'tag', 'middle'); }
      T(rest, 290, 188, '编码 z', 'tag', 'end');
      const parts = codes.map((z, i) => {
        const cx = X(z);
        const inp = pixel(inputs, cx - 15, 40, 30, i === 1);
        const enc = arrow(inputs, cx, 92, cx, 141, 'arrow a-q');
        const dot = s('circle', { cx, cy: 150, r: 6, class: 'dot-z' }, rest);
        const lab = T(rest, i === 0 ? cx - 12 : cx + 12, 140, `z = ${String(z).replace('-', '−')}`, 'tag t-q', i === 0 ? 'end' : 'start');
        const dec = arrow(rest, cx, 159, cx, 196, 'arrow');
        const out = pixel(rest, cx - 15, 200, 30, i === 1);
        return { inp, enc, dot, lab, dec, out };
      });
      const err = T(g, 160, 270, '重建误差 0', 'lbl-s', 'middle');
      return { X, parts, inputs, err, g };
    };
    const A = side(gA, 'A 组：暗 → −4，亮 → 4', -6, 6, [-4, 4], [-6, 0, 6]);
    const B = side(gB, 'B 组：暗 → 100，亮 → 101', 98, 103, [100, 101], [98, 103]);
    const ask = s('g', {}, gA);
    s('circle', { cx: A.X(0), cy: 150, r: 9, class: 'hl-ring' }, ask);
    T(ask, A.X(0), 132, 'z = 0 ?', 'tag t-acc', 'middle');
    T(ask, A.X(0), 118, '从未训练过', 'tag', 'middle');
    const far = s('g', {}, gB);
    T(far, 30, 118, '← z = 0 远在这条轴之外', 'tag t-acc');
    const qA = T(gA, 160, 270, '没有图像：该采样什么？', 'lbl-b', 'middle');
    const qB = T(gB, 160, 270, 'N(0, 1) 的采样很少落在 100 附近', 'lbl-s', 'middle');
    const run = (S, t, t0) => {
      S.parts.forEach((p, i) => {
        const d = t0 + i * 0.3;
        fade(p.inp, t, d, d + 0.6); drawArrow(p.enc, prog(t, d + 0.8, d + 1.5));
        fade(p.dot, t, d + 1.4, d + 1.8); fade(p.lab, t, d + 1.4, d + 1.9);
        drawArrow(p.dec, prog(t, d + 2, d + 2.7)); fade(p.out, t, d + 2.6, d + 3.2);
      });
    };
    return (t) => {
      run(A, t, 0.1); run(B, t, 4.1);
      const gone = prog(t, 8, 9.2);
      op(A.err, prog(t, 3.3, 3.9) * (1 - gone)); op(B.err, prog(t, 7.3, 7.9) * (1 - gone));
      A.inputs.setAttribute('opacity', (1 - 0.86 * gone).toFixed(3)); B.inputs.setAttribute('opacity', (1 - 0.86 * gone).toFixed(3));
      fade(ask, t, 9.2, 10); fade(far, t, 9.6, 10.4); fade(qA, t, 10.2, 11); fade(qB, t, 10.6, 11.4);
    };
  },
};

/* ================= A02 expectation ================= */
export const A02 = {
  duration: 10,
  keys: [
    { t: 0, label: '抛掷结果逐个出现' },
    { t: 4.2, label: '平均值在动，期望线不动' },
    { t: 8.4, label: '80 / 10 = 8' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 290 }, { w: 320, h: 290 }], narrow);
    frame(g1, 320, 290, '预设的十次抛掷：正面 H 得 10，反面 T 得 0');
    const tosses = C.PRESET_TOSSES, means = C.runningMeans(tosses);
    const coins = tosses.map((u, i) => {
      const g = s('g', {}, g1), cx = 44 + (i % 5) * 58, cy = 78 + Math.floor(i / 5) * 76;
      s('circle', { cx, cy, r: 18, class: u === 'H' ? 'coin coin-h' : 'coin coin-t' }, g);
      T(g, cx, cy + 5.5, u, 'lbl-b', 'middle');
      T(g, cx, cy + 36, u === 'H' ? '+10' : '+0', 'tag', 'middle');
      return g;
    });
    const sumT = T(g1, 160, 236, '', 'lbl-s', 'middle');
    const avgT = T(g1, 160, 264, '', 'lbl-b', 'middle');
    frame(g2, 320, 290, '累计平均值与期望');
    const X = sc(1, 10, 56, 296), Y = sc(0, 10, 240, 60);
    s('line', { x1: 44, y1: 240, x2: 304, y2: 240, class: 'axis' }, g2);
    s('line', { x1: 44, y1: 52, x2: 44, y2: 240, class: 'axis' }, g2);
    for (const v of [0, 5, 10]) { s('line', { x1: 40, y1: Y(v), x2: 44, y2: Y(v), class: 'tick' }, g2); T(g2, 36, Y(v) + 4, String(v), 'tag', 'end'); }
    for (const v of [1, 5, 10]) { s('line', { x1: X(v), y1: 240, x2: X(v), y2: 244, class: 'tick' }, g2); T(g2, X(v), 258, String(v), 'tag', 'middle'); }
    T(g2, 176, 276, '抛掷次数', 'tag', 'middle');
    s('line', { x1: 44, y1: Y(9), x2: 304, y2: Y(9), class: 'ln ln-acc ln-dash ln-thin' }, g2);
    T(g2, 302, Y(9) + 16, '期望 = 9', 'tag t-acc', 'end');
    const line = s('path', { class: 'ln ln-q' }, g2);
    const dots = means.map((m, i) => s('circle', { cx: X(i + 1), cy: Y(m), r: 3.5, class: 'f-q' }, g2));
    const endT = T(g2, 296, Y(8) + 22, '平均值 = 8', 'tag t-q', 'end');
    return (t) => {
      const shown = Math.max(0, Math.min(10, (t - 0.4) / 0.8));
      const k = Math.floor(shown + 1e-9);
      coins.forEach((g, i) => fade(g, t, 0.4 + i * 0.8, 0.8 + i * 0.8));
      dots.forEach((d, i) => fade(d, t, 0.7 + i * 0.8, 0.9 + i * 0.8));
      const pts = means.slice(0, Math.max(0, Math.min(10, Math.floor((t - 0.7) / 0.8) + 1))).map((m, i) => [X(i + 1), Y(m)]);
      line.setAttribute('d', pts.length > 1 ? polyD(pts) : 'M0 0'); op(line, pts.length > 1 ? 1 : 0);
      const sum = tosses.slice(0, k).reduce((a, u) => a + C.PAYOUT[u], 0);
      sumT.textContent = k ? `前 ${k} 次累计得分：${sum}` : '';
      avgT.textContent = k ? `平均值 = ${sum} / ${k} = ${fx(sum / k, 2)}` : '';
      fade(endT, t, 8.6, 9.4);
    };
  },
};

/* ================= A03 score the same ten flips ================= */
export const A03 = {
  duration: 12,
  keys: [
    { t: 0, label: '第 1 轮：预测 50/50' },
    { t: 5, label: '第 2 轮：预测 Q(H) = 0.9' },
    { t: 9, label: '每行求和，再除以 10' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }], narrow);
    const round = (g, title, qH) => {
      frame(g, 320, 300, title);
      const lossH = C.logLoss(qH), lossT = C.logLoss(1 - qH), k = 50;
      T(g, 16, 46, '同样的结果：5 次正面，5 次反面', 'tag');
      const coins = C.FAIR_TEN.map((u, i) => {
        const cx = 25 + i * 30, c = s('g', {}, g);
        s('circle', { cx, cy: 68, r: 11, class: u === 'H' ? 'coin coin-h' : 'coin coin-t' }, c);
        T(c, cx, 72.5, u, 'tag t-strong', 'middle');
        return c;
      });
      const bars = C.FAIR_TEN.map((u, i) => { const b = rect(g, 25 + i * 30 - 9, 88, 18, 0, { class: 'f-lik' }); b.h = (u === 'H' ? lossH : lossT) * k; return b; });
      const lh = T(g, 85, 88 + lossH * k + 16, `每次 ${fx(lossH)}`, 'tag', 'middle');
      const lt = T(g, 235, 88 + lossT * k + 16, `每次 ${fx(lossT)}`, 'tag', 'middle');
      const sum = T(g, 160, 252, `5 × ${fx(lossH)} + 5 × ${fx(lossT)} = ${fx(5 * lossH + 5 * lossT)}`, 'lbl-s', 'middle');
      const avg = T(g, 160, 280, `÷ 10 = 每次 ${fx(C.avgLogLoss(C.FAIR_TEN, qH))} nat`, 'lbl-b', 'middle');
      return (t, t0, tSum, tAvg) => {
        coins.forEach((c, i) => fade(c, t, t0 + i * 0.1, t0 + 0.4 + i * 0.1));
        bars.forEach((b, i) => { const p = prog(t, t0 + 1.4 + i * 0.12, t0 + 2.2 + i * 0.12); b.setAttribute('height', (b.h * p).toFixed(2)); op(b, p > 0 ? 1 : 0); });
        fade(lh, t, t0 + 2.6, t0 + 3.1); fade(lt, t, t0 + 3, t0 + 3.5);
        fade(sum, t, tSum, tSum + 0.7); fade(avg, t, tAvg, tAvg + 0.7);
      };
    };
    const r1 = round(g1, '第 1 轮：预测 50/50', 0.5);
    const r2 = round(g2, '第 2 轮：预测 Q(H) = 0.9', 0.9);
    return (t) => { r1(t, 0.2, 3.6, 4.2); r2(t, 5.1, 9.2, 10.4); };
  },
};

/* ================= A04 which distribution supplies the weights ================= */
export const A04 = {
  duration: 16,
  keys: [
    { t: 0, label: 'KL(P‖Q)：两个对数比值' },
    { t: 2.2, label: '权重由 P 提供：0.5、0.5' },
    { t: 4, label: '−0.2939 + 0.8047 = 0.5108' },
    { t: 8, label: '交换顺序：权重由 Q 提供，0.9、0.1' },
    { t: 11.5, label: '比值取倒数：合计 0.3681' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }], narrow);
    const side = (g, title, a, b, an, bn) => {
      frame(g, 320, 300, title);
      const k = C.klTerms(a, b), sx = 120, x0 = 150;
      const f2 = (v) => String(v);
      T(g, 16, 54, '结果', 'tag'); const hw = T(g, 84, 54, '权重', 'tag'); T(g, 134, 54, '对数比值', 'tag'); const ht = T(g, 304, 54, '该项', 'tag', 'end');
      const rows = [['正面', a, b, k.t1], ['反面', 1 - a, 1 - b, k.t0]].map(([name, w, o, term], i) => {
        const y = 80 + i * 28;
        const nameT = T(g, 16, y, name, 'lbl-s');
        const chip = s('g', {}, g);
        rect(chip, 84, y - 15, 40, 21, { rx: 6, class: 'chip-w' });
        T(chip, 104, y, f2(+w.toFixed(2)), 'lbl-num', 'middle');
        const ratio = T(g, 134, y, `ln(${f2(+w.toFixed(2))}/${f2(+o.toFixed(2))})`, 'lbl-num');
        const termT = T(g, 304, y, fx(term), 'lbl-num', 'end');
        const by = 164 + i * 34;
        const lab = T(g, 16, by + 15, name, 'tag');
        const b = bar(g, x0, by, 22, term < 0 ? 'f-neg' : 'f-pos');
        const val = T(g, term < 0 ? x0 + term * sx - 6 : x0 + term * sx + 6, by + 15, (term > 0 ? '+' : '') + fx(term), 'tag t-strong', term < 0 ? 'end' : 'start');
        return { nameT, chip, ratio, termT, lab, b, val, term };
      });
      const zero = s('g', {}, g);
      s('line', { x1: x0, y1: 156, x2: x0, y2: 226, class: 'axis' }, zero);
      T(zero, x0, 150, '0', 'tag', 'middle');
      const who = T(g, 16, 128, `权重来自 ${an}`, 'tag t-acc');
      const sum = T(g, 160, 258, `${fx(k.t1)} ${k.t0 < 0 ? '−' : '+'} ${fx(Math.abs(k.t0))} = ${fx(k.total)}`, 'lbl-b', 'middle');
      const unit = T(g, 160, 280, `KL(${an}‖${bn})，单位：nat / 次`, 'tag', 'middle');
      return (t, t0, wFirst) => {
        // wFirst: in the swapped panel the new multipliers appear before the inverted ratios
        const tw = wFirst ? t0 + 0.6 : t0 + 2.2, tr = wFirst ? t0 + 2.2 : t0 + 0.6;
        rows.forEach((r, i) => {
          fade(r.nameT, t, t0 + i * 0.2, t0 + 0.5 + i * 0.2);
          fade(r.ratio, t, tr + i * 0.3, tr + 0.6 + i * 0.3);
          fade(r.chip, t, tw + i * 0.3, tw + 0.6 + i * 0.3);
          fade(r.termT, t, t0 + 3.4 + i * 0.3, t0 + 3.9 + i * 0.3);
          fade(r.lab, t, t0 + 4, t0 + 4.4);
          const p = prog(t, t0 + 4.2 + i * 0.6, t0 + 5.2 + i * 0.6);
          setW(r.b, r.term * sx * p); op(r.b, p > 0 ? 1 : 0);
          fade(r.val, t, t0 + 5 + i * 0.6, t0 + 5.5 + i * 0.6);
        });
        fade(hw, t, tw, tw + 0.4); fade(ht, t, t0 + 3.4, t0 + 3.8); fade(who, t, tw + 0.4, tw + 1);
        fade(zero, t, t0 + 4, t0 + 4.4); fade(sum, t, t0 + 6.2, t0 + 7); fade(unit, t, t0 + 6.6, t0 + 7.4);
      };
    };
    const L = side(g1, 'KL(P‖Q)：权重由 P 提供', 0.5, 0.9, 'P', 'Q');
    const R = side(g2, 'KL(Q‖P)：权重由 Q 提供', 0.9, 0.5, 'Q', 'P');
    return (t) => { L(t, 0, false); R(t, 8, true); };
  },
};

/* ================= A05 keep the same sixteen frames ================= */
/** Frame i of the idealized batch: 0–19 light on (first onBright bright), 20–99 light off (first offBright bright). */
export function frameKind(i, falseBright = 8) {
  const on = i < 20;
  const bright = on ? i < 16 : i - 20 < falseBright;
  return { on, bright };
}
export function drawFrameGrid(g, x0, y0, pitch, falseBright = 8) {
  const size = pitch - 3;
  const cells = [];
  for (let i = 0; i < 100; i++) {
    const k = frameKind(i, falseBright), cx = x0 + (i % 10) * pitch, cy = y0 + Math.floor(i / 10) * pitch;
    const c = s('g', { class: 'fcell', 'data-i': i }, g);
    rect(c, cx, cy, size, size, { class: k.bright ? 'px-bright' : 'px-dark' });
    if (k.on) s('circle', { cx: cx + 5, cy: cy + 5, r: 2.6, class: 'sw-knob' }, c);
    c.sel = rect(c, cx - 1, cy - 1, size + 2, size + 2, { class: 'sel-ring' });
    c.tick = T(c, cx + size / 2 + 1, cy + size / 2 + 5, '✓', 'tick-mark', 'middle');
    op(c.sel, 0); op(c.tick, 0);
    c.kind = k;
    cells.push(c);
  }
  return cells;
}
export const A05 = {
  duration: 15,
  keys: [
    { t: 0, label: '100 帧，其中 20 帧灯开着' },
    { t: 5, label: '给定灯开：16 / 20' },
    { t: 10, label: '给定像素亮：16 / 24' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 330 }, { w: 320, h: 330 }], narrow);
    frame(g1, 320, 330, '同样的 100 帧');
    const cells = drawFrameGrid(g1, 50, 40, 26);
    const onB = s('g', {}, g1);
    s('path', { d: 'M44 40 L38 40 L38 89 L44 89', class: 'ln ln-mut ln-thin' }, onB); T(onB, 32, 69, '开', 'tag', 'end');
    s('path', { d: 'M44 92 L38 92 L38 297 L44 297', class: 'ln ln-mut ln-thin' }, onB); T(onB, 32, 199, '关', 'tag', 'end');
    const leg = T(g1, 50, 318, '实心 = 亮 · 空心 = 暗 · 圆点 = 灯开', 'tag');
    frame(g2, 320, 330, '从表里读出这个比例');
    const cols = [150, 210, 280], rowsY = [92, 122, 152];
    const tbl = s('g', {}, g2);
    ['亮', '暗', '合计'].forEach((h, i) => T(tbl, cols[i], 64, h, 'tag', 'end'));
    const data = [['灯开', 16, 4, 20], ['灯关', 8, 72, 80], ['合计', 24, 76, 100]];
    data.forEach((r, j) => { T(tbl, 20, rowsY[j], r[0], 'lbl-s'); r.slice(1).forEach((v, i) => T(tbl, cols[i], rowsY[j], String(v), 'lbl-num', 'end')); });
    const hlRow = rect(g2, 12, 74, 296, 26, { rx: 6, class: 'hl-ring' });
    const hlCol = rect(g2, 112, 48, 46, 114, { rx: 6, class: 'hl-ring' });
    const f1 = s('g', {}, g2);
    T(f1, 160, 212, '16 / 20 = 80%', 'lbl-xl', 'middle');
    T(f1, 160, 236, 'p(x = 1 | z = 1)：灯开的帧里，', 'tag', 'middle'); T(f1, 160, 252, '有多少帧像素亮', 'tag', 'middle');
    const f2 = s('g', {}, g2);
    T(f2, 160, 212, '16 / 24 ≈ 66.7%', 'lbl-xl', 'middle');
    T(f2, 160, 236, 'p(z = 1 | x = 1)：像素亮的帧里，', 'tag', 'middle'); T(f2, 160, 252, '有多少帧灯开着', 'tag', 'middle');
    const end = T(g2, 160, 304, '还是那 16 帧，分母不同。', 'lbl-b', 'middle');
    return (t) => {
      const a = prog(t, 5, 6), b = prog(t, 10, 11.4);       // a: "given ON" active, b: switch to "given BRIGHT"
      cells.forEach((c, i) => {
        op(c, prog(t, 0.1 + Math.floor(i / 10) * 0.18, 0.6 + Math.floor(i / 10) * 0.18));
        const inOn = c.kind.on ? 1 : 0, inBright = c.kind.bright ? 1 : 0;
        const den = a * lerp(inOn, inBright, b);
        op(c.sel, den);
        op(c.tick, a * (c.kind.on && c.kind.bright ? 1 : 0));
        c.firstChild.setAttribute('opacity', (1 - 0.65 * a * (1 - lerp(inOn, inBright, b))).toFixed(3));
      });
      fade(onB, t, 2, 2.8); fade(leg, t, 2.6, 3.4); fade(tbl, t, 3.2, 4.2);
      op(hlRow, a * (1 - b)); op(hlCol, b);
      op(f1, prog(t, 6.2, 7) * (1 - prog(t, 10, 10.6))); fade(f2, t, 11.4, 12.2);
      fade(end, t, 13, 14);
    };
  },
};

/* ================= A06 hide the posterior ================= */
export const A06 = {
  duration: 12,
  keys: [
    { t: 0, label: '两条路径：0.16 + 0.08 = 0.24' },
    { t: 4, label: '128 维的朴素网格' },
    { t: 7.4, label: '遮住 p(x) 和后验' },
    { t: 9.4, label: '编码器给出 0.6 和 0.4' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }], narrow);
    frame(g1, 320, 300, '通向亮像素的两条路径');
    const tree = s('g', {}, g1);
    s('circle', { cx: 34, cy: 150, r: 6, class: 'f-mut' }, tree);
    const e1 = arrow(tree, 40, 146, 112, 98, 'arrow a-prior'), e2 = arrow(tree, 40, 154, 112, 206, 'arrow a-prior');
    const t1 = T(tree, 62, 112, '0.2', 'lbl-num t-prior', 'middle'), t2 = T(tree, 62, 200, '0.8', 'lbl-num t-prior', 'middle');
    const n1 = box(tree, 116, 78, 50, 30, '开', 'box'), n2 = box(tree, 116, 196, 50, 30, '关', 'box');
    const l1 = arrow(tree, 168, 93, 232, 93, 'arrow a-lik'), l2 = arrow(tree, 168, 211, 232, 211, 'arrow a-lik');
    const u1 = T(tree, 200, 84, '0.8', 'lbl-num t-lik', 'middle'), u2 = T(tree, 200, 202, '0.1', 'lbl-num t-lik', 'middle');
    const p1 = pixel(tree, 238, 79, 28, true, false), p2 = pixel(tree, 238, 197, 28, true, false);
    const m1 = T(tree, 190, 60, '0.2 × 0.8 = 0.16', 'lbl-num', 'middle'), m2 = T(tree, 190, 250, '0.8 × 0.1 = 0.08', 'lbl-num', 'middle');
    const sum = T(g1, 160, 282, 'p(x = 1) = 0.16 + 0.08 = 0.24', 'lbl-b', 'middle');
    const fan = s('g', {}, g1);
    for (let i = 0; i < 17; i++) s('line', { x1: 40, y1: 150, x2: 296, y2: 44 + i * 13.2, class: 'ln ln-mut ln-thin' }, fan);
    const fanBox = s('g', {}, g1);
    rect(fanBox, 36, 116, 248, 68, { rx: 10, class: 'box' });
    T(fanBox, 160, 138, '朴素网格：每个坐标取 10 个值', 'tag', 'middle');
    T(fanBox, 160, 158, '128 个坐标 → 10^128 个点', 'lbl-b', 'middle');
    T(fanBox, 160, 176, '这不是 VAE 的采样数', 'tag', 'middle');

    frame(g2, 320, 300, '遮住后验，其余保留');
    T(g2, 196, 56, 'z = 开', 'tag', 'middle'); T(g2, 268, 56, 'z = 关', 'tag', 'middle');
    const row = (y, name, a, b, cls) => {
      let g = s('g', {}, g2);
      T(g, 16, y, name, 'lbl-s ' + cls);
      const outer = g; g = s('g', {}, outer); outer.vals = g;
      rect(g, 168, y - 16, 56, 23, { rx: 6, class: 'chip-' + cls.slice(2) }); T(g, 196, y, a, 'lbl-num', 'middle');
      if (b !== null) { rect(g, 240, y - 16, 56, 23, { rx: 6, class: 'chip-' + cls.slice(2) }); T(g, 268, y, b, 'lbl-num', 'middle'); }
      return outer;
    };
    const rPrior = row(88, '先验 p(z)', '0.2', '0.8', 't-prior');
    const rLik = row(122, '似然 p(x=1 | z)', '0.8', '0.1', 't-lik');
    const rEv = s('g', {}, g2);
    T(rEv, 16, 156, '证据 p(x=1)', 'lbl-s'); rEv.vals = s('g', {}, rEv); rect(rEv.vals, 168, 140, 128, 23, { rx: 6, class: 'chip-mut' }); T(rEv.vals, 232, 156, '0.24', 'lbl-num', 'middle');
    const rPost = row(190, '后验 p(z | x=1)', '0.667', '0.333', 't-post');
    const cov = s('g', {}, g2);
    rect(cov, 164, 136, 136, 31, { rx: 6, class: 'cover' }); T(cov, 232, 157, '? 已遮住', 'tag t-strong', 'middle');
    rect(cov, 164, 170, 136, 31, { rx: 6, class: 'cover' }); T(cov, 232, 191, '? 已遮住', 'tag t-strong', 'middle');
    const rQ = row(234, '编码器 q(z | x=1)', '0.6', '0.4', 't-q');
    const note = T(g2, 160, 276, '先验和似然仍然看得到。', 'lbl-s', 'middle');
    return (t) => {
      drawArrow(e1, prog(t, 0.2, 0.9)); fade(t1, t, 0.4, 0.9); fade(n1, t, 0.8, 1.2); drawArrow(l1, prog(t, 1.1, 1.7)); fade(u1, t, 1.2, 1.7); fade(p1, t, 1.6, 2); fade(m1, t, 1.9, 2.4);
      drawArrow(e2, prog(t, 1.4, 2.1)); fade(t2, t, 1.6, 2.1); fade(n2, t, 2, 2.4); drawArrow(l2, prog(t, 2.3, 2.9)); fade(u2, t, 2.4, 2.9); fade(p2, t, 2.8, 3.2); fade(m2, t, 3, 3.5);
      fade(sum, t, 3.3, 3.9);
      const f = prog(t, 4, 4.8) * (1 - prog(t, 6.8, 7.4));
      op(fan, 0.7 * f); op(fanBox, f);
      tree.setAttribute('opacity', (1 - 0.82 * f).toFixed(3));
      fade(rPrior, t, 0.6, 1.2); fade(rLik, t, 1.2, 1.8); fade(rEv, t, 3.3, 3.9); fade(rPost, t, 3.6, 4.2);
      fade(cov, t, 7.6, 8.6); op(rEv.vals, 1 - prog(t, 7.6, 8.4)); op(rPost.vals, 1 - prog(t, 7.6, 8.4)); fade(rQ, t, 9.4, 10.4); fade(note, t, 10.6, 11.4);
    };
  },
};
void set;
