// Checks every number printed in "Why a VAE needs two loss terms" against src/knowledge/vae-en/calc.js.
// Usage: node scripts/test-vae.mjs
import * as C from '../src/knowledge/vae-en/calc.js';

let fails = 0, n = 0;
function eq(name, got, want, tol = 5e-7) {
  n++;
  const ok = typeof want === 'number' ? got === want || Math.abs(got - want) <= tol : JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: got ${typeof got === 'number' ? got.toPrecision(10) : JSON.stringify(got)}, want ${want}`);
}
const ln = Math.log;

// 4.2 expectation
eq('4.2 expected payout at P(H)=0.9', C.expectedPayout(0.9), 9, 1e-12);
eq('4.2 expected payout at P(H)=0.5', C.expectedPayout(0.5), 5, 1e-12);
eq('4.2 preset tosses: 8 heads', C.PRESET_TOSSES.filter((u) => u === 'H').length, 8, 0);
eq('4.2 preset running mean ends at 80/10', C.runningMeans(C.PRESET_TOSSES).at(-1), 8, 1e-12);

// 4.3 log loss table
for (const [p, want] of [[1, 0], [0.9, 0.1054], [0.5, 0.6931], [0.1, 2.3026], [0.01, 4.6052]]) eq(`4.3 −ln ${p}`, C.logLoss(p), want, 5e-5);
eq('4.3 −ln(0.5·0.1)', C.logLoss(0.5 * 0.1), 2.9957, 5e-5);
eq('4.3 additivity', C.logLoss(0.05), C.logLoss(0.5) + C.logLoss(0.1), 1e-12);
eq('4.3 entropy of a fair coin', C.entropy(0.5), 0.6931, 5e-5);
eq('4.3 cross-entropy under Q=(0.9,0.1)', C.crossEntropy(0.5, 0.9), 1.2040, 5e-5);
eq('4.3 five heads, five tails at 50/50', C.avgLogLoss(C.FAIR_TEN, 0.5), ln(2), 1e-12);
eq('4.3 five heads, five tails at Q(H)=0.9', C.avgLogLoss(C.FAIR_TEN, 0.9), 1.2039728, 1e-6);
{ // 50/50 is the minimum of the average loss on these ten outcomes
  let best = 0, bl = Infinity;
  for (let q = 0.01; q <= 0.99; q += 0.001) { const l = C.avgLogLoss(C.FAIR_TEN, q); if (l < bl) { bl = l; best = q; } }
  eq('4.3 brute-force argmin of the average loss', best, 0.5, 1e-3);
}

// 4.4 KL, both orders
const f = C.klTerms(0.5, 0.9), r = C.klTerms(0.9, 0.5);
eq('4.4 KL(P‖Q) heads term', f.t1, -0.2939, 5e-5);
eq('4.4 KL(P‖Q) tails term', f.t0, 0.8047, 5e-5);
eq('4.4 KL(P‖Q)', f.total, 0.5108, 5e-5);
eq('4.4 KL(P‖Q) = H(P,Q) − H(P)', f.total, C.crossEntropy(0.5, 0.9) - C.entropy(0.5), 1e-12);
eq('4.4 KL(Q‖P) heads term', r.t1, 0.5290, 5e-5);
eq('4.4 KL(Q‖P) tails term', r.t0, -0.1609, 5e-5);
eq('4.4 KL(Q‖P)', r.total, 0.3681, 5e-5);
eq('4.4 KL of a distribution with itself', C.D(0.37, 0.37), 0, 1e-15);
eq('4.4 Q gives tails zero → infinite', C.D(0.5, 1), Infinity);
eq('4.4 0·ln 0 = 0 at the end point', C.D(1, 0.5), ln(2), 1e-12);
{ let min = Infinity; for (let p = 0.01; p < 1; p += 0.01) for (let q = 0.01; q < 1; q += 0.01) min = Math.min(min, C.D(p, q));
  eq('4.4 KL is never noticeably negative on the slider grid', min > -1e-12, true); }

// 4.5 Bayes
const c = C.frameCounts();
eq('4.5 table', [c.onBright, c.onDark, c.offBright, c.offDark, c.bright, c.dark], [16, 4, 8, 72, 24, 76]);
eq('4.5 given ON', [C.conditional('on').num, C.conditional('on').den], [16, 20]);
eq('4.5 given BRIGHT', [C.conditional('bright').num, C.conditional('bright').den], [16, 24]);
eq('4.5 given DARK', [C.conditional('dark').num, C.conditional('dark').den], [4, 76]);
eq('4.5 better sensor, given BRIGHT', [C.conditional('bright', 4).num, C.conditional('bright', 4).den], [16, 20]);
eq('4.5 evidence', C.EVIDENCE, 0.24, 1e-12);
eq('4.5 posterior', C.POSTERIOR_ON, 2 / 3, 1e-12);
eq('4.5 dark posterior 4/76', 4 / 76, 0.0526, 5e-5);
eq('4.6 grid points', [C.gridPoints(1), C.gridPoints(2), C.gridPoints(8), C.gridPoints(128)], ['10', '100', '100,000,000', '10^128']);
eq('4.6 averaging the likelihood under q is not the evidence', 0.6 * 0.8 + 0.4 * 0.1, 0.52, 1e-12);

// 4.7 the two KLs (brief A07)
const b60 = C.brightFrame(0.6);
eq('4.7 R at 60%', b60.R, 1.054920, 5e-7);
eq('4.7 K at 60%', b60.K, 0.381909, 5e-7);
eq('4.7 ELBO at 60%', b60.elbo, -1.436829, 5e-7);
eq('4.7 G at 60%', b60.G, 0.009712, 5e-7);
eq('4.7 log evidence', C.LOG_EVIDENCE, -1.427116, 5e-7);
const rows = { 0.2: [1.8867, 0, 1.8867, 0.4596], 0.6: [1.0549, 0.3819, 1.4368, 0.0097], [2 / 3]: [0.9163, 0.5108, 1.4271, 0], 0.9: [0.4311, 1.1457, 1.5768, 0.1497] };
for (const a of [0.2, 0.6, 2 / 3, 0.9]) {
  const v = C.brightFrame(a), w = rows[a];
  eq(`4.7 table row a=${a.toFixed(4)}`, [v.R, v.K, v.loss, v.G].map((x) => +x.toFixed(4)), w);
}
eq('4.7 loss at 90%', C.brightFrame(0.9).loss, 1.576813, 5e-7);
eq('4.7 K at the exact posterior', C.brightFrame(2 / 3).K, 0.510826, 5e-7);
eq('4.7 G at the exact posterior is exactly 0', C.brightFrame(2 / 3).G, 0, 0);
eq('4.7 K at the prior is exactly 0', C.brightFrame(0.2).K, 0, 0);
eq('4.7 raising 60% → 90% lowers R', C.brightFrame(0.9).R < b60.R, true);
eq('4.7 raising 60% → 90% raises the loss', C.brightFrame(0.9).loss > b60.loss, true);
{ let worst = 0; for (let a = 0.001; a <= 0.999; a += 0.001) { const v = C.brightFrame(a); worst = Math.max(worst, Math.abs(v.logEvidence - v.elbo - v.G)); }
  eq('4.7 identity ln p(x) = ELBO + G over the whole slider', worst < 1e-10, true); }
{ let best = 0, bl = Infinity; for (let a = 0.001; a <= 0.999; a += 0.0001) { const l = C.brightFrame(a).loss; if (l < bl) { bl = l; best = a; } }
  eq('4.7 brute-force argmin of R+K is the posterior', best, 2 / 3, 1e-4); }

// 4.8 Gaussian (brief A08)
const g0 = C.gaussFrame(1, 0.5);
eq('4.8 R default', g0.R, 1.543939, 5e-7);
eq('4.8 K default', g0.K, 0.818147, 5e-7);
eq('4.8 G default', g0.G, 0.096574, 5e-7);
eq('4.8 loss default', g0.loss, 2.362086, 5e-7);
const gp = C.gaussFrame(1, Math.SQRT1_2);
eq('4.8 loss at the posterior', gp.loss, 2.265512, 5e-7);
eq('4.8 G at the posterior', gp.G, 0, 1e-12);
eq('4.8 −ln p(2)', C.NLL_EVIDENCE, 2.265512, 5e-7);
eq('4.8 R goes up when σ widens to √0.5', gp.R > g0.R, true);
eq('4.8 K goes down when σ widens to √0.5', gp.K < g0.K, true);
eq('4.8 loss at the prior', C.gaussFrame(0, 1).loss, 3.418939, 5e-7);
eq('4.8 K at the prior', C.gaussFrame(0, 1).K, 0, 0);
{ let worst = 0; for (let mu = -2; mu <= 3; mu += 0.25) for (let sg = 0.2; sg <= 2; sg += 0.1) { const v = C.gaussFrame(mu, sg); worst = Math.max(worst, Math.abs(v.R + v.K - v.nllEvidence - v.G)); }
  eq('4.8 identity R + K = −ln p(x) + G over both sliders', worst < 1e-10, true); }
eq('4.8 K grows as σ shrinks', C.gaussFrame(1, 0.01).K > C.gaussFrame(1, 0.1).K, true);
{ // numerical integral of q·ln(q/p) against the closed form
  let sum = 0; const h = 1e-3;
  for (let z = -9; z <= 11; z += h) { const q = C.normalPdf(z, 1, 0.5); if (q > 0) sum += q * ln(q / C.normalPdf(z, 0, 1)) * h; }
  eq('4.8 closed-form KL matches numerical integration', sum, g0.K, 1e-5);
}

// 4.9 / 4.10 one draw (brief A09, A10)
const d = C.oneDraw(1, 0.5, -1.2);
eq('4.9 z', d.z, 0.4, 1e-12);
eq('4.9 ∂ℓ/∂z', d.d, -1.6, 1e-12);
eq('4.9 reconstruction gradients', [d.recon.mu, d.recon.sigma].map((x) => +x.toFixed(10)), [-1.6, 1.92]);
eq('4.9 KL gradients', [d.kl.mu, d.kl.sigma], [1, -1.5]);
eq('4.9 total gradients', [d.total.mu, d.total.sigma].map((x) => +x.toFixed(10)), [-0.6, 0.42]);
eq('4.10 one-draw NLL', d.nll, 2.198939, 5e-7);
eq('4.10 one-draw loss', d.loss, 3.017086, 5e-7);
eq('4.10 gradient of log variance', d.logvar.total, 0.105, 1e-12);
const d2 = C.oneDraw(1, 0.5, 2);
eq('4.10 ε=2: z', d2.z, 2, 1e-12);
eq('4.10 ε=2: NLL', d2.nll, 0.918939, 5e-7);
eq('4.10 ε=2: loss', d2.loss, 1.737086, 5e-7);
eq('4.10 ε=2: loss is below −ln p(x)', d2.loss < C.NLL_EVIDENCE, true);
eq('4.9 ε=0: reconstruction path gives σ no gradient', C.oneDraw(1, 0.5, 0).recon.sigma, 0, 0);
eq('4.9 ε=0: KL still gives σ − 1/σ', C.oneDraw(1, 0.5, 0).total.sigma, -1.5, 1e-12);
{ // finite differences on the one-draw loss with the noise held fixed
  const L = (mu, sg) => C.oneDraw(mu, sg, -1.2).loss, h = 1e-6;
  eq('4.9 finite difference dL/dμ', (L(1 + h, 0.5) - L(1 - h, 0.5)) / (2 * h), -0.6, 1e-6);
  eq('4.9 finite difference dL/dσ', (L(1, 0.5 + h) - L(1, 0.5 - h)) / (2 * h), 0.42, 1e-6);
}
{ // Monte Carlo: a fixed seed, prefixes of one stream
  const e = C.normals(20261219, 10000);
  eq('4.10 sample prefixes agree', C.normals(20261219, 10).every((x, i) => x === e[i]), true);
  const est = C.estimateLoss(1, 0.5, e);
  eq('4.10 10,000-draw estimate is near 2.362086', est.loss, 2.362086, 0.03);
  eq('4.10 KL is identical for every draw count', C.estimateLoss(1, 0.5, e.slice(0, 10)).K, est.K, 0);
  eq('4.10 draws are not truncated', e.some((x) => Math.abs(x) > 3), true);
}

// 4.10 reductions, 4.12 sizes
eq('4.10 entries in [3,64,64]', C.IMG_ENTRIES_64, 12288, 0);
eq('4.10 sum → mean shrinks reconstruction by 12,288', C.reductionDemo().shrink, 12288, 1e-6);
eq('4.10 KL unchanged by the reduction', [C.reductionDemo().lossSum - C.reductionDemo().sum, C.reductionDemo().lossMean - C.reductionDemo().mean].map((x) => +x.toFixed(9)), [25, 25]);
eq('4.12 entries', [C.IMG_ENTRIES_512, C.LATENT_ENTRIES, C.IMG_ENTRIES_512 / C.LATENT_ENTRIES], [786432, 16384, 48]);

// 4.11 beta
const t11 = { 0.2: [1.8867, 0, 1.8867, 1.8867, 1.8867], 0.9: [0.4311, 1.1457, 0.7175, 1.5768, 5.0140] };
for (const a of [0.2, 0.9]) {
  const v = [C.betaLoss(a, 1).R, C.betaLoss(a, 1).K, C.betaLoss(a, 0.25).loss, C.betaLoss(a, 1).loss, C.betaLoss(a, 4).loss];
  eq(`4.11 table row a=${a}`, v.map((x) => +x.toFixed(4)), t11[a]);
}
for (const [beta, want] of [[0.25, 0.9990], [1, 0.6667], [4, 0.2960]]) {
  eq(`4.11 a* at β=${beta}`, C.betaOptimum(beta), want, 5e-5);
  eq(`4.11 slope is zero at a* (β=${beta})`, C.betaSlope(C.betaOptimum(beta), beta), 0, 1e-9);
  let best = 0, bl = Infinity;
  for (let a = 0.0005; a < 1; a += 0.0001) { const l = C.betaLoss(a, beta).loss; if (l < bl) { bl = l; best = a; } }
  eq(`4.11 brute-force argmin (β=${beta})`, best, C.betaOptimum(beta), 2e-4);
}
eq('4.11 a* at β=1 is the posterior', C.betaOptimum(1), 2 / 3, 1e-12);

// final exercises
eq('5.1 better camera', 16 / (16 + 4), 0.8, 1e-12);
eq('5.2 KL to the posterior at 20%', C.brightFrame(0.2).G, 0.4596, 5e-5);

console.log(`\n${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
