/**
 * Statistical Analysis Utilities
 * Pure functions for cross-company pet data correlation analysis
 */

// ============================================
// BASIC STATISTICS
// ============================================

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const squareDiffs = values.map(v => Math.pow(v - avg, 2));
  return Math.sqrt(squareDiffs.reduce((sum, v) => sum + v, 0) / (values.length - 1));
}

export function variance(values: number[]): number {
  return Math.pow(stdDev(values), 2);
}

// ============================================
// NORMALIZATION
// ============================================

export function normalizeMinMax(values: number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return values.map(() => 0.5);
  return values.map(v => (v - min) / (max - min));
}

export function normalizeZScore(values: number[]): number[] {
  const avg = mean(values);
  const sd = stdDev(values);
  if (sd === 0) return values.map(() => 0);
  return values.map(v => (v - avg) / sd);
}

// ============================================
// CORRELATION ANALYSIS
// ============================================

export interface CorrelationResult {
  coefficient: number;
  pValue: number;
  n: number;
  interpretation: string;
}

/**
 * Pearson correlation coefficient
 * Use for linear relationships between continuous variables
 */
export function pearsonCorrelation(x: number[], y: number[]): CorrelationResult {
  const n = Math.min(x.length, y.length);
  if (n < 3) return { coefficient: 0, pValue: 1, n, interpretation: 'insufficient data' };

  const xSlice = x.slice(0, n);
  const ySlice = y.slice(0, n);

  const xMean = mean(xSlice);
  const yMean = mean(ySlice);

  let numerator = 0;
  let xSumSq = 0;
  let ySumSq = 0;

  for (let i = 0; i < n; i++) {
    const xDiff = xSlice[i] - xMean;
    const yDiff = ySlice[i] - yMean;
    numerator += xDiff * yDiff;
    xSumSq += xDiff * xDiff;
    ySumSq += yDiff * yDiff;
  }

  const denominator = Math.sqrt(xSumSq * ySumSq);
  if (denominator === 0) return { coefficient: 0, pValue: 1, n, interpretation: 'no variance' };

  const r = numerator / denominator;

  // Calculate p-value using t-distribution approximation
  const t = r * Math.sqrt((n - 2) / (1 - r * r));
  const pValue = tDistributionPValue(Math.abs(t), n - 2);

  return {
    coefficient: r,
    pValue,
    n,
    interpretation: interpretCorrelation(r, pValue)
  };
}

/**
 * Spearman rank correlation
 * Use for monotonic (not necessarily linear) relationships
 */
export function spearmanCorrelation(x: number[], y: number[]): CorrelationResult {
  const n = Math.min(x.length, y.length);
  if (n < 3) return { coefficient: 0, pValue: 1, n, interpretation: 'insufficient data' };

  // Convert to ranks
  const xRanks = toRanks(x.slice(0, n));
  const yRanks = toRanks(y.slice(0, n));

  // Use Pearson on ranks
  return pearsonCorrelation(xRanks, yRanks);
}

function toRanks(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ value: v, index: i }));
  indexed.sort((a, b) => a.value - b.value);

  const ranks = new Array(values.length);
  for (let i = 0; i < indexed.length; i++) {
    ranks[indexed[i].index] = i + 1;
  }
  return ranks;
}

/**
 * Partial correlation - correlation between x and y controlling for z
 */
export function partialCorrelation(x: number[], y: number[], z: number[]): number {
  const rxy = pearsonCorrelation(x, y).coefficient;
  const rxz = pearsonCorrelation(x, z).coefficient;
  const ryz = pearsonCorrelation(y, z).coefficient;

  const numerator = rxy - (rxz * ryz);
  const denominator = Math.sqrt((1 - rxz * rxz) * (1 - ryz * ryz));

  if (denominator === 0) return 0;
  return numerator / denominator;
}

function interpretCorrelation(r: number, p: number): string {
  if (p > 0.05) return 'not significant';
  const absR = Math.abs(r);
  if (absR < 0.1) return 'negligible';
  if (absR < 0.3) return 'weak';
  if (absR < 0.5) return 'moderate';
  if (absR < 0.7) return 'strong';
  return 'very strong';
}

// ============================================
// EFFECT SIZE
// ============================================

export interface EffectSizeResult {
  d: number;
  interpretation: string;
  group1Mean: number;
  group2Mean: number;
  pooledSD: number;
}

/**
 * Cohen's d - standardized effect size between two groups
 */
export function cohensD(group1: number[], group2: number[]): EffectSizeResult {
  const m1 = mean(group1);
  const m2 = mean(group2);
  const s1 = stdDev(group1);
  const s2 = stdDev(group2);
  const n1 = group1.length;
  const n2 = group2.length;

  // Pooled standard deviation
  const pooledVar = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2);
  const pooledSD = Math.sqrt(pooledVar);

  if (pooledSD === 0) {
    return { d: 0, interpretation: 'no variance', group1Mean: m1, group2Mean: m2, pooledSD: 0 };
  }

  const d = (m1 - m2) / pooledSD;

  return {
    d,
    interpretation: interpretCohensD(d),
    group1Mean: m1,
    group2Mean: m2,
    pooledSD
  };
}

function interpretCohensD(d: number): string {
  const absD = Math.abs(d);
  if (absD < 0.2) return 'negligible';
  if (absD < 0.5) return 'small';
  if (absD < 0.8) return 'medium';
  return 'large';
}

// ============================================
// ODDS RATIO & RELATIVE RISK
// ============================================

export interface OddsRatioResult {
  oddsRatio: number;
  ci95Lower: number;
  ci95Upper: number;
  pValue: number;
  interpretation: string;
  contingencyTable: { a: number; b: number; c: number; d: number };
}

/**
 * Calculate odds ratio from 2x2 contingency table
 *
 *          | Outcome+ | Outcome- |
 * ---------|----------|----------|
 * Exposed+ |    a     |    b     |
 * Exposed- |    c     |    d     |
 */
export function oddsRatio(a: number, b: number, c: number, d: number): OddsRatioResult {
  // Add 0.5 to cells with 0 to avoid division by zero (Haldane-Anscombe correction)
  const aAdj = a === 0 ? 0.5 : a;
  const bAdj = b === 0 ? 0.5 : b;
  const cAdj = c === 0 ? 0.5 : c;
  const dAdj = d === 0 ? 0.5 : d;

  const or = (aAdj * dAdj) / (bAdj * cAdj);

  // 95% CI using Woolf's method
  const lnOR = Math.log(or);
  const se = Math.sqrt(1/aAdj + 1/bAdj + 1/cAdj + 1/dAdj);
  const ci95Lower = Math.exp(lnOR - 1.96 * se);
  const ci95Upper = Math.exp(lnOR + 1.96 * se);

  // Chi-square test for p-value
  const n = a + b + c + d;
  const expected_a = (a + b) * (a + c) / n;
  const expected_b = (a + b) * (b + d) / n;
  const expected_c = (c + d) * (a + c) / n;
  const expected_d = (c + d) * (b + d) / n;

  const chiSq = Math.pow(a - expected_a, 2) / expected_a +
                Math.pow(b - expected_b, 2) / expected_b +
                Math.pow(c - expected_c, 2) / expected_c +
                Math.pow(d - expected_d, 2) / expected_d;

  const pValue = chiSquarePValue(chiSq, 1);

  return {
    oddsRatio: or,
    ci95Lower,
    ci95Upper,
    pValue,
    interpretation: interpretOddsRatio(or, ci95Lower, ci95Upper),
    contingencyTable: { a, b, c, d }
  };
}

/**
 * Relative Risk - for cohort studies
 */
export function relativeRisk(a: number, b: number, c: number, d: number): {
  rr: number;
  ci95Lower: number;
  ci95Upper: number;
  riskExposed: number;
  riskUnexposed: number;
} {
  const riskExposed = a / (a + b);
  const riskUnexposed = c / (c + d);
  const rr = riskExposed / riskUnexposed;

  // 95% CI
  const lnRR = Math.log(rr);
  const se = Math.sqrt((1 - riskExposed) / (a) + (1 - riskUnexposed) / (c));

  return {
    rr,
    ci95Lower: Math.exp(lnRR - 1.96 * se),
    ci95Upper: Math.exp(lnRR + 1.96 * se),
    riskExposed,
    riskUnexposed
  };
}

function interpretOddsRatio(or: number, lower: number, upper: number): string {
  if (lower <= 1 && upper >= 1) return 'not significant (CI includes 1)';
  if (or < 0.5) return 'strong protective effect';
  if (or < 1) return 'protective effect';
  if (or < 2) return 'weak risk factor';
  if (or < 3) return 'moderate risk factor';
  return 'strong risk factor';
}

// ============================================
// COMPOSITE RISK SCORING
// ============================================

export interface Signal {
  name: string;
  value: number;
  weight: number;
}

/**
 * Calculate composite risk score from weighted signals
 * All signals should be normalized 0-1 where 1 = highest risk
 */
export function compositeRiskScore(signals: Signal[]): {
  score: number;
  tier: 'low' | 'medium' | 'high';
  contributions: { name: string; contribution: number }[];
} {
  const totalWeight = signals.reduce((sum, s) => sum + s.weight, 0);
  if (totalWeight === 0) return { score: 0, tier: 'low', contributions: [] };

  const contributions = signals.map(s => ({
    name: s.name,
    contribution: (s.value * s.weight / totalWeight) * 100
  }));

  const score = contributions.reduce((sum, c) => sum + c.contribution, 0);

  let tier: 'low' | 'medium' | 'high';
  if (score < 33) tier = 'low';
  else if (score < 66) tier = 'medium';
  else tier = 'high';

  return { score, tier, contributions };
}

// ============================================
// K-MEANS CLUSTERING
// ============================================

export interface ClusterResult {
  centroids: number[][];
  assignments: number[];
  sizes: number[];
  inertia: number;
}

/**
 * K-means clustering algorithm
 */
export function kMeans(data: number[][], k: number, maxIterations = 100): ClusterResult {
  if (data.length === 0 || k <= 0) {
    return { centroids: [], assignments: [], sizes: [], inertia: 0 };
  }

  const n = data.length;
  const dims = data[0].length;

  // Initialize centroids using k-means++
  const centroids = initCentroidsKMeansPP(data, k);
  let assignments = new Array(n).fill(0);

  for (let iter = 0; iter < maxIterations; iter++) {
    // Assign points to nearest centroid
    const newAssignments = data.map(point => {
      let minDist = Infinity;
      let closest = 0;
      for (let c = 0; c < k; c++) {
        const dist = euclideanDistance(point, centroids[c]);
        if (dist < minDist) {
          minDist = dist;
          closest = c;
        }
      }
      return closest;
    });

    // Check convergence
    if (arraysEqual(assignments, newAssignments)) break;
    assignments = newAssignments;

    // Update centroids
    for (let c = 0; c < k; c++) {
      const clusterPoints = data.filter((_, i) => assignments[i] === c);
      if (clusterPoints.length > 0) {
        for (let d = 0; d < dims; d++) {
          centroids[c][d] = mean(clusterPoints.map(p => p[d]));
        }
      }
    }
  }

  // Calculate cluster sizes and inertia
  const sizes = new Array(k).fill(0);
  let inertia = 0;
  for (let i = 0; i < n; i++) {
    sizes[assignments[i]]++;
    inertia += Math.pow(euclideanDistance(data[i], centroids[assignments[i]]), 2);
  }

  return { centroids, assignments, sizes, inertia };
}

function initCentroidsKMeansPP(data: number[][], k: number): number[][] {
  const centroids: number[][] = [];
  const n = data.length;

  // First centroid: random
  centroids.push([...data[Math.floor(Math.random() * n)]]);

  // Subsequent centroids: weighted by distance squared
  while (centroids.length < k) {
    const distances = data.map(point => {
      const minDist = Math.min(...centroids.map(c => euclideanDistance(point, c)));
      return minDist * minDist;
    });
    const totalDist = distances.reduce((a, b) => a + b, 0);

    let r = Math.random() * totalDist;
    for (let i = 0; i < n; i++) {
      r -= distances[i];
      if (r <= 0) {
        centroids.push([...data[i]]);
        break;
      }
    }
  }

  return centroids;
}

function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += Math.pow(a[i] - b[i], 2);
  }
  return Math.sqrt(sum);
}

function arraysEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

// ============================================
// STATISTICAL TESTS
// ============================================

export interface TTestResult {
  t: number;
  pValue: number;
  df: number;
  significant: boolean;
}

/**
 * Independent samples t-test
 */
export function tTest(group1: number[], group2: number[]): TTestResult {
  const n1 = group1.length;
  const n2 = group2.length;
  const m1 = mean(group1);
  const m2 = mean(group2);
  const v1 = variance(group1);
  const v2 = variance(group2);

  // Welch's t-test (unequal variances)
  const se = Math.sqrt(v1 / n1 + v2 / n2);
  if (se === 0) return { t: 0, pValue: 1, df: n1 + n2 - 2, significant: false };

  const t = (m1 - m2) / se;

  // Welch-Satterthwaite degrees of freedom
  const df = Math.pow(v1 / n1 + v2 / n2, 2) /
    (Math.pow(v1 / n1, 2) / (n1 - 1) + Math.pow(v2 / n2, 2) / (n2 - 1));

  const pValue = tDistributionPValue(Math.abs(t), df);

  return {
    t,
    pValue,
    df,
    significant: pValue < 0.05
  };
}

// ============================================
// P-VALUE APPROXIMATIONS
// ============================================

/**
 * Approximate p-value from t-distribution
 * Using Abramowitz and Stegun approximation
 */
function tDistributionPValue(t: number, df: number): number {
  // For large df, use normal approximation
  if (df > 100) {
    return 2 * (1 - normalCDF(Math.abs(t)));
  }

  const x = df / (df + t * t);
  const beta = incompleteBeta(x, df / 2, 0.5);
  return beta; // Two-tailed
}

/**
 * Approximate p-value from chi-square distribution
 */
function chiSquarePValue(chiSq: number, df: number): number {
  if (chiSq <= 0) return 1;
  return 1 - gammaCDF(chiSq / 2, df / 2);
}

// Approximations for normal CDF and incomplete beta
function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);

  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return 0.5 * (1 + sign * y);
}

function incompleteBeta(x: number, a: number, b: number): number {
  // Simplified approximation
  if (x === 0) return 0;
  if (x === 1) return 1;

  // Use continued fraction approximation
  const bt = Math.exp(
    lnGamma(a + b) - lnGamma(a) - lnGamma(b) +
    a * Math.log(x) + b * Math.log(1 - x)
  );

  if (x < (a + 1) / (a + b + 2)) {
    return bt * betaCF(x, a, b) / a;
  } else {
    return 1 - bt * betaCF(1 - x, b, a) / b;
  }
}

function betaCF(x: number, a: number, b: number): number {
  const maxIter = 100;
  const eps = 3e-7;

  let qab = a + b;
  let qap = a + 1;
  let qam = a - 1;
  let c = 1;
  let d = 1 - qab * x / qap;
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIter; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < eps) break;
  }

  return h;
}

function lnGamma(x: number): number {
  const cof = [
    76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5
  ];

  let y = x;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;

  for (let j = 0; j < 6; j++) {
    ser += cof[j] / ++y;
  }

  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

function gammaCDF(x: number, a: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    return gammaSeriesLower(a, x);
  } else {
    return 1 - gammaCFUpper(a, x);
  }
}

function gammaSeriesLower(a: number, x: number): number {
  const gln = lnGamma(a);
  let ap = a;
  let sum = 1 / a;
  let del = sum;

  for (let n = 1; n <= 100; n++) {
    ap++;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) < Math.abs(sum) * 3e-7) {
      return sum * Math.exp(-x + a * Math.log(x) - gln);
    }
  }
  return sum * Math.exp(-x + a * Math.log(x) - gln);
}

function gammaCFUpper(a: number, x: number): number {
  const gln = lnGamma(a);
  let b = x + 1 - a;
  let c = 1 / 1e-30;
  let d = 1 / b;
  let h = d;

  for (let i = 1; i <= 100; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = b + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-7) break;
  }

  return Math.exp(-x + a * Math.log(x) - gln) * h;
}

// ============================================
// LEAD-LAG CORRELATION
// ============================================

/**
 * Calculate correlation at different time lags
 * Positive lag means x leads y
 */
export function crossCorrelation(
  x: number[],
  y: number[],
  maxLag: number
): { lag: number; correlation: number }[] {
  const results: { lag: number; correlation: number }[] = [];

  for (let lag = -maxLag; lag <= maxLag; lag++) {
    let xSlice: number[];
    let ySlice: number[];

    if (lag >= 0) {
      xSlice = x.slice(0, x.length - lag);
      ySlice = y.slice(lag);
    } else {
      xSlice = x.slice(-lag);
      ySlice = y.slice(0, y.length + lag);
    }

    if (xSlice.length >= 3) {
      const corr = pearsonCorrelation(xSlice, ySlice);
      results.push({ lag, correlation: corr.coefficient });
    }
  }

  return results;
}
