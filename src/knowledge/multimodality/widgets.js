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
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ 答对了。' : '✗ 还差一点。'}</p>${why}<p><strong>答案与原因：</strong>${q.dataset.explain}</p>`;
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
      count.textContent = q ? `找到 ${n} 个术语` : `共 ${rows.length} 个术语`;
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
    const back = h('<button type="button" class="term-back">↩ 回到正文</button>');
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
  img: { name: '原始图片', in: '一张菜单照片（像素网格）＋ 用户问题“哪个最便宜？”', out: '切成小块的像素区域，还没有任何“意义”。' },
  enc: { name: '视觉编码器', in: '图像块的像素', out: '每块一串连续向量（视觉特征）。不是先识别成文字再交给后面。' },
  proj: { name: '连接模块', in: '视觉编码器输出的向量', out: '形状对齐到语言模型输入空间的视觉向量，和文字 token 向量排进同一条序列。' },
  llm: { name: '语言模型', in: '视觉向量 ＋ 问题的文字 token', out: '逐个预测下一个文字 token。' },
  out: { name: '文字回答', in: '语言模型逐个预测出的 token', out: '“米饭最便宜，¥12”。' },
};
export function initI00(players) {
  const box = $('#I00');
  if (!box) return;
  const panel = $('.i00-panel', box);
  const fig = $('#A00');
  const player = players.find((p) => p.fig === fig);
  segmented($('.seg-ctl', box), (v) => {
    const d = I00_STEPS[v];
    panel.innerHTML = `<p><strong>${d.name}</strong></p><dl><dt>输入</dt><dd>${d.in}</dd><dt>输出</dt><dd>${d.out}</dd></dl>`;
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
      const toks = [['猫', 2134], ['在', 887], ['睡觉', 5120]][i];
      panel.innerHTML = `<p><strong>文字 token “${toks[0]}”</strong></p>
        <ol class="flow"><li>分词得到 token</li><li>查词表得到编号 <code class="id">#${toks[1]}</code>（示意编号）</li><li>用编号查嵌入表，取出一行向量：${vecHTML(70 + i)}</li></ol>`;
    } else {
      const r = Math.floor(i / 3), c = i % 3;
      panel.innerHTML = `<p><strong>图像块（第 ${r + 1} 行，第 ${c + 1} 列）</strong></p>
        <ol class="flow"><li>从图片切出这一块像素</li><li>没有查词表编号这一步</li><li>视觉网络直接算出连续向量：${vecHTML(90 + i)}</li></ol>`;
    }
  };
  $$('[data-i01]', box).forEach((b) => b.addEventListener('click', () => show(b.dataset.i01[0], +b.dataset.i01.slice(1))));
  segmented($('.seg-ctl', box), (v) => {
    grid.classList.toggle('show-model', v === 'model');
    $('.i01-mode-note', box).textContent = v === 'model'
      ? '模型输入：每块已经变成一串数字（色条表示数值，教学示意）。图片本身不再直接出现。'
      : '原始输入：人眼看到的猫图，被切成 3×3 块。';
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
    out.innerHTML = `patch 边长 <strong>${p}</strong>：每边 224 ÷ ${p} = <strong>${n}</strong> 块，共 ${n} × ${n} = <strong>${n * n}</strong> 个 patch。原图尺寸仍是 224×224。`;
  });
}

/* ---------- I03 ---------- */
export function initI03() {
  const box = $('#I03'); if (!box) return;
  // fixed similarity scores (cosine-like), same as the table shown
  const S = [[0.31, 0.12, 0.05], [0.10, 0.29, 0.08], [0.04, 0.09, 0.33]];
  const imgs = ['猫图', '狗图', '车图'], caps = ['“一只猫”', '“一只狗”', '“一辆汽车”'];
  const table = $('.i03-table', box);
  const bars = $('.i03-bars', box);
  const slider = $('input[type=range]', box);
  const tv = $('.i03-tau', box);
  let mode = 'row', idx = 0;
  table.innerHTML = `<thead><tr><th scope="col"><span class="sr-only">图片</span></th>${caps.map((c, j) => `<th scope="col"><button type="button" data-col="${j}">${c}</button></th>`).join('')}</tr></thead>
    <tbody>${S.map((row, i) => `<tr><th scope="row"><button type="button" data-row="${i}">${imgs[i]}</button></th>${row.map((v, j) => `<td data-r="${i}" data-c="${j}">${v.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  const tau = () => Math.pow(10, parseFloat(slider.value));
  const draw = () => {
    const T = tau();
    tv.textContent = T.toFixed(3);
    slider.setAttribute('aria-valuetext', `温度 ${T.toFixed(3)}`);
    const vals = mode === 'row' ? S[idx] : S.map((r) => r[idx]);
    const names = mode === 'row' ? caps : imgs;
    const ex = vals.map((v) => Math.exp(v / T));
    const Z = ex.reduce((a, b) => a + b, 0);
    const p = ex.map((e) => e / Z);
    const sum = p.reduce((a, b) => a + b, 0);
    $$('td', table).forEach((td) => td.classList.toggle('is-sel', mode === 'row' ? +td.dataset.r === idx : +td.dataset.c === idx));
    $$('[data-row]', table).forEach((b) => b.setAttribute('aria-pressed', String(mode === 'row' && +b.dataset.row === idx)));
    $$('[data-col]', table).forEach((b) => b.setAttribute('aria-pressed', String(mode === 'col' && +b.dataset.col === idx)));
    bars.innerHTML = `<p class="small">${mode === 'row' ? `「${imgs[idx]}」这一行：在 3 段描述里找对应文字（图→文）` : `「${caps[idx]}」这一列：在 3 张图里找对应图片（文→图）`}</p>` +
      p.map((x, i) => `<div class="pbar"><span class="pbar-n">${names[i]}</span><span class="pbar-track"><span class="pbar-fill" style="width:${(x * 100).toFixed(1)}%"></span></span><span class="pbar-v">${fmt(x)}</span><span class="pbar-s">相似度 ${vals[i].toFixed(2)}</span></div>`).join('') +
      `<p class="sum">概率总和 = ${p.map((x) => fmt(x)).join(' + ')} = <strong>${fmt(sum)}</strong></p>`;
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
      const chg = (d) => (Math.abs(d) > 0.0005 ? `<span class="chg">${d > 0 ? '↑' : '↓'} ${Math.abs(d).toFixed(3)}</span>` : '<span class="same">不变</span>');
      return `<tr${i === which ? ' class="is-edit"' : ''}><th scope="row">图–文${i + 1}${i === 0 ? '（正）' : ''}</th><td>${sc[i].toFixed(2)}</td>
        <td><span class="mini"><span style="width:${(p[i] * 100).toFixed(1)}%"></span></span>${fmt(p[i])} ${chg(dp)}</td>
        <td><span class="mini"><span style="width:${(q[i] * 100).toFixed(1)}%"></span></span>${fmt(q[i])} ${chg(dq)}</td></tr>`;
    };
    out.innerHTML = `<table class="data"><thead><tr><th scope="col">配对</th><th scope="col">固定分数 s</th><th scope="col">CLIP 式 softmax（组内）</th><th scope="col">SigLIP 式 sigmoid（逐项）</th></tr></thead>
      <tbody>${sc.map((_, i) => row(i)).join('')}</tbody>
      <tfoot><tr><th scope="row">合计</th><td></td><td>Σ = ${fmt(p.reduce((a, b) => a + b, 0))}</td><td>各项独立，不要求和为 1</td></tr></tfoot></table>`;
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
    enc: { n: '视觉编码器（CLIP ViT）', role: '把图片变成视觉特征。', st: ['冻结', '冻结', '不更新'] },
    proj: { n: '连接模块（线性投影）', role: '把视觉特征映射到语言模型能接收的向量空间。', st: ['训练', '训练', '不更新'] },
    llm: { n: '语言模型', role: '读视觉向量和问题，逐个生成回答 token。', st: ['冻结', '训练', '不更新'] },
  };
  const stageNames = ['阶段一：特征对齐预训练', '阶段二：端到端指令微调', '推理'];
  let stage = 0, focus = 'proj';
  const info = $('.i05-info', box);
  const draw = () => {
    $$('.i05-mod', box).forEach((m) => {
      const st = M[m.dataset.m].st[stage];
      m.dataset.state = st;
      $('.i05-st', m).textContent = (st === '冻结' ? '🔒 冻结' : st === '训练' ? '↻ 训练（参数更新）' : '· 不更新');
      m.setAttribute('aria-pressed', String(m.dataset.m === focus));
    });
    $$('.i05-grad', box).forEach((g) => { g.hidden = stage === 2 || (g.dataset.to === 'llm' && stage === 0); });
    const d = M[focus];
    info.innerHTML = `<p><strong>${stageNames[stage]}</strong> · ${d.n}</p><p>${d.role} 当前状态：<strong>${d.st[stage]}</strong>。</p>` +
      (stage === 2 ? '<p class="small">推理只做前向计算，任何模块都不更新参数。</p>' : '<p class="small">原始 LLaVA 两个训练阶段里，视觉编码器都保持冻结。</p>');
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
  ctx.fillText('小馆 收据', W / 2, 40 * k);
  ctx.textAlign = 'left'; ctx.font = `${21 * k}px system-ui, sans-serif`;
  RECEIPT_LINES.forEach(([a, b], i) => {
    const y = (88 + i * 44) * k;
    ctx.textAlign = 'left'; ctx.fillText(a, 16 * k, y);
    ctx.textAlign = 'right'; ctx.fillText(b, W - 16 * k, y);
  });
  ctx.strokeStyle = '#999'; ctx.setLineDash([6 * k, 4 * k]);
  ctx.beginPath(); ctx.moveTo(16 * k, 360 * k); ctx.lineTo(W - 16 * k, 360 * k); ctx.stroke();
  ctx.font = `700 ${24 * k}px system-ui, sans-serif`;
  ctx.textAlign = 'left'; ctx.fillText('合计', 16 * k, 400 * k);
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
    frames.innerHTML = Array.from({ length: F }, (_, i) => `<div class="i06-frame" style="--gc:${cols};--gr:${rows}" aria-hidden="true"><span>帧 ${i + 1}</span><div class="g">${'<i></i>'.repeat(per)}</div></div>`).join('');
    calc.innerHTML = `预算 B = 1024，帧数 F = ${F} → 每帧 B ÷ F = <strong>${per}</strong> 个 token（画成 ${cols} × ${rows} 的网格）。总计 ${F} × ${per} = <strong>${F * per}</strong>。`;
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
      note.textContent = '整张收据缩成 48×48 像素再放大显示：这是浏览器真实缩放的结果，合计金额已经难以辨认。';
    } else {
      // crop the bottom part at the same 48x48 pixel budget → keeps detail
      const tmp = document.createElement('canvas'); tmp.width = 96; tmp.height = 48;
      const tc = tmp.getContext('2d'); tc.imageSmoothingQuality = 'high';
      tc.drawImage(src, 0, 740, 480, 240, 0, 0, 96, 48);
      ctx.drawImage(tmp, 0, 0, 96, 48, 0, 0, cv.width, cv.height);
      note.textContent = '同样只用少量像素，只裁剪底部“合计”区域：文字明显更清楚。代价是要多付出一块裁剪的 token，而且看不到整体。';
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
    out.innerHTML = `描述「${v === 'left' ? '左边的杯子' : '右边的杯子'}」→ 预设方框 <code>&lt;box&gt;(${x1.toFixed(2)}, ${y1.toFixed(2)}), (${x2.toFixed(2)}, ${y2.toFixed(2)})&lt;/box&gt;</code><br><span class="small">坐标按图片宽高归一化到 0–1。这是预先标注好的例子，页面没有运行任何模型。</span>`;
  });
  const lens = [256, 576, 1024, 2304];
  const sl = $('input[type=range]', box);
  const ad = $('.i07-adapter', box);
  const draw = () => {
    const n = lens[+sl.value];
    sl.setAttribute('aria-valuetext', `输入 ${n} 个特征`);
    ad.innerHTML = `<div class="i07-io"><span>输入特征</span><span class="i07-bar in" style="width:${(n / 2304) * 100}%"></span><strong>${n}</strong></div>
      <div class="i07-io"><span>adapter 输出</span><span class="i07-bar out" style="width:${(256 / 2304) * 100}%"></span><strong>256</strong></div>
      <p class="small">输出长度固定为 256，所以${n > 256 ? `每个输出 token 平均要汇总约 ${(n / 256).toFixed(1)} 个输入特征的信息` : '这时输入和输出数量相同'}。数量是抽象示意。</p>`;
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
    s('rect', { x: c * 60, y: r * 50, width: 60, height: 50, class: 'i08-cell', 'data-h': r, 'data-w': c, tabindex: 0, role: 'button', 'aria-label': `第 ${r + 1} 行第 ${c + 1} 列` }, svg);
  }
  const cells = $$('.i08-cell', svg);
  const balls = $$('.i08-ball', svg);
  const draw = () => {
    const t = +tSl.value;
    balls.forEach((b, i) => b.setAttribute('opacity', i === t ? 1 : 0));
    cells.forEach((c) => c.classList.toggle('is-sel', +c.dataset.h === h0 && +c.dataset.w === w0));
    out.innerHTML = `当前位置 <strong>(t=${t}, h=${h0}, w=${w0})</strong>：第 ${t + 1} 帧，第 ${h0 + 1} 行，第 ${w0 + 1} 列。`;
    tSl.setAttribute('aria-valuetext', `第 ${t + 1} 帧`);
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
    res.innerHTML = `${w}×${hh} 按 14×14 切块：${pw} × ${ph} = <strong>${pw * ph}</strong> 个 patch → 每 2×2 合并：${pw / 2} × ${ph / 2} = <strong>${(pw * ph) / 4}</strong> 个视觉内容 token。` +
      (w !== +W.value || hh !== +H.value ? `<br><span class="small">已按 28 的倍数取整为 ${w}×${hh}，以便切块和 2×2 合并都能整除。</span>` : '');
  };
  [W, H].forEach((x) => x.addEventListener('input', calc));
  $('.i08-reset', box).addEventListener('click', () => { W.value = 224; H.value = 224; calc(); });
  calc();
}

/* ---------- I09 ---------- */
export function initI09() {
  const box = $('#I09'); if (!box) return;
  const T = {
    pos: { h: 'Interleaved MRoPE', p: '原来按轴分块分配频率：时间 t 只占某一段频率，高度 h、宽度 w 各占一段，分布不均衡。交错后，t、h、w 都能分到从高频到低频的维度。', not: '它交错的是位置编码的维度安排，视频帧的播放顺序完全不变。' },
    ts: { h: '显式时间戳', p: '在视频片段对应的视觉 token 前插入类似“<2.0s>”的文字时间标记，让模型直接看到这一段在视频中的时间。', not: '时间戳不是让模型多看几帧，而是把时间写进序列。' },
    ds: { h: 'DeepStack', p: '把视觉编码器不同层的特征送进语言模型的不同层，浅层细节与深层语义都能在多个深度参与计算。', not: '它不是把整张原图反复读入多次。' },
  };
  const info = $('.i09-info', box);
  segmented($('.seg-ctl', box), (v) => {
    $$('[data-path]', box).forEach((g) => g.classList.toggle('is-on', g.dataset.path === v));
    const d = T[v];
    info.innerHTML = `<p><strong>${d.h}</strong>：${d.p}</p><p class="small">注意：${d.not}</p>`;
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
    p.setAttribute('aria-valuetext', `特征点 (${pt[0].toFixed(0)}, ${pt[1].toFixed(0)})，最近码本项 #${best}`);
    out.innerHTML = `特征点 (${pt[0].toFixed(0)}, ${pt[1].toFixed(0)}) → 最近码本项 <code class="id">#${best}</code>，位置 (${bx.toFixed(0)}, ${by.toFixed(0)})，量化误差（欧氏距离）= <strong>${bd.toFixed(1)}</strong>`;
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
    vlm: { n: '典型理解型 VLM', path: ['in', 'enc', 'llm', 'txt'], img: false, how: '视觉编码器 → 连接模块 → 语言模型，输出端只有文字 token。' },
    combo: { n: 'VLM ＋ 图像生成器', path: ['in', 'enc', 'llm', 'txt', 'cond', 'gen', 'img'], img: true, how: '语言模型或文字条件交给专门的图像生成器（例如扩散模型）输出图片。' },
    cham: { n: 'Chameleon 式离散 token', path: ['in', 'tok', 'llm', 'txt', 'ids', 'dec', 'img'], img: true, how: '图片先变成离散编号；同一个 Transformer 既能预测文字，也能预测图像编号，再由图像解码器还原。' },
  };
  let t = 'describe', a = 'vlm';
  const draw = () => {
    const d = ARCH[a];
    $$('[data-node]', box).forEach((n) => {
      const on = d.path.includes(n.dataset.node);
      n.classList.toggle('is-on', on);
      n.classList.toggle('is-off', !on);
    });
    $$('[data-node="enc"]', box).forEach((n) => { $('text', n).textContent = '视觉编码器'; });
    let verdict;
    if (t === 'describe') verdict = '✓ 可以：这三种结构都有文字输出路径。描述图片只需要把视觉信息读进来，再输出文字。';
    else if (!d.img) verdict = '✗ 缺少图像输出路径：这个结构的输出端只有文字 token，接了视觉编码器也只是“能读图”。要生成图片，需要补上图像生成模块，或可预测的图像 token 与解码器。';
    else verdict = '✓ 结构上有完整的图像输出路径（已点亮）。这里只判断结构是否具备路径，不代表生成质量。';
    info.innerHTML = `<p><strong>${d.n}</strong>：${d.how}</p><p class="${verdict.startsWith('✓') ? 'ok' : 'bad'}">${verdict}</p>`;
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
      formula = `每个样本先在自己的 token 内平均：A = ${sumA}/${na} = ${ma.toFixed(3)}，B = ${sumB}/${nb} = ${mb.toFixed(3)}；再对 2 个样本平均：(${ma.toFixed(3)} + ${mb.toFixed(3)}) / 2 = <strong>${total.toFixed(3)}</strong>`;
    } else {
      total = (sumA + sumB) / (na + nb);
      ca = sumA / (na + nb); cb = sumB / (na + nb);
      formula = `所有受监督 token 一起平均：(${na}×${la} + ${nb}×${lb}) / (${na} + ${nb}) = ${sumA + sumB}/${na + nb} ≈ <strong>${total.toFixed(3)}</strong>`;
    }
    const pa = total ? ca / total : 0, pb = total ? cb / total : 0;
    out.innerHTML = `<p>${formula}</p>
      <div class="stack" aria-hidden="true"><span class="sa" style="width:${(pa * 100).toFixed(1)}%">A ${(pa * 100).toFixed(1)}%</span><span class="sb" style="width:${(pb * 100).toFixed(1)}%">B ${(pb * 100).toFixed(1)}%</span></div>
      <p class="small">贡献份额：样本 A ${(pa * 100).toFixed(1)}%，样本 B ${(pb * 100).toFixed(1)}%。</p>`;
  };
  Object.values(ins).forEach((x) => x.addEventListener('input', draw));
  segmented($('.seg-ctl', box), (v) => { mode = v; draw(); });
  $('.i12-reset', box).addEventListener('click', () => { ins.na.value = 10; ins.la.value = 1; ins.nb.value = 100; ins.lb.value = 2; draw(); });
}

/* ---------- I13 ---------- */
export function initI13() {
  const box = $('#I13'); if (!box) return;
  const STAGES = { input: '输入处理', repr: '视觉表示', conn: '跨模态连接', data: '任务数据', reason: '回答过程', output: '输出路径' };
  const CASES = [
    { id: 'crop', title: '收据金额读错', ev: '证据：输入图片在送进模型前被裁成正方形，右下角的“合计 ¥86.50”只剩下“¥86.”。模型回答“总额 86 元”。', best: 'input',
      why: '可见证据显示金额在进入模型前就被裁掉了，后面的环节再强也无法恢复缺失的像素。先检查输入处理（裁剪、缩放、分辨率）。' },
    { id: 'order', title: '视频动作先后答反', ev: '证据：问“先拿杯子还是先开门？”。检查采样结果发现，送入模型的 4 帧时间顺序是 3、1、4、2，且没有时间戳。', best: 'input',
      why: '帧在进入模型前已经乱序，又没有时间标记，事件顺序信息丢在了输入阶段。先检查帧采样与排序（以及时间位置信息）。视觉表示中的时间位置编码是第二个值得查的地方。', also: ['repr'] },
    { id: 'draw', title: '要求画一只猫，只得到文字', ev: '证据：使用的是“视觉编码器 + 连接模块 + 语言模型”结构，输出词表里只有文字 token。', best: 'output',
      why: '这个结构没有图像输出路径。不是数据或推理的问题，而是需要图像生成模块，或可预测的图像 token 与解码器。' },
    { id: 'math', title: '数字读对，差额算错', ev: '证据：模型复述“A 店 ¥86.50，B 店 ¥72.00”完全正确，但回答“差 24.50 元”。', best: 'reason',
      why: '两个数字都读对了，说明输入、视觉表示和连接大概率没问题。错误发生在比较和计算，先检查回答过程。' },
  ];
  const wrap = $('.i13-cases', box);
  wrap.innerHTML = CASES.map((c, i) => `
    <div class="i13-case" data-case="${i}">
      <h5>案例 ${i + 1}：${c.title}</h5>
      <p class="i13-ev">${c.ev}</p>
      <p class="small">你会先检查哪个环节？</p>
      <div class="i13-opts" role="group" aria-label="选择环节">${Object.entries(STAGES).map(([k, v]) => `<button type="button" data-st="${k}">${v}</button>`).join('')}</div>
      <div class="i13-fb" hidden aria-live="polite" tabindex="-1"></div>
      <button type="button" class="link-btn i13-retry" hidden>重新选择</button>
    </div>`).join('');
  $$('.i13-case', wrap).forEach((el) => {
    const c = CASES[+el.dataset.case];
    const fb = $('.i13-fb', el), retry = $('.i13-retry', el);
    $$('[data-st]', el).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.st;
      const ok = k === c.best;
      const partial = (c.also || []).includes(k);
      $$('[data-st]', el).forEach((x) => { x.disabled = true; x.classList.toggle('is-correct', x.dataset.st === c.best); x.classList.toggle('is-wrong', x === b && !ok); });
      fb.innerHTML = `<p class="quiz-verdict">${ok ? '✓ 这是最值得先查的环节。' : partial ? '△ 也值得查，但不是第一步。' : `✗ 先查「${STAGES[c.best]}」更合适。`}</p><p>${c.why}</p>`;
      fb.hidden = false; retry.hidden = false; fb.focus({ preventScroll: true });
    }));
    retry.addEventListener('click', () => { $$('[data-st]', el).forEach((x) => { x.disabled = false; x.classList.remove('is-correct', 'is-wrong'); }); fb.hidden = true; retry.hidden = true; });
  });
}
