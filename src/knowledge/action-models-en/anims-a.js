// Teaching animations A00–A04. Each build(svg, player, narrow) draws once and returns render(t),
// a pure function of the timeline position t (seconds). Every number shown comes from calc.js.
import { s, set, op, tr, clamp, lerp, prog, lin, fmt, rect, T, panels, frame, robot, polyD, partialPts, arrow, drawArrow } from './engine.js';
import * as C from '../action-models/calc.js';

const PI = Math.PI;
const sc = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
const fade = (el, t, a, b) => op(el, prog(t, a, b));
const diamond = (g, x, y, r, cls) => s('path', { d: `M${-r} 0 L0 ${-r} L${r} 0 L0 ${r} Z`, transform: `translate(${x} ${y})`, class: cls }, g);
const angDeg = (x0, y0, x1, y1) => (Math.atan2(y1 - y0, x1 - x0) * 180) / PI;
function setPath(el, pts) { el.setAttribute('d', pts.length > 1 ? polyD(pts) : 'M0 0'); op(el, pts.length > 1 ? 1 : 0); }

/* ================= A00 overview ================= */
export const A00 = {
  duration: 18,
  keys: [
    { t: 0, label: 'Image and instruction become tagged vectors' },
    { t: 4, label: 'Noise becomes two candidate actions' },
    { t: 9, label: 'Action integrates into motion; predict the outcome' },
    { t: 14, label: 'Reward feedback and future prediction are optional' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 314 }, { w: 320, h: 314 }], narrow);
    // ---- scene panel
    frame(g1, 320, 314, 'Scene: go around the box');
    const sx = sc(0, 6, 30, 290), sy = sc(-2.4, 2.4, 250, 62);
    const grid = s('g', { class: 'grid' }, g1);
    for (let x = 0; x <= 6; x++) s('line', { x1: sx(x), y1: 62, x2: sx(x), y2: 250 }, grid);
    for (let y = -2; y <= 2; y++) s('line', { x1: 30, y1: sy(y), x2: 290, y2: sy(y) }, grid);
    rect(g1, sx(2.6), sy(0.4), sx(3.4) - sx(2.6), sy(-0.4) - sy(0.4), { rx: 3, class: 'obst' });
    T(g1, sx(3), sy(0) + 4, 'Box', 'tag', 'middle');
    s('circle', { cx: sx(5.6), cy: sy(0), r: 10, class: 'goal' }, g1);
    T(g1, sx(5.6), sy(0) + 26, 'Goal', 'tag t-tgt', 'middle');
    // camera inset + instruction bubble
    const cam = s('g', {}, g1);
    rect(cam, 196, 32, 108, 22, { rx: 5, class: 'f-soft-img' });
    for (let i = 0; i < 4; i++) rect(cam, 200 + i * 18, 36, 14, 14, { rx: 2, class: 'f-img', opacity: 0.35 + 0.15 * i });
    T(cam, 274, 47, 'Cam', 'tag t-img');
    const bub = s('g', {}, g1);
    rect(bub, 20, 270, 200, 28, { rx: 14, class: 'bubble' });
    T(bub, 120, 289, '“Go around the box”', 'lbl-s t-lang', 'middle');
    const sL = (ss) => [sx(0.4 + 5.2 * ss), sy(1.6 * Math.sin(PI * ss))];
    const sR = (ss) => [sx(0.4 + 5.2 * ss), sy(-1.6 * Math.sin(PI * ss))];
    const noise = [0, 0.9, -1.2, 1.4, -0.6, 1.8, -1.5, 0.7, -0.4, 1.1, 0];
    const sN = (ss) => { const f = ss * 10, i = Math.min(9, Math.floor(f)); return lerp(noise[i], noise[i + 1], f - i); };
    const pathL = s('path', { class: 'ln ln-act ln-dash' }, g1);
    const pathR = s('path', { class: 'ln ln-act' }, g1);
    const trail = s('path', { class: 'ln ln-act ln-thick' }, g1);
    const lblL = T(g1, sx(1.6), sy(1.75), 'Candidate: left', 'lbl-s t-act', 'middle');
    const lblR = T(g1, sx(1.6), sy(-1.75) + 12, 'Candidate: right', 'lbl-s t-act', 'middle');
    const ghost = robot(g1, 10, 'robot r-ghost');
    ghost.set(sx(5.6), sy(0), 0);
    // The predicted future sits at the goal while the real robot is still on its way, so the two never overlap.
    const ghostLbl = s('g', {}, g1);
    T(ghostLbl, 292, 84, 'Predicted: ends here ẑ', 'tag', 'end');
    s('line', { x1: sx(5.6), y1: 90, x2: sx(5.6), y2: sy(0) - 14, class: 'ln ln-mut ln-dash ln-thin' }, ghostLbl);
    T(g1, sx(0), 263, 'x=0', 'tag', 'middle'); T(g1, sx(6), 263, 'x=6 m', 'tag', 'end');
    const rb = robot(g1, 11, 'robot r-act');
    // ---- flow panel
    frame(g2, 320, 314, 'Data flow: three prediction targets');
    const tokI = [0, 1, 2].map((i) => rect(g2, 22 + i * 24, 40, 20, 20, { rx: 3, class: 'f-img' }));
    const tokL = [0, 1, 2].map((i) => rect(g2, 108 + i * 34, 44, 30, 13, { rx: 6.5, class: 'f-lang' }));
    T(g2, 22, 76, 'Patches', 'tag t-img'); T(g2, 158, 76, 'Words', 'tag t-lang');
    const cBox = rect(g2, 16, 86, 200, 56, { rx: 8, class: 'box' });
    T(g2, 24, 101, 'Condition c (tagged vectors)', 'tag');
    const vecs = [0, 1, 2, 3, 4, 5].map((i) => {
      const g = s('g', {}, g2);
      const x = 26 + i * 31;
      [0, 1, 2].forEach((j) => rect(g, x + j * 7, 126 - (6 + ((i * 7 + j * 5) % 11)), 5, 6 + ((i * 7 + j * 5) % 11), { class: i < 3 ? 'f-img' : 'f-lang' }));
      return g;
    });
    const srcTags = [0, 1, 2, 3, 4, 5].map((i) => T(g2, 26 + i * 31 + 9, 138, i < 3 ? 'img' : 'txt', 'tag ' + (i < 3 ? 't-img' : 't-lang'), 'middle'));
    const aBox = rect(g2, 16, 152, 200, 52, { rx: 8, class: 'f-soft-act' });
    T(g2, 24, 168, '① Action chunk a (what to do)', 'lbl-s t-act');
    const noiseA = [0.9, -0.7, 1.0, -0.9, 0.4, 0.8, -0.5, 0.6];
    const goodA = [0.7, -0.35, 0.8, -0.15, 0.8, 0.15, 0.7, 0.35];
    const aBars = noiseA.map((_, i) => rect(g2, 28 + i * 23, 186, 14, 1, { class: i % 2 ? 'f-lang' : 'f-act' }));
    
    const eBox = rect(g2, 16, 220, 200, 44, { rx: 8, class: 'box' });
    T(g2, 24, 237, 'Execute → motion (integrate)', 'lbl-s');
    const eTxt = T(g2, 24, 256, '', 'lbl-s');
    const fBox = s('g', {}, g2);
    rect(fBox, 226, 148, 86, 62, { rx: 8, class: 'box-dash' });
    T(fBox, 232, 166, '② Future', 'lbl-s');
    T(fBox, 232, 184, 'outcome', 'tag');
    T(fBox, 232, 202, 'opt. · C09', 'tag');
    const fAr = arrow(g2, 216, 242, 268, 211, 'arrow a-dash');
    const rBox = s('g', {}, g2);
    rect(rBox, 226, 222, 86, 62, { rx: 8, class: 'box-dash' });
    T(rBox, 232, 240, '③ Reward r', 'lbl-s');
    T(rBox, 232, 258, 'good or not', 'tag');
    T(rBox, 232, 276, 'opt. · C07', 'tag');
    const rAr = arrow(g2, 216, 252, 225, 252, 'arrow a-dash');
    // Reward feeds back to the action generator (C07): route around the future-state box into the action box.
    const back = s('g', {}, g2);
    s('path', { d: 'M312 246 C 320 210, 320 142, 296 141 L 232 141 Q 222 141 218 152', class: 'ln ln-mut ln-dash ln-thin' }, back);
    s('path', { d: 'M0 0 L-8 -4.5 L-8 4.5 Z', transform: 'translate(216.5 157) rotate(110)', class: 'arrow-head' }, back);
    const backLbl = T(g2, 312, 136, 'reward→update', 'tag', 'end');
    const main = T(g2, 16, 302, 'Main chain: input → action → execute', 'lbl-b');
    const arIn = arrow(g2, 116, 64, 116, 85, 'arrow');
    const arC = arrow(g2, 116, 142, 116, 151, 'arrow');
    const arA = arrow(g2, 116, 204, 116, 219, 'arrow');
    void cBox; void aBox; void eBox;
    return (t) => {
      // phase 1: tokens appear and become vectors
      tokI.forEach((el, i) => fade(el, t, 0.3 + i * 0.3, 0.9 + i * 0.3));
      tokL.forEach((el, i) => fade(el, t, 0.6 + i * 0.3, 1.2 + i * 0.3));
      drawArrow(arIn, prog(t, 1.8, 2.4));
      vecs.forEach((g, i) => { fade(g, t, 2.2 + i * 0.25, 2.7 + i * 0.25); });
      srcTags.forEach((el, i) => fade(el, t, 2.4 + i * 0.25, 2.9 + i * 0.25));
      drawArrow(arC, prog(t, 3.6, 4));
      // phase 2: noise -> two candidate paths; action bars noise -> structured
      const m = prog(t, 4.6, 8.4);
      const vis = prog(t, 4, 4.6);
      const ptsL = [], ptsR = [];
      for (let i = 0; i <= 40; i++) {
        const ss = i / 40, n = sN(ss);
        const [xL, yL] = sL(ss), [, yR] = sR(ss);
        const yn = sy(n * 0.9);
        ptsL.push([xL, lerp(yn, yL, m)]); ptsR.push([xL, lerp(yn, yR, m)]);
      }
      setPath(pathL, vis ? ptsL : []); setPath(pathR, vis ? ptsR : []);
      op(pathL, vis * (0.35 + 0.65 * m));
      fade(lblL, t, 7.6, 8.4); fade(lblR, t, 7.6, 8.4);
      aBars.forEach((el, i) => {
        const v = lerp(noiseA[i], goodA[i], m);
        const hgt = Math.abs(v) * 14 * prog(t, 4, 4.6);
        set(el, { y: (v >= 0 ? 188 - hgt : 188).toFixed(2), height: Math.max(0.5, hgt).toFixed(2) });
      });
      drawArrow(arA, prog(t, 8.6, 9));
      // phase 3: integrate along the right path
      const u = 0.65 * prog(t, 9, 13, (x) => x);
      const [rx, ry] = sR(u), [nx, ny] = sR(Math.min(1, u + 0.01));
      const [bx, by] = sR(Math.max(0, u - 0.01));
      rb.set(rx, ry, angDeg(bx, by, nx, ny));
      const tr2 = []; for (let i = 0; i <= 40 * u; i++) tr2.push(sR(i / 40)); tr2.push([rx, ry]);
      setPath(trail, u > 0.001 ? tr2 : []);
      const wx = 0.4 + 5.2 * u, wy = -1.6 * Math.sin(PI * u);
      eTxt.textContent = t >= 9 ? `(x, y) = (${fmt(wx, 2)}, ${fmt(wy, 2)}) m` : '';
      fade(fBox, t, 11.5, 12.3); drawArrow(fAr, prog(t, 11.5, 12.3));
      op(ghost, 0.55 * prog(t, 12, 12.8)); fade(ghostLbl, t, 12, 12.8);
      // phase 4: optional branches
      fade(rBox, t, 14, 14.8); drawArrow(rAr, prog(t, 14, 14.8));
      fade(back, t, 15, 16); fade(backLbl, t, 15.4, 16.2);
      fade(main, t, 16.4, 17.4);
    };
  },
};

/* ================= A01 loss and update ================= */
export const A01 = {
  duration: 16,
  keys: [
    { t: 0, label: 'Error −2 becomes area 4' },
    { t: 4, label: 'Gradient −4 × 0.25: ŷ 1 → 2, loss 1' },
    { t: 9, label: 'logits → probabilities → −ln p' },
    { t: 14, label: 'Three axes: target, source, loss' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 316 }, { w: 320, h: 316 }], narrow);
    frame(g1, 320, 316, 'Regression: one update');
    const sx = sc(-1, 5, 26, 214), base = 176, u = 31.3;
    s('line', { x1: 26, y1: base, x2: 214, y2: base, class: 'axis' }, g1);
    for (let v = -1; v <= 5; v++) { s('line', { x1: sx(v), y1: base, x2: sx(v), y2: base + 4, class: 'tick' }, g1); T(g1, sx(v), base + 16, String(v).replace('-', '−'), 'tag', 'middle'); }
    const sq = rect(g1, 0, 0, 0, 0, { class: 'f-soft-err' });
    const sqTxt = T(g1, 0, 0, '', 'lbl-num t-err', 'middle');
    const err = s('line', { x1: 0, y1: base + 2, x2: 0, y2: base + 2, class: 'ln ln-err ln-thick' }, g1);
    const errTxt = T(g1, 0, base + 34, '', 'lbl-s t-err', 'middle');
    diamond(g1, sx(3), base, 8, 'f-tgt');
    T(g1, sx(3) + 8, base - 8, 'target 3', 'lbl-s t-tgt');
    const pred = s('circle', { r: 7, class: 'f-act' }, g1);
    const predTxt = T(g1, 0, base - 10, '', 'lbl-num t-act', 'end');
    const gTxt = T(g1, 14, 46, '', 'lbl-s');
    const gTxt2 = T(g1, 14, 64, '', 'lbl-s t-act');
    const upd = arrow(g1, sx(1), base + 48, sx(2), base + 48, 'arrow a-act');
    // inset loss curve
    const ix = sc(-1, 5, 222, 306), iy = sc(0, 16, 176, 96);
    s('line', { x1: 222, y1: 176, x2: 306, y2: 176, class: 'axis' }, g1);
    const lp = []; for (let v = -1; v <= 5.001; v += 0.1) lp.push([ix(v), iy(C.regLoss(v))]);
    s('path', { d: polyD(lp), class: 'ln ln-mut ln-thin' }, g1);
    T(g1, 264, 192, 'loss L(ŷ)', 'tag', 'middle');
    const lDot = s('circle', { r: 4.5, class: 'f-act' }, g1);
    const axes1 = s('g', {}, g1);
    [['Predicts', 'velocity ŷ (scalar)'], ['Target from', 'human label or built from data'], ['Loss', 'MSE (ŷ − y)²']].forEach(([a, b], i) => {
      rect(axes1, 14, 242 + i * 24, 292, 21, { rx: 5, class: i === 0 ? 'f-soft-act' : i === 1 ? 'f-soft-tgt' : 'f-soft-err' });
      T(axes1, 22, 257 + i * 24, a, 'lbl-s'); T(axes1, 100, 257 + i * 24, b, 'lbl-s');
    });
    frame(g2, 320, 316, 'Classification: scores → probs → loss');
    const a0 = Math.log(4), cl = C.clsLoss(a0);
    const lg = sc(0, 2, 120, 50);
    s('line', { x1: 20, y1: 120, x2: 140, y2: 120, class: 'axis' }, g2);
    const lgBars = [a0, 0].map((v, i) => rect(g2, 34 + i * 54, 120, 36, 0, { class: i ? 'f-soft-mut' : 'f-soft-act' }));
    const lgTxt = [a0, 0].map((v, i) => T(g2, 52 + i * 54, 116, '', 'lbl-num', 'middle'));
    T(g2, 52, 136, 'left✓', 'tag', 'middle'); T(g2, 106, 136, 'right', 'tag', 'middle');
    T(g2, 80, 44, 'logits', 'tag', 'middle');
    const smAr = arrow(g2, 146, 90, 172, 90, 'arrow');
    const smT = T(g2, 159, 80, 'Softmax', 'tag', 'middle');
    const pb = sc(0, 1, 120, 50);
    s('line', { x1: 176, y1: 120, x2: 304, y2: 120, class: 'axis' }, g2);
    const pBars = [cl.p, cl.q].map((v, i) => rect(g2, 192 + i * 56, 120, 36, 0, { class: i ? 'f-mut' : 'f-act' }));
    const pTxt = [cl.p, cl.q].map((v, i) => T(g2, 210 + i * 56, 116, '', 'lbl-num', 'middle'));
    T(g2, 210, 136, 'left✓', 'tag', 'middle'); T(g2, 266, 136, 'right', 'tag', 'middle');
    T(g2, 240, 44, 'probabilities', 'tag', 'middle');
    const cx = sc(0, 1, 44, 300), cy = sc(0, 2, 214, 152);
    const curve = s('path', { class: 'ln ln-mut ln-thin' }, g2);
    const cpts = []; for (let v = 0.15; v <= 1.0001; v += 0.01) cpts.push([cx(v), cy(-Math.log(v))]);
    s('line', { x1: 44, y1: 212, x2: 300, y2: 212, class: 'axis' }, g2);
    T(g2, 44, 226, '0', 'tag', 'middle'); T(g2, cx(0.8), 226, '0.8', 'tag', 'middle'); T(g2, cx(1), 226, 'p=1', 'tag', 'middle');
    const cLbl = T(g2, 48, 160, '−ln p', 'tag');
    const ghost = s('circle', { cx: cx(0.2), cy: cy(1.6094379), r: 4, class: 'f-mut' }, g2);
    const ghostT = T(g2, cx(0.2) + 8, cy(1.6094379) + 4, 'p=0.2 → 1.6094', 'tag');
    const cDot = s('circle', { r: 6, class: 'f-act' }, g2);
    const cT = T(g2, 0, 0, '', 'lbl-num t-act');
    const axes2 = s('g', {}, g2);
    [['Predicts', 'class probs [p, 1−p]'], ['Target from', 'human label or built from data'], ['Loss', 'cross-entropy −ln p']].forEach(([a, b], i) => {
      rect(axes2, 14, 242 + i * 24, 292, 21, { rx: 5, class: i === 0 ? 'f-soft-act' : i === 1 ? 'f-soft-tgt' : 'f-soft-err' });
      T(axes2, 22, 257 + i * 24, a, 'lbl-s'); T(axes2, 100, 257 + i * 24, b, 'lbl-s');
    });
    return (t) => {
      // regression
      const yhat = lerp(1, 2, prog(t, 6.5, 8.5));
      const e = yhat - 3, L = e * e;
      set(pred, { cx: sx(yhat), cy: base });
      predTxt.setAttribute('x', sx(yhat) - 6); predTxt.textContent = `ŷ=${fmt(yhat, 3)}`;
      const pe = prog(t, 0.5, 1.6);
      set(err, { x1: sx(yhat), x2: lerp(sx(yhat), sx(3), pe) });
      op(err, pe > 0 ? 1 : 0);
      errTxt.setAttribute('x', (sx(yhat) + sx(3)) / 2); errTxt.textContent = `error ${fmt(e, 3)}`; fade(errTxt, t, 1.2, 1.8);
      const ps = prog(t, 1.8, 3.4), side = Math.abs(e) * u * ps;
      set(sq, { x: sx(yhat).toFixed(2), y: (base - side).toFixed(2), width: side.toFixed(2), height: side.toFixed(2) });
      set(sqTxt, { x: (sx(yhat) + side / 2).toFixed(2), y: (base - side - 6).toFixed(2) });
      sqTxt.textContent = `(${fmt(e, 3)})² = ${fmt(L, 3)}`; fade(sqTxt, t, 3, 3.6);
      gTxt.textContent = t < 4 ? '' : `gradient 2(ŷ−3) = ${fmt(2 * (1 - 3), 3)}`;
      gTxt2.textContent = t < 5 ? '' : (t < 8.5 ? '× learning rate 0.25: ŷ ← 1 − 0.25×(−4) = 2' : `after update ŷ=2, loss 4 → ${fmt(L, 3)}`);
      drawArrow(upd, prog(t, 5, 6.3));
      set(lDot, { cx: ix(yhat), cy: iy(L) }); fade(lDot, t, 3, 3.6);
      fade(axes1, t, 14, 15);
      // classification: the whole right panel fades in when its part of the story starts
      op(g2, 0.25 + 0.75 * prog(t, 8.6, 9.2));
      const pl = prog(t, 9, 10);
      lgBars.forEach((el, i) => { const v = [a0, 0][i]; const hh = (120 - lg(v)) * pl; set(el, { y: 120 - hh, height: Math.max(0.5, hh) }); });
      lgTxt.forEach((el, i) => { const v = [a0, 0][i]; el.setAttribute('y', lg(v) - 5 - (1 - pl) * (120 - lg(v))); el.textContent = i ? '0' : 'ln4≈1.386'; op(el, pl); });
      drawArrow(smAr, prog(t, 10, 10.8)); fade(smT, t, 10, 10.8);
      const pp = prog(t, 10.8, 11.8);
      pBars.forEach((el, i) => { const v = [cl.p, cl.q][i]; const hh = (120 - pb(v)) * pp; set(el, { y: 120 - hh, height: Math.max(0.5, hh) }); });
      pTxt.forEach((el, i) => { const v = [cl.p, cl.q][i]; el.setAttribute('y', 116 - (120 - pb(v)) * pp); el.textContent = fmt(v, 4); op(el, pp); });
      const pc = prog(t, 12, 13);
      setPath(curve, pc > 0 ? partialPts(cpts, pc) : []); fade(cLbl, t, 12, 12.6);
      const pd = prog(t, 12.8, 13.6);
      const dp = lerp(1, cl.p, pd);
      set(cDot, { cx: cx(dp), cy: cy(-Math.log(dp)) }); op(cDot, pd > 0 ? 1 : 0);
      set(cT, { x: 300, y: cy(-Math.log(dp)) - 12 }); cT.setAttribute('text-anchor', 'end'); cT.textContent = `L = ${fmt(-Math.log(dp), 4)}`; op(cT, pd);
      fade(ghost, t, 13.2, 13.8); fade(ghostT, t, 13.2, 13.8);
      fade(axes2, t, 14.4, 15.4);
    };
  },
};

/* ================= A02 attention ================= */
export const A02 = {
  duration: 16,
  keys: [
    { t: 0, label: 'Dot Q with each K and scale: 1 and 0' },
    { t: 4, label: 'Softmax: 0.7311 and 0.2689' },
    { t: 8, label: 'Weighted sum of V: output 2.6894' },
    { t: 12, label: 'Mask position 2: output becomes 0' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }], narrow);
    const r0 = C.attention(0, false), r1 = C.attention(0, true);
    frame(g1, 320, 300, 'Vectors: Q and two Ks');
    const ox = 60, oy = 236, u = 100;
    s('line', { x1: ox - 10, y1: oy, x2: ox + 220, y2: oy, class: 'axis' }, g1);
    s('line', { x1: ox, y1: oy + 10, x2: ox, y2: oy - 170, class: 'axis' }, g1);
    const k1 = arrow(g1, ox, oy, ox + u, oy, 'arrow a-img');
    const k1t = T(g1, ox + u - 4, oy + 28, 'K1=(1,0)', 'lbl-s t-img', 'middle');
    const k2 = arrow(g1, ox, oy, ox, oy - u, 'arrow a-img');
    const k2t = T(g1, ox + 8, oy - u + 4, 'K2=(0,1)', 'lbl-s t-img');
    // Q points the same way as K1; draw it 12 px above the axis so K1 stays visible.
    const q = arrow(g1, ox, oy - 12, ox + u * Math.SQRT2, oy - 12, 'arrow a-act');
    const qt = T(g1, ox + u * Math.SQRT2 - 4, oy - 22, 'Q=√2(1,0)', 'lbl-s t-act', 'middle');
    const proj1 = T(g1, ox + u * Math.SQRT2 + 8, oy - 8, 'same dir as K1', 'tag');
    const d1 = T(g1, 16, 52, 'Q·K1 = √2, ÷√2 = 1', 'lbl-num');
    const d2 = T(g1, 16, 72, 'Q·K2 = 0, ÷√2 = 0', 'lbl-num');
    const maskX = s('g', {}, g1);
    s('line', { x1: ox - 12, y1: oy - u / 2 - 12, x2: ox + 12, y2: oy - u / 2 + 12, class: 'xmark' }, maskX);
    s('line', { x1: ox - 12, y1: oy - u / 2 + 12, x2: ox + 12, y2: oy - u / 2 - 12, class: 'xmark' }, maskX);
    T(maskX, ox + 18, oy - u / 2 + 5, 'mask: blocked', 'lbl-s t-err');
    frame(g2, 320, 300, 'Scores → weights → output');
    const cols = [150, 236];
    T(g2, 14, 66, 'Scaled score', 'lbl-s'); T(g2, 14, 126, 'Weight', 'lbl-s'); T(g2, 14, 186, 'V', 'lbl-s'); T(g2, 14, 260, 'Output', 'lbl-s');
    T(g2, cols[0] + 34, 42, 'Pos 1', 'tag', 'middle'); T(g2, cols[1] + 34, 42, 'Pos 2', 'tag', 'middle');
    const scCell = cols.map((x) => rect(g2, x, 48, 68, 28, { rx: 6, class: 'cell' }));
    const scTxt = cols.map((x) => T(g2, x + 34, 67, '', 'lbl-num', 'middle'));
    const expT = T(g2, 14, 96, '', 'tag');
    const wBar = cols.map((x) => rect(g2, x + 1, 109, 0, 26, { rx: 5, class: 'f-soft-act bar' })); // partial fill, the number sits on the whole cell
    const wTxt = cols.map((x) => T(g2, x + 34, 127, '', 'lbl-num', 'middle'));
    cols.forEach((x) => rect(g2, x, 108, 68, 28, { rx: 6, fill: 'none', class: 'cell', 'fill-opacity': 0 }));
    const vCell = cols.map((x, i) => { const g = s('g', {}, g2); rect(g, x, 168, 68, 28, { rx: 6, class: 'f-soft-img' }); T(g, x + 34, 187, i ? '10' : '0', 'lbl-num', 'middle'); return g; });
    const outBox = rect(g2, 150, 242, 154, 30, { rx: 8, class: 'f-soft-acc' });
    const outTxt = T(g2, 227, 263, '', 'lbl-xl t-acc', 'middle');
    const links = cols.map((x) => s('line', { x1: x + 34, y1: 196, x2: 227, y2: 242, class: 'ln ln-act' }, g2));
    // Contributions sit on two separate lines at the left, so they never run into each other.
    const contr = cols.map((x, i) => T(g2, 14, 214 + i * 16, '', 'tag'));
    void outBox;
    return (t) => {
      drawArrow(k1, prog(t, 0, 0.8)); fade(k1t, t, 0.3, 0.8);
      drawArrow(k2, prog(t, 0.3, 1.1)); fade(k2t, t, 0.6, 1.1);
      drawArrow(q, prog(t, 1, 1.8)); fade(qt, t, 1.4, 1.8);
      fade(proj1, t, 2, 2.6); fade(d1, t, 2.2, 2.8); fade(d2, t, 2.8, 3.4);
      const pm = prog(t, 12.2, 13.6);
      const masked = t >= 12.2;
      op(k2, masked ? 1 - 0.65 * pm : (t >= 0.3 ? 1 : 0));
      fade(maskX, t, 12.2, 12.9);
      // scores
      scTxt.forEach((el, i) => { el.textContent = i === 1 && masked && pm > 0.5 ? '−∞' : fmt(r0.scaled[i], 4); op(el, prog(t, 2.6 + i * 0.6, 3.2 + i * 0.6)); });
      scCell[1].setAttribute('class', masked && pm > 0.5 ? 'cell-bad' : 'cell');
      expT.textContent = t < 4 ? '' : (masked && pm > 0.5 ? 'e¹ = 2.7183, e^(−∞) = 0, sum = 2.7183' : 'e¹ = 2.7183, e⁰ = 1, sum = 3.7183');
      fade(expT, t, 4, 4.8);
      // weights: unmasked -> masked
      const pw = prog(t, 5, 7);
      const w = r0.w.map((v, i) => lerp(v, r1.w[i], pm) * pw + 0 * (1 - pw));
      wBar.forEach((el, i) => el.setAttribute('width', (66 * w[i]).toFixed(2)));
      wTxt.forEach((el, i) => { el.textContent = fmt(lerp(r0.w[i], r1.w[i], pm), 4); op(el, pw); });
      vCell.forEach((g, i) => fade(g, t, 8 + i * 0.4, 8.6 + i * 0.4));
      const pc = prog(t, 9, 11);
      const wNow = r0.w.map((v, i) => lerp(v, r1.w[i], pm));
      links.forEach((el, i) => { el.setAttribute('stroke-width', (1 + 9 * wNow[i]).toFixed(2)); op(el, pc * (0.25 + 0.75 * wNow[i])); });
      contr.forEach((el, i) => { el.textContent = `Pos ${i + 1}: ${fmt(wNow[i], 4)} × ${i ? 10 : 0} = ${fmt(wNow[i] * C.ATT.V[i], 4)}`; op(el, pc); });
      const out = 10 * wNow[1] * pc;
      outTxt.textContent = fmt(out, 4); op(outTxt, pc > 0 ? 1 : 0);
    };
  },
};

/* ================= A03 average of two good answers ================= */
export const A03 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Two demos y=±2sin(πs)' },
    { t: 5, label: 'Pair points with the same s; midpoints form a straight line' },
    { t: 10, label: 'Slice x=3: the optimum a=0 is inside the box' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }], narrow);
    frame(g1, 320, 300, 'Top view: two demos and their mean');
    const sx = sc(0, 6, 24, 296), sy = sc(-2.7, 2.7, 270, 50);
    const grid = s('g', { class: 'grid' }, g1);
    for (let x = 0; x <= 6; x++) s('line', { x1: sx(x), y1: 50, x2: sx(x), y2: 270 }, grid);
    for (let y = -2; y <= 2; y++) s('line', { x1: 24, y1: sy(y), x2: 296, y2: sy(y) }, grid);
    const obst = s('circle', { cx: sx(3), cy: sy(0), r: sx(3.5) - sx(3), class: 'obst' }, g1);
    T(g1, sx(3) + 26, sy(0) - 18, 'box', 'tag');
    s('circle', { cx: sx(0), cy: sy(0), r: 5, class: 'f-mut' }, g1); T(g1, sx(0) + 4, sy(0) + 24, '(0,0)', 'tag');
    diamond(g1, sx(6), sy(0), 6, 'f-tgt'); T(g1, sx(6) - 4, sy(0) + 24, '(6,0)', 'tag', 'end');
    const N = 60;
    const up = [], dn = [], av = [];
    for (let i = 0; i <= N; i++) { const ss = i / N; up.push([sx(6 * ss), sy(C.demoY(ss, 1))]); dn.push([sx(6 * ss), sy(C.demoY(ss, -1))]); av.push([sx(6 * ss), sy(0)]); }
    const pu = s('path', { class: 'ln ln-tgt' }, g1), pd = s('path', { class: 'ln ln-tgt' }, g1), pa = s('path', { class: 'ln ln-act ln-thick' }, g1);
    const tu = T(g1, sx(0.2), sy(2.35), 'demo +2 (50%)', 'lbl-s t-tgt');
    const td = T(g1, sx(1.5), sy(-2.3) + 10, 'demo −2 (50%)', 'lbl-s t-tgt', 'middle');
    const pairs = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((ss) => {
      const g = s('g', {}, g1);
      s('line', { x1: sx(6 * ss), y1: sy(C.demoY(ss, 1)), x2: sx(6 * ss), y2: sy(C.demoY(ss, -1)), class: 'ln ln-mut ln-thin ln-dot' }, g);
      s('circle', { cx: sx(6 * ss), cy: sy(0), r: 3.5, class: 'f-act' }, g);
      return g;
    });
    const sec = s('line', { x1: sx(3), y1: 50, x2: sx(3), y2: 270, class: 'ln ln-err ln-dash ln-thin' }, g1);
    const hit = T(g1, sx(3) + 6, 64, 'x=3: mean hits the box', 'lbl-s t-err');
    frame(g2, 320, 300, 'Slice x=3: targets and loss');
    const ax = sc(-3, 3, 40, 296);
    const ny = 80;
    s('line', { x1: 40, y1: ny, x2: 296, y2: ny, class: 'axis' }, g2);
    for (let v = -3; v <= 3; v++) { s('line', { x1: ax(v), y1: ny, x2: ax(v), y2: ny + 4, class: 'tick' }, g2); T(g2, ax(v), ny + 16, String(v).replace('-', '−'), 'tag', 'middle'); }
    const band = rect(g2, ax(-0.5), ny - 12, ax(0.5) - ax(-0.5), 24, { class: 'f-soft-err' });
    const bandT = T(g2, ax(0), ny - 18, 'box slice', 'tag t-err', 'middle');
    const tg = [-2, 2].map((v) => { const g = s('g', {}, g2); diamond(g, ax(v), ny, 8, 'f-tgt'); T(g, ax(v), ny - 14, `${v > 0 ? '+' : '−'}2 · 50%`, 'lbl-s t-tgt', 'middle'); return g; });
    const mid = s('circle', { cx: ax(0), cy: ny, r: 7, class: 'f-act' }, g2);
    const ly = sc(0, 13, 270, 140);
    s('line', { x1: 40, y1: 270, x2: 296, y2: 270, class: 'axis' }, g2);
    s('line', { x1: 40, y1: 140, x2: 40, y2: 270, class: 'axis' }, g2);
    for (let v = -3; v <= 3; v++) T(g2, ax(v), 284, String(v).replace('-', '−'), 'tag', 'middle');
    T(g2, 300, 270, 'a', 'tag'); T(g2, 46, 148, 'L', 'tag');
    T(g2, 168, 126, 'L(a) = ½(a+2)² + ½(a−2)² = a² + 4', 'tag', 'middle');
    const lpts = []; for (let v = -3; v <= 3.0001; v += 0.05) lpts.push([ax(v), ly(C.sectionLoss(v, 0.5))]);
    const lc = s('path', { class: 'ln ln-mut' }, g2);
    const lmin = s('circle', { cx: ax(0), cy: ly(4), r: 6, class: 'f-act' }, g2);
    const lminT = T(g2, ax(0) + 10, ly(4) + 18, 'minimum a=0, L=4', 'lbl-num t-act');
    void obst;
    return (t) => {
      setPath(pu, partialPts(up, prog(t, 0.4, 4.4)));
      setPath(pd, partialPts(dn, prog(t, 0.6, 4.6)));
      fade(tu, t, 3.5, 4.3); fade(td, t, 3.7, 4.5);
      pairs.forEach((g, i) => fade(g, t, 5 + i * 0.35, 5.4 + i * 0.35));
      setPath(pa, partialPts(av, prog(t, 7.6, 9.6)));
      fade(sec, t, 10, 10.6); fade(hit, t, 11.4, 12.2);
      tg.forEach((g) => fade(g, t, 5.4, 6.2));
      fade(band, t, 10, 10.8); fade(bandT, t, 10, 10.8);
      const pm = prog(t, 8, 9.6);
      fade(mid, t, 8, 8.6);
      mid.setAttribute('r', (7 + 3 * Math.sin(pm * PI)).toFixed(2));
      setPath(lc, partialPts(lpts, prog(t, 10.4, 12.6)));
      fade(lmin, t, 12.6, 13.2); fade(lminT, t, 12.8, 13.6);
    };
  },
};

/* ================= A04 integration ================= */
export const A04 = {
  duration: 16,
  keys: [
    { t: 0, label: 'Start (0,0,0), control v=1, ω=π/2' },
    { t: 4, label: 'Δt=0.5: two straight segments vs the exact arc' },
    { t: 10, label: 'Δt=0.1: much closer to the arc' },
    { t: 15, label: 'Same control, different integration accuracy' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 300 }, { w: 320, h: 300 }], narrow);
    const v = 1, w = PI / 2;
    const E5 = C.eulerPath(v, w, 0.5), E1 = C.eulerPath(v, w, 0.1), ex = C.exactState(v, w, 1);
    const err5 = C.dist(E5.at(-1), ex), err1 = C.dist(E1.at(-1), ex);
    frame(g1, 320, 300, 'Top view: one control');
    const sx = sc(-0.15, 1.05, 40, 290), sy = sc(-0.12, 0.8, 286, 96);
    const grid = s('g', { class: 'grid' }, g1);
    for (let x = 0; x <= 1.001; x += 0.25) s('line', { x1: sx(x), y1: 96, x2: sx(x), y2: 286 }, grid);
    for (let y = 0; y <= 0.9; y += 0.25) s('line', { x1: 40, y1: sy(y), x2: 290, y2: sy(y) }, grid);
    T(g1, sx(1), sy(0) + 16, '1 m', 'tag', 'middle');
    const arc = s('path', { class: 'ln ln-tgt' }, g1);
    const pE5 = s('path', { class: 'ln ln-act' }, g1);
    const pE1 = s('path', { class: 'ln ln-act ln-thin' }, g1);
    const dots5 = E5.map((q) => s('circle', { cx: sx(q.x), cy: sy(q.y), r: 4, class: 'f-act' }, g1));
    const rX = robot(g1, 10, 'robot r-tgt');
    const rE = robot(g1, 10, 'robot r-act');
    const end5 = s('g', {}, g1);
    s('line', { x1: sx(E5.at(-1).x), y1: sy(E5.at(-1).y), x2: sx(ex.x), y2: sy(ex.y), class: 'ln ln-err ln-dash' }, end5);
    T(end5, 14, 70, `Δt=0.5 Euler end (${fmt(E5.at(-1).x, 4)}, ${fmt(E5.at(-1).y, 4)})`, 'lbl-s t-act');
    T(end5, 14, 90, `Exact end (${fmt(ex.x, 4)}, ${fmt(ex.y, 4)})`, 'lbl-s t-tgt');
    T(g1, 14, 46, 'green: exact arc   purple: Euler', 'tag');
    const dtLbl = T(g1, 306, 24, '', 'lbl-b t-act', 'end');
    frame(g2, 320, 300, 'Dashboard: control and physical clock');
    T(g2, 14, 56, 'Control input (constant)', 'lbl-s');
    rect(g2, 14, 64, 140, 30, { rx: 6, class: 'f-soft-act' }); T(g2, 84, 84, 'v = 1 m/s', 'lbl-num', 'middle');
    rect(g2, 164, 64, 140, 30, { rx: 6, class: 'f-soft-act' }); T(g2, 234, 84, 'ω = π/2 rad/s', 'lbl-num', 'middle');
    // clock
    const cx0 = 54, cy0 = 140, R = 28;
    s('circle', { cx: cx0, cy: cy0, r: R, class: 'box' }, g2);
    const hand = s('line', { x1: cx0, y1: cy0, x2: cx0, y2: cy0 - R + 4, class: 'ln ln-acc' }, g2);
    const clk = T(g2, 96, 136, '', 'lbl-num');
    T(g2, 96, 156, 'physical time (not generation time τ)', 'tag');
    const state = T(g2, 14, 196, '', 'lbl-num t-act');
    T(g2, 14, 222, 'End-point error', 'lbl-s');
    const b5 = rect(g2, 90, 230, 0, 20, { rx: 4, class: 'f-err' });
    const b5t = T(g2, 0, 245, '', 'lbl-num');
    const b1 = rect(g2, 90, 258, 0, 20, { rx: 4, class: 'f-soft-err' });
    const b1t = T(g2, 0, 273, '', 'lbl-num');
    T(g2, 14, 245, 'Δt=0.5', 'lbl-s'); T(g2, 14, 273, 'Δt=0.1', 'lbl-s');
    const bw = (e) => (e / 0.4) * 160;
    const arcPts = (tt) => { const a = []; for (let i = 0; i <= 60; i++) { const S = C.exactState(v, w, (i / 60) * tt); a.push([sx(S.x), sy(S.y)]); } return a; };
    const eulerPts = (E, tt) => { const a = E.filter((q) => q.t <= tt + 1e-9).map((q) => [sx(q.x), sy(q.y)]); const e = C.eulerAt(E, tt); a.push([sx(e.x), sy(e.y)]); return a; };
    return (t) => {
      let phys, pass;
      if (t < 4) { phys = 0; pass = 0; } else if (t < 10) { phys = prog(t, 4.3, 9.5, (x) => x); pass = 1; } else { phys = prog(t, 10.2, 14.6, (x) => x); pass = 2; }
      dtLbl.textContent = pass === 2 ? 'Δt = 0.1 s' : 'Δt = 0.5 s';
      setPath(arc, arcPts(pass === 0 ? 0 : pass === 1 ? phys : 1));
      if (pass === 2) setPath(arc, arcPts(1));
      setPath(pE5, eulerPts(E5, pass === 0 ? 0 : pass === 1 ? phys : 1));
      op(pE5, pass === 2 ? 0.35 : (pass === 1 ? 1 : 0));
      dots5.forEach((d, i) => op(d, pass >= 1 && E5[i].t <= (pass === 1 ? phys : 1) + 1e-9 ? (pass === 2 ? 0.35 : 1) : 0));
      setPath(pE1, pass === 2 ? eulerPts(E1, phys) : []);
      const tt = pass === 0 ? 0 : (pass === 1 ? phys : phys);
      const S = C.exactState(v, w, tt); rX.set(sx(S.x), sy(S.y), (-S.th * 180) / PI);
      const Eu = C.eulerAt(pass === 2 ? E1 : E5, tt); rE.set(sx(Eu.x), sy(Eu.y), (-Eu.th * 180) / PI);
      fade(end5, t, 9.5, 10);
      hand.setAttribute('transform', `rotate(${(tt * 360).toFixed(2)} ${cx0} ${cy0})`);
      clk.textContent = `t = ${fmt(tt, 2)} s / 1 s`;
      state.textContent = t < 0.5 ? '' : `Euler state (${fmt(Eu.x, 3)}, ${fmt(Eu.y, 3)}, θ=${fmt(Eu.th, 3)})`;
      const p5 = prog(t, 9.5, 10), p1 = prog(t, 14.6, 15.2);
      b5.setAttribute('width', (bw(err5) * p5).toFixed(2)); set(b5t, { x: 96 + bw(err5) * p5 }); b5t.textContent = p5 > 0 ? `${fmt(err5, 4)} m` : ''; op(b5t, p5);
      b1.setAttribute('width', (bw(err1) * p1).toFixed(2)); set(b1t, { x: 96 + bw(err1) * p1 }); b1t.textContent = p1 > 0 ? `${fmt(err1, 4)} m` : ''; op(b1t, p1);
    };
  },
};
