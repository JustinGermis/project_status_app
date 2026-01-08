import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dog,
  Cat,
  MapPin,
  AlertTriangle,
  TrendingUp,
  Activity,
  FileText,
  ChevronRight,
  Users,
  ArrowLeft,
  Sparkles,
  Shield,
  Heart,
  Calendar,
  Database,
} from 'lucide-react';
import { useHouseholdData, getBreedRisks, isBreedRelatedClaim } from '../hooks/useUserData';
import type { DemoUser, Pet } from '../hooks/useUserData';
import './Dashboard.css';

export function Dashboard() {
  const navigate = useNavigate();
  const [selectedUser, setSelectedUser] = useState<DemoUser | null>(null);
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);

  // Load selected user from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('selectedUser');
    if (saved) {
      setSelectedUser(JSON.parse(saved));
    } else {
      navigate('/');
    }
  }, [navigate]);

  // Fetch complete household data
  const { data: household, loading } = useHouseholdData(selectedUser?.customerId || null);

  // Generate personalized insights
  const generateInsights = () => {
    if (!household) return [];

    const insights: Array<{
      type: 'warning' | 'info' | 'success' | 'alert';
      icon: React.ReactNode;
      title: string;
      description: string;
      source: string;
    }> = [];

    // Cross-species insight
    if (household.user.speciesCount > 1) {
      const dogClaims = household.claims.filter(c => c.petSpecies === 'dog');
      const catClaims = household.claims.filter(c => c.petSpecies === 'cat');

      // Check for shared conditions
      const dogConditions = new Set(dogClaims.map(c => c.conditionCategory));
      const catConditions = new Set(catClaims.map(c => c.conditionCategory));
      const sharedConditions = [...dogConditions].filter(c => catConditions.has(c));

      if (sharedConditions.length > 0) {
        insights.push({
          type: 'warning',
          icon: <Sparkles size={20} />,
          title: 'Cross-Species Pattern Detected',
          description: `Both your dog and cat have experienced ${sharedConditions[0]} issues. This could indicate an environmental factor in your home.`,
          source: 'Cross-pet analysis',
        });
      }
    }

    // Breed-specific risk correlation
    household.pets.forEach(pet => {
      const breedRisks = getBreedRisks(pet.breed);
      const petClaims = household.claims.filter(c => c.petId === pet.petId);

      breedRisks.forEach(risk => {
        const relatedClaims = petClaims.filter(c =>
          c.conditionCategory.toLowerCase().includes(risk) ||
          risk.includes(c.conditionCategory.toLowerCase())
        );

        if (relatedClaims.length > 0) {
          insights.push({
            type: 'alert',
            icon: <AlertTriangle size={20} />,
            title: `${pet.breed} Breed Risk Confirmed`,
            description: `${pet.name} has had ${relatedClaims.length} ${risk} claim(s). This is a known breed predisposition for ${pet.breed}s.`,
            source: 'Breed + claims correlation',
          });
        }
      });
    });

    // Regional health pattern
    if (household.regionalRisks.length > 0) {
      const topRisk = household.regionalRisks[0];
      if (topRisk.percentageOfRegion > 25) {
        insights.push({
          type: 'info',
          icon: <MapPin size={20} />,
          title: `${topRisk.conditionCategory} Higher in Your Area`,
          description: `In the ${household.user.postcode.substring(0, 2)} postcode area, ${topRisk.conditionCategory} claims make up ${topRisk.percentageOfRegion}% of all claims - above the national average.`,
          source: 'Regional claims data',
        });
      }
    }

    // Activity insight (if available)
    if (household.activityData.length > 0) {
      const activity = household.activityData[0];
      if (activity.baselineActivityMins < activity.idealDailyMinutes * 0.7) {
        insights.push({
          type: 'warning',
          icon: <Activity size={20} />,
          title: 'Activity Below Breed Recommendation',
          description: `${activity.petName}'s typical ${activity.baselineActivityMins} mins/day is below the ${activity.idealDailyMinutes} mins recommended for ${activity.breed}s. Low activity correlates with 60x higher claim rates.`,
          source: 'PitPat activity data',
        });
      }
    }

    // Historical pattern from other pets
    if (household.pets.length > 1) {
      const olderPets = household.pets.filter(p => p.ageYears >= 5);
      if (olderPets.length > 0) {
        const olderPetClaims = household.claims.filter(c =>
          olderPets.some(p => p.petId === c.petId)
        );
        const olderConditions = [...new Set(olderPetClaims.map(c => c.conditionCategory))];

        if (olderConditions.length > 0) {
          insights.push({
            type: 'info',
            icon: <Heart size={20} />,
            title: 'Learn From Your Other Pets',
            description: `Your older pet(s) have experienced ${olderConditions.slice(0, 2).join(' and ')} issues. Early prevention could help younger pets avoid similar problems.`,
            source: 'Household history',
          });
        }
      }
    }

    return insights;
  };

  const insights = generateInsights();

  if (!selectedUser) return null;

  return (
    <div className="dashboard-page">
      {/* Header */}
      <header className="dashboard-header">
        <div className="container">
          <button className="back-button" onClick={() => navigate('/')}>
            <ArrowLeft size={20} />
            Switch Household
          </button>

          <div className="household-summary">
            <div className="household-info">
              <h1>{selectedUser.firstName} {selectedUser.lastName}'s Household</h1>
              <div className="household-meta">
                <span><MapPin size={14} /> {selectedUser.postcode}</span>
                <span><Users size={14} /> {selectedUser.petCount} pets</span>
                <span><FileText size={14} /> {selectedUser.claimCount} claims</span>
              </div>
            </div>

            <div className="data-sources">
              <span className="source-badge waggel">Waggel</span>
              <span className="source-badge pitpat">PitPat</span>
              <span className="source-badge biscuit">Biscuit</span>
            </div>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading household intelligence...</p>
        </div>
      ) : household ? (
        <main className="dashboard-main">
          <div className="container">
            {/* Personalized Insights */}
            {insights.length > 0 && (
              <section className="insights-section">
                <h2>
                  <Sparkles size={20} />
                  Personalized Insights
                </h2>
                <p className="section-subtitle">
                  Intelligence generated from cross-company data correlation
                </p>

                <div className="insights-grid">
                  {insights.map((insight, i) => (
                    <div key={i} className={`insight-card ${insight.type}`}>
                      <div className="insight-icon">{insight.icon}</div>
                      <div className="insight-content">
                        <h3>{insight.title}</h3>
                        <p>{insight.description}</p>
                        <span className="insight-source">
                          <Database size={12} /> {insight.source}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Regional Health Risks */}
            {household.regionalRisks.length > 0 && (
              <section className="regional-section">
                <h2>
                  <MapPin size={20} />
                  Health Patterns in {selectedUser.postcode.substring(0, 2)} Area
                </h2>
                <div className="regional-bars">
                  {household.regionalRisks.map((risk, i) => (
                    <div key={i} className="regional-bar">
                      <div className="bar-label">
                        <span className="bar-category">{risk.conditionCategory}</span>
                        <span className="bar-value">{risk.percentageOfRegion}%</span>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.min(risk.percentageOfRegion, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Pets Grid */}
            <section className="pets-section">
              <h2>Your Pets</h2>
              <div className="pets-grid">
                {household.pets.map((pet) => {
                  const petClaims = household.claims.filter(c => c.petId === pet.petId);
                  const breedRisks = getBreedRisks(pet.breed);
                  const hasBreedRelatedClaims = petClaims.some(c =>
                    isBreedRelatedClaim(pet.breed, c.conditionCategory)
                  );

                  return (
                    <article
                      key={pet.petId}
                      className={`pet-card ${selectedPet?.petId === pet.petId ? 'selected' : ''}`}
                      onClick={() => setSelectedPet(selectedPet?.petId === pet.petId ? null : pet)}
                    >
                      <div className="pet-card-header">
                        <div className="pet-avatar">
                          {pet.species === 'dog' ? <Dog size={24} /> : <Cat size={24} />}
                        </div>
                        <div className="pet-info">
                          <h3>{pet.name}</h3>
                          <p>{pet.breed}</p>
                        </div>
                        {hasBreedRelatedClaims && (
                          <div className="breed-risk-indicator" title="Has breed-related health history">
                            <Shield size={16} />
                          </div>
                        )}
                      </div>

                      <div className="pet-details">
                        <div className="pet-detail">
                          <span className="detail-label">Age</span>
                          <span className="detail-value">{pet.ageYears} years</span>
                        </div>
                        <div className="pet-detail">
                          <span className="detail-label">Claims</span>
                          <span className="detail-value">{petClaims.length}</span>
                        </div>
                        <div className="pet-detail">
                          <span className="detail-label">Gender</span>
                          <span className="detail-value">{pet.gender}</span>
                        </div>
                      </div>

                      {breedRisks.length > 0 && (
                        <div className="breed-risks">
                          <span className="risks-label">Watch for:</span>
                          <div className="risk-tags">
                            {breedRisks.slice(0, 3).map((risk, i) => (
                              <span
                                key={i}
                                className={`risk-tag ${petClaims.some(c => c.conditionCategory.toLowerCase().includes(risk)) ? 'active' : ''}`}
                              >
                                {risk}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {pet.species === 'dog' && pet.ageYears <= 1 && (
                        <button
                          className="first-year-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Set puppy profile and navigate to timeline
                            localStorage.setItem('puppyProfile', JSON.stringify({
                              name: pet.name,
                              breed: pet.breed,
                              birthDate: pet.dateOfBirth || new Date(Date.now() - pet.ageYears * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                            }));
                            navigate('/timeline');
                          }}
                        >
                          <Calendar size={14} />
                          First Year Guide
                          <ChevronRight size={14} />
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Claims History */}
            {household.claims.length > 0 && (
              <section className="claims-section">
                <h2>
                  <FileText size={20} />
                  Claims History
                </h2>
                <div className="claims-list">
                  {household.claims.map((claim) => {
                    const pet = household.pets.find(p => p.petId === claim.petId);
                    const isBreedRelated = pet ? isBreedRelatedClaim(pet.breed, claim.conditionCategory) : false;

                    return (
                      <div key={claim.claimId} className={`claim-item ${isBreedRelated ? 'breed-related' : ''}`}>
                        <div className="claim-pet">
                          {claim.petSpecies === 'dog' ? <Dog size={16} /> : <Cat size={16} />}
                          <span>{claim.petName}</span>
                        </div>
                        <div className="claim-details">
                          <span className="claim-condition">{claim.conditionCategory}</span>
                          <span className="claim-description">{claim.diagnosisDescription}</span>
                        </div>
                        <div className="claim-meta">
                          <span className="claim-date">
                            {new Date(claim.incidentDate).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="claim-amount">
                            £{claim.settlementAmount.toFixed(0)}
                          </span>
                        </div>
                        {isBreedRelated && (
                          <div className="breed-related-badge">
                            <Shield size={12} />
                            Breed-related
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Activity Data */}
            {household.activityData.length > 0 && (
              <section className="activity-section">
                <h2>
                  <Activity size={20} />
                  Activity Tracking
                </h2>
                <p className="section-subtitle">From PitPat collar data</p>

                <div className="activity-cards">
                  {household.activityData.map((activity, i) => {
                    const percentage = Math.round((activity.baselineActivityMins / activity.idealDailyMinutes) * 100);
                    const isLow = percentage < 70;

                    return (
                      <div key={i} className={`activity-card ${isLow ? 'low' : ''}`}>
                        <div className="activity-header">
                          <Dog size={20} />
                          <h3>{activity.petName}</h3>
                          <span className={`activity-level ${activity.activityLevel}`}>
                            {activity.activityLevel}
                          </span>
                        </div>
                        <div className="activity-stats">
                          <div className="activity-stat">
                            <span className="stat-value">{activity.baselineActivityMins}</span>
                            <span className="stat-label">mins/day (actual)</span>
                          </div>
                          <div className="activity-stat">
                            <span className="stat-value">{activity.idealDailyMinutes}</span>
                            <span className="stat-label">mins/day (target)</span>
                          </div>
                          <div className="activity-stat">
                            <span className={`stat-value ${isLow ? 'warning' : 'success'}`}>{percentage}%</span>
                            <span className="stat-label">of target</span>
                          </div>
                        </div>
                        {isLow && (
                          <div className="activity-warning">
                            <TrendingUp size={14} />
                            <span>Low activity dogs have 60x higher claim rates</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </main>
      ) : null}
    </div>
  );
}
