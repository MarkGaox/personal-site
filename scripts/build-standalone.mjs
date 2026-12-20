// Bundle an interactive knowledge article into one self-contained HTML file.
// Usage: node scripts/build-standalone.mjs [article] [output.html]
//   article: multimodality (default) | goodput | multimodality-en | goodput-en | action-models | action-models-en | vae-en
// The page uses the same article.html / article.css / *.js that the site uses.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'rolldown';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ARTICLES = {
  multimodality: {
    title: '多模态模型如何看懂图片和视频',
    description: '跟着 Stanford CS336 Lecture 17，用原理动画和动手区理解多模态模型。',
    meta: '交互式知识库文章 · Stanford CS336 Lecture 17 学习笔记',
  },
  goodput: {
    title: 'Goodput与ML系统效率 从Google的三层指标到时间 成本和能耗',
    description: '以 Google 2024 年的 ML Productivity Goodput 为主线，用原理动画和动手区理解 Scheduling、Runtime、Program 三层与时间、成本、能耗。',
    meta: '交互式知识库文章 · 以 Google ML Productivity Goodput（2024-04-10）为主线',
  },
  'action-models': {
    title: '从预测到行动：深度学习、Flow Matching、VLA 与世界模型',
    description: '以“机器人绕过箱子到对面”为贯穿案例，用 10 段原理动画和 9 个动手区，从损失与 Attention 走到 Flow Matching、蒸馏、GRPO、VLA 与潜在世界模型。',
    meta: '交互式通用课程 · 资料核对 2026-12-14 · 所有数值为本地计算的教学算例',
  },
  'action-models-en': {
    lang: 'en',
    title: 'From prediction to action: deep learning, Flow Matching, VLAs and world models',
    description: 'One running example, a robot going around a box, with 10 process animations and 9 hands-on labs: from loss and attention to Flow Matching, distillation, GRPO, VLAs and latent world models.',
    meta: 'Interactive course · sources checked 2026-12-14 · every number is a teaching example computed locally',
    // Shares the Chinese edition's stylesheet; its own article.css only overrides the CSS-generated labels.
    css: ['../action-models/article.css', 'article.css'],
  },
  'vae-en': {
    lang: 'en',
    title: 'Why a VAE needs two loss terms',
    description: 'From one bright pixel to KL divergence, the ELBO, and a PyTorch training step, with 13 animations and 14 labs.',
    meta: 'Interactive article · every number is a teaching example computed locally',
    css: ['../../../node_modules/katex/dist/katex.min.css', '../action-models/article.css', '../action-models-en/article.css', 'article.css'],
    // Formulas are typeset at build time; the standalone page loads KaTeX's fonts from its CDN.
    math: true,
  },
  'multimodality-en': {
    lang: 'en',
    title: 'How multimodal models understand images and video',
    description: 'Follow Stanford CS336 Lecture 17 and learn how multimodal models work, with process animations and hands-on labs.',
    meta: 'Interactive knowledge article · notes on Stanford CS336 Lecture 17',
  },
  'goodput-en': {
    lang: 'en',
    title: "Goodput and ML system efficiency: from Google's three-layer metric to time, cost and energy",
    description: "Built around Google's 2024 ML Productivity Goodput: process animations and hands-on labs for the Scheduling, Runtime and Program layers, and for time, cost and energy.",
    meta: 'Interactive knowledge article · built around Google ML Productivity Goodput (2024-04-10)',
  },
};
// Backwards compatible: a single argument ending in .html is the output path for multimodality.
let [name, outArg] = process.argv.slice(2);
if (name && name.endsWith('.html')) { outArg = name; name = undefined; }
name = name || 'multimodality';
const article = ARTICLES[name];
if (!article) throw new Error(`unknown article "${name}"; choose one of ${Object.keys(ARTICLES).join(', ')}`);
const dir = resolve(root, 'src/knowledge', name);
const out = resolve(outArg || resolve(root, `standalone/${name}.html`));

const bundle = await build({
  input: resolve(dir, 'main.js'),
  write: false,
  output: { format: 'iife', minify: false },
});
const js = bundle.output[0].code;
const [html, ...cssParts] = await Promise.all([
  readFile(resolve(dir, 'article.html'), 'utf8'),
  ...(article.css || ['article.css']).map((f) => readFile(resolve(dir, f), 'utf8')),
]);
let css = cssParts.join('\n');
let body = html;
if (article.math) {
  const { renderMath } = await import(pathToFileURL(resolve(dir, 'math.mjs')).href);
  const { version } = JSON.parse(await readFile(resolve(root, 'node_modules/katex/package.json'), 'utf8'));
  body = renderMath(html);
  css = css.replace(/url\(fonts\//g, `url(https://cdn.jsdelivr.net/npm/katex@${version}/dist/fonts/`);
}

// Minimal copy of the site's design tokens so the page looks the same on its own.
const base = `
:root { --bg:#fbfbfa; --surface:#fff; --text:#18181b; --muted:#71717a; --faint:#a1a1aa; --border:#ececee; --hover:#f3f3f4;
  --accent:#ff5b2e; --code-bg:#f4f4f5; --shadow:0 1px 2px rgba(24,24,27,.04),0 4px 16px rgba(24,24,27,.04);
  --sans:'Inter',ui-sans-serif,system-ui,-apple-system,sans-serif; --mono:'JetBrains Mono',ui-monospace,'SF Mono',Menlo,monospace; color-scheme:light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { --bg:#0b0b0c; --surface:#141416; --text:#f4f4f5; --muted:#a1a1aa; --faint:#6b6b73; --border:#232327; --hover:#18181b; --code-bg:#161618; --shadow:0 1px 2px rgba(0,0,0,.4); color-scheme:dark; } }
:root[data-theme='dark'] { --bg:#0b0b0c; --surface:#141416; --text:#f4f4f5; --muted:#a1a1aa; --faint:#6b6b73; --border:#232327; --hover:#18181b; --code-bg:#161618; --shadow:0 1px 2px rgba(0,0,0,.4); color-scheme:dark; }
*,*::before,*::after { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--text); font-family:var(--sans); -webkit-font-smoothing:antialiased; }
svg { max-width:100%; display:block; }
:focus-visible { outline:2px solid var(--accent); outline-offset:3px; border-radius:6px; }
.column { width:100%; max-width:42rem; margin-inline:auto; padding:clamp(3rem,10vh,6rem) 1rem 6rem; }
.page-title { font-size:clamp(1.75rem,1.35rem + 1.8vw,2.4rem); letter-spacing:-.02em; line-height:1.2; margin:0; font-weight:650; }
.page-meta { color:var(--faint); font-size:.9rem; margin:.8rem 0 2rem; }
.sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
`;

const page = `<!doctype html>
<html lang="${article.lang || 'zh-CN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${article.title}</title>
<meta name="description" content="${article.description}">
<style>${base}
${css}</style>
</head>
<body>
<main class="column">
<h1 class="page-title">${article.title}</h1>
<p class="page-meta">${article.meta}</p>
${body}
</main>
<script>${js.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>
`;
await mkdir(dirname(out), { recursive: true });
await writeFile(out, page);
console.log('wrote', out, (page.length / 1024).toFixed(0) + ' KB');
