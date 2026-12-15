// Teaching animations A05–A09 (same contract as anims-a.js: build once, render(t) is pure).
import { s, set, op, lerp, prog, fmt, rect, T, panels, frame, robot, polyD, partialPts, arrow, drawArrow } from './engine.js';
import * as C from '../action-models/calc.js';

const PI = Math.PI;
const sc = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
const fade = (el, t, a, b) => op(el, prog(t, a, b));
const diamond = (g, x, y, r, cls) => s('path', { d: `M${-r} 0 L0 ${-r} L${r} 0 L0 ${r} Z`, transform: `translate(${x} ${y})`, class: cls }, g);
function setPath(el, pts) { el.setAttribute('d', pts.length > 1 ? polyD(pts) : 'M0 0'); op(el, pts.length > 1 ? 1 : 0); }
function fieldArrows(g, sx, sy) {
  const fg = s('g', { class: 'field' }, g);
  for (let ti = 0; ti < 9; ti++) {
    const tau = 0.06 + ti * 0.11;
    for (let xi = -3; xi <= 3.001; xi += 0.75) {
      const v = C.fmVelocity(xi, tau);
      const x1 = sx(xi), y1 = sy(tau), x2 = sx(xi + v * 0.06), y2 = sy(tau + 0.06);
      const L = Math.hypot(x2 - x1, y2 - y1), k = Math.min(1, 15 / L);
      const ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k;
      s('line', { x1, y1, x2: ex, y2: ey }, fg);
      s('path', { d: 'M0 0 L-5 -2.6 L-5 2.6 Z', transform: `translate(${ex} ${ey}) rotate(${(Math.atan2(ey - y1, ex - x1) * 180) / PI})` }, fg);
    }
  }
  return fg;
}

// Append base+subscript pairs as tspans, e.g. sub(el, ['π', 'old']) renders π with a subscript "old".
function sub(el, ...pairs) {
  for (const [base, low] of pairs) {
    s('tspan', {}, el).textContent = base;
    const lo = s('tspan', { 'baseline-shift': 'sub', 'font-size': '0.72em' }, el); lo.textContent = low;
  }
  return el;
}

/* ================= A05 flow matching: training vs sampling ================= */
export const A05 = {
  duration: 20,
  keys: [
    { t: 0, label: 'Training: z and a known, target velocity is always 3' },
    { t: 5, label: 'Many pairs average locally into a velocity field' },
    { t: 10, label: 'Sampling: start from noise, follow the field' },
    { t: 17, label: 'Generation time τ and physical time t are separate axes' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 380 }, { w: 320, h: 380 }], narrow);
    const sx = sc(-3.2, 3.2, 34, 304), sy = sc(0, 1, 290, 80);
    const axes = (g) => {
      s('line', { x1: 34, y1: 290, x2: 304, y2: 290, class: 'axis' }, g);
      for (const v of [-2, -1, 0, 1, 2]) { s('line', { x1: sx(v), y1: 290, x2: sx(v), y2: 294, class: 'tick' }, g); T(g, sx(v), 306, String(v).replace('-', '−'), 'tag', 'middle'); }
      s('line', { x1: 34, y1: 80, x2: 304, y2: 80, class: 'ln ln-mut ln-thin ln-dot' }, g);
      T(g, 30, 294, 'τ=0', 'tag', 'end'); T(g, 30, 84, 'τ=1', 'tag', 'end');
      T(g, 304, 320, 'action x', 'tag', 'end');
    };
    // ---- training
    frame(g1, 320, 380, 'Training · endpoints z and a known', 'pn-train');
    T(g1, 14, 46, 'needs clean a for the target', 'tag t-tgt');
    axes(g1);
    const f1 = fieldArrows(g1, sx, sy);
    const main = s('path', { class: 'ln ln-tgt' }, g1);
    const z0 = s('circle', { cx: sx(-1), cy: sy(0), r: 6, class: 'f-mut' }, g1);
    const z0t = T(g1, sx(-1) - 10, sy(0) - 8, 'z=−1', 'lbl-s', 'end');
    const a0 = diamond(g1, sx(2), sy(1), 8, 'f-tgt');
    const a0t = T(g1, sx(2) + 12, sy(1) + 18, 'a=2', 'lbl-s t-tgt');
    const xt = s('circle', { r: 6.5, class: 'f-act' }, g1);
    const sup = arrow(g1, 0, 0, 1, 1, 'arrow a-tgt');
    const supT = T(g1, 0, 0, '', 'lbl-s t-tgt');
    const tauT = T(g1, 306, 46, '', 'lbl-num', 'end');
    const others = [[-2, 2], [2, -2], [1.2, -2], [0.3, 2]].map(([z, a]) => s('line', { x1: sx(z), y1: sy(0), x2: sx(a), y2: sy(1), class: 'ln ln-mut ln-thin ln-dash' }, g1));
    const cross = s('g', {}, g1);
    const vP = arrow(cross, sx(0), sy(0.5), sx(0) + 40, sy(0.5) - 10, 'arrow a-tgt');
    const vM = arrow(cross, sx(0), sy(0.5), sx(0) - 40, sy(0.5) - 10, 'arrow a-tgt');
    s('circle', { cx: sx(0), cy: sy(0.5), r: 9, class: 'hl-ring' }, cross);
    T(cross, 14, 330, '○ two pairs cross at (0, 0.5): u = +4 and −4', 'tag');
    T(cross, 14, 348, `average → conditional mean v(0, 0.5) = ${fmt(C.fmVelocity(0, 0.5), 3)}`, 'lbl-s t-act');
    // ---- sampling
    frame(g2, 320, 380, 'Sampling · only noise, no a', 'pn-sample');
    T(g2, 14, 46, 'follow the field', 'tag t-act');
    axes(g2);
    const f2 = fieldArrows(g2, sx, sy);
    const dens = []; for (let x = -3.2; x <= 3.2001; x += 0.05) dens.push([sx(x), 76 - C.targetDensity(x) * 22]);
    const dT = s('path', { d: polyD(dens), class: 'ln ln-tgt ln-thin' }, g2);
    const starts = C.FM_STARTS, paths = starts.map((z) => C.fmSample(z, 32));
    const trails = starts.map(() => s('path', { class: 'ln ln-act ln-thin' }, g2));
    const dots = starts.map(() => s('circle', { r: 4.5, class: 'f-act' }, g2));
    const tauS = T(g2, 306, 46, '', 'lbl-num t-act', 'end');
    const ends = T(g2, 14, 66, '', 'tag');
    // chunk strip: the whole chunk updates in each generation step
    const chunk = s('g', {}, g2);
    T(chunk, 14, 330, 'action chunk (sketch)', 'tag');
    T(chunk, 14, 348, 'all 4 update each step', 'tag');
    const noiseC = [0.8, -0.6, 1.1, -0.2], goodC = [0.4, 0.7, 0.9, 1.0];
    const cb = noiseC.map((_, i) => rect(chunk, 176 + i * 32, 340, 22, 1, { class: 'f-act' }));
    noiseC.forEach((_, i) => T(chunk, 187 + i * 32, 372, `t${i}`, 'tag', 'middle'));
    const axT = T(g2, 14, 372, '', 'tag');
    const axT2 = T(g1, 14, 370, '', 'tag t-acc');
    return (t) => {
      // training: τ slides 0 → 1 along the pair
      const pl = prog(t, 0.3, 1.3);
      setPath(main, partialPts([[sx(-1), sy(0)], [sx(2), sy(1)]], pl));
      fade(z0, t, 0, 0.4); fade(z0t, t, 0, 0.4); op(a0, pl >= 1 ? 1 : 0); fade(a0t, t, 1, 1.4);
      const tau = t < 4.5 ? prog(t, 1.5, 4.5, (x) => x) : lerp(1, 0.5, prog(t, 4.5, 5.2));
      const { x, u } = C.fmTrain(-1, 2, tau);
      set(xt, { cx: sx(x), cy: sy(tau) }); op(xt, t >= 1.5 ? 1 : 0);
      const dd = 0.16;
      const ax2 = sx(x + u * dd), ay2 = sy(tau + dd);
      sup.line.setAttribute('x1', sx(x)); sup.line.setAttribute('y1', sy(tau)); sup.line.setAttribute('x2', ax2); sup.line.setAttribute('y2', ay2);
      const L = Math.hypot(ax2 - sx(x), ay2 - sy(tau)); sup.len = L; sup.line.setAttribute('stroke-dasharray', `${L} ${L}`);
      sup.head.setAttribute('transform', `translate(${ax2} ${ay2}) rotate(${(Math.atan2(ay2 - sy(tau), ax2 - sx(x)) * 180) / PI})`);
      drawArrow(sup, prog(t, 1.6, 2.2));
      set(supT, { x: 14, y: 66 }); supT.textContent = `xτ = −1 + 3τ = ${fmt(x, 2)}, u = a − z = ${fmt(u, 0)}`; fade(supT, t, 1.8, 2.4);
      tauT.textContent = t >= 1.5 ? `τ = ${fmt(tau, 2)}` : '';
      others.forEach((el, i) => fade(el, t, 5 + i * 0.5, 5.6 + i * 0.5));
      fade(cross, t, 7, 7.8);
      drawArrow(vP, prog(t, 7, 7.6)); drawArrow(vM, prog(t, 7, 7.6));
      op(f1, 0.85 * prog(t, 8.4, 9.6));
      op(f2, 0.85 * prog(t, 9, 10));
      // sampling: 32 Euler steps over 10–17 s, position interpolated between computed states
      const sp = prog(t, 10, 17, (x) => x), kf = sp * 32, k = Math.min(31, Math.floor(kf)), r = sp >= 1 ? 1 : kf - k;
      paths.forEach((st, i) => {
        const a = st[k], b = st[k + 1];
        const px = lerp(a.x, b.x, r), pt = lerp(a.tau, b.tau, r);
        const pts = st.slice(0, k + 1).map((q) => [sx(q.x), sy(q.tau)]); pts.push([sx(px), sy(pt)]);
        setPath(trails[i], t >= 10 ? pts : []);
        set(dots[i], { cx: sx(px), cy: sy(pt) }); op(dots[i], t >= 9.6 ? 1 : 0);
      });
      fade(dT, t, 9.6, 10.4);
      tauS.textContent = t >= 9.6 ? `τ = ${fmt(sp, 3)} (step ${sp >= 1 ? 32 : Math.floor(kf)}/32)` : '';
      ends.textContent = sp >= 1 ? `ends: ${paths.map((q) => fmt(q.at(-1).x, 2)).join(', ')}` : '';
      cb.forEach((el, i) => { const v = lerp(noiseC[i], goodC[i], sp) * 14; set(el, { y: (v >= 0 ? 346 - v : 346).toFixed(2), height: Math.max(0.5, Math.abs(v)).toFixed(2) }); });
      fade(chunk, t, 9.6, 10.4);
      axT.textContent = t >= 17 ? 't₀…t₃: real time' : '';
      axT2.textContent = t >= 17.4 ? 'τ = generation progress ≠ physical time t' : '';
    };
  },
};

/* ================= A06 distillation & KL ================= */
export const A06 = {
  duration: 16,
  keys: [
    { t: 0, label: 'Same z: teacher many steps, student one step, paired' },
    { t: 5, label: 'Aggregate into 3-bin distributions: p, qA, qB' },
    { t: 10, label: 'Forward / Reverse KL term by term' },
    { t: 15.4, label: 'The two directions prefer different q (restricted set)' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 362 }, { w: 320, h: 362 }], narrow);
    frame(g1, 320, 362, 'Per-sample pairing: same z');
    T(g1, 14, 52, 'Teacher: multi-step T(z)', 'lbl-s t-tgt');
    T(g1, 14, 196, 'Student: one step G(z)', 'lbl-s t-act');
    const outT = [250, 200, 270], outG = [232, 214, 252];
    const rows = [0, 1, 2].map((i) => {
      const yT = 76 + i * 34, yG = 220 + i * 34;
      const g = s('g', {}, g1);
      s('circle', { cx: 40, cy: yT, r: 11, class: 'f-soft-mut' }, g); T(g, 40, yT + 5, `z${i + 1}`, 'tag', 'middle');
      const steps = [0, 1, 2, 3].map((j) => arrow(g, 56 + j * ((outT[i] - 70) / 4), yT, 56 + (j + 1) * ((outT[i] - 70) / 4) - 2, yT, 'arrow a-tgt'));
      const tD = diamond(g, outT[i], yT, 7, 'f-tgt');
      const gg = s('g', {}, g1);
      s('circle', { cx: 40, cy: yG, r: 11, class: 'f-soft-mut' }, gg); T(gg, 40, yG + 5, `z${i + 1}`, 'tag', 'middle');
      const one = arrow(gg, 56, yG, outG[i] - 8, yG, 'arrow a-act');
      const gD = s('circle', { cx: outG[i], cy: yG, r: 6, class: 'f-act' }, gg);
      // Pairing: copy the teacher's answer for the same z onto the student's row, so the gap is a short horizontal segment.
      const pair = s('g', {}, g1);
      diamond(pair, outT[i], yG, 6, 'f-tgt');
      s('line', { x1: Math.min(outG[i], outT[i]) + 6, y1: yG + 12, x2: Math.max(outG[i], outT[i]) - 6, y2: yG + 12, class: 'ln ln-err ln-dash' }, pair);
      return { g, gg, steps, tD, one, gD, pair };
    });
    const pairT = T(g1, 306, 330, '◆ teacher answer for the same z; orange = error', 'tag t-err', 'end');
    frame(g2, 320, 362, 'Distribution matching: p vs candidates q');
    const P0 = C.KL_P, QA = C.KL_Q.A, QB = C.KL_Q.B;
    const by = sc(0, 1, 150, 50);
    s('line', { x1: 16, y1: 150, x2: 304, y2: 150, class: 'axis' }, g2);
    const BINS = ['left peak', 'valley', 'right peak'];
    const bars = BINS.map((b, i) => {
      const cx = 64 + i * 96;
      T(g2, cx, 166, b, 'tag', 'middle');
      return [P0[i], QA[i], QB[i]].map((v, j) => {
        const el = rect(g2, cx - 39 + j * 26, 150, 22, 0, { class: ['f-tgt', 'f-act', 'f-soft-act'][j] });
        return { el, v };
      });
    });
    T(g2, 14, 44, 'green p (target) · purple qA · light qB', 'tag');
    // contribution row
    const cz = 244;
    s('line', { x1: 16, y1: cz, x2: 304, y2: cz, class: 'axis' }, g2);
    const cTitle = T(g2, 14, 184, '', 'lbl-s t-acc');
    const cBars = [0, 1, 2].map((i) => rect(g2, 64 + i * 96 - 20, cz, 40, 0, { class: 'f-soft-act' }));
    const cTxt = [0, 1, 2].map((i) => T(g2, 64 + i * 96, cz, '', 'tag', 'middle'));
    // result table
    const tab = s('g', {}, g2);
    T(tab, 14, 294, '★ lowest', 'tag'); T(tab, 150, 294, 'Forward', 'tag', 'middle'); T(tab, 250, 294, 'Reverse', 'tag', 'middle');
    T(tab, 14, 314, 'qA cover', 'lbl-s'); T(tab, 14, 334, 'qB left', 'lbl-s');
    const vals = {
      FA: C.forwardKL(P0, QA).total, FB: C.forwardKL(P0, QB).total, RA: C.reverseKL(P0, QA).total, RB: C.reverseKL(P0, QB).total,
    };
    const cells = { FA: T(g2, 150, 314, '', 'lbl-num', 'middle'), FB: T(g2, 150, 334, '', 'lbl-num', 'middle'), RA: T(g2, 250, 314, '', 'lbl-num', 'middle'), RB: T(g2, 250, 334, '', 'lbl-num', 'middle') };
    const tag = T(g2, 14, 354, 'restricted: only A/B', 'tag t-err');
    const note = T(g2, 306, 354, 'if qC=p is allowed, both are 0', 'tag', 'end');
    const seq = [['FA', 'Forward · qA'], ['FB', 'Forward · qB'], ['RA', 'Reverse · qA'], ['RB', 'Reverse · qB']];
    return (t) => {
      rows.forEach((r, i) => {
        r.steps.forEach((a, j) => drawArrow(a, prog(t, 0.3 + i * 0.25 + j * 0.35, 0.65 + i * 0.25 + j * 0.35)));
        fade(r.tD, t, 1.9 + i * 0.25, 2.3 + i * 0.25);
        drawArrow(r.one, prog(t, 2.4 + i * 0.25, 3 + i * 0.25)); fade(r.gD, t, 2.9 + i * 0.25, 3.2 + i * 0.25);
        fade(r.pair, t, 3.6 + i * 0.3, 4.2 + i * 0.3);
      });
      fade(pairT, t, 4, 4.6);
      const pb = prog(t, 5.2, 8.5);
      bars.forEach((grp) => grp.forEach(({ el, v }, j) => { const hh = (150 - by(v)) * prog(t, 5.2 + j * 1, 6.4 + j * 1); set(el, { y: 150 - hh, height: Math.max(0.3, hh) }); }));
      void pb;
      // KL sequence 10–15.4
      const idx = t < 10 ? -1 : Math.min(3, Math.floor((t - 10) / 1.35));
      if (idx >= 0) {
        const [key, name] = seq[idx];
        const q = key[1] === 'A' ? QA : QB;
        const res = key[0] === 'F' ? C.forwardKL(P0, q) : C.reverseKL(P0, q);
        const pk = prog(t, 10 + idx * 1.35, 10.6 + idx * 1.35);
        cTitle.textContent = t >= 15.4 ? `${name} terms (all four in lab I06)` : `${name}:${key[0] === 'F' ? ' p·ln(p/q)' : ' q·ln(q/p)'}, may be < 0`;
        res.terms.forEach((v, i) => {
          const hh = Math.min(44, Math.abs(v) * 30) * pk;
          set(cBars[i], { y: v >= 0 ? cz - hh : cz, height: Math.max(0.3, hh), class: v >= 0 ? 'f-soft-act' : 'f-soft-err' });
          set(cTxt[i], { y: v >= 0 ? cz - hh - 4 : cz + hh + 12 }); cTxt[i].textContent = fmt(v, 4);
          op(cTxt[i], pk);
        });
      } else { cTitle.textContent = ''; cBars.forEach((b) => b.setAttribute('height', 0)); cTxt.forEach((x) => op(x, 0)); }
      seq.forEach(([key], i) => {
        const done = t >= 10 + (i + 1) * 1.35 - 0.2 || t >= 15.4;
        const best = t >= 15.4 && ((key === 'FA') || (key === 'RB'));
        cells[key].textContent = done ? fmt(vals[key], 4) + (best ? ' ★' : '') : '';
      });
      fade(tab, t, 9.6, 10.2); fade(tag, t, 15.4, 15.9); fade(note, t, 15.5, 16);
    };
  },
};

/* ================= A07 group advantage, clipping, reference KL ================= */
export const A07 = {
  duration: 17,
  keys: [
    { t: 0, label: 'Four answers to one prompt, rewards 0, 0, 1, 1' },
    { t: 4, label: 'Mean 0.5, std 0.5 → advantages −1, −1, 1, 1' },
    { t: 8, label: 'Ratio ρ and clipping: flat for A>0, not cut for A<0' },
    { t: 13, label: 'Reference KL is its own term; the old policy only sets ρ' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 350 }, { w: 320, h: 350 }], narrow);
    const R = [0, 0, 1, 1], G = C.groupAdvantages(R);
    frame(g1, 320, 350, 'A group of answers → relative advantage');
    const cards = R.map((r, i) => {
      const g = s('g', {}, g1);
      const x = 16 + i * 74;
      rect(g, x, 40, 66, 74, { rx: 8, class: 'box' });
      T(g, x + 33, 58, `Answer ${i + 1}`, 'lbl-s', 'middle');
      for (let j = 0; j < 3; j++) rect(g, x + 8, 66 + j * 8, 50 - j * 10 - (i % 2) * 6, 4, { rx: 2, class: 'f-mut', opacity: 0.4 });
      const chip = T(g, x + 33, 106, '', 'lbl-num', 'middle');
      return { g, chip, x };
    });
    const ry = sc(0, 1.2, 250, 150);
    s('line', { x1: 30, y1: 250, x2: 300, y2: 250, class: 'axis' }, g1);
    T(g1, 26, ry(0) + 4, '0', 'tag', 'end'); T(g1, 26, ry(1) + 4, '1', 'tag', 'end');
    const band = rect(g1, 30, ry(G.mean + G.std), 270, ry(G.mean - G.std) - ry(G.mean + G.std), { class: 'f-soft-mut', opacity: 0.45 });
    const mean = s('line', { x1: 30, y1: ry(G.mean), x2: 300, y2: ry(G.mean), class: 'ln ln-mut ln-dash' }, g1);
    const meanT = T(g1, 300, ry(G.mean) - 6, `mean ${fmt(G.mean, 2)} · std ${fmt(G.std, 2)} (divide by 4)`, 'tag', 'end');
    const dots = R.map((r, i) => s('circle', { cx: cards[i].x + 33, cy: ry(r), r: 7, class: 'f-mut' }, g1));
    const advT = T(g1, 14, 284, 'A = (r − mean) / std = (r − 0.5) / 0.5', 'lbl-s');
    const aLbl = T(g1, 14, 308, '', 'tag');
    frame(g2, 320, 350, 's = min(ρA, clip(ρ, 0.8, 1.2)·A)');
    const px = sc(0.5, 1.5, 40, 300), py = sc(-1.7, 1.5, 190, 48);
    rect(g2, px(0.8), 48, px(1.2) - px(0.8), 142, { class: 'clipband' });
    T(g2, px(1), 62, 'clip range', 'tag', 'middle');
    s('line', { x1: 40, y1: py(0), x2: 300, y2: py(0), class: 'axis' }, g2);
    s('line', { x1: 40, y1: 48, x2: 40, y2: 190, class: 'axis' }, g2);
    for (const v of [1, -1]) T(g2, 36, py(v) + 4, v > 0 ? '1' : '−1', 'tag', 'end');
    T(g2, 36, py(0) + 4, '0', 'tag', 'end'); T(g2, 46, 56, 's', 'tag');
    for (const v of [0.5, 1, 1.5]) T(g2, px(v) + (v === 0.5 ? 4 : 0), py(0) + 14, `ρ=${v}`, 'tag', v === 0.5 ? 'start' : 'middle');
    const curP = s('path', { class: 'ln ln-tgt ln-thick' }, g2), curN = s('path', { class: 'ln ln-err ln-thick' }, g2);
    const mP = s('circle', { r: 5.5, class: 'f-tgt' }, g2), mN = s('circle', { r: 5.5, class: 'f-err' }, g2);
    const tP = T(g2, 14, 214, '', 'lbl-num t-tgt'), tN = T(g2, 170, 214, '', 'lbl-num t-err');
    const sweep = s('line', { y1: 48, y2: 190, class: 'ln ln-acc ln-thin' }, g2);
    const ptsP = [], ptsN = [];
    for (let r = 0.5; r <= 1.5001; r += 0.01) { ptsP.push([px(r), py(C.surrogate(r, 1).s)]); ptsN.push([px(r), py(C.surrogate(r, -1).s)]); }
    // reference KL part
    const kl = s('g', {}, g2);
    rect(kl, 14, 226, 140, 116, { rx: 8, class: 'box-dash' });
    sub(T(kl, 22, 244, 'Old policy ', 'lbl-s'), ['π', 'old']);
    T(kl, 22, 264, 'only for the ratio', 'tag');
    sub(T(kl, 22, 290, 'ρ = ', 'lbl-num'), ['π', 'θ'], [' / π', 'old']);
    T(kl, 22, 330, 'the sampling policy', 'tag');
    rect(kl, 164, 226, 142, 116, { rx: 8, class: 'f-soft-acc' });
    sub(T(kl, 172, 244, 'Reference ', 'lbl-s'), ['π', 'ref']);
    T(kl, 172, 262, 'KL: grey ref · purple now', 'tag');
    const ref = [0.25, 0.25, 0.25, 0.25], far = [0.1, 0.15, 0.3, 0.45];
    const rb = ref.map((v, i) => rect(kl, 176 + i * 30, 318 - v * 100, 10, v * 100, { class: 'f-mut' }));
    const cb = ref.map((v, i) => rect(kl, 188 + i * 30, 318, 10, 0, { class: 'f-act' }));
    const klT = T(kl, 172, 336, '', 'lbl-num t-acc');
    void rb;
    return (t) => {
      cards.forEach((c, i) => {
        fade(c.g, t, 0.2 + i * 0.4, 0.8 + i * 0.4);
        const pa = prog(t, 6.2, 7.6);
        c.chip.textContent = t < 6.2 ? `r = ${R[i]}` : `A = ${G.A[i] > 0 ? '+' : ''}${fmt(G.A[i], 2)}`;
        c.chip.setAttribute('class', 'lbl-num ' + (t < 6.2 ? '' : G.A[i] > 0 ? 't-tgt' : 't-err'));
        void pa;
      });
      dots.forEach((d, i) => { fade(d, t, 2 + i * 0.3, 2.4 + i * 0.3); d.setAttribute('class', t >= 6.2 ? (G.A[i] > 0 ? 'f-tgt' : 'f-err') : 'f-mut'); });
      fade(mean, t, 4, 4.8); fade(band, t, 4.8, 5.6); fade(meanT, t, 4.4, 5.2);
      fade(advT, t, 5.8, 6.4);
      aLbl.textContent = t >= 7.6 ? 'Better than the group mean → positive advantage' : '';
      const r = 0.5 + prog(t, 8.4, 12.4, (x) => x);
      const k = Math.round((r - 0.5) / 0.01);
      setPath(curP, t >= 8.4 ? ptsP.slice(0, k + 1) : []); setPath(curN, t >= 8.4 ? ptsN.slice(0, k + 1) : []);
      const sP = C.surrogate(r, 1).s, sN = C.surrogate(r, -1).s;
      set(mP, { cx: px(r), cy: py(sP) }); set(mN, { cx: px(r), cy: py(sN) });
      op(mP, t >= 8.4 ? 1 : 0); op(mN, t >= 8.4 ? 1 : 0);
      set(sweep, { x1: px(r), x2: px(r) }); op(sweep, t >= 8.4 && t < 12.6 ? 1 : 0);
      tP.textContent = `A=+1: s=${fmt(sP, 3)}`; op(tP, t >= 8.4 ? 1 : 0);
      tN.textContent = `A=−1: s=${fmt(sN, 3)}`; op(tN, t >= 8.4 ? 1 : 0);
      fade(kl, t, 13, 13.8);
      const pk = prog(t, 14, 16.4);
      const cur = ref.map((v, i) => lerp(v, far[i], pk));
      cb.forEach((el, i) => set(el, { y: 318 - cur[i] * 100, height: cur[i] * 100 }));
      klT.textContent = `KL = ${fmt(C.klTerms(cur, ref).total, 4)}`;
    };
  },
};

/* ================= A08 prefix cache ================= */
export const A08 = {
  duration: 17,
  keys: [
    { t: 0, label: 'Compute prefix K/V layer by layer and cache it' },
    { t: 5, label: '4 action iterations: read cache, recompute action K/V' },
    { t: 12, label: 'Instruction changes: prefix cache invalid, rebuilt' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 320 }, { w: 320, h: 320 }], narrow);
    frame(g1, 320, 320, 'Prefix and per-layer K/V cache');
    const instr = T(g1, 306, 48, '', 'lbl-s t-lang', 'end');
    const layers = [0, 1].map((L) => {
      const y = 196 - L * 74;
      T(g1, 14, y + 18, `L${L + 1}`, 'lbl-s');
      const pre = [0, 1, 2, 3, 4, 5].map((i) => rect(g1, 52 + i * 32, y, 28, 26, { rx: 4, class: 'cell' }));
      const act = [0, 1].map((j) => rect(g1, 252 + j * 30, y, 26, 26, { rx: 4, class: 'cell' }));
      const kvT = T(g1, 52, y - 6, '', 'tag');
      return { pre, act, kvT };
    });
    [0, 1, 2, 3, 4, 5].forEach((i) => rect(g1, 52 + i * 32, 258, 28, 22, { rx: 4, class: i < 4 ? 'f-img' : 'f-lang' }));
    [0, 1].forEach((j) => s('circle', { cx: 265 + j * 30, cy: 269, r: 9, class: 'f-act' }, g1));
    T(g1, 52, 298, 'prefix: 4 patches + 2 words (sketch)', 'tag');
    T(g1, 306, 298, 'action', 'tag', 'end');
    const status = T(g1, 14, 72, '', 'lbl-s');
    frame(g2, 320, 320, 'Action iterations and recompute count');
    const iterT = T(g2, 14, 52, '', 'lbl-b');
    const aVals = [[0.9, -1.2], [0.6, -0.5], [0.45, 0.1], [0.4, 0.35], [0.4, 0.42]];
    const aCells = [0, 1].map((j) => { rect(g2, 30 + j * 80, 64, 70, 30, { rx: 6, class: 'cell-new' }); return T(g2, 65 + j * 80, 85, '', 'lbl-num', 'middle'); });
    T(g2, 200, 84, 'action a (changes)', 'tag');
    T(g2, 14, 126, 'Positions recomputed per layer (total)', 'lbl-s');
    T(g2, 14, 150, 'no cache 8k', 'tag'); T(g2, 14, 184, 'cache 6+2k', 'tag');
    const bN = rect(g2, 96, 138, 0, 20, { rx: 4, class: 'f-soft-mut' }), bC = rect(g2, 96, 172, 0, 20, { rx: 4, class: 'f-soft-tgt' });
    const tN = T(g2, 0, 153, '', 'lbl-num'), tC = T(g2, 0, 187, '', 'lbl-num');
    const reb = T(g2, 14, 216, '', 'lbl-s t-err');
    const cond = s('g', {}, g2);
    T(cond, 14, 246, 'The cache holds only if:', 'lbl-s');
    T(cond, 14, 266, '· the prefix cannot read the changing action (mask)', 'tag');
    T(cond, 14, 284, '· observation, instruction, weights, positions fixed', 'tag');
    T(cond, 14, 302, '· new Qs still read old K/V; count ≠ FLOPs', 'tag');
    const W = (v) => (v / 32) * 190;
    return (t) => {
      instr.textContent = t < 12.2 ? 'Instruction: “go left”' : 'Instruction: “go right” (changed)';
      // phase 1: fill prefix caches layer by layer
      let reading = -1;
      const iter = t < 5 ? 0 : Math.min(4, Math.floor((t - 5) / 1.75) + 1);
      if (t >= 5 && t < 12) reading = (t - 5) % 1.75 < 0.9 ? 1 : 0;
      const invalid = t >= 12.4 && t < 13;
      const rebuilding = t >= 13 && t < 15.6;
      layers.forEach((L, li) => {
        L.pre.forEach((c, i) => {
          let cls = 'cell';
          const fillStart = 0.5 + li * 2 + i * 0.3;
          if (t >= fillStart) cls = 'cell-valid';
          if (t >= 12.4) {
            const rs = 13 + li * 1.2 + i * 0.18;
            cls = t >= rs ? 'cell-valid' : 'cell-bad';
          }
          if (reading === 1 && cls === 'cell-valid') cls += ' cell-read';
          c.setAttribute('class', cls);
        });
        L.act.forEach((c) => c.setAttribute('class', t >= 5 && t < 12 && reading === 1 ? 'cell-new' : t >= 5 ? 'cell-new' : 'cell'));
        L.act.forEach((c) => op(c, t >= 5 ? (reading === 1 ? 1 : 0.55) : 0.4));
        L.kvT.textContent = t >= 0.5 + li * 2 ? (t >= 12.4 && !(t >= 13 + li * 1.2 + 1.1) ? `L${li + 1} K/V: invalid, recomputing` : `L${li + 1} K/V: computed once, read many times`) : '';
      });
      status.textContent = t < 4.6 ? 'Computing prefix K/V…' : t < 12.4 ? 'Cache valid · orange = read this iteration' : invalid ? 'Instruction changed: whole cache invalid' : rebuilding ? 'Rebuilding prefix cache (6 per layer)' : 'Rebuilt; ready for the new instruction';
      status.setAttribute('class', 'lbl-s ' + (invalid || rebuilding ? 't-err' : 't-tgt'));
      // phase 2: action iterations
      iterT.textContent = t < 5 ? 'Waiting for prefix…' : t < 12 ? `iteration k = ${iter}/4` : 'iterations done (4)';
      const kf = t < 5 ? 0 : Math.min(4, (t - 5) / 1.75);
      const ki = Math.min(3, Math.floor(kf)), fr = kf >= 4 ? 1 : kf - ki;
      aCells.forEach((el, j) => { el.textContent = fmt(lerp(aVals[ki][j], aVals[ki + 1][j], Math.min(1, fr * 1.6)), 2); });
      const kDone = t < 5 ? 0 : Math.min(4, Math.floor((t - 5) / 1.75 + 1e-9) + (t >= 12 ? 0 : 1));
      const kk = t >= 12 ? 4 : kDone;
      const rebuilt = t >= 15.6;
      const none = 8 * kk, cached = rebuilt ? 20 : kk ? 6 + 2 * kk : (t >= 4.6 ? 6 : 0);
      set(bN, { width: W(none) }); set(bC, { width: W(cached) });
      set(tN, { x: 102 + W(none) }); tN.textContent = String(none);
      set(tC, { x: 102 + W(cached) }); tC.textContent = rebuilt ? '14 + 6 = 20' : String(cached);
      reb.textContent = rebuilt ? 'Rebuilding counts too: cache row +6 per layer' : t >= 12.4 ? 'New instruction: first recompute 6 per layer' : '';
      fade(cond, t, 15.8, 16.6);
    };
  },
};

/* ================= A09 representation sufficiency ================= */
export const A09 = {
  duration: 18,
  keys: [
    { t: 0, label: 'Full features [x, y, ox, oy]' },
    { t: 5, label: 'Drop obstacle features: both scenes look identical' },
    { t: 9, label: 'Two steps right: A collides, B does not' },
    { t: 14, label: 'Position is predictable; collision is not' },
  ],
  build(svg, P, narrow) {
    const [g1, g2] = panels(svg, [{ w: 320, h: 356 }, { w: 320, h: 356 }], narrow);
    const mk = (g, name, sceneKey) => {
      const o = C.SCENES[sceneKey];
      frame(g, 320, 356, `Scene ${name}: box at (${o.ox}, ${o.oy})`);
      const sx = sc(-0.5, 3.5, 30, 290), sy = sc(-0.6, 2.6, 196, 40);
      const grid = s('g', { class: 'grid' }, g);
      for (let x = 0; x <= 3; x++) s('line', { x1: sx(x), y1: 40, x2: sx(x), y2: 196 }, grid);
      for (let y = 0; y <= 2; y++) s('line', { x1: 30, y1: sy(y), x2: 290, y2: sy(y) }, grid);
      rect(g, sx(o.ox) - 15, sy(o.oy) - 15, 30, 30, { rx: 3, class: 'obst' });
      T(g, sx(o.ox), sy(o.oy) + 4, 'box', 'tag', 'middle');
      const trail = s('path', { class: 'ln ln-act ln-dash' }, g);
      const rb = robot(g, 11, 'robot r-act');
      const xm = s('g', {}, g);
      s('line', { x1: sx(2) - 11, y1: sy(0) - 11, x2: sx(2) + 11, y2: sy(0) + 11, class: 'xmark' }, xm);
      s('line', { x1: sx(2) - 11, y1: sy(0) + 11, x2: sx(2) + 11, y2: sy(0) - 11, class: 'xmark' }, xm);
      // feature slots
      T(g, 14, 216, 'Initial', 'lbl-s'); T(g, 14, 232, 'repr.', 'lbl-s');
      const vals = [0, 0, o.ox, o.oy], names = ['x', 'y', 'ox', 'oy'];
      const slots = vals.map((v, i) => {
        const gg = s('g', {}, g);
        rect(gg, 56 + i * 52, 206, 46, 26, { rx: 5, class: i < 2 ? 'f-soft-act' : 'f-soft-mut' });
        T(gg, 79 + i * 52, 224, String(v), 'lbl-num', 'middle');
        T(gg, 79 + i * 52, 246, names[i], 'tag', 'middle');
        return gg;
      });
      const strike = [2, 3].map((i) => s('line', { x1: 56 + i * 52, y1: 232, x2: 102 + i * 52, y2: 206, class: 'xmark' }, g));
      const same = T(g, 14, 268, '', 'lbl-s t-acc');
      T(g, 14, 292, 'Predictor', 'lbl-s');
      const predPos = T(g, 76, 292, '', 'lbl-s');
      const predCol = T(g, 76, 310, '', 'lbl-s');
      rect(g, 10, 320, 300, 30, { rx: 6, class: 'box-dash' });
      const truth = T(g, 18, 340, '', 'lbl-s');
      const roll = C.rollout(sceneKey, [1, 0], 2);
      return { sx, sy, trail, rb, xm, slots, strike, same, predPos, predCol, truth, roll };
    };
    const A = mk(g1, 'A', 'A'), B = mk(g2, 'B', 'B');
    return (t) => {
      [A, B].forEach((S, si) => {
        S.slots.forEach((g, i) => { fade(g, t, 0.4 + i * 0.5, 0.9 + i * 0.5); if (i >= 2 && t >= 5.4) op(g, 1 - 0.75 * prog(t, 5.4, 7)); });
        S.strike.forEach((l) => fade(l, t, 6, 6.8));
        S.same.textContent = t >= 7.4 ? 'drop ox, oy → [0, 0]: same as the other scene' : '';
        // move right two steps (each 1 s of story time; shown over 9.2–13.2)
        const m = prog(t, 9.2, 13.2, (x) => x) * 2;
        const px = m, py = 0;
        S.rb.set(S.sx(px), S.sy(py), 0);
        const pts = [[S.sx(0), S.sy(0)], [S.sx(px), S.sy(py)]];
        setPath(S.trail, m > 0.01 ? pts : []);
        op(S.xm, si === 0 && m >= 2 - 1e-9 ? 1 : 0);
        S.predPos.textContent = t >= 14 ? `position: (${S.roll.nodes.at(-1).x}, ${S.roll.nodes.at(-1).y}) ✓ computable` : '';
        S.predPos.setAttribute('class', 'lbl-s t-tgt');
        S.predCol.textContent = t >= 15 ? 'collision: not enough info ?' : '';
        S.predCol.setAttribute('class', 'lbl-s t-mut');
        S.truth.textContent = t >= 16 ? `Truth (hidden): ${S.roll.firstHit ? `collides at step ${S.roll.firstHit}` : 'no collision'}` : '';
        S.truth.setAttribute('class', 'lbl-s ' + (S.roll.firstHit ? 't-err' : 't-tgt'));
      });
    };
  },
};
