// Teaching animations A07–A12.
import {
  s, set, op, tr, prog, lin, lerp, clamp, vecBar, idPill, moduleBox, tokBox, label,
  arrow, drawArrow, gridLines, rng,
} from './engine.js';
import { defCat, defCups, defScenery, defBallFrame } from './art.js';

const flag = (parent, x, y, text = 'Teaching example', anchor = 'start') => s('text', { x, y, class: 'flag-t', 'text-anchor': anchor, text }, parent);

/* A07: Qwen-VL's cross-attention adapter and grounding */
export const A07 = {
  duration: 12,
  keys: [
    { t: 0, label: 'A long grid of visual features' },
    { t: 1.5, label: 'Queries gather from many places' },
    { t: 5, label: 'A fixed-length output sequence' },
    { t: 7.5, label: 'Map “the left cup” to a region' },
    { t: 10.5, label: 'Output box coordinates (preset)' },
  ],
  build(svg, P) {
    const u = P.uid;
    defCups(svg, u + '-cups', 240, 150);
    const root = s('g', {}, svg);
    label(root, 30, 34, 'Visual features (long)', 'lbl-b');
    const G = s('g', {}, root);
    const cells = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) {
      cells.push(s('rect', { x: 30 + c * 14, y: 46 + r * 14, width: 12, height: 12, rx: 2, class: 'tokcell' }, G));
    }
    label(root, 330, 34, 'Queries', 'lbl-b');
    const queries = Array.from({ length: 8 }, (_, i) => s('rect', { x: 330, y: 44 + i * 13, width: 22, height: 11, rx: 3, class: 'query' }, root));
    const lines = s('g', { class: 'xattn' }, root);
    const R = rng(7);
    const links = [];
    queries.forEach((q, qi) => {
      for (let k = 0; k < 7; k++) {
        const ci = Math.floor(R() * cells.length);
        const cx = 30 + (ci % 12) * 14 + 6, cy = 46 + Math.floor(ci / 12) * 14 + 6;
        links.push({ el: s('line', { x1: cx, y1: cy, x2: 330, y2: 49 + qi * 13 }, lines), qi, k });
      }
    });
    const xl = label(root, 30, 168, 'Cross-attention adapter: many-to-many summary, not a crop', 'lbl-s lbl-em');
    const outs = Array.from({ length: 8 }, (_, i) => vecBar(root, 500 + i, { n: 5, w: 12, h: 40, cls: 'vis' }));
    const aOut = arrow(root, 358, 96, 392, 96);
    const outL = label(root, 400, 132, 'Fixed 256 visual tokens', 'lbl-s lbl-strong');
    const outL2 = label(root, 400, 150, '(the 8 drawn stand for 256)', 'lbl-s');

    s('line', { x1: 20, y1: 182, x2: 620, y2: 182, class: 'divider' }, root);
    label(root, 30, 204, 'Grounding', 'lbl-b');
    const img = s('g', {}, root);
    s('use', { href: `#${u}-cups`, x: 30, y: 218 }, img);
    s('rect', { x: 30, y: 218, width: 240, height: 150, class: 'img-frame' }, img);
    const bub = s('g', {}, root);
    s('rect', { x: 320, y: 228, width: 150, height: 40, rx: 10, class: 'bubble' }, bub);
    label(bub, 395, 254, 'The left cup', 'lbl', 'middle');
    const box = s('rect', { x: 30 + 22, y: 218 + 52, width: 82, height: 68, rx: 4, class: 'gbox', pathLength: 1, 'stroke-dasharray': '1 1' }, root);
    const link = arrow(root, 320, 250, 138, 280, 'arrow arrow-em');
    const coords = label(root, 320, 300, '<box>(0.09, 0.35), (0.43, 0.80)</box>', 'lbl-mono');
    const cl2 = label(root, 320, 322, 'Normalized 0–1: top-left, bottom-right', 'lbl-s');
    const fl = flag(root, 320, 346, 'Preset grounding example, no model run');

    return (t) => {
      cells.forEach((c, i) => op(c, prog(t, (i % 12) * 0.05, 0.6 + (i % 12) * 0.05)));
      queries.forEach((q, i) => {
        op(q, prog(t, 1.2, 1.6));
        const f = prog(t, 4.6 + i * 0.08, 5.6 + i * 0.08);
        q.style.fill = `color-mix(in srgb, var(--mm-vec) ${Math.round(f * 90)}%, var(--mm-surface))`;
      });
      links.forEach(({ el, qi, k }) => op(el, prog(t, 1.6 + qi * 0.3 + k * 0.03, 2.1 + qi * 0.3 + k * 0.03) * (1 - 0.6 * prog(t, 6, 7))));
      op(xl, prog(t, 3, 3.6));
      drawArrow(aOut, prog(t, 5.4, 5.9));
      outs.forEach((o, i) => { const p = prog(t, 5.7 + i * 0.08, 6.4 + i * 0.08); tr(o, lerp(380, 400 + i * 20, p), 76); op(o, p); });
      op(outL, prog(t, 6.4, 7)); op(outL2, prog(t, 6.6, 7.2));
      op(img, prog(t, 7.5, 8.1)); op(bub, prog(t, 8, 8.6));
      drawArrow(link, prog(t, 9, 9.6));
      box.setAttribute('stroke-dashoffset', (1 - prog(t, 9.4, 10.4)).toFixed(3));
      op(box, t > 9.4 ? 1 : 0);
      op(coords, prog(t, 10.5, 11)); op(cl2, prog(t, 10.8, 11.3)); op(fl, prog(t, 11, 11.5));
    };
  },
};

/* A08: dynamic resolution, 2x2 merge, and (t, h, w) positions */
export const A08 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Wide and tall images give different patch counts' },
    { t: 4, label: 'Merge neighboring 2×2' },
    { t: 8, label: 'Within a frame: h, w change' },
    { t: 10.5, label: 'Next frame: t changes' },
  ],
  build(svg, P) {
    const u = P.uid;
    defScenery(svg, u + '-wide', 160, 80);
    defScenery(svg, u + '-tall', 80, 120);
    const bx = [0.12, 0.5, 0.88];
    bx.forEach((b, i) => defBallFrame(svg, `${u}-f${i}`, b, 96, 72));
    const root = s('g', {}, svg);
    label(root, 20, 30, 'Different sizes, different lengths', 'lbl-b');
    s('use', { href: `#${u}-wide`, x: 20, y: 46 }, root);
    s('rect', { x: 20, y: 46, width: 160, height: 80, class: 'img-frame' }, root);
    const gw = gridLines(root, 20, 46, 160, 80, 4, 8, 'grid grid-strong');
    s('use', { href: `#${u}-tall`, x: 210, y: 46 }, root);
    s('rect', { x: 210, y: 46, width: 80, height: 120, class: 'img-frame' }, root);
    const gt = gridLines(root, 210, 46, 80, 120, 6, 4, 'grid grid-strong');
    const mw = s('g', { class: 'merge-g' }, root);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) s('rect', { x: 20 + c * 40 + 1, y: 46 + r * 40 + 1, width: 38, height: 38, rx: 3 }, mw);
    const mt = s('g', { class: 'merge-g' }, root);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) s('rect', { x: 210 + c * 40 + 1, y: 46 + r * 40 + 1, width: 38, height: 38, rx: 3 }, mt);
    const rowA = Array.from({ length: 32 }, () => s('rect', { width: 7, height: 14, rx: 1.5, class: 'tokcell' }, root));
    const rowB = Array.from({ length: 24 }, () => s('rect', { width: 7, height: 14, rx: 1.5, class: 'tokcell' }, root));
    const lA = label(root, 20, 222, '', 'lbl-s');
    const lB = label(root, 20, 270, '', 'lbl-s');
    const placeRow = (cells, y, n0, merge) => {
      cells.forEach((c, i) => {
        const g = Math.floor(i / 4), k = i % 4;
        const x0 = 20 + i * 9;
        const x1 = 20 + g * 22;
        const keep = k === 0;
        set(c, { x: lerp(x0, x1, merge).toFixed(1), y, width: keep ? lerp(7, 18, merge).toFixed(1) : 7 });
        c.setAttribute('opacity', keep ? 1 : (1 - merge).toFixed(2));
      });
      void n0;
    };

    s('line', { x1: 320, y1: 20, x2: 320, y2: 380, class: 'divider' }, root);
    label(root, 336, 30, 'Video positions, MRoPE: (t, h, w)', 'lbl-b');
    const frames = bx.map((_, i) => {
      const g = s('g', {}, root);
      const x = 336 + i * 100;
      s('use', { href: `#${u}-f${i}`, x, y: 60 }, g);
      s('rect', { x, y: 60, width: 96, height: 72, class: 'img-frame' }, g);
      gridLines(g, x, 60, 96, 72, 3, 4, 'grid').reveal(1);
      label(g, x + 48, 150, `Frame ${i + 1} (t=${i})`, 'lbl-s', 'middle');
      return { g, x };
    });
    const hl = s('rect', { width: 24, height: 24, class: 'hl-box hl-thick' }, root);
    const coord = label(root, 336, 200, '', 'lbl-xl2');
    const expl = label(root, 336, 226, '', 'lbl-s lbl-em');
    const note1 = label(root, 336, 290, 'Within a frame: h / w change, t fixed', 'lbl-s');
    const note2 = label(root, 336, 312, 'Across to the next frame: t changes', 'lbl-s');
    const note3 = label(root, 336, 340, 'Toy grid; real video also compresses frames', 'flag-t');

    // highlight path: inside frame 0 move along w, then follow ball across frames
    const path = [
      [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 2], [0, 1, 0],
      [1, 1, 2], [2, 1, 3],
    ];
    return (t) => {
      gw.reveal(prog(t, 0.3, 1.8)); gt.reveal(prog(t, 0.8, 2.3));
      const mg = prog(t, 4.6, 6.6);
      op(mw, prog(t, 4, 4.6)); op(mt, prog(t, 4, 4.6));
      const ra = prog(t, 2, 3.5);
      rowA.forEach((c, i) => op(c, clamp(ra * 32 - i)));
      rowB.forEach((c, i) => op(c, clamp(prog(t, 2.4, 3.9) * 24 - i)));
      placeRow(rowA, 194, 32, mg);
      placeRow(rowB, 242, 24, mg);
      rowA.forEach((c, i) => { if (i % 4 && mg > 0) c.setAttribute('opacity', (1 - mg).toFixed(2)); });
      rowB.forEach((c, i) => { if (i % 4 && mg > 0) c.setAttribute('opacity', (1 - mg).toFixed(2)); });
      set(lA, { text: t < 2 ? '' : mg < 0.5 ? 'Wide: 8 × 4 = 32 patches' : 'Wide: 32 patches → 2×2 → 8 tokens' });
      set(lB, { text: t < 2.4 ? '' : mg < 0.5 ? 'Tall: 4 × 6 = 24 patches' : 'Tall: 24 patches → 2×2 → 6 tokens' });
      frames.forEach((f, i) => op(f.g, prog(t, 7.6 + i * 0.2, 8.2 + i * 0.2)));
      // which step on path
      let k;
      if (t < 8) k = -1;
      else if (t < 10.5) k = Math.min(4, Math.floor((t - 8) / 0.5));
      else k = Math.min(6, 5 + Math.floor((t - 10.5) / 1.2));
      if (k < 0) { op(hl, 0); set(coord, { text: '' }); set(expl, { text: '' }); }
      else {
        const [ft, h, w] = path[k];
        op(hl, 1);
        set(hl, { x: frames[ft].x + w * 24, y: 60 + h * 24 });
        set(coord, { text: `(t=${ft}, h=${h}, w=${w})` });
        set(expl, { text: k <= 4 ? 'Same frame: only h, w change' : 'Next frame with the ball: t changes' });
      }
      op(note1, prog(t, 10, 10.5)); op(note2, prog(t, 12.5, 13)); op(note3, prog(t, 13, 13.6));
    };
  },
};

/* A09: Qwen3-VL interleaved MRoPE, timestamps, DeepStack */
export const A09 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Position dims: grouped layout' },
    { t: 1.5, label: 'Switch to t/h/w interleaved' },
    { t: 5, label: 'Insert explicit timestamps' },
    { t: 9, label: 'DeepStack: multi-level vision into multiple LLM layers' },
  ],
  build(svg) {
    const root = s('g', {}, svg);
    label(root, 20, 26, 'Frame order (unchanged)', 'lbl-s');
    for (let i = 0; i < 4; i++) {
      s('rect', { x: 200 + i * 56, y: 12, width: 48, height: 22, rx: 4, class: 'frame-chip' }, root);
      label(root, 224 + i * 56, 28, `F${i + 1}`, 'lbl-tag', 'middle');
    }
    label(root, 20, 64, 'Frequency dims', 'lbl-b');
    const st = label(root, 200, 64, '', 'lbl-s lbl-em');
    label(root, 20, 132, 'High freq', 'lbl-tag'); label(root, 340, 132, 'Low freq', 'lbl-tag', 'end');
    const axes = ['t', 'h', 'w'];
    const bars = [];
    for (let a = 0; a < 3; a++) for (let k = 0; k < 8; k++) {
      const g = s('g', { class: `dim dim-${axes[a]}` }, root);
      s('rect', { x: 0, y: 0, width: 11, height: 40, rx: 2 }, g);
      s('text', { x: 5.5, y: 26, 'text-anchor': 'middle', class: 'dim-t', text: axes[a] }, g);
      bars.push({ g, a, k, from: a * 8 + k, to: k * 3 + a });
    }
    const fixL = label(root, 360, 96, 'Interleaves the dimension layout', 'lbl-s lbl-strong');
    const fixL2 = label(root, 360, 116, 'Does not shuffle video frames', 'lbl-s lbl-em');

    s('line', { x1: 20, y1: 148, x2: 620, y2: 148, class: 'divider' }, root);
    label(root, 20, 172, 'Explicit timestamps', 'lbl-b');
    const seq = [];
    const groups = [0, 1, 2];
    groups.forEach((gi) => {
      const ts = tokBox(root, `<${(gi * 1.0).toFixed(1)}s>`, { w: 62, h: 26, cls: 'tok-ts' });
      const vs = [0, 1, 2].map((k) => vecBar(root, 600 + gi * 3 + k, { n: 4, w: 12, h: 26, cls: 'vis' }));
      seq.push({ ts, vs, gi });
    });
    s('line', { x1: 20, y1: 226, x2: 620, y2: 226, class: 'divider' }, root);
    label(root, 20, 250, 'DeepStack: vision layers → different LLM layers', 'lbl-b');
    const vl = ['Shallow layer', 'Middle layer', 'Deep layer'].map((n, i) => moduleBox(root, 30, 266 + i * 40, 130, 32, n));
    const ll = [1, 2, 3, 4].map((n, i) => moduleBox(root, 420, 262 + i * 32, 200, 26, `LLM layer ${n}`));
    const conns = vl.map((m, i) => {
      const y1 = 282 + i * 40, y2 = 275 + (i) * 32;
      return s('path', { d: `M160 ${y1} C 290 ${y1}, 290 ${y2}, 420 ${y2}`, class: 'ds-line', pathLength: 1, 'stroke-dasharray': '1 1' }, root);
    });
    const dots = conns.map(() => s('circle', { r: 4, class: 'ds-dot' }, root));
    const dsL = label(root, 290, 397, 'Vision joins at several depths; the whole image is not re-read', 'lbl-s', 'middle');

    return (t) => {
      const m = prog(t, 1.5, 4.5);
      set(st, { text: m < 0.5 ? 'Grouped: t one band, h one, w one (uneven)' : 'Interleaved MRoPE: t / h / w interleaved' });
      bars.forEach((b) => {
        const pos = lerp(b.from, b.to, m);
        tr(b.g, 20 + pos * 13.3, 78);
      });
      op(fixL, prog(t, 4, 4.6)); op(fixL2, prog(t, 4.3, 4.9));
      // timestamps slide in between frame groups
      const tsp = prog(t, 5.5, 7.5);
      let x = 20;
      seq.forEach(({ ts, vs, gi }) => {
        const appear = prog(t, 5.5 + gi * 0.5, 6.3 + gi * 0.5);
        tr(ts, x, lerp(156, 186, appear));
        op(ts, appear);
        x += 62 * tsp + 6 * tsp;
        vs.forEach((v, k) => { tr(v, x + k * 16, 186); op(v, prog(t, 5, 5.5)); });
        x += 3 * 16 + 18;
      });
      vl.forEach((v, i) => op(v, prog(t, 9 + i * 0.2, 9.6 + i * 0.2)));
      ll.forEach((v, i) => op(v, prog(t, 9.2 + i * 0.2, 9.8 + i * 0.2)));
      conns.forEach((c, i) => c.setAttribute('stroke-dashoffset', (1 - prog(t, 10.2 + i * 0.4, 11.4 + i * 0.4)).toFixed(3)));
      dots.forEach((d, i) => {
        const p = lin(t, 11.6 + i * 0.3, 13.2 + i * 0.3);
        const len = conns[i].getTotalLength ? conns[i].getTotalLength() : 0;
        if (len && p > 0 && p < 1) {
          const pt = conns[i].getPointAtLength(len * p);
          set(d, { cx: pt.x, cy: pt.y }); op(d, 1);
        } else op(d, 0);
      });
      op(dsL, prog(t, 12.5, 13.2));
    };
  },
};

/* A10: VQ quantization (Chameleon-style tokenizer) and generation */
export const A10 = {
  duration: 18,
  keys: [
    { t: 0, label: 'Encoder gives continuous features' },
    { t: 3, label: 'Find the nearest codebook vector' },
    { t: 8, label: 'A grid of discrete IDs' },
    { t: 11, label: 'Decoder reconstructs the image (lossy)' },
    { t: 14, label: 'Generation: predict IDs, then decode' },
  ],
  build(svg, P) {
    const u = P.uid;
    defCat(svg, u + '-cat', 100, 100);
    const defs = svg.querySelector('defs');
    const fz = s('filter', { id: u + '-lossy' }, defs);
    s('feGaussianBlur', { stdDeviation: 1.6 }, fz);
    const root = s('g', {}, svg);
    s('use', { href: `#${u}-cat`, x: 20, y: 40 }, root);
    s('rect', { x: 20, y: 40, width: 100, height: 100, class: 'img-frame' }, root);
    const enc = moduleBox(root, 136, 55, 92, 70, 'Encoder');
    const a1 = arrow(root, 120, 90, 134, 90);
    const a2 = arrow(root, 228, 90, 244, 90);
    const feat = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      feat.push(s('rect', { x: 250 + c * 22, y: 46 + r * 22, width: 20, height: 20, rx: 3, class: 'feat', style: `fill: hsl(${200 + (r * 4 + c) * 9} 60% ${62 + ((r + c) % 3) * 6}%)` }, root));
    }
    label(root, 250, 36, 'Cont. features', 'lbl-s');
    // codebook plane
    const PX = 370, PY = 30, PW = 250, PH = 180;
    s('rect', { x: PX, y: PY, width: PW, height: PH, rx: 10, class: 'plane' }, root);
    label(root, PX + 8, PY + 18, 'Codebook (learned vectors, 8 shown)', 'lbl-tag');
    const codes = [[0.15, 0.3], [0.38, 0.22], [0.7, 0.28], [0.88, 0.55], [0.22, 0.7], [0.5, 0.55], [0.62, 0.82], [0.85, 0.85]];
    const cp = codes.map(([x, y], i) => {
      const g = s('g', {}, root);
      const cx = PX + x * PW, cy = PY + 14 + y * (PH - 24);
      s('circle', { cx, cy, r: 6, class: 'code' }, g);
      s('text', { x: cx + 9, y: cy - 6, class: 'lbl-mono-s', text: `#${i}` }, g);
      return { g, cx, cy };
    });
    const pt = s('circle', { r: 6, class: 'featpt' }, root);
    const dlines = [1, 5, 2].map(() => s('line', { class: 'dist' }, root));
    const near = s('circle', { r: 11, class: 'near-ring' }, root);
    const qL = label(root, PX + 8, PY + PH - 8, '', 'lbl-tag lbl-em');
    // id grid
    const ids = [3, 5, 5, 1, 4, 5, 2, 1, 4, 6, 5, 2, 6, 6, 7, 3];
    label(root, 250, 158, 'Discrete IDs', 'lbl-s');
    const idCells = ids.map((v, i) => {
      const r = Math.floor(i / 4), c = i % 4;
      const g = s('g', {}, root);
      s('rect', { x: 250 + c * 22, y: 166 + r * 22, width: 20, height: 20, rx: 3, class: 'idcell' }, g);
      s('text', { x: 260 + c * 22, y: 181 + r * 22, 'text-anchor': 'middle', class: 'lbl-mono-s', text: v }, g);
      return g;
    });
    const a3 = arrow(root, 340, 210, 384, 252);
    const dec = moduleBox(root, 386, 240, 104, 60, 'Decoder');
    const a4 = arrow(root, 490, 270, 508, 270);
    const rec = s('g', {}, root);
    const recImg = s('g', { filter: `url(#${u}-lossy)` }, rec);
    s('use', { href: `#${u}-cat`, x: 512, y: 222 }, recImg);
    s('rect', { x: 512, y: 222, width: 100, height: 100, class: 'img-frame' }, rec);
    const mosaic = s('g', { class: 'mosaic' }, rec);
    for (let i = 1; i < 6; i++) {
      s('line', { x1: 512 + i * 100 / 6, y1: 222, x2: 512 + i * 100 / 6, y2: 322 }, mosaic);
      s('line', { x1: 512, y1: 222 + i * 100 / 6, x2: 612, y2: 222 + i * 100 / 6 }, mosaic);
    }
    const recL = label(root, 512, 340, 'Rebuilt (lossy)', 'lbl-s lbl-em');
    // generation
    label(root, 20, 252, 'Generation', 'lbl-b');
    const pre = ['Draw', 'a', 'cat:'].map((w) => tokBox(root, w, { w: w.length > 1 ? 46 : 30, h: 26 }));
    let px = 20; pre.forEach((p) => { tr(p, px, 266); px += p.w + 6; });
    const genIds = [3, 5, 5, 1, 4, 5].map((v) => idPill(root, `#${v}`, { w: 40, h: 24 }));
    genIds.forEach((g, i) => tr(g, 20 + i * 46, 312));
    const more = label(root, 298, 330, '…', 'lbl');
    const g1 = label(root, 20, 360, '① Predict image IDs one by one (autoregressive)', 'lbl-s lbl-strong');
    const g2 = label(root, 20, 382, '② The decoder turns IDs back into an image', 'lbl-s lbl-strong');
    const a5 = arrow(root, 316, 322, 384, 288, 'arrow arrow-em');
    const spec = label(root, 630, 396, 'Chameleon: 512×512 → 1024 IDs, codebook of 8192', 'lbl-tag', 'end');

    const F = { r: 1, c: 2 };
    const fpos = [0.56, 0.47]; // feature point location in plane coords
    return (t) => {
      drawArrow(a1, prog(t, 0.3, 0.8)); op(enc, prog(t, 0.2, 0.8)); drawArrow(a2, prog(t, 1, 1.4));
      feat.forEach((f, i) => op(f, prog(t, 1.3 + i * 0.05, 1.8 + i * 0.05)));
      const sel = feat[F.r * 4 + F.c];
      sel.classList.toggle('feat-sel', t > 3 && t < 8.4);
      cp.forEach((c, i) => op(c.g, prog(t, 3 + i * 0.08, 3.5 + i * 0.08)));
      const fly = prog(t, 3.6, 4.8);
      const fx = PX + fpos[0] * PW, fy = PY + 14 + fpos[1] * (PH - 24);
      const sx = 250 + F.c * 22 + 10, sy = 46 + F.r * 22 + 10;
      const snap = prog(t, 6.6, 7.4);
      const nc = cp[5];
      set(pt, { cx: lerp(lerp(sx, fx, fly), nc.cx, snap), cy: lerp(lerp(sy, fy, fly), nc.cy, snap) });
      op(pt, t > 3.6 ? 1 : 0);
      dlines.forEach((l, k) => {
        const c = cp[[1, 5, 2][k]];
        set(l, { x1: fx, y1: fy, x2: c.cx, y2: c.cy });
        op(l, prog(t, 4.9 + k * 0.3, 5.3 + k * 0.3) * (1 - snap));
      });
      set(near, { cx: nc.cx, cy: nc.cy }); op(near, prog(t, 6.2, 6.6));
      set(qL, { text: t > 6.6 ? 'Nearest: #5 → use ID 5 for it' : t > 4.9 ? 'Compare distance to each code' : '' });
      idCells.forEach((g, i) => op(g, prog(t, 8 + i * 0.12, 8.4 + i * 0.12)));
      drawArrow(a3, prog(t, 11, 11.5)); op(dec, prog(t, 11.2, 11.7)); drawArrow(a4, prog(t, 11.8, 12.2));
      op(rec, prog(t, 12, 12.8)); op(recL, prog(t, 12.8, 13.4));
      pre.forEach((p, i) => op(p, prog(t, 14 + i * 0.15, 14.4 + i * 0.15)));
      genIds.forEach((g, i) => op(g, prog(t, 14.6 + i * 0.35, 14.9 + i * 0.35)));
      op(more, prog(t, 16.7, 17)); op(g1, prog(t, 14.6, 15.2));
      drawArrow(a5, prog(t, 17, 17.5)); op(g2, prog(t, 17.1, 17.6));
      dec.classList.toggle('is-active', t > 17.2 && t < 18);
      op(spec, prog(t, 13.4, 14));
    };
  },
};

/* A11: seeing is not drawing. Mode chosen in the figure: 'diffusion' | 'discrete' */
export const A11 = {
  duration: 12,
  keys: [
    { t: 0, label: 'One cat picture' },
    { t: 2, label: 'Understanding path: text out' },
    { t: 6, label: 'Generation path: needs an image output' },
  ],
  build(svg, P) {
    const u = P.uid;
    defCat(svg, u + '-cat', 90, 90);
    defCat(svg, u + '-cat2', 80, 80, { noZ: true });
    const root = s('g', {}, svg);
    s('use', { href: `#${u}-cat`, x: 20, y: 150 }, root);
    s('rect', { x: 20, y: 150, width: 90, height: 90, class: 'img-frame' }, root);
    label(root, 20, 262, 'Input image', 'lbl-s');
    // understanding path
    const top = s('g', {}, root);
    label(top, 150, 40, 'Understanding: image → text', 'lbl-b');
    const e1 = moduleBox(top, 150, 56, 110, 56, 'Encoder');
    const l1 = moduleBox(top, 290, 56, 110, 56, 'LLM');
    const o1 = s('g', {}, top);
    s('rect', { x: 430, y: 60, width: 180, height: 48, rx: 10, class: 'bubble bubble-out' }, o1);
    label(o1, 444, 90, '“A sleeping cat”', 'lbl');
    const ua = [arrow(top, 110, 180, 148, 100), arrow(top, 260, 84, 288, 84), arrow(top, 400, 84, 428, 84)];
    // generation path
    const bot = s('g', {}, root);
    label(bot, 150, 214, 'Generation → image', 'lbl-b');
    const modeL = label(bot, 330, 214, '', 'lbl-s lbl-em');
    const diff = s('g', {}, bot);
    const R = rng(11);
    const steps = [0, 1, 2, 3, 4].map((k) => {
      const g = s('g', {}, diff);
      const x = 150 + k * 92;
      const clip = s('clipPath', { id: `${u}-dc${k}` }, svg.querySelector('defs'));
      s('rect', { x, y: 236, width: 80, height: 80 }, clip);
      const img = s('use', { href: `#${u}-cat2`, x, y: 236 }, g);
      img.setAttribute('opacity', (k / 4).toFixed(2));
      const noise = s('g', { 'clip-path': `url(#${u}-dc${k})` }, g);
      for (let i = 0; i < 64; i++) {
        const v = Math.floor(R() * 255);
        s('rect', { x: x + (i % 8) * 10, y: 236 + Math.floor(i / 8) * 10, width: 10, height: 10, fill: `rgb(${v},${(v * 7) % 255},${(v * 13) % 255})`, opacity: (1 - k / 4) * 0.9 }, noise);
      }
      s('rect', { x, y: 236, width: 80, height: 80, class: 'img-frame' }, g);
      label(g, x + 40, 334, k === 0 ? 'Pure noise' : k === 4 ? 'Image' : `Denoise ${k}`, 'lbl-tag', 'middle');
      if (k < 4) arrow(g, x + 82, 276, x + 90, 276);
      return g;
    });
    const disc = s('g', {}, bot);
    const pills = [3, 5, 1, 7, 2].map((v, i) => { const p = idPill(disc, `#${v}`, { w: 40, h: 24 }); tr(p, 150 + i * 46, 264); return p; });
    const dmore = label(disc, 384, 282, '…', 'lbl');
    const dd = moduleBox(disc, 410, 248, 90, 56, 'Decoder');
    const dImg = s('g', {}, disc);
    s('use', { href: `#${u}-cat2`, x: 530, y: 236 }, dImg);
    s('rect', { x: 530, y: 236, width: 80, height: 80, class: 'img-frame' }, dImg);
    const da1 = arrow(disc, 396, 276, 408, 276);
    const da2 = arrow(disc, 500, 276, 528, 276);
    const ga = arrow(bot, 110, 210, 148, 250);
    const note = label(root, 150, 376, 'Sketch: understanding images ≠ having an image output path', 'flag-t');

    const fig = svg.closest('figure');
    P.mode = 'diffusion';
    fig.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
      P.mode = b.dataset.mode;
      fig.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      P.seek(P.t);
    }));

    return (t) => {
      op(e1, prog(t, 2, 2.5)); op(l1, prog(t, 2.6, 3.1));
      drawArrow(ua[0], prog(t, 2.2, 2.7)); drawArrow(ua[1], prog(t, 3, 3.4)); drawArrow(ua[2], prog(t, 3.8, 4.2));
      op(o1, prog(t, 4.2, 4.8));
      const isD = P.mode === 'diffusion';
      op(diff, isD ? 1 : 0); op(disc, isD ? 0 : 1);
      set(modeL, { text: isD ? 'Diffusion: noise → image, step by step' : 'Discrete route: IDs → decoder' });
      drawArrow(ga, prog(t, 6, 6.5));
      steps.forEach((g, k) => op(g, prog(t, 6.6 + k * 0.9, 7.2 + k * 0.9)));
      pills.forEach((p, i) => op(p, prog(t, 6.6 + i * 0.5, 7 + i * 0.5)));
      op(dmore, prog(t, 9, 9.3));
      drawArrow(da1, prog(t, 9.3, 9.7)); op(dd, prog(t, 9.4, 9.9)); drawArrow(da2, prog(t, 10, 10.4));
      op(dImg, prog(t, 10.4, 11));
      op(note, prog(t, 11, 11.6));
    };
  },
};

/* A12: data mixture and how averaging changes contribution */
export const A12 = {
  duration: 12,
  keys: [
    { t: 0, label: 'By sample count: 1 each' },
    { t: 4, label: 'Expanded: input length vs supervised output' },
    { t: 8, label: 'Contribution under two averages' },
  ],
  build(svg) {
    const root = s('g', {}, svg);
    const S = [
      { n: 'Text Q&A', inp: 30, out: 40 },
      { n: 'Image Q&A', inp: 120, out: 20 },
      { n: 'Video Q&A', inp: 380, out: 10 },
    ];
    label(root, 20, 30, 'Three training samples (made-up numbers)', 'lbl-b');
    const box = s('rect', { x: 20, y: 44, width: 600, height: 50, rx: 10, class: 'table-bg' }, root);
    const cards = S.map((x, i) => { const tk = tokBox(root, x.n, { w: 100, h: 30 }); return tk; });
    const cntL = label(root, 380, 74, 'Per sample: 1 share each', 'lbl-s lbl-strong');
    const rows = S.map((x, i) => {
      const y = 132 + i * 52;
      const g = s('g', {}, root);
      label(g, 20, y + 12, x.n.replace(' Q&A', ''), 'lbl-s');
      const ib = s('rect', { x: 100, y: y - 4, width: 0, height: 14, rx: 3, class: 'inbar' }, g);
      const ob = s('rect', { x: 100, y: y + 14, width: 0, height: 14, rx: 3, class: 'outbar' }, g);
      const il = label(g, 0, y + 8, '', 'lbl-tag');
      const ol = label(g, 0, y + 26, '', 'lbl-tag');
      return { g, ib, ob, il, ol, x };
    });
    const leg = label(root, 100, 112, 'Gray: input length (may not count in loss) · Orange: supervised tokens (in loss)', 'lbl-tag');
    const C = s('g', {}, root);
    s('line', { x1: 20, y1: 282, x2: 620, y2: 282, class: 'divider' }, C);
    label(C, 20, 306, 'Share of the total loss (illustrative)', 'lbl-b');
    const kinds = [['Per-sample average', S.map(() => 1 / 3)], ['Per-token average', S.map((x) => x.out / 70)]];
    const stacks = kinds.map(([nm, w], k) => {
      const y = 322 + k * 34;
      label(C, 20, y + 15, nm, 'lbl-s');
      const segs = w.map((_, i) => s('rect', { x: 180, y, width: 0, height: 22, class: `seg seg${i}` }, C));
      const tl = w.map(() => label(C, 0, y + 16, '', 'seg-t', 'middle'));
      return { segs, tl, w };
    });
    return (t) => {
      cards.forEach((c, i) => { const p = prog(t, 0.3 + i * 0.4, 1.3 + i * 0.4); tr(c, lerp(-120, 34 + i * 112, p), 54); op(c, p); });
      op(box, prog(t, 0, 0.5)); op(cntL, prog(t, 2, 2.6));
      op(leg, prog(t, 4, 4.5));
      rows.forEach((r, i) => {
        op(r.g, prog(t, 4 + i * 0.2, 4.5 + i * 0.2));
        const a = prog(t, 4.3 + i * 0.2, 6 + i * 0.2), b = prog(t, 5.6 + i * 0.2, 7 + i * 0.2);
        const iw = r.x.inp * 1.0 * a, ow = r.x.out * 4 * b;
        set(r.ib, { width: iw.toFixed(1) }); set(r.ob, { width: ow.toFixed(1) });
        set(r.il, { x: 104 + iw, text: a > 0.9 ? `input ${r.x.inp * 10} tokens` : '' });
        set(r.ol, { x: 104 + ow, text: b > 0.9 ? `supervised ${r.x.out} tokens` : '' });
      });
      op(C, prog(t, 8, 8.5));
      stacks.forEach((st, k) => {
        const p = prog(t, 8.4 + k * 0.8, 9.6 + k * 0.8);
        let x = 180;
        st.segs.forEach((sg, i) => {
          const w = 440 * st.w[i] * p;
          set(sg, { x: x.toFixed(1), width: w.toFixed(1) });
          set(st.tl[i], { x: x + w / 2, text: p > 0.8 && w > 30 ? `${w > 80 ? ['Text', 'Image', 'Video'][i] + ' ' : ''}${(st.w[i] * 100).toFixed(0)}%` : '' });
          x += w;
        });
      });
    };
  },
};

export const _u = { clamp, lin, idPill };
