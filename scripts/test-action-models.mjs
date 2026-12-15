// Checks every acceptance value of the 《从预测到行动》 article against src/knowledge/action-models/calc.js.
// Usage: node scripts/test-action-models.mjs
import * as C from '../src/knowledge/action-models/calc.js';

let fails = 0, n = 0;
function eq(name, got, want, tol = 1e-6) {
  n++;
  const ok = typeof want === 'number' ? Math.abs(got - want) <= tol : JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: got ${typeof got === 'number' ? got.toPrecision(12) : JSON.stringify(got)}, want ${want}`);
}

// I01
eq('I01 regression loss at ŷ=1', C.regLoss(1), 4, 0);
eq('I01 one step 1→2', C.regStep(1), 2, 0);
eq('I01 loss after step', C.regLoss(C.regStep(1)), 1, 0);
eq('I01 step is ŷ−0.5(ŷ−3) at ŷ=4.3', C.regStep(4.3), 4.3 - 0.5 * (4.3 - 3), 1e-12);
const cls = C.clsLoss(Math.log(4));
eq('I01 p at a=ln4', cls.p, 0.8, 1e-12);
eq('I01 L at a=ln4', cls.L, 0.22314355, 1e-8);
eq('I01 L when p=0.2 (a=−ln4)', C.clsLoss(-Math.log(4)).L, 1.6094379, 1e-7);
eq('I01 extreme a=−4 finite', C.clsLoss(-4).L, 4.01814993, 1e-7);

// I02
eq('I02 φ=0 output', C.attention(0).out, 2.68941421, 1e-8);
eq('I02 φ=0 w1', C.attention(0).w[0], 0.7310585786, 1e-9);
eq('I02 φ=π/4 output', C.attention(Math.PI / 4).out, 5, 1e-12);
eq('I02 φ=0 scaled scores', C.attention(0).scaled.map((x) => +x.toFixed(12)), [1, 0]);
eq('I02 mask second → output', C.attention(0, true).out, 0, 0);
eq('I02 mask second → w', C.attention(0, true).w, [1, 0]);
eq('I02 mask at φ=π/2 still 0', C.attention(Math.PI / 2, true).out, 0, 0);

// I03
eq('I03 a* at p=0.5', C.aStar(0.5), 0, 0);
eq('I03 L(a*) at p=0.5', C.sectionLoss(C.aStar(0.5), 0.5), 4, 1e-12);
eq('I03 a* at p=0.75', C.aStar(0.75), -1, 0);
eq('I03 L(a*) at p=0.75', C.sectionLoss(-1, 0.75), 3, 1e-12);
eq('I03 avg path at x=3 (s=0.5), p=0.5', C.avgY(0.5, 0.5), 0, 1e-12);
eq('I03 hits section p=0.5', C.hitsSection(C.aStar(0.5)), true);
eq('I03 hits section p=0.75', C.hitsSection(C.aStar(0.75)), false);
// brute-force minimum check
for (const p of [0, 0.2, 0.5, 0.75, 1]) {
  let best = 0, bl = Infinity;
  for (let a = -3; a <= 3; a += 0.0005) { const l = C.sectionLoss(a, p); if (l < bl) { bl = l; best = a; } }
  eq(`I03 brute-force argmin p=${p}`, best, C.aStar(p), 1e-3);
}

// I04
const e = C.eulerPath(1, Math.PI / 2, 0.5);
eq('I04 Euler end x', e.at(-1).x, 0.85355339, 1e-8);
eq('I04 Euler end y', e.at(-1).y, 0.35355339, 1e-8);
eq('I04 Euler first step uses old θ (y=0)', e[1].y, 0, 0);
const ex = C.exactState(1, Math.PI / 2, 1);
eq('I04 exact x', ex.x, 0.63661977, 1e-8);
eq('I04 exact y', ex.y, 0.63661977, 1e-8);
eq('I04 ω=0 Euler end', [C.eulerPath(1.5, 0, 0.1).at(-1).x, C.eulerPath(1.5, 0, 0.1).at(-1).y].map((x) => +x.toFixed(10)), [1.5, 0]);
eq('I04 ω=0 exact', [C.exactState(1.5, 0, 1).x, C.exactState(1.5, 0, 1).y], [1.5, 0]);
eq('I04 ω=1e-9 uses straight branch', C.exactState(1, 1e-9, 1).x, 1, 1e-12);
const v0 = C.eulerPath(0, Math.PI / 2, 0.5).at(-1);
eq('I04 v=0 stays at origin', [v0.x, v0.y], [0, 0]);
eq('I04 v=0 rotates in place θ', v0.th, Math.PI / 2, 1e-12);
eq('I04 Δt=0.05 has 20 steps', C.eulerPath(1, 1, 0.05).length - 1, 20);
eq('I04 Δt=1 has 1 step, end (1,0)', [C.eulerPath(1, Math.PI / 2, 1).at(-1).x, C.eulerPath(1, Math.PI / 2, 1).at(-1).y], [1, 0]);
const errs = [1, 0.5, 0.1, 0.05].map((dt) => C.dist(C.eulerPath(1, Math.PI / 2, dt).at(-1), ex));
eq('I04 error shrinks with Δt', errs.every((x, i) => i === 0 || x < errs[i - 1]), true);

// I05
eq('I05 train x at τ=0.5', C.fmTrain(-1, 2, 0.5).x, 0.5, 0);
eq('I05 train u', C.fmTrain(-1, 2, 0.5).u, 3, 0);
const want = { 1: 0, 4: -1.928885866, 8: -2.080879402, 32: -2.197360806, 256: -2.232533839 };
for (const N of [1, 4, 8, 32, 256]) eq(`I05 z=−1 N=${N}`, C.fmSample(-1, N).at(-1).x, want[N], 1e-6);
for (const N of [1, 4, 8, 32, 256]) eq(`I05 z=0 N=${N} stays 0`, C.fmSample(0, N).at(-1).x, 0, 1e-12);
eq('I05 N=8 gives 9 states, last τ=1', [C.fmSample(-1, 8).length, C.fmSample(-1, 8).at(-1).tau], [9, 1]);
eq('I05 symmetry z=1 N=8', C.fmSample(1, 8).at(-1).x, 2.080879402, 1e-6);

// I06
const P = C.KL_P;
const tab = { A: [0.595108067, 1.272965676], B: [1.581212771, 0.633434562], C: [0, 0] };
for (const k of ['A', 'B', 'C']) {
  eq(`I06 q${k} forward`, C.forwardKL(P, C.KL_Q[k]).total, tab[k][0], 1e-9);
  eq(`I06 q${k} reverse`, C.reverseKL(P, C.KL_Q[k]).total, tab[k][1], 1e-9);
}
eq('I06 qA forward has a negative term (not clipped)', C.forwardKL(P, C.KL_Q.A).terms[1] < 0, true);
eq('I06 best F among A/B', C.bestCandidate('F', ['A', 'B']).k, 'A');
eq('I06 best R among A/B', C.bestCandidate('R', ['A', 'B']).k, 'B');
eq('I06 best F with C', C.bestCandidate('F', ['A', 'B', 'C']).k, 'C');
eq('I06 best R with C', C.bestCandidate('R', ['A', 'B', 'C']).k, 'C');

// I07
const g = C.groupAdvantages([0, 0, 1, 1]);
eq('I07 mean', g.mean, 0.5, 0); eq('I07 std (÷4)', g.std, 0.5, 0);
eq('I07 A default', g.A, [-1, -1, 1, 1]);
eq('I07 A=1 ρ=1.5', C.surrogate(1.5, 1).s, 1.2, 1e-12);
eq('I07 A=−1 ρ=1.5 (not clipped)', C.surrogate(1.5, -1).s, -1.5, 1e-12);
eq('I07 A=−1 ρ=0.5 → clipped −0.8', C.surrogate(0.5, -1).s, -0.8, 1e-12);
eq('I07 A=1 ρ=0.5 → 0.5', C.surrogate(0.5, 1).s, 0.5, 1e-12);
const flat = C.groupAdvantages([1, 1, 1, 1]);
eq('I07 identical rewards → flat, A all 0', [flat.flat, flat.A], [true, [0, 0, 0, 0]]);
const g2 = C.groupAdvantages([0, 0.5, 1.5, 2]);
eq('I07 advantages sum to 0', g2.A.reduce((a, b) => a + b, 0), 0, 1e-12);

// I08: full-table posterior and physical execution are separate clocks.
const trace = C.chunkTrace(4);
eq('four updates give five drafts', trace.length, 5);
eq('row one is still negative after two calls', trace[2].turns[0], -0.0786544099);
eq('row one reverses on call three', trace[3].turns[0], 0.4604344444);
for (const n of [1, 2, 4, 8]) {
  for (const sign of [-1, 0, 1]) {
    const chunk = C.chunkTrace(n, sign).at(-1);
    const path = C.chunkPath(chunk, 1);
    eq('six seconds of controls', path.length, 7);
    eq('restore units', chunk.speed[2] * Math.PI / 2, 1);
    if (n === 1 || !sign) {
      eq('no turn from noise alone or balanced evidence', Math.max(...chunk.turns.map(Math.abs)), 0);
      eq('mean controls pass through box', path[2].x, Math.PI);
      eq('mean control endpoint', path[6].x, 2 * Math.PI + 2);
    } else if (n >= 4) {
      eq('second three x', path[3].x, 3);
      eq('mirror turns across centre line', path[3].y, 2 * sign);
      eq('both demonstrations reach the goal', path[6].x, 6);
      eq('return to centre line', path[6].y, 0);
    } else {
      eq('two steps partially resolve the choice', chunk.turns[0], sign * Math.tanh(2.4));
    }
  }
}

// I08
eq('I08 N=4', [C.cacheCounts(4).none, C.cacheCounts(4).cached], [32, 14]);
eq('I08 N=1', [C.cacheCounts(1).none, C.cacheCounts(1).cached], [8, 8]);
eq('I08 N=8', [C.cacheCounts(8).none, C.cacheCounts(8).cached], [64, 22]);
eq('I08 prefix reads action → not applicable', [C.cacheCounts(4, true).cached, C.cacheCounts(4, true).applicable], [32, false]);

// I09
const pa = C.predict('A', 'full', [1, 0], 2), pb = C.predict('B', 'full', [1, 0], 2);
eq('I09 A full right×2 hits at step 2', pa.collision, { hit: true, step: 2 });
eq('I09 B full right×2 no hit', pb.collision, { hit: false });
eq('I09 position rep: same features', [C.predict('A', 'pos', [1, 0], 2).features, C.predict('B', 'pos', [1, 0], 2).features], [[0, 0], [0, 0]]);
eq('I09 position rep: end computed', C.predict('A', 'pos', [1, 0], 2).end, { x: 2, y: 0 });
eq('I09 position rep: collision unknown', C.predict('A', 'pos', [1, 0], 2).collision, 'unknown');
eq('I09 B up×2 then? (0,2) no hit', C.predict('B', 'full', [0, 1], 2).collision, { hit: false });
eq('I09 A right×4 first hit still step 2', C.predict('A', 'full', [1, 0], 4).collision, { hit: true, step: 2 });
eq('I09 RGB elements', C.RGB_ELEMS, 12288, 0);

console.log(`\n${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
