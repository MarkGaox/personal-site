// Entry point for the Chinese edition of "Why a VAE needs two loss terms" (VAE 为什么需要两项损失).
// The timeline player, glossary search and table of contents come from ../shared/.
import { initPlayers, pauseFigure } from '../shared/engine.js';
import { initGlossary, initToc } from '../shared/glossary-toc.js';
import { A00, A01, A02, A03, A04, A05, A06 } from './anims-a.js';
import { A07, A08, A09, A10, A11, A12 } from './anims-b.js';
import {
  initQuizzes, initDeriv, initI00, initI01, initI02, initI03, initI04, initI05, initI06,
  initI07, initI08, initI09, initI10, initI11, initI12,
} from './widgets.js';

function boot() {
  const root = document.querySelector('.kb.vae');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  root.classList.add('js');
  const players = initPlayers({ A00, A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12 }, root);
  const inits = [initQuizzes, initGlossary, initToc, initDeriv, initI00, initI01, initI02, initI03, initI04, initI05,
    initI06, initI07, initI08, initI09, initI10, initI11, initI12];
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
