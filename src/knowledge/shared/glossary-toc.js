// Glossary search and the table of contents with its reading-progress bar, shared by timeline articles.
import { clamp, uiStrings } from './engine.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };

export function initGlossary() {
  const input = $('#glossary-search');
  const rows = $$('#glossary tbody tr');
  const count = $('#glossary-count');
  const ui = uiStrings(input || $('#glossary') || $('.kb.am'));
  if (input) {
    const run = () => {
      const q = input.value.trim().toLowerCase();
      let n = 0;
      rows.forEach((r) => { const hit = !q || r.textContent.toLowerCase().includes(q); r.hidden = !hit; if (hit) n++; });
      count.textContent = q ? ui.termsFound(n) : ui.terms(rows.length);
    };
    input.addEventListener('input', run);
    run();
  }
  let from = null;
  $$('.am a.term').forEach((a) => a.addEventListener('click', () => {
    from = a;
    const row = document.getElementById(a.getAttribute('href').slice(1));
    if (!row) return;
    if (input && row.hidden) { input.value = ''; input.dispatchEvent(new Event('input')); }
    $$('.term-back').forEach((x) => x.remove());
    const back = h(`<button type="button" class="term-back">${ui.back}</button>`);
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

export function initToc() {
  const links = $$('.am .kb-toc a');
  const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const d = $('.am .kb-toc-d');
  const mq = window.matchMedia('(min-width: 1320px)');
  const sync = () => { if (d) d.open = mq.matches; };
  sync();
  if (mq.addEventListener) mq.addEventListener('change', sync);
  // reading progress
  const bar = $('.am .progress');
  const root = $('.kb.am');
  if (bar && root) {
    let pending = false;
    const upd = () => {
      pending = false;
      const r = root.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      bar.style.setProperty('--read', total > 0 ? clamp(-r.top / total).toFixed(4) : '1');
    };
    window.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }
  if (!('IntersectionObserver' in window) || !targets.length) return;
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
    });
    const on = $('.kb-toc a[aria-current]');
    if (on) $('.kb-toc').scrollTop = on.offsetTop - window.innerHeight / 3;
  }, { rootMargin: '-15% 0px -75% 0px' });
  targets.forEach((t) => io.observe(t));
}
