// Scan every animation of the action-models article for SVG labels that overlap each other or run outside
// their panel, at several moments of each timeline. Run against a preview build, for either language:
//   node scripts/svg-text-scan-action-models.cjs [url] [width]
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:4321/blog/from-prediction-to-action/';
const WIDTH = +(process.argv[3] || 1200);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
  await page.goto(URL, { waitUntil: 'networkidle' });
  const issues = await page.evaluate(() => {
    const out = [];
    const visible = (el) => {
      for (let n = el; n && n.tagName !== 'svg'; n = n.parentNode) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.15) return false;
      }
      return el.textContent.trim().length > 0;
    };
    // Box of a text in the svg's user space (getBBox ignores transforms, so map through getCTM ratios).
    const box = (el, svg) => {
      const r = el.getBoundingClientRect(), s = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      const k = vb.width / s.width;
      return { x: (r.left - s.left) * k + vb.x, y: (r.top - s.top) * k + vb.y, w: r.width * k, h: r.height * k };
    };
    for (const p of window.__kb.players) {
      const svg = p.fig.querySelector('svg.stage');
      const times = new Set([p.duration]);
      p.keys.forEach((k, i) => { const next = p.keys[i + 1] ? p.keys[i + 1].t : p.duration; times.add(Math.max(0, next - 0.05)); times.add((k.t + next) / 2); });
      p.pause(true);
      for (const t of [...times].sort((a, b) => a - b)) {
        p.seek(t);
        const vb = svg.viewBox.baseVal;
        const texts = [...svg.querySelectorAll('text')].filter(visible).map((el) => ({ el, b: box(el, svg), s: el.textContent.trim() }));
        for (const a of texts) {
          if (a.b.x < vb.x - 1 || a.b.y < vb.y - 1 || a.b.x + a.b.w > vb.x + vb.width + 1 || a.b.y + a.b.h > vb.y + vb.height + 1)
            out.push(`${p.fig.id} t=${t.toFixed(2)} outside viewBox: "${a.s}"`);
        }
        for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
          const A = texts[i].b, B = texts[j].b;
          const ix = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), iy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
          if (ix > 2 && iy > 3) {
            const frac = (ix * iy) / Math.min(A.w * A.h, B.w * B.h);
            if (frac > 0.12) out.push(`${p.fig.id} t=${t.toFixed(2)} overlap ${(frac * 100).toFixed(0)}%: "${texts[i].s}" × "${texts[j].s}"`);
          }
        }
      }
    }
    // Labs at their default state (their SVGs are redrawn on input, so this covers the first view).
    for (const svg of document.querySelectorAll('svg.lab-viz')) {
      const vb = svg.viewBox.baseVal, id = svg.closest('.lab').id;
      const texts = [...svg.querySelectorAll('text')].filter(visible).map((el) => ({ el, b: box(el, svg), s: el.textContent.trim() }));
      for (const a of texts) if (a.b.x < vb.x - 1 || a.b.x + a.b.w > vb.x + vb.width + 1) out.push(`${id} outside viewBox: "${a.s}"`);
      for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
        const A = texts[i].b, B = texts[j].b;
        const ix = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), iy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
        if (ix > 2 && iy > 3 && (ix * iy) / Math.min(A.w * A.h, B.w * B.h) > 0.12) out.push(`${id} overlap: "${texts[i].s}" × "${texts[j].s}"`);
      }
    }
    return [...new Set(out)];
  });
  console.log(issues.join('\n') || 'no overlaps or overflow found');
  console.log(`${issues.length} issue(s) at width ${WIDTH}`);
  await browser.close();
  process.exitCode = issues.length ? 1 : 0;
})();
