/**
 * Statistical utilities for pet data analytics
 * Client-side implementation for React
 */

// ============================================================================
// Basic Statistical Functions
// ============================================================================

export function mean(values: number[]): number {
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

export function standardDeviation(values: number[], sample = true): number {
  const avg = mean(values);
  const squaredDiffs = values.map(v => Math.pow(v - avg, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0)
    / (values.length - (sample ? 1 : 0));
  return Math.sqrt(variance);
}

export function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

// ============================================================================
// Correlation Analysis
// ============================================================================

export interface CorrelationResult {
  r?: number;
  rho?: number;
  coefficient: number;
  n: number;
  pValue?: number;
  significant?: boolean;
  strength?: string;
  method: 'pearson' | 'spearman';
}

export function pearsonCorrelation(x: number[], y: number[]): CorrelationResult {
  if (x.length !== y.length || x.length === 0) {
    throw new Error('Arrays must be same length and non-empty');
  }

  const n = x.length;
  const meanX = mean(x);
  const meanY = mean(y);

  let numerator = 0;
  let sumSquaredX = 0;
  let sumSquaredY = 0;

  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    sumSquaredX += dx * dx;
    sumSquaredY += dy * dy;
  }

  if (sumSquaredX === 0 || sumSquaredY === 0) {
    return { r: 0, coefficient: 0, n, method: 'pearson' };
  }

  const r = numerator / Math.sqrt(sumSquaredX * sumSquaredY);
  return { r, coefficient: r, n, method: 'pearson' };
}

function rankData(arr: number[]): number[] {
  const sorted = arr.map((value, index) => ({ value, index }))
    .sort((a, b) => a.value - b.value);

  const ranks = new Array(arr.length);
  let i = 0;

  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && sorted[j].value === sorted[i].value) {
      j++;
    }
    const avgRank = (i + j + 1) / 2;
    for (let k = i; k < j; k++) {
      ranks[sorted[k].index] = avgRank;
    }
    i = j;
  }

  return ranks;
}

export function spearmanCorrelation(x: number[], y: number[]): CorrelationResult {
  if (x.length !== y.length || x.length === 0) {
    throw new Error('Arrays must be same length and non-empty');
  }

  const ranksX = rankData(x);
  const ranksY = rankData(y);
  const { r } = pearsonCorrelation(ranksX, ranksY);

  return { rho: r, coefficient: r, n: x.length, method: 'spearman' };
}

// ============================================================================
// Normalization Methods
// ============================================================================

export function minMaxNormalize(values: number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (max === min) {
    return values.map(() => 0.5);
  }

  return values.map(v => (v - min) / (max - min));
}

export function zScoreNormalize(values: number[]): number[] {
  const avg = mean(values);
  const std = standardDeviation(values);

  if (std === 0) {
    return values.map(() => 0);
  }

  return values.map(v => (v - avg) / std);
}

export function robustScale(values: number[]): number[] {
  const median = percentile(values, 50);
  const q1 = percentile(values, 25);
  const q3 = percentile(values, 75);
  const iqr = q3 - q1;

  if (iqr === 0) {
    return values.map(() => 0);
  }

  return values.map(v => (v - median) / iqr);
}

// ============================================================================
// Risk Scoring
// ============================================================================

export interface Signal {
  name: string;
  value: number;
  min?: number;
  max?: number;
  mean?: number;
  std?: number;
  weight?: number;
  invert?: boolean;
}

export function compositeScore(
  signals: Signal[],
  normalization: 'minmax' | 'zscore' | 'none' = 'minmax'
): number {
  const normalized = signals.map(signal => {
    let value = signal.value;

    if (normalization === 'minmax') {
      value = (value - (signal.min || 0)) / ((signal.max || 1) - (signal.min || 0));
    } else if (normalization === 'zscore') {
      value = (value - (signal.mean || 0)) / (signal.std || 1);
      value = (value + 3) / 6; // Convert to 0-1
    }

    if (signal.invert) {
      value = 1 - value;
    }

    value = Math.max(0, Math.min(1, value));

    return {
      normalizedValue: value,
      weight: signal.weight || 1
    };
  });

  const totalWeight = normalized.reduce((sum, s) => sum + s.weight, 0);
  const weightedSum = normalized.reduce((sum, s) => sum + s.normalizedValue * s.weight, 0);

  return (weightedSum / totalWeight) * 100;
}

// ============================================================================
// K-Means Clustering
// ============================================================================

function euclideanDistance(point1: number[], point2: number[]): number {
  return Math.sqrt(
    point1.reduce((sum, val, i) => sum + Math.pow(val - point2[i], 2), 0)
  );
}

export interface ClusterResult {
  centroids: number[][];
  assignments: number[];
  clusters: number[][];
  iterations: number;
}

export function kMeans(
  data: number[][],
  k: number,
  maxIterations = 100
): ClusterResult {
  const n = data.length;
  const dimensions = data[0].length;

  // Initialize centroids randomly
  let centroids: number[][] = [];
  const usedIndices = new Set<number>();
  while (centroids.length < k) {
    const idx = Math.floor(Math.random() * n);
    if (!usedIndices.has(idx)) {
      centroids.push([...data[idx]]);
      usedIndices.add(idx);
    }
  }

  let assignments = new Array(n).fill(0);
  let changed = true;
  let iterations = 0;

  while (changed && iterations < maxIterations) {
    changed = false;

    // Assign points to nearest centroid
    for (let i = 0; i < n; i++) {
      let minDist = Infinity;
      let closestCluster = 0;

      for (let c = 0; c < k; c++) {
        const dist = euclideanDistance(data[i], centroids[c]);
        if (dist < minDist) {
          minDist = dist;
          closestCluster = c;
        }
      }

      if (assignments[i] !== closestCluster) {
        assignments[i] = closestCluster;
        changed = true;
      }
    }

    // Recalculate centroids
    const newCentroids = Array(k).fill(null).map(() => Array(dimensions).fill(0));
    const counts = Array(k).fill(0);

    for (let i = 0; i < n; i++) {
      const cluster = assignments[i];
      counts[cluster]++;
      for (let d = 0; d < dimensions; d++) {
        newCentroids[cluster][d] += data[i][d];
      }
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        for (let d = 0; d < dimensions; d++) {
          newCentroids[c][d] /= counts[c];
        }
      }
    }

    centroids = newCentroids;
    iterations++;
  }

  const clusters = Array(k).fill(null).map(() => [] as number[]);
  for (let i = 0; i < n; i++) {
    clusters[assignments[i]].push(i);
  }

  return { centroids, assignments, clusters, iterations };
}

// ============================================================================
// Effect Size (Cohen's d)
// ============================================================================

export interface EffectSizeResult {
  d: number;
  absD: number;
  magnitude: string;
  mean1: number;
  mean2: number;
  sd1: number;
  sd2: number;
}

export function cohensD(group1: number[], group2: number[]): EffectSizeResult {
  const mean1 = mean(group1);
  const mean2 = mean(group2);
  const sd1 = standardDeviation(group1);
  const sd2 = standardDeviation(group2);

  const pooledSD = Math.sqrt((sd1 * sd1 + sd2 * sd2) / 2);
  const d = (mean1 - mean2) / pooledSD;
  const absD = Math.abs(d);

  let magnitude = '';
  if (absD < 0.2) magnitude = 'negligible';
  else if (absD < 0.5) magnitude = 'small';
  else if (absD < 0.8) magnitude = 'medium';
  else if (absD < 1.2) magnitude = 'large';
  else magnitude = 'very large';

  return {
    d: parseFloat(d.toFixed(3)),
    absD: parseFloat(absD.toFixed(3)),
    magnitude,
    mean1: parseFloat(mean1.toFixed(2)),
    mean2: parseFloat(mean2.toFixed(2)),
    sd1: parseFloat(sd1.toFixed(2)),
    sd2: parseFloat(sd2.toFixed(2))
  };
}

// ============================================================================
// Odds Ratio & Relative Risk
// ============================================================================

export interface OddsRatioResult {
  or: number;
  ci95: [number, number];
  interpretation: string;
  significant: boolean;
}

export function oddsRatio(
  a: number, // Exposed with outcome
  b: number, // Exposed without outcome
  c: number, // Unexposed with outcome
  d: number  // Unexposed without outcome
): OddsRatioResult {
  const or = (a * d) / (b * c);
  const seLogOR = Math.sqrt(1/a + 1/b + 1/c + 1/d);
  const zScore = 1.96;
  const logOR = Math.log(or);
  const ciLower = Math.exp(logOR - zScore * seLogOR);
  const ciUpper = Math.exp(logOR + zScore * seLogOR);

  let interpretation = '';
  if (ciLower > 1) {
    interpretation = 'Exposure significantly INCREASES odds';
  } else if (ciUpper < 1) {
    interpretation = 'Exposure significantly DECREASES odds';
  } else {
    interpretation = 'No significant association';
  }

  return {
    or: parseFloat(or.toFixed(3)),
    ci95: [parseFloat(ciLower.toFixed(3)), parseFloat(ciUpper.toFixed(3))],
    interpretation,
    significant: !(ciLower <= 1 && ciUpper >= 1)
  };
}

export interface RelativeRiskResult {
  rr: number;
  ci95: [number, number];
  riskExposed: number;
  riskUnexposed: number;
  riskDifference: number;
  interpretation: string;
  significant: boolean;
}

export function relativeRisk(
  a: number,
  b: number,
  c: number,
  d: number
): RelativeRiskResult {
  const riskExposed = a / (a + b);
  const riskUnexposed = c / (c + d);
  const rr = riskExposed / riskUnexposed;
  const seLogRR = Math.sqrt(1/a - 1/(a+b) + 1/c - 1/(c+d));
  const zScore = 1.96;
  const logRR = Math.log(rr);
  const ciLower = Math.exp(logRR - zScore * seLogRR);
  const ciUpper = Math.exp(logRR + zScore * seLogRR);
  const riskDifference = riskExposed - riskUnexposed;

  let interpretation = '';
  if (ciLower > 1) {
    interpretation = `Exposure increases risk by ${((rr - 1) * 100).toFixed(1)}%`;
  } else if (ciUpper < 1) {
    interpretation = `Exposure decreases risk by ${((1 - rr) * 100).toFixed(1)}%`;
  } else {
    interpretation = 'No significant association';
  }

  return {
    rr: parseFloat(rr.toFixed(3)),
    ci95: [parseFloat(ciLower.toFixed(3)), parseFloat(ciUpper.toFixed(3))],
    riskExposed: parseFloat((riskExposed * 100).toFixed(1)),
    riskUnexposed: parseFloat((riskUnexposed * 100).toFixed(1)),
    riskDifference: parseFloat((riskDifference * 100).toFixed(1)),
    interpretation,
    significant: !(ciLower <= 1 && ciUpper >= 1)
  };
}
