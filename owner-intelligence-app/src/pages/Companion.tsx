/**
 * Companion - The Pet Ownership Platform
 *
 * A consumer-facing app that unifies all pet data into actionable insights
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
  const [view, setView] = useState<'daily' | 'profile' | 'predictions' | 'journey'>('daily');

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
          <p>Loading your pets...</p>
        </div>
      </div>
    );
  }

  if (error || pets.length === 0) {
    return (
      <div className="companion-app">
        <div className="empty-state">
          <h2>No pets found</h2>
          <p>Connect your PitPat, Waggel, or Joii account to get started.</p>
        </div>
      </div>
    );
  }

  const dailyScore = selectedPet ? calculateDailyScore(selectedPet) : null;

  return (
    <div className="companion-app">
      <header className="companion-header">
        <div className="header-left">
          <h1 className="app-title">Companion</h1>
        </div>

        {pets.length > 1 && (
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
              className={`nav-item ${view === 'daily' ? 'active' : ''}`}
              onClick={() => setView('daily')}
            >
              Today
            </button>
            <button
              className={`nav-item ${view === 'profile' ? 'active' : ''}`}
              onClick={() => setView('profile')}
            >
              Profile
            </button>
            <button
              className={`nav-item ${view === 'predictions' ? 'active' : ''}`}
              onClick={() => setView('predictions')}
            >
              Predictions
            </button>
            <button
              className={`nav-item ${view === 'journey' ? 'active' : ''}`}
              onClick={() => setView('journey')}
            >
              Journey
            </button>
          </nav>

          <main className="companion-main">
            {view === 'daily' && dailyScore && (
              <DailyView pet={selectedPet} score={dailyScore} />
            )}
            {view === 'profile' && (
              <ProfileView pet={selectedPet} />
            )}
            {view === 'predictions' && (
              <PredictionsView pet={selectedPet} />
            )}
            {view === 'journey' && (
              <JourneyView pet={selectedPet} />
            )}
          </main>
        </>
      )}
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
// DAILY VIEW
// ============================================

function DailyView({ pet, score }: { pet: CompanionPet; score: DailyScore }) {
  return (
    <div className="daily-view">
      {/* Hero Score */}
      <section className="score-hero">
        <div className="score-ring" data-score={score.score}>
          <svg viewBox="0 0 100 100">
            <circle
              className="score-bg"
              cx="50" cy="50" r="45"
              fill="none"
              strokeWidth="8"
            />
            <circle
              className="score-fill"
              cx="50" cy="50" r="45"
              fill="none"
              strokeWidth="8"
              strokeDasharray={`${score.score * 2.83} 283`}
              strokeLinecap="round"
            />
          </svg>
          <div className="score-value">
            <span className="score-number">{score.score}</span>
            <span className="score-trend">
              {score.trend === 'up' ? '↑' : score.trend === 'down' ? '↓' : '→'}
            </span>
          </div>
        </div>
        <h2 className="pet-greeting">
          {pet.name}'s day
        </h2>
        <p className="todays-focus">{score.todaysFocus}</p>
      </section>

      {/* Score Breakdown */}
      <section className="score-factors">
        <ScoreFactor
          label="Activity"
          score={score.factors.activity.score}
          status={score.factors.activity.label}
          icon="🏃"
        />
        <ScoreFactor
          label="Nutrition"
          score={score.factors.nutrition.score}
          status={score.factors.nutrition.label}
          icon="🥗"
        />
        <ScoreFactor
          label="Health"
          score={score.factors.health.score}
          status={score.factors.health.label}
          icon="❤️"
        />
        <ScoreFactor
          label="Social"
          score={score.factors.social.score}
          status={score.factors.social.label}
          icon="🐕"
        />
      </section>

      {/* Actions */}
      {pet.actions.length > 0 && (
        <section className="actions-section">
          <h3>Do this now</h3>
          <div className="actions-list">
            {pet.actions.map(action => (
              <ActionCard key={action.id} action={action} />
            ))}
          </div>
        </section>
      )}

      {/* Quick Stats */}
      <section className="quick-stats">
        <div className="stat">
          <span className="stat-value">{pet.activity.dailyGoalPct}%</span>
          <span className="stat-label">Today's goal</span>
        </div>
        <div className="stat">
          <span className="stat-value">{pet.activity.weeklyAvgMinutes}</span>
          <span className="stat-label">Avg mins/day</span>
        </div>
        <div className="stat">
          <span className="stat-value">{pet.social.regularPlaymates}</span>
          <span className="stat-label">Playmates</span>
        </div>
      </section>
    </div>
  );
}

function ScoreFactor({
  label,
  score,
  status,
  icon
}: {
  label: string;
  score: number;
  status: string;
  icon: string;
}) {
  const level = score >= 80 ? 'good' : score >= 60 ? 'ok' : 'alert';

  return (
    <div className={`score-factor ${level}`}>
      <span className="factor-icon">{icon}</span>
      <div className="factor-bar">
        <div className="factor-fill" style={{ width: `${score}%` }} />
      </div>
      <div className="factor-info">
        <span className="factor-label">{label}</span>
        <span className="factor-status">{status}</span>
      </div>
    </div>
  );
}

function ActionCard({ action }: { action: Action }) {
  return (
    <div className={`action-card ${action.priority}`}>
      <div className="action-header">
        <span className={`action-priority ${action.priority}`}>
          {action.priority === 'urgent' ? '!' : action.priority === 'important' ? '•' : '○'}
        </span>
        <h4>{action.title}</h4>
      </div>
      <p className="action-description">{action.description}</p>
      <p className="action-reason">
        <span className="reason-icon">💡</span>
        {action.reason}
      </p>
      <span className="action-source">{action.dataSource}</span>
    </div>
  );
}

// ============================================
// PROFILE VIEW
// ============================================

function ProfileView({ pet }: { pet: CompanionPet }) {
  return (
    <div className="profile-view">
      {/* Pet Header */}
      <section className="pet-header">
        <div className="pet-avatar-large">{pet.name[0]}</div>
        <div className="pet-info">
          <h2>{pet.name}</h2>
          <p className="pet-meta">{pet.breed} · {pet.ageYears} years old</p>
          <span className={`health-badge score-${Math.floor(pet.healthScore / 20)}`}>
            Health Score: {pet.healthScore}
          </span>
        </div>
      </section>

      {/* Data Sources */}
      <section className="data-sources">
        <h3>Connected data</h3>
        <div className="source-grid">
          <DataSourceCard
            name="Activity"
            source="PitPat"
            connected={true}
            summary={`${pet.activity.dailyGoalPct}% daily goal`}
          />
          <DataSourceCard
            name="Insurance"
            source="Waggel"
            connected={pet.insurance.hasPolicy}
            summary={pet.insurance.hasPolicy ? `${pet.insurance.claimCount} claims` : 'Not connected'}
          />
          <DataSourceCard
            name="Nutrition"
            source="Companion"
            connected={!!pet.nutrition.currentFood}
            summary={pet.nutrition.currentFood || 'Not tracked'}
          />
          <DataSourceCard
            name="Vet Records"
            source="Companion"
            connected={!!pet.health.lastVetVisit}
            summary={pet.health.lastVetVisit ? `Last: ${formatDate(pet.health.lastVetVisit)}` : 'No records'}
          />
        </div>
      </section>

      {/* Lineage */}
      {pet.lineage && (
        <section className="lineage-section">
          <h3>Origin</h3>
          <div className="lineage-card">
            <div className="lineage-header">
              <span className="source-type">{pet.lineage.sourceType}</span>
              <span className="source-name">{pet.lineage.sourceName}</span>
              {pet.lineage.sourceRating && (
                <span className="source-rating">★ {pet.lineage.sourceRating.toFixed(1)}</span>
              )}
            </div>
            {pet.lineage.hereditaryRisks.length > 0 && (
              <div className="hereditary-risks">
                <span className="risk-label">Hereditary factors:</span>
                {pet.lineage.hereditaryRisks.map(risk => (
                  <span key={risk} className="risk-tag">{risk.replace('_', ' ')}</span>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Health Timeline */}
      <section className="health-timeline">
        <h3>Health history</h3>
        {pet.health.vetRecords.length > 0 ? (
          <div className="timeline">
            {pet.health.vetRecords.slice(0, 5).map((record, i) => (
              <div key={i} className={`timeline-item ${record.severity}`}>
                <span className="timeline-date">{formatDate(record.date)}</span>
                <div className="timeline-content">
                  <span className="timeline-type">{record.type}</span>
                  <span className="timeline-diagnosis">{record.diagnosis}</span>
                  {record.hadActivityDrop && (
                    <span className="activity-drop-badge">Activity drop detected before visit</span>
                  )}
                </div>
                <span className="timeline-cost">£{record.cost}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-timeline">No vet records yet</p>
        )}
      </section>

      {/* Vaccinations */}
      <section className="vaccinations-section">
        <h3>Vaccinations</h3>
        {pet.health.upcomingVaccinations.length > 0 ? (
          <div className="vaccination-list">
            {pet.health.upcomingVaccinations.map(vax => (
              <div
                key={vax.name}
                className={`vaccination-item ${vax.overdueDays > 0 ? 'overdue' : 'upcoming'}`}
              >
                <span className="vax-name">{vax.name}</span>
                <span className="vax-status">
                  {vax.overdueDays > 0
                    ? `${vax.overdueDays} days overdue`
                    : `Due ${formatDate(vax.dueDate)}`}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="all-current">All vaccinations current</p>
        )}
      </section>

      {/* Owner Signals */}
      <section className="owner-signals">
        <h3>Owner insights</h3>
        <p className="signals-note">Based on cross-company behavior patterns</p>
        <div className="signals-grid">
          <SignalMeter label="Engagement" value={pet.ownerSignals.engagementScore} />
          <SignalMeter label="Compliance" value={pet.ownerSignals.complianceScore} />
          <SignalMeter label="Anxiety level" value={pet.ownerSignals.anxietyScore} inverted />
        </div>
      </section>
    </div>
  );
}

function DataSourceCard({
  name,
  source,
  connected,
  summary
}: {
  name: string;
  source: string;
  connected: boolean;
  summary: string;
}) {
  return (
    <div className={`data-source-card ${connected ? 'connected' : 'disconnected'}`}>
      <div className="source-header">
        <span className="source-name">{name}</span>
        <span className="source-provider">{source}</span>
      </div>
      <span className="source-summary">{summary}</span>
      <span className={`connection-status ${connected ? 'on' : 'off'}`}>
        {connected ? '●' : '○'}
      </span>
    </div>
  );
}

function SignalMeter({ label, value, inverted }: { label: string; value: number; inverted?: boolean }) {
  const displayValue = Math.round(value * 100);
  const level = inverted
    ? (value < 0.3 ? 'good' : value < 0.6 ? 'ok' : 'alert')
    : (value >= 0.7 ? 'good' : value >= 0.4 ? 'ok' : 'alert');

  return (
    <div className={`signal-meter ${level}`}>
      <span className="signal-label">{label}</span>
      <div className="signal-bar">
        <div className="signal-fill" style={{ width: `${displayValue}%` }} />
      </div>
      <span className="signal-value">{displayValue}%</span>
    </div>
  );
}

// ============================================
// PREDICTIONS VIEW
// ============================================

function PredictionsView({ pet }: { pet: CompanionPet }) {
  const risks = pet.health.predictedRisks;

  return (
    <div className="predictions-view">
      <section className="predictions-header">
        <h2>What's ahead for {pet.name}</h2>
        <p className="predictions-intro">
          Based on activity patterns, nutrition, genetics, and cross-company health data
        </p>
      </section>

      {risks.length > 0 ? (
        <section className="risks-list">
          {risks.map((risk, i) => (
            <RiskCard key={i} risk={risk} />
          ))}
        </section>
      ) : (
        <section className="no-risks">
          <div className="no-risks-icon">✓</div>
          <h3>Looking good!</h3>
          <p>No elevated risks detected based on current data</p>
        </section>
      )}

      <section className="prediction-explainer">
        <h3>How predictions work</h3>
        <div className="explainer-cards">
          <div className="explainer-card">
            <span className="explainer-icon">📊</span>
            <h4>Activity patterns</h4>
            <p>A 20%+ drop in activity precedes 75% of illness vet visits</p>
          </div>
          <div className="explainer-card">
            <span className="explainer-icon">🥗</span>
            <h4>Nutrition tracking</h4>
            <p>Premium food brands correlate with 35% fewer GI claims</p>
          </div>
          <div className="explainer-card">
            <span className="explainer-icon">🐕</span>
            <h4>Social connections</h4>
            <p>High social activity increases respiratory infection risk</p>
          </div>
          <div className="explainer-card">
            <span className="explainer-icon">🧬</span>
            <h4>Lineage data</h4>
            <p>Hereditary conditions from breeder/parent health records</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function RiskCard({ risk }: { risk: PredictedRisk }) {
  const probabilityLevel = risk.probability >= 0.6 ? 'high' : risk.probability >= 0.3 ? 'medium' : 'low';

  return (
    <div className={`risk-card ${probabilityLevel}`}>
      <div className="risk-header">
        <div className="risk-probability">
          <span className="probability-value">{Math.round(risk.probability * 100)}%</span>
          <span className="probability-label">likelihood</span>
        </div>
        <div className="risk-info">
          <h4>{risk.condition}</h4>
          <span className="risk-timeframe">Within {risk.timeframe}</span>
        </div>
      </div>

      <p className="risk-basis">
        <span className="basis-icon">📈</span>
        {risk.basedOn}
      </p>

      {risk.preventable && risk.preventionAction && (
        <div className="prevention-action">
          <span className="prevention-icon">✓</span>
          <span>{risk.preventionAction}</span>
        </div>
      )}

      {!risk.preventable && (
        <div className="not-preventable">
          <span className="monitor-icon">👁</span>
          <span>Monitor recommended</span>
        </div>
      )}
    </div>
  );
}

// ============================================
// JOURNEY VIEW
// ============================================

function JourneyView({ pet }: { pet: CompanionPet }) {
  const stages: { id: string; label: string; ageRange: string }[] = [
    { id: 'choosing', label: 'Choosing', ageRange: 'Pre-adoption' },
    { id: 'onboarding', label: 'Onboarding', ageRange: '0-1 year' },
    { id: 'daily_care', label: 'Daily Care', ageRange: '1-7 years' },
    { id: 'senior', label: 'Senior', ageRange: '7-10 years' },
    { id: 'end_of_life', label: 'Golden Years', ageRange: '10+ years' },
  ];

  const currentIndex = stages.findIndex(s =>
    s.id === pet.lifecycleStage ||
    (pet.lifecycleStage === 'health_event' && s.id === 'daily_care') ||
    (pet.lifecycleStage === 'life_change' && s.id === 'daily_care')
  );

  return (
    <div className="journey-view">
      <section className="journey-header">
        <h2>{pet.name}'s Journey</h2>
        <p className="journey-stage-label">
          Currently: <strong>{formatStage(pet.lifecycleStage)}</strong>
        </p>
      </section>

      {/* Timeline */}
      <section className="journey-timeline">
        <div className="timeline-track">
          {stages.map((stage, i) => (
            <div
              key={stage.id}
              className={`timeline-stage ${i < currentIndex ? 'past' : i === currentIndex ? 'current' : 'future'}`}
            >
              <div className="stage-marker">
                {i < currentIndex ? '✓' : i === currentIndex ? '●' : '○'}
              </div>
              <div className="stage-info">
                <span className="stage-label">{stage.label}</span>
                <span className="stage-age">{stage.ageRange}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Current Stage Details */}
      <section className="current-stage-details">
        <h3>What matters now</h3>
        <StageContent stage={pet.lifecycleStage} />
      </section>

      {/* Milestones */}
      <section className="milestones">
        <h3>Milestones</h3>
        <div className="milestone-list">
          <MilestoneItem
            label="First vet visit"
            completed={pet.health.vetRecords.length > 0}
            date={pet.health.vetRecords[pet.health.vetRecords.length - 1]?.date}
          />
          <MilestoneItem
            label="Core vaccinations"
            completed={pet.health.upcomingVaccinations.filter(v => v.overdueDays > 0).length === 0}
          />
          <MilestoneItem
            label="Insurance coverage"
            completed={pet.insurance.hasPolicy}
          />
          <MilestoneItem
            label="Regular activity"
            completed={pet.activity.dailyGoalPct >= 70}
          />
          <MilestoneItem
            label="Social connections"
            completed={pet.social.regularPlaymates >= 2}
          />
        </div>
      </section>
    </div>
  );
}

function StageContent({ stage }: { stage: string }) {
  const content: Record<string, { focus: string; tips: string[] }> = {
    onboarding: {
      focus: 'Building foundations for a healthy life',
      tips: [
        'Complete vaccination schedule',
        'Establish regular vet relationship',
        'Set up insurance coverage',
        'Build consistent activity routine'
      ]
    },
    daily_care: {
      focus: 'Maintaining health through daily habits',
      tips: [
        'Monitor activity levels for changes',
        'Track nutrition and appetite',
        'Keep vaccinations current',
        'Build social connections'
      ]
    },
    health_event: {
      focus: 'Managing current health situation',
      tips: [
        'Follow vet treatment plan',
        'Monitor symptoms closely',
        'Track recovery progress',
        'Adjust activity as needed'
      ]
    },
    senior: {
      focus: 'Adapting care for aging needs',
      tips: [
        'More frequent health check-ups',
        'Joint supplements may help',
        'Adjust exercise intensity',
        'Watch for cognitive changes'
      ]
    },
    end_of_life: {
      focus: 'Comfort and quality of life',
      tips: [
        'Focus on comfort and happiness',
        'Regular quality of life assessments',
        'Pain management as needed',
        'Cherish every moment'
      ]
    }
  };

  const stageKey = ['choosing', 'life_change'].includes(stage) ? 'daily_care' : stage;
  const info = content[stageKey] || content.daily_care;

  return (
    <div className="stage-content">
      <p className="stage-focus">{info.focus}</p>
      <ul className="stage-tips">
        {info.tips.map((tip, i) => (
          <li key={i}>{tip}</li>
        ))}
      </ul>
    </div>
  );
}

function MilestoneItem({
  label,
  completed,
  date
}: {
  label: string;
  completed: boolean;
  date?: string;
}) {
  return (
    <div className={`milestone-item ${completed ? 'completed' : 'pending'}`}>
      <span className="milestone-check">{completed ? '✓' : '○'}</span>
      <span className="milestone-label">{label}</span>
      {date && <span className="milestone-date">{formatDate(date)}</span>}
    </div>
  );
}

// ============================================
// HELPERS
// ============================================

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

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
