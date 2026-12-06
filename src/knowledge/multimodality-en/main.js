// Entry point for the interactive multimodality article.
import { initPlayers } from './engine.js';
import { A00, A01, A02, A03, A04, A05, A06 } from './anims1.js';
import { A07, A08, A09, A10, A11, A12 } from './anims2.js';
import {
  initQuizzes, initGlossary, initToc, initI00, initI01, initI02, initI03, initI04, initI05,
  initI06, initI07, initI08, initI09, initI10, initI11, initI12, initI13,
} from './widgets.js';

function boot() {
  const root = document.querySelector('.kb');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  root.classList.add('js');
  const players = initPlayers({ A00, A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12 }, root);
  const inits = [initQuizzes, initGlossary, initToc, () => initI00(players), initI01, initI02, initI03, initI04,
    initI05, initI06, initI07, initI08, initI09, initI10, initI11, initI12, initI13];
  for (const fn of inits) {
    try { fn(); } catch (err) { console.error('init failed', fn.name, err); }
  }
  window.__kb = { players };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
