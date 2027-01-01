// Hands-on labs I00–I13, quizzes, glossary search and table of contents.
import { s, set, vecValues, vecColor, clamp, NS } from './engine.js';
import { RECEIPT_LINES, RECEIPT_TOTAL, defCat, defScenery, defCups } from './art.js';

/** Draw one of the art symbols straight into a <g> inside an inline svg */
function drawArt(svg, target, def, id, ...size) {
  if (!svg.querySelector('defs')) s('defs', {}, svg);
  const g = def(svg, id, ...size);
  target.appendChild(g);
  g.id = '';
  return g;
}
/** Serialize an art symbol into a data: URL (used as a CSS background) */
function artURL(def, w, h, ...rest) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('xmlns', NS);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s('defs', {}, svg);
  const g = def(svg, 'a', w, h, ...rest);
  svg.appendChild(g);
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}")`;
}

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const fmt = (x, d = 3) => Number(x).toFixed(d);

function segmented(root, onChange) {
  const btns = $$('button[data-v]', root);
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    onChange(b.dataset.v, b);
  }));
  const cur = btns.find((b) => b.getAttribute('aria-pressed') === 'true') || btns[0];
  if (cur) { cur.setAttribute('aria-pressed', 'true'); onChange(cur.dataset.v, cur); }
}

function vecHTML(seed, n = 6) {
  const v = vecValues(seed, n);
  return `<span class="vecrow" aria-hidden="true">${v.map((x) => `<i style="background:${vecColor(x)}"></i>`).join('')}</span><code>[${v.map((x) => x.toFixed(2)).join(', ')}]</code>`;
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
      const why = b.dataset.why ? `<p>${b.dataset.why}</p>` : '';
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ Correct.' : '✗ Not quite.'}</p>${why}<p><strong>Answer and why:</strong> ${q.dataset.explain}</p>`;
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
  // remember where the reader jumped from
  let from = null;
  $$('a.term').forEach((a) => a.addEventListener('click', () => {
    from = a;
    const id = a.getAttribute('href').slice(1);
    const row = document.getElementById(id);
    if (!row) return;
    if (input && row.hidden) { input.value = ''; input.dispatchEvent(new Event('input')); }
    $$('.term-back').forEach((x) => x.remove());
    const back = h('<button type="button" class="term-back">↩ Back to the text</button>');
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
  if (!('IntersectionObserver' in window) || !targets.length) return;
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) {
        const id = e.target.id;
        links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + id));
      }
    });
    const on = $('.kb-toc a[aria-current]');
    if (on) $('.kb-toc').scrollTop = on.offsetTop - window.innerHeight / 3;
  }, { rootMargin: '-15% 0px -75% 0px' });
  targets.forEach((t) => io.observe(t));
  const d = $('.kb-toc-d');
  const mq = window.matchMedia('(min-width: 1320px)');
  const sync = () => { if (d) d.open = mq.matches; };
  sync();
  if (mq.addEventListener) mq.addEventListener('change', sync);
}

/* ---------- I00: opening flow step picker ---------- */
const I00_STEPS = {
  img: { name: 'Raw image', in: 'A photo of a menu (a grid of pixels) + the user’s question “Which is the cheapest?”', out: 'Pixel regions cut into small patches, with no “meaning” yet.' },
  enc: { name: 'Vision encoder', in: 'The pixels of the patches', out: 'A continuous vector (visual feature) per patch. It does not recognize text first and pass that on.' },
  proj: { name: 'Connector', in: 'The vectors output by the vision encoder', out: 'Visual vectors shaped to fit the language model’s input space, lined up in the same sequence as the text token vectors.' },
  llm: { name: 'Language model', in: 'Visual vectors + the text tokens of the question', out: 'Predicts the next text token, one at a time.' },
  out: { name: 'Text answer', in: 'The tokens the language model predicted one by one', out: '“Rice is the cheapest, ¥12.”' },
};
export function initI00(players) {
  const box = $('#I00');
  if (!box) return;
  const panel = $('.i00-panel', box);
  const fig = $('#A00');
  const player = players.find((p) => p.fig === fig);
  segmented($('.seg-ctl', box), (v) => {
    const d = I00_STEPS[v];
    panel.innerHTML = `<p><strong>${d.name}</strong></p><dl><dt>Input</dt><dd>${d.in}</dd><dt>Output</dt><dd>${d.out}</dd></dl>`;
    if (!fig) return;
    if (!box.dataset.touched) { box.dataset.touched = '1'; return; } // initial render: no highlight
    $$('[data-part]', fig).forEach((g) => {
      g.classList.toggle('is-hl', g.dataset.part === v);
      g.classList.toggle('is-dim', g.dataset.part !== v);
    });
    // show the complete flow so the highlighted step is visible
    if (player && !player.playing && player.t < player.duration - 0.01) player.seek(player.duration);
  });
}

/* ---------- I01 ---------- */
export function initI01() {
  const box = $('#I01'); if (!box) return;
  const panel = $('.i01-panel', box);
  const grid = $('.i01-grid', box);
  const show = (kind, i) => {
    $$('[data-i01]', box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.i01 === `${kind}${i}`)));
    if (kind === 't') {
      const toks = [['cat', 2134], ['is', 887], ['sleeping', 5120]][i];
      panel.innerHTML = `<p><strong>Text token “${toks[0]}”</strong></p>
        <ol class="flow"><li>Tokenization gives a token</li><li>Vocabulary lookup gives ID <code class="id">#${toks[1]}</code> (illustrative ID)</li><li>The ID looks up a row of the embedding table, a vector: ${vecHTML(70 + i)}</li></ol>`;
    } else {
      const r = Math.floor(i / 3), c = i % 3;
      panel.innerHTML = `<p><strong>Image patch (row ${r + 1}, column ${c + 1})</strong></p>
        <ol class="flow"><li>This block of pixels is cut out of the image</li><li>There is no vocabulary-ID lookup step</li><li>The vision network computes a continuous vector directly: ${vecHTML(90 + i)}</li></ol>`;
    }
  };
  $$('[data-i01]', box).forEach((b) => b.addEventListener('click', () => show(b.dataset.i01[0], +b.dataset.i01.slice(1))));
  segmented($('.seg-ctl', box), (v) => {
    grid.classList.toggle('show-model', v === 'model');
    $('.i01-mode-note', box).textContent = v === 'model'
      ? 'Model input: each patch has become a list of numbers (color bars show values, teaching example). The picture itself no longer appears directly.'
      : 'Raw input: the cat picture as a person sees it, cut into 3×3 patches.';
  });
  grid.style.setProperty('--art', artURL(defCat, 150, 150));
  // build vector overlays for model view
  $$('.i01-cell', box).forEach((cell, i) => {
    cell.insertAdjacentHTML('beforeend', `<span class="i01-vec" aria-hidden="true">${vecValues(90 + i, 6).map((x) => `<i style="background:${vecColor(x)}"></i>`).join('')}</span>`);
  });
  show('t', 0);
}

/* ---------- I02 ---------- */
export function initI02() {
  const box = $('#I02'); if (!box) return;
  const svg = $('svg', box);
  const g = $('.i02-grid', svg);
  const out = $('.i02-out', box);
  drawArt(svg, $('.i02-art', svg), defScenery, 'i02-sc', 224, 224);
  segmented($('.seg-ctl', box), (v) => {
    const p = +v; const n = 224 / p;
    g.innerHTML = '';
    for (let i = 1; i < n; i++) {
      s('line', { x1: i * p, y1: 0, x2: i * p, y2: 224 }, g);
      s('line', { x1: 0, y1: i * p, x2: 224, y2: i * p }, g);
    }
    out.innerHTML = `Patch size <strong>${p}</strong>: 224 ÷ ${p} = <strong>${n}</strong> patches per side, ${n} × ${n} = <strong>${n * n}</strong> patches in total. The image is still 224×224.`;
  });
}

/* ---------- I03 ---------- */
export function initI03() {
  const box = $('#I03'); if (!box) return;
  // fixed similarity scores (cosine-like), same as the table shown
  const S = [[0.31, 0.12, 0.05], [0.10, 0.29, 0.08], [0.04, 0.09, 0.33]];
  const imgs = ['Cat pic', 'Dog pic', 'Car pic'], caps = ['“a cat”', '“a dog”', '“a car”'];
  const table = $('.i03-table', box);
  const bars = $('.i03-bars', box);
  const slider = $('input[type=range]', box);
  const tv = $('.i03-tau', box);
  let mode = 'row', idx = 0;
  table.innerHTML = `<thead><tr><th scope="col"><span class="sr-only">Image</span></th>${caps.map((c, j) => `<th scope="col"><button type="button" data-col="${j}">${c}</button></th>`).join('')}</tr></thead>
    <tbody>${S.map((row, i) => `<tr><th scope="row"><button type="button" data-row="${i}">${imgs[i]}</button></th>${row.map((v, j) => `<td data-r="${i}" data-c="${j}">${v.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  const tau = () => Math.pow(10, parseFloat(slider.value));
  const draw = () => {
    const T = tau();
    tv.textContent = T.toFixed(3);
    slider.setAttribute('aria-valuetext', `Temperature ${T.toFixed(3)}`);
    const vals = mode === 'row' ? S[idx] : S.map((r) => r[idx]);
    const names = mode === 'row' ? caps : imgs;
    const ex = vals.map((v) => Math.exp(v / T));
    const Z = ex.reduce((a, b) => a + b, 0);
    const p = ex.map((e) => e / Z);
    const sum = p.reduce((a, b) => a + b, 0);
    $$('td', table).forEach((td) => td.classList.toggle('is-sel', mode === 'row' ? +td.dataset.r === idx : +td.dataset.c === idx));
    $$('[data-row]', table).forEach((b) => b.setAttribute('aria-pressed', String(mode === 'row' && +b.dataset.row === idx)));
    $$('[data-col]', table).forEach((b) => b.setAttribute('aria-pressed', String(mode === 'col' && +b.dataset.col === idx)));
    bars.innerHTML = `<p class="small">${mode === 'row' ? `Row “${imgs[idx]}”: find the matching text among 3 descriptions (image → text)` : `Column ${caps[idx]}: find the matching image among 3 images (text → image)`}</p>` +
      p.map((x, i) => `<div class="pbar"><span class="pbar-n">${names[i]}</span><span class="pbar-track"><span class="pbar-fill" style="width:${(x * 100).toFixed(1)}%"></span></span><span class="pbar-v">${fmt(x)}</span><span class="pbar-s">sim ${vals[i].toFixed(2)}</span></div>`).join('') +
      `<p class="sum">Sum of probabilities = ${p.map((x) => fmt(x)).join(' + ')} = <strong>${fmt(sum)}</strong></p>`;
  };
  table.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.row) { mode = 'row'; idx = +b.dataset.row; } else { mode = 'col'; idx = +b.dataset.col; }
    draw();
  });
  slider.addEventListener('input', draw);
  draw();
}

/* ---------- I04 ---------- */
export function initI04() {
  const box = $('#I04'); if (!box) return;
  const base = [2.0, 0.5, -0.5, -1.0];
  let sc = base.slice();
  let which = 1;
  const sel = $('select', box);
  const slider = $('input[type=range]', box);
  const out = $('.i04-out', box);
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const softmax = (a) => { const e = a.map(Math.exp); const z = e.reduce((x, y) => x + y, 0); return e.map((x) => x / z); };
  let prev = { p: softmax(sc), q: sc.map(sig) };
  const draw = () => {
    const p = softmax(sc), q = sc.map(sig);
    const row = (i) => {
      const dp = p[i] - prev.p[i], dq = q[i] - prev.q[i];
      const chg = (d) => (Math.abs(d) > 0.0005 ? `<span class="chg">${d > 0 ? '↑' : '↓'} ${Math.abs(d).toFixed(3)}</span>` : '<span class="same">unchanged</span>');
      return `<tr${i === which ? ' class="is-edit"' : ''}><th scope="row">Image–text ${i + 1}${i === 0 ? ' (positive)' : ''}</th><td>${sc[i].toFixed(2)}</td>
        <td><span class="mini"><span style="width:${(p[i] * 100).toFixed(1)}%"></span></span>${fmt(p[i])} ${chg(dp)}</td>
        <td><span class="mini"><span style="width:${(q[i] * 100).toFixed(1)}%"></span></span>${fmt(q[i])} ${chg(dq)}</td></tr>`;
    };
    out.innerHTML = `<table class="data"><thead><tr><th scope="col">Pair</th><th scope="col">Fixed score s</th><th scope="col">CLIP-style softmax (within group)</th><th scope="col">SigLIP-style sigmoid (per pair)</th></tr></thead>
      <tbody>${sc.map((_, i) => row(i)).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th><td></td><td>Σ = ${fmt(p.reduce((a, b) => a + b, 0))}</td><td>Each is independent; no need to sum to 1</td></tr></tfoot></table>`;
  };
  const syncSlider = () => { slider.value = sc[which]; $('.i04-val', box).textContent = sc[which].toFixed(2); };
  sel.addEventListener('change', () => { which = +sel.value; prev = { p: softmax(sc), q: sc.map(sig) }; syncSlider(); draw(); });
  slider.addEventListener('input', () => {
    sc[which] = parseFloat(slider.value);
    $('.i04-val', box).textContent = sc[which].toFixed(2);
    slider.setAttribute('aria-valuetext', sc[which].toFixed(2));
    draw();
  });
  $('.i04-reset', box).addEventListener('click', () => { sc = base.slice(); prev = { p: softmax(sc), q: sc.map(sig) }; syncSlider(); draw(); });
  syncSlider(); draw();
}

/* ---------- I05 ---------- */
export function initI05() {
  const box = $('#I05'); if (!box) return;
  const M = {
    enc: { n: 'Vision encoder (CLIP ViT)', role: 'Turns the image into visual features.', st: ['Frozen', 'Frozen', 'No update'] },
    proj: { n: 'Connector (linear projection)', role: 'Maps visual features into the vector space the language model can take in.', st: ['Training', 'Training', 'No update'] },
    llm: { n: 'Language model', role: 'Reads the visual vectors and the question, and generates the answer tokens one by one.', st: ['Frozen', 'Training', 'No update'] },
  };
  const stageNames = ['Stage 1: feature-alignment pretraining', 'Stage 2: end-to-end instruction tuning', 'Inference'];
  let stage = 0, focus = 'proj';
  const info = $('.i05-info', box);
  const draw = () => {
    $$('.i05-mod', box).forEach((m) => {
      const st = M[m.dataset.m].st[stage];
      m.dataset.state = st;
      $('.i05-st', m).textContent = (st === 'Frozen' ? '🔒 Frozen' : st === 'Training' ? '↻ Training (params update)' : '· No update');
      m.setAttribute('aria-pressed', String(m.dataset.m === focus));
    });
    $$('.i05-grad', box).forEach((g) => { g.hidden = stage === 2 || (g.dataset.to === 'llm' && stage === 0); });
    const d = M[focus];
    info.innerHTML = `<p><strong>${stageNames[stage]}</strong> · ${d.n}</p><p>${d.role} Current state: <strong>${d.st[stage]}</strong>.</p>` +
      (stage === 2 ? '<p class="small">Inference only runs the forward pass; no module updates its parameters.</p>' : '<p class="small">In both training stages of the original LLaVA, the vision encoder stays frozen.</p>');
  };
  segmented($('.seg-ctl', box), (v) => { stage = +v; draw(); });
  $$('.i05-mod', box).forEach((m) => m.addEventListener('click', () => { focus = m.dataset.m; draw(); }));
  draw();
}

/* ---------- I06 ---------- */
function drawReceipt(ctx, W, H) {
  ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#222'; ctx.textBaseline = 'alphabetic';
  const k = W / 240;
  ctx.font = `700 ${24 * k}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('CAFE RECEIPT', W / 2, 40 * k);
  ctx.textAlign = 'left'; ctx.font = `${21 * k}px system-ui, sans-serif`;
  RECEIPT_LINES.forEach(([a, b], i) => {
    const y = (88 + i * 44) * k;
    ctx.textAlign = 'left'; ctx.fillText(a, 16 * k, y);
    ctx.textAlign = 'right'; ctx.fillText(b, W - 16 * k, y);
  });
  ctx.strokeStyle = '#999'; ctx.setLineDash([6 * k, 4 * k]);
  ctx.beginPath(); ctx.moveTo(16 * k, 360 * k); ctx.lineTo(W - 16 * k, 360 * k); ctx.stroke();
  ctx.font = `700 ${24 * k}px system-ui, sans-serif`;
  ctx.textAlign = 'left'; ctx.fillText('TOTAL', 16 * k, 400 * k);
  ctx.textAlign = 'right'; ctx.fillText('¥' + RECEIPT_TOTAL, W - 16 * k, 400 * k);
}
export function initI06() {
  const box = $('#I06'); if (!box) return;
  const B = 1024;
  const shapes = { 4: [16, 16], 8: [16, 8], 16: [8, 8] };
  const frames = $('.i06-frames', box);
  const calc = $('.i06-calc', box);
  segmented($('.seg-ctl.frames', box), (v) => {
    const F = +v; const per = B / F; const [cols, rows] = shapes[F];
    frames.style.setProperty('--cols', Math.min(F, 4));
    frames.innerHTML = Array.from({ length: F }, (_, i) => `<div class="i06-frame" style="--gc:${cols};--gr:${rows}" aria-hidden="true"><span>Frame ${i + 1}</span><div class="g">${'<i></i>'.repeat(per)}</div></div>`).join('');
    calc.innerHTML = `Budget B = 1024, frames F = ${F} → per frame B ÷ F = <strong>${per}</strong> tokens (drawn as a ${cols} × ${rows} grid). Total ${F} × ${per} = <strong>${F * per}</strong>.`;
  });
  // real downscale vs crop
  const cv = $('canvas', box);
  const ctx = cv.getContext('2d');
  const src = document.createElement('canvas'); src.width = 480; src.height = 860;
  drawReceipt(src.getContext('2d'), 480, 860);
  const note = $('.i06-view-note', box);
  segmented($('.seg-ctl.view', box), (v) => {
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#f2f2f2'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (v === 'shrink') {
      // shrink whole receipt into a 48x48 budget square, then enlarge for display
      const tmp = document.createElement('canvas'); tmp.width = 48; tmp.height = 48;
      const tc = tmp.getContext('2d'); tc.fillStyle = '#ddd'; tc.fillRect(0, 0, 48, 48);
      tc.imageSmoothingQuality = 'high';
      const sw = 48 * 480 / 860;
      tc.drawImage(src, (48 - sw) / 2, 0, sw, 48);
      ctx.drawImage(tmp, 0, 0, 48, 48, (cv.width - cv.height) / 2, 0, cv.height, cv.height);
      note.textContent = 'The whole receipt shrunk to 48×48 pixels, then enlarged for display: this is a real browser downscale, and the total can no longer be made out.';
    } else {
      // crop the bottom part at the same 48x48 pixel budget → keeps detail
      const tmp = document.createElement('canvas'); tmp.width = 96; tmp.height = 48;
      const tc = tmp.getContext('2d'); tc.imageSmoothingQuality = 'high';
      tc.drawImage(src, 0, 740, 480, 240, 0, 0, 96, 48);
      ctx.drawImage(tmp, 0, 0, 96, 48, 0, 0, cv.width, cv.height);
      note.textContent = 'The same small number of pixels, cropping only the “TOTAL” area at the bottom: the text is clearly sharper. The cost is the tokens for an extra crop, and you lose the overall view.';
    }
  });
}

/* ---------- I07 ---------- */
export function initI07() {
  const box = $('#I07'); if (!box) return;
  const boxes = { left: [0.09, 0.35, 0.43, 0.80], right: [0.63, 0.27, 0.85, 0.80] };
  const rect = $('.i07-box', box);
  drawArt($('svg', box), $('.i07-art', box), defCups, 'i07-cups', 240, 150);
  const out = $('.i07-out', box);
  segmented($('.seg-ctl.cup', box), (v) => {
    const [x1, y1, x2, y2] = boxes[v];
    set(rect, { x: x1 * 240, y: y1 * 150, width: (x2 - x1) * 240, height: (y2 - y1) * 150 });
    out.innerHTML = `Description “${v === 'left' ? 'the cup on the left' : 'the cup on the right'}” → preset box <code>&lt;box&gt;(${x1.toFixed(2)}, ${y1.toFixed(2)}), (${x2.toFixed(2)}, ${y2.toFixed(2)})&lt;/box&gt;</code><br><span class="small">Coordinates are normalized to 0–1 by image width and height. This is a pre-labeled example; the page does not run any model.</span>`;
  });
  const lens = [256, 576, 1024, 2304];
  const sl = $('input[type=range]', box);
  const ad = $('.i07-adapter', box);
  const draw = () => {
    const n = lens[+sl.value];
    sl.setAttribute('aria-valuetext', `${n} input features`);
    ad.innerHTML = `<div class="i07-io"><span>Input features</span><span class="i07-bar in" style="width:${(n / 2304) * 100}%"></span><strong>${n}</strong></div>
      <div class="i07-io"><span>Adapter output</span><span class="i07-bar out" style="width:${(256 / 2304) * 100}%"></span><strong>256</strong></div>
      <p class="small">The output length is fixed at 256, so ${n > 256 ? `each output token summarizes about ${(n / 256).toFixed(1)} input features on average` : 'here the input and output counts are equal'}. The counts are an abstract illustration.</p>`;
  };
  sl.addEventListener('input', draw); draw();
}

/* ---------- I08 ---------- */
export function initI08() {
  const box = $('#I08'); if (!box) return;
  const svg = $('svg', box);
  const tSl = $('input.i08-t', box);
  const out = $('.i08-coord', box);
  let h0 = 2, w0 = 0;
  // 4 x 3 grid of 60 x 50 cells; one ball per frame
  s('rect', { x: 0, y: 0, width: 240, height: 150, class: 'i08-bg' }, svg);
  s('rect', { x: 0, y: 110, width: 240, height: 40, class: 'i08-ground' }, svg);
  [30, 150, 210].forEach((cx) => s('circle', { cx, cy: 125, r: 14, class: 'i08-ball' }, svg));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    s('rect', { x: c * 60, y: r * 50, width: 60, height: 50, class: 'i08-cell', 'data-h': r, 'data-w': c, tabindex: 0, role: 'button', 'aria-label': `Row ${r + 1} column ${c + 1}` }, svg);
  }
  const cells = $$('.i08-cell', svg);
  const balls = $$('.i08-ball', svg);
  const draw = () => {
    const t = +tSl.value;
    balls.forEach((b, i) => b.setAttribute('opacity', i === t ? 1 : 0));
    cells.forEach((c) => c.classList.toggle('is-sel', +c.dataset.h === h0 && +c.dataset.w === w0));
    out.innerHTML = `Current position <strong>(t=${t}, h=${h0}, w=${w0})</strong>: frame ${t + 1}, row ${h0 + 1}, column ${w0 + 1}.`;
    tSl.setAttribute('aria-valuetext', `Frame ${t + 1}`);
  };
  cells.forEach((c) => {
    const pick = () => { h0 = +c.dataset.h; w0 = +c.dataset.w; draw(); };
    c.addEventListener('click', pick);
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  tSl.addEventListener('input', draw); draw();
  // calculator
  const W = $('.i08-w', box), H = $('.i08-h', box), res = $('.i08-res', box);
  const calc = () => {
    const w = clamp(Math.round(+W.value / 28) * 28, 28, 1792), hh = clamp(Math.round(+H.value / 28) * 28, 28, 1792);
    const pw = w / 14, ph = hh / 14;
    res.innerHTML = `${w}×${hh} cut into 14×14 patches: ${pw} × ${ph} = <strong>${pw * ph}</strong> patches → merge every 2×2: ${pw / 2} × ${ph / 2} = <strong>${(pw * ph) / 4}</strong> visual content tokens.` +
      (w !== +W.value || hh !== +H.value ? `<br><span class="small">Rounded to multiples of 28 as ${w}×${hh}, so both patching and 2×2 merging divide evenly.</span>` : '');
  };
  [W, H].forEach((x) => x.addEventListener('input', calc));
  $('.i08-reset', box).addEventListener('click', () => { W.value = 224; H.value = 224; calc(); });
  calc();
}

/* ---------- I09 ---------- */
export function initI09() {
  const box = $('#I09'); if (!box) return;
  const T = {
    pos: { h: 'Interleaved MRoPE', p: 'Previously frequencies were assigned in blocks per axis: time t took only one band of frequencies, and height h and width w one band each, an uneven split. After interleaving, t, h and w each get dimensions from high to low frequency.', not: 'It interleaves the layout of position-encoding dimensions; the playback order of video frames does not change at all.' },
    ts: { h: 'Explicit timestamps', p: 'Text time markers such as “<2.0s>” are inserted before the visual tokens of each video segment, so the model sees directly when this segment occurs in the video.', not: 'Timestamps don’t make the model look at more frames; they write time into the sequence.' },
    ds: { h: 'DeepStack', p: 'Features from different layers of the vision encoder go into different layers of the language model, so shallow details and deep semantics both take part in the computation at several depths.', not: 'It does not read the whole original image in over and over.' },
  };
  const info = $('.i09-info', box);
  segmented($('.seg-ctl', box), (v) => {
    $$('[data-path]', box).forEach((g) => g.classList.toggle('is-on', g.dataset.path === v));
    const d = T[v];
    info.innerHTML = `<p><strong>${d.h}</strong>: ${d.p}</p><p class="small">Note: ${d.not}</p>`;
  });
}

/* ---------- I10 ---------- */
export function initI10() {
  const box = $('#I10'); if (!box) return;
  const svg = $('svg', box);
  const W = 300, H = 220;
  const R = (seed) => { let a = seed; return () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; };
  const make = (n, seed) => { const r = R(seed); return Array.from({ length: n }, () => [20 + r() * (W - 40), 20 + r() * (H - 40)]); };
  const books = { 4: make(4, 3), 16: make(16, 9) };
  let n = 4;
  let pt = [150, 110];
  const gCodes = $('.i10-codes', svg);
  const line = $('.i10-line', svg);
  const p = $('.i10-pt', svg);
  const ring = $('.i10-ring', svg);
  const out = $('.i10-out', box);
  const drawCodes = () => {
    gCodes.innerHTML = '';
    books[n].forEach(([x, y], i) => {
      s('circle', { cx: x, cy: y, r: 5, class: 'code' }, gCodes);
      s('text', { x: x + 7, y: y - 6, class: 'lbl-mono-s', text: `#${i}` }, gCodes);
    });
  };
  const update = () => {
    const cb = books[n];
    let best = 0, bd = Infinity;
    cb.forEach(([x, y], i) => { const d = Math.hypot(x - pt[0], y - pt[1]); if (d < bd) { bd = d; best = i; } });
    const [bx, by] = cb[best];
    set(p, { cx: pt[0], cy: pt[1] });
    set(line, { x1: pt[0], y1: pt[1], x2: bx, y2: by });
    set(ring, { cx: bx, cy: by });
    p.setAttribute('aria-valuetext', `Feature point (${pt[0].toFixed(0)}, ${pt[1].toFixed(0)}), nearest codebook entry #${best}`);
    out.innerHTML = `Feature point (${pt[0].toFixed(0)}, ${pt[1].toFixed(0)}) → nearest codebook entry <code class="id">#${best}</code> at (${bx.toFixed(0)}, ${by.toFixed(0)}), quantization error (Euclidean distance) = <strong>${bd.toFixed(1)}</strong>`;
  };
  const toLocal = (e) => {
    const r = svg.getBoundingClientRect();
    return [clamp((e.clientX - r.left) / r.width * W, 0, W), clamp((e.clientY - r.top) / r.height * H, 0, H)];
  };
  let drag = false;
  svg.addEventListener('pointerdown', (e) => { drag = true; svg.setPointerCapture(e.pointerId); pt = toLocal(e); update(); p.focus({ preventScroll: true }); });
  svg.addEventListener('pointermove', (e) => { if (drag) { pt = toLocal(e); update(); } });
  svg.addEventListener('pointerup', () => { drag = false; });
  p.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 20 : 6;
    const m = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!m) return;
    e.preventDefault();
    pt = [clamp(pt[0] + m[0], 0, W), clamp(pt[1] + m[1], 0, H)];
    update();
  });
  segmented($('.seg-ctl', box), (v) => { n = +v; drawCodes(); update(); });
}

/* ---------- I11 ---------- */
export function initI11() {
  const box = $('#I11'); if (!box) return;
  const task = $('.i11-task', box), arch = $('.i11-arch', box);
  const info = $('.i11-info', box);
  const ARCH = {
    vlm: { n: 'Typical understanding VLM', path: ['in', 'enc', 'llm', 'txt'], img: false, how: 'Vision encoder → connector → language model; the output side has only text tokens.' },
    combo: { n: 'VLM + image generator', path: ['in', 'enc', 'llm', 'txt', 'cond', 'gen', 'img'], img: true, how: 'The language model or a text condition is handed to a dedicated image generator (for example a diffusion model), which outputs the picture.' },
    cham: { n: 'Chameleon-style discrete tokens', path: ['in', 'tok', 'llm', 'txt', 'ids', 'dec', 'img'], img: true, how: 'The image first becomes discrete IDs; the same Transformer can predict both text and image IDs, and an image decoder turns the IDs back into a picture.' },
  };
  let t = 'describe', a = 'vlm';
  const draw = () => {
    const d = ARCH[a];
    $$('[data-node]', box).forEach((n) => {
      const on = d.path.includes(n.dataset.node);
      n.classList.toggle('is-on', on);
      n.classList.toggle('is-off', !on);
    });
    $$('[data-node="enc"]', box).forEach((n) => { $('text', n).textContent = 'Vision encoder'; });
    let verdict;
    if (t === 'describe') verdict = '✓ Works: all three structures have a text output path. To describe an image, a model only has to read the visual information and write text.';
    else if (!d.img) verdict = '✗ No image output path: this structure’s output side has only text tokens; adding a vision encoder only lets it read images. To generate images it needs an image generation module, or image tokens the model can predict plus a decoder.';
    else verdict = '✓ The structure has a complete image output path (lit up). This only checks whether the path exists, not generation quality.';
    info.innerHTML = `<p><strong>${d.n}</strong>: ${d.how}</p><p class="${verdict.startsWith('✓') ? 'ok' : 'bad'}">${verdict}</p>`;
  };
  segmented(task, (v) => { t = v; draw(); });
  segmented(arch, (v) => { a = v; draw(); });
}

/* ---------- I12 ---------- */
export function initI12() {
  const box = $('#I12'); if (!box) return;
  const ins = { na: $('.i12-na', box), la: $('.i12-la', box), nb: $('.i12-nb', box), lb: $('.i12-lb', box) };
  let mode = 'sample';
  const out = $('.i12-out', box);
  const draw = () => {
    const na = Math.max(1, Math.round(+ins.na.value || 1)), la = +ins.la.value || 0;
    const nb = Math.max(1, Math.round(+ins.nb.value || 1)), lb = +ins.lb.value || 0;
    const sumA = na * la, sumB = nb * lb;
    let total, ca, cb, formula;
    if (mode === 'sample') {
      const ma = sumA / na, mb = sumB / nb;
      total = (ma + mb) / 2;
      ca = ma / 2; cb = mb / 2;
      formula = `Each sample first averages over its own tokens: A = ${sumA}/${na} = ${ma.toFixed(3)}, B = ${sumB}/${nb} = ${mb.toFixed(3)}; then average the 2 samples: (${ma.toFixed(3)} + ${mb.toFixed(3)}) / 2 = <strong>${total.toFixed(3)}</strong>`;
    } else {
      total = (sumA + sumB) / (na + nb);
      ca = sumA / (na + nb); cb = sumB / (na + nb);
      formula = `Average over all supervised tokens together: (${na}×${la} + ${nb}×${lb}) / (${na} + ${nb}) = ${sumA + sumB}/${na + nb} ≈ <strong>${total.toFixed(3)}</strong>`;
    }
    const pa = total ? ca / total : 0, pb = total ? cb / total : 0;
    out.innerHTML = `<p>${formula}</p>
      <div class="stack" aria-hidden="true"><span class="sa" style="width:${(pa * 100).toFixed(1)}%">A ${(pa * 100).toFixed(1)}%</span><span class="sb" style="width:${(pb * 100).toFixed(1)}%">B ${(pb * 100).toFixed(1)}%</span></div>
      <p class="small">Contribution share: sample A ${(pa * 100).toFixed(1)}%, sample B ${(pb * 100).toFixed(1)}%.</p>`;
  };
  Object.values(ins).forEach((x) => x.addEventListener('input', draw));
  segmented($('.seg-ctl', box), (v) => { mode = v; draw(); });
  $('.i12-reset', box).addEventListener('click', () => { ins.na.value = 10; ins.la.value = 1; ins.nb.value = 100; ins.lb.value = 2; draw(); });
}

/* ---------- I13 ---------- */
export function initI13() {
  const box = $('#I13'); if (!box) return;
  const STAGES = { input: 'Input processing', repr: 'Visual representation', conn: 'Cross-modal connection', data: 'Task data', reason: 'Answering', output: 'Output path' };
  const CASES = [
    { id: 'crop', title: 'Receipt total misread', ev: 'Evidence: before going into the model, the input image was cropped to a square, and “TOTAL ¥86.50” in the bottom-right corner became just “¥86.”. The model answered “the total is ¥86”.', best: 'input',
      why: 'The visible evidence shows the amount was cropped off before it reached the model; no later stage, however strong, can recover missing pixels. Check input processing (cropping, scaling, resolution) first.' },
    { id: 'order', title: 'Order of actions in a video reversed', ev: 'Evidence: the question was “Did they pick up the cup or open the door first?” Checking the sampling shows the 4 frames sent to the model were in time order 3, 1, 4, 2, with no timestamps.', best: 'input',
      why: 'The frames were out of order before entering the model and had no time markers, so the order of events was lost at the input stage. Check frame sampling and ordering (and time position information) first. The time position encoding in the visual representation is the second place worth checking.', also: ['repr'] },
    { id: 'draw', title: 'Asked to draw a cat, got only text', ev: 'Evidence: the structure is “vision encoder + connector + language model”, and the output vocabulary has only text tokens.', best: 'output',
      why: 'This structure has no image output path. It is not a data or reasoning problem; it needs an image generation module, or image tokens the model can predict plus a decoder.' },
    { id: 'math', title: 'Numbers read right, difference wrong', ev: 'Evidence: the model correctly repeats “Shop A ¥86.50, Shop B ¥72.00”, but answers “the difference is ¥24.50”.', best: 'reason',
      why: 'Both numbers were read correctly, so input, visual representation and connection are most likely fine. The error happened during comparison and calculation; check the answering process first.' },
  ];
  const wrap = $('.i13-cases', box);
  wrap.innerHTML = CASES.map((c, i) => `
    <div class="i13-case" data-case="${i}">
      <h5>Case ${i + 1}: ${c.title}</h5>
      <p class="i13-ev">${c.ev}</p>
      <p class="small">Which stage would you check first?</p>
      <div class="i13-opts" role="group" aria-label="Choose a stage">${Object.entries(STAGES).map(([k, v]) => `<button type="button" data-st="${k}">${v}</button>`).join('')}</div>
      <div class="i13-fb" hidden aria-live="polite" tabindex="-1"></div>
      <button type="button" class="link-btn i13-retry" hidden>Choose again</button>
    </div>`).join('');
  $$('.i13-case', wrap).forEach((el) => {
    const c = CASES[+el.dataset.case];
    const fb = $('.i13-fb', el), retry = $('.i13-retry', el);
    $$('[data-st]', el).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.st;
      const ok = k === c.best;
      const partial = (c.also || []).includes(k);
      $$('[data-st]', el).forEach((x) => { x.disabled = true; x.classList.toggle('is-correct', x.dataset.st === c.best); x.classList.toggle('is-wrong', x === b && !ok); });
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ This is the stage most worth checking first.' : partial ? '△ Also worth checking, but not the first step.' : `✗ Checking “${STAGES[c.best]}” first is a better fit.`}</p><p>${c.why}</p>`;
      fb.hidden = false; retry.hidden = false; fb.focus({ preventScroll: true });
    }));
    retry.addEventListener('click', () => { $$('[data-st]', el).forEach((x) => { x.disabled = false; x.classList.remove('is-correct', 'is-wrong'); }); fb.hidden = true; retry.hidden = true; });
  });
}
