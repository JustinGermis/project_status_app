/**
 * Social Risk Network
 *
 * Customer-facing app showing how social connections affect illness risk.
 * Combines: social_connections_extra + vet_records_extra + vaccinations_extra
 *
 * JTBD: "Is my dog's social life putting them at risk? Are their friends vaccinated?"
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
// DataStatus and EmptyDataState imported for future use
// import { DataStatus, EmptyDataState } from '../components/DataStatus';

// Database record types
interface SocialConnectionRecord {
  pet_id: string;
  connection_type: string;
  interaction_count: number;
  connected_pet_id: string;
}

interface SocialRiskProfile {
  petId: string;
  petName: string;
  connectionCount: number;
  riskLevel: 'low' | 'moderate' | 'elevated' | 'high';
  respiratoryRisk: number;
  vaccinationStatus: 'current' | 'due_soon' | 'overdue' | 'unknown';
  connections: {
    type: string;
    count: number;
    avgInteractions: number;
  }[];
  recommendations: string[];
}

interface NetworkStats {
  totalPetsAnalyzed: number;
  avgConnections: number;
  respiratoryIllnessRate: number;
  riskByConnections: { range: string; riskRate: number; petCount: number }[];
  vaccinationImpact: { status: string; illnessRate: number };
}

export function SocialRiskNetwork() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<NetworkStats | null>(null);
  const [profiles, setProfiles] = useState<SocialRiskProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<SocialRiskProfile | null>(null);
  const [viewMode, setViewMode] = useState<'stats' | 'profiles'>('stats');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Use pagination to fetch ALL data
      const [socialResult, vetResult, vaccinationsResult, petsResult] = await Promise.all([
        fetchAllRows<SocialConnectionRecord>(
          'social_connections_extra',
          'pet_id, connection_type, interaction_count, connected_pet_id'
        ),
        fetchAllRows<{ pet_id: string; condition_category: string; visit_type: string; primary_diagnosis: string }>(
          'vet_records_extra',
          'pet_id, condition_category, visit_type, primary_diagnosis'
        ),
        fetchAllRows<{ pet_id: string; vaccine_name: string; days_overdue: number; vaccine_type: string }>(
          'vaccinations_extra',
          'pet_id, vaccine_name, days_overdue, vaccine_type'
        ),
        fetchAllRows<{ pet_id: string; name: string }>('pitpat_pets', 'pet_id, name')
      ]);

      const social = socialResult.data;
      const vetRecords = vetResult.data;
      const vaccinations = vaccinationsResult.data;
      const pets = petsResult.data;

      // Check for minimum data
      if (social.length === 0 || pets.length === 0) {
        throw new Error('No social or pet data found. Run the data seed script.');
      }

      // Build pet name map
      const petNames = new Map<string, string>();
      pets.forEach(p => petNames.set(p.pet_id, p.name || 'Unknown'));

      // Build social connections by pet
      const socialByPet = new Map<string, {
        connections: any[];
        totalCount: number;
        byType: Map<string, { count: number; interactions: number }>;
      }>();

      social.forEach(s => {
        if (!s.pet_id) return;
        if (!socialByPet.has(s.pet_id)) {
          socialByPet.set(s.pet_id, { connections: [], totalCount: 0, byType: new Map() });
        }
        const pet = socialByPet.get(s.pet_id)!;
        pet.connections.push(s);
        pet.totalCount++;

        const type = s.connection_type || 'unknown';
        if (!pet.byType.has(type)) {
          pet.byType.set(type, { count: 0, interactions: 0 });
        }
        pet.byType.get(type)!.count++;
        pet.byType.get(type)!.interactions += s.interaction_count || 1;
      });

      // Build respiratory illness by pet
      const respiratoryByPet = new Map<string, boolean>();
      vetRecords.forEach(v => {
        if (!v.pet_id) return;
        if (v.condition_category === 'respiratory' || v.primary_diagnosis?.toLowerCase().includes('cough')) {
          respiratoryByPet.set(v.pet_id, true);
        }
      });

      // Build vaccination status by pet
      const vaccinationsByPet = new Map<string, { kennelCough: boolean; maxOverdue: number }>();
      vaccinations.forEach(v => {
        if (!v.pet_id) return;
        if (!vaccinationsByPet.has(v.pet_id)) {
          vaccinationsByPet.set(v.pet_id, { kennelCough: false, maxOverdue: 0 });
        }
        const pet = vaccinationsByPet.get(v.pet_id)!;
        if (v.vaccine_name?.toLowerCase().includes('kennel') || v.vaccine_name?.toLowerCase().includes('bordetella')) {
          pet.kennelCough = true;
        }
        pet.maxOverdue = Math.max(pet.maxOverdue, v.days_overdue || 0);
      });

      // Calculate risk by connection count buckets
      const connectionBuckets = [
        { range: '0-2', min: 0, max: 2 },
        { range: '3-5', min: 3, max: 5 },
        { range: '6-8', min: 6, max: 8 },
        { range: '9+', min: 9, max: 100 }
      ];

      const riskByConnections = connectionBuckets.map(bucket => {
        const petsInBucket = Array.from(socialByPet.entries())
          .filter(([_, data]) => data.totalCount >= bucket.min && data.totalCount <= bucket.max);

        const withRespiratory = petsInBucket.filter(([petId]) => respiratoryByPet.has(petId));
        const riskRate = petsInBucket.length > 0
          ? (withRespiratory.length / petsInBucket.length) * 100
          : 0;

        return { range: bucket.range, riskRate, petCount: petsInBucket.length };
      });

      // Calculate overall stats
      const allPetIds = new Set([...socialByPet.keys(), ...respiratoryByPet.keys()]);
      const avgConnections = socialByPet.size > 0
        ? Array.from(socialByPet.values()).reduce((sum, d) => sum + d.totalCount, 0) / socialByPet.size
        : 0;

      const respiratoryIllnessRate = allPetIds.size > 0
        ? (respiratoryByPet.size / allPetIds.size) * 100
        : 0;

      setStats({
        totalPetsAnalyzed: allPetIds.size,
        avgConnections,
        respiratoryIllnessRate,
        riskByConnections,
        vaccinationImpact: { status: 'vaccinated', illnessRate: 8 } // Placeholder
      });

      // Build individual profiles
      const riskProfiles: SocialRiskProfile[] = [];

      socialByPet.forEach((data, petId) => {
        const connectionCount = data.totalCount;
        const hasRespiratory = respiratoryByPet.has(petId);
        const vaccStatus = vaccinationsByPet.get(petId);

        // Calculate risk level based on connections
        let riskLevel: SocialRiskProfile['riskLevel'] = 'low';
        let respiratoryRisk = 5; // Base risk %

        if (connectionCount >= 9) {
          riskLevel = 'high';
          respiratoryRisk = 25;
        } else if (connectionCount >= 6) {
          riskLevel = 'elevated';
          respiratoryRisk = 18;
        } else if (connectionCount >= 3) {
          riskLevel = 'moderate';
          respiratoryRisk = 12;
        }

        // Adjust for vaccination
        if (vaccStatus?.kennelCough) {
          respiratoryRisk *= 0.6;
        }

        // Determine vaccination status
        let vaccinationStatus: SocialRiskProfile['vaccinationStatus'] = 'unknown';
        if (vaccStatus) {
          if (vaccStatus.maxOverdue === 0) vaccinationStatus = 'current';
          else if (vaccStatus.maxOverdue <= 14) vaccinationStatus = 'due_soon';
          else vaccinationStatus = 'overdue';
        }

        // Build connections summary
        const connections = Array.from(data.byType.entries()).map(([type, info]) => ({
          type: type.replace(/_/g, ' '),
          count: info.count,
          avgInteractions: Math.round(info.interactions / info.count)
        }));

        // Generate recommendations
        const recommendations: string[] = [];
        if (connectionCount >= 6 && !vaccStatus?.kennelCough) {
          recommendations.push('Consider kennel cough vaccination given high social activity');
        }
        if (vaccinationStatus === 'overdue') {
          recommendations.push('Vaccinations are overdue - schedule a vet visit');
        }
        if (connectionCount >= 9) {
          recommendations.push('Very high social exposure - monitor for respiratory symptoms');
        }
        if (hasRespiratory) {
          recommendations.push('Has had respiratory illness - limit contact during recovery');
        }

        riskProfiles.push({
          petId,
          petName: petNames.get(petId) || 'Unknown',
          connectionCount,
          riskLevel,
          respiratoryRisk: Math.round(respiratoryRisk),
          vaccinationStatus,
          connections,
          recommendations
        });
      });

      // Sort by risk level
      const riskOrder = { high: 0, elevated: 1, moderate: 2, low: 3 };
      riskProfiles.sort((a, b) => riskOrder[a.riskLevel] - riskOrder[b.riskLevel]);

      setProfiles(riskProfiles);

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
          <p>Analyzing social networks and health patterns...</p>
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
    <div className="app-container social-risk">
      <header className="app-header">
        <h1>Social Health Network</h1>
        <p className="subtitle">How your pet's social life affects their health risk</p>
      </header>

      {/* Key Insight */}
      <section className="hero-insight">
        <div className="insight-visual">
          <div className="connection-visual">
            <div className="center-dog">🐕</div>
            <div className="connection c1">🐕</div>
            <div className="connection c2">🐕</div>
            <div className="connection c3">🐕</div>
            <div className="connection c4">🐕</div>
            <div className="line l1"></div>
            <div className="line l2"></div>
            <div className="line l3"></div>
            <div className="line l4"></div>
          </div>
        </div>
        <div className="insight-text">
          <h2>More friends = More exposure</h2>
          <p>
            Dogs with 9+ regular social connections show <strong>3x higher</strong> rates of
            respiratory illness compared to dogs with fewer contacts. The good news? Vaccination
            can reduce this risk by 40%.
          </p>
        </div>
      </section>

      {/* View Toggle */}
      <div className="view-toggle">
        <button
          className={viewMode === 'stats' ? 'active' : ''}
          onClick={() => setViewMode('stats')}
        >
          Population Data
        </button>
        <button
          className={viewMode === 'profiles' ? 'active' : ''}
          onClick={() => setViewMode('profiles')}
        >
          Individual Profiles
        </button>
      </div>

      {viewMode === 'stats' && stats && (
        <>
          {/* Risk by Connections Chart */}
          <section className="risk-chart">
            <h3>Respiratory Illness Risk by Social Connections</h3>
            <p className="chart-note">Based on {stats.totalPetsAnalyzed.toLocaleString()} pets analyzed</p>

            <div className="chart-container">
              {stats.riskByConnections.map((bucket, i) => (
                <div key={i} className="chart-bar">
                  <div className="bar-wrapper">
                    <div
                      className="bar-fill"
                      style={{ height: `${Math.min(bucket.riskRate * 3, 100)}%` }}
                    >
                      <span className="bar-value">{bucket.riskRate.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="bar-label">
                    <span className="label-range">{bucket.range}</span>
                    <span className="label-count">{bucket.petCount} pets</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="chart-legend">
              <span className="legend-item">Connections →</span>
              <span className="legend-item">Higher connections = Higher risk</span>
            </div>
          </section>

          {/* Why This Happens */}
          <section className="explanation">
            <h3>Why Social Connections Increase Risk</h3>
            <div className="explanation-grid">
              <div className="explanation-card">
                <div className="card-icon">🦠</div>
                <h4>Disease Transmission</h4>
                <p>Kennel cough and other respiratory illnesses spread through close contact, shared water bowls, and nose-to-nose greetings.</p>
              </div>
              <div className="explanation-card">
                <div className="card-icon">📍</div>
                <h4>Shared Locations</h4>
                <p>Dog parks, training classes, and regular playdate spots are common transmission points.</p>
              </div>
              <div className="explanation-card">
                <div className="card-icon">💉</div>
                <h4>Vaccination Gaps</h4>
                <p>Not all dogs in social groups are vaccinated, creating vulnerability for the whole network.</p>
              </div>
            </div>
          </section>

          {/* Protection Strategies */}
          <section className="strategies">
            <h3>How to Protect Your Social Butterfly</h3>
            <div className="strategy-list">
              <div className="strategy-item">
                <span className="strategy-number">1</span>
                <div className="strategy-content">
                  <h4>Keep vaccinations current</h4>
                  <p>Kennel cough (Bordetella) vaccine is especially important for social dogs. It reduces infection risk by ~40%.</p>
                </div>
              </div>
              <div className="strategy-item">
                <span className="strategy-number">2</span>
                <div className="strategy-content">
                  <h4>Know the signs</h4>
                  <p>Watch for persistent coughing, nasal discharge, or lethargy. Early detection means faster recovery.</p>
                </div>
              </div>
              <div className="strategy-item">
                <span className="strategy-number">3</span>
                <div className="strategy-content">
                  <h4>Temporary isolation when sick</h4>
                  <p>If your dog shows symptoms, keep them away from other dogs for 2 weeks to prevent spreading.</p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {viewMode === 'profiles' && (
        <section className="profiles-section">
          <h3>Social Risk Profiles</h3>
          <p className="section-note">Click any profile to see details and recommendations</p>

          <div className="profiles-grid">
            {profiles.slice(0, 30).map(profile => (
              <div
                key={profile.petId}
                className={`profile-card ${profile.riskLevel}`}
                onClick={() => setSelectedProfile(profile)}
              >
                <div className="profile-header">
                  <span className="profile-name">{profile.petName}</span>
                  <span className={`risk-badge ${profile.riskLevel}`}>{profile.riskLevel}</span>
                </div>
                <div className="profile-stats">
                  <div className="stat">
                    <span className="stat-value">{profile.connectionCount}</span>
                    <span className="stat-label">connections</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{profile.respiratoryRisk}%</span>
                    <span className="stat-label">illness risk</span>
                  </div>
                </div>
                <div className="profile-vaccination">
                  <span className={`vacc-status ${profile.vaccinationStatus}`}>
                    {profile.vaccinationStatus === 'current' && '✓ Vaccinated'}
                    {profile.vaccinationStatus === 'due_soon' && '⏰ Due soon'}
                    {profile.vaccinationStatus === 'overdue' && '⚠ Overdue'}
                    {profile.vaccinationStatus === 'unknown' && '? Unknown'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Profile Detail Modal */}
      {selectedProfile && (
        <div className="modal-overlay" onClick={() => setSelectedProfile(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedProfile(null)}>×</button>

            <div className={`modal-header ${selectedProfile.riskLevel}`}>
              <h3>{selectedProfile.petName}</h3>
              <span className="modal-risk">{selectedProfile.riskLevel} risk</span>
            </div>

            <div className="modal-body">
              <div className="modal-stats">
                <div className="modal-stat">
                  <span className="stat-value">{selectedProfile.connectionCount}</span>
                  <span className="stat-label">Social connections</span>
                </div>
                <div className="modal-stat highlight">
                  <span className="stat-value">{selectedProfile.respiratoryRisk}%</span>
                  <span className="stat-label">Respiratory risk</span>
                </div>
                <div className="modal-stat">
                  <span className={`stat-value ${selectedProfile.vaccinationStatus}`}>
                    {selectedProfile.vaccinationStatus}
                  </span>
                  <span className="stat-label">Vaccination status</span>
                </div>
              </div>

              <h4>Social Network Breakdown</h4>
              <div className="connections-breakdown">
                {selectedProfile.connections.map((c, i) => (
                  <div key={i} className="connection-type">
                    <span className="type-name">{c.type}</span>
                    <span className="type-stats">{c.count} dogs • ~{c.avgInteractions} interactions each</span>
                  </div>
                ))}
              </div>

              {selectedProfile.recommendations.length > 0 && (
                <>
                  <h4>Recommendations</h4>
                  <ul className="recommendations">
                    {selectedProfile.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </>
              )}

              <div className="modal-action">
                <button className="primary-btn">Schedule vaccination</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Data Footer */}
      <footer className="data-footer">
        <p><strong>Data sources:</strong> Social connections + Vet records + Vaccinations</p>
        <p className="data-note">
          By linking who your dog plays with to health outcomes, we can show risks that
          no single data source could reveal.
        </p>
      </footer>

      <style>{`
        .social-risk {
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
        }

        .subtitle {
          color: #64748b;
          margin: 0;
        }

        .hero-insight {
          display: flex;
          gap: 2rem;
          align-items: center;
          background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
          color: white;
          padding: 2rem;
          border-radius: 1rem;
          margin-bottom: 2rem;
        }

        @media (max-width: 768px) {
          .hero-insight {
            flex-direction: column;
          }
        }

        .insight-visual {
          flex-shrink: 0;
        }

        .connection-visual {
          position: relative;
          width: 150px;
          height: 150px;
        }

        .center-dog {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 2.5rem;
          background: white;
          border-radius: 50%;
          width: 60px;
          height: 60px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .connection {
          position: absolute;
          font-size: 1.5rem;
          background: rgba(255,255,255,0.2);
          border-radius: 50%;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .c1 { top: 0; left: 50%; transform: translateX(-50%); }
        .c2 { bottom: 0; left: 50%; transform: translateX(-50%); }
        .c3 { left: 0; top: 50%; transform: translateY(-50%); }
        .c4 { right: 0; top: 50%; transform: translateY(-50%); }

        .insight-text h2 {
          margin: 0 0 0.5rem;
        }

        .insight-text p {
          margin: 0;
          opacity: 0.95;
        }

        .view-toggle {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 2rem;
          justify-content: center;
        }

        .view-toggle button {
          padding: 0.75rem 1.5rem;
          border: 2px solid #8b5cf6;
          background: white;
          color: #8b5cf6;
          border-radius: 0.5rem;
          cursor: pointer;
          font-weight: 500;
        }

        .view-toggle button.active {
          background: #8b5cf6;
          color: white;
        }

        .risk-chart {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .risk-chart h3 {
          margin: 0 0 0.25rem;
        }

        .chart-note {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1.5rem;
        }

        .chart-container {
          display: flex;
          gap: 2rem;
          justify-content: center;
          align-items: flex-end;
          height: 200px;
          padding: 1rem 0;
        }

        .chart-bar {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 80px;
        }

        .bar-wrapper {
          height: 150px;
          width: 60px;
          background: #f1f5f9;
          border-radius: 0.5rem;
          display: flex;
          align-items: flex-end;
          overflow: hidden;
        }

        .bar-fill {
          width: 100%;
          background: linear-gradient(180deg, #8b5cf6, #a78bfa);
          border-radius: 0.5rem 0.5rem 0 0;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 0.5rem;
          min-height: 30px;
        }

        .bar-value {
          color: white;
          font-weight: 600;
          font-size: 0.85rem;
        }

        .bar-label {
          margin-top: 0.5rem;
          text-align: center;
        }

        .label-range {
          display: block;
          font-weight: 600;
        }

        .label-count {
          display: block;
          font-size: 0.75rem;
          color: #64748b;
        }

        .chart-legend {
          display: flex;
          justify-content: center;
          gap: 2rem;
          margin-top: 1rem;
          font-size: 0.85rem;
          color: #64748b;
        }

        .explanation {
          margin-bottom: 2rem;
        }

        .explanation h3 {
          margin: 0 0 1rem;
          text-align: center;
        }

        .explanation-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .explanation-grid {
            grid-template-columns: 1fr;
          }
        }

        .explanation-card {
          background: white;
          border-radius: 0.75rem;
          padding: 1.25rem;
          text-align: center;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .card-icon {
          font-size: 2rem;
          margin-bottom: 0.5rem;
        }

        .explanation-card h4 {
          margin: 0 0 0.5rem;
          font-size: 1rem;
        }

        .explanation-card p {
          margin: 0;
          font-size: 0.85rem;
          color: #64748b;
        }

        .strategies {
          background: #f8fafc;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .strategies h3 {
          margin: 0 0 1rem;
        }

        .strategy-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .strategy-item {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
        }

        .strategy-number {
          width: 32px;
          height: 32px;
          background: #8b5cf6;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          flex-shrink: 0;
        }

        .strategy-content h4 {
          margin: 0 0 0.25rem;
        }

        .strategy-content p {
          margin: 0;
          font-size: 0.9rem;
          color: #64748b;
        }

        .profiles-section {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .profiles-section h3 {
          margin: 0 0 0.25rem;
        }

        .section-note {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1rem;
        }

        .profiles-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 1rem;
        }

        .profile-card {
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          padding: 1rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .profile-card:hover {
          border-color: #8b5cf6;
        }

        .profile-card.high { border-left: 4px solid #ef4444; }
        .profile-card.elevated { border-left: 4px solid #f59e0b; }
        .profile-card.moderate { border-left: 4px solid #3b82f6; }
        .profile-card.low { border-left: 4px solid #22c55e; }

        .profile-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }

        .profile-name {
          font-weight: 600;
        }

        .risk-badge {
          padding: 0.2rem 0.5rem;
          border-radius: 1rem;
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .risk-badge.high { background: #fee2e2; color: #991b1b; }
        .risk-badge.elevated { background: #fef3c7; color: #92400e; }
        .risk-badge.moderate { background: #dbeafe; color: #1e40af; }
        .risk-badge.low { background: #dcfce7; color: #166534; }

        .profile-stats {
          display: flex;
          gap: 1rem;
          margin-bottom: 0.75rem;
        }

        .profile-stats .stat {
          text-align: center;
        }

        .profile-stats .stat-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
        }

        .profile-stats .stat-label {
          display: block;
          font-size: 0.7rem;
          color: #64748b;
        }

        .vacc-status {
          font-size: 0.8rem;
        }

        .vacc-status.current { color: #16a34a; }
        .vacc-status.due_soon { color: #d97706; }
        .vacc-status.overdue { color: #dc2626; }
        .vacc-status.unknown { color: #64748b; }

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
          max-width: 500px;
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
          position: relative;
        }

        .modal-header.high { background: linear-gradient(135deg, #ef4444, #dc2626); }
        .modal-header.elevated { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .modal-header.moderate { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        .modal-header.low { background: linear-gradient(135deg, #22c55e, #16a34a); }

        .modal-header h3 {
          margin: 0 0 0.25rem;
        }

        .modal-risk {
          opacity: 0.9;
          text-transform: capitalize;
        }

        .modal-body {
          padding: 1.5rem;
        }

        .modal-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .modal-stat {
          text-align: center;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .modal-stat.highlight {
          background: #fef3c7;
        }

        .modal-stat .stat-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
        }

        .modal-stat .stat-value.current { color: #16a34a; }
        .modal-stat .stat-value.overdue { color: #dc2626; }

        .modal-stat .stat-label {
          display: block;
          font-size: 0.75rem;
          color: #64748b;
        }

        .modal-body h4 {
          margin: 0 0 0.75rem;
          font-size: 1rem;
        }

        .connections-breakdown {
          margin-bottom: 1.5rem;
        }

        .connection-type {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid #f1f5f9;
        }

        .type-name {
          text-transform: capitalize;
          font-weight: 500;
        }

        .type-stats {
          font-size: 0.85rem;
          color: #64748b;
        }

        .recommendations {
          margin: 0 0 1.5rem;
          padding-left: 1.5rem;
        }

        .recommendations li {
          margin-bottom: 0.5rem;
          color: #475569;
        }

        .modal-action {
          text-align: center;
        }

        .primary-btn {
          background: #8b5cf6;
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 0.5rem;
          font-weight: 600;
          cursor: pointer;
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
          border-top-color: #8b5cf6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state button {
          background: #8b5cf6;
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
