// Drawing vocabulary for the Chinese edition of the VAE article. Everything comes from ../vae-en/draw.js;
// only the two helpers that write a word under their shape are redefined here with Chinese labels.
import { s, rect, T } from '../shared/engine.js';

export * from '../vae-en/draw.js';

/** Observation x: a small square with 亮 / 暗 written under it. */
export function pixel(parent, x, y, size, bright, label = true) {
  const g = s('g', { class: 'px' }, parent);
  rect(g, x, y, size, size, { class: bright ? 'px-bright' : 'px-dark' });
  if (label) T(g, x + size / 2, y + size + 14, bright ? '亮' : '暗', 'tag', 'middle');
  return g;
}
/** Hidden variable z: a switch with 开 / 关 written under it. */
export function sw(parent, x, y, on, label = true) {
  const g = s('g', { class: 'sw' + (on ? ' is-on' : '') }, parent);
  rect(g, x, y, 46, 22, { rx: 11, class: 'sw-box' });
  s('circle', { cx: on ? x + 35 : x + 11, cy: y + 11, r: 7, class: 'sw-knob' }, g);
  if (label) T(g, x + 23, y + 37, on ? '开' : '关', 'tag', 'middle');
  return g;
}
