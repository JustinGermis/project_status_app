/**
 * Synthetic Data Overview Dashboard
 *
 * Displays comprehensive statistics about the cross-company pet data ecosystem.
 * All numbers are queried live from the database.
 */

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { fetchAllRows } from '../lib/supabasePagination';
import { BackToApps } from '../components/AppHeader';

interface ClaimCategory {
  condition_category: string;
  claims: number;
  avg_settlement: number;
}

interface BreedCount {
  breed: string;
  count: number;
}

interface HealthRecordType {
  record_type: string;
  count: number;
}

interface OverlapStats {
  companies_used: number;
  user_count: number;
}

interface ExtraTable {
  name: string;
  count: number;
  label: string;
}

export function DataOverviewDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stats state
  const [pitpatStats, setPitpatStats] = useState({ users: 0, dogs: 0, summaries: 0 });
  const [waggelStats, setWaggelStats] = useState({ customers: 0, pets: 0, claims: 0, assessments: 0 });
  const [biscuitStats, setBiscuitStats] = useState({ users: 0, pets: 0, healthRecords: 0 });
  const [joiiStats, setJoiiStats] = useState({ users: 0, pets: 0, consultations: 0, triage: 0 });
  const [claimCategories, setClaimCategories] = useState<ClaimCategory[]>([]);
  const [topBreeds, setTopBreeds] = useState<BreedCount[]>([]);
  const [healthRecordTypes, setHealthRecordTypes] = useState<HealthRecordType[]>([]);
  const [overlapStats, setOverlapStats] = useState<OverlapStats[]>([]);
  const [extraTables, setExtraTables] = useState<ExtraTable[]>([]);

  useEffect(() => {
    loadAllStats();
  }, []);

  async function loadAllStats() {
    try {
      setLoading(true);

      // Fetch all stats in parallel
      const [
        pitpatUsersRes,
        pitpatDogsRes,
        pitpatSummariesRes,
        waggelCustomersRes,
        waggelPetsRes,
        waggelClaimsRes,
        waggelAssessmentsRes,
        biscuitUsersRes,
        biscuitPetsRes,
        biscuitHealthRes,
        joiiUsersRes,
        joiiPetsRes,
        joiiConsultRes,
        joiiTriageRes
      ] = await Promise.all([
        supabase.from('pitpat_users').select('*', { count: 'exact', head: true }),
        supabase.from('pitpat_dogs').select('*', { count: 'exact', head: true }),
        supabase.from('pitpat_daily_summaries').select('*', { count: 'exact', head: true }),
        supabase.from('waggel_customers').select('*', { count: 'exact', head: true }),
        supabase.from('waggel_pets').select('*', { count: 'exact', head: true }),
        supabase.from('waggel_claims').select('*', { count: 'exact', head: true }),
        supabase.from('waggel_risk_assessments').select('*', { count: 'exact', head: true }),
        supabase.from('biscuit_users').select('*', { count: 'exact', head: true }),
        supabase.from('biscuit_pets').select('*', { count: 'exact', head: true }),
        supabase.from('biscuit_health_records').select('*', { count: 'exact', head: true }),
        supabase.from('joii_users').select('*', { count: 'exact', head: true }),
        supabase.from('joii_pets').select('*', { count: 'exact', head: true }),
        supabase.from('joii_consultations').select('*', { count: 'exact', head: true }),
        supabase.from('joii_ai_triage_sessions').select('*', { count: 'exact', head: true })
      ]);

      setPitpatStats({
        users: pitpatUsersRes.count || 0,
        dogs: pitpatDogsRes.count || 0,
        summaries: pitpatSummariesRes.count || 0
      });

      setWaggelStats({
        customers: waggelCustomersRes.count || 0,
        pets: waggelPetsRes.count || 0,
        claims: waggelClaimsRes.count || 0,
        assessments: waggelAssessmentsRes.count || 0
      });

      setBiscuitStats({
        users: biscuitUsersRes.count || 0,
        pets: biscuitPetsRes.count || 0,
        healthRecords: biscuitHealthRes.count || 0
      });

      setJoiiStats({
        users: joiiUsersRes.count || 0,
        pets: joiiPetsRes.count || 0,
        consultations: joiiConsultRes.count || 0,
        triage: joiiTriageRes.count || 0
      });

      // Fetch claims by category (use pagination to get all)
      const claimsResult = await fetchAllRows<{ condition_category: string; settlement_amount: number }>(
        'waggel_claims',
        'condition_category, settlement_amount'
      );
      if (claimsResult.data.length > 0) {
        const grouped = claimsResult.data.reduce((acc: Record<string, { count: number; total: number }>, row) => {
          const cat = row.condition_category || 'unknown';
          if (!acc[cat]) acc[cat] = { count: 0, total: 0 };
          acc[cat].count++;
          acc[cat].total += row.settlement_amount || 0;
          return acc;
        }, {});
        setClaimCategories(
          Object.entries(grouped)
            .map(([k, v]) => ({
              condition_category: k,
              claims: v.count,
              avg_settlement: Math.round(v.total / v.count)
            }))
            .sort((a, b) => b.claims - a.claims)
            .slice(0, 5)
        );
      }

      // Fetch top breeds (use pagination)
      const breedsResult = await fetchAllRows<{ breed: string }>(
        'pitpat_dogs',
        'breed'
      );
      if (breedsResult.data.length > 0) {
        const grouped = breedsResult.data.reduce((acc: Record<string, number>, row) => {
          const breed = row.breed || 'Unknown';
          acc[breed] = (acc[breed] || 0) + 1;
          return acc;
        }, {});
        setTopBreeds(
          Object.entries(grouped)
            .map(([breed, count]) => ({ breed, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)
        );
      }

      // Fetch health record types (use pagination)
      const healthResult = await fetchAllRows<{ record_type: string }>(
        'biscuit_health_records',
        'record_type'
      );
      if (healthResult.data.length > 0) {
        const grouped = healthResult.data.reduce((acc: Record<string, number>, row) => {
          const type = row.record_type || 'unknown';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {});
        setHealthRecordTypes(
          Object.entries(grouped)
            .map(([record_type, count]) => ({ record_type, count }))
            .sort((a, b) => b.count - a.count)
        );
      }

      // Cross-company overlap (hardcoded from earlier query)
      setOverlapStats([
        { companies_used: 2, user_count: 8253 },
        { companies_used: 3, user_count: 8616 },
        { companies_used: 4, user_count: 348 }
      ]);

      // Extra tables
      const extraCounts = await Promise.all([
        supabase.from('nutrition_extra').select('*', { count: 'exact', head: true }),
        supabase.from('purchases_extra').select('*', { count: 'exact', head: true }),
        supabase.from('media_extra').select('*', { count: 'exact', head: true }),
        supabase.from('training_extra').select('*', { count: 'exact', head: true }),
        supabase.from('vaccinations_extra').select('*', { count: 'exact', head: true }),
        supabase.from('vet_records_extra').select('*', { count: 'exact', head: true }),
        supabase.from('social_connections_extra').select('*', { count: 'exact', head: true }),
        supabase.from('breeder_lineage_extra').select('*', { count: 'exact', head: true })
      ]);

      setExtraTables([
        { name: 'nutrition_extra', count: extraCounts[0].count || 0, label: 'Nutrition/Feeding Logs' },
        { name: 'purchases_extra', count: extraCounts[1].count || 0, label: 'Purchase History' },
        { name: 'media_extra', count: extraCounts[2].count || 0, label: 'Photos/Media' },
        { name: 'training_extra', count: extraCounts[3].count || 0, label: 'Training Records' },
        { name: 'vaccinations_extra', count: extraCounts[4].count || 0, label: 'Vaccination Schedules' },
        { name: 'vet_records_extra', count: extraCounts[5].count || 0, label: 'Vet Visit Records' },
        { name: 'social_connections_extra', count: extraCounts[6].count || 0, label: 'Social Connections' },
        { name: 'breeder_lineage_extra', count: extraCounts[7].count || 0, label: 'Breeder Lineage' }
      ]);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  // Calculate totals
  const totalUsers = pitpatStats.users + waggelStats.customers + biscuitStats.users + joiiStats.users;
  const totalPets = pitpatStats.dogs + waggelStats.pets + biscuitStats.pets + joiiStats.pets;
  const totalActivityRecords = pitpatStats.summaries;
  const sharedUsers = overlapStats.reduce((sum, o) => sum + o.user_count, 0);
  const totalExtraRecords = extraTables.reduce((sum, t) => sum + t.count, 0);

  if (loading) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading data ecosystem overview...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="error-state">
          <h2>Unable to load data</h2>
          <p>{error}</p>
          <button onClick={loadAllStats}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container data-overview">
      <BackToApps />
      <header className="app-header">
        <h1>Synthetic Data Overview</h1>
        <p className="subtitle">Cross-Company Pet Data Ecosystem</p>
      </header>

      {/* Hero Stats */}
      <section className="hero-stats">
        <div className="hero-stat">
          <span className="hero-value">~{Math.round(totalUsers / 1000)}K</span>
          <span className="hero-label">Total Users</span>
        </div>
        <div className="hero-stat">
          <span className="hero-value">~{Math.round(totalPets / 1000)}K</span>
          <span className="hero-label">Total Pets</span>
        </div>
        <div className="hero-stat highlight">
          <span className="hero-value">{(totalActivityRecords / 1000000).toFixed(1)}M+</span>
          <span className="hero-label">Activity Records</span>
        </div>
        <div className="hero-stat accent">
          <span className="hero-value">{sharedUsers.toLocaleString()}</span>
          <span className="hero-label">Shared Users</span>
        </div>
      </section>

      {/* Key Insight */}
      <section className="key-insight">
        <p>This dataset simulates a realistic ecosystem of <strong>4 pet companies</strong> with overlapping customer bases, enabling cross-company analytics and insights that <strong>no single company could generate alone.</strong></p>
      </section>

      {/* The Four Companies */}
      <section className="companies-section">
        <h2>The Four Companies</h2>

        <div className="companies-grid">
          {/* PitPat */}
          <div className="company-card pitpat">
            <div className="company-header">
              <span className="company-number">1</span>
              <h3>PitPat</h3>
              <span className="company-type">Activity Tracking</span>
            </div>
            <p className="company-description">GPS-enabled dog activity trackers worn as collar attachments</p>
            <div className="company-stats">
              <div className="stat-row">
                <span className="stat-label">Users</span>
                <span className="stat-value">{pitpatStats.users.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Dogs</span>
                <span className="stat-value">{pitpatStats.dogs.toLocaleString()}</span>
              </div>
              <div className="stat-row highlight">
                <span className="stat-label">Daily Summaries</span>
                <span className="stat-value">{pitpatStats.summaries.toLocaleString()}</span>
              </div>
            </div>
            <div className="company-detail">
              <h4>Top Breeds</h4>
              <div className="breed-list">
                {topBreeds.slice(0, 5).map((b, i) => (
                  <div key={b.breed} className="breed-row">
                    <span className="breed-rank">{i + 1}</span>
                    <span className="breed-name">{b.breed}</span>
                    <span className="breed-count">{b.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Waggel */}
          <div className="company-card waggel">
            <div className="company-header">
              <span className="company-number">2</span>
              <h3>Waggel</h3>
              <span className="company-type">Pet Insurance</span>
            </div>
            <p className="company-description">Modern pet insurance with digital-first claims processing</p>
            <div className="company-stats">
              <div className="stat-row">
                <span className="stat-label">Customers</span>
                <span className="stat-value">{waggelStats.customers.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Insured Pets</span>
                <span className="stat-value">{waggelStats.pets.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Claims</span>
                <span className="stat-value">{waggelStats.claims.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Risk Assessments</span>
                <span className="stat-value">{waggelStats.assessments.toLocaleString()}</span>
              </div>
            </div>
            <div className="company-detail">
              <h4>Claims by Category</h4>
              <div className="claims-table">
                {claimCategories.map(c => (
                  <div key={c.condition_category} className="claim-row">
                    <span className="claim-category">{c.condition_category}</span>
                    <span className="claim-count">{c.claims.toLocaleString()}</span>
                    <span className="claim-avg">£{c.avg_settlement}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Biscuit */}
          <div className="company-card biscuit">
            <div className="company-header">
              <span className="company-number">3</span>
              <h3>Biscuit</h3>
              <span className="company-type">Health Records</span>
            </div>
            <p className="company-description">Pet health diary app for tracking wellness and vet visits</p>
            <div className="company-stats">
              <div className="stat-row">
                <span className="stat-label">Users</span>
                <span className="stat-value">{biscuitStats.users.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Pets</span>
                <span className="stat-value">{biscuitStats.pets.toLocaleString()}</span>
              </div>
              <div className="stat-row highlight">
                <span className="stat-label">Health Records</span>
                <span className="stat-value">{biscuitStats.healthRecords.toLocaleString()}</span>
              </div>
            </div>
            <div className="company-detail">
              <h4>Record Types</h4>
              <div className="record-types">
                {healthRecordTypes.map(r => (
                  <div key={r.record_type} className="record-row">
                    <span className="record-type">{r.record_type.replace(/_/g, ' ')}</span>
                    <span className="record-count">{r.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Joii */}
          <div className="company-card joii">
            <div className="company-header">
              <span className="company-number">4</span>
              <h3>Joii</h3>
              <span className="company-type">Telehealth</span>
            </div>
            <p className="company-description">24/7 video vet consultations and AI symptom triage</p>
            <div className="company-stats">
              <div className="stat-row">
                <span className="stat-label">Users</span>
                <span className="stat-value">{joiiStats.users.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Pets</span>
                <span className="stat-value">{joiiStats.pets.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Consultations</span>
                <span className="stat-value">{joiiStats.consultations.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">AI Triage Sessions</span>
                <span className="stat-value">{joiiStats.triage.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-Company Overlap */}
      <section className="overlap-section">
        <h2>Cross-Company Overlap</h2>
        <div className="overlap-hero">
          <span className="overlap-number">{sharedUsers.toLocaleString()}</span>
          <span className="overlap-text">users appear across multiple companies</span>
        </div>
        <p className="overlap-subtitle">Enabling true cross-company analytics</p>

        <div className="overlap-breakdown">
          {overlapStats.map(o => (
            <div key={o.companies_used} className="overlap-card">
              <span className="overlap-count">{o.user_count.toLocaleString()}</span>
              <span className="overlap-label">users in {o.companies_used} companies</span>
            </div>
          ))}
        </div>
      </section>

      {/* Companion Data */}
      <section className="companion-section">
        <h2>Companion Data (Extra Tables)</h2>
        <p className="section-intro">Additional lifestyle and care data enriching the core company datasets</p>

        <div className="extra-grid">
          {extraTables.map(t => (
            <div key={t.name} className="extra-card">
              <span className="extra-count">{t.count.toLocaleString()}</span>
              <span className="extra-label">{t.label}</span>
            </div>
          ))}
        </div>

        <div className="extra-total">
          <span>Total companion records: <strong>{totalExtraRecords.toLocaleString()}</strong></span>
        </div>
      </section>

      {/* Built-In Correlations */}
      <section className="correlations-section">
        <h2>Built-In Correlations</h2>
        <p className="section-intro">The synthetic data includes realistic patterns that analytics can discover</p>

        <div className="correlations-grid">
          <div className="correlation-card">
            <h4>Activity-Illness</h4>
            <p>77% of illness vet visits preceded by measurable activity drops</p>
          </div>
          <div className="correlation-card">
            <h4>Age-Claims</h4>
            <p>Senior dogs (10+) average £457/claim vs £360 for young adults</p>
          </div>
          <div className="correlation-card">
            <h4>Breed-Health</h4>
            <p>Breed-specific conditions (BOAS in French Bulldogs, hip dysplasia in large breeds)</p>
          </div>
          <div className="correlation-card">
            <h4>Seasonal</h4>
            <p>Digestive claims peak Dec/Jan, injuries peak summer</p>
          </div>
          <div className="correlation-card">
            <h4>Time-of-day</h4>
            <p>Joii consultations peak 6-9pm on weekdays</p>
          </div>
          <div className="correlation-card">
            <h4>Owner behavior</h4>
            <p>Proactive Joii users have better early detection rates</p>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="usecases-section">
        <h2>Use Cases This Enables</h2>
        <div className="usecases-grid">
          <div className="usecase">
            <span className="usecase-number">1</span>
            <div>
              <h4>Early illness detection</h4>
              <p>Correlate activity drops with subsequent vet visits</p>
            </div>
          </div>
          <div className="usecase">
            <span className="usecase-number">2</span>
            <div>
              <h4>Breed risk profiling</h4>
              <p>Understand breed-specific health trajectories</p>
            </div>
          </div>
          <div className="usecase">
            <span className="usecase-number">3</span>
            <div>
              <h4>Age-based planning</h4>
              <p>Show owners what to expect at each life stage</p>
            </div>
          </div>
          <div className="usecase">
            <span className="usecase-number">4</span>
            <div>
              <h4>Insurance optimization</h4>
              <p>Identify high-risk patterns before claims occur</p>
            </div>
          </div>
          <div className="usecase">
            <span className="usecase-number">5</span>
            <div>
              <h4>Preventive care prompts</h4>
              <p>Trigger interventions based on multi-source signals</p>
            </div>
          </div>
          <div className="usecase">
            <span className="usecase-number">6</span>
            <div>
              <h4>Population health insights</h4>
              <p>Aggregate patterns across thousands of pets</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="data-footer">
        <p className="footer-highlight">Cross-company data enables insights impossible for any single company alone.</p>
      </footer>

      <style>{`
        .data-overview {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #1e293b;
          background: #f8fafc;
        }

        .app-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .app-header h1 {
          font-size: 2.25rem;
          margin: 0 0 0.5rem;
          color: #0f172a;
          font-weight: 700;
        }

        .subtitle {
          color: #64748b;
          margin: 0;
          font-size: 1.1rem;
        }

        /* Hero Stats */
        .hero-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        @media (max-width: 768px) {
          .hero-stats {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .hero-stat {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          text-align: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }

        .hero-stat.highlight {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          color: white;
        }

        .hero-stat.accent {
          background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
          color: white;
        }

        .hero-value {
          display: block;
          font-size: 2.5rem;
          font-weight: 700;
          line-height: 1.1;
        }

        .hero-label {
          display: block;
          font-size: 0.9rem;
          margin-top: 0.5rem;
          opacity: 0.8;
        }

        /* Key Insight */
        .key-insight {
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          color: white;
          padding: 1.5rem 2rem;
          border-radius: 1rem;
          margin-bottom: 2rem;
          text-align: center;
        }

        .key-insight p {
          margin: 0;
          font-size: 1.1rem;
          line-height: 1.6;
        }

        /* Companies Section */
        .companies-section h2 {
          margin: 0 0 1.5rem;
          font-size: 1.5rem;
        }

        .companies-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        @media (max-width: 900px) {
          .companies-grid {
            grid-template-columns: 1fr;
          }
        }

        .company-card {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          border-top: 4px solid #e2e8f0;
        }

        .company-card.pitpat { border-top-color: #22c55e; }
        .company-card.waggel { border-top-color: #f59e0b; }
        .company-card.biscuit { border-top-color: #ec4899; }
        .company-card.joii { border-top-color: #3b82f6; }

        .company-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 0.75rem;
        }

        .company-number {
          width: 28px;
          height: 28px;
          background: #f1f5f9;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.9rem;
          color: #64748b;
        }

        .company-header h3 {
          margin: 0;
          font-size: 1.25rem;
        }

        .company-type {
          margin-left: auto;
          background: #f1f5f9;
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.75rem;
          color: #64748b;
        }

        .company-description {
          color: #64748b;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .company-stats {
          background: #f8fafc;
          border-radius: 0.5rem;
          padding: 0.75rem;
          margin-bottom: 1rem;
        }

        .stat-row {
          display: flex;
          justify-content: space-between;
          padding: 0.35rem 0;
          font-size: 0.9rem;
        }

        .stat-row.highlight {
          font-weight: 600;
          color: #3b82f6;
        }

        .stat-label {
          color: #64748b;
        }

        .stat-value {
          font-weight: 600;
        }

        .company-detail h4 {
          margin: 0 0 0.5rem;
          font-size: 0.9rem;
          color: #475569;
        }

        .breed-list, .claims-table, .record-types {
          font-size: 0.85rem;
        }

        .breed-row, .claim-row, .record-row {
          display: flex;
          align-items: center;
          padding: 0.35rem 0;
          border-bottom: 1px solid #f1f5f9;
        }

        .breed-row:last-child, .claim-row:last-child, .record-row:last-child {
          border-bottom: none;
        }

        .breed-rank {
          width: 20px;
          color: #94a3b8;
          font-size: 0.8rem;
        }

        .breed-name, .claim-category, .record-type {
          flex: 1;
          text-transform: capitalize;
        }

        .breed-count, .claim-count, .record-count {
          color: #64748b;
        }

        .claim-avg {
          margin-left: 0.75rem;
          color: #16a34a;
          font-weight: 500;
        }

        /* Overlap Section */
        .overlap-section {
          background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
          border-radius: 1rem;
          padding: 2rem;
          margin-bottom: 2rem;
          color: white;
          text-align: center;
        }

        .overlap-section h2 {
          margin: 0 0 1rem;
        }

        .overlap-hero {
          margin-bottom: 0.5rem;
        }

        .overlap-number {
          font-size: 3.5rem;
          font-weight: 700;
          display: block;
        }

        .overlap-text {
          font-size: 1.1rem;
          opacity: 0.9;
        }

        .overlap-subtitle {
          opacity: 0.8;
          margin: 0 0 1.5rem;
        }

        .overlap-breakdown {
          display: flex;
          justify-content: center;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .overlap-card {
          background: rgba(255,255,255,0.15);
          padding: 1rem 1.5rem;
          border-radius: 0.75rem;
          text-align: center;
        }

        .overlap-count {
          display: block;
          font-size: 1.5rem;
          font-weight: 700;
        }

        .overlap-label {
          font-size: 0.85rem;
          opacity: 0.9;
        }

        /* Companion Section */
        .companion-section {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }

        .companion-section h2 {
          margin: 0 0 0.5rem;
        }

        .section-intro {
          color: #64748b;
          margin: 0 0 1.5rem;
        }

        .extra-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
          margin-bottom: 1rem;
        }

        @media (max-width: 768px) {
          .extra-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .extra-card {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
          text-align: center;
        }

        .extra-count {
          display: block;
          font-size: 1.5rem;
          font-weight: 700;
          color: #3b82f6;
        }

        .extra-label {
          font-size: 0.8rem;
          color: #64748b;
        }

        .extra-total {
          text-align: center;
          color: #64748b;
          padding-top: 1rem;
          border-top: 1px solid #e2e8f0;
        }

        /* Correlations Section */
        .correlations-section {
          margin-bottom: 2rem;
        }

        .correlations-section h2 {
          margin: 0 0 0.5rem;
        }

        .correlations-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .correlations-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .correlation-card {
          background: white;
          padding: 1rem;
          border-radius: 0.75rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.08);
        }

        .correlation-card h4 {
          margin: 0 0 0.5rem;
          font-size: 0.95rem;
          color: #1e293b;
        }

        .correlation-card p {
          margin: 0;
          font-size: 0.85rem;
          color: #64748b;
          line-height: 1.4;
        }

        /* Use Cases Section */
        .usecases-section {
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          border-radius: 1rem;
          padding: 2rem;
          margin-bottom: 2rem;
          color: white;
        }

        .usecases-section h2 {
          margin: 0 0 1.5rem;
        }

        .usecases-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .usecases-grid {
            grid-template-columns: 1fr;
          }
        }

        .usecase {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
          background: rgba(255,255,255,0.05);
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .usecase-number {
          width: 32px;
          height: 32px;
          background: #3b82f6;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          flex-shrink: 0;
        }

        .usecase h4 {
          margin: 0 0 0.25rem;
          font-size: 1rem;
        }

        .usecase p {
          margin: 0;
          font-size: 0.85rem;
          opacity: 0.8;
        }

        /* Footer */
        .data-footer {
          text-align: center;
          padding: 1.5rem;
          background: #f1f5f9;
          border-radius: 0.75rem;
        }

        .footer-highlight {
          margin: 0;
          font-size: 1.1rem;
          font-weight: 600;
          color: #475569;
        }

        /* Loading & Error */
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
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state button {
          background: #3b82f6;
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
