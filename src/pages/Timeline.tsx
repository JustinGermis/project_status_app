import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Activity,
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Syringe,
  Brain,
  Heart,
  TrendingUp,
  Clock,
  Database,
} from 'lucide-react';
import { Header } from '../components/Header';
import { BREED_PROFILES, FIRST_YEAR_TIMELINE } from '../data/breedData';
import type { WeekMilestone } from '../data/breedData';
import { useBreedStats, useWeekBenchmark, useCurrentEvents } from '../hooks/useBreedData';
import './Timeline.css';

interface PuppyProfile {
  name: string;
  breed: string;
  birthDate: string;
}

export function Timeline() {
  const navigate = useNavigate();
  const [puppy, setPuppy] = useState<PuppyProfile | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<WeekMilestone | null>(null);
  const currentWeekRef = useRef<HTMLDivElement>(null);

  // Load puppy profile
  useEffect(() => {
    const saved = localStorage.getItem('puppyProfile');
    if (saved) {
      setPuppy(JSON.parse(saved));
    } else {
      navigate('/');
    }
  }, [navigate]);

  // Get breed data from Supabase
  const { stats } = useBreedStats(puppy?.breed || null);

  // Calculate current age first (need it for other hooks)
  const calculateAgeWeeks = (birthDate: string): number => {
    const birth = new Date(birthDate);
    const now = new Date();
    const diffTime = now.getTime() - birth.getTime();
    return Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7)));
  };

  const ageWeeks = puppy ? calculateAgeWeeks(puppy.birthDate) : 0;

  // Get week-specific benchmark data
  const { benchmark } = useWeekBenchmark(puppy?.breed || null, ageWeeks);

  // Get current and upcoming data-driven events
  const { currentEvents, upcomingEvents } = useCurrentEvents(puppy?.breed || null, ageWeeks);

  // Get breed profile, with fallback for unknown breeds
  const breedProfile = puppy ? BREED_PROFILES[puppy.breed] || {
    breed: puppy.breed,
    activityMins: { puppy: 30, adolescent: 45, youngAdult: 55, adult: 60 },
    topRisks: [],
    temperament: 'Unknown',
    size: 'medium' as const,
  } : null;

  // Find current timeline week
  const getCurrentWeek = (): WeekMilestone | null => {
    for (let i = FIRST_YEAR_TIMELINE.length - 1; i >= 0; i--) {
      if (ageWeeks >= FIRST_YEAR_TIMELINE[i].week) {
        return FIRST_YEAR_TIMELINE[i];
      }
    }
    return FIRST_YEAR_TIMELINE[0];
  };

  const currentWeek = getCurrentWeek();

  // Auto-select current week on load
  useEffect(() => {
    if (currentWeek && !selectedWeek) {
      setSelectedWeek(currentWeek);
    }
  }, [currentWeek, selectedWeek]);

  // Scroll to current week on mount
  useEffect(() => {
    if (currentWeekRef.current) {
      currentWeekRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [puppy]);

  // Get activity guidance for age
  const getActivityMins = (): number => {
    if (!breedProfile) return 60;
    if (ageWeeks < 16) return breedProfile.activityMins.puppy;
    if (ageWeeks < 32) return breedProfile.activityMins.adolescent;
    if (ageWeeks < 48) return breedProfile.activityMins.youngAdult;
    return breedProfile.activityMins.adult;
  };

  // Phase color helper
  const getPhaseColor = (phase: string): string => {
    switch (phase) {
      case 'early':
        return 'var(--phase-early)';
      case 'puppy':
        return 'var(--phase-puppy)';
      case 'adolescent':
        return 'var(--phase-adolescent)';
      case 'young':
        return 'var(--phase-young)';
      default:
        return 'var(--color-primary)';
    }
  };

  if (!puppy) return null;

  return (
    <div className="timeline-page">
      <Header puppyName={puppy.name} />

      <main className="timeline-main">
        <div className="container">
          {/* Summary Card */}
          <section className="timeline-summary">
            <div className="summary-header">
              <div>
                <h1>{puppy.name}'s First Year</h1>
                <p className="summary-subtitle">
                  {puppy.breed} &bull; {ageWeeks} weeks old
                </p>
              </div>
              <div className="summary-phase" style={{ backgroundColor: getPhaseColor(currentWeek?.phase || 'puppy') }}>
                {currentWeek?.phase === 'early' && 'Early Puppy'}
                {currentWeek?.phase === 'puppy' && 'Puppy'}
                {currentWeek?.phase === 'adolescent' && 'Adolescent'}
                {currentWeek?.phase === 'young' && 'Young Adult'}
              </div>
            </div>

            <div className="summary-stats">
              <div className="summary-stat">
                <Activity size={20} />
                <div>
                  <span className="stat-value">{getActivityMins()} mins</span>
                  <span className="stat-label">Daily activity</span>
                </div>
              </div>
              {stats && (
                <div className="summary-stat">
                  <Heart size={20} />
                  <div>
                    <span className="stat-value">{stats.claimsPerPet.toFixed(1)}</span>
                    <span className="stat-label">Avg claims/pet</span>
                  </div>
                </div>
              )}
              {breedProfile && breedProfile.topRisks.filter((r) => r.level === 'high').length > 0 && (
                <div className="summary-stat warning">
                  <AlertTriangle size={20} />
                  <div>
                    <span className="stat-value">
                      {breedProfile.topRisks.filter((r) => r.level === 'high').length}
                    </span>
                    <span className="stat-label">Health alerts</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Data-Driven Insights for Current Week */}
          {benchmark && (
            <section className="data-insights">
              <h2>
                <Database size={20} />
                Data Insights for Week {ageWeeks}
              </h2>
              <p className="insights-subtitle">
                Based on {benchmark.breed} data from thousands of dogs
              </p>

              <div className="insights-grid">
                <div className="insight-card">
                  <div className="insight-icon">
                    <Activity size={24} />
                  </div>
                  <div className="insight-content">
                    <span className="insight-value">{Math.round(benchmark.avgActivityMins)} mins</span>
                    <span className="insight-label">Typical daily activity</span>
                    <span className="insight-range">
                      Range: {Math.round(benchmark.activityP25)}-{Math.round(benchmark.activityP75)} mins
                    </span>
                  </div>
                </div>

                <div className="insight-card">
                  <div className="insight-icon">
                    <TrendingUp size={24} />
                  </div>
                  <div className="insight-content">
                    <span className="insight-value">{benchmark.claimRatePer100Dogs.toFixed(0)}%</span>
                    <span className="insight-label">Claim rate (per 100 dogs)</span>
                    <span className="insight-detail">
                      Top issue: {benchmark.topConditionCategory}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Current & Upcoming Events */}
          {(currentEvents.length > 0 || upcomingEvents.length > 0) && (
            <section className="events-section">
              {currentEvents.length > 0 && (
                <div className="events-group current-events">
                  <h3>
                    <AlertTriangle size={18} />
                    Active Now
                  </h3>
                  <div className="events-list">
                    {currentEvents.map((event, i) => (
                      <div key={i} className={`event-card ${event.severity}`}>
                        <div className="event-header">
                          <span className="event-name">{event.eventName}</span>
                          <span className={`event-badge ${event.severity}`}>{event.severity}</span>
                        </div>
                        <p className="event-description">{event.description}</p>
                        <div className="event-stat">
                          <Database size={14} />
                          <span>{event.supportingStat}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {upcomingEvents.length > 0 && (
                <div className="events-group upcoming-events">
                  <h3>
                    <Clock size={18} />
                    Coming Up
                  </h3>
                  <div className="events-list">
                    {upcomingEvents.slice(0, 3).map((event, i) => (
                      <div key={i} className={`event-card upcoming ${event.severity}`}>
                        <div className="event-header">
                          <span className="event-week">Week {event.ageWeeksStart}</span>
                          <span className="event-name">{event.eventName}</span>
                        </div>
                        <p className="event-description">{event.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Timeline Navigation */}
          <section className="timeline-nav">
            <h2>First Year Timeline</h2>
            <div className="timeline-scroll">
              {FIRST_YEAR_TIMELINE.map((week) => {
                const isCurrent = week.week === currentWeek?.week;
                const isPast = week.week < (currentWeek?.week || 0);
                const isSelected = selectedWeek?.week === week.week;

                return (
                  <div
                    key={week.week}
                    ref={isCurrent ? currentWeekRef : null}
                    className={`timeline-item ${isCurrent ? 'current' : ''} ${isPast ? 'past' : ''} ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedWeek(week)}
                    style={{ borderColor: getPhaseColor(week.phase) }}
                  >
                    <div
                      className="timeline-dot"
                      style={{ backgroundColor: getPhaseColor(week.phase) }}
                    />
                    <span className="timeline-week">Week {week.week}</span>
                    <span className="timeline-title">{week.title}</span>
                    {isPast && <CheckCircle size={14} className="timeline-check" />}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Selected Week Detail */}
          {selectedWeek && (
            <section className="week-detail">
              <div className="week-header">
                <button
                  className="week-nav-btn"
                  onClick={() => {
                    const idx = FIRST_YEAR_TIMELINE.findIndex((w) => w.week === selectedWeek.week);
                    if (idx > 0) setSelectedWeek(FIRST_YEAR_TIMELINE[idx - 1]);
                  }}
                  disabled={FIRST_YEAR_TIMELINE[0].week === selectedWeek.week}
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="week-header-info">
                  <h3>Week {selectedWeek.week}</h3>
                  <p>{selectedWeek.title}</p>
                </div>
                <button
                  className="week-nav-btn"
                  onClick={() => {
                    const idx = FIRST_YEAR_TIMELINE.findIndex((w) => w.week === selectedWeek.week);
                    if (idx < FIRST_YEAR_TIMELINE.length - 1) setSelectedWeek(FIRST_YEAR_TIMELINE[idx + 1]);
                  }}
                  disabled={FIRST_YEAR_TIMELINE[FIRST_YEAR_TIMELINE.length - 1].week === selectedWeek.week}
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              <div className="week-content">
                {/* Milestones */}
                <div className="week-section">
                  <h4>
                    <Calendar size={18} />
                    Milestones
                  </h4>
                  <ul>
                    {selectedWeek.milestones.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>

                {/* Vet Tasks */}
                {selectedWeek.vetTasks.length > 0 && (
                  <div className="week-section vet">
                    <h4>
                      <Syringe size={18} />
                      Vet Tasks
                    </h4>
                    <ul>
                      {selectedWeek.vetTasks.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Training Focus */}
                <div className="week-section">
                  <h4>
                    <Brain size={18} />
                    Training Focus
                  </h4>
                  <ul>
                    {selectedWeek.trainingFocus.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>

                {/* Common Concerns */}
                <div className="week-section concerns">
                  <h4>
                    <AlertTriangle size={18} />
                    Common Concerns (Don't Worry!)
                  </h4>
                  <ul>
                    {selectedWeek.commonConcerns.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>

                {/* Activity Guidance */}
                <div className="week-section activity">
                  <h4>
                    <Activity size={18} />
                    Activity for {puppy.breed}
                  </h4>
                  <p>
                    At {selectedWeek.week} weeks, aim for approximately{' '}
                    <strong>
                      {selectedWeek.week < 16
                        ? breedProfile?.activityMins.puppy
                        : selectedWeek.week < 32
                        ? breedProfile?.activityMins.adolescent
                        : breedProfile?.activityMins.youngAdult}{' '}
                      minutes
                    </strong>{' '}
                    of activity per day. Split into multiple short sessions - puppies need lots of rest!
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Breed-Specific Risks Preview */}
          {breedProfile && breedProfile.topRisks.length > 0 && (
            <section className="risks-preview">
              <h2>Watch For ({puppy.breed})</h2>
              <div className="risks-grid">
                {breedProfile.topRisks.slice(0, 3).map((risk, i) => (
                  <div key={i} className={`risk-card ${risk.level}`}>
                    <div className="risk-header">
                      <span className="risk-category">{risk.category}</span>
                      <span className={`risk-level ${risk.level}`}>{risk.level}</span>
                    </div>
                    <p className="risk-description">{risk.description}</p>
                    <p className="risk-onset">Watch from: {risk.watchFrom}</p>
                  </div>
                ))}
              </div>
              <button className="btn btn-secondary" onClick={() => navigate('/risks')}>
                View All Health Risks
                <ChevronRight size={18} />
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
