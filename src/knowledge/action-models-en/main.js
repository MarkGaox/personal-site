// Entry point for the English edition of the interactive article “From Prediction to Action”.
import { A08, initChunkLab } from '../action-models/action-trace.js';
import { initPlayers, pauseFigure } from './engine.js';
import { A00, A01, A02, A03, A04 } from './anims-a.js';
import { A05, A06, A07, A09 } from './anims-b.js';
import {
  initQuizzes, initGlossary, initToc, initConceptMap, initFinal,
  initI01, initI02, initI03, initI04, initI05, initI06, initI07, initCacheLab, initI09,
} from './widgets.js';

function boot() {
  const root = document.querySelector('.kb.am');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  root.classList.add('js');
  const players = initPlayers({ A00, A01, A02, A03, A04, A05, A06, A07, A08, A09 }, root);
  const inits = [initChunkLab, initQuizzes, initGlossary, initToc, initConceptMap, initFinal,
    initI01, initI02, initI03, initI04, initI05, initI06, initI07, initCacheLab, initI09];
  for (const fn of inits) {
    try { fn(); } catch (err) { console.error('init failed', fn.name, err); }
  }
  // Exploring a lab pauses the matching animation, so its next frame never overrides the reader's input.
  root.querySelectorAll('.lab[id^="I"]').forEach((lab) => {
    const fig = 'A' + lab.id.slice(1);
    const stop = () => pauseFigure(fig);
    ['pointerdown', 'keydown', 'input'].forEach((ev) => lab.addEventListener(ev, stop));
  });
  window.__kb = { players };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
