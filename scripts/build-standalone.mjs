// Bundle an interactive knowledge article into one self-contained HTML file.
// Usage: node scripts/build-standalone.mjs [output.html]
// The page uses the same article.html / article.css / *.js that the site uses.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'rolldown';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, 'src/knowledge/multimodality');
const out = resolve(process.argv[2] || resolve(root, 'standalone/multimodality.html'));

const bundle = await build({
  input: resolve(dir, 'main.js'),
  write: false,
  output: { format: 'iife', minify: false },
});
const js = bundle.output[0].code;
const [html, css] = await Promise.all([
  readFile(resolve(dir, 'article.html'), 'utf8'),
  readFile(resolve(dir, 'article.css'), 'utf8'),
]);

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
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>多模态模型如何看懂图片和视频</title>
<meta name="description" content="跟着 Stanford CS336 Lecture 17，用原理动画和动手区理解多模态模型。">
<style>${base}
${css}</style>
</head>
<body>
<main class="column">
<h1 class="page-title">多模态模型如何看懂图片和视频</h1>
<p class="page-meta">交互式知识库文章 · Stanford CS336 Lecture 17 学习笔记</p>
${html}
</main>
<script>${js.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>
`;
await mkdir(dirname(out), { recursive: true });
await writeFile(out, page);
console.log('wrote', out, (page.length / 1024).toFixed(0) + ' KB');
