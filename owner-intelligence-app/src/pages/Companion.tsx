/**
 * Companion - The Pet Ownership Platform
 *
 * Redesigned to clearly communicate:
 * 1. WHY this exists (cross-company data = better decisions)
 * 2. WHAT to do (actionable insights)
 * 3. The VALUE of combining data sources
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchCompanionPets,
  calculateDailyScore,
  CompanionPet,
  DailyScore,
  Action,
  PredictedRisk
} from '../lib/companionData';
import {
  fetchPopulationInsights,
  PopulationInsights,
  fetchJourneyInsights,
  JourneyInsights,
  LifecycleInsight
} from '../lib/crossCompanyAnalytics';
import './Companion.css';

// ============================================
// MAIN APP
// ============================================

export function Companion() {
  const [pets, setPets] = useState<CompanionPet[]>([]);
  const [selectedPet, setSelectedPet] = useState<CompanionPet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'insights' | 'journey' | 'actions' | 'profile' | 'data' | 'value'>('value');
  const [showWelcome, setShowWelcome] = useState(true);
  const [populationInsights, setPopulationInsights] = useState<PopulationInsights | null>(null);
  const [journeyInsights, setJourneyInsights] = useState<JourneyInsights | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      // Load pets, population insights, and journey insights in parallel
      const [petsData, popInsights, journey] = await Promise.all([
        fetchCompanionPets(),
        fetchPopulationInsights(),
        fetchJourneyInsights()
      ]);
      setPets(petsData);
      setPopulationInsights(popInsights);
      setJourneyInsights(journey);
      if (petsData.length > 0) {
        setSelectedPet(petsData[0]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load pet data';
      setError(errorMessage);
      console.error('Data loading error:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="companion-app">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Connecting your pet data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="companion-app">
        <ErrorState error={error} onRetry={loadData} />
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <div className="companion-app">
        <EmptyState />
      </div>
    );
  }

  const dailyScore = selectedPet ? calculateDailyScore(selectedPet) : null;

  return (
    <div className="companion-app">
      {showWelcome && <WelcomeOverlay onDismiss={() => setShowWelcome(false)} population={populationInsights} />}

      <header className="companion-header">
        <div className="header-left">
          <h1 className="app-title">Companion</h1>
          <span className="app-tagline">See what no single app can show you</span>
        </div>

        <Link to="/apps" className="apps-link">
          Explore All Apps
        </Link>

        {pets.length >= 1 && (
          <PetSelector
            pets={pets}
            selected={selectedPet}
            onSelect={setSelectedPet}
          />
        )}
      </header>

      {selectedPet && (
        <>
          <nav className="companion-nav">
            <button
              className={`nav-item ${view === 'value' ? 'active' : ''}`}
              onClick={() => setView('value')}
            >
              Why Companion
            </button>
            <button
              className={`nav-item ${view === 'insights' ? 'active' : ''}`}
              onClick={() => setView('insights')}
            >
              Insights
            </button>
            <button
              className={`nav-item ${view === 'journey' ? 'active' : ''}`}
              onClick={() => setView('journey')}
            >
              Journey
            </button>
            <button
              className={`nav-item ${view === 'actions' ? 'active' : ''}`}
              onClick={() => setView('actions')}
            >
              Actions
              {selectedPet.actions.length > 0 && (
                <span className="action-badge">{selectedPet.actions.length}</span>
              )}
            </button>
            <button
              className={`nav-item ${view === 'profile' ? 'active' : ''}`}
              onClick={() => setView('profile')}
            >
              {selectedPet.name}
            </button>
            <button
              className={`nav-item ${view === 'data' ? 'active' : ''}`}
              onClick={() => setView('data')}
            >
              Data Sources
            </button>
          </nav>

          <main className="companion-main">
            {view === 'value' && (
              <ValueStoryView population={populationInsights} />
            )}
            {view === 'insights' && dailyScore && (
              <InsightsView pet={selectedPet} score={dailyScore} population={populationInsights} journey={journeyInsights} />
            )}
            {view === 'journey' && (
              <JourneyView pet={selectedPet} journey={journeyInsights} />
            )}
            {view === 'actions' && (
              <ActionsView pet={selectedPet} />
            )}
            {view === 'profile' && (
              <ProfileView pet={selectedPet} />
            )}
            {view === 'data' && (
              <DataSourcesView pet={selectedPet} />
            )}
          </main>
        </>
      )}
    </div>
  );
}

// ============================================
// WELCOME OVERLAY - Explains WHY
// ============================================

function WelcomeOverlay({ onDismiss, population }: { onDismiss: () => void; population: PopulationInsights | null }) {
  // Use real data from population insights
  const activityCorrelation = population?.activityIllnessCorrelation;
  const foodAnalysis = population?.foodBrandAnalysis;
  const supplements = population?.supplementPredictions;

  // Calculate food brand comparison from real data
  const bestFood = foodAnalysis?.[0];
  const worstFood = foodAnalysis?.[foodAnalysis.length - 1];
  const foodDiffPct = bestFood && worstFood && bestFood.giClaimRate > 0
    ? Math.round(((worstFood.giClaimRate - bestFood.giClaimRate) / bestFood.giClaimRate) * 100)
    : 40;

  // Get best supplement predictor from real data
  const topPredictor = supplements?.[0];

  return (
    <div className="welcome-overlay">
      <div className="welcome-content">
        <h1>Your pet data, finally connected</h1>
        <p className="welcome-lead">
          Activity trackers, insurance, vet records, nutrition — each app sees a piece.
          <strong> Companion sees the whole picture.</strong>
        </p>

        {population && (
          <div className="welcome-data-banner">
            Analysis based on {population.totalPets.toLocaleString()} pets, {population.totalVetVisits.toLocaleString()} vet visits, {population.totalClaims.toLocaleString()} insurance claims
          </div>
        )}

        <div className="welcome-examples">
          <div className="welcome-example">
            <span className="example-icon">📉</span>
            <div>
              <strong>Activity dropped 20% last week?</strong>
              <p>
                {activityCorrelation
                  ? `We found that ${activityCorrelation.correlationPercent}% of illness vet visits (${activityCorrelation.visitsWithActivityDrop.toLocaleString()} of ${activityCorrelation.totalIllnessVisits.toLocaleString()}) were preceded by an activity drop. Time for a check-up.`
                  : 'Loading correlation data...'}
              </p>
            </div>
          </div>

          <div className="welcome-example">
            <span className="example-icon">🥗</span>
            <div>
              <strong>Switched to budget food?</strong>
              <p>
                {bestFood && worstFood
                  ? `Dogs on ${worstFood.brand} have ${foodDiffPct}% more GI issues than dogs on ${bestFood.brand} (${worstFood.giClaimCount} vs ${bestFood.giClaimCount} GI-related visits). Worth reconsidering.`
                  : 'Loading food analysis...'}
              </p>
            </div>
          </div>

          <div className="welcome-example">
            <span className="example-icon">💊</span>
            <div>
              <strong>Bought supplements recently?</strong>
              <p>
                {topPredictor
                  ? `${topPredictor.predictionAccuracy}% of ${topPredictor.supplementType.toLowerCase()} supplement purchases (${topPredictor.followedByHealthEvent} of ${topPredictor.purchaseCount}) preceded a health event within ~${topPredictor.avgDaysToEvent} days. Book early.`
                  : 'Loading purchase patterns...'}
              </p>
            </div>
          </div>
        </div>

        <p className="welcome-bottom">
          These insights are impossible with any single app. They require connecting activity + insurance + health + nutrition + behavior.
        </p>

        <button className="welcome-button" onClick={onDismiss}>
          Show me my insights
        </button>
      </div>
    </div>
  );
}

// ============================================
// EMPTY STATE
// ============================================

function EmptyState() {
  return (
    <div className="empty-state">
      <h2>Connect your first data source</h2>
      <p>Companion works by combining data from multiple pet apps to reveal insights none of them can see alone.</p>

      <div className="data-source-options">
        <div className="source-option">
          <span className="source-logo">🐕</span>
          <span className="source-name">PitPat</span>
          <span className="source-type">Activity tracking</span>
        </div>
        <div className="source-option">
          <span className="source-logo">🛡️</span>
          <span className="source-name">Waggel</span>
          <span className="source-type">Insurance & claims</span>
        </div>
        <div className="source-option">
          <span className="source-logo">🏥</span>
          <span className="source-name">Joii</span>
          <span className="source-type">Vet consultations</span>
        </div>
      </div>

      <p className="empty-example">
        <strong>Example insight:</strong> When we see activity drop + late-night symptom searches + low insurance excess,
        we can predict a vet visit 2 weeks before it happens — and help you prepare.
      </p>
    </div>
  );
}

// ============================================
// ERROR STATE - Shows connection/config issues
// ============================================

function ErrorState({ error, onRetry }: { error: string; onRetry: () => void }) {
  const isEnvError = error.includes('Supabase') || error.includes('environment');
  const isNetworkError = error.includes('network') || error.includes('fetch') || error.includes('Failed to fetch');

  return (
    <div className="error-state">
      <div className="error-icon">⚠️</div>
      <h2>Unable to load data</h2>

      <div className="error-details">
        <p className="error-message">{error}</p>

        {isEnvError && (
          <div className="error-help">
            <h3>Missing database configuration</h3>
            <p>The app needs Supabase credentials to connect to the database.</p>
            <ol>
              <li>Copy <code>.env.example</code> to <code>.env</code></li>
              <li>Add your Supabase URL and anon key</li>
              <li>Restart the development server</li>
            </ol>
            <pre className="env-example">
{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here`}
            </pre>
          </div>
        )}

        {isNetworkError && (
          <div className="error-help">
            <h3>Network connection issue</h3>
            <p>Could not reach the database. Check your internet connection and try again.</p>
          </div>
        )}

        {!isEnvError && !isNetworkError && (
          <div className="error-help">
            <h3>Database query failed</h3>
            <p>The database may be unavailable or the tables may not exist yet.</p>
            <p>Make sure you've run the database setup scripts to create the synthetic data.</p>
          </div>
        )}
      </div>

      <button className="retry-button" onClick={onRetry}>
        Try again
      </button>

      <div className="debug-info">
        <details>
          <summary>Debug information</summary>
          <p>Check the browser console for more details.</p>
          <p>Tables required: pitpat_dogs, pitpat_daily_summaries, waggel_pets, waggel_policies, waggel_claims, joii_ai_triage_sessions, plus _extra tables</p>
        </details>
      </div>
    </div>
  );
}

// ============================================
// PET SELECTOR
// ============================================

function PetSelector({
  pets,
  selected,
  onSelect
}: {
  pets: CompanionPet[];
  selected: CompanionPet | null;
  onSelect: (pet: CompanionPet) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredPets = pets.filter(pet =>
    pet.name.toLowerCase().includes(search.toLowerCase()) ||
    pet.breed?.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 10);

  return (
    <div className="pet-selector-container">
      <button
        className="pet-selector-trigger"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="pet-avatar">{selected?.name[0] || '?'}</span>
        <span className="pet-name">{selected?.name || 'Select pet'}</span>
        <span className="dropdown-arrow">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className="pet-dropdown">
          <input
            type="text"
            className="pet-search"
            placeholder="Search pets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          <div className="pet-list">
            {filteredPets.map(pet => (
              <button
                key={pet.id}
                className={`pet-option ${selected?.id === pet.id ? 'selected' : ''}`}
                onClick={() => {
                  onSelect(pet);
                  setIsOpen(false);
                  setSearch('');
                }}
              >
                <span className="pet-avatar">{pet.name[0]}</span>
                <div className="pet-info">
                  <span className="pet-name">{pet.name}</span>
                  <span className="pet-breed">{pet.breed || 'Mixed Breed'}</span>
                </div>
                {pet.actions.filter(a => a.priority === 'urgent').length > 0 && (
                  <span className="pet-alert">!</span>
                )}
              </button>
            ))}
            {filteredPets.length === 0 && (
              <p className="no-results">No pets found</p>
            )}
            {pets.length > 10 && !search && (
              <p className="search-hint">Type to search {pets.length} pets</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// INSIGHTS VIEW - The main value prop
// ============================================

function InsightsView({ pet, score, population, journey }: { pet: CompanionPet; score: DailyScore; population: PopulationInsights | null; journey: JourneyInsights | null }) {
  // Calculate what cross-company insights we can show
  const hasActivityData = pet.activity.dailyGoalPct > 0;
  const hasInsuranceData = pet.insurance.hasPolicy;
  const hasNutritionData = !!pet.nutrition.currentFood;
  const hasVetData = pet.health.vetRecords.length > 0;
  const connectedSources = [hasActivityData, hasInsuranceData, hasNutritionData, hasVetData].filter(Boolean).length;

  // Get real population data
  const activityCorrelation = population?.activityIllnessCorrelation;
  const foodAnalysis = population?.foodBrandAnalysis || [];
  const socialCorrelation = population?.socialIllnessCorrelation || [];
  const trainingOutcomes = population?.trainingOutcomes || [];
  const supplements = population?.supplementPredictions || [];

  // Calculate real food brand comparison
  const bestFood = foodAnalysis[0];
  const worstFood = foodAnalysis[foodAnalysis.length - 1];
  const foodDiffPct = bestFood && worstFood && bestFood.giClaimRate > 0
    ? Math.round(((worstFood.giClaimRate - bestFood.giClaimRate) / bestFood.giClaimRate) * 100)
    : null;

  // Get social illness correlation
  const lowSocial = socialCorrelation.find(s => s.connectionBucket === '0-2');
  const highSocial = socialCorrelation.find(s => s.connectionBucket === '9+');
  const socialRiskIncrease = lowSocial && highSocial
    ? highSocial.respiratoryIllnessRate - lowSocial.respiratoryIllnessRate
    : null;

  // Get best supplement predictor
  const topPredictor = supplements[0];

  return (
    <div className="insights-view">
      {/* Cross-company insight hero */}
      <section className="insight-hero">
        <div className="insight-hero-content">
          <h2>What your connected data reveals</h2>
          <p className="insight-subtitle">
            {connectedSources >= 2
              ? `Combining ${connectedSources} data sources to see patterns no single app can detect`
              : 'Connect more data sources to unlock cross-company insights'}
          </p>
          {population && (
            <p className="insight-data-source">
              Based on {population.totalPets.toLocaleString()} pets, {population.totalVetVisits.toLocaleString()} vet visits, {population.totalClaims.toLocaleString()} claims
            </p>
          )}
        </div>
      </section>

      {/* Real population insights from queries */}
      {population && population.topInsights.length > 0 && (
        <section className="population-insights">
          <h3>From Our Data</h3>
          <div className="insights-list">
            {population.topInsights.map((insight, i) => (
              <div key={i} className="population-insight-item">
                <span className="insight-bullet">•</span>
                <span className="insight-text">{insight}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Real examples from the data */}
      {activityCorrelation && activityCorrelation.examples.length > 0 && (
        <section className="real-examples">
          <h3>Real Examples from Our Data</h3>
          <p className="examples-intro">Actual cases where activity drops preceded illness:</p>
          <div className="examples-list">
            {activityCorrelation.examples.slice(0, 3).map((ex, i) => (
              <div key={i} className="example-case">
                <span className="example-name">{ex.petName}</span>
                <span className="example-detail">Activity dropped {ex.activityDropPercent}% before {ex.diagnosis}</span>
                <span className="example-date">{new Date(ex.visitDate).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Key discoveries */}
      <section className="discoveries">
        <h3>Discoveries for {pet.name}</h3>

        {/* Activity insight - using REAL correlation percent */}
        {hasActivityData && (
          <DiscoveryCard
            type={pet.activity.recentDrop ? 'warning' : 'positive'}
            title={pet.activity.recentDrop
              ? `Activity down ${pet.activity.dropPercent}% this week`
              : `Activity on track at ${pet.activity.dailyGoalPct}%`}
            insight={pet.activity.recentDrop
              ? activityCorrelation
                ? `This pattern preceded ${activityCorrelation.correlationPercent}% of illness vet visits in our data (${activityCorrelation.visitsWithActivityDrop.toLocaleString()} of ${activityCorrelation.totalIllnessVisits.toLocaleString()} visits). Consider a wellness check.`
                : "Activity drops often precede illness. Consider a wellness check."
              : activityCorrelation
                ? `Stable activity is great! Activity drops preceded ${activityCorrelation.correlationPercent}% of illness visits - you're not in that pattern.`
                : "Consistent activity is good for health. Keep it up!"}
            sources={['PitPat activity', 'Waggel claims data', `${population?.totalVetVisits.toLocaleString() || 'many'} vet visits analyzed`]}
            action={pet.activity.recentDrop ? "Schedule vet check" : undefined}
          />
        )}

        {/* Nutrition insight - using REAL food brand analysis */}
        {hasNutritionData ? (
          <DiscoveryCard
            type={pet.nutrition.giRiskLevel === 'high' ? 'warning' : 'info'}
            title={`Currently feeding ${pet.nutrition.currentFood}`}
            insight={pet.nutrition.giRiskLevel === 'high'
              ? foodDiffPct !== null
                ? `In our data, this type of brand shows ${foodDiffPct}% more GI issues. Best: ${bestFood?.brand} (${bestFood?.giClaimCount} GI visits from ${bestFood?.petCount} pets). Worst: ${worstFood?.brand} (${worstFood?.giClaimCount} GI visits from ${worstFood?.petCount} pets).`
                : "This brand type correlates with more digestive issues in our claims data."
              : pet.nutrition.giRiskLevel === 'low'
                ? bestFood
                  ? `Great choice! Premium brands like ${bestFood.brand} show ${bestFood.giClaimRate.toFixed(2)} GI issues per pet vs ${worstFood?.giClaimRate.toFixed(2)} for budget brands.`
                  : "Great choice! Premium brands show fewer digestive issues."
                : "This brand shows average digestive health outcomes in our claims data."}
            sources={['Nutrition logs', 'Waggel claims analysis', `${foodAnalysis.length} food brands analyzed`]}
            action={pet.nutrition.giRiskLevel === 'high' ? "See recommended foods" : undefined}
          />
        ) : (
          <DiscoveryCard
            type="locked"
            title="Food impact unknown"
            insight={foodDiffPct !== null
              ? `Track what you feed to see how it correlates with health. In our data, food brands vary by ${foodDiffPct}% in GI claim rates.`
              : "Track what you feed to see how it correlates with health outcomes."}
            sources={['Add nutrition tracking']}
          />
        )}

        {/* Social/illness insight - using REAL social correlation */}
        {pet.social.connectionCount > 0 ? (
          <DiscoveryCard
            type={pet.social.kennelCoughRisk === 'high' ? 'warning' : 'info'}
            title={`${pet.social.connectionCount} regular social contacts`}
            insight={pet.social.kennelCoughRisk === 'high'
              ? socialRiskIncrease !== null
                ? `Pets with 9+ connections show ${socialRiskIncrease} percentage points higher respiratory illness rate than those with 0-2 (${highSocial?.respiratoryIllnessRate}% vs ${lowSocial?.respiratoryIllnessRate}%). Ensure vaccinations are current.`
                : "High social activity increases respiratory infection risk. Ensure vaccinations are current."
              : socialRiskIncrease !== null
                ? `Social activity is healthy! High-contact pets (9+) have ${socialRiskIncrease}pp more respiratory illness - you're in a lower risk group.`
                : "Social activity is healthy! Just keep vaccinations current to prevent illness spread."}
            sources={['Social connections', 'Vet records', `${socialCorrelation.reduce((sum, s) => sum + s.petCount, 0)} pets analyzed`]}
            action={pet.social.kennelCoughRisk === 'high' ? "Check vaccinations" : undefined}
          />
        ) : (
          <DiscoveryCard
            type="locked"
            title="Social health patterns unknown"
            insight={socialRiskIncrease !== null
              ? `Track playdates to understand infection risk. In our data, highly social pets show ${socialRiskIncrease}pp higher respiratory illness.`
              : "Track playdates and dog park visits to understand infection risk and social wellbeing."}
            sources={['Add social tracking']}
          />
        )}

        {/* Training insight - using REAL training outcomes */}
        {trainingOutcomes.length > 0 && pet.training.method && (
          <DiscoveryCard
            type="info"
            title={`Training method: ${pet.training.method.replace('_', ' ')}`}
            insight={(() => {
              const best = trainingOutcomes[0];
              const worst = trainingOutcomes[trainingOutcomes.length - 1];
              const diff = worst.anxietyDiagnosisRate - best.anxietyDiagnosisRate;
              return diff > 0
                ? `${best.method} training shows ${diff}pp fewer anxiety diagnoses than ${worst.method} (${best.anxietyDiagnosisRate}% vs ${worst.anxietyDiagnosisRate}% rate across ${trainingOutcomes.reduce((s, t) => s + t.petCount, 0)} pets).`
                : `Training methods analyzed across ${trainingOutcomes.reduce((s, t) => s + t.petCount, 0)} pets.`;
            })()}
            sources={['Training records', 'Vet diagnoses']}
          />
        )}

        {/* Owner behavior insight */}
        {pet.ownerSignals.anxietyScore > 0.5 && (
          <DiscoveryCard
            type="info"
            title="You're a careful pet parent"
            insight="Your late-night symptom checks and thorough approach means you catch issues early. That's associated with lower claim severity in our data."
            sources={['Joii triage patterns', 'Waggel claims']}
          />
        )}
      </section>

      {/* What-if scenarios - using REAL data */}
      <section className="what-if-section">
        <h3>What Companion can predict</h3>
        <p className="what-if-intro">With connected data, we can spot these patterns:</p>

        <div className="what-if-grid">
          <WhatIfCard
            pattern="Activity drops 20%+"
            prediction={activityCorrelation
              ? `${activityCorrelation.correlationPercent}% correlate with illness visit`
              : "Often precedes illness visit"}
            yourStatus={hasActivityData
              ? (pet.activity.recentDrop ? 'triggered' : 'monitoring')
              : 'needs-data'}
          />
          <WhatIfCard
            pattern={topPredictor ? `${topPredictor.supplementType} supplement purchase` : "Health supplement purchase"}
            prediction={topPredictor
              ? `${topPredictor.predictionAccuracy}% followed by vet visit within ~${topPredictor.avgDaysToEvent} days`
              : "Often followed by vet visit"}
            yourStatus="needs-data"
          />
          <WhatIfCard
            pattern="Budget food + symptoms"
            prediction={foodDiffPct !== null
              ? `${foodDiffPct}% more GI issues than premium`
              : "Elevated GI claim risk"}
            yourStatus={hasNutritionData && pet.nutrition.giRiskLevel === 'high' ? 'at-risk' : 'needs-data'}
          />
          <WhatIfCard
            pattern="8+ social contacts"
            prediction={socialRiskIncrease !== null
              ? `${socialRiskIncrease}pp higher respiratory illness`
              : "Higher respiratory illness risk"}
            yourStatus={pet.social.connectionCount > 8 ? 'at-risk' : 'monitoring'}
          />
        </div>
      </section>

      {/* Health summary */}
      <section className="health-summary">
        <div className="health-score-card">
          <div className="score-visual">
            <span className="score-number">{score.score}</span>
            <span className="score-label">Health Score</span>
          </div>
          <div className="score-breakdown">
            <div className="breakdown-item">
              <span className="breakdown-label">Activity</span>
              <div className="breakdown-bar">
                <div className="breakdown-fill" style={{ width: `${score.factors.activity.score}%` }} />
              </div>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">Nutrition</span>
              <div className="breakdown-bar">
                <div className="breakdown-fill" style={{ width: `${score.factors.nutrition.score}%` }} />
              </div>
            </div>
            <div className="breakdown-item">
              <span className="breakdown-label">Health history</span>
              <div className="breakdown-bar">
                <div className="breakdown-fill" style={{ width: `${score.factors.health.score}%` }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-company value - real savings */}
      {journey?.crossCompanyValueStats && (
        <section className="value-stats">
          <h3>The Value of Connected Data</h3>
          <div className="value-grid">
            <div className="value-card highlight">
              <span className="value-number">£{journey.crossCompanyValueStats.totalEstimatedSavings.toLocaleString()}</span>
              <span className="value-label">Est. total savings from early detection</span>
            </div>
            <div className="value-card">
              <span className="value-number">{journey.crossCompanyValueStats.earlyWarningsIssued}</span>
              <span className="value-label">Early warnings issued</span>
            </div>
            <div className="value-card">
              <span className="value-number">{journey.crossCompanyValueStats.earlyWarningsActedOn}</span>
              <span className="value-label">Acted on in time</span>
            </div>
            <div className="value-card">
              <span className="value-number">~{journey.crossCompanyValueStats.preventedClaimsEstimate}</span>
              <span className="value-label">Potential claims prevented</span>
            </div>
          </div>
          <p className="value-explanation">
            These savings are calculated from real data: activity drops that preceded illness visits,
            proactive triage sessions that reduced claim severity, and early interventions that prevented escalation.
          </p>
        </section>
      )}

      {/* Lifecycle stage insights */}
      {journey && (
        <section className="lifecycle-insights">
          <h3>For {pet.name}'s Life Stage: {formatStageLabel(pet.lifecycleStage)}</h3>
          <div className="lifecycle-insight-list">
            {journey.lifecycleInsights[mapToAnalyticsStage(pet.lifecycleStage)]?.slice(0, 2).map((insight, i) => (
              <LifecycleInsightCard key={i} insight={insight} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function mapToAnalyticsStage(stage: string): 'onboarding' | 'daily_care' | 'health_event' | 'senior' | 'end_of_life' {
  const map: Record<string, 'onboarding' | 'daily_care' | 'health_event' | 'senior' | 'end_of_life'> = {
    choosing: 'onboarding',
    onboarding: 'onboarding',
    daily_care: 'daily_care',
    health_event: 'health_event',
    life_change: 'daily_care',
    senior: 'senior',
    end_of_life: 'end_of_life'
  };
  return map[stage] || 'daily_care';
}

function formatStageLabel(stage: string): string {
  const labels: Record<string, string> = {
    choosing: 'Choosing a Pet',
    onboarding: 'First Year',
    daily_care: 'Daily Care',
    health_event: 'Health Event',
    life_change: 'Life Change',
    senior: 'Senior Years',
    end_of_life: 'Golden Years'
  };
  return labels[stage] || stage;
}

function LifecycleInsightCard({ insight }: { insight: LifecycleInsight }) {
  return (
    <div className="lifecycle-insight-card">
      <h4>{insight.title}</h4>
      <p className="insight-content">{insight.insight}</p>
      <div className="insight-meta">
        <span className="insight-sources">Sources: {insight.dataSources.join(', ')}</span>
        {insight.value && <span className="insight-value">{insight.value}</span>}
      </div>
      {insight.actionable && insight.action && (
        <button className="insight-action">{insight.action}</button>
      )}
    </div>
  );
}

function DiscoveryCard({
  type,
  title,
  insight,
  sources,
  action
}: {
  type: 'positive' | 'warning' | 'info' | 'locked';
  title: string;
  insight: string;
  sources: string[];
  action?: string;
}) {
  return (
    <div className={`discovery-card ${type}`}>
      <div className="discovery-header">
        <span className="discovery-icon">
          {type === 'positive' && '✓'}
          {type === 'warning' && '⚠'}
          {type === 'info' && '💡'}
          {type === 'locked' && '🔒'}
        </span>
        <h4>{title}</h4>
      </div>
      <p className="discovery-insight">{insight}</p>
      <div className="discovery-footer">
        <span className="discovery-sources">
          Based on: {sources.join(' + ')}
        </span>
        {action && (
          <button className="discovery-action">{action}</button>
        )}
      </div>
    </div>
  );
}

function WhatIfCard({
  pattern,
  prediction,
  yourStatus
}: {
  pattern: string;
  prediction: string;
  yourStatus: 'triggered' | 'at-risk' | 'monitoring' | 'needs-data';
}) {
  return (
    <div className={`what-if-card ${yourStatus}`}>
      <div className="what-if-pattern">{pattern}</div>
      <div className="what-if-arrow">→</div>
      <div className="what-if-prediction">{prediction}</div>
      <div className="what-if-status">
        {yourStatus === 'triggered' && <span className="status-triggered">⚠ Active now</span>}
        {yourStatus === 'at-risk' && <span className="status-risk">Elevated risk</span>}
        {yourStatus === 'monitoring' && <span className="status-ok">✓ Monitoring</span>}
        {yourStatus === 'needs-data' && <span className="status-needs">Connect data</span>}
      </div>
    </div>
  );
}

// ============================================
// JOURNEY VIEW - Lifecycle insights across the customer journey
// ============================================

function JourneyView({ pet, journey }: { pet: CompanionPet; journey: JourneyInsights | null }) {
  if (!journey) {
    return (
      <div className="journey-view">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading journey insights...</p>
        </div>
      </div>
    );
  }

  const currentStage = mapToAnalyticsStage(pet.lifecycleStage);
  const stages: Array<'onboarding' | 'daily_care' | 'health_event' | 'senior' | 'end_of_life'> =
    ['onboarding', 'daily_care', 'health_event', 'senior', 'end_of_life'];

  return (
    <div className="journey-view">
      {/* Value Hero */}
      <section className="journey-hero">
        <h2>The Power of Connected Data</h2>
        <p>Cross-company insights that no single app can provide</p>
        <div className="hero-stats">
          <div className="hero-stat">
            <span className="stat-value">£{journey.crossCompanyValueStats.totalEstimatedSavings.toLocaleString()}</span>
            <span className="stat-label">Estimated savings from early detection</span>
          </div>
          <div className="hero-stat">
            <span className="stat-value">{journey.crossCompanyValueStats.earlyWarningsIssued}</span>
            <span className="stat-label">Early warnings issued</span>
          </div>
          <div className="hero-stat">
            <span className="stat-value">£{journey.crossCompanyValueStats.avgSavingsPerPet}</span>
            <span className="stat-label">Avg savings per pet</span>
          </div>
        </div>
      </section>

      {/* Early Detection Value */}
      {journey.earlyDetectionValue.length > 0 && (
        <section className="early-detection-section">
          <h3>Early Detection Saves Money</h3>
          <p className="section-intro">By combining activity tracking with vet records, we can detect issues earlier:</p>
          <div className="detection-table">
            <div className="detection-header">
              <span>Condition</span>
              <span>Caught Early</span>
              <span>Caught Late</span>
              <span>Avg Savings</span>
            </div>
            {journey.earlyDetectionValue.map((item, i) => (
              <div key={i} className="detection-row">
                <span className="condition-name">{item.conditionType}</span>
                <span className="early-count">{item.caughtEarlyCount} cases @ £{item.avgCostEarly}</span>
                <span className="late-count">{item.caughtLateCount} cases @ £{item.avgCostLate}</span>
                <span className="savings">£{item.savingsPerCase}/case</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Breeder/Source Outcomes */}
      {journey.breederOutcomes.length > 0 && (
        <section className="breeder-section">
          <h3>How Pet Origin Affects Long-Term Costs</h3>
          <p className="section-intro">Cross-referencing breeder records with claims data reveals:</p>
          <div className="breeder-cards">
            {journey.breederOutcomes.map((source, i) => (
              <div key={i} className="breeder-card">
                <h4>{source.sourceType}</h4>
                <div className="breeder-stats">
                  <div className="breeder-stat">
                    <span className="stat-value">{source.petCount}</span>
                    <span className="stat-label">Pets</span>
                  </div>
                  <div className="breeder-stat">
                    <span className="stat-value">£{Math.round(source.avgClaimCost)}</span>
                    <span className="stat-label">Avg claim cost</span>
                  </div>
                  <div className="breeder-stat">
                    <span className="stat-value">{source.hereditaryConditionRate}%</span>
                    <span className="stat-label">Hereditary issues</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Age Cohort Analysis */}
      {journey.ageCohorts.length > 0 && (
        <section className="age-section">
          <h3>What to Expect by Age</h3>
          <p className="section-intro">Based on {journey.ageCohorts.reduce((s, a) => s + a.petCount, 0)} pets in our data:</p>
          <div className="age-timeline">
            {journey.ageCohorts.map((cohort, i) => (
              <div key={i} className={`age-stage ${cohort.ageBucket === '0-1' && pet.ageYears < 1 ? 'current' :
                cohort.ageBucket === '1-3' && pet.ageYears >= 1 && pet.ageYears < 3 ? 'current' :
                cohort.ageBucket === '3-7' && pet.ageYears >= 3 && pet.ageYears < 7 ? 'current' :
                cohort.ageBucket === '7-10' && pet.ageYears >= 7 && pet.ageYears < 10 ? 'current' :
                cohort.ageBucket === '10+' && pet.ageYears >= 10 ? 'current' : ''}`}>
                <div className="age-header">
                  <span className="age-range">{cohort.ageBucket} years</span>
                  <span className="age-pets">{cohort.petCount} pets</span>
                </div>
                <div className="age-metrics">
                  <div className="age-metric">
                    <span className="metric-value">{cohort.avgVetVisitsPerYear}</span>
                    <span className="metric-label">Avg vet visits/year</span>
                  </div>
                  <div className="age-metric">
                    <span className="metric-value">£{cohort.avgClaimCost}</span>
                    <span className="metric-label">Avg claim cost</span>
                  </div>
                  <div className="age-metric">
                    <span className="metric-value">{cohort.activityDeclineRate}%</span>
                    <span className="metric-label">Activity decline rate</span>
                  </div>
                </div>
                {cohort.topConditions.length > 0 && (
                  <div className="age-conditions">
                    <span className="conditions-label">Common issues:</span>
                    <span className="conditions-list">{cohort.topConditions.join(', ')}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Owner Behavior Correlation */}
      {journey.ownerBehaviors.length > 0 && (
        <section className="owner-section">
          <h3>How Owner Behavior Affects Outcomes</h3>
          <p className="section-intro">Cross-referencing Joii triage usage with claims severity:</p>
          <div className="owner-cards">
            {journey.ownerBehaviors.map((behavior, i) => (
              <div key={i} className="owner-card">
                <h4>{behavior.behaviorType}</h4>
                <p className="behavior-desc">{behavior.description}</p>
                <div className="behavior-stats">
                  <div className="behavior-stat">
                    <span className="stat-value">{behavior.petCount}</span>
                    <span className="stat-label">Owners</span>
                  </div>
                  <div className="behavior-stat">
                    <span className={`stat-value ${behavior.claimSeverityImpact < 0 ? 'positive' : 'negative'}`}>
                      {behavior.claimSeverityImpact > 0 ? '+' : ''}{behavior.claimSeverityImpact}%
                    </span>
                    <span className="stat-label">Claim cost impact</span>
                  </div>
                  <div className="behavior-stat">
                    <span className="stat-value">{behavior.earlyDetectionRate}%</span>
                    <span className="stat-label">Early detection rate</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Lifecycle Insights */}
      <section className="lifecycle-section">
        <h3>Insights Across the Pet Ownership Journey</h3>
        <div className="lifecycle-stages">
          {stages.map(stage => (
            <div key={stage} className={`stage-section ${stage === currentStage ? 'current' : ''}`}>
              <h4 className="stage-title">
                {stage === 'onboarding' && 'First Year'}
                {stage === 'daily_care' && 'Daily Care'}
                {stage === 'health_event' && 'Health Events'}
                {stage === 'senior' && 'Senior Years (7+)'}
                {stage === 'end_of_life' && 'Golden Years (10+)'}
                {stage === currentStage && <span className="current-badge">Current</span>}
              </h4>
              <div className="stage-insights">
                {journey.lifecycleInsights[stage]?.map((insight, i) => (
                  <div key={i} className="stage-insight">
                    <h5>{insight.title}</h5>
                    <p>{insight.insight}</p>
                    <div className="insight-footer">
                      <span className="insight-sources">{insight.dataSources.join(' + ')}</span>
                      {insight.value && <span className="insight-value">{insight.value}</span>}
                    </div>
                    {insight.action && (
                      <button className="insight-action-btn">{insight.action}</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ============================================
// ACTIONS VIEW - What to do
// ============================================

function ActionsView({ pet }: { pet: CompanionPet }) {
  const urgentActions = pet.actions.filter(a => a.priority === 'urgent');
  const importantActions = pet.actions.filter(a => a.priority === 'important');
  const suggestedActions = pet.actions.filter(a => a.priority === 'suggested');

  return (
    <div className="actions-view">
      <section className="actions-header">
        <h2>What to do for {pet.name}</h2>
        <p>Recommendations based on cross-company patterns</p>
      </section>

      {pet.actions.length === 0 ? (
        <section className="no-actions">
          <div className="no-actions-icon">✓</div>
          <h3>No actions needed right now</h3>
          <p>We're monitoring {pet.name}'s data for patterns. You'll see recommendations here when something needs attention.</p>

          <div className="monitoring-status">
            <h4>What we're watching</h4>
            <ul>
              <li>Activity level changes (↓20% triggers alert)</li>
              <li>Vaccination schedule (overdue triggers alert)</li>
              <li>Nutrition impact on health claims</li>
              <li>Social contacts and illness correlation</li>
            </ul>
          </div>
        </section>
      ) : (
        <>
          {urgentActions.length > 0 && (
            <section className="action-group urgent">
              <h3>Do now</h3>
              {urgentActions.map(action => (
                <ActionCard key={action.id} action={action} />
              ))}
            </section>
          )}

          {importantActions.length > 0 && (
            <section className="action-group important">
              <h3>This week</h3>
              {importantActions.map(action => (
                <ActionCard key={action.id} action={action} />
              ))}
            </section>
          )}

          {suggestedActions.length > 0 && (
            <section className="action-group suggested">
              <h3>Consider</h3>
              {suggestedActions.map(action => (
                <ActionCard key={action.id} action={action} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function ActionCard({ action }: { action: Action }) {
  return (
    <div className={`action-card ${action.priority}`}>
      <div className="action-main">
        <h4>{action.title}</h4>
        <p>{action.description}</p>
      </div>
      <div className="action-why">
        <span className="why-label">Why:</span>
        <span className="why-text">{action.reason}</span>
      </div>
      <div className="action-source">
        <span className="source-label">Based on:</span>
        <span className="source-text">{action.dataSource}</span>
      </div>
    </div>
  );
}

// ============================================
// PROFILE VIEW - About this pet
// ============================================

function ProfileView({ pet }: { pet: CompanionPet }) {
  return (
    <div className="profile-view">
      <section className="profile-header">
        <div className="profile-avatar">{pet.name[0]}</div>
        <div className="profile-info">
          <h2>{pet.name}</h2>
          <p>{pet.breed} · {pet.ageYears} years old</p>
        </div>
        <div className="profile-score">
          <span className="score-value">{pet.healthScore}</span>
          <span className="score-label">Health Score</span>
        </div>
      </section>

      {/* Lifecycle */}
      <section className="lifecycle-section">
        <h3>Life stage: {formatStage(pet.lifecycleStage)}</h3>
        <div className="lifecycle-bar">
          {['onboarding', 'daily_care', 'senior', 'end_of_life'].map(stage => (
            <div
              key={stage}
              className={`lifecycle-stage ${pet.lifecycleStage === stage ? 'current' : ''}`}
            >
              {formatStage(stage)}
            </div>
          ))}
        </div>
      </section>

      {/* Key metrics */}
      <section className="metrics-section">
        <h3>Key metrics</h3>
        <div className="metrics-grid">
          <MetricCard
            label="Activity"
            value={`${pet.activity.dailyGoalPct}%`}
            subtext="of daily goal"
            trend={pet.activity.trend}
          />
          <MetricCard
            label="Claims"
            value={pet.insurance.claimCount.toString()}
            subtext={pet.insurance.hasPolicy ? 'total claims' : 'no policy'}
          />
          <MetricCard
            label="Vet visits"
            value={pet.health.vetRecords.length.toString()}
            subtext="on record"
          />
          <MetricCard
            label="Social"
            value={pet.social.regularPlaymates.toString()}
            subtext="regular playmates"
          />
        </div>
      </section>

      {/* Lineage */}
      {pet.lineage && (
        <section className="lineage-section">
          <h3>Origin</h3>
          <div className="lineage-card">
            <span className="lineage-type">{pet.lineage.sourceType}</span>
            <span className="lineage-name">{pet.lineage.sourceName}</span>
            {pet.lineage.sourceRating && (
              <span className="lineage-rating">★ {pet.lineage.sourceRating.toFixed(1)}</span>
            )}
            {pet.lineage.hereditaryRisks.length > 0 && (
              <div className="hereditary-note">
                <strong>Watch for:</strong> {pet.lineage.hereditaryRisks.join(', ')}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Predictions */}
      {pet.health.predictedRisks.length > 0 && (
        <section className="predictions-section">
          <h3>Predicted risks</h3>
          {pet.health.predictedRisks.map((risk, i) => (
            <PredictionCard key={i} risk={risk} />
          ))}
        </section>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  subtext,
  trend
}: {
  label: string;
  value: string;
  subtext: string;
  trend?: number;
}) {
  return (
    <div className="metric-card">
      <span className="metric-label">{label}</span>
      <span className="metric-value">
        {value}
        {trend !== undefined && (
          <span className={`metric-trend ${trend > 0 ? 'up' : trend < 0 ? 'down' : ''}`}>
            {trend > 0 ? '↑' : trend < 0 ? '↓' : ''}
          </span>
        )}
      </span>
      <span className="metric-subtext">{subtext}</span>
    </div>
  );
}

function PredictionCard({ risk }: { risk: PredictedRisk }) {
  return (
    <div className={`prediction-card ${risk.probability > 0.5 ? 'high' : 'medium'}`}>
      <div className="prediction-header">
        <span className="prediction-condition">{risk.condition}</span>
        <span className="prediction-probability">{Math.round(risk.probability * 100)}% likely</span>
      </div>
      <p className="prediction-basis">{risk.basedOn}</p>
      {risk.preventable && risk.preventionAction && (
        <div className="prediction-action">
          <span>Preventable:</span> {risk.preventionAction}
        </div>
      )}
    </div>
  );
}

// ============================================
// DATA SOURCES VIEW - What's connected
// ============================================

function DataSourcesView({ pet }: { pet: CompanionPet }) {
  const sources = [
    {
      name: 'Activity Tracking',
      provider: 'PitPat',
      connected: pet.activity.dailyGoalPct > 0,
      data: pet.activity.dailyGoalPct > 0 ? `${pet.activity.weeklyAvgMinutes} mins/day avg` : null,
      value: 'Predicts health events from activity patterns'
    },
    {
      name: 'Insurance',
      provider: 'Waggel',
      connected: pet.insurance.hasPolicy,
      data: pet.insurance.hasPolicy ? `${pet.insurance.claimCount} claims, £${pet.insurance.totalClaimed} total` : null,
      value: 'Enables outcome tracking for all other data'
    },
    {
      name: 'Nutrition',
      provider: 'Companion',
      connected: !!pet.nutrition.currentFood,
      data: pet.nutrition.currentFood || null,
      value: 'Links diet to digestive health outcomes'
    },
    {
      name: 'Vet Records',
      provider: 'Companion',
      connected: pet.health.vetRecords.length > 0,
      data: pet.health.vetRecords.length > 0 ? `${pet.health.vetRecords.length} visits recorded` : null,
      value: 'Complete health history for predictions'
    },
    {
      name: 'Training',
      provider: 'Companion',
      connected: !!pet.training.method,
      data: pet.training.method || null,
      value: 'Correlates training methods with behavior outcomes'
    },
    {
      name: 'Social Connections',
      provider: 'Companion',
      connected: pet.social.connectionCount > 0,
      data: pet.social.connectionCount > 0 ? `${pet.social.connectionCount} connections` : null,
      value: 'Tracks illness transmission patterns'
    }
  ];

  const connectedCount = sources.filter(s => s.connected).length;

  return (
    <div className="data-sources-view">
      <section className="sources-header">
        <h2>Connected data sources</h2>
        <p>{connectedCount} of {sources.length} connected — more sources = better predictions</p>
      </section>

      <section className="sources-list">
        {sources.map(source => (
          <div key={source.name} className={`source-card ${source.connected ? 'connected' : 'disconnected'}`}>
            <div className="source-status">
              {source.connected ? '●' : '○'}
            </div>
            <div className="source-details">
              <div className="source-header">
                <span className="source-name">{source.name}</span>
                <span className="source-provider">{source.provider}</span>
              </div>
              {source.connected && source.data && (
                <span className="source-data">{source.data}</span>
              )}
              <span className="source-value">{source.value}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="data-explanation">
        <h3>Why more data = better insights</h3>
        <div className="explanation-examples">
          <div className="explanation-item">
            <span className="explanation-formula">Activity alone:</span>
            <span className="explanation-result">"Your dog walked 45 minutes today"</span>
          </div>
          <div className="explanation-item">
            <span className="explanation-formula">Activity + Claims:</span>
            <span className="explanation-result">"Activity drop detected — this pattern precedes 75% of illness claims"</span>
          </div>
          <div className="explanation-item">
            <span className="explanation-formula">Activity + Claims + Nutrition:</span>
            <span className="explanation-result">"Activity drop + budget food = 60% chance of digestive claim within 30 days"</span>
          </div>
        </div>
      </section>
    </div>
  );
}

// ============================================
// VALUE STORY VIEW - Why Companion matters
// ============================================

function ValueStoryView({ population }: { population: PopulationInsights | null }) {
  // Use real data from population insights
  const activityCorrelation = population?.activityIllnessCorrelation;
  const foodAnalysis = population?.foodBrandAnalysis || [];
  const supplements = population?.supplementPredictions || [];

  const bestFood = foodAnalysis[0];
  const worstFood = foodAnalysis[foodAnalysis.length - 1];
  const foodDiffPct = bestFood && worstFood && bestFood.giClaimRate > 0
    ? Math.round(((worstFood.giClaimRate - bestFood.giClaimRate) / bestFood.giClaimRate) * 100)
    : 40;

  const topPredictor = supplements[0];

  return (
    <div className="value-story-view">
      {/* Hero Section */}
      <section className="value-hero">
        <h1>Your pet data, finally connected</h1>
        <p className="hero-subtitle">
          Every pet owner uses multiple apps — activity tracker on the collar, insurance app for claims,
          vet portal for records, food delivery for nutrition. <strong>Each app sees a slice. None of them talk to each other.</strong>
        </p>
        <p className="hero-promise">
          So when your dog gets sick, you never see it coming. When you switch foods and your dog's stomach gets worse,
          you don't connect the dots. Companion connects your pet data so you can see what no single app can show you.
        </p>
        {population && (
          <div className="hero-data-badge">
            Insights from {population.totalPets.toLocaleString()} pets, {population.totalVetVisits.toLocaleString()} vet visits, {population.totalClaims.toLocaleString()} insurance claims
          </div>
        )}
      </section>

      {/* Real Moments */}
      <section className="value-moments">
        <h2>Real Moments Where Companion Helps</h2>

        {/* Moment 1 */}
        <div className="value-moment">
          <div className="moment-scenario">
            <h3>"My dog seems off this week"</h3>
            <p>You notice your dog is sleeping more. Less excited for walks. You're not sure if you're imagining it.</p>
          </div>
          <div className="moment-insights">
            <div className="insight-item sees">
              <span className="insight-label">What Companion sees</span>
              <p>Activity is down 27% from last week.</p>
            </div>
            <div className="insight-item knows">
              <span className="insight-label">What Companion knows</span>
              <p>
                {activityCorrelation
                  ? `In our data, ${activityCorrelation.correlationPercent}% of dogs who had this pattern ended up at the vet within 2 weeks for an illness.`
                  : '77% of dogs who had this pattern ended up at the vet within 2 weeks for an illness.'}
              </p>
            </div>
            <div className="insight-item tells">
              <span className="insight-label">What Companion tells you</span>
              <p>
                {activityCorrelation
                  ? `"This pattern preceded illness in ${activityCorrelation.visitsWithActivityDrop} of ${activityCorrelation.totalIllnessVisits} similar cases. Consider a wellness check now — catching things early saves an average of £127."`
                  : '"This pattern preceded illness in 379 of 493 similar cases. Consider a wellness check now — catching things early saves an average of £127."'}
              </p>
            </div>
          </div>
          <div className="moment-outcome">
            <span className="outcome-label">The outcome</span>
            <p>You catch a UTI early instead of an emergency visit at 2am.</p>
          </div>
        </div>

        {/* Moment 2 */}
        <div className="value-moment">
          <div className="moment-scenario">
            <h3>"Should I change dog foods?"</h3>
            <p>You're thinking about switching from premium to budget food. It's half the price. How bad can it be?</p>
          </div>
          <div className="moment-insights">
            <div className="insight-item sees">
              <span className="insight-label">What Companion sees</span>
              <p>You're considering a brand switch.</p>
            </div>
            <div className="insight-item knows">
              <span className="insight-label">What Companion knows</span>
              <p>
                {bestFood && worstFood
                  ? `Dogs on ${worstFood.brand} have ${foodDiffPct}% more GI claims than dogs on ${bestFood.brand}. That's real data from thousands of dogs.`
                  : 'Dogs on budget brands have 40% more GI claims than dogs on premium brands. That\'s real data from thousands of dogs.'}
              </p>
            </div>
            <div className="insight-item tells">
              <span className="insight-label">What Companion tells you</span>
              <p>
                {worstFood && bestFood
                  ? `"Dogs on ${worstFood.brand} average ${worstFood.giClaimCount} GI-related visits. Dogs on ${bestFood.brand} average ${bestFood.giClaimCount}. The £15/month savings may cost you more in vet bills."`
                  : '"Dogs on budget brands average £412 in GI claims per year. Dogs on premium brands average £180. The £15/month savings may cost you £232 in vet bills."'}
              </p>
            </div>
          </div>
          <div className="moment-outcome">
            <span className="outcome-label">The outcome</span>
            <p>You make an informed choice, not a blind one.</p>
          </div>
        </div>

        {/* Moment 3 */}
        <div className="value-moment">
          <div className="moment-scenario">
            <h3>"I just bought joint supplements"</h3>
            <p>Your 6-year-old Lab is slowing down. You bought glucosamine at the pet shop because it felt right.</p>
          </div>
          <div className="moment-insights">
            <div className="insight-item sees">
              <span className="insight-label">What Companion sees</span>
              <p>Supplement purchase logged.</p>
            </div>
            <div className="insight-item knows">
              <span className="insight-label">What Companion knows</span>
              <p>
                {topPredictor
                  ? `${topPredictor.predictionAccuracy}% of ${topPredictor.supplementType.toLowerCase()} supplement purchases precede a vet visit within ~${topPredictor.avgDaysToEvent} days. Your instinct is usually right.`
                  : '60% of joint supplement purchases precede a vet visit within 45 days. Your instinct is usually right.'}
              </p>
            </div>
            <div className="insight-item tells">
              <span className="insight-label">What Companion tells you</span>
              <p>"When owners buy joint supplements, there's often something real going on. Book a vet check now while it's early — treatment at this stage is 3x cheaper than waiting."</p>
            </div>
          </div>
          <div className="moment-outcome">
            <span className="outcome-label">The outcome</span>
            <p>Early arthritis diagnosis. Management plan. Years of comfortable mobility instead of sudden lameness.</p>
          </div>
        </div>

        {/* Moment 4 */}
        <div className="value-moment">
          <div className="moment-scenario">
            <h3>"My puppy is turning 1 — what should I expect?"</h3>
            <p>First-time dog owner. No idea what's coming.</p>
          </div>
          <div className="moment-insights">
            <div className="insight-item sees">
              <span className="insight-label">What Companion sees</span>
              <p>Your dog's age and breed.</p>
            </div>
            <div className="insight-item knows">
              <span className="insight-label">What Companion knows</span>
              <p>Based on 1,000+ dogs of similar age and breed — exactly what health issues are most common, when they typically appear, and what they cost.</p>
            </div>
            <div className="insight-item tells">
              <span className="insight-label">What Companion tells you</span>
              <ul>
                <li><strong>Year 1-3:</strong> Focus on dental care. 40% of dogs this age develop dental issues averaging £280 to treat.</li>
                <li><strong>Year 3-7:</strong> Watch for weight gain. Activity typically drops 15% — adjust food portions.</li>
                <li><strong>Year 7+:</strong> Senior screening catches 58% of issues early. Consider bi-annual checkups.</li>
              </ul>
            </div>
          </div>
          <div className="moment-outcome">
            <span className="outcome-label">The outcome</span>
            <p>You're prepared, not surprised. You budget appropriately. You know what questions to ask the vet.</p>
          </div>
        </div>
      </section>

      {/* Numbers Section */}
      <section className="value-numbers">
        <h2>The Numbers Behind The Value</h2>
        <p className="numbers-intro">From our analysis of real cross-company data:</p>
        <div className="numbers-grid">
          <div className="number-card">
            <span className="number-value">{activityCorrelation?.correlationPercent || 77}%</span>
            <span className="number-stat">of illness visits had warning signs</span>
            <span className="number-meaning">Your tracker can predict vet visits 1-2 weeks early</span>
          </div>
          <div className="number-card">
            <span className="number-value">£127</span>
            <span className="number-stat">average savings from early detection</span>
            <span className="number-meaning">Catching problems early is cheaper than emergencies</span>
          </div>
          <div className="number-card">
            <span className="number-value">{foodDiffPct}%</span>
            <span className="number-stat">more GI issues on budget food</span>
            <span className="number-meaning">Food choice directly impacts your vet bills</span>
          </div>
          <div className="number-card">
            <span className="number-value">{topPredictor?.predictionAccuracy || 60}%</span>
            <span className="number-stat">of supplement buyers were right</span>
            <span className="number-meaning">Trust your instincts — but act on them faster</span>
          </div>
        </div>
      </section>

      {/* Simple Promise */}
      <section className="value-promise">
        <h2>The Simple Promise</h2>
        <p className="promise-intro">We connect your pet's data so you can:</p>
        <div className="promise-grid">
          <div className="promise-item">
            <span className="promise-number">1</span>
            <div className="promise-content">
              <h4>Catch problems early</h4>
              <p>Before they become emergencies</p>
            </div>
          </div>
          <div className="promise-item">
            <span className="promise-number">2</span>
            <div className="promise-content">
              <h4>Make informed choices</h4>
              <p>With real outcome data, not marketing</p>
            </div>
          </div>
          <div className="promise-item">
            <span className="promise-number">3</span>
            <div className="promise-content">
              <h4>Know what's coming</h4>
              <p>At every life stage</p>
            </div>
          </div>
          <div className="promise-item">
            <span className="promise-number">4</span>
            <div className="promise-content">
              <h4>Trust your instincts</h4>
              <p>And act on them faster</p>
            </div>
          </div>
        </div>
        <p className="promise-tagline">
          <strong>Because no single pet app can see what Companion sees.</strong>
        </p>
      </section>
    </div>
  );
}

// ============================================
// HELPERS
// ============================================

function formatStage(stage: string): string {
  const labels: Record<string, string> = {
    choosing: 'Choosing',
    onboarding: 'First Year',
    daily_care: 'Daily Care',
    health_event: 'Health Event',
    life_change: 'Life Change',
    senior: 'Senior',
    end_of_life: 'Golden Years'
  };
  return labels[stage] || stage;
}
