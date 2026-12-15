// Pure numeric core of the 《从预测到行动》 article. No DOM: every lab and animation
// reads its numbers from here, and scripts/test-action-models.mjs checks them in Node.
// Full precision is kept everywhere; rounding happens only when a value is displayed.

/* ---------- I01: loss and supervision source ---------- */
export const REG = { target: 3, lr: 0.25, min: -1, max: 5 };
export const regLoss = (yhat, y = REG.target) => (yhat - y) ** 2;
export const regGrad = (yhat, y = REG.target) => 2 * (yhat - y);
/** one gradient step on the prediction itself: ŷ ← ŷ − lr·2(ŷ−y) = ŷ − 0.5(ŷ−y) */
export const regStep = (yhat, y = REG.target, lr = REG.lr) => yhat - lr * regGrad(yhat, y);

export const sigmoid = (a) => (a >= 0 ? 1 / (1 + Math.exp(-a)) : Math.exp(a) / (1 + Math.exp(a)));
/** two-class logits [a, 0], class 1 correct: p = sigmoid(a), L = −ln p (computed stably) */
export function clsLoss(a) {
  const p = sigmoid(a);
  // −ln σ(a) = ln(1 + e^{−a}) = softplus(−a)
  const L = a >= 0 ? Math.log1p(Math.exp(-a)) : -a + Math.log1p(Math.exp(a));
  return { p, q: 1 - p, L };
}

/* ---------- I02: attention ---------- */
export function softmax(xs) {
  const finite = xs.filter((x) => x !== -Infinity);
  const m = Math.max(...finite);
  const e = xs.map((x) => (x === -Infinity ? 0 : Math.exp(x - m)));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / z);
}
export const ATT = { K: [[1, 0], [0, 1]], V: [0, 10], dk: 2 };
/** Q = √2 (cos φ, sin φ); scaled scores = Q·K/√d_k = [cos φ, sin φ]. maskSecond blocks position 2. */
export function attention(phi, maskSecond = false) {
  const Q = [Math.SQRT2 * Math.cos(phi), Math.SQRT2 * Math.sin(phi)];
  const raw = ATT.K.map((k) => Q[0] * k[0] + Q[1] * k[1]);
  const scaled = raw.map((r) => r / Math.sqrt(ATT.dk));
  const masked = maskSecond ? [scaled[0], -Infinity] : scaled.slice();
  const w = softmax(masked);
  const contrib = w.map((wi, i) => wi * ATT.V[i]);
  return { Q, raw, scaled, masked, w, contrib, out: contrib[0] + contrib[1] };
}

/* ---------- I03: multimodal demos and the average ---------- */
export const OBST = { x: 3, y: 0, r: 0.5 };
export const demoY = (s, sign) => sign * 2 * Math.sin(Math.PI * s);
/** p = share of demos on the −y side */
export const aStar = (p) => 2 - 4 * p;
export const avgY = (s, p) => aStar(p) * Math.sin(Math.PI * s);
export const sectionLoss = (a, p) => p * (a + 2) ** 2 + (1 - p) * (a - 2) ** 2;
/** only a cross-section test at x = 3, not a collision check of the whole path */
export const hitsSection = (a) => Math.abs(a) <= OBST.r;

/* ---------- I04: kinematics ---------- */
/** explicit Euler with the OLD heading for x/y, then θ. Returns all states. */
export function eulerPath(v, w, dt, T = 1) {
  const n = Math.round(T / dt);
  let x = 0, y = 0, th = 0;
  const pts = [{ t: 0, x, y, th }];
  for (let k = 0; k < n; k++) {
    const nx = x + v * Math.cos(th) * dt;
    const ny = y + v * Math.sin(th) * dt;
    const nth = th + w * dt;
    x = nx; y = ny; th = nth;
    pts.push({ t: (k + 1) * dt, x, y, th });
  }
  return pts;
}
/** exact solution at time t for constant (v, ω) from (0,0,0); straight-line branch for |ω| < 1e-8 */
export function exactState(v, w, t) {
  if (Math.abs(w) < 1e-8) return { t, x: v * t, y: 0, th: w * t };
  return { t, x: (v * Math.sin(w * t)) / w, y: (v * (1 - Math.cos(w * t))) / w, th: w * t };
}
/** Euler state at continuous physical time t (constant heading inside a step, as Euler assumes) */
export function eulerAt(pts, t) {
  const dt = pts.length > 1 ? pts[1].t - pts[0].t : 1;
  const k = Math.min(pts.length - 2, Math.max(0, Math.floor(t / dt + 1e-9)));
  const a = pts[k], b = pts[k + 1];
  if (!b) return a;
  const f = Math.min(1, Math.max(0, (t - a.t) / dt));
  // The heading stays at the step's start value during a step; at the step's end it is the new state.
  return { t, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, th: f >= 1 - 1e-9 ? b.th : a.th, k };
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------- I05: flow matching toy ---------- */
export const FM = { means: [-2, 2], s2: 0.25 };
export function fmVelocity(x, tau) {
  const { means, s2 } = FM;
  const variance = (1 - tau) ** 2 + s2 * tau ** 2;
  const logw = means.map((m) => -((x - tau * m) ** 2) / (2 * variance));
  const w = softmax(logw);
  const gain = (s2 * tau - (1 - tau)) / variance;
  return means.reduce((acc, m, j) => acc + w[j] * (m + gain * (x - tau * m)), 0);
}
/** uniform Euler, τ = k/N, exactly N updates (no extra final step) */
export function fmSample(z, N) {
  let x = z;
  const states = [{ tau: 0, x }];
  for (let k = 0; k < N; k++) {
    const tau = k / N;
    x = x + fmVelocity(x, tau) / N;
    states.push({ tau: (k + 1) / N, x });
  }
  return states;
}
/** training pair: x_τ = (1−τ) z + τ a, target velocity u = a − z */
export const fmTrain = (z, a, tau) => ({ x: (1 - tau) * z + tau * a, u: a - z });
export const FM_STARTS = [-2, -1, -0.5, 0, 0.5, 1, 2];
export const FM_STEPS = [1, 4, 8, 32];
export const FM_REF = 256;
/** target density 0.5N(−2,0.25)+0.5N(2,0.25) and noise density N(0,1) */
export const gauss = (x, m, v) => Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
export const targetDensity = (x) => 0.5 * gauss(x, -2, 0.25) + 0.5 * gauss(x, 2, 0.25);

/* ---------- I06: KL ---------- */
export const KL_P = [0.49, 0.02, 0.49];
export const KL_Q = { A: [0.25, 0.5, 0.25], B: [0.98, 0.01, 0.01], C: [0.49, 0.02, 0.49] };
/** per-bin terms (may be negative) and the sum, natural log, nats */
export function klTerms(p, q) {
  const terms = p.map((pi, i) => (pi === 0 ? 0 : pi * Math.log(pi / q[i])));
  return { terms, total: terms.reduce((a, b) => a + b, 0) };
}
export const forwardKL = (p, q) => klTerms(p, q);  // Σ p ln(p/q)
export const reverseKL = (p, q) => klTerms(q, p);  // Σ q ln(q/p)
export function bestCandidate(dir, allowed) {
  let best = null;
  for (const k of allowed) {
    const v = (dir === 'F' ? forwardKL(KL_P, KL_Q[k]) : reverseKL(KL_P, KL_Q[k])).total;
    if (!best || v < best.v - 1e-12) best = { k, v };
  }
  return best;
}

/* ---------- I07: group advantage and clipped surrogate ---------- */
export function groupAdvantages(r) {
  const n = r.length;
  const mean = r.reduce((a, b) => a + b, 0) / n;
  const std = Math.sqrt(r.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const flat = std < 1e-12;
  return { mean, std, flat, A: r.map((x) => (flat ? 0 : (x - mean) / std)) };
}
export const clip = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export function surrogate(rho, A, eps = 0.2) {
  const unclipped = rho * A;
  const clipped = clip(rho, 1 - eps, 1 + eps) * A;
  return { unclipped, clipped, s: Math.min(unclipped, clipped), usesClip: clipped < unclipped };
}

/* ---------- I08: prefix cache counting ---------- */
export const CACHE = { P: 6, H: 2 };
/** positions recomputed per layer (teaching simplification, not FLOPs) */
export function cacheCounts(N, prefixReadsAction = false, P = CACHE.P, H = CACHE.H) {
  const none = N * (P + H);
  const cached = prefixReadsAction ? none : P + N * H;
  return { none, cached, applicable: !prefixReadsAction };
}

/* ---------- I09: is the representation enough? ---------- */
export const SCENES = { A: { ox: 2, oy: 0 }, B: { ox: 2, oy: 2 } };
export const HIT_R = 0.25;
export function rollout(scene, action, steps) {
  const o = SCENES[scene];
  const nodes = [];
  let x = 0, y = 0, firstHit = null;
  for (let k = 1; k <= steps; k++) {
    x += action[0]; y += action[1];
    const d = Math.hypot(x - o.ox, y - o.oy);
    const hit = d <= HIT_R;
    if (hit && firstHit === null) firstHit = k;
    nodes.push({ k, x, y, d, hit });
  }
  return { nodes, firstHit };
}
/** what the predictor can say from a representation */
export function predict(scene, rep, action, steps) {
  const { nodes, firstHit } = rollout(scene, action, steps);
  const end = nodes[nodes.length - 1];
  const features = rep === 'full' ? [0, 0, SCENES[scene].ox, SCENES[scene].oy] : [0, 0];
  return {
    features,
    end: { x: end.x, y: end.y },
    collision: rep === 'full' ? (firstHit ? { hit: true, step: firstHit } : { hit: false }) : 'unknown',
  };
}
export const RGB_ELEMS = 64 * 64 * 3;

// C05 / I08. The two equally likely demonstrations share a speed column and
// have opposite turn columns. This is a discrete target, unlike I05's mixture.
const upper = [1, -1, 0, 0, -1, 1];
const speeds = [1, 1, 2 / Math.PI, 2 / Math.PI, 1, 1];
export function chunkTrace(steps, sign = 1) {
  let turns = [-0.6, -1, 0.5, -0.2, -1.2, 0.8].map(x => sign * x);
  let speed = [0.2, -0.3, 0.1, 0.8, -0.2, 0.4];
  const frames = [{ turns, speed }];
  for (let k = 0; k < steps; k++) {
    const tau = k / steps;
    // 2 P(upper | draft) − 1, computed from the WHOLE previous draft.
    const dot = turns.reduce((sum, x, i) => sum + x * upper[i], 0);
    const m = Math.tanh(tau * dot / (1 - tau) ** 2);
    const update = (x, target) => x + (target - x) / ((1 - tau) * steps);
    turns = turns.map((x, i) => update(x, m * upper[i]));
    speed = speed.map((x, i) => update(x, speeds[i]));
    frames.push({ turns, speed });
  }
  return frames;
}

// Each row lasts one second. Rotate the local constant-twist arc into world
// coordinates. Sample within each arc for plotting, without Euler drift.
export function chunkPath({ turns, speed }, subdivisions = 20) {
  const path = [{ x: 0, y: 0, th: 0 }];
  for (let i = 0; i < turns.length; i++) {
    const pose = path.at(-1);
    const c = Math.cos(pose.th), s = Math.sin(pose.th);
    for (let j = 1; j <= subdivisions; j++) {
      const arc = exactState(speed[i] * Math.PI / 2, turns[i] * Math.PI / 2, j / subdivisions);
      path.push({
        x: pose.x + arc.x * c - arc.y * s,
        y: pose.y + arc.x * s + arc.y * c,
        th: pose.th + arc.th,
      });
    }
  }
  return path;
}
