// Typesets the article's formulas at build time with KaTeX, so they read without JavaScript.
// The article source marks inline math as \( … \) and display math as \[ … \].
// KaTeX also emits MathML with the TeX source as an annotation, which keeps each formula copyable.
import katex from 'katex';

const render = (tex, displayMode) => katex.renderToString(tex.trim(), { displayMode, throwOnError: true, strict: 'error', output: 'htmlAndMathml' });

export function renderMath(html) {
  return html
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => `<div class="math-d" role="math" tabindex="0">${render(tex, true)}</div>`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => render(tex, false));
}
