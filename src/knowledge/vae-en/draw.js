// Shared drawing vocabulary for the VAE article: the same pixel, the same switch and the same line styles
// in every animation and lab. Built on the timeline engine of the action-models article.
import { s, op, prog, rect, T } from '../action-models-en/engine.js';

export const sc = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
export const fade = (el, t, a, b) => op(el, prog(t, a, b));
/** Fixed decimals with a real minus sign. Rounding happens here and nowhere earlier. */
export const fx = (x, d = 4) => {
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '−∞';
  const v = (+x).toFixed(d);
  return (Number(v) === 0 ? (0).toFixed(d) : v).replace('-', '−');
};
export const pct = (a, d = 1) => `${(a * 100).toFixed(d)}%`;

/** Observation x: a small square with BRIGHT / DARK written under it. */
export function pixel(parent, x, y, size, bright, label = true) {
  const g = s('g', { class: 'px' }, parent);
  rect(g, x, y, size, size, { class: bright ? 'px-bright' : 'px-dark' });
  if (label) T(g, x + size / 2, y + size + 14, bright ? 'BRIGHT' : 'DARK', 'tag', 'middle');
  return g;
}
/** Hidden variable z: a switch with ON / OFF written under it. */
export function sw(parent, x, y, on, label = true) {
  const g = s('g', { class: 'sw' + (on ? ' is-on' : '') }, parent);
  rect(g, x, y, 46, 22, { rx: 11, class: 'sw-box' });
  s('circle', { cx: on ? x + 35 : x + 11, cy: y + 11, r: 7, class: 'sw-knob' }, g);
  if (label) T(g, x + 23, y + 37, on ? 'ON' : 'OFF', 'tag', 'middle');
  return g;
}
/** The light: a bulb with rays when it is on. */
export function lamp(parent, x, y, on) {
  const g = s('g', { class: 'lamp' + (on ? ' is-on' : '') }, parent);
  if (on) for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    s('line', { x1: x + 15 * Math.cos(a), y1: y + 15 * Math.sin(a), x2: x + 21 * Math.cos(a), y2: y + 21 * Math.sin(a), class: 'lamp-ray' }, g);
  }
  s('circle', { cx: x, cy: y, r: 11, class: 'lamp-bulb' }, g);
  return g;
}
/** A line of text made of differently coloured runs: parts = [[text, class], …]. */
export function TS(parent, x, y, parts, cls = 'eq', anchor = 'start') {
  const t = s('text', { x, y, class: cls, 'text-anchor': anchor }, parent);
  for (const [text, c] of parts) s('tspan', { class: c || undefined, text }, t);
  return t;
}
/** Rounded box with one centred line of text. */
export function box(parent, x, y, w, h, text, cls = 'box', tcls = 'lbl-s') {
  const g = s('g', {}, parent);
  g.box = rect(g, x, y, w, h, { rx: 8, class: cls });
  g.label = T(g, x + w / 2, y + h / 2 + 4.5, text, tcls, 'middle');
  return g;
}
/** Horizontal bar whose width is set later with setW. */
export function bar(parent, x, y, h, cls) {
  const el = rect(parent, x, y, 0, h, { class: cls });
  el.x0 = x;
  return el;
}
export function setW(el, w, x = el.x0) {
  el.setAttribute('x', (w < 0 ? x + w : x).toFixed(2));
  el.setAttribute('width', Math.abs(w).toFixed(2));
}
