/**
 * Companion - The Pet Ownership Platform
 *
 * Redesigned to clearly communicate:
 * 1. WHY this exists (cross-company data = better decisions)
 * 2. WHAT to do (actionable insights)
 * 3. The VALUE of combining data sources
 */

import { useState, useEffect } from 'react';
import {
  fetchCompanionPets,
  calculateDailyScore,
  CompanionPet,
  DailyScore,
  Action,
  PredictedRisk
} from '../lib/companionData';
import './Companion.css';

// ============================================
// MAIN APP
// ============================================

export function Companion() {
  const [pets, setPets] = useState<CompanionPet[]>([]);
  const [selectedPet, setSelectedPet] = useState<CompanionPet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'insights' | 'actions' | 'profile' | 'data'>('insights');
  const [showWelcome, setShowWelcome] = useState(true);

  useEffect(() => {
    loadPets();
  }, []);

  async function loadPets() {
    try {
      setLoading(true);
      const data = await fetchCompanionPets();
      setPets(data);
      if (data.length > 0) {
        setSelectedPet(data[0]);
      }
    } catch (err) {
      setError('Failed to load pet data');
      console.error(err);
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

  if (error || pets.length === 0) {
    return (
      <div className="companion-app">
        <EmptyState />
      </div>
    );
  }

  const dailyScore = selectedPet ? calculateDailyScore(selectedPet) : null;

  return (
    <div className="companion-app">
      {showWelcome && <WelcomeOverlay onDismiss={() => setShowWelcome(false)} />}

      <header className="companion-header">
        <div className="header-left">
          <h1 className="app-title">Companion</h1>
          <span className="app-tagline">See what no single app can show you</span>
        </div>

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
              className={`nav-item ${view === 'insights' ? 'active' : ''}`}
              onClick={() => setView('insights')}
            >
              Insights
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
            {view === 'insights' && dailyScore && (
              <InsightsView pet={selectedPet} score={dailyScore} />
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

function WelcomeOverlay({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="welcome-overlay">
      <div className="welcome-content">
        <h1>Your pet data, finally connected</h1>
        <p className="welcome-lead">
          Activity trackers, insurance, vet records, nutrition — each app sees a piece.
          <strong> Companion sees the whole picture.</strong>
        </p>

        <div className="welcome-examples">
          <div className="welcome-example">
            <span className="example-icon">📉</span>
            <div>
              <strong>Activity dropped 20% last week?</strong>
              <p>We know that pattern precedes 75% of illness-related vet visits. Time for a check-up.</p>
            </div>
          </div>

          <div className="welcome-example">
            <span className="example-icon">🥗</span>
            <div>
              <strong>Switched to budget food last month?</strong>
              <p>Dogs on that brand have 40% more digestive claims. Worth reconsidering.</p>
            </div>
          </div>

          <div className="welcome-example">
            <span className="example-icon">💊</span>
            <div>
              <strong>Bought joint supplements recently?</strong>
              <p>60% of owners who buy those end up at the vet within 45 days. Book early, skip the wait.</p>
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
  return (
    <div className="pet-selector">
      {pets.map(pet => (
        <button
          key={pet.id}
          className={`pet-chip ${selected?.id === pet.id ? 'selected' : ''}`}
          onClick={() => onSelect(pet)}
        >
          <span className="pet-avatar">{pet.name[0]}</span>
          <span className="pet-name">{pet.name}</span>
          {pet.actions.filter(a => a.priority === 'urgent').length > 0 && (
            <span className="pet-alert">!</span>
          )}
        </button>
      ))}
    </div>
  );
}

// ============================================
// INSIGHTS VIEW - The main value prop
// ============================================

function InsightsView({ pet, score }: { pet: CompanionPet; score: DailyScore }) {
  // Calculate what cross-company insights we can show
  const hasActivityData = pet.activity.dailyGoalPct > 0;
  const hasInsuranceData = pet.insurance.hasPolicy;
  const hasNutritionData = !!pet.nutrition.currentFood;
  const hasVetData = pet.health.vetRecords.length > 0;
  const connectedSources = [hasActivityData, hasInsuranceData, hasNutritionData, hasVetData].filter(Boolean).length;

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
        </div>
      </section>

      {/* Key discoveries */}
      <section className="discoveries">
        <h3>Discoveries for {pet.name}</h3>

        {/* Activity insight */}
        {hasActivityData && (
          <DiscoveryCard
            type={pet.activity.recentDrop ? 'warning' : 'positive'}
            title={pet.activity.recentDrop
              ? `Activity down ${pet.activity.dropPercent}% this week`
              : `Activity on track at ${pet.activity.dailyGoalPct}%`}
            insight={pet.activity.recentDrop
              ? "This pattern precedes 75% of illness-related vet visits. Consider a wellness check."
              : "Consistent activity correlates with 34% fewer health claims. Keep it up!"}
            sources={['PitPat activity', 'Waggel claims data']}
            action={pet.activity.recentDrop ? "Schedule vet check" : undefined}
          />
        )}

        {/* Nutrition insight */}
        {hasNutritionData ? (
          <DiscoveryCard
            type={pet.nutrition.giRiskLevel === 'high' ? 'warning' : 'info'}
            title={`Currently feeding ${pet.nutrition.currentFood}`}
            insight={pet.nutrition.giRiskLevel === 'high'
              ? "This brand correlates with 40% more digestive claims in our data. Premium brands show significantly fewer GI issues."
              : pet.nutrition.giRiskLevel === 'low'
                ? "Great choice! This brand correlates with 35% fewer digestive claims compared to average."
                : "This brand shows average digestive health outcomes in our claims data."}
            sources={['Nutrition logs', 'Waggel claims analysis']}
            action={pet.nutrition.giRiskLevel === 'high' ? "See recommended foods" : undefined}
          />
        ) : (
          <DiscoveryCard
            type="locked"
            title="Food impact unknown"
            insight="Track what you feed to see how it correlates with health outcomes. Some brands show 40% fewer digestive claims than others."
            sources={['Add nutrition tracking']}
          />
        )}

        {/* Social/illness insight */}
        {pet.social.connectionCount > 0 ? (
          <DiscoveryCard
            type={pet.social.kennelCoughRisk === 'high' ? 'warning' : 'info'}
            title={`${pet.social.connectionCount} regular social contacts`}
            insight={pet.social.kennelCoughRisk === 'high'
              ? "High social activity increases respiratory infection risk by 25%. Ensure vaccinations are current."
              : "Social activity is healthy! Just keep vaccinations current to prevent illness spread."}
            sources={['Social connections', 'Vet records', 'Claims data']}
            action={pet.social.kennelCoughRisk === 'high' ? "Check vaccinations" : undefined}
          />
        ) : (
          <DiscoveryCard
            type="locked"
            title="Social health patterns unknown"
            insight="Track playdates and dog park visits to understand infection risk and social wellbeing."
            sources={['Add social tracking']}
          />
        )}

        {/* Owner behavior insight */}
        {pet.ownerSignals.anxietyScore > 0.5 && (
          <DiscoveryCard
            type="info"
            title="You're a careful pet parent"
            insight="Your late-night symptom checks and thorough approach means you catch issues early. That's associated with 20% lower claim severity."
            sources={['Joii triage patterns', 'Waggel claims']}
          />
        )}
      </section>

      {/* What-if scenarios */}
      <section className="what-if-section">
        <h3>What Companion can predict</h3>
        <p className="what-if-intro">With connected data, we can spot these patterns:</p>

        <div className="what-if-grid">
          <WhatIfCard
            pattern="Activity drops 20%+"
            prediction="75% chance of vet visit within 2 weeks"
            yourStatus={hasActivityData
              ? (pet.activity.recentDrop ? 'triggered' : 'monitoring')
              : 'needs-data'}
          />
          <WhatIfCard
            pattern="Joint supplement purchase"
            prediction="60% have related vet visit within 45 days"
            yourStatus="needs-data"
          />
          <WhatIfCard
            pattern="Budget food + GI symptoms"
            prediction="Digestive claim likely within 30 days"
            yourStatus={hasNutritionData && pet.nutrition.giRiskLevel === 'high' ? 'at-risk' : 'needs-data'}
          />
          <WhatIfCard
            pattern="8+ social contacts"
            prediction="25% higher respiratory illness risk"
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
