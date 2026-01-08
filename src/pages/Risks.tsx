import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, TrendingUp, Clock, ChevronLeft } from 'lucide-react';
import { Header } from '../components/Header';
import { BREED_PROFILES } from '../data/breedData';
import { useBreedConditions, useBreedStats } from '../hooks/useBreedData';
import './Risks.css';

interface PuppyProfile {
  name: string;
  breed: string;
  birthDate: string;
}

export function Risks() {
  const navigate = useNavigate();
  const [puppy, setPuppy] = useState<PuppyProfile | null>(null);

  // Load puppy profile
  useEffect(() => {
    const saved = localStorage.getItem('puppyProfile');
    if (saved) {
      setPuppy(JSON.parse(saved));
    } else {
      navigate('/');
    }
  }, [navigate]);

  // Get real data from Supabase
  const { conditions, loading: conditionsLoading } = useBreedConditions(puppy?.breed || null);
  const { stats } = useBreedStats(puppy?.breed || null);

  // Get breed profile, with fallback for unknown breeds
  const breedProfile = puppy ? BREED_PROFILES[puppy.breed] || {
    breed: puppy.breed,
    activityMins: { puppy: 30, adolescent: 45, youngAdult: 55, adult: 60 },
    topRisks: [],
    temperament: 'Unknown',
    size: 'medium' as const,
  } : null;

  // Calculate age
  const calculateAgeWeeks = (birthDate: string): number => {
    const birth = new Date(birthDate);
    const now = new Date();
    const diffTime = now.getTime() - birth.getTime();
    return Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7)));
  };

  const ageWeeks = puppy ? calculateAgeWeeks(puppy.birthDate) : 0;

  // Get total claims for percentage calculation
  const totalClaims = conditions.reduce((sum, c) => sum + c.claimCount, 0);

  if (!puppy || !breedProfile) return null;

  return (
    <div className="risks-page">
      <Header puppyName={puppy.name} />

      <main className="risks-main">
        <div className="container">
          {/* Back Button */}
          <button className="back-btn" onClick={() => navigate('/timeline')}>
            <ChevronLeft size={20} />
            Back to Timeline
          </button>

          {/* Header */}
          <section className="risks-header">
            <h1>Health Risks for {puppy.breed}s</h1>
            <p>
              Based on real insurance claims data from thousands of {puppy.breed}s.
              {puppy.name} is {ageWeeks} weeks old.
            </p>
          </section>

          {/* Stats Overview */}
          <section className="risks-overview">
            <div className="overview-card">
              <TrendingUp size={24} />
              <div>
                <span className="overview-value">
                  {stats?.claimsPerPet.toFixed(1) || '...'}
                </span>
                <span className="overview-label">Claims per pet (avg)</span>
              </div>
            </div>
            <div className="overview-card">
              <AlertTriangle size={24} />
              <div>
                <span className="overview-value">
                  {breedProfile.topRisks.filter((r) => r.level === 'high').length}
                </span>
                <span className="overview-label">High risk areas</span>
              </div>
            </div>
            <div className="overview-card">
              <Clock size={24} />
              <div>
                <span className="overview-value">{stats?.petCount || '...'}</span>
                <span className="overview-label">Dogs in dataset</span>
              </div>
            </div>
          </section>

          {/* Known Breed Risks */}
          <section className="risks-section">
            <h2>Known {puppy.breed} Health Considerations</h2>
            <p className="section-subtitle">
              These are breed-specific conditions to be aware of. Not all {puppy.breed}s
              will experience these issues.
            </p>

            <div className="risks-list">
              {breedProfile.topRisks.map((risk, i) => {
                // Find matching condition from Supabase data
                const matchingCondition = conditions.find(
                  (c) => c.conditionCategory.toLowerCase() === risk.category.toLowerCase()
                );
                const claimPercentage = matchingCondition
                  ? Math.round((matchingCondition.claimCount / totalClaims) * 100)
                  : null;

                return (
                  <div key={i} className={`risk-detail ${risk.level}`}>
                    <div className="risk-detail-header">
                      <div className="risk-detail-title">
                        <span className={`risk-indicator ${risk.level}`} />
                        <h3>{risk.category}</h3>
                      </div>
                      <span className={`risk-badge ${risk.level}`}>{risk.level} risk</span>
                    </div>

                    <p className="risk-detail-description">{risk.description}</p>

                    <div className="risk-detail-meta">
                      <div className="meta-item">
                        <Clock size={14} />
                        <span>Watch from: {risk.watchFrom}</span>
                      </div>
                      {claimPercentage !== null && (
                        <div className="meta-item">
                          <TrendingUp size={14} />
                          <span>{claimPercentage}% of claims</span>
                        </div>
                      )}
                    </div>

                    {/* Age-specific guidance */}
                    {risk.watchFrom !== 'N/A' && (
                      <div className="risk-guidance">
                        {ageWeeks < parseInt(risk.watchFrom) || risk.watchFrom === 'birth' ? (
                          <p className="guidance-active">
                            <AlertTriangle size={14} />
                            Active now - keep an eye out for symptoms
                          </p>
                        ) : (
                          <p className="guidance-future">
                            This typically becomes relevant from {risk.watchFrom}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Real Claims Data */}
          <section className="risks-section">
            <h2>Actual Claims Distribution</h2>
            <p className="section-subtitle">
              Real data from Waggel insurance claims for {puppy.breed}s.
            </p>

            {conditionsLoading ? (
              <div className="loading">Loading claims data...</div>
            ) : (
              <div className="claims-chart">
                {conditions.slice(0, 8).map((condition, i) => {
                  const percentage = Math.round((condition.claimCount / totalClaims) * 100);
                  return (
                    <div key={i} className="claim-bar">
                      <div className="claim-bar-label">
                        <span className="claim-category">{condition.conditionCategory}</span>
                        <span className="claim-count">{condition.claimCount} claims</span>
                      </div>
                      <div className="claim-bar-track">
                        <div
                          className="claim-bar-fill"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="claim-percentage">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Prevention Tips */}
          <section className="risks-section prevention">
            <h2>Prevention Tips</h2>
            <div className="prevention-grid">
              <div className="prevention-card">
                <h3>Regular Vet Checks</h3>
                <p>
                  Schedule check-ups at 6 months and 12 months to catch issues early.
                  Discuss breed-specific screening with your vet.
                </p>
              </div>
              <div className="prevention-card">
                <h3>Appropriate Exercise</h3>
                <p>
                  {breedProfile.size === 'large' || breedProfile.size === 'giant'
                    ? 'Avoid over-exercising while joints are developing. Short walks, multiple times a day.'
                    : 'Keep activity appropriate for their size. Avoid jumping from heights.'}
                </p>
              </div>
              <div className="prevention-card">
                <h3>Quality Nutrition</h3>
                <p>
                  Feed breed-appropriate food. {breedProfile.size === 'large' ? 'Large breed puppy food helps with controlled growth.' : 'Avoid overfeeding - obesity worsens many conditions.'}
                </p>
              </div>
              <div className="prevention-card">
                <h3>Know the Signs</h3>
                <p>
                  Learn early warning signs for your breed's common issues. Early
                  intervention often leads to better outcomes.
                </p>
              </div>
            </div>
          </section>

          {/* Data Attribution */}
          <section className="data-attribution">
            <p>
              Health risk data derived from Waggel insurance claims ({stats?.totalClaims || 0} claims
              from {stats?.petCount || 0} {puppy.breed}s) and veterinary research on breed-specific
              conditions.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
