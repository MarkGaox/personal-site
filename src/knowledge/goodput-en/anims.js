// Teaching animations A00–A09 for the Goodput article.
// Each build() draws the scene once and returns render(t): a pure function of time,
// so play / pause / scrub / speed / replay all drive the same deterministic timeline.
import { s, set, clamp, lerp, prog, lin, op, tr, arrow, drawArrow, fmt, pct, rect, T, hatches, chipIcon, bolt, flag } from './engine.js';

const easeLin = (x) => x;

/* ================= A00: 100 → 80 → 60 → 30 ================= */
export const A00 = {
  duration: 12,
  keys: [
    { t: 0, label: '100 h of opportunity' },
    { t: 3, label: 'All ready: 80 left' },
    { t: 6, label: 'Progress kept: 60 left' },
    { t: 9, label: 'At ideal speed: 30 equiv.' },
  ],
  build(svg, P) {
    const H = hatches(svg, P.uid);
    const X0 = 40, K = 4.4, BH = 32;
    const yC = 74, yA = 154, yP = 234, yI = 316;
    const X = (h) => X0 + h * K;
    T(svg, X0, 26, 'Teaching ledger at fixed scale · unit: hours (same set of chips)', 'lbl-s');

    // C row
    const cLab = T(svg, X0, yC - 9, 'C total opportunity 100 h', 'lbl-b');
    const cBar = rect(svg, X0, yC, 0, BH, { rx: 4, class: 'f-cap' });
    const cLoss = rect(svg, X(80), yC, 20 * K, BH, { fill: H('gray'), class: 'f-edge' });
    const cLossT = T(svg, X(90), yC + BH + 16, 'Not all ready 20 h', 'lbl-tag', 'middle');

    // A row
    const aG = s('g', {}, svg);
    T(aG, X0, -9, 'A all ready together 80 h', 'lbl-b');
    rect(aG, X0, 0, 80 * K, BH, { rx: 4, class: 'f-ready' });
    const aO = rect(svg, X(60), yA, 12 * K, BH, { fill: H('amber'), class: 'f-edge' });
    const aL = rect(svg, X(72), yA, 8 * K, BH, { fill: H('red'), class: 'f-edge' });
    const aLossT = T(svg, X(70), yA + BH + 16, 'Blocked 12 h + lost progress 8 h', 'lbl-tag', 'middle');

    // P row
    const pG = s('g', {}, svg);
    T(pG, X0, -9, 'P useful work kept 60 h (always running)', 'lbl-b');
    rect(pG, X0, 0, 60 * K, BH, { rx: 4, class: 'f-prod' });

    // I row: different grammar — projection lines + dashed ruler
    const proj = s('g', { class: 'proj' }, svg);
    const pl1 = s('line', { x1: X0, y1: yP + BH, x2: X0, y2: yI }, proj);
    const pl2 = s('line', { x1: X(60), y1: yP + BH, x2: X(60), y2: yI }, proj);
    const ruler = s('g', {}, svg);
    const rBox = rect(ruler, X0, yI, 60 * K, 24, { rx: 3, class: 'f-ideal' });
    const rTicks = s('g', { class: 'ruler-ticks' }, ruler);
    const ticks = [];
    for (let i = 1; i < 12; i++) ticks.push(s('line', { x1: 0, y1: yI, x2: 0, y2: yI + 7 }, rTicks));
    const rLab = T(svg, X0, yI + 44, 'I ideal-equiv. 30 h: same work at ideal speed', 'lbl-b lbl-ideal');
    const gapT = T(svg, X(31), yI + 16, 'Not another 30 h of downtime', 'lbl-tag lbl-em');

    // ratios column
    const col = 494;
    const rSG = s('g', {}, svg); T(rSG, col, yA + 12, 'SG = 80/100', 'lbl-num'); T(rSG, col, yA + 32, '= 80%', 'lbl-num lbl-strong');
    const rRG = s('g', {}, svg); T(rRG, col, yP + 12, 'RG = 60/80', 'lbl-num'); T(rRG, col, yP + 32, '= 75%', 'lbl-num lbl-strong');
    const rPG = s('g', {}, svg); T(rPG, col, yI + 6, 'PG = 30/60', 'lbl-num'); T(rPG, col, yI + 26, '= 50%', 'lbl-num lbl-strong');
    const mpg = T(svg, 320, 392, 'MPG = 80% × 75% × 50% = 30/100 = 30%', 'lbl-xl2 lbl-out', 'middle');

    return (t) => {
      set(cBar, { width: (100 * K * prog(t, 0.2, 2.6)).toFixed(1) });
      op(cLab, prog(t, 0, 0.8));
      op(cLoss, prog(t, 3, 3.9)); op(cLossT, prog(t, 3.4, 4.2));
      const pa = prog(t, 4, 5.4);
      tr(aG, 0, lerp(yC, yA, pa)); op(aG, pa > 0 ? 1 : 0);
      op(rSG, prog(t, 5.2, 6));
      op(aO, prog(t, 6, 6.8)); op(aL, prog(t, 6.4, 7.2)); op(aLossT, prog(t, 6.6, 7.3));
      const pp = prog(t, 7.2, 8.4);
      tr(pG, 0, lerp(yA, yP, pp)); op(pG, pp > 0 ? 1 : 0);
      op(rRG, prog(t, 8.2, 9));
      // ideal-equivalent ruler shrinks from 60 to 30 along projection lines
      const pi = prog(t, 9, 9.5), ps = prog(t, 9.6, 11);
      op(proj, pi); op(ruler, pi);
      const w = lerp(60, 30, ps);
      set(rBox, { width: (w * K).toFixed(1) });
      set(pl2, { x2: X(w).toFixed(1) });
      ticks.forEach((l, i) => { const x = X0 + ((i + 1) * w * K) / 12; set(l, { x1: x.toFixed(1), x2: x.toFixed(1) }); });
      op(rLab, prog(t, 10.2, 11)); op(gapT, prog(t, 10.6, 11.2));
      op(rPG, prog(t, 10.8, 11.4));
      op(mpg, prog(t, 11.2, 11.9));
    };
  },
};

/* ================= A01: fractions cancel ================= */
export const A01 = {
  duration: 12,
  keys: [
    { t: 0, label: 'Four quantities, one unit' },
    { t: 4, label: 'Write three fractions' },
    { t: 8, label: 'Middle terms cancel → 30/100' },
  ],
  build(svg, P) {
    void P;
    T(svg, 40, 24, 'All four use one unit: chip-hours (just hours at fixed scale)', 'lbl-s');
    const boxes = [
      { v: 100, name: 'C total', y: 38, h: 168, cls: 'f-cap-o' },
      { v: 80, name: 'A all ready', y: 66, h: 140, cls: 'f-ready-o' },
      { v: 60, name: 'P kept', y: 94, h: 112, cls: 'f-prod-o' },
      { v: 30, name: 'I ideal eq.', y: 122, h: 84, cls: 'f-ideal' },
    ].map((b) => {
      const g = s('g', {}, svg);
      rect(g, 40, b.y, b.v * 5.4, b.h, { rx: 6, class: b.cls });
      T(g, 40 + b.v * 5.4 - 8, b.y + 20, `${b.name} = ${b.v}`, 'lbl-b', 'end');
      return g;
    });
    const fr = [
      { x: 100, n: '80', d: '100', tag: 'SG = A/C' },
      { x: 250, n: '60', d: '80', tag: 'RG = P/A' },
      { x: 400, n: '30', d: '60', tag: 'PG = I/P' },
    ].map((f) => {
      const g = s('g', {}, svg);
      const num = T(g, f.x, 262, f.n, 'frac', 'middle');
      s('line', { x1: f.x - 40, y1: 274, x2: f.x + 40, y2: 274, class: 'frac-bar' }, g);
      const den = T(g, f.x, 306, f.d, 'frac', 'middle');
      T(g, f.x, 330, f.tag, 'lbl-tag', 'middle');
      return { g, num, den, x: f.x };
    });
    const times = [175, 325].map((x) => T(svg, x, 292, '×', 'frac', 'middle'));
    // strike-through for cancelled pairs
    const strike = (x, y) => s('line', { x1: x - 22, y1: y + 6, x2: x + 22, y2: y - 22, class: 'strike' }, svg);
    const s80a = strike(fr[0].x, 262), s80b = strike(fr[1].x, 306);
    const s60a = strike(fr[1].x, 262), s60b = strike(fr[2].x, 306);
    const link80 = s('path', { d: `M${fr[0].x + 14} 248 C 170 210, 210 330, ${fr[1].x - 14} 312`, class: 'cancel-link' }, svg);
    const link60 = s('path', { d: `M${fr[1].x + 14} 248 C 320 210, 360 330, ${fr[2].x - 14} 312`, class: 'cancel-link' }, svg);
    const res = T(svg, 545, 292, '= 30/100', 'frac frac-res', 'middle');
    const res2 = T(svg, 320, 378, 'MPG = I / C = 30%: adjacent terms cancel, not three arbitrary scores', 'lbl-b lbl-out', 'middle');
    return (t) => {
      boxes.forEach((g, i) => op(g, prog(t, i * 0.9, i * 0.9 + 0.8)));
      fr.forEach((f, i) => {
        const p = prog(t, 4 + i * 1.3, 5.1 + i * 1.3);
        op(f.g, p); tr(f.g, 0, (1 - p) * -40);
      });
      op(times[0], prog(t, 5, 5.4)); op(times[1], prog(t, 6.3, 6.7));
      const c1 = prog(t, 8, 9), c2 = prog(t, 9.3, 10.3);
      [s80a, s80b].forEach((l) => op(l, c1)); op(link80, c1);
      [s60a, s60b].forEach((l) => op(l, c2)); op(link60, c2);
      fr[0].num.classList.toggle('is-cancel', c1 > 0.5); fr[1].den.classList.toggle('is-cancel', c1 > 0.5);
      fr[1].num.classList.toggle('is-cancel', c2 > 0.5); fr[2].den.classList.toggle('is-cancel', c2 > 0.5);
      op(res, prog(t, 10.5, 11.2)); op(res2, prog(t, 11, 11.8));
    };
  },
};

/* ================= A02: four workers, one shared timeline ================= */
export const A02 = {
  duration: 12,
  keys: [
    { t: 0, label: 'Ready one by one' },
    { t: 4.8, label: 'All ready only at hour 6' },
    { t: 8, label: '70% occupancy vs 40% SG' },
  ],
  build(svg, P) {
    const H = hatches(svg, P.uid);
    const ready = [0, 2, 4, 6];
    const X0 = 150, K = 40, BH = 30, ys = [62, 112, 162, 212];
    const X = (h) => X0 + h * K;
    T(svg, 20, 26, '10 h window · 1 chip per worker · shared time axis', 'lbl-s');
    const band = rect(svg, X(6), 46, 0, 206, { class: 'allready-band' });
    const bandT = T(svg, X(8), 46 - 4, 'All ready', 'lbl-tag lbl-em', 'middle');
    const rows = ready.map((r, i) => {
      const y = ys[i];
      chipIcon(svg, 22, y + 2, 24);
      T(svg, 58, y + 14, `W${i + 1}`, 'lbl-b');
      T(svg, 58, y + 31, `ready ${r} h`, 'lbl-tag');
      rect(svg, X0, y, 10 * K, BH, { class: 'track' });
      const wait = rect(svg, X0, y, 0, BH, { fill: H('gray'), class: 'f-edge' });
      const busy = rect(svg, X(r), y, 0, BH, { class: 'f-ready' });
      const mark = s('g', {}, svg);
      s('line', { x1: X(r), y1: y - 4, x2: X(r), y2: y + BH + 4, class: 'mark' }, mark);
      return { r, wait, busy, mark };
    });
    // axis
    const ax = s('g', { class: 'axis' }, svg);
    s('line', { x1: X0, y1: 256, x2: X(10), y2: 256 }, ax);
    for (let h = 0; h <= 10; h += 2) { s('line', { x1: X(h), y1: 256, x2: X(h), y2: 262 }, ax); T(ax, X(h), 278, `${h} h`, 'lbl-tag', 'middle'); }
    const head = s('line', { x1: X0, y1: 48, x2: X0, y2: 252, class: 'playhead' }, svg);
    T(svg, 20, 294, 'Gray hatching = waiting', 'lbl-tag');
    // counters
    const occT = T(svg, 20, 322, '', 'lbl-num');
    const occBar = rect(svg, 460, 310, 0, 14, { class: 'f-ready' }); rect(svg, 460, 310, 160, 14, { class: 'track-o' });
    const sgT = T(svg, 20, 352, '', 'lbl-num');
    const sgBar = rect(svg, 460, 340, 0, 14, { class: 'f-accent' }); rect(svg, 460, 340, 160, 14, { class: 'track-o' });
    const note = T(svg, 320, 386, 'SG asks “all ready at once”, not the sum of per-worker ready time', 'lbl-b lbl-out', 'middle');
    return (t) => {
      const h = 10 * lin(t, 0, 8);
      set(head, { x1: X(h), x2: X(h) }); op(head, t < 8.2 ? 1 : 0);
      let occ = 0;
      rows.forEach((row) => {
        set(row.wait, { width: (Math.min(h, row.r) * K).toFixed(1) });
        const b = Math.max(0, h - row.r);
        occ += b;
        set(row.busy, { width: (b * K).toFixed(1) });
        op(row.mark, h >= row.r ? 1 : 0);
      });
      const all = Math.max(0, h - 6);
      set(band, { width: (all * K).toFixed(1) }); op(band, all > 0 ? 1 : 0); op(bandT, all > 0.4 ? 1 : 0);
      occT.textContent = `Per-worker ready chip-h = ${fmt(occ, 1)} / 40 = ${pct(occ / 40, 1)}`;
      sgT.textContent = `All-ready chip-h = 4 × ${fmt(all, 1)} = ${fmt(4 * all, 1)} / 40 = ${pct((4 * all) / 40, 1)}`;
      set(occBar, { width: ((occ / 40) * 160).toFixed(1) });
      set(sgBar, { width: (((4 * all) / 40) * 160).toFixed(1) });
      occT.classList.toggle('lbl-strong', t >= 8); sgT.classList.toggle('lbl-out', t >= 8);
      op(note, prog(t, 9, 10));
    };
  },
};

/* ================= A03: rollback 0 → 100 → 80 → 110 ================= */
export const A03 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Train to step 100' },
    { t: 5, label: 'Failure, back to 80' },
    { t: 8, label: 'Run from 80 to 110' },
    { t: 12, label: 'Ran 130, net progress 110' },
  ],
  build(svg, P) {
    const H = hatches(svg, P.uid);
    const X0 = 60, K = 4, BH = 26, yP = 96, yE = 236;
    const X = (v) => X0 + v * K;
    T(svg, X0, 26, 'Teaching sketch, equal time per step · recovery wait is not step work', 'lbl-s');
    T(svg, X0, yP - 34, 'Logical progress: model state’s step', 'lbl-b');
    rect(svg, X0, yP, 120 * K, BH, { class: 'track' });
    const pLost = rect(svg, X(80), yP, 20 * K, BH, { fill: H('red'), class: 'f-edge' });
    const pBar = rect(svg, X0, yP, 0, BH, { class: 'f-prod' });
    const ax = s('g', { class: 'axis' }, svg);
    for (let v = 0; v <= 120; v += 20) { s('line', { x1: X(v), y1: yP + BH, x2: X(v), y2: yP + BH + 5 }, ax); T(ax, X(v), yP + BH + 19, String(v), 'lbl-tag', 'middle'); }
    const ck = flag(svg, X(80), yP - 2); const ckT = T(svg, X(80) - 8, yP - 7, 'checkpoint @80 (written)', 'lbl-tag', 'end');
    const bl = bolt(svg, X(100), yP - 16, 1.1); const blT = T(svg, X(100) + 12, yP - 20, 'failure', 'lbl-tag lbl-bad');
    const lostT = T(svg, X(90), yP + BH + 38, '20 steps lost', 'lbl-tag lbl-bad', 'middle');
    const cursor = s('path', { d: 'M0 0 L-7 -11 L7 -11 Z', class: 'cursor' }, svg);

    T(svg, X0, yE - 34, 'Cumulative step work executed: only goes up', 'lbl-b');
    rect(svg, X0, yE, 130 * K, BH, { class: 'track' });
    const e1 = rect(svg, X0, yE, 0, BH, { class: 'f-ready' });
    const eLost = rect(svg, X(80), yE, 0, BH, { class: 'f-ready' });
    const eLostH = rect(svg, X(80), yE, 20 * K, BH, { fill: H('red'), class: 'f-edge' });
    const e2 = rect(svg, X(100), yE, 0, BH, { class: 'f-ready' });
    const ax2 = s('g', { class: 'axis' }, svg);
    for (const v of [0, 50, 100, 130]) { s('line', { x1: X(v), y1: yE + BH, x2: X(v), y2: yE + BH + 5 }, ax2); T(ax2, X(v), yE + BH + 19, String(v), 'lbl-tag', 'middle'); }
    const waitT = T(svg, X(130), yE - 10, '⏸ recovery wait counted separately', 'lbl-tag', 'end');
    const redoT = T(svg, X(115), yE + BH + 38, 'run 80→110', 'lbl-tag', 'middle');
    const sum1 = T(svg, X0, 356, 'Step work executed = 100 + 30 = 130', 'lbl-b');
    const sum2 = T(svg, X0, 380, 'Net progress kept = 110 · the extra 20 = steps 80→100 run twice', 'lbl-b lbl-out');
    return (t) => {
      let p, e1w, e2w;
      if (t < 5) { p = 100 * lin(t, 0, 5); e1w = p; e2w = 0; }
      else if (t < 8) { p = lerp(100, 80, prog(t, 5.6, 7)); e1w = 100; e2w = 0; }
      else { p = 80 + 30 * lin(t, 8, 12); e1w = 100; e2w = 30 * lin(t, 8, 12); }
      set(pBar, { width: (p * K).toFixed(1) });
      tr(cursor, X(p), yP - 2);
      op(ck, p >= 80 || t >= 5 ? 1 : 0); op(ckT, t >= 4 ? 1 : 0);
      op(bl, t >= 5 ? 1 : 0); op(blT, prog(t, 5, 5.3) * (t < 8 ? 1 : 0.6));
      op(pLost, prog(t, 5.6, 7)); op(lostT, t < 8.6 ? prog(t, 6.5, 7.2) : 1 - prog(t, 8.6, 9.2));
      set(e1, { width: (Math.min(e1w, 80) * K).toFixed(1) });
      set(eLost, { width: (clamp(e1w - 80, 0, 20) * K).toFixed(1) });
      op(eLost, t < 5.6 ? 1 : 1 - prog(t, 5.6, 6.4)); op(eLostH, prog(t, 5.6, 6.4));
      set(e2, { width: (e2w * K).toFixed(1) });
      op(waitT, t >= 7 && t < 12.5 ? prog(t, 7, 7.5) : (t >= 12.5 ? 0.55 : 0));
      op(redoT, prog(t, 9, 9.6));
      op(sum1, prog(t, 12, 12.8)); op(sum2, prog(t, 13, 13.8));
    };
  },
};

/* ================= A04: checkpoint interval trade-off ================= */
export const A04 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Three save intervals' },
    { t: 5, label: 'Average rollback on failure' },
    { t: 9, label: 'Add the two losses' },
  ],
  build(svg, P) {
    const H = hatches(svg, P.uid);
    const c = 1, m = 200;
    const X0 = 110, K = 5.5, BH = 22, ys = [58, 112, 166];
    const X = (v) => X0 + v * K;
    T(svg, 20, 24, 'First 80 min · blocking save c = 1 min · MTBF m = 200 min', 'lbl-s');
    const taus = [10, 20, 40];
    const fails = [60, 52, 61]; // midpoint of one compute segment, i.e. τ/2 after the last save
    const rows = taus.map((tau, i) => {
      const y = ys[i];
      T(svg, 20, y + 17, `τ = ${tau}`, 'lbl-b');
      rect(svg, X0, y, 80 * K, BH, { class: 'track' });
      const segs = [];
      for (let a = 0; a < 80; a += tau + c) {
        const cw = Math.min(tau, 80 - a);
        segs.push({ a, b: a + cw, el: rect(svg, X(a), y, 0, BH, { class: 'f-prod' }) });
        if (a + tau < 80) segs.push({ a: a + tau, b: a + tau + c, el: rect(svg, X(a + tau), y, 0, BH, { class: 'f-save' }), save: true });
      }
      const f = fails[i];
      const back = rect(svg, X(f - tau / 2), y - 3, (tau / 2) * K, BH + 6, { fill: H('red'), class: 'f-edge' });
      const bt = bolt(svg, X(f), y - 8, 0.8);
      const bT = T(svg, X(f) + 12, y - 4, `rollback ${tau / 2} min`, 'lbl-tag lbl-bad');
      return { segs, back, bt, bT };
    });
    const ax = s('g', { class: 'axis' }, svg);
    for (let v = 0; v <= 80; v += 20) { s('line', { x1: X(v), y1: 198, x2: X(v), y2: 203 }, ax); T(ax, X(v), 216, `${v} min`, 'lbl-tag', 'middle'); }
    const legend = s('g', {}, svg);
    rect(legend, 560, 60, 14, 14, { class: 'f-prod' }); T(legend, 578, 72, 'run', 'lbl-tag');
    rect(legend, 560, 84, 14, 14, { class: 'f-save' }); T(legend, 578, 96, 'save', 'lbl-tag');
    rect(legend, 560, 108, 14, 14, { fill: H('red'), class: 'f-edge' }); T(legend, 578, 120, 'redo', 'lbl-tag');
    const avgT = T(svg, 320, 238, 'Mean rollback ≈ τ/2: the sparser the saves, the more a failure loses', 'lbl-tag lbl-em', 'middle');

    const head = T(svg, 20, 262, 'W(τ) ≈ c/τ + τ/(2m)   (first-order teaching approximation)', 'lbl-b');
    const BX = 110, BK = 16; // px per percentage point
    const bars = taus.map((tau, i) => {
      const y = 274 + i * 36;
      const g = s('g', {}, svg);
      T(g, 20, y + 15, `τ = ${tau}`, 'lbl-num');
      const save = c / tau, roll = tau / (2 * m);
      const a = rect(g, BX, y, 0, 20, { class: 'f-save' });
      const b = rect(g, BX + save * 100 * BK, y, 0, 20, { fill: H('red'), class: 'f-edge' });
      const txt = T(g, 0, y + 15, `${pct(save)} + ${pct(roll)} = ${pct(save + roll)}`, 'lbl-num');
      return { g, a, b, txt, save, roll };
    });
    const concl = T(svg, 620, 392, 'In this model τ=20 is lowest: more often is not always better', 'lbl-b lbl-out', 'end');
    return (t) => {
      const now = 80 * lin(t, 0, 5);
      rows.forEach((r) => {
        r.segs.forEach((sg) => set(sg.el, { width: (clamp(now - sg.a, 0, sg.b - sg.a) * K).toFixed(1) }));
        op(r.back, prog(t, 5.4, 6.4)); op(r.bt, prog(t, 5, 5.4)); op(r.bT, prog(t, 6, 6.6));
      });
      op(avgT, prog(t, 7, 7.8));
      op(head, prog(t, 9, 9.5));
      bars.forEach((b) => {
        op(b.g, prog(t, 9, 9.5));
        const pa = prog(t, 9.3, 10.8), pb = prog(t, 11, 12.5);
        set(b.a, { width: (b.save * 100 * BK * pa).toFixed(1) });
        set(b.b, { width: (b.roll * 100 * BK * pb).toFixed(1) });
        set(b.txt, { x: (BX + (b.save * pa + b.roll * pb) * 100 * BK + 10).toFixed(1) });
        op(b.txt, prog(t, 12.4, 13));
      });
      op(concl, prog(t, 13.4, 14.2));
    };
  },
};

/* ================= A05: overlap communication with compute ================= */
export const A05 = {
  duration: 12,
  keys: [
    { t: 0, label: 'Serial: 7 ms' },
    { t: 4, label: 'Check dependencies allow overlap' },
    { t: 5, label: 'Reschedule: 4 ms' },
    { t: 9, label: 'Ideal time stays 2 ms' },
  ],
  build(svg, P) {
    void P;
    const X0 = 150, K = 52, BH = 34, yC = 84, yM = 140, yI = 286;
    const X = (v) => X0 + v * K;
    T(svg, 20, 28, 'Teaching example of one training step · unit: milliseconds', 'lbl-s');
    T(svg, 20, yC + 22, 'Compute', 'lbl-b'); T(svg, 20, yM + 22, 'Comm', 'lbl-b');
    rect(svg, X0, yC, 8 * K, BH, { class: 'track' }); rect(svg, X0, yM, 8 * K, BH, { class: 'track' });
    const comp = rect(svg, X0, yC, 0, BH, { rx: 4, class: 'f-prod' });
    const compT = T(svg, X(2), yC + 23, 'compute 4 ms', 'lbl-b lbl-inv', 'middle');
    const comm = rect(svg, X(4), yM, 0, BH, { rx: 4, class: 'f-comm' });
    const commT = T(svg, 0, yM + 23, 'comm 3 ms', 'lbl-b lbl-inv', 'middle');
    const ax = s('g', { class: 'axis' }, svg);
    s('line', { x1: X0, y1: 190, x2: X(8), y2: 190 }, ax);
    for (let v = 0; v <= 8; v++) { s('line', { x1: X(v), y1: 190, x2: X(v), y2: 196 }, ax); T(ax, X(v), 211, `${v}`, 'lbl-tag', 'middle'); }
    T(ax, X(8) + 10, 211, 'ms', 'lbl-tag');
    const crit = s('g', { class: 'crit' }, svg);
    const cl = s('line', { x1: X0, y1: 232, x2: X0, y2: 232 }, crit);
    s('line', { x1: X0, y1: 224, x2: X0, y2: 240 }, crit);
    const cEnd = s('line', { x1: X0, y1: 224, x2: X0, y2: 240 }, crit);
    const cT = T(svg, 20, 237, 'Critical path', 'lbl-b');
    const cV = T(svg, 0, 237, '', 'lbl-num lbl-strong');
    const banner = s('g', {}, svg);
    rect(banner, 120, 40, 390, 30, { rx: 15, class: 'banner' });
    T(banner, 315, 60, '✓ Independent here: overlap allowed', 'lbl-b', 'middle');
    const ideal = s('g', {}, svg);
    T(ideal, 20, yI + 18, 'Ideal', 'lbl-b lbl-ideal');
    rect(ideal, X0, yI, 2 * K, 26, { rx: 3, class: 'f-ideal' });
    T(ideal, X(2) + 10, yI + 18, '2 ms: same work, unchanged by rescheduling', 'lbl-tag');
    const pg1 = T(svg, 20, 360, 'Serial: PG = 2 / 7 ≈ 28.57%', 'lbl-num');
    const pg2 = T(svg, 330, 360, 'Overlapped: PG = 2 / 4 = 50%', 'lbl-num lbl-out');
    const hid = T(svg, X(3) + 10, yM + 22, '← at the same time as compute', 'lbl-tag lbl-em');
    return (t) => {
      const cw = 4 * prog(t, 0, 2, easeLin);
      const mw = 3 * prog(t, 2, 3.5, easeLin);
      const shift = prog(t, 5, 8);
      const start = lerp(4, 0, shift);
      set(comp, { width: (cw * K).toFixed(1) }); op(compT, cw > 3 ? 1 : 0);
      set(comm, { x: X(start).toFixed(1), width: (mw * K).toFixed(1) });
      set(commT, { x: X(start + 1.5).toFixed(1) }); op(commT, mw > 2.5 ? 1 : 0);
      const end = t < 2 ? cw : Math.max(4, start + mw);
      set(cl, { x2: X(end).toFixed(1) }); set(cEnd, { x1: X(end).toFixed(1), x2: X(end).toFixed(1) });
      set(cV, { x: (X(end) + 10).toFixed(1), text: `${fmt(end, 1)} ms` });
      op(crit, t > 0.05 ? 1 : 0); op(cT, t > 0.05 ? 1 : 0); op(cV, t > 0.05 ? 1 : 0);
      op(banner, prog(t, 4, 4.6));
      op(hid, prog(t, 8, 8.6));
      op(ideal, prog(t, 9, 9.8));
      op(pg1, t < 9 ? prog(t, 3.5, 4) : 0.55);
      op(pg2, prog(t, 10.2, 11));
    };
  },
};

/* ================= A06: single vs joint improvements ================= */
export const A06 = {
  duration: 12,
  keys: [
    { t: 0, label: 'Baseline 30%' },
    { t: 1.2, label: 'Only SG' },
    { t: 3.9, label: 'Only RG' },
    { t: 6.6, label: 'Only PG' },
    { t: 9.2, label: 'All three' },
  ],
  build(svg, P) {
    void P;
    const base = [0.8, 0.75, 0.5];
    const names = ['SG', 'RG', 'PG'];
    const X0 = 90, W = 420, ys = [56, 104, 152], yM = 214;
    T(svg, 20, 26, 'Teaching assumption of independent gains · not a prediction for a real system', 'lbl-s');
    const rows = names.map((n, i) => {
      const y = ys[i];
      const g = s('g', {}, svg);
      T(g, 20, y + 20, n, 'lbl-b');
      rect(g, X0, y, W, 28, { class: 'track' });
      const bar = rect(g, X0, y, 0, 28, { class: 'f-ready' });
      s('line', { x1: X0 + base[i] * W, y1: y - 4, x2: X0 + base[i] * W, y2: y + 32, class: 'ghost' }, g);
      const v = T(g, 0, y + 20, '', 'lbl-num');
      return { g, bar, v };
    });
    T(svg, 20, yM + 22, 'MPG', 'lbl-b lbl-out');
    rect(svg, X0, yM, W, 32, { class: 'track' });
    const mBar = rect(svg, X0, yM, 0, 32, { class: 'f-accent' });
    s('line', { x1: X0 + 0.3 * W, y1: yM - 4, x2: X0 + 0.3 * W, y2: yM + 36, class: 'ghost' }, svg);
    T(svg, X0 + 0.3 * W, yM + 50, 'baseline 30%', 'lbl-tag', 'middle');
    const mV = T(svg, 0, yM + 22, '', 'lbl-num lbl-strong');
    const delta = T(svg, 620, yM + 50, '', 'lbl-tag lbl-em', 'end');
    const hist = [
      { at: 3.0, txt: 'SG 80→90%: MPG 33.75% (+3.75 pp, relative +12.5%)' },
      { at: 5.7, txt: 'RG 75→90%: MPG 36% (+6 pp, relative +20%)' },
      { at: 8.4, txt: 'PG 50→60%: MPG 36% (+6 pp, relative +20%)' },
      { at: 10.8, txt: 'All three 90%, 90%, 60%: MPG 48.6% (+18.6 pp, relative +62%)' },
    ].map((h, i) => ({ ...h, el: T(svg, 20, 302 + i * 24, h.txt, 'lbl-s') }));
    // schedule: [start, end, target values, highlighted index]
    const plan = [
      [1.4, 2.4, [0.9, 0.75, 0.5], [0]],
      [3.4, 3.9, base, []],
      [4.1, 5.1, [0.8, 0.9, 0.5], [1]],
      [6.1, 6.6, base, []],
      [6.8, 7.8, [0.8, 0.75, 0.6], [2]],
      [8.8, 9.2, base, []],
      [9.4, 10.4, [0.9, 0.9, 0.6], [0, 1, 2]],
    ];
    return (t) => {
      let v = base.slice(), hl = [];
      let prev = base;
      for (const [a, b, target, h] of plan) {
        if (t < a) break;
        const p = prog(t, a, b);
        v = prev.map((x, i) => lerp(x, target[i], p));
        hl = h;
        prev = target;
      }
      const grow = prog(t, 0, 1);
      rows.forEach((r, i) => {
        set(r.bar, { width: (v[i] * W * grow).toFixed(1) });
        set(r.v, { x: (X0 + v[i] * W * grow + 10).toFixed(1), text: pct(v[i], 2) });
        r.g.classList.toggle('is-hl', hl.includes(i));
      });
      const mpg = v[0] * v[1] * v[2];
      set(mBar, { width: (mpg * W * grow).toFixed(1) });
      set(mV, { x: (X0 + mpg * W * grow + 10).toFixed(1), text: pct(mpg, 2) });
      const d = mpg - 0.3;
      delta.textContent = Math.abs(d) > 1e-9 ? `+${fmt(d * 100, 2)} pp · relative +${pct(d / 0.3, 1)}` : '';
      hist.forEach((h) => op(h.el, prog(t, h.at, h.at + 0.5)));
    };
  },
};

/* ================= A07: two lenses with the same name ================= */
export const A07 = {
  duration: 10,
  keys: [
    { t: 0, label: 'Google: chain of ratios' },
    { t: 5, label: 'Pollux: chain of rates' },
    { t: 8, label: 'Different units: don’t multiply' },
  ],
  build(svg, P) {
    void P;
    s('line', { x1: 325, y1: 40, x2: 325, y2: 330, class: 'divider' }, svg);
    T(svg, 165, 28, 'Google MPG: ratios', 'lbl-b', 'middle');
    T(svg, 485, 28, 'Pollux goodput: rates', 'lbl-b', 'middle');
    const L = [
      ['C total 100 chip-h', 'f-cap-o'], ['A all ready 80', 'f-ready-o'], ['P kept 60', 'f-prod-o'], ['I ideal eq. 30', 'f-ideal'],
    ].map(([txt, cls], i) => {
      const g = s('g', {}, svg);
      const y = 44 + i * 64;
      rect(g, 60, y, 210, 36, { rx: 8, class: cls });
      T(g, 165, y + 24, txt, 'lbl-b', 'middle');
      if (i > 0) { const a = arrow(g, 165, y - 26, 165, y - 2); drawArrow(a, 1); T(g, 176, y - 9, ['× SG 80%', '× RG 75%', '× PG 50%'][i - 1], 'lbl-tag'); }
      return g;
    });
    const lRes = s('g', {}, svg);
    rect(lRes, 50, 300, 230, 40, { rx: 10, class: 'res-box' });
    T(lRes, 165, 326, 'MPG = 30%', 'lbl-xl2', 'middle');
    T(lRes, 165, 360, 'unit: ratio (%)', 'lbl-tag', 'middle');
    const R = [
      ['throughput 1600 samples/s', 'f-ready-o'], ['× relative stat. eff. 0.5', 'f-prod-o'],
    ].map(([txt, cls], i) => {
      const g = s('g', {}, svg);
      const y = 76 + i * 96;
      rect(g, 363, y, 244, 40, { rx: 8, class: cls });
      T(g, 485, y + 26, txt, 'lbl-b', 'middle');
      return g;
    });
    const rArr = arrow(svg, 485, 120, 485, 168);
    const rArr2 = arrow(svg, 485, 216, 485, 296);
    const rRes = s('g', {}, svg);
    rect(rRes, 370, 300, 230, 40, { rx: 10, class: 'res-box' });
    T(rRes, 485, 326, '800 equiv. samples/s', 'lbl-xl2', 'middle');
    T(rRes, 485, 360, 'unit: equivalent speed vs. reference', 'lbl-tag', 'middle');
    const stamp = s('g', {}, svg);
    s('circle', { cx: 325, cy: 320, r: 17, class: 'no-mult' }, stamp);
    T(stamp, 325, 327, '×', 'lbl-xl2 lbl-bad', 'middle');
    s('line', { x1: 312, y1: 333, x2: 338, y2: 307, class: 'strike' }, stamp);
    T(stamp, 325, 392, 'Different units, so no multiplying; Pollux is not a fourth Google layer', 'lbl-b lbl-out', 'middle');
    return (t) => {
      L.forEach((g, i) => op(g, prog(t, 0.6 + i * 0.85, 1.3 + i * 0.85)));
      op(lRes, prog(t, 4.2, 4.9));
      op(R[0], prog(t, 5, 5.6)); drawArrow(rArr, prog(t, 5.6, 6.1)); op(R[1], prog(t, 6, 6.6));
      drawArrow(rArr2, prog(t, 6.6, 7.1)); op(rRes, prog(t, 7.1, 7.8));
      op(stamp, prog(t, 8, 8.8));
    };
  },
};

/* ================= A08: MFU vs HFU numerators ================= */
export const A08 = {
  duration: 12,
  keys: [
    { t: 0, label: 'Preset A: required 100, 2 s' },
    { t: 2, label: 'Preset B: extra recompute 50' },
    { t: 8, label: 'Preset C: no extra, 1.6 s' },
  ],
  build(svg, P) {
    const H = hatches(svg, P.uid);
    const X0 = 120, K = 2, y = 112, BH = 56; // 1 TFLOP = 2 px; peak 100 TFLOP/s → 1 s = 200 px
    const title = T(svg, 20, 28, '', 'lbl-b');
    T(svg, 20, 50, 'Peak 100 TFLOP/s · required work 100 TFLOPs · teaching configs', 'lbl-s');
    T(svg, 20, y + 24, 'Capacity', 'lbl-b'); T(svg, 20, y + 44, 'peak × t', 'lbl-tag');
    const cap = rect(svg, X0, y, 400, BH, { rx: 6, class: 'cap-box' });
    const nec = rect(svg, X0, y + 4, 0, BH - 8, { rx: 3, class: 'f-prod' });
    const necT = T(svg, X0 + 100, y + 34, 'Required 100 TFLOPs', 'lbl-b lbl-inv', 'middle');
    const ext = rect(svg, X0 + 200, y + 4, 0, BH - 8, { fill: H('amber'), class: 'f-edge' });
    const extT = T(svg, X0 + 250, y + BH + 18, '', 'lbl-tag lbl-em', 'middle');
    const ax = s('g', { class: 'axis' }, svg);
    s('line', { x1: X0, y1: y - 10, x2: X0 + 400, y2: y - 10 }, ax);
    const ticks = [0, 0.5, 1, 1.5, 2].map((sec) => {
      const g = s('g', {}, ax);
      s('line', { x1: 0, y1: y - 16, x2: 0, y2: y - 10 }, g);
      T(g, 0, y - 20, `${sec} s`, 'lbl-tag', 'middle');
      return { g, sec };
    });
    const capT = T(svg, 0, y + 34, '', 'lbl-num');
    // gauges
    const G = (yy, name) => {
      T(svg, 20, yy + 16, name, 'lbl-b');
      rect(svg, 120, yy, 300, 20, { class: 'track' });
      const b = rect(svg, 120, yy, 0, 20, { class: name === 'MFU' ? 'f-prod' : 'f-amber' });
      const v = T(svg, 432, yy + 16, '', 'lbl-num');
      return { b, v };
    };
    const mfu = G(232, 'MFU'), hfu = G(270, 'HFU');
    const fm = T(svg, 20, 324, '', 'lbl-num');
    const fh = T(svg, 20, 348, '', 'lbl-num');
    const note = T(svg, 20, 384, '', 'lbl-b lbl-out');
    return (t) => {
      // extra: 0 → 50 (2–6s), back to 0 (8–9.5); t: 2 → 1.6 (9.5–11)
      const extra = t < 8 ? 50 * prog(t, 2, 6) : 50 * (1 - prog(t, 8, 9.5));
      const secs = lerp(2, 1.6, prog(t, 9.5, 11));
      const capF = 100 * secs;
      const grow = prog(t, 0.2, 1.8);
      set(cap, { width: (capF * K).toFixed(1) });
      set(nec, { width: (100 * K * grow).toFixed(1) }); op(necT, grow > 0.9 ? 1 : 0);
      set(ext, { width: (extra * K).toFixed(1) }); op(ext, extra > 0.2 ? 1 : 0);
      set(extT, { text: `Extra recompute ${fmt(extra, 0)} TFLOPs` }); op(extT, extra > 2 ? 1 : 0);
      ticks.forEach((tk) => { set(tk.g, { transform: `translate(${(X0 + tk.sec * 200).toFixed(1)} 0)` }); op(tk.g, tk.sec <= secs + 1e-6 ? 1 : 0); });
      set(capT, { x: (X0 + capF * K + 10).toFixed(1), text: `${fmt(capF, 1)} TFLOP` });
      const m = 100 / capF, h = (100 + extra) / capF;
      set(mfu.b, { width: (300 * m * grow).toFixed(1) }); mfu.v.textContent = pct(m, 1);
      set(hfu.b, { width: (300 * h * grow).toFixed(1) }); hfu.v.textContent = pct(h, 1);
      fm.textContent = `MFU = required 100 / (100 × ${fmt(secs, 2)}) = ${pct(m, 1)}`;
      fh.textContent = `HFU = executed ${fmt(100 + extra, 0)} / (100 × ${fmt(secs, 2)}) = ${pct(h, 1)}`;
      title.textContent = t < 2 ? 'Preset A: extra 0 TFLOPs, t = 2 s' : t < 8 ? 'Preset B: extra 50 TFLOPs, t = 2 s' : 'Preset C: extra 0 TFLOPs, t = 1.6 s';
      note.textContent = t < 6 ? '' : t < 8 ? 'HFU rises, MFU stays: extra recompute is not new model work' : t >= 11 ? 'Other config: shorter t, MFU = HFU = 62.5% (not a B forecast)' : '';
      op(note, t < 6 ? 0 : t < 8 ? prog(t, 6, 6.6) : prog(t, 11, 11.6));
    };
  },
};

/* ================= A09: same target, different winners ================= */
export const A09 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Three plans, one target' },
    { t: 5, label: 'Compare exec time' },
    { t: 8.3, label: 'Compare GPU-hours' },
    { t: 11.6, label: 'Compare facility energy' },
  ],
  build(svg, P) {
    const H = hatches(svg, P.uid);
    const X0 = 150, K = 36, BH = 26, ys = [52, 96, 140];
    const X = (h) => X0 + h * K;
    T(svg, 20, 26, 'Same quality target · teaching example (not a benchmark) · hatching = queued', 'lbl-s');
    const plans = [
      { n: 'A', q: 1, e: 8, gpu: 4, done: true },
      { n: 'B', q: 2, e: 5, gpu: 8, done: true },
      { n: 'C', q: 0, e: 4, gpu: 8, done: false },
    ];
    const rows = plans.map((p, i) => {
      const y = ys[i];
      T(svg, 20, y + 18, `Plan ${p.n}`, 'lbl-b'); T(svg, 82, y + 18, `${p.gpu} GPU`, 'lbl-tag');
      const q = rect(svg, X0, y, 0, BH, { fill: H('gray'), class: 'f-edge' });
      const e = rect(svg, X(p.q), y, 0, BH, { class: p.done ? 'f-ready' : 'f-ready f-fade' });
      const endT = T(svg, X(p.q + p.e) + 8, y + 18, p.done ? `✓ done · JCT ${p.q + p.e} h` : '✗ stopped at 4 h, missed', p.done ? 'lbl-tag lbl-strong' : 'lbl-tag lbl-bad');
      return { p, q, e, endT };
    });
    const ax = s('g', { class: 'axis' }, svg);
    s('line', { x1: X0, y1: 176, x2: X(10), y2: 176 }, ax);
    for (let h = 0; h <= 10; h += 2) { s('line', { x1: X(h), y1: 176, x2: X(h), y2: 181 }, ax); T(ax, X(h), 195, `${h} h`, 'lbl-tag', 'middle'); }
    T(ax, 20, 195, 'since submit', 'lbl-tag');
    const cols = [
      { title: 'Exec time h', a: 8, b: 5, max: 8, verdict: 'B faster', at: 5 },
      { title: 'GPU-hours', a: 32, b: 40, max: 40, verdict: 'A uses less', at: 8.3 },
      { title: 'Facility energy kWh', a: 38.4, b: 42, max: 42, verdict: 'A uses less', at: 11.6 },
    ].map((c, i) => {
      const x = 20 + i * 206;
      const g = s('g', {}, svg);
      rect(g, x, 216, 194, 150, { rx: 10, class: 'col-box' });
      T(g, x + 12, 240, c.title, 'lbl-b');
      const bars = ['a', 'b'].map((k, j) => {
        const yy = 254 + j * 34;
        T(g, x + 12, yy + 16, k.toUpperCase(), 'lbl-b');
        const bar = rect(g, x + 32, yy, 0, 22, { class: 'f-ready' });
        const v = T(g, 0, yy + 16, String(c[k]), 'lbl-num');
        return { bar, v, val: c[k] };
      });
      T(g, x + 12, 340, c.verdict, 'lbl-b lbl-out');
      T(g, x + 12, 358, 'C missed: excluded', 'lbl-tag lbl-bad');
      return { g, bars, c, x };
    });
    const final = T(svg, 320, 392, 'Different goals can pick different plans: there is no unconditional winner', 'lbl-b lbl-out', 'middle');
    return (t) => {
      const now = 10 * lin(t, 0, 5);
      rows.forEach((r) => {
        set(r.q, { width: (Math.min(now, r.p.q) * K).toFixed(1) });
        set(r.e, { width: (clamp(now - r.p.q, 0, r.p.e) * K).toFixed(1) });
        op(r.endT, now >= r.p.q + r.p.e ? 1 : 0);
      });
      cols.forEach((col) => {
        const p = prog(t, col.c.at, col.c.at + 1.6);
        op(col.g, prog(t, col.c.at, col.c.at + 0.4));
        col.bars.forEach((b) => {
          const w = (b.val / col.c.max) * 120 * p;
          set(b.bar, { width: w.toFixed(1) });
          set(b.v, { x: (col.x + 32 + w + 6).toFixed(1) });
        });
      });
      op(final, prog(t, 14, 14.8));
    };
  },
};
