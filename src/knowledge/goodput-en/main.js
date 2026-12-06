// Entry point for the interactive Goodput article.
import { initPlayers, pauseFigure } from './engine.js';
import { A00, A01, A02, A03, A04, A05, A06, A07, A08, A09 } from './anims.js';
import {
  initQuizzes, initGlossary, initToc, initConceptMap,
  initI01, initI02, initI03, initI04, initI05, initI06, initI07, initI08, initI09,
} from './widgets.js';

function boot() {
  const root = document.querySelector('.kb.gp');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  root.classList.add('js');
  const players = initPlayers({ A00, A01, A02, A03, A04, A05, A06, A07, A08, A09 }, root);
  const inits = [initQuizzes, initGlossary, initToc, initConceptMap,
    initI01, initI02, initI03, initI04, initI05, initI06, initI07, initI08, initI09];
  for (const fn of inits) {
    try { fn(); } catch (err) { console.error('init failed', fn.name, err); }
  }
  // Manual exploration in a lab pauses the matching animation so it never overrides the reader's input.
  root.querySelectorAll('.lab[id^="I"]').forEach((lab) => {
    const fig = 'A' + lab.id.slice(1);
    const stop = () => pauseFigure(fig);
    ['pointerdown', 'keydown', 'input'].forEach((ev) => lab.addEventListener(ev, stop));
  });
  window.__kb = { players };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
