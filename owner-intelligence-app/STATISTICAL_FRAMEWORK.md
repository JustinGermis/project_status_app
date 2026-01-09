# Cross-Company Statistical Analysis Framework

## Core Hypothesis: Pet Data as Human Intelligence Proxy

Pet behavior and care decisions reveal owner psychology, lifestyle, and circumstances in ways traditional data cannot.

---

## Statistical Analyses to Implement

### 1. ACTIVITY → CLAIMS CORRELATION (PitPat × Waggel)

**Hypothesis**: Dogs with higher activity levels have fewer insurance claims.

**Variables**:
- Independent: `pitpat_daily_summaries.goal_percentage` (avg over 90 days)
- Dependent: `waggel_claims` count per pet

**Method**: Spearman correlation (non-normal distribution expected)

**Formula**:
```
ρ = 1 - (6 × Σd²) / (n × (n² - 1))
```

**Significance**: p < 0.05, effect size |ρ| > 0.3 = meaningful

**Expected Insight**: Quantify "active dogs are healthier" - what's the actual correlation coefficient?

---

### 2. ANXIETY → INSURANCE CHOICES (Joii × Waggel)

**Hypothesis**: Owners who exhibit health anxiety (via triage behavior) choose lower-excess, higher-premium policies.

**Variables**:
- Anxiety Score = f(triage_frequency, late_night_rate, booking_rate)
- Insurance Risk Tolerance = excess_amount / monthly_premium ratio

**Method**: Pearson correlation + Linear regression

**Formula**:
```
Anxiety Score = (0.4 × triage_freq_zscore) + (0.35 × late_night_rate) + (0.25 × booking_rate)
Insurance Risk Tolerance = excess_amount / (monthly_premium × 12)
```

**Significance**: R² > 0.1 = meaningful predictive power

**Expected Insight**: Can we predict insurance choices from health-seeking behavior?

---

### 3. ACTIVITY DROP → CLAIM PREDICTION (PitPat → Waggel)

**Hypothesis**: Significant activity drops precede insurance claims by 2-4 weeks.

**Variables**:
- Activity Change = (current_7day_avg - previous_30day_avg) / previous_30day_avg
- Claim within 30 days (binary)

**Method**: Odds Ratio with 95% CI

**Formula**:
```
Activity Drop = avg(days -7 to 0) / avg(days -37 to -7) < 0.7  (30% drop)

         | Claim | No Claim |
---------|-------|----------|
Drop     |   a   |    b     |
No Drop  |   c   |    d     |

Odds Ratio = (a × d) / (b × c)
95% CI = exp(ln(OR) ± 1.96 × √(1/a + 1/b + 1/c + 1/d))
```

**Significance**: OR > 2.0 = strong predictive signal

**Expected Insight**: Quantify early warning capability of activity monitoring.

---

### 4. MULTI-SIGNAL RISK SCORE (All Sources)

**Hypothesis**: Combining signals from all sources creates superior claim prediction.

**Signals** (normalized 0-1):
| Signal | Source | Weight | Formula |
|--------|--------|--------|---------|
| Activity Deficit | PitPat | 0.25 | 1 - (actual_mins / ideal_mins) |
| Activity Volatility | PitPat | 0.15 | std_dev(last_14_days) / mean |
| Triage Frequency | Joii | 0.20 | triages_per_month / max_triages |
| Anxiety Index | Joii | 0.15 | late_night_rate + high_urgency_rate |
| Policy Risk Tolerance | Waggel | 0.10 | 1 - (excess / max_excess) |
| Engagement Score | Biscuit | 0.15 | challenges_completed / challenges_available |

**Composite Score**:
```
Risk Score = Σ(weight_i × normalized_signal_i) × 100
```

**Validation**: Compare Risk Score distribution between pets WITH claims vs WITHOUT claims using Cohen's d.

**Expected Insight**: Effect size (d > 0.5 = medium, d > 0.8 = large) proves combined signals work.

---

### 5. OWNER SEGMENTATION (K-Means Clustering)

**Hypothesis**: Owners naturally cluster into distinct behavioral segments across all data sources.

**Features** (all z-score normalized):
1. Activity compliance (PitPat goal %)
2. Triage frequency (Joii sessions/month)
3. Late-night triage rate (Joii)
4. Insurance premium level (Waggel)
5. Excess choice (Waggel)
6. Claim frequency (Waggel)
7. Engagement score (Biscuit challenges)
8. Weather resilience (Biscuit walks in rain %)

**Method**: K-Means with k=4 (elbow method to confirm)

**Expected Segments**:
- **Anxious Premium**: High triage, low excess, high premium, high activity
- **Relaxed Budget**: Low triage, high excess, low premium, moderate activity
- **Engaged Healthy**: High activity, high engagement, low claims
- **Disengaged Risk**: Low activity, low engagement, high claims

**Validation**: ANOVA between segments on claim_amount (F-test p < 0.05)

---

### 6. BREED-ADJUSTED ANALYSIS

**Hypothesis**: Cross-company correlations remain significant after controlling for breed.

**Method**: Partial correlation controlling for breed risk

**Formula**:
```
r_xy.z = (r_xy - r_xz × r_yz) / √((1 - r_xz²)(1 - r_yz²))
```

Where z = breed risk factor from `breed_week_benchmarks.claim_rate_per_100_dogs`

**Expected Insight**: Is activity truly predictive, or just a breed proxy?

---

### 7. TEMPORAL LEAD-LAG ANALYSIS

**Hypothesis**: Activity changes LEAD health events (not just correlate).

**Method**: Cross-correlation with time lag

**Formula**:
```
For lag τ: r(τ) = corr(activity[t], claims[t + τ])
```

Test τ = 0, 7, 14, 21, 28 days

**Expected Insight**: At what lag is correlation strongest? This proves predictive (vs reactive) value.

---

## Implementation Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Data Fetching Layer                       │
├─────────────┬─────────────┬─────────────┬──────────────────┤
│   PitPat    │   Waggel    │    Joii     │     Biscuit      │
│  Activity   │  Insurance  │   Triage    │   Engagement     │
└──────┬──────┴──────┬──────┴──────┬──────┴────────┬─────────┘
       │             │             │               │
       └─────────────┴──────┬──────┴───────────────┘
                            │
                    ┌───────▼───────┐
                    │  Data Matching │
                    │  (email/pet_id)│
                    └───────┬───────┘
                            │
              ┌─────────────┼─────────────┐
              │             │             │
       ┌──────▼──────┐ ┌────▼────┐ ┌──────▼──────┐
       │ Correlation │ │ Cluster │ │    Risk     │
       │  Analysis   │ │ Analysis│ │   Scoring   │
       └──────┬──────┘ └────┬────┘ └──────┬──────┘
              │             │             │
              └─────────────┼─────────────┘
                            │
                    ┌───────▼───────┐
                    │  Visualization │
                    │   Dashboard    │
                    └───────────────┘
```

---

## Statistical Functions Needed

```typescript
// Correlation
pearsonCorrelation(x: number[], y: number[]): { r: number; p: number; n: number }
spearmanCorrelation(x: number[], y: number[]): { rho: number; p: number; n: number }
partialCorrelation(x: number[], y: number[], z: number[]): number

// Effect Size
cohensD(group1: number[], group2: number[]): { d: number; interpretation: string }

// Odds Ratio
oddsRatio(a: number, b: number, c: number, d: number): { or: number; ci95: [number, number]; p: number }

// Risk Score
normalizeMinMax(values: number[]): number[]
normalizeZScore(values: number[]): number[]
compositeScore(signals: { value: number; weight: number }[]): number

// Clustering
kMeans(data: number[][], k: number): { centroids: number[][]; assignments: number[] }

// Significance
tTest(group1: number[], group2: number[]): { t: number; p: number; df: number }
anova(groups: number[][]): { f: number; p: number }
```

---

## Dashboard Sections (Revised)

### Section 1: Cross-Company Correlation Matrix
- Heatmap showing r values between all numeric variables
- Color-coded by significance (p < 0.05 highlighted)
- Clickable cells show scatter plot

### Section 2: Activity → Claims Analysis
- Scatter plot: activity % vs claim count
- Regression line with R² and equation
- Odds ratio card for "activity drop predicts claim"

### Section 3: Anxiety → Insurance Profile
- Scatter plot: anxiety score vs risk tolerance
- Segment comparison bars

### Section 4: Owner Segments
- Radar charts for each segment
- Segment sizes (pie chart)
- Key differentiators table

### Section 5: Predictive Risk Score
- Distribution histogram: WITH claims vs WITHOUT claims
- Cohen's d effect size visualization
- ROC curve if sufficient data

### Section 6: Lead-Lag Analysis
- Line chart showing correlation at different time lags
- Peak lag highlighted

---

## Success Metrics

| Analysis | Metric | Threshold | Interpretation |
|----------|--------|-----------|----------------|
| Activity-Claims | Spearman ρ | \|ρ\| > 0.3 | Meaningful correlation |
| Anxiety-Insurance | R² | > 0.1 | Predictive power |
| Activity Drop OR | Odds Ratio | > 2.0 | Strong predictor |
| Risk Score | Cohen's d | > 0.5 | Medium effect |
| Segments | ANOVA F | p < 0.05 | Segments differ |
| Lead-Lag | Peak τ | > 7 days | Predictive lead time |
