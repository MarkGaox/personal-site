// Teaching animations A00–A06. Each build() draws the scene once and returns render(t).
import {
  s, set, op, tr, prog, lin, lerp, clamp, vecBar, idPill, moduleBox, tokBox, label,
  arrow, drawArrow, makePatches, gridLines, lockIcon, rng,
} from './engine.js';
import { defMenu, defCat, defDog, defCar, defScenery, defReceipt } from './art.js';

const typed = (el, str, p) => set(el, { text: str.slice(0, Math.round(str.length * clamp(p))) });
const flag = (parent, x, y, text = 'Teaching example', anchor = 'start') => s('text', { x, y, class: 'flag-t', 'text-anchor': anchor, text }, parent);

/* A00: a menu becomes an answer */
export const A00 = {
  duration: 13,
  keys: [
    { t: 0, label: 'Raw image and question' },
    { t: 3, label: 'Patches → visual features' },
    { t: 7, label: 'Visual vectors and question enter the LM' },
    { t: 10, label: 'Answer comes out token by token' },
  ],
  build(svg, P) {
    const u = P.uid;
    defMenu(svg, u + '-menu', 150, 170);
    const root = s('g', {}, svg);
    label(root, 20, 38, 'Raw image', 'lbl-b');
    const imgG = s('g', { 'data-part': 'img' }, root);
    const menu = s('use', { href: `#${u}-menu`, x: 20, y: 50 }, imgG);
    s('rect', { x: 20, y: 50, width: 150, height: 170, class: 'img-frame' }, imgG);
    const grid = gridLines(imgG, 20, 50, 150, 170, 3, 2, 'grid grid-strong');
    const qG = s('g', { 'data-part': 'img' }, root);
    s('rect', { x: 20, y: 250, width: 150, height: 40, rx: 10, class: 'bubble' }, qG);
    label(qG, 95, 276, 'Cheapest dish?', 'lbl', 'middle');
    label(qG, 20, 310, 'User question', 'lbl-s');

    const note = label(root, 190, 34, 'Patches → visual features (vectors, not OCR’d text)', 'lbl-s');

    const patchLayer = s('g', {}, root);
    const patches = makePatches(svg, patchLayer, u + '-menu', 150, 170, 3, 2, u);
    const stageVecs = s('g', { 'data-part': 'img' }, root);
    const vecs = patches.map((p, i) => {
      const g = vecBar(stageVecs, i + 3, { n: 4, w: 12, h: 22 });
      tr(g, 202, 50 + i * 28);
      return g;
    });

    const enc = moduleBox(root, 240, 70, 110, 76, 'Encoder', 'vision encoder');
    enc.dataset.part = 'enc';
    const proj = moduleBox(root, 370, 70, 110, 76, 'Connector', 'projector');
    proj.dataset.part = 'proj';
    const a1 = arrow(root, 222, 120, 238, 108);
    const a2 = arrow(root, 350, 108, 368, 108);
    const a3 = arrow(root, 425, 146, 330, 192);

    const seqG = s('g', { 'data-part': 'proj' }, root);
    const vis = Array.from({ length: 6 }, (_, i) => {
      const g = vecBar(seqG, 40 + i, { n: 5, w: 12, h: 40, cls: 'vis' });
      return g;
    });
    const qtoks = ['Which', 'is', 'cheapest', '?'];
    const qx = [372, 426, 454, 526];
    const qw = [50, 24, 68, 24];
    const qG2 = s('g', { 'data-part': 'llm' }, root);
    const toks = qtoks.map((q, i) => tokBox(qG2, q, { w: qw[i] }));
    const seqLbl = label(root, 556, 222, 'Sequence', 'lbl-s');

    const llm = moduleBox(root, 240, 262, 380, 56, 'Language model', 'LLM');
    llm.dataset.part = 'llm';
    const a4 = arrow(root, 400, 242, 400, 260);
    const a5 = arrow(root, 430, 318, 430, 334);
    const outG = s('g', { 'data-part': 'out' }, root);
    s('rect', { x: 240, y: 336, width: 380, height: 44, rx: 10, class: 'bubble bubble-out' }, outG);
    label(outG, 254, 364, 'A:', 'lbl-s');
    const outT = label(outG, 300, 365, '', 'lbl-out');
    const cursor = s('rect', { x: 300, y: 348, width: 2, height: 22, class: 'cursor' }, outG);

    P.parts = { root };

    return (t) => {
      op(imgG, prog(t, 0, 1.2));
      op(qG, prog(t, 0.6, 1.8));
      grid.reveal(prog(t, 3, 4.1));
      op(note, prog(t, 4.6, 5.6));
      // patches fly to the staging column, then squash into vectors
      patches.forEach((p, i) => {
        const fly = prog(t, 4.1 + i * 0.12, 5.2 + i * 0.12);
        const sq = prog(t, 5.4, 6.2);
        const x0 = 20 + p.c * p.pw, y0 = 50 + p.r * p.ph;
        const x = lerp(x0, 196, fly), y = lerp(y0, 50 + i * 28, fly);
        const sc = lerp(1, 0.32, fly);
        p.place(x + sq * 8, y, sc * lerp(1, 0.16, sq), sc * lerp(1, 1.2, sq));
        op(p.g, (fly > 0 ? 1 : 0) * (1 - sq));
      });
      vecs.forEach((v) => op(v, prog(t, 5.6, 6.3)));
      drawArrow(a1, prog(t, 6.2, 6.7));
      enc.classList.toggle('is-active', t > 6.4 && t < 7.4);
      drawArrow(a2, prog(t, 6.8, 7.2));
      proj.classList.toggle('is-active', t > 7.0 && t < 8.0);
      drawArrow(a3, prog(t, 7.3, 7.8));
      vis.forEach((v, i) => {
        const p = prog(t, 7.5 + i * 0.08, 8.2 + i * 0.08);
        tr(v, lerp(420, 250 + i * 20, p), lerp(150, 198, p));
        op(v, p);
      });
      toks.forEach((tk, i) => {
        const p = prog(t, 8.0 + i * 0.12, 9.0 + i * 0.12);
        tr(tk, lerp(30 + i * 30, qx[i], p), lerp(256, 206, p));
        op(tk, p);
      });
      op(seqLbl, prog(t, 9.0, 9.6));
      drawArrow(a4, prog(t, 9.3, 9.8));
      llm.classList.toggle('is-active', t > 9.5 && t < 10.8);
      drawArrow(a5, prog(t, 10, 10.3));
      op(outG, prog(t, 9.9, 10.3));
      const str = 'Rice is cheapest, ¥12';
      typed(outT, str, lin(t, 10.3, 12.3));
      const bb = outT.getComputedTextLength ? outT.getComputedTextLength() : 0;
      set(cursor, { x: 302 + bb });
      op(cursor, t > 10.2 && t < 12.6 ? (Math.floor(t * 3) % 2 ? 1 : 0.2) : 0);
      void menu;
    };
  },
};

/* A01: text and image both become vectors in one sequence */
export const A01 = {
  duration: 12,
  keys: [
    { t: 0, label: 'Two kinds of raw input' },
    { t: 1, label: 'Text split into tokens, IDs looked up' },
    { t: 3.5, label: 'Image cut into patches' },
    { t: 5.5, label: 'Both streams become vectors' },
    { t: 8.5, label: 'Merged into one sequence' },
  ],
  build(svg, P) {
    const u = P.uid;
    defCat(svg, u + '-cat', 150, 150);
    const root = s('g', {}, svg);
    label(root, 30, 30, 'Text input', 'lbl-b');
    label(root, 330, 30, 'Image input', 'lbl-b');
    const sentence = label(root, 40, 78, 'cat is sleeping', 'lbl-xl');
    const words = ['cat', 'is', 'sleeping'];
    const ww = [52, 40, 84];
    const wx = [40, 120, 200];
    const toks = words.map((w, i) => tokBox(root, w, { w: ww[i] }));
    const ids = ['#2134', '#887', '#5120'].map((t) => idPill(root, t, { w: 60 }));
    const idNote = label(root, 40, 196, 'Vocabulary IDs (illustrative)', 'lbl-s');
    const emb = moduleBox(root, 30, 244, 250, 34, 'Embedding lookup');
    const tVecs = words.map((_, i) => vecBar(root, 70 + i, { n: 5, w: 14, h: 40 }));

    const img = s('use', { href: `#${u}-cat`, x: 420, y: 40 }, root);
    s('rect', { x: 420, y: 40, width: 150, height: 150, class: 'img-frame' }, root);
    const grid = gridLines(root, 420, 40, 150, 150, 3, 3, 'grid grid-strong');
    const pl = s('g', {}, root);
    const patches = makePatches(svg, pl, u + '-cat', 150, 150, 3, 3, u);
    const venc = moduleBox(root, 330, 244, 300, 34, 'Vision encoder');
    const noId = label(root, 480, 237, 'No vocabulary ID step here', 'lbl-s lbl-em', 'middle');
    const iVecs = patches.map((_, i) => vecBar(root, 90 + i, { n: 5, w: 14, h: 40, cls: 'vis' }));

    const row = s('g', {}, root);
    const rowLbl = label(row, 320, 396, 'One sequence: text vectors (txt) + visual vectors (img)', 'lbl-s', 'middle');
    const tags = Array.from({ length: 12 }, (_, i) => label(row, 0, 0, i < 3 ? 'txt' : 'img', 'lbl-tag', 'middle'));
    const X0 = 70, DX = 44;

    return (t) => {
      op(sentence, 1 - prog(t, 1, 1.6));
      toks.forEach((tk, i) => {
        const p = prog(t, 1 + i * 0.15, 2 + i * 0.15);
        tr(tk, lerp([36, 92, 122][i], wx[i], p), lerp(56, 100, p));
        op(tk, prog(t, 0.8, 1.3));
      });
      ids.forEach((id, i) => { tr(id, wx[i] + (toks[i].w - 60) / 2, 146); op(id, prog(t, 2.2 + i * 0.2, 2.8 + i * 0.2)); });
      op(idNote, prog(t, 2.8, 3.4));
      op(emb, prog(t, 5.2, 5.8));
      op(venc, prog(t, 5.2, 5.8));
      op(img, prog(t, 0, 1));
      grid.reveal(prog(t, 3.5, 4.4));
      patches.forEach((p, i) => {
        const f = prog(t, 4.2 + i * 0.1, 5.2 + i * 0.1);
        const x0 = 420 + p.c * 50, y0 = 40 + p.r * 50;
        p.place(lerp(x0, 344 + i * 32, f), lerp(y0, 196, f), lerp(1, 0.5, f));
        op(p.g, f > 0 ? 1 : 0);
      });
      op(noId, prog(t, 6.6, 7.2));
      // vectors come out below the modules
      tVecs.forEach((v, i) => {
        const e = prog(t, 5.8 + i * 0.15, 6.6 + i * 0.15);
        const m = prog(t, 8.5 + i * 0.05, 10 + i * 0.05);
        const cx = wx[i] + toks[i].w / 2 - 7;
        tr(v, lerp(cx, X0 + i * DX, m), lerp(lerp(280, 290, e), 344, m));
        op(v, e);
      });
      iVecs.forEach((v, i) => {
        const e = prog(t, 6.2 + i * 0.07, 7 + i * 0.07);
        const m = prog(t, 8.7 + i * 0.05, 10.2 + i * 0.05);
        tr(v, lerp(349 + i * 32, X0 + (i + 3) * DX, m), lerp(lerp(280, 290, e), 344, m));
        op(v, e);
      });
      tags.forEach((tg, i) => { set(tg, { x: X0 + i * DX + 7, y: 392 - 0 }); op(tg, 0); });
      tags.forEach((tg, i) => { set(tg, { y: 338 }); op(tg, prog(t, 10, 10.6)); void i; });
      op(rowLbl, prog(t, 10.2, 10.8));
    };
  },
};

/* A02: ViT cuts a 224x224 image into 196 patches */
function patchAt(svg, parent, artId, size, r, c, uid) {
  const defs = svg.querySelector('defs');
  const id = `${uid}-pc-${r}-${c}`;
  const cp = s('clipPath', { id }, defs);
  s('rect', { x: c * size, y: r * size, width: size, height: size }, cp);
  const g = s('g', { class: 'patch' }, parent);
  const inner = s('g', { 'clip-path': `url(#${id})` }, g);
  s('use', { href: '#' + artId }, inner);
  s('rect', { x: c * size, y: r * size, width: size, height: size, class: 'patch-edge patch-edge-hl' }, g);
  return { g, place: (x, y, sx = 1, sy = sx) => tr(g, x - c * size * sx, y - r * size * sy, sx, sy) };
}

export const A02 = {
  duration: 10,
  keys: [
    { t: 0, label: 'A 224×224 image' },
    { t: 1, label: 'Draw a grid of 16×16-pixel patches' },
    { t: 3.5, label: 'Enlarge 4 of the patches' },
    { t: 5.5, label: 'Each patch → vector, plus position' },
    { t: 7, label: 'Patches exchange information' },
  ],
  build(svg, P) {
    const u = P.uid;
    defScenery(svg, u + '-sc', 224, 224);
    const root = s('g', {}, svg);
    label(root, 30, 50, 'Input image 224 × 224', 'lbl-b');
    const img = s('use', { href: `#${u}-sc`, x: 30, y: 70 }, root);
    s('rect', { x: 30, y: 70, width: 224, height: 224, class: 'img-frame' }, root);
    const grid = gridLines(root, 30, 70, 224, 224, 14, 14, 'grid');
    const count = label(root, 30, 324, '14 × 14 = 196 patches', 'lbl-xl2');
    const count2 = label(root, 30, 346, '(4 enlarged; special tokens not counted)', 'lbl-s');
    const picks = [[2, 10], [3, 3], [8, 4], [11, 9]];
    const hl = picks.map(([r, c]) => s('rect', { x: 30 + c * 16, y: 70 + r * 16, width: 16, height: 16, class: 'hl-box' }, root));
    const pl = s('g', {}, root);
    const pts = picks.map(([r, c]) => patchAt(svg, pl, u + '-sc', 16, r, c, u));
    const ys = [52, 124, 196, 268];
    const vecs = picks.map((_, i) => vecBar(root, 200 + i, { n: 6, w: 16, h: 48, cls: 'vis' }));
    const pos = picks.map(([r, c], i) => label(root, 290, ys[i] + 63, `+ position (row ${r + 1}, col ${c + 1})`, 'lbl-tag'));
    const lines = s('g', { class: 'attn' }, root);
    const pairs = [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3]];
    const arcs = pairs.map(([a, b]) => {
      const y1 = ys[a] + 24, y2 = ys[b] + 24;
      const bend = 40 + Math.abs(b - a) * 22;
      return s('path', { d: `M404 ${y1} C ${404 + bend} ${y1}, ${404 + bend} ${y2}, 404 ${y2}`, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, lines);
    });
    const attnLbl = label(root, 300, 372, 'Attention: patches share info (sketch lines)', 'lbl-s lbl-em');
    const arrowsG = picks.map((_, i) => arrow(root, 344, ys[i] + 24, 372, ys[i] + 24));

    return (t) => {
      op(img, prog(t, 0, 0.8));
      grid.reveal(prog(t, 1, 3.3));
      op(count, prog(t, 3, 3.6));
      op(count2, prog(t, 3.2, 3.8));
      hl.forEach((h, i) => op(h, prog(t, 3.5 + i * 0.1, 3.9 + i * 0.1)));
      pts.forEach((p, i) => {
        const [r, c] = picks[i];
        const f = prog(t, 3.7 + i * 0.15, 4.9 + i * 0.15);
        const sq = prog(t, 5.6 + i * 0.1, 6.5 + i * 0.1);
        const x = lerp(30 + c * 16, 290, f), y = lerp(70 + r * 16, ys[i], f);
        const sc = lerp(1, 3, f);
        p.place(x, y, sc, sc);
        op(p.g, f > 0 ? 1 : 0);
        void sq;
      });
      arrowsG.forEach((a, i) => drawArrow(a, prog(t, 5.6 + i * 0.1, 6.1 + i * 0.1)));
      vecs.forEach((v, i) => {
        const e = prog(t, 5.9 + i * 0.1, 6.6 + i * 0.1);
        tr(v, lerp(366, 384, e), ys[i], lerp(0.2, 1, e), 1);
        op(v, e);
      });
      pos.forEach((p, i) => op(p, prog(t, 6.4 + i * 0.1, 6.9 + i * 0.1)));
      arcs.forEach((a, i) => { a.setAttribute('stroke-dashoffset', (1 - prog(t, 7 + i * 0.25, 7.8 + i * 0.25)).toFixed(3)); });
      op(attnLbl, prog(t, 7.2, 7.8));
    };
  },
};

/* A03: CLIP similarity table */
export const A03 = {
  duration: 15,
  keys: [
    { t: 0, label: 'A batch of images and captions' },
    { t: 2, label: 'Each encoder encodes its side' },
    { t: 4, label: 'Similarity, cell by cell' },
    { t: 7, label: 'The diagonal holds the true pairs' },
    { t: 8, label: 'Training: pair scores rise (illustrative)' },
    { t: 11, label: 'New image vs. candidate captions' },
  ],
  build(svg, P) {
    const u = P.uid;
    defCat(svg, u + '-cat', 54, 54, { noZ: true });
    defDog(svg, u + '-dog', 54, 54);
    defCar(svg, u + '-car', 54, 54);
    defCat(svg, u + '-cat2', 80, 80, { fur: '#9a9a9a', bg: '#f4eee6', noZ: true });
    const root = s('g', {}, svg);
    const X0 = 196, Y0 = 120, CW = 70, CH = 60;
    const caps = ['a cat', 'a dog', 'a car'];
    const imgs = ['cat', 'dog', 'car'].map((k, i) => {
      const g = s('g', {}, root);
      s('use', { href: `#${u}-${k}`, x: 16, y: Y0 + i * CH + 3 }, g);
      s('rect', { x: 16, y: Y0 + i * CH + 3, width: 54, height: 54, class: 'img-frame' }, g);
      return g;
    });
    const ienc = moduleBox(root, 82, Y0, 72, 180, 'Image', 'encoder');
    const iv = imgs.map((_, i) => { const v = vecBar(root, 300 + i, { n: 4, w: 12, h: 26 }); tr(v, 166, Y0 + i * CH + 17); return v; });
    const capG = caps.map((c, i) => { const tk = tokBox(root, c, { w: 64, h: 26 }); tr(tk, X0 + i * CW + 3, 18); return tk; });
    const tenc = moduleBox(root, X0, 52, CW * 3, 30, 'Text encoder');
    const tv = caps.map((_, i) => { const v = vecBar(root, 310 + i, { n: 4, w: 26, h: 12 }); tr(v, X0 + i * CW + 22, 92); return v; });

    const init = [[0.32, 0.28, 0.20], [0.27, 0.30, 0.22], [0.18, 0.21, 0.29]];
    const fin = [[0.88, 0.12, 0.05], [0.15, 0.85, 0.08], [0.04, 0.09, 0.90]];
    const cells = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const g = s('g', {}, root);
      const rect = s('rect', { x: X0 + c * CW + 2, y: Y0 + r * CH + 2, width: CW - 4, height: CH - 4, rx: 6, class: 'cell' }, g);
      const txt = s('text', { x: X0 + c * CW + CW / 2, y: Y0 + r * CH + CH / 2 + 6, 'text-anchor': 'middle', class: 'cell-t' }, g);
      const ring = r === c ? s('rect', { x: X0 + c * CW + 2, y: Y0 + r * CH + 2, width: CW - 4, height: CH - 4, rx: 6, class: 'pair-ring' }, g) : null;
      const tag = r === c ? s('text', { x: X0 + c * CW + CW / 2, y: Y0 + r * CH + 16, 'text-anchor': 'middle', class: 'pair-tag', text: 'pair' }, g) : null;
      cells.push({ g, rect, txt, ring, tag, r, c });
    }
    label(root, 16, 330, 'Illustrative scores: image–text vector similarity', 'lbl-s');
    const trainLbl = s('g', {}, root);
    label(trainLbl, 16, 352, 'Training (illustrative): diagonal ↑, others ↓', 'lbl-s lbl-em');
    label(trainLbl, 16, 372, 'Every row (image→text) and column (text→image) competes', 'lbl-s lbl-em');

    const R = s('g', {}, root);
    label(R, 440, 108, 'Zero-shot classification', 'lbl-s lbl-strong');
    s('use', { href: `#${u}-cat2`, x: 440, y: 118 }, R);
    s('rect', { x: 440, y: 118, width: 80, height: 80, class: 'img-frame' }, R);
    const prompts = ['cat photo', 'dog photo', 'car photo'];
    const zs = [0.81, 0.14, 0.05];
    const bars = prompts.map((pmt, i) => {
      const y = 228 + i * 36;
      label(R, 440, y + 4, pmt, 'lbl-s');
      s('rect', { x: 516, y: y - 10, width: 80, height: 16, rx: 4, class: 'bar-bg' }, R);
      const b = s('rect', { x: 516, y: y - 10, width: 0, height: 16, rx: 4, class: i === 0 ? 'bar-fg bar-win' : 'bar-fg' }, R);
      const v = s('text', { x: 600, y: y + 4, class: 'lbl-s' }, R);
      return { b, v };
    });
    const best = s('g', {}, R);
    label(best, 440, 344, 'Top: cat photo', 'lbl-s lbl-em');
    label(best, 440, 364, 'Matches; doesn’t explain', 'lbl-s lbl-em');

    return (t) => {
      imgs.forEach((g, i) => op(g, prog(t, i * 0.2, 0.8 + i * 0.2)));
      capG.forEach((g, i) => op(g, prog(t, 0.4 + i * 0.2, 1.2 + i * 0.2)));
      op(ienc, prog(t, 2, 2.6)); op(tenc, prog(t, 2, 2.6));
      iv.forEach((v, i) => op(v, prog(t, 2.6 + i * 0.2, 3.2 + i * 0.2)));
      tv.forEach((v, i) => op(v, prog(t, 2.8 + i * 0.2, 3.4 + i * 0.2)));
      const tp = prog(t, 8, 11);
      cells.forEach((cl, k) => {
        const appear = prog(t, 4 + k * 0.3, 4.4 + k * 0.3);
        const v = lerp(init[cl.r][cl.c], fin[cl.r][cl.c], tp);
        op(cl.g, appear);
        cl.rect.style.fill = `color-mix(in srgb, var(--mm-vec) ${Math.round(v * 85)}%, var(--mm-surface))`;
        set(cl.txt, { text: v.toFixed(2) });
        cl.txt.classList.toggle('cell-t-inv', v > 0.55);
        if (cl.ring) { op(cl.ring, prog(t, 7, 7.6)); op(cl.tag, prog(t, 7, 7.6)); }
      });
      op(trainLbl, prog(t, 8, 8.6));
      op(R, prog(t, 11, 11.6));
      bars.forEach((b, i) => {
        const p = prog(t, 11.8 + i * 0.2, 13 + i * 0.2);
        set(b.b, { width: (80 * zs[i] * p).toFixed(1) });
        set(b.v, { text: p > 0.01 ? (zs[i] * p).toFixed(2) : '' });
      });
      op(best, prog(t, 13.4, 14));
    };
  },
};

/* A04: softmax competition vs. independent sigmoid */
export const A04 = {
  duration: 12,
  keys: [
    { t: 0, label: 'One set of fixed scores' },
    { t: 2, label: 'Two ways to compute' },
    { t: 5, label: 'Change just one score' },
    { t: 8.5, label: 'Compare which values move' },
  ],
  build(svg) {
    const root = s('g', {}, svg);
    const base = [2.0, 0.5, -0.5, -1.0];
    const names = ['Img–txt₁ (+)', 'Img–txt₂', 'Img–txt₃', 'Img–txt₄'];
    s('line', { x1: 320, y1: 20, x2: 320, y2: 300, class: 'divider' }, root);
    label(root, 20, 34, 'CLIP: one softmax per row', 'lbl-b');
    label(root, 340, 34, 'SigLIP: a sigmoid per pair', 'lbl-b');
    const chipsL = base.map((_, i) => { const g = s('g', {}, root); s('rect', { x: 20 + i * 74, y: 56, width: 68, height: 44, rx: 8, class: 'chip' }, g); const n = label(g, 54 + i * 74, 74, `s${i + 1}`, 'lbl-s', 'middle'); const v = label(g, 54 + i * 74, 93, '', 'lbl-num', 'middle'); return { g, v, n }; });
    const funnel = s('path', { d: 'M20 108 L310 108 L250 150 L80 150 Z', class: 'funnel' }, root);
    label(root, 165, 136, 'softmax: normalized in group', 'lbl-s', 'middle');
    const segs = base.map((_, i) => s('rect', { x: 20, y: 170, width: 10, height: 36, class: `seg seg${i}` }, root));
    const segT = base.map(() => label(root, 0, 230, '', 'lbl-s', 'middle'));
    const segN = base.map(() => label(root, 0, 194, '', 'seg-t', 'middle'));
    const sumL = label(root, 20, 282, '', 'lbl-s');
    const chgL = base.map((_, i) => label(root, 0, 250, '', 'lbl-chg', 'middle'));

    const rows = base.map((_, i) => {
      const y = 60 + i * 62;
      const g = s('g', {}, root);
      s('rect', { x: 340, y, width: 96, height: 40, rx: 8, class: 'chip' }, g);
      label(g, 388, y + 17, names[i], 'lbl-tag', 'middle');
      const v = label(g, 388, y + 34, '', 'lbl-num', 'middle');
      s('rect', { x: 446, y: y + 6, width: 30, height: 28, rx: 14, class: 'gate' }, g);
      label(g, 461, y + 25, 'σ', 'lbl', 'middle');
      s('rect', { x: 486, y: y + 12, width: 110, height: 16, rx: 4, class: 'bar-bg' }, g);
      const b = s('rect', { x: 486, y: y + 12, width: 0, height: 16, rx: 4, class: 'bar-fg' }, g);
      const o = label(g, 600, y + 25, '', 'lbl-s');
      const c = label(g, 486, y + 46, '', 'lbl-chg');
      return { g, v, b, o, c };
    });
    const note = label(root, 20, 340, 'Fixed scores only; in training, one shared update can move many scores.', 'lbl-s');
    const note2 = label(root, 20, 362, 'A sigmoid value maps the score; it is not guaranteed to equal real accuracy.', 'lbl-s');
    const sig = (x) => 1 / (1 + Math.exp(-x));

    return (t) => {
      const sc = base.slice();
      const m = prog(t, 5, 8);
      sc[1] = lerp(0.5, 2.5, m);
      const ex = sc.map(Math.exp); const Z = ex.reduce((a, b) => a + b, 0);
      const pr = ex.map((e) => e / Z);
      const ex0 = base.map(Math.exp); const Z0 = ex0.reduce((a, b) => a + b, 0);
      const pr0 = ex0.map((e) => e / Z0);
      chipsL.forEach((c, i) => { set(c.v, { text: sc[i].toFixed(1) }); op(c.g, prog(t, 0, 1)); c.g.classList.toggle('is-edit', i === 1 && t > 4.8); });
      op(funnel, prog(t, 1.5, 2.2));
      const grow = prog(t, 2, 4.2);
      let x = 20;
      segs.forEach((sg, i) => {
        const w = 290 * pr[i] * grow;
        set(sg, { x: x.toFixed(1), width: Math.max(0, w).toFixed(1) });
        set(segT[i], { x: (x + w / 2).toFixed(1), text: grow > 0.6 && w > 26 ? (pr[i] * 100).toFixed(0) + '%' : '' });
        set(segN[i], { x: (x + w / 2).toFixed(1), text: grow > 0.6 && w > 22 ? `p${i + 1}` : '' });
        const changed = Math.abs(pr[i] - pr0[i]) > 0.005;
        set(chgL[i], { x: (x + w / 2).toFixed(1), text: m > 0.05 && changed && w > 18 ? 'Δ' : '' });
        x += w;
      });
      set(sumL, { text: grow > 0.9 ? `Σp = ${pr.reduce((a, b) => a + b, 0).toFixed(3)}; change s2, others move too` : '' });
      rows.forEach((r, i) => {
        op(r.g, prog(t, 0.3 + i * 0.15, 1.2 + i * 0.15));
        r.g.classList.toggle('is-edit', i === 1 && t > 4.8);
        set(r.v, { text: sc[i].toFixed(1) });
        const sv = sig(sc[i]);
        const g2 = prog(t, 2.4, 4.4);
        set(r.b, { width: (110 * sv * g2).toFixed(1) });
        set(r.o, { text: g2 > 0.5 ? sv.toFixed(3) : '' });
        set(r.c, { text: m > 0.05 ? (i === 1 ? 'changed' : 'unchanged') : '' });
        r.c.classList.toggle('lbl-same', i !== 1);
      });
      op(note, prog(t, 8.5, 9.2));
      op(note2, prog(t, 9, 9.7));
    };
  },
};

/* A05: LLaVA training stages */
export const A05 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Forward path through three modules' },
    { t: 3, label: 'Stage 1: train only the connector' },
    { t: 7, label: 'Stage 2: train connector and LM' },
    { t: 11, label: 'Inference: no training updates' },
  ],
  build(svg, P) {
    const u = P.uid;
    defCat(svg, u + '-cat', 100, 100);
    const root = s('g', {}, svg);
    const banner = label(root, 320, 26, '', 'lbl-b', 'middle');
    s('use', { href: `#${u}-cat`, x: 20, y: 70 }, root);
    s('rect', { x: 20, y: 70, width: 100, height: 100, class: 'img-frame' }, root);
    const mods = [
      moduleBox(root, 140, 70, 120, 92, 'Encoder', 'CLIP ViT'),
      moduleBox(root, 280, 70, 120, 92, 'Connector', 'linear proj.'),
      moduleBox(root, 420, 70, 200, 92, 'Language model', 'LLM'),
    ];
    mods.forEach((m) => {
      set(m.label, { y: 56 }); set(m.sub, { y: 74 });
      m.lock = lockIcon(m); tr(m.lock, 10, 12);
      m.st = label(m, 32, 30, '', 'lbl-s');
      m.cells = Array.from({ length: 6 }, (_, i) => s('rect', { x: m.w - 10 - (6 - i) * 11, y: m.h - 13, width: 9, height: 9, rx: 2, class: 'wcell' }, m));
    });
    const a1 = arrow(root, 120, 116, 138, 116);
    const a2 = arrow(root, 260, 116, 278, 116);
    const a3 = arrow(root, 400, 116, 418, 116);
    const q = tokBox(root, 'What is the cat doing?', { w: 200, h: 28 }); tr(q, 420, 180);
    const a4 = arrow(root, 520, 180, 520, 164);
    const grad1 = s('path', { d: 'M500 70 Q 420 30 345 68', class: 'grad', pathLength: 1 }, root);
    const grad1h = s('path', { d: 'M0 0 L-9 -5 L-9 5 Z', class: 'grad-head', transform: 'translate(345 68) rotate(135)' }, root);
    const gradL = label(root, 420, 52, 'gradient ←', 'lbl-s lbl-grad', 'middle');

    // stage table
    const T = s('g', {}, root);
    const cols = ['Stage 1', 'Stage 2', 'Inference'];
    const rowsN = ['Encoder', 'Connector', 'LLM'];
    const table = [['Frozen', 'Frozen', 'No update'], ['Training', 'Training', 'No update'], ['Frozen', 'Training', 'No update']];
    s('rect', { x: 20, y: 222, width: 380, height: 150, rx: 10, class: 'table-bg' }, T);
    cols.forEach((c, j) => label(T, 160 + j * 90, 246, c, 'lbl-s lbl-strong', 'middle'));
    const cellsT = [];
    rowsN.forEach((r, i) => {
      label(T, 34, 282 + i * 32, r, 'lbl-s');
      cols.forEach((_, j) => {
        const v = table[i][j];
        const tt = label(T, 160 + j * 90, 282 + i * 32, (v === 'Frozen' ? '🔒 ' : v === 'Training' ? '↻ ' : '· ') + v, 'lbl-s ' + (v === 'Training' ? 'lbl-grad' : ''), 'middle');
        cellsT.push({ tt, j });
      });
    });
    const QA = s('g', {}, root);
    s('rect', { x: 414, y: 222, width: 212, height: 150, rx: 10, class: 'bubble bubble-out' }, QA);
    label(QA, 428, 248, 'Q: What is the cat doing?', 'lbl-s');
    const ans = label(QA, 428, 282, '', 'lbl-ans');
    flag(QA, 428, 356, 'Preset, not live inference');

    const stageAt = (t) => (t < 3 ? -1 : t < 7 ? 0 : t < 11 ? 1 : 2);
    return (t) => {
      const st = stageAt(t);
      set(banner, { text: ['Forward path: image → encoder → connector → language model', 'Stage 1: feature-alignment pretraining', 'Stage 2: end-to-end instruction tuning', 'Inference: forward pass only'][st + 1] });
      drawArrow(a1, prog(t, 0.3, 0.9)); drawArrow(a2, prog(t, 0.9, 1.5)); drawArrow(a3, prog(t, 1.5, 2.1));
      op(q, prog(t, 2, 2.6)); drawArrow(a4, prog(t, 2.4, 2.9));
      mods.forEach((m, i) => {
        const v = st < 0 ? '' : table[i][st];
        set(m.st, { text: v });
        op(m.lock, v === 'Frozen' ? 1 : 0);
        const upd = v === 'Training';
        m.classList.toggle('is-train', upd);
        m.cells.forEach((c, k) => {
          const w = upd ? 0.5 + 0.5 * Math.sin(t * 5 + k * 1.3 + i) : 0.35;
          c.style.opacity = upd ? (0.35 + 0.65 * w).toFixed(2) : '0.35';
        });
      });
      const gradOn = st === 0 || st === 1;
      const gp = st === 0 ? prog(t, 3.3, 4.3) : st === 1 ? prog(t, 7.3, 8.3) : 0;
      grad1.setAttribute('stroke-dasharray', '1 1');
      grad1.setAttribute('stroke-dashoffset', (1 - gp).toFixed(3));
      op(grad1, gradOn ? 1 : 0); op(grad1h, gradOn && gp > 0.95 ? 1 : 0); op(gradL, gradOn ? gp : 0);
      cellsT.forEach(({ tt, j }) => op(tt, prog(t, [6.2, 10.2, 13.5][j], [6.8, 10.8, 14][j])));
      op(QA, prog(t, 11.4, 12));
      typed(ans, 'A: Asleep on a cushion.', lin(t, 12.2, 13.8));
    };
  },
};

/* A06: OneVision keeps detail with crops, then pools under a budget */
export const A06 = {
  duration: 15,
  keys: [
    { t: 0, label: 'Shrink the whole receipt' },
    { t: 4, label: 'Overview + local crops' },
    { t: 7, label: 'Each image becomes visual tokens' },
    { t: 9.5, label: 'Over budget' },
    { t: 11.5, label: 'Pool the feature grid to fit' },
  ],
  build(svg, P) {
    const u = P.uid;
    defReceipt(svg, u + '-rc', 120, 260);
    const defs = svg.querySelector('defs');
    const f = s('filter', { id: u + '-blur', x: '-10%', y: '-10%', width: '120%', height: '120%' }, defs);
    const blurNode = s('feGaussianBlur', { stdDeviation: 0 }, f);
    const root = s('g', {}, svg);
    label(root, 20, 30, 'Receipt', 'lbl-b');
    s('use', { href: `#${u}-rc`, x: 20, y: 44 }, root);
    // overview: shrink to a small square
    const ov = s('g', {}, root);
    s('rect', { x: 166, y: 40, width: 74, height: 74, class: 'img-frame thumb-bg' }, ov);
    const small = s('g', { filter: `url(#${u}-blur)` }, ov);
    const smallUse = s('use', { href: `#${u}-rc` }, small);
    tr(smallUse, 186, 42, 0.28);
    const ovL = label(root, 166, 132, 'Shrunk whole', 'lbl-s');
    const ovL2 = label(root, 166, 150, 'Blurry total', 'lbl-s lbl-em');
    const aOv = arrow(root, 142, 80, 162, 78);
    // crops
    const pl = s('g', {}, root);
    const crops = makePatches(svg, pl, u + '-rc', 120, 260, 4, 1, u);
    const cropL = label(root, 262, 92, 'Crops: details clear', 'lbl-s lbl-em');
    const cropY = (i) => 102 + i * 58;
    // token grids
    const grids = Array.from({ length: 5 }, (_, gi) => {
      const g = s('g', {}, root);
      const cells = [];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
        cells.push({ r, c, el: s('rect', { width: 7, height: 7, rx: 1.5, class: 'tokcell' }, g) });
      }
      return { g, cells, y: gi === 0 ? 46 : cropY(gi - 1) + 4, x: 430 };
    });
    const gl = label(root, 430, 30, 'Visual tokens (toy units)', 'lbl-s');
    const ga = grids.map((gr, i) => arrow(root, i === 0 ? 244 : 384, gr.y + 24, 424, gr.y + 24));
    const cnt = grids.map((gr) => label(root, 492, gr.y + 29, '', 'lbl-s'));
    // budget bar
    const B = s('g', {}, root);
    label(B, 20, 352, 'Total', 'lbl-s');
    s('rect', { x: 80, y: 340, width: 540, height: 18, rx: 4, class: 'bar-bg' }, B);
    const fill = s('rect', { x: 80, y: 340, width: 0, height: 18, rx: 4, class: 'bar-fg' }, B);
    const cap = s('line', { x1: 80 + 360, y1: 332, x2: 80 + 360, y2: 366, class: 'cap-line' }, B);
    label(B, 440, 384, 'Budget cap 120 (illustrative)', 'lbl-s', 'middle');
    const tot = label(B, 80, 384, '', 'lbl-s lbl-strong');
    const poolL = label(root, 520, 30, '', 'lbl-s lbl-grad');
    return (t) => {
      blurNode.setAttribute('stdDeviation', (2.2 * prog(t, 1, 3)).toFixed(2));
      drawArrow(aOv, prog(t, 0.6, 1.2));
      op(ov, prog(t, 0.8, 1.4)); op(ovL, prog(t, 1.2, 1.8)); op(ovL2, prog(t, 2.6, 3.2));
      crops.forEach((c, i) => {
        const fl = prog(t, 4 + i * 0.2, 5.2 + i * 0.2);
        c.place(lerp(20, 262, fl), lerp(44 + i * 65, cropY(i), fl), lerp(1, 0.8, fl), lerp(1, 0.8, fl));
        op(c.g, fl > 0 ? 1 : 0);
      });
      op(cropL, prog(t, 5.6, 6.2));
      op(gl, prog(t, 7, 7.5));
      const pool = prog(t, 11.5, 13.2);
      set(poolL, { text: '' });
      grids.forEach((gr, gi) => {
        const e = prog(t, 7.2 + gi * 0.25, 7.9 + gi * 0.25);
        drawArrow(ga[gi], prog(t, 7 + gi * 0.25, 7.5 + gi * 0.25));
        op(gr.g, e);
        gr.cells.forEach(({ r, c, el }) => {
          const keep = r % 2 === 0 && c % 2 === 0;
          const x0 = gr.x + c * 8, y0 = gr.y + r * 8;
          const x1 = gr.x + Math.floor(c / 2) * 16 + 4, y1 = gr.y + Math.floor(r / 2) * 16 + 4;
          const sz = lerp(7, 15, pool);
          set(el, { x: lerp(x0, x1 - 4, pool).toFixed(1), y: lerp(y0, y1 - 4, pool).toFixed(1), width: keep ? sz.toFixed(1) : 7, height: keep ? sz.toFixed(1) : 7 });
          el.setAttribute('opacity', keep ? 1 : (1 - pool).toFixed(2));
        });
        set(cnt[gi], { text: e > 0.5 ? (pool > 0.5 ? '2×2 pool → 3×3 = 9' : '6×6 = 36') : '' });
      });
      const units = Math.round(lerp(0, 180, prog(t, 9.5, 11)) * (1 - pool) + 45 * pool * (t > 11.5 ? 1 : 0));
      const shown = t < 11.5 ? Math.round(180 * prog(t, 9.5, 11)) : Math.round(lerp(180, 45, pool));
      void units;
      set(fill, { width: (shown * 3).toFixed(1) });
      fill.classList.toggle('bar-over', shown > 120);
      set(tot, { text: t > 9.5 ? `${shown} units${shown > 120 ? ' (over budget)' : ' (within budget)'}` : '' });
      op(B, prog(t, 9.3, 9.8));
      op(cap, 1);
    };
  },
};

export const _unused = { idPill, rng };
