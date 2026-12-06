// Hand-made illustrations (menu, cat, dog, car, receipt, cups, scenery, ball).
// Each function adds a <g id> to <defs> so it can be reused and cut into patches.
import { s } from './engine.js';

function frame(g, w, h, fill = '#f6efe3') {
  s('rect', { x: 0, y: 0, width: w, height: h, rx: 0, fill }, g);
}

export function defMenu(svg, id, w = 180, h = 200) {
  const g = s('g', { id }, svg.querySelector('defs'));
  frame(g, w, h, '#fff8ec');
  s('rect', { x: 8, y: 8, width: w - 16, height: h - 16, fill: 'none', stroke: '#c9a46b', 'stroke-width': 2 }, g);
  s('text', { x: w / 2, y: 44, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, fill: '#5b3a1a', text: 'MENU' }, g);
  s('line', { x1: 30, y1: 58, x2: w - 30, y2: 58, stroke: '#c9a46b', 'stroke-width': 1.5 }, g);
  // bowl icons
  const bowl = (y, color) => {
    s('path', { d: `M22 ${y} h28 a14 14 0 0 1 -28 0 Z`, fill: color }, g);
    s('path', { d: `M28 ${y - 4} q4 -8 8 0 q4 -8 8 0`, fill: 'none', stroke: '#b98a55', 'stroke-width': 1.5 }, g);
  };
  bowl(96, '#e08a3c');
  bowl(150, '#f1d9a8');
  s('text', { x: 60, y: 102, 'font-size': 19, fill: '#3b2a1a', text: 'Pho' }, g);
  s('text', { x: w - 18, y: 102, 'text-anchor': 'end', 'font-size': 19, 'font-weight': 700, fill: '#3b2a1a', text: '¥18' }, g);
  s('text', { x: 60, y: 156, 'font-size': 19, fill: '#3b2a1a', text: 'Rice' }, g);
  s('text', { x: w - 18, y: 156, 'text-anchor': 'end', 'font-size': 19, 'font-weight': 700, fill: '#3b2a1a', text: '¥12' }, g);
  return g;
}

/** Curled-up sleeping cat on a cushion */
export function defCat(svg, id, w = 160, h = 160, opts = {}) {
  const g = s('g', { id }, svg.querySelector('defs'));
  frame(g, w, h, opts.bg || '#e9f0f6');
  const k = w / 160;
  const G = s('g', { transform: `scale(${k})` }, g);
  s('rect', { x: 0, y: 112, width: 160, height: 48, fill: '#d9cbb5' }, G);
  s('ellipse', { cx: 82, cy: 120, rx: 62, ry: 16, fill: '#b9584f' }, G);
  s('ellipse', { cx: 86, cy: 98, rx: 46, ry: 26, fill: opts.fur || '#f0a24a' }, G); // body
  s('path', { d: 'M128 104 q22 4 10 -22', fill: 'none', stroke: opts.fur || '#f0a24a', 'stroke-width': 9, 'stroke-linecap': 'round' }, G); // tail
  s('circle', { cx: 50, cy: 88, r: 22, fill: opts.fur || '#f0a24a' }, G); // head
  s('path', { d: 'M33 76 L36 56 L49 70 Z', fill: opts.fur || '#f0a24a' }, G);
  s('path', { d: 'M56 68 L66 52 L70 74 Z', fill: opts.fur || '#f0a24a' }, G);
  s('path', { d: 'M38 74 L39 63 L46 71 Z', fill: '#f6c9a8' }, G);
  // stripes
  s('path', { d: 'M86 74 q4 10 0 20 M100 76 q4 10 0 20 M114 82 q3 8 0 16', fill: 'none', stroke: '#c46f22', 'stroke-width': 3, 'stroke-linecap': 'round' }, G);
  // closed eyes
  s('path', { d: 'M40 88 q4 4 8 0 M54 88 q4 4 8 0', fill: 'none', stroke: '#4a2c14', 'stroke-width': 2, 'stroke-linecap': 'round' }, G);
  s('circle', { cx: 51, cy: 95, r: 2, fill: '#c0504d' }, G);
  if (!opts.noZ) {
    s('text', { x: 80, y: 48, 'font-size': 16, 'font-weight': 700, fill: '#6f8db0', text: 'z' }, G);
    s('text', { x: 92, y: 34, 'font-size': 20, 'font-weight': 700, fill: '#6f8db0', text: 'Z' }, G);
  }
  return g;
}

export function defDog(svg, id, w = 120, h = 120) {
  const g = s('g', { id }, svg.querySelector('defs'));
  frame(g, w, h, '#eef4e6');
  const G = s('g', { transform: `scale(${w / 120})` }, g);
  s('rect', { x: 0, y: 92, width: 120, height: 28, fill: '#b7cf8f' }, G);
  s('ellipse', { cx: 66, cy: 78, rx: 34, ry: 18, fill: '#a87648' }, G);
  s('rect', { x: 42, y: 86, width: 8, height: 18, fill: '#a87648' }, G);
  s('rect', { x: 82, y: 86, width: 8, height: 18, fill: '#a87648' }, G);
  s('circle', { cx: 36, cy: 58, r: 18, fill: '#a87648' }, G);
  s('ellipse', { cx: 24, cy: 58, rx: 7, ry: 14, fill: '#6b4526' }, G);
  s('ellipse', { cx: 28, cy: 66, rx: 9, ry: 6, fill: '#e3c7a2' }, G);
  s('circle', { cx: 22, cy: 64, r: 3, fill: '#222' }, G);
  s('circle', { cx: 38, cy: 54, r: 2.5, fill: '#222' }, G);
  s('path', { d: 'M100 72 q12 -10 8 -22', fill: 'none', stroke: '#a87648', 'stroke-width': 6, 'stroke-linecap': 'round' }, G);
  return g;
}

export function defCar(svg, id, w = 120, h = 120) {
  const g = s('g', { id }, svg.querySelector('defs'));
  frame(g, w, h, '#eef0f6');
  const G = s('g', { transform: `scale(${w / 120})` }, g);
  s('rect', { x: 0, y: 92, width: 120, height: 28, fill: '#9aa3b2' }, G);
  s('path', { d: 'M14 84 v-16 q0 -6 6 -8 l14 -4 l12 -16 h34 l16 18 l10 3 q6 2 6 8 v15 Z', fill: '#4f7cd6' }, G);
  s('path', { d: 'M48 44 h16 v14 h-26 Z M68 44 h12 l12 14 h-24 Z', fill: '#cfe1ff' }, G);
  s('circle', { cx: 36, cy: 86, r: 10, fill: '#222' }, G);
  s('circle', { cx: 92, cy: 86, r: 10, fill: '#222' }, G);
  s('circle', { cx: 36, cy: 86, r: 4, fill: '#bbb' }, G);
  s('circle', { cx: 92, cy: 86, r: 4, fill: '#bbb' }, G);
  return g;
}

export function defScenery(svg, id, w = 224, h = 224) {
  const g = s('g', { id }, svg.querySelector('defs'));
  const G = s('g', { transform: `scale(${w / 224} ${h / 224})` }, g);
  s('rect', { x: 0, y: 0, width: 224, height: 224, fill: '#bfe0f5' }, G);
  s('circle', { cx: 170, cy: 52, r: 24, fill: '#ffcf4a' }, G);
  s('path', { d: 'M0 150 Q60 100 120 140 T224 130 V224 H0 Z', fill: '#7cbf6a' }, G);
  s('path', { d: 'M0 180 Q80 150 150 175 T224 170 V224 H0 Z', fill: '#5aa555' }, G);
  s('rect', { x: 46, y: 128, width: 46, height: 38, fill: '#f4e3c3' }, G);
  s('path', { d: 'M40 130 L69 104 L98 130 Z', fill: '#c4523f' }, G);
  s('rect', { x: 63, y: 144, width: 12, height: 22, fill: '#7a4b2a' }, G);
  s('ellipse', { cx: 150, cy: 120, rx: 12, ry: 22, fill: '#3d8c46' }, G);
  s('rect', { x: 147, y: 138, width: 6, height: 18, fill: '#7a4b2a' }, G);
  s('path', { d: 'M20 40 q10 -10 20 0 q10 -8 18 2 h-38 Z', fill: '#fff' }, G);
  return g;
}

export const RECEIPT_LINES = [
  ['Veg noodles', '18.00'],
  ['Soy egg ×2', '6.00'],
  ['Soy milk', '5.50'],
  ['Pork rice', '32.00'],
  ['Cucumber', '12.00'],
  ['Tea ×2', '13.00'],
];
export const RECEIPT_TOTAL = '86.50';

export function defReceipt(svg, id, w = 120, h = 260) {
  const g = s('g', { id }, svg.querySelector('defs'));
  s('path', { d: `M0 0 H${w} V${h - 6} l-10 6 l-10 -6 l-10 6 l-10 -6 l-10 6 l-10 -6 l-10 6 l-10 -6 l-10 6 l-10 -6 l-10 6 l-10 -6 Z`, fill: '#fffdf7', stroke: '#d8d0bf' }, g);
  s('text', { x: w / 2, y: 22, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#333', text: 'CAFE RECEIPT' }, g);
  s('line', { x1: 8, y1: 30, x2: w - 8, y2: 30, stroke: '#bbb', 'stroke-dasharray': '3 2' }, g);
  RECEIPT_LINES.forEach(([a, b], i) => {
    const y = 50 + i * 24;
    s('text', { x: 8, y, 'font-size': 10.5, fill: '#333', text: a }, g);
    s('text', { x: w - 8, y, 'text-anchor': 'end', 'font-size': 10.5, fill: '#333', 'font-family': 'monospace', text: b }, g);
  });
  s('line', { x1: 8, y1: 200, x2: w - 8, y2: 200, stroke: '#bbb', 'stroke-dasharray': '3 2' }, g);
  s('text', { x: 8, y: 222, 'font-size': 12, 'font-weight': 700, fill: '#111', text: 'TOTAL' }, g);
  s('text', { x: w - 8, y: 222, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: '#111', 'font-family': 'monospace', text: '¥' + RECEIPT_TOTAL }, g);
  s('text', { x: w / 2, y: 242, 'text-anchor': 'middle', 'font-size': 8, fill: '#888', text: 'Thank you!' }, g);
  return g;
}

export function defCups(svg, id, w = 240, h = 150) {
  const g = s('g', { id }, svg.querySelector('defs'));
  const G = s('g', { transform: `scale(${w / 240} ${h / 150})` }, g);
  s('rect', { x: 0, y: 0, width: 240, height: 150, fill: '#f3ece2' }, G);
  s('rect', { x: 0, y: 112, width: 240, height: 38, fill: '#c89f74' }, G);
  // left cup: red mug
  s('path', { d: 'M28 62 h56 l-6 54 h-44 Z', fill: '#d9534f' }, G);
  s('path', { d: 'M82 74 q20 2 14 20 q-4 10 -16 10', fill: 'none', stroke: '#d9534f', 'stroke-width': 6 }, G);
  s('ellipse', { cx: 56, cy: 62, rx: 28, ry: 6, fill: '#a33d3a' }, G);
  // right cup: blue tall glass
  s('path', { d: 'M156 44 h44 l-5 72 h-34 Z', fill: '#7fb3e0' }, G);
  s('ellipse', { cx: 178, cy: 44, rx: 22, ry: 5, fill: '#5d93c4' }, G);
  s('rect', { x: 162, y: 70, width: 32, height: 6, fill: '#ffffff', opacity: 0.6 }, G);
  return g;
}

/** a video frame with a ball at horizontal position bx (0..1) */
export function defBallFrame(svg, id, bx, w = 120, h = 84) {
  const g = s('g', { id }, svg.querySelector('defs'));
  s('rect', { x: 0, y: 0, width: w, height: h, fill: '#eaf2ea' }, g);
  s('rect', { x: 0, y: h * 0.72, width: w, height: h * 0.28, fill: '#9ccc8a' }, g);
  s('circle', { cx: 14 + bx * (w - 28), cy: h * 0.72 - 11, r: 11, fill: '#e2553f' }, g);
  s('path', { d: `M${6 + bx * (w - 28)} ${h * 0.72 - 15} q8 -4 16 0`, fill: 'none', stroke: '#fff', 'stroke-width': 2 }, g);
  return g;
}
