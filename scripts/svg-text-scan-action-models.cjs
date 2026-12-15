// Scan the action-models article's SVGs for labels that collide, at many states:
//   * every animation, at several moments of its timeline;
//   * the dependency graph (#cmap);
//   * every lab: its default state, each slider at min / middle / max, each segmented button,
//     each checkbox, and each one-shot button (not the ▶ play buttons), resetting in between.
// Checks per state:
//   1. text over text (overlap > 12% of the smaller box);
//   2. text outside the viewBox;
//   3. text that starts inside a box (rect) but spills over its edge (node titles, cells, label pills);
//   4. labs and the graph only: text crossed by an axis, arrow or graph edge.
// Run against a preview build, for either language:
//   node scripts/svg-text-scan-action-models.cjs [url] [width]
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:4321/blog/from-prediction-to-action/';
const WIDTH = +(process.argv[3] || 1200);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const issues = await page.evaluate(() => {
    const out = [];
    const visible = (el) => {
      for (let n = el; n && n.nodeType === 1; n = n.parentNode) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.15) return false;
        if (n.tagName === 'svg') break;
      }
      const r = el.getBoundingClientRect();
      return el.tagName === 'text' ? r.width > 0 && r.height > 0 : r.width > 0 || r.height > 0; // lines can be 0 wide
    };
    // Screen → svg user units.
    const toUser = (svg) => {
      const s = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = vb.width / s.width;
      return (x, y) => [(x - s.left) * k + vb.x, (y - s.top) * k + vb.y];
    };
    const box = (el, U) => {
      const r = el.getBoundingClientRect();
      const [x, y] = U(r.left, r.top), [x2, y2] = U(r.right, r.bottom);
      return { x, y, w: x2 - x, h: y2 - y };
    };
    // Points of a line or path, in user units.
    const pts = (el, U) => {
      const M = el.getScreenCTM();
      const P = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(M); return U(q.x, q.y); };
      if (el.tagName === 'line') {
        const a = P(+el.getAttribute('x1'), +el.getAttribute('y1')), b = P(+el.getAttribute('x2'), +el.getAttribute('y2'));
        const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
        return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
      }
      const L = el.getTotalLength(), n = Math.max(2, Math.ceil(L / 2));
      return Array.from({ length: n + 1 }, (_, i) => { const q = el.getPointAtLength((L * i) / n); return P(q.x, q.y); });
    };
    // A line is drawn only up to its dash offset when it animates in; treat a fully hidden one as absent.
    const drawn = (el) => !(el.getAttribute('stroke-dashoffset') && +el.getAttribute('stroke-dashoffset') > 0.5);

    function scan(svg, tag, withLines) {
      const U = toUser(svg), vb = svg.viewBox.baseVal;
      const texts = [...svg.querySelectorAll('text')].filter((el) => visible(el) && el.textContent.trim())
        .map((el) => ({ el, b: box(el, U), s: el.textContent.trim() }));
      for (const a of texts) {
        if (a.b.x < vb.x - 1 || a.b.y < vb.y - 1 || a.b.x + a.b.w > vb.x + vb.width + 1 || a.b.y + a.b.h > vb.y + vb.height + 1)
          out.push(`${tag} outside viewBox: "${a.s}"`);
      }
      for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
        const A = texts[i].b, B = texts[j].b;
        const ix = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), iy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
        if (ix > 2 && iy > 3) {
          const frac = (ix * iy) / Math.min(A.w * A.h, B.w * B.h);
          if (frac > 0.12) out.push(`${tag} overlap ${(frac * 100).toFixed(0)}%: "${texts[i].s}" × "${texts[j].s}"`);
        }
      }
      // 3. text that begins inside a rect must end inside it (ignore panel frames and backgrounds).
      const rects = [...svg.querySelectorAll('rect')].filter((r) => visible(r) && !r.classList.contains('pn-box') && !r.classList.contains('bar'))
        .map((r) => ({ r, b: box(r, U) })).filter(({ b }) => b.w > 12 && b.h > 12 && b.w < vb.width * 0.95);
      for (const t of texts) {
        const cx = t.b.x + t.b.w / 2, cy = t.b.y + t.b.h / 2;
        for (const { r, b } of rects) {
          if (cx < b.x || cx > b.x + b.w || cy < b.y || cy > b.y + b.h) continue;
          const over = Math.max(b.x - t.b.x, t.b.x + t.b.w - (b.x + b.w));
          if (over > 1.5 && t.b.h < b.h + 4) out.push(`${tag} spills ${over.toFixed(0)}px out of its box: "${t.s}"`);
        }
      }
      if (!withLines) return;
      // 4. text crossed by an axis, arrow shaft or graph edge (box shrunk 1.5px so touching is fine).
      const lines = [...svg.querySelectorAll('line.axis, .arrow line, .cm-edge path, line.ln')].filter((l) => visible(l) && drawn(l));
      for (const l of lines) {
        const P = pts(l, U);
        for (const t of texts) {
          if (t.el.closest('.cm-elab')) continue; // edge labels are pills drawn on purpose over their own edge
          const b = t.b, m = 1.5;
          if (P.some(([x, y]) => x > b.x + m && x < b.x + b.w - m && y > b.y + m + 1 && y < b.y + b.h - m - 1)) {
            const what = l.tagName === 'path' ? 'graph edge' : l.classList.contains('axis') ? 'axis' : l.closest('.arrow') ? 'arrow' : 'line';
            out.push(`${tag} ${what} crosses: "${t.s}"`);
          }
        }
      }
    }

    // Animations at keyframe moments.
    for (const p of window.__kb.players) {
      const svg = p.fig.querySelector('svg.stage');
      const times = new Set([p.duration]);
      p.keys.forEach((k, i) => { const next = p.keys[i + 1] ? p.keys[i + 1].t : p.duration; times.add(Math.max(0, next - 0.05)); times.add((k.t + next) / 2); });
      p.pause(true);
      for (const t of [...times].sort((a, b) => a - b)) { p.seek(t); scan(svg, `${p.fig.id} t=${t.toFixed(2)}`, false); }
    }
    // Dependency graph (hidden on phones, where a text list replaces it).
    const cm = document.querySelector('#cmap svg');
    if (cm && visible(cm)) scan(cm, 'cmap', true);
    // Include the optional cache lab while it is visible.
    document.querySelector('#cache-lab').closest('details').open = true;
    // Labs across their controls.
    for (const lab of document.querySelectorAll('.lab')) {
      const svg = lab.querySelector('svg.lab-viz');
      if (!svg) continue;
      const reset = lab.querySelector('button[class*="-reset"]');
      const doReset = () => reset && reset.click();
      const states = [['default', () => {}]];
      for (const r of lab.querySelectorAll('input[type=range]')) {
        const lo = +r.min, hi = +r.max, st = +r.step || 1, mid = lo + Math.round((hi - lo) / 2 / st) * st;
        for (const v of [lo, mid, hi]) states.push([`${r.getAttribute('aria-label') || 'slider'}=${v}`, () => { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }]);
      }
      for (const b of lab.querySelectorAll('.seg-ctl button')) states.push([`[${b.textContent.trim()}]`, () => b.click()]);
      for (const c of lab.querySelectorAll('input[type=checkbox]')) states.push([`☑ ${c.parentNode.textContent.trim().slice(0, 12)}`, () => { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }]);
      for (const b of lab.querySelectorAll('.lab-bar .btn')) {
        if (b === reset || /▶|play|播放/i.test(b.textContent)) continue;
        states.push([`(${b.textContent.trim().slice(0, 14)})`, () => b.click()]);
      }
      for (const [name, act] of states) {
        doReset(); act();
        if (!visible(svg)) continue;
        scan(svg, `${lab.id} ${name}`, true);
      }
      // A few combined I02 states: masked + each preset angle + cross-attention.
      if (lab.id === 'I02') {
        const mask = lab.querySelector('.i02-mask'), r = lab.querySelector('input[type=range]');
        for (const v of [0, 5, 30, 45, 60, 85, 90]) for (const m of [false, true]) {
          doReset(); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true }));
          mask.checked = m; mask.dispatchEvent(new Event('change', { bubbles: true }));
          lab.querySelectorAll('.i02-src button')[1].click();
          scan(svg, `I02 φ=${v} mask=${m} cross`, true);
        }
      }
      doReset();
    }
    return [...new Set(out)];
  });
  console.log(issues.join('\n') || 'no overlaps, overflow or crossings found');
  console.log(`${issues.length} issue(s) at width ${WIDTH}`);
  await browser.close();
  process.exitCode = issues.length ? 1 : 0;
})();
