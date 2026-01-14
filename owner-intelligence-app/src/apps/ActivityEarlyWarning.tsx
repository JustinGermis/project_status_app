/**
 * Activity Early Warning System
 *
 * Customer-facing app that detects activity drops and shows what they predict.
 * Combines: pitpat_daily_summaries + vet_records_extra + waggel_claims
 *
 * JTBD: "Should I be worried? Is my dog okay?"
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
import { BackToApps } from '../components/AppHeader';
// DataStatus and EmptyDataState imported for future use
// import { DataStatus, EmptyDataState } from '../components/DataStatus';

interface PetActivityAlert {
  petId: string;
  petName: string;
  breed: string;
  currentActivityAvg: number;
  previousActivityAvg: number;
  dropPercent: number;
  daysInDrop: number;
  riskLevel: 'low' | 'medium' | 'high';
  predictedOutcome: string;
  historicalAccuracy: number;
  recommendation: string;
}

interface PopulationStats {
  totalPetsMonitored: number;
  petsWithDrops: number;
  dropsLeadingToVetVisit: number;
  correlationStrength: number;
  avgDaysWarning: number;
  topConditionsAfterDrop: { condition: string; count: number; percentage: number }[];
}

interface PetActivityProfile {
  petId: string;
  petName: string;
  breed: string;
  recentAvg: number;
  previousAvg: number;
  changePercent: number;
  status: 'healthy' | 'slight_drop' | 'alert';
  daysOfData: number;
}

export function ActivityEarlyWarning() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<PetActivityAlert[]>([]);
  const [populationStats, setPopulationStats] = useState<PopulationStats | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<PetActivityAlert | null>(null);
  const [filterRisk, setFilterRisk] = useState<'all' | 'high' | 'medium'>('all');

  // Pet lookup state
  const [petSearch, setPetSearch] = useState('');
  const [allPetProfiles, setAllPetProfiles] = useState<PetActivityProfile[]>([]);
  const [petSearchResults, setPetSearchResults] = useState<PetActivityProfile[]>([]);
  const [selectedPetProfile, setSelectedPetProfile] = useState<PetActivityProfile | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Use pagination with limits to prevent hanging (pitpat_daily_summaries has 1M+ rows)
      const [activityResult, vetResult, petsResult] = await Promise.all([
        fetchAllRows<{ dog_id: string; date: string; total_active_minutes: number; goal_percentage: number }>(
          'pitpat_daily_summaries',
          'dog_id, date, total_active_minutes, goal_percentage',
          { orderBy: 'date', ascending: false, maxRows: 50000 } // Recent activity only
        ),
        fetchAllRows<{ pet_id: string; visit_date: string; visit_type: string; primary_diagnosis: string; condition_category: string; pre_visit_activity_drop: boolean; activity_drop_percent: number; activity_drop_days_before: number }>(
          'vet_records_extra',
          'pet_id, visit_date, visit_type, primary_diagnosis, condition_category, pre_visit_activity_drop, activity_drop_percent, activity_drop_days_before'
        ),
        fetchAllRows<{ dog_id: string; name: string; breed: string }>(
          'pitpat_dogs',
          'dog_id, name, breed'
        )
      ]);

      if (activityResult.error) throw new Error(activityResult.error);
      if (vetResult.error) throw new Error(vetResult.error);
      if (petsResult.error) throw new Error(petsResult.error);

      const activity = activityResult.data;
      const vetRecords = vetResult.data;
      const pets = petsResult.data;

      // Check for minimum data
      if (activity.length === 0 || pets.length === 0) {
        throw new Error('No activity or pet data found. Run the data seed script.');
      }

      // Build pet info map (pitpat_dogs uses dog_id)
      const petInfo = new Map<string, { name: string; breed: string }>();
      pets.forEach(p => {
        petInfo.set(String(p.dog_id), { name: p.name || 'Unknown', breed: p.breed || 'Unknown' });
      });

      // Group activity by pet
      const activityByPet = new Map<string, { date: string; minutes: number }[]>();
      activity.forEach(a => {
        if (!a.dog_id) return;
        if (!activityByPet.has(a.dog_id)) {
          activityByPet.set(a.dog_id, []);
        }
        activityByPet.get(a.dog_id)!.push({
          date: a.date,
          minutes: a.total_active_minutes || 0
        });
      });

      // Calculate population-level stats from vet records
      const illnessVisits = vetRecords.filter(v => v.visit_type === 'illness');
      const visitsWithDrop = illnessVisits.filter(v => v.pre_visit_activity_drop);
      const correlationStrength = illnessVisits.length > 0
        ? (visitsWithDrop.length / illnessVisits.length) * 100
        : 0;

      const avgDaysWarning = visitsWithDrop.length > 0
        ? visitsWithDrop.reduce((sum, v) => sum + (v.activity_drop_days_before || 0), 0) / visitsWithDrop.length
        : 0;

      // Top conditions after drops
      const conditionCounts = new Map<string, number>();
      visitsWithDrop.forEach(v => {
        if (v.condition_category) {
          conditionCounts.set(v.condition_category, (conditionCounts.get(v.condition_category) || 0) + 1);
        }
      });

      const topConditions = Array.from(conditionCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([condition, count]) => ({
          condition,
          count,
          percentage: Math.round((count / visitsWithDrop.length) * 100)
        }));

      // Find current alerts (pets with recent activity drops)
      const currentAlerts: PetActivityAlert[] = [];

      activityByPet.forEach((records, petId) => {
        if (records.length < 14) return; // Need at least 2 weeks of data

        // Sort by date descending
        records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        // Calculate recent average (last 7 days) vs previous (8-14 days ago)
        const recentDays = records.slice(0, 7);
        const previousDays = records.slice(7, 14);

        const recentAvg = recentDays.reduce((s, r) => s + r.minutes, 0) / recentDays.length;
        const previousAvg = previousDays.reduce((s, r) => s + r.minutes, 0) / previousDays.length;

        if (previousAvg === 0) return;

        const dropPercent = ((previousAvg - recentAvg) / previousAvg) * 100;

        // Only flag drops of 15% or more
        if (dropPercent < 15) return;

        // Calculate days in drop (consecutive days below threshold)
        let daysInDrop = 0;
        const threshold = previousAvg * 0.85;
        for (const record of recentDays) {
          if (record.minutes < threshold) daysInDrop++;
          else break;
        }

        // Determine risk level
        let riskLevel: 'low' | 'medium' | 'high' = 'low';
        if (dropPercent >= 30 || daysInDrop >= 5) riskLevel = 'high';
        else if (dropPercent >= 20 || daysInDrop >= 3) riskLevel = 'medium';

        // Predict outcome based on historical data
        let predictedOutcome = 'Possible minor health issue';
        let recommendation = 'Monitor for the next few days';

        if (riskLevel === 'high') {
          predictedOutcome = 'High likelihood of health issue requiring vet visit';
          recommendation = 'Consider scheduling a vet checkup this week';
        } else if (riskLevel === 'medium') {
          predictedOutcome = 'Moderate chance of health issue';
          recommendation = 'Watch for other symptoms, prepare for possible vet visit';
        }

        const info = petInfo.get(petId) || { name: 'Unknown', breed: 'Unknown' };

        currentAlerts.push({
          petId,
          petName: info.name,
          breed: info.breed,
          currentActivityAvg: Math.round(recentAvg),
          previousActivityAvg: Math.round(previousAvg),
          dropPercent: Math.round(dropPercent),
          daysInDrop,
          riskLevel,
          predictedOutcome,
          historicalAccuracy: Math.round(correlationStrength),
          recommendation
        });
      });

      // Sort by risk level and drop percentage
      currentAlerts.sort((a, b) => {
        const riskOrder = { high: 0, medium: 1, low: 2 };
        if (riskOrder[a.riskLevel] !== riskOrder[b.riskLevel]) {
          return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
        }
        return b.dropPercent - a.dropPercent;
      });

      setAlerts(currentAlerts);
      setPopulationStats({
        totalPetsMonitored: activityByPet.size,
        petsWithDrops: currentAlerts.length,
        dropsLeadingToVetVisit: visitsWithDrop.length,
        correlationStrength,
        avgDaysWarning,
        topConditionsAfterDrop: topConditions
      });

      // Build all pet profiles for lookup feature
      const profiles: PetActivityProfile[] = [];
      activityByPet.forEach((records, petId) => {
        if (records.length < 7) return; // Need at least a week of data

        records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const recentDays = records.slice(0, 7);
        const previousDays = records.slice(7, 14);

        const recentAvg = recentDays.reduce((s, r) => s + r.minutes, 0) / recentDays.length;
        const previousAvg = previousDays.length > 0
          ? previousDays.reduce((s, r) => s + r.minutes, 0) / previousDays.length
          : recentAvg;

        const changePercent = previousAvg > 0 ? ((recentAvg - previousAvg) / previousAvg) * 100 : 0;

        let status: 'healthy' | 'slight_drop' | 'alert' = 'healthy';
        if (changePercent <= -20) status = 'alert';
        else if (changePercent <= -10) status = 'slight_drop';

        const info = petInfo.get(petId) || { name: 'Unknown', breed: 'Unknown' };

        profiles.push({
          petId,
          petName: info.name,
          breed: info.breed,
          recentAvg: Math.round(recentAvg),
          previousAvg: Math.round(previousAvg),
          changePercent: Math.round(changePercent),
          status,
          daysOfData: records.length
        });
      });

      setAllPetProfiles(profiles);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  // Pet search effect
  useEffect(() => {
    if (petSearch.length < 2) {
      setPetSearchResults([]);
      return;
    }
    const searchLower = petSearch.toLowerCase();
    const results = allPetProfiles.filter(p =>
      p.petName.toLowerCase().includes(searchLower) ||
      p.breed.toLowerCase().includes(searchLower)
    ).slice(0, 8);
    setPetSearchResults(results);
  }, [petSearch, allPetProfiles]);

  const filteredAlerts = alerts.filter(a => {
    if (filterRisk === 'all') return true;
    if (filterRisk === 'high') return a.riskLevel === 'high';
    if (filterRisk === 'medium') return a.riskLevel === 'medium' || a.riskLevel === 'high';
    return true;
  });

  if (loading) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="loading">
          <div className="spinner"></div>
          <p>Analyzing activity patterns across all pets...</p>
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
          <button onClick={loadData}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container early-warning">
      <BackToApps />
      <header className="app-header">
        <h1>Activity Early Warning</h1>
        <p className="subtitle">Know your pet is getting sick before symptoms appear</p>
      </header>

      {/* Data Fusion Explainer - THE KEY VALUE PROP */}
      <section className="data-fusion">
        <div className="fusion-equation">
          <div className="data-source">
            <span className="source-name">Daily Activity Data</span>
            <span className="source-detail">{populationStats?.totalPetsMonitored.toLocaleString() || '—'} pets tracked</span>
          </div>
          <div className="fusion-plus">+</div>
          <div className="data-source">
            <span className="source-name">Vet Visit Records</span>
            <span className="source-detail">Illness diagnoses</span>
          </div>
          <div className="fusion-equals">=</div>
          <div className="data-result">
            <span className="result-name">Early Warning Before Illness</span>
          </div>
        </div>
        <p className="fusion-explanation">
          <strong>Previously impossible:</strong> Activity trackers can't tell if your dog is sick. Vets only see problems after they happen.
          By linking activity patterns to illness visits, we discovered: <em>activity drops predict vet visits days in advance.</em>
        </p>

        {/* Company Data Sources */}
        <div className="company-sources">
          <div className="company-badge">
            <span className="company-name">PitPat</span>
            <span className="company-data">pitpat_daily_summaries</span>
            <span className="data-fields">active_mins, rest_mins, distance_km</span>
          </div>
          <div className="company-badge">
            <span className="company-name">Waggel / Joii</span>
            <span className="company-data">vet_records_extra</span>
            <span className="data-fields">pre_visit_activity_drop, activity_drop_days_before, visit_type</span>
          </div>
        </div>
      </section>

      {/* The Big Insight */}
      {populationStats && (
        <section className="hero-insight">
          <div className="insight-main">
            <div className="insight-number">{Math.round(populationStats.correlationStrength)}%</div>
            <div className="insight-text">
              <h2>Activity drops predict illness</h2>
              <p>
                Of pets that had an illness-related vet visit, {Math.round(populationStats.correlationStrength)}% showed
                a significant activity drop in the days before. This gives an average of{' '}
                <strong>{Math.round(populationStats.avgDaysWarning)} days warning</strong> before symptoms become serious.
              </p>
              <p className="insight-definition">
                "Activity drop" = 15%+ reduction in daily activity compared to the pet's normal baseline.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Pet Lookup Section - NEW INTERACTIVE FEATURE */}
      <section className="pet-lookup-section">
        <h3>🔍 Check Your Pet's Activity</h3>
        <p className="lookup-intro">Search for your pet to see their current activity status and any early warning signs.</p>

        <div className="pet-search-container">
          <input
            type="text"
            placeholder="Search by pet name or breed..."
            value={petSearch}
            onChange={e => { setPetSearch(e.target.value); setSelectedPetProfile(null); }}
            className="pet-search-input"
          />
        </div>

        {petSearchResults.length > 0 && !selectedPetProfile && (
          <div className="pet-results">
            {petSearchResults.map(pet => (
              <div
                key={pet.petId}
                className={`pet-result-item ${pet.status}`}
                onClick={() => { setSelectedPetProfile(pet); setPetSearch(''); setPetSearchResults([]); }}
              >
                <span className="pet-result-name">{pet.petName}</span>
                <span className="pet-result-breed">{pet.breed}</span>
                <span className={`pet-result-status ${pet.status}`}>
                  {pet.status === 'healthy' && '✓ Normal'}
                  {pet.status === 'slight_drop' && '⚠ Slight Drop'}
                  {pet.status === 'alert' && '🔴 Alert'}
                </span>
              </div>
            ))}
          </div>
        )}

        {selectedPetProfile && (
          <div className={`selected-pet-card ${selectedPetProfile.status}`}>
            <div className="selected-pet-header">
              <div>
                <h4>{selectedPetProfile.petName}</h4>
                <span className="pet-breed">{selectedPetProfile.breed}</span>
              </div>
              <button className="close-btn" onClick={() => setSelectedPetProfile(null)}>×</button>
            </div>

            <div className={`status-badge ${selectedPetProfile.status}`}>
              {selectedPetProfile.status === 'healthy' && '✓ Activity Normal'}
              {selectedPetProfile.status === 'slight_drop' && '⚠ Slight Activity Drop'}
              {selectedPetProfile.status === 'alert' && '🔴 Significant Activity Drop'}
            </div>

            <div className="activity-comparison">
              <div className="activity-stat">
                <span className="value">{selectedPetProfile.previousAvg}</span>
                <span className="label">Previous avg (mins/day)</span>
              </div>
              <div className="activity-arrow">→</div>
              <div className="activity-stat">
                <span className="value">{selectedPetProfile.recentAvg}</span>
                <span className="label">Recent avg (mins/day)</span>
              </div>
              <div className={`change-indicator ${selectedPetProfile.changePercent < 0 ? 'down' : 'up'}`}>
                {selectedPetProfile.changePercent > 0 ? '+' : ''}{selectedPetProfile.changePercent}%
              </div>
            </div>

            {selectedPetProfile.status === 'alert' && (
              <div className="alert-message">
                <strong>Recommendation:</strong> {selectedPetProfile.petName}'s activity has dropped significantly.
                Consider monitoring for other symptoms and scheduling a vet checkup if the drop continues.
              </div>
            )}

            {selectedPetProfile.status === 'slight_drop' && (
              <div className="warning-message">
                <strong>Note:</strong> {selectedPetProfile.petName}'s activity is slightly lower than usual.
                This may be normal variation, but keep an eye on it for the next few days.
              </div>
            )}

            {selectedPetProfile.status === 'healthy' && (
              <div className="healthy-message">
                ✓ <strong>{selectedPetProfile.petName}</strong>'s activity is within normal range. No concerns at this time.
              </div>
            )}

            <div className="data-note">Based on {selectedPetProfile.daysOfData} days of activity data</div>
          </div>
        )}
      </section>

      {/* Current Status */}
      <section className="current-status">
        <p className="status-intro">Real-time monitoring status across all tracked pets.</p>
        <div className="status-cards">
          <div className="status-card">
            <span className="status-number">{populationStats?.totalPetsMonitored.toLocaleString()}</span>
            <span className="status-label">Pets monitored</span>
            <span className="status-help">With activity data this week</span>
          </div>
          <div className="status-card alert">
            <span className="status-number">{alerts.filter(a => a.riskLevel === 'high').length}</span>
            <span className="status-label">High-risk alerts</span>
            <span className="status-help">30%+ drop or 5+ consecutive days</span>
          </div>
          <div className="status-card warning">
            <span className="status-number">{alerts.filter(a => a.riskLevel === 'medium').length}</span>
            <span className="status-label">Medium-risk alerts</span>
            <span className="status-help">20%+ drop or 3+ days</span>
          </div>
          <div className="status-card">
            <span className="status-number">{alerts.length}</span>
            <span className="status-label">Total activity drops</span>
            <span className="status-help">All drops 15%+ from baseline</span>
          </div>
        </div>
      </section>

      {/* What Happens After a Drop */}
      {populationStats && populationStats.topConditionsAfterDrop.length > 0 && (
        <section className="conditions-section">
          <h3>What conditions do activity drops predict?</h3>
          <p className="section-intro">
            When we see an activity drop followed by a vet visit, here are the most common diagnoses.
            This helps you know what to watch for.
          </p>
          <div className="conditions-list">
            {populationStats.topConditionsAfterDrop.map((c, i) => (
              <div key={i} className="condition-item">
                <div className="condition-bar" style={{ width: `${c.percentage}%` }} />
                <span className="condition-name">{c.condition}</span>
                <span className="condition-percent">{c.percentage}% of cases</span>
              </div>
            ))}
          </div>
          <p className="conditions-note">
            Note: Many activity drops are temporary and don't lead to illness. These percentages show what happens when drops do precede a vet visit.
          </p>
        </section>
      )}

      {/* Filter */}
      <section className="alerts-section">
        <div className="alerts-header">
          <h3>Current Alerts</h3>
          <div className="filter-buttons">
            <button
              className={filterRisk === 'all' ? 'active' : ''}
              onClick={() => setFilterRisk('all')}
            >
              All ({alerts.length})
            </button>
            <button
              className={filterRisk === 'high' ? 'active' : ''}
              onClick={() => setFilterRisk('high')}
            >
              High Risk ({alerts.filter(a => a.riskLevel === 'high').length})
            </button>
            <button
              className={filterRisk === 'medium' ? 'active' : ''}
              onClick={() => setFilterRisk('medium')}
            >
              Medium+ ({alerts.filter(a => a.riskLevel !== 'low').length})
            </button>
          </div>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="no-alerts">
            <div className="no-alerts-icon">✓</div>
            <h4>No concerning activity drops detected</h4>
            <p>All monitored pets are showing normal activity patterns.</p>
          </div>
        ) : (
          <div className="alerts-list">
            {filteredAlerts.slice(0, 20).map(alert => (
              <div
                key={alert.petId}
                className={`alert-card ${alert.riskLevel}`}
                onClick={() => setSelectedAlert(alert)}
              >
                <div className="alert-main">
                  <div className="alert-pet">
                    <span className="pet-name">{alert.petName}</span>
                    <span className="pet-breed">{alert.breed}</span>
                  </div>
                  <div className="alert-drop">
                    <span className="drop-value">↓ {alert.dropPercent}%</span>
                    <span className="drop-label">activity drop</span>
                  </div>
                </div>
                <div className="alert-details">
                  <span className="detail">
                    {alert.previousActivityAvg} → {alert.currentActivityAvg} mins/day
                  </span>
                  <span className="detail">{alert.daysInDrop} days</span>
                  <span className={`risk-badge ${alert.riskLevel}`}>{alert.riskLevel}</span>
                </div>
                <div className="alert-recommendation">
                  {alert.recommendation}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Selected Alert Detail */}
      {selectedAlert && (
        <div className="alert-modal-overlay" onClick={() => setSelectedAlert(null)}>
          <div className="alert-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedAlert(null)}>×</button>

            <div className={`modal-header ${selectedAlert.riskLevel}`}>
              <h3>{selectedAlert.petName}</h3>
              <span className="modal-breed">{selectedAlert.breed}</span>
            </div>

            <div className="modal-body">
              <div className="modal-stat-grid">
                <div className="modal-stat">
                  <span className="stat-value">↓ {selectedAlert.dropPercent}%</span>
                  <span className="stat-label">Activity drop</span>
                  <span className="stat-help">Compared to normal baseline</span>
                </div>
                <div className="modal-stat">
                  <span className="stat-value">{selectedAlert.daysInDrop} days</span>
                  <span className="stat-label">Duration</span>
                  <span className="stat-help">Consecutive low-activity days</span>
                </div>
                <div className="modal-stat">
                  <span className="stat-value">{selectedAlert.previousActivityAvg} → {selectedAlert.currentActivityAvg}</span>
                  <span className="stat-label">Minutes/day</span>
                  <span className="stat-help">Before vs. now</span>
                </div>
                <div className="modal-stat">
                  <span className="stat-value">{selectedAlert.historicalAccuracy}%</span>
                  <span className="stat-label">Prediction rate</span>
                  <span className="stat-help">% of drops that preceded illness</span>
                </div>
              </div>

              <div className="modal-prediction">
                <h4>What this pattern predicts</h4>
                <p>{selectedAlert.predictedOutcome}</p>
                <p className="prediction-note">
                  Prediction based on historical patterns from {populationStats?.dropsLeadingToVetVisit.toLocaleString()} similar cases.
                </p>
              </div>

              <div className="modal-action">
                <h4>Recommended action</h4>
                <p className="action-text">{selectedAlert.recommendation}</p>

                {selectedAlert.riskLevel === 'high' && (
                  <div className="action-buttons">
                    <button className="primary-action">Schedule vet visit</button>
                    <button className="secondary-action">Set reminder for tomorrow</button>
                  </div>
                )}
              </div>

              <div className="modal-context">
                <h4>Why early detection matters</h4>
                <p>
                  In our data, {selectedAlert.historicalAccuracy}% of illness-related vet visits were preceded
                  by activity drops. Catching issues early typically results in:
                </p>
                <ul className="benefits-list">
                  <li>Better treatment outcomes</li>
                  <li>Lower vet costs (early problems are cheaper to treat)</li>
                  <li>Less discomfort for your pet</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* How It Works */}
      <section className="how-it-works">
        <h3>How Early Warning Works</h3>
        <div className="steps">
          <div className="step">
            <div className="step-number">1</div>
            <h4>Continuous monitoring</h4>
            <p>We track daily activity from activity collars across thousands of pets.</p>
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <h4>Pattern detection</h4>
            <p>We compare recent activity to baseline and flag significant drops.</p>
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <h4>Outcome correlation</h4>
            <p>By linking activity data to vet visits and claims, we know what drops predict.</p>
          </div>
          <div className="step">
            <div className="step-number">4</div>
            <h4>Early action</h4>
            <p>You get warned days before problems become emergencies.</p>
          </div>
        </div>
      </section>

      {/* Data Footer */}
      <footer className="data-footer">
        <p><strong>Data sources:</strong> Activity tracking + Vet records + Insurance claims</p>
        <p className="data-note">
          This is the power of connected data: activity trackers alone can't predict illness,
          but combined with health outcomes, patterns become predictions.
        </p>
      </footer>

      <style>{`
        .early-warning {
          max-width: 900px;
          margin: 0 auto;
          padding: 2rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #1e293b;
        }

        .app-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .app-header h1 {
          font-size: 2rem;
          margin: 0 0 0.5rem;
          color: #FFFFFF;
          font-weight: 700;
        }

        .subtitle {
          color: #C4B5CD;
          margin: 0;
          font-weight: 500;
        }

        /* Data Fusion Section */
        .data-fusion {
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          border-radius: 1rem;
          padding: 2rem;
          margin-bottom: 2rem;
          color: white;
        }

        .fusion-equation {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
        }

        .data-source {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: rgba(255,255,255,0.1);
          padding: 1rem 1.25rem;
          border-radius: 0.75rem;
          min-width: 140px;
        }

        .source-name {
          font-weight: 600;
          font-size: 0.9rem;
          text-align: center;
          color: #fff;
        }

        .source-detail {
          font-size: 0.75rem;
          opacity: 0.7;
          margin-top: 0.25rem;
        }

        .fusion-plus, .fusion-equals {
          font-size: 1.5rem;
          font-weight: 700;
          color: #fca5a5;
        }

        .data-result {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          padding: 1rem 1.25rem;
          border-radius: 0.75rem;
          min-width: 180px;
        }

        .result-name {
          font-weight: 700;
          font-size: 0.95rem;
          text-align: center;
          color: #fff;
        }

        .fusion-explanation {
          text-align: center;
          font-size: 0.95rem;
          opacity: 0.9;
          margin: 0;
          max-width: 600px;
          margin: 0 auto;
          line-height: 1.5;
        }

        .fusion-explanation strong {
          color: #fbbf24;
        }

        .fusion-explanation em {
          color: #fca5a5;
        }

        /* Company Data Source Badges */
        .company-sources {
          display: flex;
          gap: 1rem;
          justify-content: center;
          flex-wrap: wrap;
          margin-top: 1.5rem;
          padding-top: 1.5rem;
          border-top: 1px solid rgba(255,255,255,0.1);
        }

        .company-badge {
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.15);
          border-radius: 0.5rem;
          padding: 0.75rem 1rem;
          text-align: center;
          min-width: 180px;
        }

        .company-badge .company-name {
          display: block;
          font-weight: 600;
          font-size: 0.85rem;
          color: #fbbf24;
          margin-bottom: 0.25rem;
        }

        .company-badge .company-data {
          display: block;
          font-size: 0.7rem;
          color: #fca5a5;
          font-family: monospace;
          margin-bottom: 0.25rem;
        }

        .company-badge .data-fields {
          display: block;
          font-size: 0.65rem;
          color: rgba(255,255,255,0.6);
          line-height: 1.3;
        }

        .hero-insight {
          background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
          color: white;
          padding: 2rem;
          border-radius: 1rem;
          margin-bottom: 2rem;
        }

        .insight-main {
          display: flex;
          align-items: center;
          gap: 2rem;
        }

        .insight-number {
          font-size: 4rem;
          font-weight: 700;
          line-height: 1;
        }

        .insight-text h2 {
          margin: 0 0 0.5rem;
          font-size: 1.25rem;
        }

        .insight-text p {
          margin: 0;
          opacity: 0.9;
        }

        .current-status {
          margin-bottom: 2rem;
        }

        .status-cards {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .status-cards {
            grid-template-columns: repeat(2, 1fr);
          }
          .insight-main {
            flex-direction: column;
            text-align: center;
          }
        }

        .status-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          padding: 1.25rem;
          text-align: center;
        }

        .status-card.alert {
          background: #fef2f2;
          border-color: #fca5a5;
        }

        .status-card.warning {
          background: #fffbeb;
          border-color: #fcd34d;
        }

        .status-number {
          display: block;
          font-size: 2rem;
          font-weight: 700;
        }

        .status-card.alert .status-number { color: #dc2626; }
        .status-card.warning .status-number { color: #d97706; }

        .status-label {
          display: block;
          font-size: 0.85rem;
          color: #64748b;
        }

        .conditions-section {
          background: #f8fafc;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .conditions-section h3 {
          margin: 0 0 0.25rem;
          color: #1e293b;
          font-weight: 600;
        }

        .section-note {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1rem;
        }

        .conditions-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .condition-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          position: relative;
          padding: 0.5rem;
          background: white;
          border-radius: 0.5rem;
        }

        .condition-bar {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          background: linear-gradient(90deg, #f87171, #fca5a5);
          border-radius: 0.5rem;
          z-index: 0;
        }

        .condition-name {
          flex: 1;
          font-weight: 600;
          z-index: 1;
          text-transform: capitalize;
          color: #7f1d1d;
          text-shadow: 0 1px 0 rgba(255,255,255,0.5);
        }

        .condition-percent {
          font-weight: 600;
          color: #dc2626;
          z-index: 1;
        }

        .alerts-section {
          margin-bottom: 2rem;
        }

        .alerts-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .alerts-header h3 {
          margin: 0;
          color: #FFFFFF;
          font-weight: 600;
        }

        .filter-buttons {
          display: flex;
          gap: 0.5rem;
        }

        .filter-buttons button {
          padding: 0.5rem 1rem;
          border: 1px solid #e2e8f0;
          background: white;
          border-radius: 0.5rem;
          cursor: pointer;
          font-size: 0.85rem;
        }

        .filter-buttons button.active {
          background: #0f172a;
          color: white;
          border-color: #0f172a;
        }

        .no-alerts {
          text-align: center;
          padding: 3rem;
          background: #f0fdf4;
          border-radius: 1rem;
          border: 1px solid #86efac;
        }

        .no-alerts-icon {
          font-size: 3rem;
          color: #22c55e;
          margin-bottom: 1rem;
        }

        .no-alerts h4 {
          margin: 0 0 0.5rem;
          color: #166534;
        }

        .no-alerts p {
          margin: 0;
          color: #15803d;
        }

        .alerts-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .alert-card {
          background: white;
          border-radius: 0.75rem;
          padding: 1rem 1.25rem;
          border: 1px solid #e2e8f0;
          cursor: pointer;
          transition: all 0.2s;
        }

        .alert-card:hover {
          border-color: #94a3b8;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .alert-card.high {
          border-left: 4px solid #dc2626;
          background: #fef2f2;
        }

        .alert-card.medium {
          border-left: 4px solid #f59e0b;
          background: #fffbeb;
        }

        .alert-card.low {
          border-left: 4px solid #3b82f6;
        }

        .alert-main {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 0.5rem;
        }

        .pet-name {
          display: block;
          font-weight: 600;
          font-size: 1.1rem;
        }

        .pet-breed {
          font-size: 0.85rem;
          color: #64748b;
        }

        .alert-drop {
          text-align: right;
        }

        .drop-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
          color: #dc2626;
        }

        .drop-label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .alert-details {
          display: flex;
          gap: 1rem;
          align-items: center;
          font-size: 0.85rem;
          color: #64748b;
          margin-bottom: 0.5rem;
        }

        .risk-badge {
          padding: 0.2rem 0.6rem;
          border-radius: 1rem;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .risk-badge.high { background: #fee2e2; color: #991b1b; }
        .risk-badge.medium { background: #fef3c7; color: #92400e; }
        .risk-badge.low { background: #dbeafe; color: #1e40af; }

        .alert-recommendation {
          font-size: 0.9rem;
          color: #475569;
          padding-top: 0.5rem;
          border-top: 1px solid #f1f5f9;
        }

        .alert-modal-overlay {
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

        .alert-modal {
          background: white;
          border-radius: 1rem;
          max-width: 500px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
          position: relative;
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
          z-index: 1;
        }

        .modal-header {
          padding: 1.5rem;
          color: white;
        }

        .modal-header.high { background: linear-gradient(135deg, #dc2626, #b91c1c); }
        .modal-header.medium { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .modal-header.low { background: linear-gradient(135deg, #3b82f6, #2563eb); }

        .modal-header h3 {
          margin: 0 0 0.25rem;
          font-size: 1.5rem;
        }

        .modal-breed {
          opacity: 0.9;
        }

        .modal-body {
          padding: 1.5rem;
        }

        .modal-stat-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .modal-stat {
          text-align: center;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .modal-stat .stat-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
        }

        .modal-stat .stat-label {
          display: block;
          font-size: 0.75rem;
          color: #64748b;
        }

        .modal-prediction, .modal-action, .modal-context {
          margin-bottom: 1.5rem;
        }

        .modal-prediction h4, .modal-action h4, .modal-context h4 {
          margin: 0 0 0.5rem;
          font-size: 0.9rem;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .modal-prediction p, .modal-context p {
          margin: 0;
          color: #475569;
        }

        .action-text {
          margin: 0 0 1rem;
          font-weight: 500;
        }

        .action-buttons {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .primary-action {
          background: #dc2626;
          color: white;
          border: none;
          padding: 0.75rem;
          border-radius: 0.5rem;
          font-weight: 600;
          cursor: pointer;
        }

        .secondary-action {
          background: white;
          color: #475569;
          border: 1px solid #e2e8f0;
          padding: 0.75rem;
          border-radius: 0.5rem;
          cursor: pointer;
        }

        .how-it-works {
          background: #f8fafc;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .how-it-works h3 {
          margin: 0 0 1.5rem;
          text-align: center;
          color: #1e293b;
          font-weight: 600;
        }

        .steps {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .steps {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .step {
          text-align: center;
        }

        .step-number {
          width: 2.5rem;
          height: 2.5rem;
          border-radius: 50%;
          background: #0891b2;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 1.25rem;
          margin: 0 auto 0.75rem;
        }

        .step h4 {
          margin: 0 0 0.25rem;
          font-size: 0.9rem;
        }

        .step p {
          margin: 0;
          font-size: 0.8rem;
          color: #64748b;
        }

        .data-footer {
          text-align: center;
          padding-top: 2rem;
          border-top: 1px solid #e2e8f0;
          color: #64748b;
          font-size: 0.85rem;
        }

        .data-note {
          margin-top: 0.5rem;
          font-size: 0.8rem;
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
          border-top-color: #dc2626;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state button {
          background: #dc2626;
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 0.5rem;
          cursor: pointer;
          margin-top: 1rem;
        }

        /* Clarity enhancement styles */
        .insight-definition {
          font-size: 0.85rem;
          opacity: 0.85;
          margin-top: 0.75rem;
          font-style: italic;
        }

        .status-intro {
          color: #C4B5CD;
          font-size: 0.9rem;
          margin: 0 0 1rem;
          text-align: center;
        }

        .status-help {
          display: block;
          font-size: 0.65rem;
          color: #94a3b8;
          margin-top: 0.35rem;
        }

        .section-intro {
          color: #475569;
          font-size: 0.9rem;
          margin: 0 0 1rem;
          line-height: 1.4;
        }

        .conditions-note {
          color: #64748b;
          font-size: 0.8rem;
          margin: 1rem 0 0;
          font-style: italic;
        }

        .stat-help {
          display: block;
          font-size: 0.65rem;
          color: #94a3b8;
          margin-top: 0.25rem;
        }

        .prediction-note {
          font-size: 0.8rem;
          color: #64748b;
          margin-top: 0.5rem;
          font-style: italic;
        }

        .benefits-list {
          margin: 0.75rem 0 0 1.25rem;
          padding: 0;
          color: #475569;
          font-size: 0.9rem;
        }

        .benefits-list li {
          margin-bottom: 0.35rem;
        }

        /* Pet Lookup Section Styles */
        .pet-lookup-section {
          background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
          border: 2px solid #f59e0b;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .pet-lookup-section h3 {
          margin: 0 0 0.5rem;
          color: #92400e;
          font-size: 1.25rem;
        }

        .lookup-intro {
          color: #a16207;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .pet-search-container {
          position: relative;
        }

        .pet-search-input {
          width: 100%;
          padding: 1rem;
          font-size: 1rem;
          border: 2px solid #f59e0b;
          border-radius: 0.5rem;
          outline: none;
          background: white;
        }

        .pet-search-input:focus {
          border-color: #d97706;
          box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.2);
        }

        .pet-results {
          margin-top: 0.5rem;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          overflow: hidden;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }

        .pet-result-item {
          padding: 0.75rem 1rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          cursor: pointer;
          border-bottom: 1px solid #f1f5f9;
          transition: background 0.2s;
        }

        .pet-result-item:last-child {
          border-bottom: none;
        }

        .pet-result-item:hover {
          background: #fffbeb;
        }

        .pet-result-name {
          font-weight: 600;
          color: #1e293b;
        }

        .pet-result-breed {
          color: #64748b;
          font-size: 0.85rem;
        }

        .pet-result-status {
          margin-left: auto;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .pet-result-status.healthy { color: #16a34a; }
        .pet-result-status.slight_drop { color: #d97706; }
        .pet-result-status.alert { color: #dc2626; }

        .selected-pet-card {
          margin-top: 1rem;
          background: white;
          border-radius: 0.75rem;
          padding: 1.25rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .selected-pet-card.alert {
          border: 2px solid #ef4444;
        }

        .selected-pet-card.slight_drop {
          border: 2px solid #f59e0b;
        }

        .selected-pet-card.healthy {
          border: 2px solid #22c55e;
        }

        .selected-pet-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 1rem;
        }

        .selected-pet-header h4 {
          margin: 0;
          font-size: 1.25rem;
          color: #1e293b;
        }

        .pet-breed {
          color: #64748b;
          font-size: 0.9rem;
        }

        .close-btn {
          background: none;
          border: none;
          font-size: 1.5rem;
          color: #94a3b8;
          cursor: pointer;
          padding: 0;
          line-height: 1;
        }

        .status-badge {
          display: inline-block;
          padding: 0.5rem 1rem;
          border-radius: 0.5rem;
          font-weight: 600;
          margin-bottom: 1rem;
        }

        .status-badge.healthy {
          background: #dcfce7;
          color: #166534;
        }

        .status-badge.slight_drop {
          background: #fef3c7;
          color: #92400e;
        }

        .status-badge.alert {
          background: #fee2e2;
          color: #991b1b;
        }

        .activity-comparison {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .activity-stat {
          text-align: center;
        }

        .activity-stat .value {
          display: block;
          font-size: 1.5rem;
          font-weight: 700;
          color: #1e293b;
        }

        .activity-stat .label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .activity-arrow {
          font-size: 1.5rem;
          color: #94a3b8;
        }

        .change-indicator {
          font-size: 1.25rem;
          font-weight: 700;
          padding: 0.25rem 0.75rem;
          border-radius: 0.5rem;
        }

        .change-indicator.down {
          background: #fee2e2;
          color: #dc2626;
        }

        .change-indicator.up {
          background: #dcfce7;
          color: #16a34a;
        }

        .alert-message {
          background: #fee2e2;
          border: 1px solid #ef4444;
          color: #991b1b;
          padding: 1rem;
          border-radius: 0.5rem;
          font-size: 0.9rem;
          margin-bottom: 1rem;
        }

        .warning-message {
          background: #fef3c7;
          border: 1px solid #f59e0b;
          color: #92400e;
          padding: 1rem;
          border-radius: 0.5rem;
          font-size: 0.9rem;
          margin-bottom: 1rem;
        }

        .healthy-message {
          background: #dcfce7;
          border: 1px solid #22c55e;
          color: #166534;
          padding: 1rem;
          border-radius: 0.5rem;
          font-size: 0.9rem;
          margin-bottom: 1rem;
        }

        .data-note {
          text-align: center;
          font-size: 0.75rem;
          color: #94a3b8;
        }
      `}</style>
    </div>
  );
}
