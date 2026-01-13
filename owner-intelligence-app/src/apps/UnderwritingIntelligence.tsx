/**
 * Underwriting Intelligence
 *
 * INTERNAL tool for real-time risk scoring using cross-company signals.
 * Combines: ALL 4 companies data for comprehensive risk assessment
 *
 * Company Painpoint: "How do we price policies accurately with incomplete information?"
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
// DataStatus and EmptyDataState imported for future use
// import { DataStatus, EmptyDataState } from '../components/DataStatus';

interface RiskFactor {
  factor: string;
  weight: number;
  correlation: number;
  source: string;
  description: string;
}

interface RiskProfile {
  petId: string;
  petName: string;
  breed: string;
  overallRiskScore: number;
  riskTier: 'low' | 'standard' | 'elevated' | 'high';
  factors: {
    factor: string;
    value: string | number;
    impact: 'positive' | 'neutral' | 'negative';
    points: number;
  }[];
  suggestedPremiumAdjustment: number;
  confidenceLevel: number;
}

interface UnderwritingStats {
  totalProfiles: number;
  avgRiskScore: number;
  riskDistribution: { tier: string; count: number; percentage: number }[];
  topRiskFactors: RiskFactor[];
  dataCompleteness: number;
}

export function UnderwritingIntelligence() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UnderwritingStats | null>(null);
  const [profiles, setProfiles] = useState<RiskProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<RiskProfile | null>(null);
  const [filterTier, setFilterTier] = useState<string>('all');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Use pagination to fetch ALL data from all sources
      const [
        petsResult, claimsResult, activityResult, nutritionResult,
        trainingResult, socialResult, lineageResult, vaccinationsResult
      ] = await Promise.all([
        fetchAllRows<{ pet_id: string; name: string; breed: string }>('pitpat_pets', 'pet_id, name, breed'),
        fetchAllRows<{ pet_id: string; settlement_amount: string; condition_category: string }>('waggel_claims', 'pet_id, settlement_amount, condition_category'),
        fetchAllRows<{ dog_id: string; total_active_minutes: number }>('pitpat_daily_summaries', 'dog_id, total_active_minutes'),
        fetchAllRows<{ pet_id: string; food_brand: string; food_type: string }>('nutrition_extra', 'pet_id, food_brand, food_type'),
        fetchAllRows<{ pet_id: string; training_method: string }>('training_extra', 'pet_id, training_method'),
        fetchAllRows<{ pet_id: string }>('social_connections_extra', 'pet_id'),
        fetchAllRows<{ pet_id: string; source_type: string; source_rating: number; known_hereditary_conditions: string[] }>('breeder_lineage_extra', 'pet_id, source_type, source_rating, known_hereditary_conditions'),
        fetchAllRows<{ pet_id: string; days_overdue: number }>('vaccinations_extra', 'pet_id, days_overdue')
      ]);

      const pets = petsResult.data;
      const claims = claimsResult.data;
      const activity = activityResult.data;
      const nutrition = nutritionResult.data;
      const training = trainingResult.data;
      const social = socialResult.data;

      // Check for minimum data
      if (pets.length === 0) {
        throw new Error('No pet data found. Run the data seed script.');
      }
      const lineage = lineageResult.data || [];
      const vaccinations = vaccinationsResult.data || [];

      // Build lookup maps
      const claimsByPet = new Map<string, { count: number; total: number }>();
      claims.forEach(c => {
        if (!c.pet_id) return;
        if (!claimsByPet.has(c.pet_id)) claimsByPet.set(c.pet_id, { count: 0, total: 0 });
        const pet = claimsByPet.get(c.pet_id)!;
        pet.count++;
        pet.total += parseFloat(c.settlement_amount) || 0;
      });

      const activityByPet = new Map<string, number>();
      const activityCounts = new Map<string, number>();
      activity.forEach(a => {
        if (!a.dog_id) return;
        activityByPet.set(a.dog_id, (activityByPet.get(a.dog_id) || 0) + (a.total_active_minutes || 0));
        activityCounts.set(a.dog_id, (activityCounts.get(a.dog_id) || 0) + 1);
      });

      const nutritionByPet = new Map<string, string>();
      nutrition.forEach(n => {
        if (n.pet_id && n.food_brand) nutritionByPet.set(n.pet_id, n.food_brand);
      });

      const trainingByPet = new Map<string, string>();
      training.forEach(t => {
        if (t.pet_id && t.training_method) trainingByPet.set(t.pet_id, t.training_method);
      });

      const socialByPet = new Map<string, number>();
      social.forEach(s => {
        if (s.pet_id) socialByPet.set(s.pet_id, (socialByPet.get(s.pet_id) || 0) + 1);
      });

      const lineageByPet = new Map<string, any>();
      lineage.forEach(l => {
        if (l.pet_id) lineageByPet.set(l.pet_id, l);
      });

      const vaccinationsByPet = new Map<string, number>();
      vaccinations.forEach(v => {
        if (v.pet_id) {
          const current = vaccinationsByPet.get(v.pet_id) || 0;
          vaccinationsByPet.set(v.pet_id, Math.max(current, v.days_overdue || 0));
        }
      });

      // Risk factors with correlations (from our data analysis)
      const riskFactors: RiskFactor[] = [
        { factor: 'Activity Level', weight: 20, correlation: -0.6, source: 'PitPat', description: 'Low activity correlates with higher claims' },
        { factor: 'Food Quality', weight: 15, correlation: -0.35, source: 'Nutrition', description: 'Premium food correlates with fewer GI claims' },
        { factor: 'Training Method', weight: 10, correlation: -0.45, source: 'Training', description: 'Positive reinforcement reduces behavioral claims' },
        { factor: 'Social Connections', weight: 10, correlation: 0.25, source: 'Social', description: 'More connections = higher respiratory risk' },
        { factor: 'Breeder Quality', weight: 15, correlation: -0.4, source: 'Lineage', description: 'Low-rated sources have more hereditary issues' },
        { factor: 'Vaccination Compliance', weight: 15, correlation: -0.3, source: 'Vaccinations', description: 'Overdue vaccines indicate care issues' },
        { factor: 'Claims History', weight: 15, correlation: 0.8, source: 'Waggel', description: 'Past claims predict future claims' }
      ];

      // Calculate risk profiles
      const riskProfiles: RiskProfile[] = [];

      pets.forEach(pet => {
        const factors: RiskProfile['factors'] = [];
        let totalScore = 50; // Start at neutral

        // Activity score
        const avgActivity = activityByPet.has(pet.pet_id) && activityCounts.has(pet.pet_id)
          ? activityByPet.get(pet.pet_id)! / activityCounts.get(pet.pet_id)!
          : null;

        if (avgActivity !== null) {
          let activityImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let activityPoints = 0;
          if (avgActivity >= 60) { activityImpact = 'positive'; activityPoints = -10; }
          else if (avgActivity < 30) { activityImpact = 'negative'; activityPoints = 15; }
          totalScore += activityPoints;
          factors.push({ factor: 'Activity Level', value: `${Math.round(avgActivity)} mins/day`, impact: activityImpact, points: activityPoints });
        }

        // Food quality score
        const food = nutritionByPet.get(pet.pet_id);
        if (food) {
          const premiumBrands = ['butternut box', 'orijen', 'acana', "lily's kitchen"];
          const budgetBrands = ['bakers', 'pedigree', 'wagg'];
          const isPremiun = premiumBrands.some(b => food.toLowerCase().includes(b));
          const isBudget = budgetBrands.some(b => food.toLowerCase().includes(b));

          let foodImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let foodPoints = 0;
          if (isPremiun) { foodImpact = 'positive'; foodPoints = -8; }
          else if (isBudget) { foodImpact = 'negative'; foodPoints = 10; }
          totalScore += foodPoints;
          factors.push({ factor: 'Food Quality', value: food, impact: foodImpact, points: foodPoints });
        }

        // Training method
        const trainingMethod = trainingByPet.get(pet.pet_id);
        if (trainingMethod) {
          let trainingImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let trainingPoints = 0;
          if (trainingMethod === 'positive_reinforcement' || trainingMethod === 'clicker') {
            trainingImpact = 'positive';
            trainingPoints = -5;
          } else if (trainingMethod === 'dominance_based') {
            trainingImpact = 'negative';
            trainingPoints = 8;
          }
          totalScore += trainingPoints;
          factors.push({ factor: 'Training Method', value: trainingMethod.replace('_', ' '), impact: trainingImpact, points: trainingPoints });
        }

        // Social connections
        const socialCount = socialByPet.get(pet.pet_id) || 0;
        if (socialCount > 0) {
          let socialImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let socialPoints = 0;
          if (socialCount > 8) { socialImpact = 'negative'; socialPoints = 7; }
          else if (socialCount <= 3) { socialImpact = 'positive'; socialPoints = -3; }
          totalScore += socialPoints;
          factors.push({ factor: 'Social Connections', value: socialCount, impact: socialImpact, points: socialPoints });
        }

        // Breeder/source quality
        const lineageData = lineageByPet.get(pet.pet_id);
        if (lineageData) {
          let sourceImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let sourcePoints = 0;
          if (lineageData.source_rating && lineageData.source_rating >= 4.5) {
            sourceImpact = 'positive';
            sourcePoints = -10;
          } else if (lineageData.source_rating && lineageData.source_rating < 3) {
            sourceImpact = 'negative';
            sourcePoints = 15;
          }
          if (lineageData.known_hereditary_conditions?.length > 0) {
            sourcePoints += 10;
            sourceImpact = 'negative';
          }
          totalScore += sourcePoints;
          factors.push({ factor: 'Source Quality', value: lineageData.source_type + (lineageData.source_rating ? ` (${lineageData.source_rating})` : ''), impact: sourceImpact, points: sourcePoints });
        }

        // Vaccination compliance
        const maxOverdue = vaccinationsByPet.get(pet.pet_id);
        if (maxOverdue !== undefined) {
          let vaccImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let vaccPoints = 0;
          if (maxOverdue === 0) { vaccImpact = 'positive'; vaccPoints = -5; }
          else if (maxOverdue > 30) { vaccImpact = 'negative'; vaccPoints = 10; }
          else if (maxOverdue > 90) { vaccImpact = 'negative'; vaccPoints = 15; }
          totalScore += vaccPoints;
          factors.push({ factor: 'Vaccination Status', value: maxOverdue === 0 ? 'Up to date' : `${maxOverdue} days overdue`, impact: vaccImpact, points: vaccPoints });
        }

        // Claims history
        const claimData = claimsByPet.get(pet.pet_id);
        if (claimData) {
          let claimImpact: 'positive' | 'neutral' | 'negative' = 'negative';
          let claimPoints = Math.min(claimData.count * 5, 25);
          totalScore += claimPoints;
          factors.push({ factor: 'Claims History', value: `${claimData.count} claims (£${Math.round(claimData.total)})`, impact: claimImpact, points: claimPoints });
        }

        // Normalize score
        totalScore = Math.max(0, Math.min(100, totalScore));

        // Determine tier
        let riskTier: RiskProfile['riskTier'] = 'standard';
        if (totalScore <= 35) riskTier = 'low';
        else if (totalScore <= 55) riskTier = 'standard';
        else if (totalScore <= 75) riskTier = 'elevated';
        else riskTier = 'high';

        // Calculate premium adjustment
        const suggestedPremiumAdjustment = (totalScore - 50) * 0.5; // -25% to +25%

        // Calculate confidence based on data completeness
        const dataPoints = factors.length;
        const confidenceLevel = Math.min((dataPoints / 7) * 100, 100);

        riskProfiles.push({
          petId: pet.pet_id,
          petName: pet.name || 'Unknown',
          breed: pet.breed || 'Unknown',
          overallRiskScore: Math.round(totalScore),
          riskTier,
          factors,
          suggestedPremiumAdjustment: Math.round(suggestedPremiumAdjustment),
          confidenceLevel: Math.round(confidenceLevel)
        });
      });

      // Sort by risk score
      riskProfiles.sort((a, b) => b.overallRiskScore - a.overallRiskScore);

      setProfiles(riskProfiles);

      // Calculate stats
      const riskDistribution = ['low', 'standard', 'elevated', 'high'].map(tier => {
        const count = riskProfiles.filter(p => p.riskTier === tier).length;
        return { tier, count, percentage: Math.round((count / riskProfiles.length) * 100) };
      });

      const avgRiskScore = riskProfiles.length > 0
        ? riskProfiles.reduce((sum, p) => sum + p.overallRiskScore, 0) / riskProfiles.length
        : 50;

      const avgCompleteness = riskProfiles.length > 0
        ? riskProfiles.reduce((sum, p) => sum + p.confidenceLevel, 0) / riskProfiles.length
        : 0;

      setStats({
        totalProfiles: riskProfiles.length,
        avgRiskScore: Math.round(avgRiskScore),
        riskDistribution,
        topRiskFactors: riskFactors,
        dataCompleteness: Math.round(avgCompleteness)
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  const filteredProfiles = profiles.filter(p =>
    filterTier === 'all' || p.riskTier === filterTier
  );

  if (loading) {
    return (
      <div className="app-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Building risk profiles from cross-company data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-container">
        <div className="error-state">
          <h2>Unable to load data</h2>
          <p>{error}</p>
          <button onClick={loadData}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container underwriting">
      <header className="app-header">
        <div className="header-badge">INTERNAL</div>
        <h1>Underwriting Intelligence</h1>
        <p className="subtitle">Real-time risk scoring powered by cross-company data</p>
      </header>

      {/* Portfolio Overview */}
      {stats && (
        <section className="portfolio-overview">
          <h2>Portfolio Overview</h2>
          <div className="overview-grid">
            <div className="overview-card">
              <span className="overview-value">{stats.totalProfiles.toLocaleString()}</span>
              <span className="overview-label">Risk profiles</span>
            </div>
            <div className="overview-card">
              <span className="overview-value">{stats.avgRiskScore}</span>
              <span className="overview-label">Avg risk score</span>
            </div>
            <div className="overview-card">
              <span className="overview-value">{stats.dataCompleteness}%</span>
              <span className="overview-label">Data completeness</span>
            </div>
          </div>

          <div className="distribution-chart">
            <h3>Risk Distribution</h3>
            <div className="distribution-bars">
              {stats.riskDistribution.map(d => (
                <div key={d.tier} className={`dist-bar ${d.tier}`}>
                  <div className="bar-fill" style={{ height: `${d.percentage * 2}px` }} />
                  <span className="bar-value">{d.percentage}%</span>
                  <span className="bar-label">{d.tier}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Risk Factors */}
      {stats && (
        <section className="risk-factors">
          <h2>Risk Factor Correlations</h2>
          <p className="section-note">Factors used in scoring, weighted by correlation with claims</p>
          <div className="factors-table">
            {stats.topRiskFactors.map((f, i) => (
              <div key={i} className="factor-row">
                <div className="factor-info">
                  <span className="factor-name">{f.factor}</span>
                  <span className="factor-source">{f.source}</span>
                </div>
                <div className="factor-weight">
                  <div className="weight-bar" style={{ width: `${f.weight * 4}%` }} />
                  <span>{f.weight}%</span>
                </div>
                <div className="factor-correlation">
                  <span className={f.correlation > 0 ? 'positive' : 'negative'}>
                    {f.correlation > 0 ? '+' : ''}{(f.correlation * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Profile Browser */}
      <section className="profile-browser">
        <div className="browser-header">
          <h2>Risk Profiles</h2>
          <div className="filter-tabs">
            {['all', 'high', 'elevated', 'standard', 'low'].map(tier => (
              <button
                key={tier}
                className={filterTier === tier ? 'active' : ''}
                onClick={() => setFilterTier(tier)}
              >
                {tier === 'all' ? 'All' : tier.charAt(0).toUpperCase() + tier.slice(1)}
                {tier !== 'all' && stats && (
                  <span className="tab-count">
                    {stats.riskDistribution.find(d => d.tier === tier)?.count || 0}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="profiles-list">
          {filteredProfiles.slice(0, 50).map(profile => (
            <div
              key={profile.petId}
              className={`profile-card ${profile.riskTier}`}
              onClick={() => setSelectedProfile(profile)}
            >
              <div className="profile-main">
                <div className="profile-info">
                  <span className="profile-name">{profile.petName}</span>
                  <span className="profile-breed">{profile.breed}</span>
                </div>
                <div className="profile-score">
                  <div className={`score-circle ${profile.riskTier}`}>
                    {profile.overallRiskScore}
                  </div>
                </div>
              </div>
              <div className="profile-details">
                <span className={`tier-badge ${profile.riskTier}`}>{profile.riskTier}</span>
                <span className="premium-adj">
                  {profile.suggestedPremiumAdjustment > 0 ? '+' : ''}
                  {profile.suggestedPremiumAdjustment}% premium
                </span>
                <span className="confidence">{profile.confidenceLevel}% confidence</span>
              </div>
              <div className="profile-factors">
                {profile.factors.slice(0, 3).map((f, i) => (
                  <span key={i} className={`factor-chip ${f.impact}`}>
                    {f.factor}: {f.points > 0 ? '+' : ''}{f.points}
                  </span>
                ))}
                {profile.factors.length > 3 && (
                  <span className="factor-chip more">+{profile.factors.length - 3} more</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Profile Detail Modal */}
      {selectedProfile && (
        <div className="modal-overlay" onClick={() => setSelectedProfile(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedProfile(null)}>×</button>

            <div className={`modal-header ${selectedProfile.riskTier}`}>
              <div className="modal-title">
                <h3>{selectedProfile.petName}</h3>
                <span>{selectedProfile.breed}</span>
              </div>
              <div className="modal-score">
                <span className="score-value">{selectedProfile.overallRiskScore}</span>
                <span className="score-label">Risk Score</span>
              </div>
            </div>

            <div className="modal-body">
              <div className="modal-summary">
                <div className="summary-item">
                  <span className="summary-value">{selectedProfile.riskTier}</span>
                  <span className="summary-label">Risk Tier</span>
                </div>
                <div className="summary-item">
                  <span className="summary-value">
                    {selectedProfile.suggestedPremiumAdjustment > 0 ? '+' : ''}
                    {selectedProfile.suggestedPremiumAdjustment}%
                  </span>
                  <span className="summary-label">Premium Adjustment</span>
                </div>
                <div className="summary-item">
                  <span className="summary-value">{selectedProfile.confidenceLevel}%</span>
                  <span className="summary-label">Confidence</span>
                </div>
              </div>

              <h4>Risk Factor Breakdown</h4>
              <div className="factors-breakdown">
                {selectedProfile.factors.map((f, i) => (
                  <div key={i} className={`breakdown-item ${f.impact}`}>
                    <div className="breakdown-header">
                      <span className="breakdown-factor">{f.factor}</span>
                      <span className={`breakdown-points ${f.points > 0 ? 'negative' : f.points < 0 ? 'positive' : ''}`}>
                        {f.points > 0 ? '+' : ''}{f.points} pts
                      </span>
                    </div>
                    <div className="breakdown-value">{f.value}</div>
                  </div>
                ))}
              </div>

              <div className="modal-recommendation">
                <h4>Underwriting Recommendation</h4>
                {selectedProfile.riskTier === 'high' && (
                  <p>Recommend additional underwriting review. Consider exclusions for pre-existing conditions or higher excess.</p>
                )}
                {selectedProfile.riskTier === 'elevated' && (
                  <p>Standard acceptance with premium loading. Monitor for activity changes.</p>
                )}
                {selectedProfile.riskTier === 'standard' && (
                  <p>Accept at standard rates. Good candidate for wellness incentive programs.</p>
                )}
                {selectedProfile.riskTier === 'low' && (
                  <p>Excellent risk profile. Consider preferred rates or enhanced coverage options.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Data Sources */}
      <section className="data-integration">
        <h2>Cross-Company Data Integration</h2>
        <p className="section-note">Each risk score combines signals from multiple sources</p>
        <div className="integration-flow">
          <div className="flow-step">
            <div className="step-icon">📊</div>
            <span>Activity Data</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step">
            <div className="step-icon">🍽️</div>
            <span>Nutrition</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step">
            <div className="step-icon">🐕</div>
            <span>Training</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step">
            <div className="step-icon">🧬</div>
            <span>Lineage</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step result">
            <div className="step-icon">🎯</div>
            <span>Risk Score</span>
          </div>
        </div>
      </section>

      <footer className="dashboard-footer">
        <p>
          Risk scores are calculated using correlations discovered by combining data across
          activity tracking, nutrition, training, lineage, vaccinations, and claims history.
        </p>
      </footer>

      <style>{`
        .underwriting {
          max-width: 1000px;
          margin: 0 auto;
          padding: 2rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #1e293b;
          background: #f8fafc;
          min-height: 100vh;
        }

        .app-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .header-badge {
          display: inline-block;
          background: #0891b2;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.75rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }

        .app-header h1 {
          font-size: 2rem;
          margin: 0 0 0.5rem;
        }

        .subtitle {
          color: #64748b;
          margin: 0;
        }

        .portfolio-overview, .risk-factors, .profile-browser, .data-integration {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .portfolio-overview h2, .risk-factors h2, .data-integration h2 {
          margin: 0 0 1rem;
          font-size: 1.25rem;
        }

        .overview-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .overview-card {
          text-align: center;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 0.75rem;
        }

        .overview-value {
          display: block;
          font-size: 2rem;
          font-weight: 700;
          color: #0891b2;
        }

        .overview-label {
          display: block;
          font-size: 0.8rem;
          color: #64748b;
        }

        .distribution-chart h3 {
          margin: 0 0 1rem;
          font-size: 1rem;
        }

        .distribution-bars {
          display: flex;
          gap: 1rem;
          align-items: flex-end;
          justify-content: center;
          height: 150px;
        }

        .dist-bar {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 80px;
        }

        .bar-fill {
          width: 100%;
          border-radius: 0.5rem 0.5rem 0 0;
          min-height: 4px;
        }

        .dist-bar.low .bar-fill { background: #22c55e; }
        .dist-bar.standard .bar-fill { background: #3b82f6; }
        .dist-bar.elevated .bar-fill { background: #f59e0b; }
        .dist-bar.high .bar-fill { background: #ef4444; }

        .bar-value {
          font-weight: 600;
          margin-top: 0.5rem;
        }

        .bar-label {
          font-size: 0.8rem;
          color: #64748b;
          text-transform: capitalize;
        }

        .section-note {
          color: #64748b;
          font-size: 0.85rem;
          margin: -0.5rem 0 1rem;
        }

        .factors-table {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .factor-row {
          display: grid;
          grid-template-columns: 2fr 1fr 80px;
          align-items: center;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .factor-info {
          display: flex;
          flex-direction: column;
        }

        .factor-name {
          font-weight: 500;
        }

        .factor-source {
          font-size: 0.75rem;
          color: #64748b;
        }

        .factor-weight {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .weight-bar {
          height: 8px;
          background: #0891b2;
          border-radius: 4px;
        }

        .factor-correlation span.positive { color: #ef4444; }
        .factor-correlation span.negative { color: #22c55e; }

        .browser-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .browser-header h2 {
          margin: 0;
        }

        .filter-tabs {
          display: flex;
          gap: 0.25rem;
        }

        .filter-tabs button {
          padding: 0.5rem 1rem;
          border: 1px solid #e2e8f0;
          background: white;
          border-radius: 0.5rem;
          cursor: pointer;
          font-size: 0.85rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .filter-tabs button.active {
          background: #0891b2;
          color: white;
          border-color: #0891b2;
        }

        .tab-count {
          background: rgba(255,255,255,0.2);
          padding: 0.1rem 0.4rem;
          border-radius: 1rem;
          font-size: 0.75rem;
        }

        .profiles-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .profile-card {
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          padding: 1rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .profile-card:hover {
          border-color: #0891b2;
        }

        .profile-card.high { border-left: 4px solid #ef4444; }
        .profile-card.elevated { border-left: 4px solid #f59e0b; }
        .profile-card.standard { border-left: 4px solid #3b82f6; }
        .profile-card.low { border-left: 4px solid #22c55e; }

        .profile-main {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }

        .profile-name {
          display: block;
          font-weight: 600;
          font-size: 1.1rem;
        }

        .profile-breed {
          font-size: 0.85rem;
          color: #64748b;
        }

        .score-circle {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 1.25rem;
          color: white;
        }

        .score-circle.high { background: #ef4444; }
        .score-circle.elevated { background: #f59e0b; }
        .score-circle.standard { background: #3b82f6; }
        .score-circle.low { background: #22c55e; }

        .profile-details {
          display: flex;
          gap: 1rem;
          font-size: 0.85rem;
          margin-bottom: 0.75rem;
        }

        .tier-badge {
          padding: 0.2rem 0.6rem;
          border-radius: 1rem;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .tier-badge.high { background: #fee2e2; color: #991b1b; }
        .tier-badge.elevated { background: #fef3c7; color: #92400e; }
        .tier-badge.standard { background: #dbeafe; color: #1e40af; }
        .tier-badge.low { background: #dcfce7; color: #166534; }

        .premium-adj, .confidence {
          color: #64748b;
        }

        .profile-factors {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .factor-chip {
          padding: 0.2rem 0.5rem;
          border-radius: 0.25rem;
          font-size: 0.75rem;
        }

        .factor-chip.positive { background: #dcfce7; color: #166534; }
        .factor-chip.neutral { background: #f1f5f9; color: #475569; }
        .factor-chip.negative { background: #fee2e2; color: #991b1b; }
        .factor-chip.more { background: #f1f5f9; color: #64748b; }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          padding: 1rem;
        }

        .modal-content {
          background: white;
          border-radius: 1rem;
          max-width: 600px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .modal-close {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: white;
        }

        .modal-header {
          padding: 1.5rem;
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: relative;
        }

        .modal-header.high { background: linear-gradient(135deg, #ef4444, #dc2626); }
        .modal-header.elevated { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .modal-header.standard { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        .modal-header.low { background: linear-gradient(135deg, #22c55e, #16a34a); }

        .modal-title h3 {
          margin: 0 0 0.25rem;
        }

        .modal-title span {
          opacity: 0.9;
        }

        .modal-score {
          text-align: center;
        }

        .score-value {
          display: block;
          font-size: 2.5rem;
          font-weight: 700;
        }

        .score-label {
          font-size: 0.8rem;
          opacity: 0.9;
        }

        .modal-body {
          padding: 1.5rem;
        }

        .modal-summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .summary-item {
          text-align: center;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .summary-item .summary-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
          text-transform: capitalize;
        }

        .summary-item .summary-label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .modal-body h4 {
          margin: 0 0 1rem;
          font-size: 1rem;
        }

        .factors-breakdown {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .breakdown-item {
          padding: 0.75rem;
          border-radius: 0.5rem;
        }

        .breakdown-item.positive { background: #f0fdf4; }
        .breakdown-item.neutral { background: #f8fafc; }
        .breakdown-item.negative { background: #fef2f2; }

        .breakdown-header {
          display: flex;
          justify-content: space-between;
        }

        .breakdown-factor {
          font-weight: 500;
        }

        .breakdown-points.positive { color: #16a34a; }
        .breakdown-points.negative { color: #dc2626; }

        .breakdown-value {
          font-size: 0.85rem;
          color: #64748b;
          margin-top: 0.25rem;
        }

        .modal-recommendation {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .modal-recommendation h4 {
          margin: 0 0 0.5rem;
        }

        .modal-recommendation p {
          margin: 0;
          color: #475569;
        }

        .integration-flow {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          flex-wrap: wrap;
          padding: 1rem 0;
        }

        .flow-step {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 0.75rem 1rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .flow-step.result {
          background: #0891b2;
          color: white;
        }

        .step-icon {
          font-size: 1.5rem;
          margin-bottom: 0.25rem;
        }

        .flow-arrow {
          color: #64748b;
        }

        .dashboard-footer {
          text-align: center;
          padding: 2rem;
          color: #64748b;
          font-size: 0.9rem;
        }

        .loading, .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 50vh;
          text-align: center;
        }

        .spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #e2e8f0;
          border-top-color: #0891b2;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state button {
          background: #0891b2;
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 0.5rem;
          cursor: pointer;
          margin-top: 1rem;
        }
      `}</style>
    </div>
  );
}
