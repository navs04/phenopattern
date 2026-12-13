/**
 * The maths behind the "why common symptoms don't count" demo on the How it works page.
 *
 * Toy null model: if two symptoms occur independently, with prevalences pA and pB in a cohort of n patients, each patient
 * has both with probability p = pA * pB, so the number of patients with both is Binomial(n, p).
 *   expected = n * p            what chance predicts
 *   lift     = observed / expected
 *   tail     = P(X >= observed)  how often chance alone gives at least this many
 *
 * The real pipeline asks a harder question (whole groups, many comparisons, patient symptom counts preserved). This
 * toy only illustrates the idea that "unusual" is relative to how common each symptom already is.
 */

export function expectedCooccurrence(n: number, pA: number, pB: number): number {
  return n * pA * pB;
}

export function lift(observed: number, expected: number): number | null {
  return expected > 0 ? observed / expected : null;
}

/** P(X >= k) for X ~ Binomial(n, p), computed in log space so large n and tiny p do not underflow. */
export function binomialTail(n: number, p: number, k: number): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const lp = Math.log(p);
  const lq = Math.log1p(-p);
  let logPmf = n * lq; // P(X = 0)
  const logs: number[] = [logPmf];
  for (let i = 0; i < n; i++) {
    logPmf += Math.log((n - i) / (i + 1)) + lp - lq; // P(X = i+1) from P(X = i)
    logs.push(logPmf);
  }
  const tail = logs.slice(k);
  const m = Math.max(...tail);
  const sum = tail.reduce((acc, l) => acc + Math.exp(l - m), 0);
  return Math.min(1, Math.exp(m) * sum);
}

export type Surprise = "ordinary" | "unusual" | "very-unusual";

/** Plain-language reading of the tail probability. Mentions multiple looks, which is the whole reason for FDR control. */
export function describeSurprise(tail: number): { level: Surprise; text: string } {
  if (tail >= 0.05) {
    return { level: "ordinary", text: "Not unusual: chance alone gives this many pairs quite often." };
  }
  if (tail >= 0.001) {
    return {
      level: "unusual",
      text: "Somewhat unusual, but with thousands of symptom pairs to check, a few would look like this by luck alone.",
    };
  }
  return { level: "very-unusual", text: "Very unusual: chance almost never gives this many, even before correcting for the number of pairs checked." };
}

export interface ToyInput {
  n: number;
  prevalenceA: number; // 0..1
  prevalenceB: number;
  observed: number;
}

export interface ToyResult {
  expected: number;
  lift: number | null;
  tail: number;
  maxObserved: number;
  surprise: ReturnType<typeof describeSurprise>;
}

/** Observed co-occurrence cannot exceed the number of patients having the rarer symptom. */
export function maxCooccurrence(n: number, pA: number, pB: number): number {
  return Math.max(0, Math.floor(n * Math.min(pA, pB)));
}

export function evaluateToy(input: ToyInput): ToyResult {
  const { n, prevalenceA: pA, prevalenceB: pB } = input;
  const maxObserved = maxCooccurrence(n, pA, pB);
  const observed = Math.min(Math.max(Math.round(input.observed), 0), maxObserved);
  const expected = expectedCooccurrence(n, pA, pB);
  const tail = binomialTail(n, pA * pB, observed);
  return { expected, lift: lift(observed, expected), tail, maxObserved, surprise: describeSurprise(tail) };
}

export const PRESETS: { id: string; label: string; blurb: string; input: ToyInput }[] = [
  {
    id: "common",
    label: "Two common symptoms",
    blurb: "Fatigue and headache are both common, so many people have both.",
    input: { n: 1000, prevalenceA: 0.2, prevalenceB: 0.18, observed: 38 },
  },
  {
    id: "rare",
    label: "Two rare symptoms",
    blurb: "Two rare symptoms that seven patients share is a different story.",
    input: { n: 1000, prevalenceA: 0.01, prevalenceB: 0.015, observed: 7 },
  },
];

/** "39% of the time" for ordinary tails, "about 1 in 3,000,000" for tiny ones. */
export function describeTail(tail: number): string {
  if (!(tail > 0)) return "essentially never";
  if (tail >= 0.01) return `about ${(tail * 100).toFixed(tail >= 0.1 ? 0 : 1)}% of the time`;
  const odds = Math.round(1 / tail);
  return odds >= 1e12 ? "essentially never" : `about 1 time in ${new Intl.NumberFormat("en-US").format(odds)}`;
}
