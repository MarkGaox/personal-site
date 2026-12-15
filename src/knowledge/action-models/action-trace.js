// The same diagram, controls and numerical example serve both editions.
import { frame, panels, rect, s, set, T, fmt, robot, polyD, prog, op, arrow, drawArrow } from './engine.js';
import { chunkTrace, chunkPath, OBST } from './calc.js';

const en = document.querySelector('.am')?.lang === 'en';
const tx = (zh, english) => en ? english : zh;

export const A08 = {
  duration: 20,
  keys: [
    { t: 0, label: tx('三组输入，两套参数', 'Three input groups, two sets of weights') },
    { t: 4, label: tx('动作读取图文、状态和其他动作', 'Actions read context, state and other actions') },
    { t: 8, label: tx('只投影六个动作位置', 'Project the six action positions') },
    { t: 10, label: tx('四次更新，车还没动', 'Four updates while the robot waits') },
    { t: 16, label: tx('执行两行，重新观察', 'Execute two rows and observe again') },
  ],
  build(svg, player, narrow) {
    const [left, right] = panels(svg, [{ w: 320, h: 320 }, { w: 320, h: 320 }], narrow);
    frame(left, 320, 320, tx('一次网络前向', 'One network call'));
    const input = [tx('图像 + 文字', 'Images + text'), tx('状态 q', 'State q'), tx('草稿 X + τ', 'Draft X + τ')];
    const names = ['VLM', tx('动作专家', 'Action expert'), tx('动作专家', 'Action expert')];
    const rows = input.map((label, i) => {
      const g = s('g', {}, left);
      const y = 52 + 38 * i;
      T(g, 14, y, label, 'lbl-b');
      T(g, 124, y, '→');
      rect(g, 158, y - 20, 147, 28, { rx: 6, class: 'cell' });
      T(g, 231, y, names[i], i ? 'lbl-b t-act' : 'lbl-b t-img', 'middle');
      return g;
    });
    const links = [53, 160, 267].map((x, i) => {
      T(left, x, 171, [tx('图文', 'Context'), tx('状态', 'State'), tx('动作', 'Actions')][i], 'lbl-s', 'middle');
      return arrow(left, x, 179, 65 + 95 * i, 207);
    });
    const readout = s('g', {}, left);
    for (let i = 0; i < 6; i++) {
      rect(readout, 15 + i * 49, 212, 43, 30, { rx: 5, class: 'cell-new' });
      T(readout, 36 + i * 49, 232, 'a' + (i + 1), 'lbl-num t-act', 'middle');
    }
    T(readout, 160, 269, tx('线性投影   [6,1024] → [6,2]', 'Project   [6,1024] → [6,2]'), 'lbl-num', 'middle');
    T(readout, 160, 298, tx('输出 6 行更新方向 V', 'Output: 6 rows of directions V'), 'lbl-b t-act', 'middle');

    frame(right, 320, 320, tx('采样 → 执行 → 新观察', 'Sample → execute → observe'));
    const step = T(right, 16, 54, '', 'lbl-b');
    T(right, 16, 84, 'X ← X + 0.25 × V', 'lbl-num t-act');
    T(right, 16, 112, tx('六行转速草稿', 'Six draft turn rates'), 'lbl-s');
    const turns = Array.from({ length: 6 }, (_, i) => {
      const x = 16 + i % 3 * 98, y = 123 + Math.floor(i / 3) * 35;
      rect(right, x, y, 92, 30, { rx: 5, class: 'cell' });
      return T(right, x + 46, y + 20, '', 'lbl-num', 'middle');
    });
    const frames = chunkTrace(4);
    const path = chunkPath(frames[4]).slice(0, 41);
    const points = path.map(p => [33 + 42 * p.x, 292 - 42 * p.y]);
    const route = s('path', { fill: 'none', stroke: 'var(--c-act)', 'stroke-width': 3 }, right);
    const car = robot(right, 8, 'robot r-act');
    const phase = T(right, 143, 236, '', 'lbl-b t-tgt');
    const position = T(right, 143, 264, '', 'lbl-num');
    T(right, 143, 291, tx('物理位置 (米)', 'Position (m)'), 'lbl-s');
    return t => {
      rows.forEach((row, i) => op(row, 0.25 + 0.75 * prog(t, i, i + 1)));
      links.forEach((a, i) => drawArrow(a, prog(t, 4 + i, 5 + i)));
      op(readout, prog(t, 7, 8));
      const k = Math.max(0, Math.min(4, Math.floor((t - 10) / 1.5)));
      set(step, { text: tx('已更新 ', 'Updates ') + k + '/4     τ = ' + fmt(k / 4, 2) });
      turns.forEach((cell, i) => set(cell, { text: fmt(frames[k].turns[i], 4) }));
      const j = Math.round(40 * prog(t, 16, 19));
      set(route, { d: polyD(points.slice(0, j + 1)) });
      car.set(...points[j], -path[j].th * 180 / Math.PI);
      set(phase, { text: t < 16 ? tx('等待采样', 'Waiting') : t < 19 ? tx('执行前两行', 'Executing') : tx('重新观察', 'Observe again') });
      set(position, { text: '(' + fmt(path[j].x, 2) + ', ' + fmt(path[j].y, 2) + ')' });
    };
  },
};

export function initChunkLab() {
  const lab = document.getElementById('I08');
  const noise = lab.querySelector('.chunk-noise');
  const count = lab.querySelector('.chunk-count');
  const slider = lab.querySelector('.chunk-step');
  const svg = lab.querySelector('.chunk-map');
  const px = x => 40 + x * 30;
  const py = y => 79 - y * 30;
  const line = s('path', { fill: 'none', stroke: 'var(--c-act)', 'stroke-width': 3 }, svg);
  s('circle', { cx: px(OBST.x), cy: py(OBST.y), r: 30 * OBST.r, class: 'obst-x' }, svg);
  s('circle', { cx: px(6), cy: py(0), r: 7, class: 'goal' }, svg);
  T(svg, px(3), py(0) + 4, tx('箱', 'Box'), 'tag', 'middle');
  T(svg, px(6) + 12, py(0) - 13, tx('终点', 'Goal'), 'lbl-s');
  robot(svg, 7).set(px(0), py(0));

  function draw() {
    const n = Number(count.value), k = Number(slider.value);
    const trace = chunkTrace(n, Number(noise.value));
    lab.querySelector('output').value = k + ' / ' + n;
    const body = lab.querySelector('tbody');
    body.replaceChildren();
    for (const i of (k ? [k - 1, k] : [0])) {
      const row = body.insertRow();
      const header = document.createElement('th');
      header.scope = 'row';
      header.textContent = 'τ=' + fmt(i / n, 3);
      row.append(header);
      for (const turn of trace[i].turns) row.insertCell().textContent = fmt(turn, 3);
    }
    const done = k === n;
    const path = done ? chunkPath(trace[k]) : [];
    set(line, { d: done ? polyD(path.map(p => [px(p.x), py(p.y)])) : '' });
    const first = trace[k];
    const result = lab.querySelector('.chunk-result');
    if (!done) {
      result.textContent = tx('仍在修改草稿，小车停在 (0,0)。', 'Still revising the draft. The robot waits at (0,0).');
      return;
    }
    const v = first.speed[0] * Math.PI / 2, w = first.turns[0] * Math.PI / 2;
    const hit = path.some(p => Math.hypot(p.x - OBST.x, p.y - OBST.y) <= OBST.r);
    result.textContent = tx('首行指令', 'First command') + ' · ' + fmt(v, 3) + ' m/s, ' + fmt(w, 3) + ' rad/s. ' +
      (hit ? tx('路径经过箱子。', 'The path hits the box.') : tx('采样点避开箱子。', 'The sampled path clears the box.'));
  }
  function restart() {
    slider.max = count.value;
    slider.value = count.value;
    draw();
  }
  noise.addEventListener('change', draw);
  count.addEventListener('change', restart);
  slider.addEventListener('input', draw);
  draw();
}
