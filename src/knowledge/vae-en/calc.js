// Every number in "Why a VAE needs two loss terms" comes from this file.
// Natural logarithms throughout; values stay in double precision and are rounded only when displayed.
// Checked by scripts/test-vae.mjs.

const ln = Math.log;
/** x·ln(x/y) with the convention 0·ln 0 = 0; +Infinity when x > 0 and y = 0. */
export function xlnxy(x, y) {
  if (x === 0) return 0;
  if (y === 0) return Infinity;
  return x * ln(x / y);
}
/** KL between two coins that say "1" with probability a and b: [term for 1, term for 0, total]. */
export function klTerms(a, b) {
  const t1 = xlnxy(a, b), t0 = xlnxy(1 - a, 1 - b);
  return { t1, t0, total: t1 + t0 };
}
export const D = (a, b) => klTerms(a, b).total;

/* ---------- section 2 expectation ---------- */
export const PRESET_TOSSES = ['H', 'H', 'H', 'T', 'H', 'H', 'H', 'H', 'T', 'H'];
export const PAYOUT = { H: 10, T: 0 };
export const expectedPayout = (pH) => pH * PAYOUT.H + (1 - pH) * PAYOUT.T;
export function runningMeans(tosses) {
  let sum = 0;
  return tosses.map((u, i) => { sum += PAYOUT[u]; return sum / (i + 1); });
}

/* ---------- section 3 log loss ---------- */
export const FAIR_TEN = ['H', 'H', 'H', 'H', 'H', 'T', 'T', 'T', 'T', 'T'];
export const logLoss = (prob) => (prob === 0 ? Infinity : -ln(prob));
/** Average log loss on a list of outcomes when the predictor says heads with probability qH. */
export function avgLogLoss(outcomes, qH) {
  let sum = 0;
  for (const u of outcomes) sum += logLoss(u === 'H' ? qH : 1 - qH);
  return sum / outcomes.length;
}
export const entropy = (p) => -(xlnxy(p, 1) + xlnxy(1 - p, 1));
export const crossEntropy = (p, q) => (p === 0 ? 0 : p * logLoss(q)) + (p === 1 ? 0 : (1 - p) * logLoss(1 - q));

/* ---------- section 5 one bright pixel ---------- */
export const PRIOR_ON = 0.2;       // p(z = 1)
export const BRIGHT_IF_ON = 0.8;   // p(x = 1 | z = 1)
export const BRIGHT_IF_OFF = 0.1;  // p(x = 1 | z = 0)
/** Idealized batch of 100 frames. falseBright is the number of bright frames among the 80 with the light off. */
export function frameCounts(falseBright = 8) {
  const onBright = 16, onDark = 4, offBright = falseBright, offDark = 80 - falseBright;
  return { onBright, onDark, offBright, offDark, on: 20, off: 80, bright: onBright + offBright, dark: onDark + offDark, all: 100 };
}
/** The fraction a "given …" filter asks for: [numerator, denominator]. */
export function conditional(given, falseBright = 8) {
  const c = frameCounts(falseBright);
  if (given === 'on') return { num: c.onBright, den: c.on, what: 'bright', label: 'p(x = 1 | z = 1)' };
  if (given === 'bright') return { num: c.onBright, den: c.bright, what: 'on', label: 'p(z = 1 | x = 1)' };
  return { num: c.onDark, den: c.dark, what: 'on', label: 'p(z = 1 | x = 0)' };
}
export const JOINT_ON = PRIOR_ON * BRIGHT_IF_ON;            // 0.16
export const JOINT_OFF = (1 - PRIOR_ON) * BRIGHT_IF_OFF;    // 0.08
export const EVIDENCE = JOINT_ON + JOINT_OFF;               // 0.24
export const POSTERIOR_ON = JOINT_ON / EVIDENCE;            // 2/3
export const LOG_EVIDENCE = ln(EVIDENCE);                   // −1.427116…
/** Number of points in a grid with ten values per latent coordinate, as text (10^d overflows nothing this way). */
export const gridPoints = (d) => (d <= 9 ? (10 ** d).toLocaleString('en-US') : `10^${d}`);

/* ---------- section 7 the two KLs, on the bright frame ---------- */
/** a = q(z = 1 | x = 1). R: expected reconstruction NLL; K: KL to the prior; G: KL to the posterior. */
export function brightFrame(a) {
  const R = -a * ln(BRIGHT_IF_ON) - (1 - a) * ln(BRIGHT_IF_OFF);
  const K = D(a, PRIOR_ON);
  const G = D(a, POSTERIOR_ON);
  return { a, R, K, G, loss: R + K, elbo: -R - K, logEvidence: LOG_EVIDENCE };
}

/* ---------- section 11 beta ---------- */
export function betaLoss(a, beta) {
  const { R, K } = brightFrame(a);
  return { R, K, loss: R + beta * K };
}
/** Minimizer of R(a) + βK(a) over a in (0, 1) for this binary example only. */
export const betaOptimum = (beta) => 1 / (1 + 4 * Math.pow(8, -1 / beta));
export const betaSlope = (a, beta) => -ln(8) + beta * ln((4 * a) / (1 - a));

/* ---------- section 8 the Gaussian sensor: p(z) = N(0,1), p(x|z) = N(z,1), observed x = 2 ---------- */
export const X_OBS = 2;
export const POST_MU = 1, POST_VAR = 0.5;
export const NLL_EVIDENCE = 1 + 0.5 * ln(4 * Math.PI);      // −ln p(x = 2), x ~ N(0, 2)
export function gaussFrame(mu, sigma) {
  const v = sigma * sigma;
  const R = 0.5 * (ln(2 * Math.PI) + (X_OBS - mu) ** 2 + v);
  const K = 0.5 * (mu * mu + v - 1 - ln(v));
  const G = 0.5 * (2 * v + 2 * (mu - 1) ** 2 - 1 - ln(2 * v));
  return { mu, sigma, v, R, K, G, loss: R + K, nllEvidence: NLL_EVIDENCE };
}
export const normalPdf = (x, mu, sigma) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));

/* ---------- section 9 / section 10 one reparameterized draw ---------- */
export function oneDraw(mu, sigma, eps) {
  const z = mu + sigma * eps;
  const d = z - X_OBS;                                       // ∂ℓ/∂z
  const nll = 0.5 * (ln(2 * Math.PI) + d * d);
  const K = gaussFrame(mu, sigma).K;
  const recon = { mu: d, sigma: d * eps };                   // reconstruction path
  const kl = { mu, sigma: sigma - 1 / sigma };               // direct path from the analytic KL
  const total = { mu: recon.mu + kl.mu, sigma: recon.sigma + kl.sigma };
  // The code parameterizes v = ln σ², so σ = exp(v/2) and dσ/dv = σ/2.
  const logvar = { recon: recon.sigma * sigma / 2, kl: kl.sigma * sigma / 2, total: total.sigma * sigma / 2 };
  return { z, d, nll, K, loss: nll + K, recon, kl, total, logvar };
}

/* ---------- reproducible standard normal samples ---------- */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** n independent N(0,1) draws (Box–Muller). The first k of normals(seed, n) equal normals(seed, k). Not truncated. */
export function normals(seed, n) {
  const u = mulberry32(seed);
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const u1 = 1 - u(), u2 = u();
    out[i] = Math.sqrt(-2 * ln(u1)) * Math.cos(2 * Math.PI * u2);
  }
  return out;
}
/** Monte Carlo estimate of the loss: average the sampled NLL over the draws, then add the analytic KL once. */
export function estimateLoss(mu, sigma, epsList) {
  let sum = 0;
  for (const e of epsList) { const d = mu + sigma * e - X_OBS; sum += 0.5 * (ln(2 * Math.PI) + d * d); }
  const recon = sum / epsList.length;
  const K = gaussFrame(mu, sigma).K;
  return { n: epsList.length, recon, K, loss: recon + K };
}

/* ---------- section 10 reductions, section 12 sizes ---------- */
export const IMG_ENTRIES_64 = 3 * 64 * 64;                   // 12,288
export const IMG_ENTRIES_512 = 3 * 512 * 512;                // 786,432
export const LATENT_ENTRIES = 4 * 64 * 64;                   // 16,384
/** Preset example: every image entry has the same squared-error term e; the KL per image is kl. */
export function reductionDemo(perEntry = 0.005, kl = 25) {
  const sum = perEntry * IMG_ENTRIES_64, mean = perEntry;
  return { perEntry, kl, sum, mean, lossSum: sum + kl, lossMean: mean + kl, shrink: sum / mean };
}
