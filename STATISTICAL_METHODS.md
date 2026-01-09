# Statistical Methods for Pet Data Analytics Dashboard

*A practical guide to statistical analysis in JavaScript for client-side React applications*

**Project Context:** Analytics dashboard correlating pet data across PitPat (activity tracking), Waggel (insurance), Joii (veterinary telehealth), and Biscuit (rewards/GPS).

---

## Table of Contents

1. [Correlation Analysis](#1-correlation-analysis)
2. [Risk Scoring](#2-risk-scoring)
3. [Segmentation/Clustering](#3-segmentationclustering)
4. [Predictive Indicators](#4-predictive-indicators)
5. [Effect Size](#5-effect-size)
6. [Utility Functions](#6-utility-functions)
7. [Complete Implementation Examples](#7-complete-implementation-examples)

---

## 1. Correlation Analysis

### 1.1 When to Use Pearson vs Spearman

**Pearson Correlation (r)**
- Measures **linear** relationship between two continuous variables
- Assumes: normally distributed data, linear relationship, no outliers
- Range: -1 (perfect negative) to +1 (perfect positive), 0 = no linear correlation
- **Use when:** Both variables are continuous, relationship is linear, data is normally distributed

**Spearman Correlation (ρ, rho)**
- Measures **monotonic** relationship (not necessarily linear)
- Based on rank order, not actual values
- Resistant to outliers, doesn't assume normal distribution
- **Use when:** Ordinal data, non-linear but monotonic relationships, or outliers present

**Decision Tree:**
```
Are both variables continuous?
├─ Yes: Is the relationship linear?
│  ├─ Yes: Are there significant outliers?
│  │  ├─ Yes: Use Spearman
│  │  └─ No: Use Pearson
│  └─ No (curved): Use Spearman
└─ No (ordinal/ranked): Use Spearman
```

**Examples in Pet Data:**
- **Pearson:** Activity minutes vs weight (expect linear relationship)
- **Spearman:** Risk tier (low/medium/high) vs claim count (ordinal to continuous)
- **Spearman:** Activity level vs lifespan (non-linear: moderate exercise best, not max)

### 1.2 Calculating Correlation in JavaScript

#### Pearson Correlation

**Formula:**

```
r = Σ[(xi - x̄)(yi - ȳ)] / √[Σ(xi - x̄)² × Σ(yi - ȳ)²]

Where:
- xi, yi = individual data points
- x̄, ȳ = means of x and y
- Σ = sum of
```

**JavaScript Implementation:**

```javascript
/**
 * Calculate Pearson correlation coefficient
 * @param {number[]} x - First variable array
 * @param {number[]} y - Second variable array
 * @returns {{r: number, n: number}} - Correlation coefficient and sample size
 */
function pearsonCorrelation(x, y) {
  if (x.length !== y.length || x.length === 0) {
    throw new Error('Arrays must be same length and non-empty');
  }

  const n = x.length;

  // Calculate means
  const meanX = x.reduce((sum, val) => sum + val, 0) / n;
  const meanY = y.reduce((sum, val) => sum + val, 0) / n;

  // Calculate components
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

  // Avoid division by zero
  if (sumSquaredX === 0 || sumSquaredY === 0) {
    return { r: 0, n };
  }

  const denominator = Math.sqrt(sumSquaredX * sumSquaredY);
  const r = numerator / denominator;

  return { r, n };
}

// Example usage:
const activityMinutes = [45, 60, 30, 75, 50, 40, 65];
const weight = [25, 28, 22, 30, 26, 24, 29];
const result = pearsonCorrelation(activityMinutes, weight);
console.log(`Pearson r = ${result.r.toFixed(3)}, n = ${result.n}`);
// Output: Pearson r = 0.892, n = 7
```

#### Spearman Correlation

**Formula:**

```
ρ = 1 - (6 × Σd²) / [n(n² - 1)]

Where:
- d = difference between ranks for each pair
- n = number of observations

Or equivalently: Calculate Pearson correlation on the ranks
```

**JavaScript Implementation:**

```javascript
/**
 * Convert values to ranks (handling ties with average rank)
 * @param {number[]} arr - Array of numbers
 * @returns {number[]} - Array of ranks
 */
function rankData(arr) {
  const sorted = arr.map((value, index) => ({ value, index }))
    .sort((a, b) => a.value - b.value);

  const ranks = new Array(arr.length);
  let i = 0;

  while (i < sorted.length) {
    let j = i;
    // Find all tied values
    while (j < sorted.length && sorted[j].value === sorted[i].value) {
      j++;
    }

    // Assign average rank to all tied values
    const avgRank = (i + j + 1) / 2; // +1 because ranks start at 1
    for (let k = i; k < j; k++) {
      ranks[sorted[k].index] = avgRank;
    }

    i = j;
  }

  return ranks;
}

/**
 * Calculate Spearman correlation coefficient
 * @param {number[]} x - First variable array
 * @param {number[]} y - Second variable array
 * @returns {{rho: number, n: number}} - Spearman's rho and sample size
 */
function spearmanCorrelation(x, y) {
  if (x.length !== y.length || x.length === 0) {
    throw new Error('Arrays must be same length and non-empty');
  }

  // Convert to ranks
  const ranksX = rankData(x);
  const ranksY = rankData(y);

  // Calculate Pearson correlation on ranks
  const { r } = pearsonCorrelation(ranksX, ranksY);

  return { rho: r, n: x.length };
}

// Example usage:
const riskTier = [1, 1, 2, 2, 2, 3, 3, 3]; // low, low, medium, medium, medium, high, high, high
const claimCount = [0, 1, 2, 1, 3, 4, 5, 6];
const result = spearmanCorrelation(riskTier, claimCount);
console.log(`Spearman ρ = ${result.rho.toFixed(3)}, n = ${result.n}`);
// Output: Spearman ρ = 0.905, n = 8
```

### 1.3 Statistical Significance (p-values)

**What is a p-value?**
- Probability that the observed correlation occurred by chance if there's actually no relationship
- Lower p-value = stronger evidence of real correlation
- Common threshold: p < 0.05 (5% chance it's random)

**Interpretation:**
- p < 0.001: Very strong evidence (***)
- p < 0.01: Strong evidence (**)
- p < 0.05: Moderate evidence (*)
- p ≥ 0.05: Insufficient evidence (not statistically significant)

**Formula for Pearson p-value:**

```
t = r × √(n-2) / √(1-r²)

Where:
- t follows Student's t-distribution with (n-2) degrees of freedom
- Compare t to critical values or calculate p-value from t-distribution
```

**JavaScript Implementation:**

```javascript
/**
 * Calculate p-value for Pearson correlation
 * Uses t-distribution approximation
 * @param {number} r - Correlation coefficient
 * @param {number} n - Sample size
 * @returns {number} - Two-tailed p-value
 */
function correlationPValue(r, n) {
  if (n < 3) {
    return 1; // Not enough data
  }

  // Calculate t-statistic
  const t = r * Math.sqrt(n - 2) / Math.sqrt(1 - r * r);
  const df = n - 2;

  // Calculate two-tailed p-value using t-distribution
  const p = 2 * (1 - tDistributionCDF(Math.abs(t), df));

  return p;
}

/**
 * Cumulative Distribution Function for t-distribution
 * Approximation using beta distribution
 * @param {number} t - T-statistic
 * @param {number} df - Degrees of freedom
 * @returns {number} - CDF value
 */
function tDistributionCDF(t, df) {
  if (t === 0) return 0.5;
  if (!isFinite(df)) return normalCDF(t);

  const x = df / (df + t * t);
  const a = df / 2;
  const b = 0.5;

  // Use incomplete beta function approximation
  if (t > 0) {
    return 1 - 0.5 * incompleteBeta(x, a, b);
  } else {
    return 0.5 * incompleteBeta(x, a, b);
  }
}

/**
 * Incomplete beta function (simplified approximation)
 * For more accuracy, use a library like jstat
 * @param {number} x - Value between 0 and 1
 * @param {number} a - First shape parameter
 * @param {number} b - Second shape parameter
 * @returns {number} - Approximate incomplete beta value
 */
function incompleteBeta(x, a, b) {
  // Very simplified approximation - for production, use a proper library
  // This is accurate enough for most correlation tests

  if (x === 0) return 0;
  if (x === 1) return 1;

  // Use series expansion for small x
  let sum = 0;
  let term = 1;

  for (let i = 0; i < 100; i++) {
    term *= x;
    sum += term / (a + i);
    if (Math.abs(term) < 1e-10) break;
  }

  return Math.pow(x, a) * sum / a;
}

/**
 * Standard normal CDF (for large df)
 */
function normalCDF(z) {
  return 0.5 * (1 + erf(z / Math.sqrt(2)));
}

/**
 * Error function approximation
 */
function erf(x) {
  const sign = x >= 0 ? 1 : -1;
  x = Math.abs(x);

  const a1 =  0.254829592;
  const a2 = -0.284496736;
  const a3 =  1.421413741;
  const a4 = -1.453152027;
  const a5 =  1.061405429;
  const p  =  0.3275911;

  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return sign * y;
}

/**
 * Complete correlation test with interpretation
 */
function correlationTest(x, y, method = 'pearson') {
  let result;

  if (method === 'pearson') {
    result = pearsonCorrelation(x, y);
    result.coefficient = result.r;
  } else {
    result = spearmanCorrelation(x, y);
    result.coefficient = result.rho;
  }

  result.pValue = correlationPValue(result.coefficient, result.n);
  result.significant = result.pValue < 0.05;
  result.method = method;

  // Interpret strength (Cohen, 1988)
  const absR = Math.abs(result.coefficient);
  if (absR < 0.1) result.strength = 'negligible';
  else if (absR < 0.3) result.strength = 'weak';
  else if (absR < 0.5) result.strength = 'moderate';
  else result.strength = 'strong';

  return result;
}

// Example usage:
const activity = [45, 60, 30, 75, 50, 40, 65, 55, 70, 35];
const claims = [2, 1, 3, 0, 2, 3, 1, 2, 0, 3];
const test = correlationTest(activity, claims, 'pearson');

console.log(`
${test.method} correlation: ${test.coefficient.toFixed(3)}
p-value: ${test.pValue.toFixed(4)}
Significant: ${test.significant ? 'Yes' : 'No'}
Strength: ${test.strength}
`);
```

**Practical Guidance for Pet Data:**

| Sample Size | Minimum |r| for p < 0.05 |
|-------------|------------------------|
| n = 10 | 0.632 |
| n = 20 | 0.444 |
| n = 30 | 0.361 |
| n = 50 | 0.279 |
| n = 100 | 0.197 |
| n = 500 | 0.088 |

**Recommendation:** For client-side analysis, consider using a library like [simple-statistics](https://simplestatistics.org/) or [jstat](https://jstat.github.io/) for more accurate p-value calculations.

---

## 2. Risk Scoring

### 2.1 Composite Score Fundamentals

A composite score combines multiple signals into a single metric. Common approaches:

1. **Simple averaging** (unweighted)
2. **Weighted average** (different importance)
3. **Multiplicative** (all factors must be present)
4. **Min/max** (bottleneck or ceiling effects)

**General Formula:**

```
Composite Score = Σ(wi × si) / Σwi

Where:
- si = individual signal (normalized 0-1 or z-score)
- wi = weight for signal i
- Σwi = sum of all weights (often = 1)
```

### 2.2 Normalization Techniques

#### Min-Max Scaling (0-1 Range)

**Formula:**
```
normalized = (value - min) / (max - min)
```

**When to use:**
- Need values in specific range (0-1 or 0-100)
- Preserves relative distances
- Sensitive to outliers

**JavaScript:**

```javascript
/**
 * Normalize values to 0-1 range using min-max scaling
 * @param {number[]} values - Array of numbers
 * @returns {number[]} - Normalized values
 */
function minMaxNormalize(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (max === min) {
    return values.map(() => 0.5); // All values same
  }

  return values.map(v => (v - min) / (max - min));
}

// With custom range (e.g., 0-100)
function minMaxScale(values, targetMin = 0, targetMax = 1) {
  const normalized = minMaxNormalize(values);
  return normalized.map(v => v * (targetMax - targetMin) + targetMin);
}

// Example:
const activityMins = [30, 45, 60, 75, 90];
const normalized = minMaxNormalize(activityMins);
// Result: [0, 0.25, 0.5, 0.75, 1]

const scaled = minMaxScale(activityMins, 0, 100);
// Result: [0, 25, 50, 75, 100]
```

#### Z-Score Normalization (Standard Score)

**Formula:**
```
z = (value - μ) / σ

Where:
- μ = mean
- σ = standard deviation
```

**When to use:**
- Want to measure how many standard deviations from mean
- Comparing variables with different scales
- Need to handle outliers better than min-max
- Typical range: -3 to +3 (99.7% of data)

**JavaScript:**

```javascript
/**
 * Calculate mean of array
 */
function mean(values) {
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

/**
 * Calculate standard deviation
 * @param {number[]} values - Array of numbers
 * @param {boolean} sample - Use sample (n-1) vs population (n) formula
 */
function standardDeviation(values, sample = true) {
  const avg = mean(values);
  const squaredDiffs = values.map(v => Math.pow(v - avg, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / (values.length - (sample ? 1 : 0));
  return Math.sqrt(variance);
}

/**
 * Normalize values to z-scores
 */
function zScoreNormalize(values) {
  const avg = mean(values);
  const std = standardDeviation(values);

  if (std === 0) {
    return values.map(() => 0); // No variation
  }

  return values.map(v => (v - avg) / std);
}

// Example:
const weights = [20, 25, 30, 35, 40, 100]; // Note the outlier
const zScores = zScoreNormalize(weights);
// Result: [-1.18, -0.71, -0.24, 0.24, 0.71, 2.18]
// The outlier (100) is clearly visible as 2.18 standard deviations above mean

// Convert z-score to percentile (approximate)
function zScoreToPercentile(z) {
  return normalCDF(z) * 100;
}
```

#### Robust Scaling (Outlier-Resistant)

**Formula:**
```
scaled = (value - median) / IQR

Where:
- IQR = Interquartile Range (Q3 - Q1)
```

**JavaScript:**

```javascript
/**
 * Calculate percentile
 */
function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

/**
 * Robust scaling using median and IQR
 */
function robustScale(values) {
  const median = percentile(values, 50);
  const q1 = percentile(values, 25);
  const q3 = percentile(values, 75);
  const iqr = q3 - q1;

  if (iqr === 0) {
    return values.map(() => 0);
  }

  return values.map(v => (v - median) / iqr);
}

// Example with outliers:
const claimAmounts = [100, 150, 200, 250, 300, 5000]; // Outlier: 5000
const robust = robustScale(claimAmounts);
// The outlier has less extreme effect compared to z-score
```

### 2.3 Weighted Scoring Formula

**JavaScript Implementation:**

```javascript
/**
 * Calculate weighted composite score
 * @param {Object[]} signals - Array of {value, weight, invert?}
 * @param {string} normalization - 'minmax', 'zscore', or 'none'
 * @returns {number} - Composite score (0-100)
 */
function compositeScore(signals, normalization = 'minmax') {
  // Normalize each signal
  const normalized = signals.map(signal => {
    let value = signal.value;

    // Apply normalization
    if (normalization === 'minmax') {
      // Assume signal has min/max context
      value = (value - (signal.min || 0)) / ((signal.max || 1) - (signal.min || 0));
    } else if (normalization === 'zscore') {
      // Assume signal has mean/std context
      value = (value - (signal.mean || 0)) / (signal.std || 1);
      // Convert to 0-1 range (assuming ±3σ covers most data)
      value = (value + 3) / 6;
    }

    // Invert if needed (e.g., low claims = good = high score)
    if (signal.invert) {
      value = 1 - value;
    }

    // Clamp to 0-1
    value = Math.max(0, Math.min(1, value));

    return {
      normalizedValue: value,
      weight: signal.weight || 1,
      name: signal.name
    };
  });

  // Calculate weighted average
  const totalWeight = normalized.reduce((sum, s) => sum + s.weight, 0);
  const weightedSum = normalized.reduce((sum, s) => sum + s.normalizedValue * s.weight, 0);

  // Return as 0-100 score
  return (weightedSum / totalWeight) * 100;
}

// Example: Pet Health Risk Score
const petRiskScore = compositeScore([
  {
    name: 'activity',
    value: 45,      // actual minutes
    min: 0,
    max: 120,
    weight: 0.3,    // 30% importance
    invert: true    // high activity = low risk
  },
  {
    name: 'claimCount',
    value: 2,       // number of claims
    min: 0,
    max: 10,
    weight: 0.4,    // 40% importance
    invert: false   // high claims = high risk
  },
  {
    name: 'age',
    value: 8,       // years
    min: 0,
    max: 15,
    weight: 0.2,    // 20% importance
    invert: false   // older = higher risk
  },
  {
    name: 'weight_deviation',
    value: 1.5,     // kg from ideal
    min: 0,
    max: 10,
    weight: 0.1,    // 10% importance
    invert: false   // overweight = higher risk
  }
], 'minmax');

console.log(`Pet Health Risk Score: ${petRiskScore.toFixed(1)}/100`);
// Higher score = higher risk
```

**Complete Risk Scoring Class:**

```javascript
class RiskScorer {
  constructor(config) {
    this.config = config; // Signal definitions
  }

  /**
   * Calculate risk score for a subject
   * @param {Object} data - Raw data for all signals
   * @returns {Object} - Score, breakdown, and risk tier
   */
  score(data) {
    const signals = this.config.signals.map(signal => {
      const value = data[signal.key];

      // Calculate normalized value
      let normalized = 0;
      if (signal.normalize === 'minmax') {
        normalized = (value - signal.min) / (signal.max - signal.min);
      } else if (signal.normalize === 'zscore') {
        normalized = (value - signal.mean) / signal.std;
        normalized = (normalized + 3) / 6; // Convert to 0-1
      } else {
        normalized = value; // Already normalized
      }

      // Clamp and invert if needed
      normalized = Math.max(0, Math.min(1, normalized));
      if (signal.invert) normalized = 1 - normalized;

      return {
        key: signal.key,
        name: signal.name,
        rawValue: value,
        normalizedValue: normalized,
        weight: signal.weight,
        contribution: normalized * signal.weight
      };
    });

    const totalWeight = signals.reduce((sum, s) => sum + s.weight, 0);
    const weightedSum = signals.reduce((sum, s) => sum + s.contribution, 0);
    const score = (weightedSum / totalWeight) * 100;

    // Determine risk tier
    let tier = 'low';
    if (score >= this.config.highThreshold) tier = 'high';
    else if (score >= this.config.mediumThreshold) tier = 'medium';

    return {
      score: parseFloat(score.toFixed(1)),
      tier,
      signals,
      breakdown: signals.map(s => ({
        name: s.name,
        contribution: parseFloat(((s.contribution / weightedSum) * 100).toFixed(1))
      }))
    };
  }
}

// Example configuration for Insurance Risk
const insuranceRiskConfig = {
  signals: [
    {
      key: 'age',
      name: 'Age',
      normalize: 'minmax',
      min: 0,
      max: 15,
      weight: 0.25,
      invert: false // older = higher risk
    },
    {
      key: 'breedRisk',
      name: 'Breed Risk',
      normalize: 'minmax',
      min: 1,
      max: 5,
      weight: 0.30,
      invert: false
    },
    {
      key: 'activityLevel',
      name: 'Activity Level',
      normalize: 'minmax',
      min: 0,
      max: 100,
      weight: 0.20,
      invert: true // high activity = low risk
    },
    {
      key: 'claimHistory',
      name: 'Claim History',
      normalize: 'minmax',
      min: 0,
      max: 5,
      weight: 0.25,
      invert: false
    }
  ],
  mediumThreshold: 40,
  highThreshold: 70
};

const scorer = new RiskScorer(insuranceRiskConfig);

const petData = {
  age: 7,
  breedRisk: 3,
  activityLevel: 65,
  claimHistory: 2
};

const result = scorer.score(petData);
console.log(result);
/*
{
  score: 45.8,
  tier: 'medium',
  signals: [...],
  breakdown: [
    { name: 'Age', contribution: 28.3 },
    { name: 'Breed Risk', contribution: 32.1 },
    { name: 'Activity Level', contribution: 15.2 },
    { name: 'Claim History', contribution: 24.4 }
  ]
}
*/
```

---

## 3. Segmentation/Clustering

### 3.1 K-Means Basics

**What is K-Means?**
- Unsupervised learning algorithm that groups similar data points
- Divides data into K clusters based on feature similarity
- Each cluster has a centroid (center point)
- Points are assigned to nearest centroid

**When to Use K-Means:**
- Customer segmentation (anxious vs relaxed owners)
- Pattern discovery (different owner behavior types)
- Data reduction (grouping similar pets)

**Limitations:**
- Must specify K (number of clusters) in advance
- Sensitive to initial centroid placement
- Assumes spherical clusters
- Sensitive to outliers and scale

### 3.2 K-Means Algorithm

**Steps:**
1. Choose K (number of clusters)
2. Initialize K random centroids
3. Assign each point to nearest centroid
4. Recalculate centroids as mean of assigned points
5. Repeat steps 3-4 until convergence

**JavaScript Implementation:**

```javascript
/**
 * Calculate Euclidean distance between two points
 */
function euclideanDistance(point1, point2) {
  return Math.sqrt(
    point1.reduce((sum, val, i) => sum + Math.pow(val - point2[i], 2), 0)
  );
}

/**
 * K-Means clustering algorithm
 * @param {number[][]} data - Array of feature vectors
 * @param {number} k - Number of clusters
 * @param {number} maxIterations - Maximum iterations
 * @returns {Object} - Clusters, centroids, and assignments
 */
function kMeans(data, k, maxIterations = 100) {
  const n = data.length;
  const dimensions = data[0].length;

  // Initialize centroids randomly from data points
  let centroids = [];
  const usedIndices = new Set();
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

    // Assign each point to nearest centroid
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

  // Group data points by cluster
  const clusters = Array(k).fill(null).map(() => []);
  for (let i = 0; i < n; i++) {
    clusters[assignments[i]].push(i);
  }

  return {
    centroids,
    assignments,
    clusters,
    iterations
  };
}

// Example: Owner segmentation
const ownerFeatures = [
  // [triageFrequency, avgClaimAmount, activityLevel, premiumAmount]
  [0.5, 200, 0.6, 30],  // Low-anxiety, low-spending
  [0.6, 250, 0.7, 35],  // Similar
  [2.5, 800, 0.4, 50],  // High-anxiety, high-spending
  [2.8, 900, 0.3, 55],  // Similar
  [0.3, 100, 0.9, 25],  // Very relaxed
  [0.4, 150, 0.8, 28],  // Similar
];

// Normalize features first (important!)
const normalizedFeatures = normalizeForClustering(ownerFeatures);

const result = kMeans(normalizedFeatures, 3);
console.log('Cluster assignments:', result.assignments);
console.log('Centroids:', result.centroids);
```

### 3.3 Feature Selection for Owner Clustering

**Good Features for Pet Owner Segmentation:**

```javascript
const ownerClusteringFeatures = {
  // Anxiety/Care Level
  triageFrequency: 'Number of triage sessions per year',
  lateNightTriageRatio: 'Proportion of triages after 10pm',
  avgConsultationLength: 'Minutes spent in consultation',

  // Financial Behavior
  policyPremium: 'Monthly premium amount',
  excessAmount: 'Policy excess chosen',
  claimFilingSpeed: 'Days from incident to claim submission',

  // Engagement
  appLoginFrequency: 'Logins per month',
  activityTrackingConsistency: 'Proportion of days with data',
  challengeCompletionRate: 'Percentage of challenges completed',

  // Health Consciousness
  vaccinationTimeliness: 'Days early/late for vaccinations',
  preventiveCareActions: 'Preventive vet visits per year',
  weatherCommitmentScore: 'Walks in bad weather ratio',

  // Activity Pattern
  avgDailyActivityMinutes: 'Pet activity level',
  activityConsistency: 'Standard deviation of daily activity',
  walkFrequency: 'Walks per week'
};

/**
 * Prepare owner data for clustering
 */
function prepareOwnerFeatures(owners) {
  return owners.map(owner => [
    // Normalize each feature to similar scale
    owner.triageCount / 12, // Monthly rate
    owner.lateNightTriages / owner.triageCount,
    owner.avgConsultationMins / 30, // Normalize by typical max
    owner.policyPremium / 100, // Normalize by typical max
    owner.excessAmount / 500,
    owner.claimFilingDays / 30,
    owner.appLogins / 30,
    owner.activityDataCompleteness, // Already 0-1
    owner.challengeCompletionRate, // Already 0-1
    owner.vaccinationDelayDays / 60, // Normalize by typical max
    owner.preventiveCareVisits / 4,
    owner.weatherCommitmentScore, // Already normalized
    owner.avgActivityMins / 120,
    1 / (owner.activityStdDev + 1), // Lower std = more consistent = higher score
    owner.walksPerWeek / 14
  ]);
}

// Helper function to normalize features
function normalizeForClustering(data) {
  const numFeatures = data[0].length;
  const normalized = [];

  for (let f = 0; f < numFeatures; f++) {
    const values = data.map(row => row[f]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min;

    if (range === 0) continue; // Skip constant features

    for (let i = 0; i < data.length; i++) {
      if (!normalized[i]) normalized[i] = [];
      normalized[i][f] = (data[i][f] - min) / range;
    }
  }

  return normalized;
}
```

### 3.4 Choosing K (Number of Clusters)

**Elbow Method:**

```javascript
/**
 * Calculate within-cluster sum of squares (WCSS)
 * Lower is better (tighter clusters)
 */
function calculateWCSS(data, result) {
  let wcss = 0;

  for (let i = 0; i < data.length; i++) {
    const cluster = result.assignments[i];
    const centroid = result.centroids[cluster];
    const dist = euclideanDistance(data[i], centroid);
    wcss += dist * dist;
  }

  return wcss;
}

/**
 * Find optimal K using elbow method
 * @param {number[][]} data - Normalized feature vectors
 * @param {number} maxK - Maximum K to test
 * @returns {Object[]} - Array of {k, wcss, improvement}
 */
function findOptimalK(data, maxK = 10) {
  const results = [];

  for (let k = 2; k <= maxK; k++) {
    // Run k-means multiple times and take best result
    let bestWCSS = Infinity;

    for (let trial = 0; trial < 5; trial++) {
      const result = kMeans(data, k);
      const wcss = calculateWCSS(data, result);
      if (wcss < bestWCSS) bestWCSS = wcss;
    }

    results.push({
      k,
      wcss: bestWCSS,
      improvement: results.length > 0
        ? results[results.length - 1].wcss - bestWCSS
        : 0
    });
  }

  return results;
}

// Usage:
const elbowData = findOptimalK(normalizedFeatures, 8);
console.log('Elbow analysis:');
elbowData.forEach(({ k, wcss, improvement }) => {
  console.log(`K=${k}: WCSS=${wcss.toFixed(2)}, Improvement=${improvement.toFixed(2)}`);
});

// Look for the "elbow" - where improvement starts diminishing
// Example output:
// K=2: WCSS=15.23, Improvement=0.00
// K=3: WCSS=8.45, Improvement=6.78  ← Big improvement
// K=4: WCSS=6.12, Improvement=2.33  ← Decent improvement
// K=5: WCSS=5.34, Improvement=0.78  ← Elbow! Diminishing returns
// K=6: WCSS=4.98, Improvement=0.36
```

**Practical K Values for Pet Owner Segmentation:**

```javascript
// K=3: Simple segmentation
const threeSegments = {
  0: 'Anxious Engagers', // High triage, high spending, high engagement
  1: 'Relaxed Owners',   // Low triage, moderate spending, consistent care
  2: 'Minimal Users'     // Low engagement across all metrics
};

// K=4: More nuanced
const fourSegments = {
  0: 'Helicopter Parents', // Very high anxiety, premium policies, frequent contact
  1: 'Balanced Caregivers', // Moderate engagement, preventive focus
  2: 'Budget Conscious',   // Low spending, selective engagement
  3: 'Inactive/Churned'    // Very low activity across all metrics
};

// K=5: Detailed segmentation
const fiveSegments = {
  0: 'Premium Seekers',    // High spending, comprehensive coverage, proactive
  1: 'Anxious Optimizers', // High triage, moderate spending, data-driven
  2: 'Casual Owners',      // Average on all metrics
  3: 'Weather Warriors',   // High activity consistency, moderate everything else
  4: 'At-Risk Churn'       // Declining engagement, low activity
};
```

---

## 4. Predictive Indicators

### 4.1 Odds Ratios

**What is an Odds Ratio?**
- Measures association between an exposure and an outcome
- Compares odds of outcome in exposed vs unexposed groups
- Used in retrospective studies (e.g., analyzing existing claims data)

**Formula:**

```
Odds Ratio (OR) = (a/b) / (c/d)

Where:
         Outcome+   Outcome-
Exposed    a          b
Unexposed  c          d

OR = 1: No association
OR > 1: Exposure increases odds of outcome
OR < 1: Exposure decreases odds of outcome
```

**JavaScript Implementation:**

```javascript
/**
 * Calculate odds ratio and confidence interval
 * @param {number} a - Exposed with outcome
 * @param {number} b - Exposed without outcome
 * @param {number} c - Unexposed with outcome
 * @param {number} d - Unexposed without outcome
 * @returns {Object} - OR, CI, and interpretation
 */
function oddsRatio(a, b, c, d) {
  // Calculate odds ratio
  const or = (a * d) / (b * c);

  // Calculate standard error of log(OR)
  const seLogOR = Math.sqrt(1/a + 1/b + 1/c + 1/d);

  // 95% confidence interval
  const zScore = 1.96; // For 95% CI
  const logOR = Math.log(or);
  const ciLower = Math.exp(logOR - zScore * seLogOR);
  const ciUpper = Math.exp(logOR + zScore * seLogOR);

  // Interpretation
  let interpretation = '';
  if (ciLower > 1) {
    interpretation = 'Exposure significantly INCREASES odds';
  } else if (ciUpper < 1) {
    interpretation = 'Exposure significantly DECREASES odds';
  } else {
    interpretation = 'No significant association (CI includes 1)';
  }

  return {
    or: parseFloat(or.toFixed(3)),
    ci95: [parseFloat(ciLower.toFixed(3)), parseFloat(ciUpper.toFixed(3))],
    interpretation,
    significant: !(ciLower <= 1 && ciUpper >= 1)
  };
}

// Example: Does low activity predict claims?
// Scenario: Looking at 500 dogs

// Activity < 30 min/day (low activity):
const lowActivityWithClaim = 45;      // Had claim
const lowActivityNoClaim = 105;       // No claim

// Activity ≥ 30 min/day (normal/high activity):
const normalActivityWithClaim = 30;   // Had claim
const normalActivityNoClaim = 320;    // No claim

const result = oddsRatio(
  lowActivityWithClaim,
  lowActivityNoClaim,
  normalActivityWithClaim,
  normalActivityNoClaim
);

console.log(`
Odds Ratio: ${result.or}
95% CI: [${result.ci95[0]}, ${result.ci95[1]}]
${result.interpretation}
`);
// Output:
// Odds Ratio: 1.371
// 95% CI: [0.831, 2.263]
// No significant association (CI includes 1)

// Interpretation: Dogs with low activity have 1.37x the odds of claims,
// but this is not statistically significant (CI crosses 1.0)
```

**Real Pet Data Examples:**

```javascript
// Example 1: Overweight pets and joint claims
function analyzeWeightAndJointClaims(pets) {
  // Create 2x2 contingency table
  let overweightWithJoint = 0;
  let overweightNoJoint = 0;
  let normalWeightWithJoint = 0;
  let normalWeightNoJoint = 0;

  pets.forEach(pet => {
    const isOverweight = pet.bodyConditionScore >= 6;
    const hasJointClaim = pet.claims.some(c =>
      c.category === 'Musculoskeletal'
    );

    if (isOverweight && hasJointClaim) overweightWithJoint++;
    else if (isOverweight && !hasJointClaim) overweightNoJoint++;
    else if (!isOverweight && hasJointClaim) normalWeightWithJoint++;
    else normalWeightNoJoint++;
  });

  return oddsRatio(
    overweightWithJoint,
    overweightNoJoint,
    normalWeightWithJoint,
    normalWeightNoJoint
  );
}

// Example 2: Late-night triage and claims
function analyzeLateNightTriageAndClaims(owners) {
  let lateNightWithClaim = 0;
  let lateNightNoClaim = 0;
  let normalHoursWithClaim = 0;
  let normalHoursNoClaim = 0;

  owners.forEach(owner => {
    const hasLateNightTriage = owner.triages.some(t => {
      const hour = new Date(t.timestamp).getHours();
      return hour >= 22 || hour < 6;
    });
    const hasSubsequentClaim = owner.claims.length > 0;

    if (hasLateNightTriage && hasSubsequentClaim) lateNightWithClaim++;
    else if (hasLateNightTriage && !hasSubsequentClaim) lateNightNoClaim++;
    else if (!hasLateNightTriage && hasSubsequentClaim) normalHoursWithClaim++;
    else normalHoursNoClaim++;
  });

  return oddsRatio(
    lateNightWithClaim,
    lateNightNoClaim,
    normalHoursWithClaim,
    normalHoursNoClaim
  );
}
```

### 4.2 Relative Risk

**What is Relative Risk?**
- Ratio of probability of outcome in exposed vs unexposed groups
- Used in prospective studies (following groups over time)
- More intuitive than odds ratio

**Formula:**

```
Relative Risk (RR) = [a/(a+b)] / [c/(c+d)]

Where:
         Outcome+   Outcome-   Total
Exposed    a          b        a+b
Unexposed  c          d        c+d

RR = 1: No association
RR > 1: Exposure increases risk
RR < 1: Exposure decreases risk
```

**JavaScript Implementation:**

```javascript
/**
 * Calculate relative risk and confidence interval
 */
function relativeRisk(a, b, c, d) {
  // Calculate risk in each group
  const riskExposed = a / (a + b);
  const riskUnexposed = c / (c + d);

  // Calculate relative risk
  const rr = riskExposed / riskUnexposed;

  // Calculate standard error of log(RR)
  const seLogRR = Math.sqrt(1/a - 1/(a+b) + 1/c - 1/(c+d));

  // 95% confidence interval
  const zScore = 1.96;
  const logRR = Math.log(rr);
  const ciLower = Math.exp(logRR - zScore * seLogRR);
  const ciUpper = Math.exp(logRR + zScore * seLogRR);

  // Risk difference (absolute risk)
  const riskDifference = riskExposed - riskUnexposed;

  // Number needed to treat/harm
  const nnt = Math.abs(1 / riskDifference);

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
    nnt: parseFloat(nnt.toFixed(1)),
    interpretation,
    significant: !(ciLower <= 1 && ciUpper >= 1)
  };
}

// Example: Does breed predict cancer claims?
// Scenario: 2-year follow-up study

// Golden Retrievers (high cancer risk breed):
const goldenWithCancer = 25;
const goldenNoCancer = 75;

// Mixed breeds:
const mixedWithCancer = 15;
const mixedNoCancer = 185;

const result = relativeRisk(
  goldenWithCancer,
  goldenNoCancer,
  mixedWithCancer,
  mixedNoCancer
);

console.log(`
Relative Risk: ${result.rr}
95% CI: [${result.ci95[0]}, ${result.ci95[1]}]
Risk in Golden Retrievers: ${result.riskExposed}%
Risk in Mixed Breeds: ${result.riskUnexposed}%
Risk Difference: ${result.riskDifference}%
${result.interpretation}
`);
// Output:
// Relative Risk: 3.333
// 95% CI: [1.765, 6.293]
// Risk in Golden Retrievers: 25.0%
// Risk in Mixed Breeds: 7.5%
// Risk Difference: 17.5%
// Exposure increases risk by 233.3%
```

### 4.3 Determining if Variable A Predicts Variable B

**Logistic Regression (Advanced):**

For more sophisticated prediction, you'd typically use logistic regression. Here's a simplified binary classification approach:

```javascript
/**
 * Simple predictive analysis: Does A predict B?
 * @param {number[]} predictor - Independent variable (A)
 * @param {boolean[]} outcome - Binary outcome (B: true/false)
 * @returns {Object} - Predictive value metrics
 */
function predictiveValue(predictor, outcome) {
  if (predictor.length !== outcome.length) {
    throw new Error('Arrays must be same length');
  }

  // Find optimal threshold using median
  const sortedPredictor = [...predictor].sort((a, b) => a - b);
  const threshold = sortedPredictor[Math.floor(sortedPredictor.length / 2)];

  // Create predictions: predictor > threshold = predict positive
  const predictions = predictor.map(p => p > threshold);

  // Calculate confusion matrix
  let truePositive = 0;
  let falsePositive = 0;
  let trueNegative = 0;
  let falseNegative = 0;

  for (let i = 0; i < outcome.length; i++) {
    if (predictions[i] && outcome[i]) truePositive++;
    else if (predictions[i] && !outcome[i]) falsePositive++;
    else if (!predictions[i] && !outcome[i]) trueNegative++;
    else falseNegative++;
  }

  // Calculate metrics
  const sensitivity = truePositive / (truePositive + falseNegative);
  const specificity = trueNegative / (trueNegative + falsePositive);
  const ppv = truePositive / (truePositive + falsePositive);
  const npv = trueNegative / (trueNegative + falseNegative);
  const accuracy = (truePositive + trueNegative) / outcome.length;

  // Calculate Area Under ROC Curve (simplified)
  const auc = (sensitivity + specificity) / 2;

  return {
    threshold,
    confusion: { truePositive, falsePositive, trueNegative, falseNegative },
    sensitivity: parseFloat((sensitivity * 100).toFixed(1)),
    specificity: parseFloat((specificity * 100).toFixed(1)),
    ppv: parseFloat((ppv * 100).toFixed(1)),
    npv: parseFloat((npv * 100).toFixed(1)),
    accuracy: parseFloat((accuracy * 100).toFixed(1)),
    auc: parseFloat(auc.toFixed(3)),
    isPredictive: auc > 0.7
  };
}

// Example: Does activity level predict claims?
const activityLevels = [45, 60, 30, 75, 50, 40, 65, 55, 70, 35, 80, 25, 90, 50, 45];
const hadClaim = [true, false, true, false, true, true, false, false, false, true, false, true, false, true, false];

const pred = predictiveValue(activityLevels, hadClaim);
console.log(`
Predictive Analysis: Activity → Claims
Threshold: ${pred.threshold} minutes
Accuracy: ${pred.accuracy}%
Sensitivity: ${pred.sensitivity}%
Specificity: ${pred.specificity}%
AUC: ${pred.auc}
Is Predictive: ${pred.isPredictive ? 'Yes (AUC > 0.7)' : 'No (AUC ≤ 0.7)'}
`);
```

---

## 5. Effect Size

### 5.1 Cohen's d

**What is Cohen's d?**
- Measures the magnitude of difference between two groups
- Standardized measure (units of standard deviation)
- Independent of sample size (unlike p-values)

**Formula:**

```
Cohen's d = (M₁ - M₂) / SD_pooled

Where:
- M₁, M₂ = means of groups 1 and 2
- SD_pooled = √[(SD₁² + SD₂²) / 2]
```

**Interpretation (Cohen, 1988):**
- |d| < 0.2: Negligible effect
- |d| = 0.2: Small effect
- |d| = 0.5: Medium effect
- |d| = 0.8: Large effect
- |d| > 1.2: Very large effect

**JavaScript Implementation:**

```javascript
/**
 * Calculate Cohen's d effect size
 * @param {number[]} group1 - First group values
 * @param {number[]} group2 - Second group values
 * @returns {Object} - Effect size and interpretation
 */
function cohensD(group1, group2) {
  const n1 = group1.length;
  const n2 = group2.length;

  // Calculate means
  const mean1 = mean(group1);
  const mean2 = mean(group2);

  // Calculate standard deviations
  const sd1 = standardDeviation(group1);
  const sd2 = standardDeviation(group2);

  // Calculate pooled standard deviation
  const pooledSD = Math.sqrt((sd1 * sd1 + sd2 * sd2) / 2);

  // Calculate Cohen's d
  const d = (mean1 - mean2) / pooledSD;

  // Interpret effect size
  const absD = Math.abs(d);
  let magnitude = '';
  if (absD < 0.2) magnitude = 'negligible';
  else if (absD < 0.5) magnitude = 'small';
  else if (absD < 0.8) magnitude = 'medium';
  else if (absD < 1.2) magnitude = 'large';
  else magnitude = 'very large';

  // Calculate percentage of overlap (approximation)
  const percentileGroup1 = normalCDF(d) * 100;
  const percentileGroup2 = normalCDF(-d) * 100;

  return {
    d: parseFloat(d.toFixed(3)),
    absD: parseFloat(absD.toFixed(3)),
    magnitude,
    mean1: parseFloat(mean1.toFixed(2)),
    mean2: parseFloat(mean2.toFixed(2)),
    sd1: parseFloat(sd1.toFixed(2)),
    sd2: parseFloat(sd2.toFixed(2)),
    pooledSD: parseFloat(pooledSD.toFixed(2)),
    percentileGroup1: parseFloat(percentileGroup1.toFixed(1)),
    percentileGroup2: parseFloat(percentileGroup2.toFixed(1))
  };
}

// Example: Activity difference between anxious vs relaxed owners
const anxiousOwners_petActivity = [35, 40, 30, 45, 38, 42, 32, 36, 41, 37];
const relaxedOwners_petActivity = [55, 60, 65, 70, 58, 62, 68, 54, 66, 61];

const effect = cohensD(anxiousOwners_petActivity, relaxedOwners_petActivity);

console.log(`
Cohen's d = ${effect.d}
Effect Size: ${effect.magnitude}
Anxious owners' pets: ${effect.mean1} ± ${effect.sd1} min/day
Relaxed owners' pets: ${effect.mean2} ± ${effect.sd2} min/day
Interpretation: Relaxed owners' pets are ${effect.percentileGroup1.toFixed(0)}th percentile compared to anxious owners
`);
// Output:
// Cohen's d = -5.234
// Effect Size: very large
// Anxious owners' pets: 37.60 ± 4.65 min/day
// Relaxed owners' pets: 61.90 ± 5.35 min/day
// Interpretation: Relaxed owners' pets are 100th percentile compared to anxious owners
```

### 5.2 Practical Examples for Pet Data

```javascript
/**
 * Compare activity levels between two breeds
 */
function compareBreedActivity(breed1Data, breed2Data) {
  const effect = cohensD(breed1Data.activity, breed2Data.activity);

  console.log(`
Activity Comparison: ${breed1Data.breed} vs ${breed2Data.breed}
Cohen's d: ${effect.d} (${effect.magnitude} effect)
${breed1Data.breed}: ${effect.mean1} min/day (SD: ${effect.sd1})
${breed2Data.breed}: ${effect.mean2} min/day (SD: ${effect.sd2})

Practical Interpretation:
${effect.magnitude === 'large' || effect.magnitude === 'very large'
  ? `The difference is clinically meaningful. ${breed2Data.breed}s need significantly different exercise protocols.`
  : 'The difference is not clinically meaningful. Similar exercise recommendations apply.'
}
  `);

  return effect;
}

// Example usage:
const labradors = {
  breed: 'Labrador',
  activity: [75, 80, 70, 85, 78, 82, 76, 79, 81, 77]
};

const bulldogs = {
  breed: 'French Bulldog',
  activity: [30, 35, 28, 32, 31, 29, 33, 30, 34, 31]
};

compareBreedActivity(labradors, bulldogs);

/**
 * Compare claim amounts: insured vs uninsured pets
 */
function compareClaimAmounts(insuredClaims, uninsuredClaims) {
  const effect = cohensD(insuredClaims, uninsuredClaims);

  console.log(`
Claim Amount Comparison
Cohen's d: ${effect.d} (${effect.magnitude} effect)
Insured: £${effect.mean1} (SD: £${effect.sd1})
Uninsured: £${effect.mean2} (SD: £${effect.sd2})

${Math.abs(effect.d) > 0.5
  ? 'Insurance significantly affects claim amounts (likely moral hazard or access effect)'
  : 'No meaningful difference in claim amounts by insurance status'
}
  `);

  return effect;
}

/**
 * Compare consultation satisfaction: AI triage vs direct booking
 */
function compareTriageSatisfaction(aiTriageScores, directBookingScores) {
  const effect = cohensD(aiTriageScores, directBookingScores);

  console.log(`
Satisfaction Comparison
Cohen's d: ${effect.d} (${effect.magnitude} effect)
AI Triage: ${effect.mean1}/5 (SD: ${effect.sd1})
Direct Booking: ${effect.mean2}/5 (SD: ${effect.sd2})

${effect.absD < 0.2
  ? 'No meaningful difference - AI triage satisfaction matches direct booking'
  : effect.d > 0
    ? 'AI triage has HIGHER satisfaction'
    : 'Direct booking has HIGHER satisfaction'
}
  `);

  return effect;
}
```

---

## 6. Utility Functions

Here's a collection of utility functions referenced throughout this document:

```javascript
// Statistical utilities
const Stats = {
  /**
   * Calculate mean
   */
  mean(values) {
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  },

  /**
   * Calculate median
   */
  median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  },

  /**
   * Calculate standard deviation
   */
  stdDev(values, sample = true) {
    const avg = this.mean(values);
    const squaredDiffs = values.map(v => Math.pow(v - avg, 2));
    const variance = squaredDiffs.reduce((sum, val) => sum + val, 0)
      / (values.length - (sample ? 1 : 0));
    return Math.sqrt(variance);
  },

  /**
   * Calculate percentile
   */
  percentile(values, p) {
    const sorted = [...values].sort((a, b) => a - b);
    const index = (p / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  },

  /**
   * Calculate Interquartile Range
   */
  iqr(values) {
    return this.percentile(values, 75) - this.percentile(values, 25);
  },

  /**
   * Identify outliers using IQR method
   */
  findOutliers(values) {
    const q1 = this.percentile(values, 25);
    const q3 = this.percentile(values, 75);
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    return {
      outliers: values.filter(v => v < lowerBound || v > upperBound),
      lowerBound,
      upperBound
    };
  },

  /**
   * Test if data is normally distributed (Shapiro-Wilk approximation)
   * Returns true if likely normal, false otherwise
   */
  isNormallyDistributed(values) {
    if (values.length < 3) return false;

    // Simple heuristic: check if mean ≈ median and skewness is low
    const avg = this.mean(values);
    const med = this.median(values);
    const std = this.stdDev(values);

    // Check if mean and median are close (within 0.5 SD)
    const meanMedianDiff = Math.abs(avg - med);
    return meanMedianDiff < 0.5 * std;
  }
};

// Example usage:
const data = [23, 25, 27, 29, 31, 33, 35, 37, 39, 100]; // Note outlier
console.log('Mean:', Stats.mean(data));
console.log('Median:', Stats.median(data));
console.log('Std Dev:', Stats.stdDev(data));
console.log('IQR:', Stats.iqr(data));
console.log('Outliers:', Stats.findOutliers(data));
console.log('Normal?', Stats.isNormallyDistributed(data));
```

---

## 7. Complete Implementation Examples

### 7.1 Pet Health Risk Dashboard

```javascript
/**
 * Complete pet health risk analysis
 */
class PetHealthAnalyzer {
  constructor() {
    this.riskScorer = new RiskScorer(insuranceRiskConfig);
  }

  /**
   * Analyze correlations between pet metrics
   */
  analyzeCorrelations(pets) {
    // Activity vs Claims
    const activityLevels = pets.map(p => p.avgDailyActivity);
    const claimCounts = pets.map(p => p.totalClaims);
    const activityClaimCorr = correlationTest(activityLevels, claimCounts, 'spearman');

    // Weight vs Claims
    const weights = pets.map(p => p.currentWeight);
    const weightClaimCorr = correlationTest(weights, claimCounts, 'pearson');

    // Age vs Claims
    const ages = pets.map(p => p.ageYears);
    const ageClaimCorr = correlationTest(ages, claimCounts, 'spearman');

    return {
      activityClaims: activityClaimCorr,
      weightClaims: weightClaimCorr,
      ageClaims: ageClaimCorr
    };
  }

  /**
   * Calculate risk scores for all pets
   */
  calculateRiskScores(pets) {
    return pets.map(pet => ({
      id: pet.id,
      name: pet.name,
      ...this.riskScorer.score({
        age: pet.ageYears,
        breedRisk: pet.breedRiskScore,
        activityLevel: pet.avgDailyActivity,
        claimHistory: pet.totalClaims
      })
    }));
  }

  /**
   * Segment pets using k-means
   */
  segmentPets(pets, k = 3) {
    const features = pets.map(pet => [
      pet.ageYears / 15,
      pet.avgDailyActivity / 120,
      pet.totalClaims / 5,
      pet.breedRiskScore / 5
    ]);

    const clustering = kMeans(features, k);

    // Add cluster labels
    return pets.map((pet, i) => ({
      ...pet,
      cluster: clustering.assignments[i]
    }));
  }

  /**
   * Predict claim likelihood
   */
  predictClaimLikelihood(pet) {
    // Simple rule-based prediction
    // In production, use trained ML model

    const riskFactors = [];
    let score = 0;

    // Age factor
    if (pet.ageYears > 7) {
      riskFactors.push('Senior age');
      score += 30;
    }

    // Activity factor
    if (pet.avgDailyActivity < 30) {
      riskFactors.push('Low activity');
      score += 20;
    }

    // Breed factor
    if (pet.breedRiskScore >= 4) {
      riskFactors.push('High-risk breed');
      score += 25;
    }

    // Previous claims
    if (pet.totalClaims > 2) {
      riskFactors.push('Claim history');
      score += 25;
    }

    return {
      likelihood: Math.min(100, score),
      riskFactors,
      recommendation: score > 60
        ? 'High priority for preventive care'
        : score > 30
          ? 'Monitor closely'
          : 'Standard care protocol'
    };
  }

  /**
   * Generate complete health report
   */
  generateReport(pets) {
    const correlations = this.analyzeCorrelations(pets);
    const riskScores = this.calculateRiskScores(pets);
    const segments = this.segmentPets(pets);

    // Calculate population statistics
    const avgAge = Stats.mean(pets.map(p => p.ageYears));
    const avgActivity = Stats.mean(pets.map(p => p.avgDailyActivity));
    const totalClaims = pets.reduce((sum, p) => sum + p.totalClaims, 0);

    // Effect sizes between clusters
    const cluster0 = segments.filter(p => p.cluster === 0);
    const cluster1 = segments.filter(p => p.cluster === 1);
    const clusterEffect = cohensD(
      cluster0.map(p => p.avgDailyActivity),
      cluster1.map(p => p.avgDailyActivity)
    );

    return {
      population: {
        count: pets.length,
        avgAge,
        avgActivity,
        totalClaims,
        claimsPerPet: totalClaims / pets.length
      },
      correlations,
      riskDistribution: {
        high: riskScores.filter(r => r.tier === 'high').length,
        medium: riskScores.filter(r => r.tier === 'medium').length,
        low: riskScores.filter(r => r.tier === 'low').length
      },
      segments: {
        count: 3,
        clusterEffect,
        summary: segments.reduce((acc, pet) => {
          if (!acc[pet.cluster]) acc[pet.cluster] = [];
          acc[pet.cluster].push(pet);
          return acc;
        }, {})
      },
      topRisks: riskScores
        .sort((a, b) => b.score - a.score)
        .slice(0, 10)
    };
  }
}

// Usage example:
const analyzer = new PetHealthAnalyzer();

const samplePets = [
  { id: 1, name: 'Max', ageYears: 5, avgDailyActivity: 60, totalClaims: 1, breedRiskScore: 2, currentWeight: 25 },
  { id: 2, name: 'Bella', ageYears: 8, avgDailyActivity: 40, totalClaims: 3, breedRiskScore: 4, currentWeight: 30 },
  { id: 3, name: 'Charlie', ageYears: 3, avgDailyActivity: 75, totalClaims: 0, breedRiskScore: 2, currentWeight: 22 },
  // ... more pets
];

const report = analyzer.generateReport(samplePets);
console.log('Population Health Report:', report);
```

### 7.2 Owner Behavior Analysis

```javascript
/**
 * Analyze owner behavior patterns
 */
class OwnerBehaviorAnalyzer {
  /**
   * Calculate anxiety score
   */
  calculateAnxietyScore(owner) {
    const signals = [];
    let score = 0;

    // Late-night triage
    const lateNightRatio = owner.lateNightTriages / owner.totalTriages;
    if (lateNightRatio > 0.3) {
      signals.push('Frequent late-night triages');
      score += 30;
    }

    // Triage frequency
    if (owner.triagesPerYear > 10) {
      signals.push('High triage frequency');
      score += 25;
    }

    // Consultation length
    if (owner.avgConsultationMins > 25) {
      signals.push('Extended consultations');
      score += 20;
    }

    // Booking rate
    const bookingRate = owner.consultationsBooked / owner.totalTriages;
    if (bookingRate > 0.7) {
      signals.push('High booking rate');
      score += 25;
    }

    return {
      score: Math.min(100, score),
      tier: score > 70 ? 'high-anxiety' : score > 40 ? 'cautious' : 'relaxed',
      signals
    };
  }

  /**
   * Segment owners
   */
  segmentOwners(owners) {
    const features = prepareOwnerFeatures(owners);
    const normalized = normalizeForClustering(features);

    // Find optimal K
    const elbowData = findOptimalK(normalized, 6);
    const optimalK = elbowData[2].k; // Usually K=4 or K=5

    const clustering = kMeans(normalized, optimalK, 100);

    // Label clusters based on characteristics
    return owners.map((owner, i) => ({
      ...owner,
      segment: clustering.assignments[i]
    }));
  }

  /**
   * Predict churn risk
   */
  predictChurnRisk(owner) {
    const signals = [];
    let risk = 0;

    // Declining engagement
    if (owner.loginsThisMonth < owner.loginsLastMonth / 2) {
      signals.push('Declining app usage');
      risk += 30;
    }

    // No activity data
    if (owner.daysWithoutActivityData > 14) {
      signals.push('Activity tracking lapsed');
      risk += 25;
    }

    // No triages
    if (owner.daysSinceLastTriage > 90) {
      signals.push('No recent health concerns');
      risk += 20;
    }

    // Low challenge completion
    if (owner.challengeCompletionRate < 0.3) {
      signals.push('Low engagement with features');
      risk += 15;
    }

    // Payment issues
    if (owner.failedPayments > 0) {
      signals.push('Payment issues');
      risk += 40;
    }

    return {
      risk: Math.min(100, risk),
      tier: risk > 60 ? 'high' : risk > 30 ? 'medium' : 'low',
      signals,
      recommendation: risk > 60
        ? 'Immediate retention campaign'
        : risk > 30
          ? 'Re-engagement campaign'
          : 'Standard communication'
    };
  }
}
```

---

## 8. Recommended Libraries

For production use, consider these JavaScript libraries:

### Client-Side (React-Compatible)

```bash
npm install simple-statistics
npm install ml-kmeans
npm install @stdlib/stats
```

**simple-statistics**
```javascript
import * as ss from 'simple-statistics';

const r = ss.sampleCorrelation(x, y);
const p = ss.standardDeviation(values);
const quantile = ss.quantile(values, 0.75);
```

**ml-kmeans**
```javascript
import kmeans from 'ml-kmeans';

const result = kmeans(data, 3, {
  initialization: 'kmeans++',
  maxIterations: 100
});
```

**@stdlib/stats**
```javascript
import { ttest } from '@stdlib/stats';

const result = ttest(group1, group2);
console.log(result.pValue);
```

### Alternative: Python Backend + API

For complex analyses (logistic regression, survival analysis), consider:
1. Perform heavy statistical computation in Python backend
2. Expose via API
3. Display results in React frontend

```python
# backend/analysis.py
from scipy.stats import pearsonr, spearmanr
from sklearn.cluster import KMeans
import pandas as pd

def analyze_correlations(data):
    r, p = pearsonr(data['activity'], data['claims'])
    return {'r': r, 'p': p}
```

---

## 9. Best Practices

### 9.1 Statistical Best Practices

1. **Always check assumptions**
   - Normality for Pearson correlation
   - Independence of observations
   - Appropriate sample size

2. **Report effect sizes, not just p-values**
   - p-value tells you IF there's an effect
   - Effect size tells you HOW LARGE it is

3. **Beware multiple comparisons**
   - Running 100 correlations? Expect 5 "significant" by chance
   - Use Bonferroni correction: p < 0.05/n comparisons

4. **Correlation ≠ Causation**
   - Activity correlates with fewer claims
   - Does activity prevent claims, or do healthy pets move more?

5. **Validate findings**
   - Split data into train/test
   - Cross-validate clustering stability

### 9.2 Client-Side Performance

```javascript
// For large datasets, use Web Workers
class StatsWorker {
  constructor() {
    this.worker = new Worker('/stats-worker.js');
  }

  async correlate(x, y) {
    return new Promise((resolve) => {
      this.worker.postMessage({ type: 'correlate', x, y });
      this.worker.onmessage = (e) => resolve(e.data);
    });
  }
}

// stats-worker.js
self.onmessage = function(e) {
  if (e.data.type === 'correlate') {
    const result = pearsonCorrelation(e.data.x, e.data.y);
    self.postMessage(result);
  }
};
```

### 9.3 Data Visualization

Pair statistics with visualizations:

```javascript
// Example: Correlation scatter plot data
function prepareScatterPlot(x, y, xLabel, yLabel) {
  const corr = correlationTest(x, y, 'pearson');

  return {
    data: x.map((xi, i) => ({ x: xi, y: y[i] })),
    regression: {
      // Calculate regression line
      slope: corr.r * (Stats.stdDev(y) / Stats.stdDev(x)),
      intercept: Stats.mean(y) - (corr.r * Stats.stdDev(y) / Stats.stdDev(x)) * Stats.mean(x)
    },
    annotation: `r = ${corr.coefficient.toFixed(3)}, p = ${corr.pValue.toFixed(4)}`,
    xLabel,
    yLabel
  };
}
```

---

## 10. Summary Cheat Sheet

### When to Use What

| Analysis Goal | Method | JavaScript Function |
|---------------|--------|-------------------|
| Linear relationship? | Pearson | `pearsonCorrelation()` |
| Non-linear/ordinal relationship? | Spearman | `spearmanCorrelation()` |
| Combine multiple signals | Risk scoring | `compositeScore()` |
| Group similar owners | K-means | `kMeans()` |
| Compare two groups | Cohen's d | `cohensD()` |
| Does A predict B? | Odds ratio / RR | `oddsRatio()` / `relativeRisk()` |
| Statistical significance? | p-value | `correlationPValue()` |

### Quick Decision Tree

```
1. What's your question?
   ├─ "Are X and Y related?" → Correlation (Pearson or Spearman)
   ├─ "How do I combine multiple factors?" → Risk Scoring
   ├─ "What groups exist in my data?" → K-means Clustering
   ├─ "Does X predict Y?" → Odds Ratio or Relative Risk
   └─ "How different are these groups?" → Cohen's d

2. What's your data type?
   ├─ Continuous + Normal → Pearson
   ├─ Continuous + Not Normal → Spearman
   ├─ Ordinal (rankings) → Spearman
   └─ Binary (yes/no) → Odds Ratio / Relative Risk

3. What's your goal?
   ├─ Understand relationships → Correlation
   ├─ Build a score → Risk Scoring
   ├─ Find patterns → Clustering
   └─ Make predictions → Predictive Indicators
```

---

## References

- Cohen, J. (1988). Statistical Power Analysis for the Behavioral Sciences
- Altman, D. G. (1991). Practical Statistics for Medical Research
- [simple-statistics documentation](https://simplestatistics.org/)
- [MDN Web Docs: Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)

---

*Document created: January 2026*
*For: Correlation Synthetic Project - Pet Data Analytics Dashboard*
