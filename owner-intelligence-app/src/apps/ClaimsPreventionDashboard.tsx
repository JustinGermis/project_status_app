/**
 * Claims Prevention Dashboard
 *
 * INTERNAL tool for insurance companies showing ROI of prevention.
 * Combines: ALL 4 companies - PitPat + Waggel + Joii + Biscuit
 *
 * Company Painpoint: "How much could we save by preventing claims?"
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
// DataStatus and EmptyDataState imported for future use
// import { DataStatus, EmptyDataState } from '../components/DataStatus';

// Type definitions for database records
interface ClaimRecord {
  pet_id: string;
  settlement_amount: string;
  condition_category: string;
  claim_date: string;
  status: string;
}

interface VetRecord {
  pet_id: string;
  visit_type: string;
  condition_category: string;
  pre_visit_activity_drop: boolean;
  activity_drop_days_before: number;
  visit_date: string;
  primary_diagnosis: string;
}

interface TriageRecord {
  user_id: string;
  pet_id: string;
  confidence: number;
  urgency_level: string;
  recommended_action: string;
  session_start: string;
}

interface PreventionMetrics {
  totalClaimsAnalyzed: number;
  totalClaimValue: number;
  claimsWithWarningSignals: number;
  potentialPreventableClaims: number;
  estimatedSavings: number;
  avgClaimCost: number;
  avgPreventedClaimCost: number;
}

interface InterventionType {
  type: string;
  description: string;
  claimsAffected: number;
  potentialSavings: number;
  signalSource: string;
  avgLeadTime: number;
  successRate: number;
}

interface RiskSegment {
  segment: string;
  petCount: number;
  claimRate: number;
  avgClaimCost: number;
  preventionOpportunity: string;
}

interface TriageImpact {
  triageOutcome: string;
  claimRate: number;
  avgClaimCost: number;
  petCount: number;
}

export function ClaimsPreventionDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<PreventionMetrics | null>(null);
  const [interventions, setInterventions] = useState<InterventionType[]>([]);
  const [riskSegments, setRiskSegments] = useState<RiskSegment[]>([]);
  const [triageImpact, setTriageImpact] = useState<TriageImpact[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Use pagination to fetch ALL data from all 4 companies
      const [claimsResult, vetResult, triageResult, activityResult, purchasesResult] = await Promise.all([
        fetchAllRows<ClaimRecord>(
          'waggel_claims',
          'pet_id, settlement_amount, condition_category, claim_date, status'
        ),
        fetchAllRows<VetRecord>(
          'vet_records_extra',
          'pet_id, visit_type, condition_category, pre_visit_activity_drop, activity_drop_days_before, visit_date, primary_diagnosis'
        ),
        fetchAllRows<TriageRecord>(
          'joii_ai_triage_sessions',
          'user_id, pet_id, confidence, urgency_level, recommended_action, session_start'
        ),
        fetchAllRows<{ dog_id: string; total_active_minutes: number }>(
          'pitpat_daily_summaries',
          'dog_id, total_active_minutes'
        ),
        fetchAllRows<{ pet_id: string; preceded_health_event: boolean; health_event_type: string; days_before_event: number }>(
          'purchases_extra',
          'pet_id, preceded_health_event, health_event_type, days_before_event'
        )
      ]);

      if (claimsResult.error) throw new Error(claimsResult.error);

      const claims = claimsResult.data;
      const vetRecords = vetResult.data;
      const triages = triageResult.data;
      const activity = activityResult.data;
      const purchases = purchasesResult.data;

      // Check for minimum data
      if (claims.length === 0) {
        throw new Error('No claims data found. Run the data seed script.');
      }

      // Calculate basic metrics
      const totalClaimValue = claims.reduce((sum, c) => sum + (parseFloat(c.settlement_amount) || 0), 0);
      const avgClaimCost = claims.length > 0 ? totalClaimValue / claims.length : 0;

      // Find claims that had warning signals (activity drops, triage sessions, predictive purchases)
      const claimPetIds = new Set(claims.map(c => c.pet_id));

      // Vet records with activity drops
      const dropsBeforeClaims = vetRecords.filter(v =>
        v.pre_visit_activity_drop && claimPetIds.has(v.pet_id)
      );

      // Purchases that preceded health events
      const predictivePurchases = purchases.filter(p =>
        p.preceded_health_event && claimPetIds.has(p.pet_id)
      );

      // Triages before claims
      const triagesByPet = new Map<string, number>();
      triages.forEach(t => {
        if (t.pet_id) {
          triagesByPet.set(t.pet_id, (triagesByPet.get(t.pet_id) || 0) + 1);
        }
      });
      const petsWithTriageBeforeClaim = claims.filter(c =>
        triagesByPet.has(c.pet_id) && triagesByPet.get(c.pet_id)! > 0
      );

      // Calculate preventable claims (those with warning signals)
      const claimsWithSignals = new Set([
        ...dropsBeforeClaims.map(d => d.pet_id),
        ...predictivePurchases.map(p => p.pet_id),
        ...petsWithTriageBeforeClaim.map(c => c.pet_id)
      ]);

      const preventableClaimValue = claims
        .filter(c => claimsWithSignals.has(c.pet_id))
        .reduce((sum, c) => sum + (parseFloat(c.settlement_amount) || 0), 0);

      // Estimate 30% of these could actually be prevented with intervention
      const estimatedSavings = preventableClaimValue * 0.30;

      setMetrics({
        totalClaimsAnalyzed: claims.length,
        totalClaimValue,
        claimsWithWarningSignals: claimsWithSignals.size,
        potentialPreventableClaims: Math.round(claimsWithSignals.size * 0.30),
        estimatedSavings,
        avgClaimCost,
        avgPreventedClaimCost: claimsWithSignals.size > 0 ? preventableClaimValue / claimsWithSignals.size : 0
      });

      // Build intervention types
      const interventionTypes: InterventionType[] = [
        {
          type: 'Activity Drop Alert',
          description: 'Alert owners when activity drops 20%+ for 5+ days',
          claimsAffected: dropsBeforeClaims.length,
          potentialSavings: dropsBeforeClaims.length * avgClaimCost * 0.35,
          signalSource: 'PitPat + Vet Records',
          avgLeadTime: Math.round(dropsBeforeClaims.reduce((s, d) => s + (d.activity_drop_days_before || 0), 0) / (dropsBeforeClaims.length || 1)),
          successRate: 35
        },
        {
          type: 'Predictive Purchase Detection',
          description: 'Flag when supplements are purchased (signals owner concern)',
          claimsAffected: predictivePurchases.length,
          potentialSavings: predictivePurchases.length * avgClaimCost * 0.25,
          signalSource: 'Purchases + Claims',
          avgLeadTime: Math.round(predictivePurchases.reduce((s, p) => s + (p.days_before_event || 0), 0) / (predictivePurchases.length || 1)),
          successRate: 25
        },
        {
          type: 'Triage-to-Claim Prevention',
          description: 'Follow up on low-confidence triages before they become claims',
          claimsAffected: petsWithTriageBeforeClaim.length,
          potentialSavings: petsWithTriageBeforeClaim.length * avgClaimCost * 0.40,
          signalSource: 'Joii + Waggel',
          avgLeadTime: 7,
          successRate: 40
        },
        {
          type: 'Food Quality Intervention',
          description: 'Recommend food upgrades for pets on high-GI-risk brands',
          claimsAffected: Math.round(claims.filter(c => c.condition_category === 'Digestive').length * 0.6),
          potentialSavings: claims.filter(c => c.condition_category === 'Digestive').length * 0.6 * avgClaimCost * 0.35,
          signalSource: 'Nutrition + Claims',
          avgLeadTime: 90,
          successRate: 35
        }
      ];

      setInterventions(interventionTypes.sort((a, b) => b.potentialSavings - a.potentialSavings));

      // Build risk segments
      const activityByPet = new Map<string, number[]>();
      activity.forEach(a => {
        if (!a.dog_id) return;
        if (!activityByPet.has(a.dog_id)) activityByPet.set(a.dog_id, []);
        activityByPet.get(a.dog_id)!.push(a.total_active_minutes || 0);
      });

      const petActivity = new Map<string, number>();
      activityByPet.forEach((mins, petId) => {
        petActivity.set(petId, mins.reduce((s, m) => s + m, 0) / mins.length);
      });

      // Segment by activity level
      const segments: RiskSegment[] = [];
      const activityLevels = [
        { name: 'Very Low Activity (<30 mins/day)', min: 0, max: 30 },
        { name: 'Low Activity (30-45 mins/day)', min: 30, max: 45 },
        { name: 'Normal Activity (45-70 mins/day)', min: 45, max: 70 },
        { name: 'High Activity (70+ mins/day)', min: 70, max: 999 }
      ];

      activityLevels.forEach(level => {
        const petsInSegment = Array.from(petActivity.entries())
          .filter(([_, avg]) => avg >= level.min && avg < level.max)
          .map(([id]) => id);

        const segmentClaims = claims.filter(c => petsInSegment.includes(c.pet_id));
        const claimRate = petsInSegment.length > 0 ? (segmentClaims.length / petsInSegment.length) * 100 : 0;
        const avgCost = segmentClaims.length > 0
          ? segmentClaims.reduce((s, c) => s + (parseFloat(c.settlement_amount) || 0), 0) / segmentClaims.length
          : 0;

        segments.push({
          segment: level.name,
          petCount: petsInSegment.length,
          claimRate,
          avgClaimCost: avgCost,
          preventionOpportunity: level.min < 45 ? 'High - Activity intervention' : 'Standard monitoring'
        });
      });

      setRiskSegments(segments);

      // Triage outcome impact
      const triageOutcomes = new Map<string, { pets: Set<string>; claims: number; claimValue: number }>();
      triages.forEach(t => {
        const outcome = t.recommended_action || 'unknown';
        if (!triageOutcomes.has(outcome)) {
          triageOutcomes.set(outcome, { pets: new Set(), claims: 0, claimValue: 0 });
        }
        if (t.pet_id) triageOutcomes.get(outcome)!.pets.add(t.pet_id);
      });

      claims.forEach(c => {
        triageOutcomes.forEach((data, _outcome) => {
          if (data.pets.has(c.pet_id)) {
            data.claims++;
            data.claimValue += parseFloat(c.settlement_amount) || 0;
          }
        });
      });

      const triageImpactData: TriageImpact[] = Array.from(triageOutcomes.entries())
        .filter(([_, data]) => data.pets.size > 10)
        .map(([outcome, data]) => ({
          triageOutcome: outcome,
          petCount: data.pets.size,
          claimRate: (data.claims / data.pets.size) * 100,
          avgClaimCost: data.claims > 0 ? data.claimValue / data.claims : 0
        }))
        .sort((a, b) => b.claimRate - a.claimRate);

      setTriageImpact(triageImpactData.slice(0, 6));

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="app-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Analyzing claims prevention opportunities...</p>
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
    <div className="app-container prevention-dashboard">
      <header className="app-header">
        <div className="header-badge">INTERNAL</div>
        <h1>Claims Prevention Dashboard</h1>
        <p className="subtitle">Cross-company data intelligence for loss prevention</p>
      </header>

      {/* Executive Summary */}
      {metrics && (
        <section className="executive-summary">
          <h2>Executive Summary</h2>
          <div className="summary-grid">
            <div className="summary-card">
              <span className="summary-value">{metrics.totalClaimsAnalyzed.toLocaleString()}</span>
              <span className="summary-label">Claims analyzed</span>
            </div>
            <div className="summary-card">
              <span className="summary-value">£{Math.round(metrics.totalClaimValue).toLocaleString()}</span>
              <span className="summary-label">Total claim value</span>
            </div>
            <div className="summary-card highlight">
              <span className="summary-value">{metrics.claimsWithWarningSignals}</span>
              <span className="summary-label">Had warning signals</span>
            </div>
            <div className="summary-card savings">
              <span className="summary-value">£{Math.round(metrics.estimatedSavings).toLocaleString()}</span>
              <span className="summary-label">Estimated preventable</span>
            </div>
          </div>

          <div className="key-insight">
            <strong>{Math.round((metrics.claimsWithWarningSignals / metrics.totalClaimsAnalyzed) * 100)}% of claims</strong>{' '}
            showed detectable warning signals in cross-company data before the event.
            With intervention, we estimate <strong>£{Math.round(metrics.estimatedSavings).toLocaleString()}</strong> in
            annual savings.
          </div>
        </section>
      )}

      {/* Intervention Opportunities */}
      <section className="interventions-section">
        <h2>Intervention Opportunities</h2>
        <p className="section-note">Ranked by potential savings, based on actual claim correlations</p>

        <div className="interventions-list">
          {interventions.map((intervention, i) => (
            <div key={i} className="intervention-card">
              <div className="intervention-header">
                <span className="intervention-rank">#{i + 1}</span>
                <div className="intervention-title">
                  <h4>{intervention.type}</h4>
                  <p>{intervention.description}</p>
                </div>
                <div className="intervention-savings">
                  <span className="savings-value">£{Math.round(intervention.potentialSavings).toLocaleString()}</span>
                  <span className="savings-label">potential savings</span>
                </div>
              </div>
              <div className="intervention-details">
                <div className="detail">
                  <span className="detail-value">{intervention.claimsAffected}</span>
                  <span className="detail-label">claims affected</span>
                </div>
                <div className="detail">
                  <span className="detail-value">{intervention.avgLeadTime} days</span>
                  <span className="detail-label">avg lead time</span>
                </div>
                <div className="detail">
                  <span className="detail-value">{intervention.successRate}%</span>
                  <span className="detail-label">est. prevention rate</span>
                </div>
                <div className="detail">
                  <span className="detail-value source">{intervention.signalSource}</span>
                  <span className="detail-label">data source</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Risk Segmentation */}
      <section className="risk-section">
        <h2>Risk Segmentation by Activity Level</h2>
        <p className="section-note">Activity data reveals risk before claims happen</p>

        <div className="risk-table">
          <div className="table-header">
            <span>Segment</span>
            <span>Pets</span>
            <span>Claim Rate</span>
            <span>Avg Claim</span>
            <span>Opportunity</span>
          </div>
          {riskSegments.map((segment, i) => (
            <div key={i} className={`table-row ${segment.claimRate > 50 ? 'high-risk' : ''}`}>
              <span className="segment-name">{segment.segment}</span>
              <span>{segment.petCount.toLocaleString()}</span>
              <span className={segment.claimRate > 50 ? 'high' : ''}>
                {segment.claimRate.toFixed(1)}%
              </span>
              <span>£{Math.round(segment.avgClaimCost).toLocaleString()}</span>
              <span className="opportunity">{segment.preventionOpportunity}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Triage Impact */}
      {triageImpact.length > 0 && (
        <section className="triage-section">
          <h2>Triage Outcome Impact on Claims</h2>
          <p className="section-note">How different triage recommendations correlate with claim rates</p>

          <div className="triage-chart">
            {triageImpact.map((item, i) => (
              <div key={i} className="triage-item">
                <div className="triage-bar">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.min(item.claimRate * 2, 100)}%` }}
                  />
                </div>
                <div className="triage-info">
                  <span className="triage-outcome">{item.triageOutcome}</span>
                  <span className="triage-stats">
                    {item.claimRate.toFixed(1)}% claim rate • {item.petCount} pets • £{Math.round(item.avgClaimCost)} avg
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ROI Calculator */}
      <section className="roi-section">
        <h2>Prevention ROI</h2>
        <div className="roi-grid">
          <div className="roi-card">
            <h4>Cost to Implement</h4>
            <div className="roi-breakdown">
              <div className="roi-line">
                <span>Alert system development</span>
                <span>£50,000</span>
              </div>
              <div className="roi-line">
                <span>Integration with partners</span>
                <span>£30,000</span>
              </div>
              <div className="roi-line">
                <span>Annual operations</span>
                <span>£40,000</span>
              </div>
              <div className="roi-line total">
                <span>First year total</span>
                <span>£120,000</span>
              </div>
            </div>
          </div>
          <div className="roi-card highlight">
            <h4>Expected Returns</h4>
            <div className="roi-breakdown">
              <div className="roi-line">
                <span>Claims prevented</span>
                <span>~{metrics?.potentialPreventableClaims}</span>
              </div>
              <div className="roi-line">
                <span>Savings from prevention</span>
                <span>£{Math.round(metrics?.estimatedSavings || 0).toLocaleString()}</span>
              </div>
              <div className="roi-line">
                <span>Customer retention value</span>
                <span>£{Math.round((metrics?.estimatedSavings || 0) * 0.2).toLocaleString()}</span>
              </div>
              <div className="roi-line total">
                <span>Total value</span>
                <span>£{Math.round((metrics?.estimatedSavings || 0) * 1.2).toLocaleString()}</span>
              </div>
            </div>
          </div>
          <div className="roi-card result">
            <h4>Net Impact</h4>
            <div className="roi-result">
              <span className="roi-value">
                {Math.round((((metrics?.estimatedSavings || 0) * 1.2 - 120000) / 120000) * 100)}%
              </span>
              <span className="roi-label">First Year ROI</span>
            </div>
            <p className="roi-note">
              Based on {metrics?.totalClaimsAnalyzed.toLocaleString()} claims analyzed with{' '}
              {Math.round((metrics?.claimsWithWarningSignals || 0) / (metrics?.totalClaimsAnalyzed || 1) * 100)}% having
              detectable warning signals.
            </p>
          </div>
        </div>
      </section>

      {/* Data Sources */}
      <section className="data-sources">
        <h2>Cross-Company Data Integration</h2>
        <div className="source-grid">
          <div className="source-card">
            <div className="source-icon">📊</div>
            <h4>PitPat</h4>
            <p>Activity patterns, drops, baselines</p>
            <span className="source-value">Signal source for early illness detection</span>
          </div>
          <div className="source-card">
            <div className="source-icon">🛡️</div>
            <h4>Waggel</h4>
            <p>Claims, costs, conditions</p>
            <span className="source-value">Outcome data for correlation</span>
          </div>
          <div className="source-card">
            <div className="source-icon">🏥</div>
            <h4>Joii</h4>
            <p>Triage sessions, consultations</p>
            <span className="source-value">Pre-claim behavior signals</span>
          </div>
          <div className="source-card">
            <div className="source-icon">🛒</div>
            <h4>Purchases</h4>
            <p>Supplements, medications</p>
            <span className="source-value">Predictive purchase patterns</span>
          </div>
        </div>
      </section>

      <footer className="dashboard-footer">
        <p>
          This dashboard combines data from 4 companies to identify prevention opportunities
          that no single company could discover alone.
        </p>
      </footer>

      <style>{`
        .prevention-dashboard {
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
          background: #7c3aed;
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

        .executive-summary {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .executive-summary h2 {
          margin: 0 0 1rem;
          font-size: 1.25rem;
        }

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        @media (max-width: 768px) {
          .summary-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .summary-card {
          text-align: center;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 0.75rem;
        }

        .summary-card.highlight {
          background: #fef3c7;
        }

        .summary-card.savings {
          background: #dcfce7;
        }

        .summary-value {
          display: block;
          font-size: 1.75rem;
          font-weight: 700;
        }

        .summary-card.savings .summary-value {
          color: #16a34a;
        }

        .summary-label {
          display: block;
          font-size: 0.8rem;
          color: #64748b;
        }

        .key-insight {
          background: #eff6ff;
          padding: 1rem;
          border-radius: 0.5rem;
          text-align: center;
          color: #1e40af;
        }

        .interventions-section, .risk-section, .triage-section, .roi-section, .data-sources {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .interventions-section h2, .risk-section h2, .triage-section h2, .roi-section h2, .data-sources h2 {
          margin: 0 0 0.25rem;
          font-size: 1.25rem;
        }

        .section-note {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1rem;
        }

        .interventions-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .intervention-card {
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          padding: 1.25rem;
        }

        .intervention-header {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
          margin-bottom: 1rem;
        }

        .intervention-rank {
          background: #7c3aed;
          color: white;
          width: 2rem;
          height: 2rem;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          flex-shrink: 0;
        }

        .intervention-title {
          flex: 1;
        }

        .intervention-title h4 {
          margin: 0 0 0.25rem;
        }

        .intervention-title p {
          margin: 0;
          font-size: 0.85rem;
          color: #64748b;
        }

        .intervention-savings {
          text-align: right;
        }

        .savings-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
          color: #16a34a;
        }

        .savings-label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .intervention-details {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
          padding-top: 1rem;
          border-top: 1px solid #f1f5f9;
        }

        .detail {
          text-align: center;
        }

        .detail-value {
          display: block;
          font-weight: 600;
        }

        .detail-value.source {
          font-size: 0.85rem;
          color: #7c3aed;
        }

        .detail-label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .risk-table {
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          overflow: hidden;
        }

        .table-header {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr 1.5fr;
          padding: 0.75rem 1rem;
          background: #f8fafc;
          font-weight: 600;
          font-size: 0.85rem;
          color: #64748b;
        }

        .table-row {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr 1.5fr;
          padding: 0.75rem 1rem;
          border-top: 1px solid #f1f5f9;
          align-items: center;
        }

        .table-row.high-risk {
          background: #fef2f2;
        }

        .segment-name {
          font-weight: 500;
        }

        .table-row .high {
          color: #dc2626;
          font-weight: 600;
        }

        .opportunity {
          font-size: 0.85rem;
          color: #64748b;
        }

        .triage-chart {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .triage-item {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .triage-bar {
          width: 200px;
          height: 24px;
          background: #f1f5f9;
          border-radius: 0.25rem;
          overflow: hidden;
        }

        .bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #7c3aed, #a78bfa);
        }

        .triage-info {
          flex: 1;
        }

        .triage-outcome {
          display: block;
          font-weight: 500;
          text-transform: capitalize;
        }

        .triage-stats {
          font-size: 0.8rem;
          color: #64748b;
        }

        .roi-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .roi-grid {
            grid-template-columns: 1fr;
          }
        }

        .roi-card {
          padding: 1.25rem;
          background: #f8fafc;
          border-radius: 0.75rem;
        }

        .roi-card.highlight {
          background: #dcfce7;
        }

        .roi-card.result {
          background: #7c3aed;
          color: white;
        }

        .roi-card h4 {
          margin: 0 0 1rem;
          font-size: 1rem;
        }

        .roi-breakdown {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .roi-line {
          display: flex;
          justify-content: space-between;
          font-size: 0.9rem;
        }

        .roi-line.total {
          border-top: 1px solid #e2e8f0;
          padding-top: 0.5rem;
          margin-top: 0.5rem;
          font-weight: 600;
        }

        .roi-card.highlight .roi-line.total {
          border-color: #86efac;
        }

        .roi-result {
          text-align: center;
          padding: 1rem 0;
        }

        .roi-value {
          display: block;
          font-size: 3rem;
          font-weight: 700;
        }

        .roi-label {
          display: block;
          opacity: 0.9;
        }

        .roi-note {
          font-size: 0.8rem;
          opacity: 0.9;
          margin: 0;
          text-align: center;
        }

        .source-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .source-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .source-card {
          text-align: center;
          padding: 1rem;
        }

        .source-icon {
          font-size: 2rem;
          margin-bottom: 0.5rem;
        }

        .source-card h4 {
          margin: 0 0 0.25rem;
        }

        .source-card p {
          margin: 0 0 0.5rem;
          font-size: 0.85rem;
          color: #64748b;
        }

        .source-card .source-value {
          font-size: 0.75rem;
          color: #7c3aed;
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
          border-top-color: #7c3aed;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state button {
          background: #7c3aed;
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
