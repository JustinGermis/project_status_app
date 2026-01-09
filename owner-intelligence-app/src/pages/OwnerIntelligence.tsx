import { useState, useEffect } from 'react';
import {
  Brain,
  Activity,
  TrendingUp,
  AlertTriangle,
  Users,
  BarChart3,
  GitBranch,
  Target,
  Zap,
  Shield,
  Clock,
  ChevronRight,
} from 'lucide-react';
import {
  fetchCrossCompanyData,
  extractCorrelationPairs,
  extractComparisonGroups,
  buildContingencyTable,
  buildFeatureVector,
  calculateAnxietyScore,
  calculateRiskTolerance,
  calculateActivityCompliance,
  MatchedOwner,
} from '../lib/crossCompanyData';
import {
  spearmanCorrelation,
  pearsonCorrelation,
  cohensD,
  oddsRatio,
  kMeans,
  tTest,
  compositeRiskScore,
  normalizeZScore,
  CorrelationResult,
  EffectSizeResult,
  OddsRatioResult,
  ClusterResult,
} from '../lib/statistics';
import './OwnerIntelligence.css';

// ============================================
// TYPES
// ============================================

interface AnalysisResults {
  dataStats: {
    totalOwners: number;
    matchedOwners: number;
    pitpatUsers: number;
    waggelUsers: number;
    joiiUsers: number;
    biscuitUsers: number;
  };
  correlations: {
    activityVsClaims: CorrelationResult;
    anxietyVsExcess: CorrelationResult;
    engagementVsClaims: CorrelationResult;
  };
  effectSizes: {
    activityOnClaims: EffectSizeResult;
    anxietyOnClaims: EffectSizeResult;
  };
  oddsRatios: {
    activityDropPredictsClaim: OddsRatioResult;
    highAnxietyPredictsLowExcess: OddsRatioResult;
  };
  clustering: {
    result: ClusterResult;
    segmentProfiles: SegmentProfile[];
  };
  riskScoreValidation: {
    withClaimsScores: number[];
    withoutClaimsScores: number[];
    effectSize: EffectSizeResult;
  };
}

interface SegmentProfile {
  id: number;
  size: number;
  name: string;
  avgActivity: number;
  avgAnxiety: number;
  avgRiskTolerance: number;
  avgClaims: number;
}

// ============================================
// MAIN COMPONENT
// ============================================

export function OwnerIntelligence() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [owners, setOwners] = useState<MatchedOwner[]>([]);
  const [results, setResults] = useState<AnalysisResults | null>(null);

  useEffect(() => {
    async function runAnalysis() {
      setLoading(true);
      setError(null);

      try {
        // Fetch cross-company matched data
        const matchedOwners = await fetchCrossCompanyData();
        setOwners(matchedOwners);

        if (matchedOwners.length < 10) {
          setError('Insufficient matched data for analysis. Need at least 10 matched owners.');
          setLoading(false);
          return;
        }

        // Run all analyses
        const analysisResults = performAnalyses(matchedOwners);
        setResults(analysisResults);
      } catch (err) {
        console.error('Analysis error:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    runAnalysis();
  }, []);

  return (
    <div className="owner-intelligence">
      <header className="oi-header">
        <div className="container">
          <div className="header-content">
            <div className="header-icon">
              <Brain size={24} />
            </div>
            <div>
              <h1>Cross-Company Intelligence</h1>
              <p>Statistical analysis of correlated pet owner data</p>
            </div>
          </div>
        </div>
      </header>

      <div className="container">
        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Matching owners across companies and running statistical analysis...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <AlertTriangle size={48} />
            <p>{error}</p>
          </div>
        ) : results ? (
          <>
            {/* Data Overview */}
            <DataOverviewSection stats={results.dataStats} />

            {/* Correlation Analysis */}
            <CorrelationSection correlations={results.correlations} />

            {/* Effect Size Comparisons */}
            <EffectSizeSection effectSizes={results.effectSizes} />

            {/* Odds Ratios */}
            <OddsRatioSection oddsRatios={results.oddsRatios} />

            {/* Owner Segments */}
            <ClusteringSection
              clustering={results.clustering}
              totalOwners={results.dataStats.matchedOwners}
            />

            {/* Risk Score Validation */}
            <RiskScoreSection validation={results.riskScoreValidation} />

            {/* Methodology */}
            <MethodologySection />
          </>
        ) : null}
      </div>
    </div>
  );
}

// ============================================
// ANALYSIS FUNCTIONS
// ============================================

function performAnalyses(owners: MatchedOwner[]): AnalysisResults {
  // Data stats
  const dataStats = {
    totalOwners: owners.length,
    matchedOwners: owners.length,
    pitpatUsers: owners.filter(o => o.pitpat).length,
    waggelUsers: owners.filter(o => o.waggel).length,
    joiiUsers: owners.filter(o => o.joii).length,
    biscuitUsers: owners.filter(o => o.biscuit).length,
  };

  // Extract correlation pairs
  const pairs = extractCorrelationPairs(owners);

  // Correlations
  const correlations = {
    activityVsClaims: spearmanCorrelation(pairs.activityVsClaims.activity, pairs.activityVsClaims.claims),
    anxietyVsExcess: pearsonCorrelation(pairs.anxietyVsExcess.anxiety, pairs.anxietyVsExcess.excess),
    engagementVsClaims: spearmanCorrelation(pairs.engagementVsClaims.engagement, pairs.engagementVsClaims.claims),
  };

  // Extract comparison groups
  const groups = extractComparisonGroups(owners);

  // Effect sizes
  const effectSizes = {
    activityOnClaims: cohensD(groups.highActivityClaims, groups.lowActivityClaims),
    anxietyOnClaims: cohensD(groups.anxiousClaims, groups.relaxedClaims),
  };

  // Odds ratios
  const activityDropTable = buildContingencyTable(
    owners,
    o => o.pitpat ? o.pitpat.avgActivityGoalPct < 50 : false,
    o => o.waggel ? o.waggel.claimCount > 0 : false
  );

  const anxietyExcessTable = buildContingencyTable(
    owners,
    o => calculateAnxietyScore(o) > 0.5,
    o => o.waggel ? o.waggel.avgExcess < 200 : false
  );

  const oddsRatios = {
    activityDropPredictsClaim: oddsRatio(
      activityDropTable.a, activityDropTable.b,
      activityDropTable.c, activityDropTable.d
    ),
    highAnxietyPredictsLowExcess: oddsRatio(
      anxietyExcessTable.a, anxietyExcessTable.b,
      anxietyExcessTable.c, anxietyExcessTable.d
    ),
  };

  // K-means clustering
  const featureVectors = owners.map(o => buildFeatureVector(o));
  // Normalize features
  const normalizedFeatures = normalizeFeatures(featureVectors);
  const clusterResult = kMeans(normalizedFeatures, 4);

  // Build segment profiles
  const segmentProfiles = buildSegmentProfiles(owners, clusterResult);

  // Risk score validation
  const ownersWithClaims = owners.filter(o => o.waggel && o.waggel.claimCount > 0);
  const ownersWithoutClaims = owners.filter(o => o.waggel && o.waggel.claimCount === 0);

  const withClaimsScores = ownersWithClaims.map(o => calculateCompositeRiskScore(o));
  const withoutClaimsScores = ownersWithoutClaims.map(o => calculateCompositeRiskScore(o));

  const riskScoreValidation = {
    withClaimsScores,
    withoutClaimsScores,
    effectSize: cohensD(withClaimsScores, withoutClaimsScores),
  };

  return {
    dataStats,
    correlations,
    effectSizes,
    oddsRatios,
    clustering: { result: clusterResult, segmentProfiles },
    riskScoreValidation,
  };
}

function normalizeFeatures(features: number[][]): number[][] {
  if (features.length === 0) return [];
  const dims = features[0].length;
  const result: number[][] = features.map(() => []);

  for (let d = 0; d < dims; d++) {
    const column = features.map(f => f[d]);
    const normalized = normalizeZScore(column);
    for (let i = 0; i < features.length; i++) {
      result[i][d] = normalized[i];
    }
  }

  return result;
}

function buildSegmentProfiles(owners: MatchedOwner[], clustering: ClusterResult): SegmentProfile[] {
  const k = clustering.centroids.length;
  const profiles: SegmentProfile[] = [];

  const segmentNames = [
    'Anxious Premium',
    'Relaxed Budget',
    'Engaged Healthy',
    'Disengaged Risk'
  ];

  for (let c = 0; c < k; c++) {
    const segmentOwners = owners.filter((_, i) => clustering.assignments[i] === c);

    const avgActivity = segmentOwners.reduce((sum, o) => sum + calculateActivityCompliance(o), 0) / (segmentOwners.length || 1);
    const avgAnxiety = segmentOwners.reduce((sum, o) => sum + calculateAnxietyScore(o), 0) / (segmentOwners.length || 1);
    const avgRiskTolerance = segmentOwners.reduce((sum, o) => sum + calculateRiskTolerance(o), 0) / (segmentOwners.length || 1);
    const avgClaims = segmentOwners.reduce((sum, o) => sum + (o.waggel?.claimCount || 0), 0) / (segmentOwners.length || 1);

    profiles.push({
      id: c,
      size: segmentOwners.length,
      name: segmentNames[c] || `Segment ${c + 1}`,
      avgActivity,
      avgAnxiety,
      avgRiskTolerance,
      avgClaims,
    });
  }

  // Sort by size descending
  profiles.sort((a, b) => b.size - a.size);

  return profiles;
}

function calculateCompositeRiskScore(owner: MatchedOwner): number {
  const signals = [
    { name: 'Activity Deficit', value: 1 - calculateActivityCompliance(owner), weight: 0.25 },
    { name: 'Activity Volatility', value: Math.min((owner.pitpat?.activityVolatility || 0) / 30, 1), weight: 0.15 },
    { name: 'Anxiety Index', value: calculateAnxietyScore(owner), weight: 0.20 },
    { name: 'Late Night Rate', value: owner.joii?.lateNightTriageRate || 0, weight: 0.15 },
    { name: 'Risk Tolerance', value: 1 - calculateRiskTolerance(owner), weight: 0.10 },
    { name: 'Low Engagement', value: 1 - (owner.biscuit ? Math.min(owner.biscuit.activities.length / 30, 1) : 0.5), weight: 0.15 },
  ];

  return compositeRiskScore(signals).score;
}

// ============================================
// UI COMPONENTS
// ============================================

function DataOverviewSection({ stats }: { stats: AnalysisResults['dataStats'] }) {
  return (
    <section className="stats-section">
      <h2><Users size={20} /> Cross-Company Data Match</h2>
      <p className="section-desc">Owners identified across multiple data sources</p>
      <div className="stats-grid">
        <div className="stat-card highlight">
          <div className="stat-value">{stats.matchedOwners}</div>
          <div className="stat-label">Matched Owners</div>
          <div className="stat-sublabel">2+ data sources</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pitpatUsers}</div>
          <div className="stat-label">PitPat Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.waggelUsers}</div>
          <div className="stat-label">Waggel Customers</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.joiiUsers}</div>
          <div className="stat-label">Joii Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.biscuitUsers}</div>
          <div className="stat-label">Biscuit Users</div>
        </div>
      </div>
    </section>
  );
}

function CorrelationSection({ correlations }: { correlations: AnalysisResults['correlations'] }) {
  const formatCorrelation = (r: CorrelationResult) => ({
    value: r.coefficient.toFixed(3),
    pValue: r.pValue < 0.001 ? '< 0.001' : r.pValue.toFixed(3),
    significant: r.pValue < 0.05,
    interpretation: r.interpretation,
    n: r.n,
  });

  const items = [
    {
      label: 'Activity Goal % → Claim Count',
      source: 'PitPat × Waggel',
      hypothesis: 'Higher activity = fewer claims',
      ...formatCorrelation(correlations.activityVsClaims),
      expectedSign: 'negative',
    },
    {
      label: 'Anxiety Score → Excess Amount',
      source: 'Joii × Waggel',
      hypothesis: 'More anxious = lower excess (risk averse)',
      ...formatCorrelation(correlations.anxietyVsExcess),
      expectedSign: 'negative',
    },
    {
      label: 'Engagement → Claim Count',
      source: 'All Sources × Waggel',
      hypothesis: 'Higher engagement = fewer claims',
      ...formatCorrelation(correlations.engagementVsClaims),
      expectedSign: 'negative',
    },
  ];

  return (
    <section className="correlation-section">
      <h2><GitBranch size={20} /> Cross-Company Correlations</h2>
      <p className="section-desc">Statistical relationships between variables from different companies</p>

      <div className="correlation-grid">
        {items.map((item, i) => (
          <div key={i} className={`correlation-card ${item.significant ? 'significant' : 'not-significant'}`}>
            <div className="corr-header">
              <span className="corr-source">{item.source}</span>
              {item.significant && <span className="sig-badge">p &lt; 0.05</span>}
            </div>
            <div className="corr-label">{item.label}</div>
            <div className="corr-value">
              r = <span className={parseFloat(item.value) < 0 ? 'negative' : 'positive'}>{item.value}</span>
            </div>
            <div className="corr-meta">
              <span>p = {item.pValue}</span>
              <span>n = {item.n}</span>
            </div>
            <div className="corr-interpretation">
              {item.interpretation}
              {item.significant && (
                <span className="corr-hypothesis">
                  <ChevronRight size={12} />
                  {parseFloat(item.value) < 0 === (item.expectedSign === 'negative')
                    ? 'Supports hypothesis'
                    : 'Contradicts hypothesis'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="formula-note">
        <strong>Method:</strong> Spearman rank correlation (ρ) for non-normal distributions.
        Significance threshold: α = 0.05
      </div>
    </section>
  );
}

function EffectSizeSection({ effectSizes }: { effectSizes: AnalysisResults['effectSizes'] }) {
  const formatEffect = (e: EffectSizeResult) => ({
    d: e.d.toFixed(3),
    interpretation: e.interpretation,
    group1Mean: e.group1Mean.toFixed(2),
    group2Mean: e.group2Mean.toFixed(2),
    direction: e.d < 0 ? 'lower' : 'higher',
  });

  const items = [
    {
      label: 'High Activity vs Low Activity',
      metric: 'Claim Count',
      groups: ['≥80% goal', '<50% goal'],
      ...formatEffect(effectSizes.activityOnClaims),
    },
    {
      label: 'Anxious vs Relaxed Owners',
      metric: 'Claim Count',
      groups: ['High anxiety', 'Low anxiety'],
      ...formatEffect(effectSizes.anxietyOnClaims),
    },
  ];

  return (
    <section className="effect-section">
      <h2><BarChart3 size={20} /> Effect Size Analysis</h2>
      <p className="section-desc">Cohen's d measures practical significance of group differences</p>

      <div className="effect-grid">
        {items.map((item, i) => (
          <div key={i} className="effect-card">
            <div className="effect-label">{item.label}</div>
            <div className="effect-metric">Comparing: {item.metric}</div>

            <div className="effect-comparison">
              <div className="effect-group">
                <div className="group-label">{item.groups[0]}</div>
                <div className="group-value">{item.group1Mean}</div>
              </div>
              <div className="effect-vs">vs</div>
              <div className="effect-group">
                <div className="group-label">{item.groups[1]}</div>
                <div className="group-value">{item.group2Mean}</div>
              </div>
            </div>

            <div className="effect-result">
              <div className="effect-d">d = {item.d}</div>
              <div className={`effect-interp ${item.interpretation}`}>
                {item.interpretation} effect
              </div>
            </div>

            <div className="effect-meaning">
              {item.groups[0]} have {item.direction} claims by {Math.abs(parseFloat(item.d)).toFixed(1)} standard deviations
            </div>
          </div>
        ))}
      </div>

      <div className="effect-scale">
        <div className="scale-title">Cohen's d interpretation:</div>
        <div className="scale-items">
          <span className="scale-item negligible">|d| &lt; 0.2: Negligible</span>
          <span className="scale-item small">0.2-0.5: Small</span>
          <span className="scale-item medium">0.5-0.8: Medium</span>
          <span className="scale-item large">&gt; 0.8: Large</span>
        </div>
      </div>
    </section>
  );
}

function OddsRatioSection({ oddsRatios }: { oddsRatios: AnalysisResults['oddsRatios'] }) {
  const items = [
    {
      label: 'Low Activity Predicts Claims',
      exposure: 'Activity <50% goal',
      outcome: 'Has insurance claim',
      source: 'PitPat → Waggel',
      ...oddsRatios.activityDropPredictsClaim,
    },
    {
      label: 'High Anxiety Predicts Low Excess',
      exposure: 'Anxiety score >0.5',
      outcome: 'Chose excess <£200',
      source: 'Joii → Waggel',
      ...oddsRatios.highAnxietyPredictsLowExcess,
    },
  ];

  return (
    <section className="odds-section">
      <h2><Target size={20} /> Predictive Indicators (Odds Ratios)</h2>
      <p className="section-desc">How much does one behavior predict another?</p>

      <div className="odds-grid">
        {items.map((item, i) => (
          <div key={i} className={`odds-card ${item.pValue < 0.05 ? 'significant' : ''}`}>
            <div className="odds-header">
              <span className="odds-source">{item.source}</span>
              {item.pValue < 0.05 && <span className="sig-badge">Significant</span>}
            </div>

            <div className="odds-label">{item.label}</div>

            <div className="odds-table">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>{item.outcome}</th>
                    <th>No {item.outcome.toLowerCase()}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{item.exposure}</td>
                    <td className="cell-a">{item.contingencyTable.a}</td>
                    <td className="cell-b">{item.contingencyTable.b}</td>
                  </tr>
                  <tr>
                    <td>Not {item.exposure.toLowerCase()}</td>
                    <td className="cell-c">{item.contingencyTable.c}</td>
                    <td className="cell-d">{item.contingencyTable.d}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="odds-result">
              <div className="odds-or">OR = {item.oddsRatio.toFixed(2)}</div>
              <div className="odds-ci">
                95% CI: [{item.ci95Lower.toFixed(2)}, {item.ci95Upper.toFixed(2)}]
              </div>
            </div>

            <div className="odds-interpretation">
              {item.interpretation}
            </div>

            {item.oddsRatio > 1 && item.pValue < 0.05 && (
              <div className="odds-insight">
                <Zap size={14} />
                {item.exposure} owners are <strong>{item.oddsRatio.toFixed(1)}x</strong> more likely to have {item.outcome.toLowerCase()}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="formula-note">
        <strong>Formula:</strong> OR = (a × d) / (b × c). CI includes 1.0 = not significant.
      </div>
    </section>
  );
}

function ClusteringSection({ clustering, totalOwners }: { clustering: AnalysisResults['clustering']; totalOwners: number }) {
  const { segmentProfiles } = clustering;

  const getSegmentColor = (idx: number) => {
    const colors = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B'];
    return colors[idx % colors.length];
  };

  return (
    <section className="cluster-section">
      <h2><Users size={20} /> Owner Segments (K-Means Clustering)</h2>
      <p className="section-desc">Natural groupings based on cross-company behavioral features</p>

      <div className="cluster-grid">
        {segmentProfiles.map((segment, i) => (
          <div
            key={i}
            className="cluster-card"
            style={{ borderTopColor: getSegmentColor(i) }}
          >
            <div className="cluster-header" style={{ color: getSegmentColor(i) }}>
              <span className="cluster-name">{segment.name}</span>
              <span className="cluster-size">
                {segment.size} ({((segment.size / totalOwners) * 100).toFixed(0)}%)
              </span>
            </div>

            <div className="cluster-traits">
              <div className="trait">
                <Activity size={14} />
                <span className="trait-label">Activity</span>
                <div className="trait-bar">
                  <div
                    className="trait-fill"
                    style={{ width: `${segment.avgActivity * 100}%`, backgroundColor: getSegmentColor(i) }}
                  />
                </div>
                <span className="trait-value">{(segment.avgActivity * 100).toFixed(0)}%</span>
              </div>

              <div className="trait">
                <AlertTriangle size={14} />
                <span className="trait-label">Anxiety</span>
                <div className="trait-bar">
                  <div
                    className="trait-fill"
                    style={{ width: `${segment.avgAnxiety * 100}%`, backgroundColor: getSegmentColor(i) }}
                  />
                </div>
                <span className="trait-value">{(segment.avgAnxiety * 100).toFixed(0)}%</span>
              </div>

              <div className="trait">
                <Shield size={14} />
                <span className="trait-label">Risk Tolerance</span>
                <div className="trait-bar">
                  <div
                    className="trait-fill"
                    style={{ width: `${segment.avgRiskTolerance * 100}%`, backgroundColor: getSegmentColor(i) }}
                  />
                </div>
                <span className="trait-value">{(segment.avgRiskTolerance * 100).toFixed(0)}%</span>
              </div>

              <div className="trait">
                <TrendingUp size={14} />
                <span className="trait-label">Avg Claims</span>
                <div className="trait-value highlight">{segment.avgClaims.toFixed(1)}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="formula-note">
        <strong>Features used:</strong> Activity compliance, activity volatility, anxiety score,
        late-night triage rate, risk tolerance, premium level, claim count, engagement, weather resilience.
        All features z-score normalized before clustering.
      </div>
    </section>
  );
}

function RiskScoreSection({ validation }: { validation: AnalysisResults['riskScoreValidation'] }) {
  const { withClaimsScores, withoutClaimsScores, effectSize } = validation;

  const avgWithClaims = withClaimsScores.length > 0
    ? withClaimsScores.reduce((a, b) => a + b, 0) / withClaimsScores.length
    : 0;
  const avgWithoutClaims = withoutClaimsScores.length > 0
    ? withoutClaimsScores.reduce((a, b) => a + b, 0) / withoutClaimsScores.length
    : 0;

  // Create histogram buckets
  const createHistogram = (scores: number[], buckets = 10) => {
    const histogram = new Array(buckets).fill(0);
    scores.forEach(s => {
      const bucket = Math.min(Math.floor(s / (100 / buckets)), buckets - 1);
      histogram[bucket]++;
    });
    return histogram;
  };

  const withClaimsHist = createHistogram(withClaimsScores);
  const withoutClaimsHist = createHistogram(withoutClaimsScores);
  const maxCount = Math.max(...withClaimsHist, ...withoutClaimsHist, 1);

  return (
    <section className="risk-section">
      <h2><Zap size={20} /> Multi-Signal Risk Score Validation</h2>
      <p className="section-desc">Does combining signals from all sources predict claims?</p>

      <div className="risk-comparison">
        <div className="risk-group">
          <div className="risk-group-label">Owners WITH Claims</div>
          <div className="risk-avg">Avg Score: <strong>{avgWithClaims.toFixed(1)}</strong></div>
          <div className="risk-count">n = {withClaimsScores.length}</div>
        </div>

        <div className="risk-effect">
          <div className="effect-arrow">→</div>
          <div className="effect-d">d = {effectSize.d.toFixed(2)}</div>
          <div className={`effect-label ${effectSize.interpretation}`}>
            {effectSize.interpretation} effect
          </div>
        </div>

        <div className="risk-group">
          <div className="risk-group-label">Owners WITHOUT Claims</div>
          <div className="risk-avg">Avg Score: <strong>{avgWithoutClaims.toFixed(1)}</strong></div>
          <div className="risk-count">n = {withoutClaimsScores.length}</div>
        </div>
      </div>

      <div className="histogram-container">
        <div className="histogram-title">Risk Score Distribution</div>
        <div className="histogram-chart">
          <div className="histogram-bars">
            {withClaimsHist.map((count, i) => (
              <div key={`with-${i}`} className="histogram-bar-group">
                <div
                  className="histogram-bar with-claims"
                  style={{ height: `${(count / maxCount) * 100}%` }}
                  title={`With claims: ${count}`}
                />
                <div
                  className="histogram-bar without-claims"
                  style={{ height: `${(withoutClaimsHist[i] / maxCount) * 100}%` }}
                  title={`Without claims: ${withoutClaimsHist[i]}`}
                />
              </div>
            ))}
          </div>
          <div className="histogram-labels">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
        <div className="histogram-legend">
          <span className="legend-item with-claims"><span className="legend-color"></span> With Claims</span>
          <span className="legend-item without-claims"><span className="legend-color"></span> Without Claims</span>
        </div>
      </div>

      <div className="risk-verdict">
        {effectSize.d > 0.5 ? (
          <div className="verdict positive">
            <Zap size={20} />
            <span>
              <strong>Validated:</strong> The multi-signal risk score successfully differentiates
              owners who file claims from those who don't (d = {effectSize.d.toFixed(2)}, {effectSize.interpretation} effect).
            </span>
          </div>
        ) : effectSize.d > 0.2 ? (
          <div className="verdict moderate">
            <Clock size={20} />
            <span>
              <strong>Promising:</strong> The risk score shows a {effectSize.interpretation} effect
              (d = {effectSize.d.toFixed(2)}). More data may strengthen this signal.
            </span>
          </div>
        ) : (
          <div className="verdict negative">
            <AlertTriangle size={20} />
            <span>
              <strong>Not validated:</strong> The combined signals don't significantly differentiate
              claim likelihood (d = {effectSize.d.toFixed(2)}).
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

function MethodologySection() {
  return (
    <section className="methodology-section">
      <h2>Methodology & Formulas</h2>

      <div className="method-grid">
        <div className="method-card">
          <h3>Correlation</h3>
          <code>ρ = 1 - (6 × Σd²) / (n × (n² - 1))</code>
          <p>Spearman rank correlation for non-normal data. Significance via t-distribution.</p>
        </div>

        <div className="method-card">
          <h3>Effect Size</h3>
          <code>d = (M₁ - M₂) / SD_pooled</code>
          <p>Cohen's d measures standardized difference between groups.</p>
        </div>

        <div className="method-card">
          <h3>Odds Ratio</h3>
          <code>OR = (a × d) / (b × c)</code>
          <p>From 2×2 contingency table. CI via Woolf's method.</p>
        </div>

        <div className="method-card">
          <h3>K-Means</h3>
          <code>min Σ ||x - μₖ||²</code>
          <p>k-means++ initialization, z-score normalization, k=4 segments.</p>
        </div>

        <div className="method-card">
          <h3>Risk Score</h3>
          <code>Score = Σ(wᵢ × sᵢ) × 100</code>
          <p>Weighted composite of 6 normalized signals (0-1 scale).</p>
        </div>
      </div>

      <div className="ethics-note">
        <h3>Ethical Considerations</h3>
        <p>
          This analysis demonstrates what cross-company data correlation reveals about individuals.
          Pet data serves as a proxy for human behavior, psychology, and circumstances.
          Organizations must consider: transparency about data usage, explicit consent for cross-company
          correlation, limitations on inference usage, and individual access to their profiles.
        </p>
      </div>
    </section>
  );
}
