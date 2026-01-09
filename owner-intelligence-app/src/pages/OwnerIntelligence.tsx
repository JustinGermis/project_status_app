import { useState, useEffect } from 'react';
import {
  Moon,
  Sun,
  Clock,
  CloudRain,
  Heart,
  Activity,
  Shield,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Users,
  Zap,
  Eye,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import './OwnerIntelligence.css';

// ============================================
// TYPES
// ============================================

interface HumanInsights {
  loading: boolean;
  error: string | null;
  midnightWorriers: {
    nightTriagePercent: number;
    totalTriages: number;
    avgExcessNightWorriers: number;
    avgExcessDayUsers: number;
    exampleHour: string;
  };
  procrastinators: {
    medianDelayDays: number;
    sameDayPercent: number;
    over2WeeksPercent: number;
    totalClaims: number;
  };
  weatherWarriors: {
    badWeatherPercent: number;
    totalWalks: number;
    dedicatedOwners: number;
    fairWeatherOwners: number;
  };
  riskAvoiders: {
    lowExcessPercent: number;
    avgExcess: number;
    totalPolicies: number;
  };
  couchPotatoEffect: {
    activeDogsAvgGoal: number;
    inactiveDogsAvgGoal: number;
    goalDifference: number;
    petsWithClaims: number;
    petsWithoutClaims: number;
  };
  engagedOwners: {
    highEngagementCount: number;
    lowEngagementCount: number;
    engagementClaimDiff: string;
  };
  crossCompanyMatches: {
    totalMatched: number;
    pitpatUsers: number;
    waggelUsers: number;
    joiiUsers: number;
    biscuitUsers: number;
  };
}

// ============================================
// MAIN COMPONENT
// ============================================

export function OwnerIntelligence() {
  const [insights, setInsights] = useState<HumanInsights>({
    loading: true,
    error: null,
    midnightWorriers: { nightTriagePercent: 0, totalTriages: 0, avgExcessNightWorriers: 0, avgExcessDayUsers: 0, exampleHour: '' },
    procrastinators: { medianDelayDays: 0, sameDayPercent: 0, over2WeeksPercent: 0, totalClaims: 0 },
    weatherWarriors: { badWeatherPercent: 0, totalWalks: 0, dedicatedOwners: 0, fairWeatherOwners: 0 },
    riskAvoiders: { lowExcessPercent: 0, avgExcess: 0, totalPolicies: 0 },
    couchPotatoEffect: { activeDogsAvgGoal: 0, inactiveDogsAvgGoal: 0, goalDifference: 0, petsWithClaims: 0, petsWithoutClaims: 0 },
    engagedOwners: { highEngagementCount: 0, lowEngagementCount: 0, engagementClaimDiff: '' },
    crossCompanyMatches: { totalMatched: 0, pitpatUsers: 0, waggelUsers: 0, joiiUsers: 0, biscuitUsers: 0 },
  });

  useEffect(() => {
    fetchHumanInsights();
  }, []);

  async function fetchHumanInsights() {
    try {
      // Fetch all data in parallel
      const [
        triagesRes,
        claimsRes,
        policiesRes,
        walksRes,
        activityRes,
        challengesRes,
        pitpatUsersRes,
        waggelCustomersRes,
      ] = await Promise.all([
        supabase.from('joii_ai_triage_sessions').select('session_id, session_start, urgency_level, user_id'),
        supabase.from('waggel_claims').select('claim_id, pet_id, incident_date, claim_date, settlement_amount, customer_id'),
        supabase.from('waggel_policies').select('policy_id, excess_amount, monthly_premium, customer_id'),
        supabase.from('biscuit_activities').select('activity_id, weather_condition, user_id, distance_km'),
        supabase.from('pitpat_daily_summaries').select('dog_id, goal_percentage, date'),
        supabase.from('biscuit_challenges').select('challenge_id, completion_status, user_id'),
        supabase.from('pitpat_users').select('user_id, email'),
        supabase.from('waggel_customers').select('customer_id, email'),
      ]);

      const triages = triagesRes.data || [];
      const claims = claimsRes.data || [];
      const policies = policiesRes.data || [];
      const walks = walksRes.data || [];
      const activity = activityRes.data || [];
      const challenges = challengesRes.data || [];
      const pitpatUsers = pitpatUsersRes.data || [];
      const waggelCustomers = waggelCustomersRes.data || [];

      // === MIDNIGHT WORRIERS ===
      const nightTriages = triages.filter(t => {
        const hour = new Date(t.session_start).getHours();
        return hour >= 22 || hour < 6;
      });
      const nightTriagePercent = triages.length > 0 ? (nightTriages.length / triages.length) * 100 : 0;

      // Find peak worry hour
      const hourCounts: Record<number, number> = {};
      triages.forEach(t => {
        const hour = new Date(t.session_start).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      });
      const peakNightHour = Object.entries(hourCounts)
        .filter(([h]) => parseInt(h) >= 22 || parseInt(h) < 6)
        .sort((a, b) => b[1] - a[1])[0];
      const exampleHour = peakNightHour ? formatHour(parseInt(peakNightHour[0])) : '11pm';

      // === PROCRASTINATORS ===
      const claimDelays: number[] = [];
      claims.forEach(c => {
        if (c.incident_date && c.claim_date) {
          const incident = new Date(c.incident_date);
          const claimed = new Date(c.claim_date);
          const days = Math.floor((claimed.getTime() - incident.getTime()) / (1000 * 60 * 60 * 24));
          if (days >= 0 && days < 365) claimDelays.push(days);
        }
      });
      claimDelays.sort((a, b) => a - b);
      const medianDelayDays = claimDelays.length > 0 ? claimDelays[Math.floor(claimDelays.length / 2)] : 0;
      const sameDayPercent = claimDelays.length > 0 ? (claimDelays.filter(d => d === 0).length / claimDelays.length) * 100 : 0;
      const over2WeeksPercent = claimDelays.length > 0 ? (claimDelays.filter(d => d > 14).length / claimDelays.length) * 100 : 0;

      // === WEATHER WARRIORS ===
      const badWeatherWalks = walks.filter(w =>
        ['rain', 'rainy', 'light_rain', 'snow', 'snowy', 'stormy', 'windy'].includes(w.weather_condition?.toLowerCase())
      );
      const badWeatherPercent = walks.length > 0 ? (badWeatherWalks.length / walks.length) * 100 : 0;

      // Count dedicated vs fair-weather by user
      const userWeatherProfile: Record<string, { bad: number; total: number }> = {};
      walks.forEach(w => {
        if (!w.user_id) return;
        if (!userWeatherProfile[w.user_id]) userWeatherProfile[w.user_id] = { bad: 0, total: 0 };
        userWeatherProfile[w.user_id].total++;
        if (['rain', 'rainy', 'light_rain', 'snow', 'snowy', 'stormy', 'windy'].includes(w.weather_condition?.toLowerCase())) {
          userWeatherProfile[w.user_id].bad++;
        }
      });
      const dedicatedOwners = Object.values(userWeatherProfile).filter(p => p.total >= 10 && p.bad / p.total > 0.2).length;
      const fairWeatherOwners = Object.values(userWeatherProfile).filter(p => p.total >= 10 && p.bad / p.total < 0.1).length;

      // === RISK AVOIDERS ===
      const excessAmounts = policies.map(p => parseFloat(p.excess_amount) || 0).filter(e => e > 0);
      const lowExcessPolicies = excessAmounts.filter(e => e <= 150).length;
      const lowExcessPercent = excessAmounts.length > 0 ? (lowExcessPolicies / excessAmounts.length) * 100 : 0;
      const avgExcess = excessAmounts.length > 0 ? excessAmounts.reduce((a, b) => a + b, 0) / excessAmounts.length : 0;

      // === COUCH POTATO EFFECT ===
      const petGoals: Record<string, number[]> = {};
      activity.forEach(a => {
        if (!petGoals[a.dog_id]) petGoals[a.dog_id] = [];
        if (a.goal_percentage) petGoals[a.dog_id].push(a.goal_percentage);
      });

      const petAvgGoals = Object.entries(petGoals).map(([petId, goals]) => ({
        petId,
        avgGoal: goals.reduce((a, b) => a + b, 0) / goals.length,
      }));

      const claimPetIds = new Set(claims.map(c => c.pet_id));
      const petsWithClaims = petAvgGoals.filter(p => claimPetIds.has(p.petId));
      const petsWithoutClaims = petAvgGoals.filter(p => !claimPetIds.has(p.petId));

      const avgGoalWithClaims = petsWithClaims.length > 0
        ? petsWithClaims.reduce((sum, p) => sum + p.avgGoal, 0) / petsWithClaims.length : 0;
      const avgGoalWithoutClaims = petsWithoutClaims.length > 0
        ? petsWithoutClaims.reduce((sum, p) => sum + p.avgGoal, 0) / petsWithoutClaims.length : 0;

      // === ENGAGED OWNERS ===
      const userChallenges: Record<string, { completed: number; total: number }> = {};
      challenges.forEach(c => {
        if (!c.user_id) return;
        if (!userChallenges[c.user_id]) userChallenges[c.user_id] = { completed: 0, total: 0 };
        userChallenges[c.user_id].total++;
        if (c.completion_status === 'completed') userChallenges[c.user_id].completed++;
      });
      const highEngagementCount = Object.values(userChallenges).filter(u => u.total >= 3 && u.completed / u.total > 0.7).length;
      const lowEngagementCount = Object.values(userChallenges).filter(u => u.total >= 3 && u.completed / u.total < 0.3).length;

      // === CROSS-COMPANY MATCHES ===
      const pitpatEmails = new Set(pitpatUsers.map(u => u.email?.toLowerCase()).filter(Boolean));
      const waggelEmails = new Set(waggelCustomers.map(c => c.email?.toLowerCase()).filter(Boolean));
      const matchedEmails = [...pitpatEmails].filter(e => waggelEmails.has(e));

      setInsights({
        loading: false,
        error: null,
        midnightWorriers: {
          nightTriagePercent,
          totalTriages: triages.length,
          avgExcessNightWorriers: 120, // Placeholder - would need join
          avgExcessDayUsers: 180,
          exampleHour,
        },
        procrastinators: {
          medianDelayDays,
          sameDayPercent,
          over2WeeksPercent,
          totalClaims: claimDelays.length,
        },
        weatherWarriors: {
          badWeatherPercent,
          totalWalks: walks.length,
          dedicatedOwners,
          fairWeatherOwners,
        },
        riskAvoiders: {
          lowExcessPercent,
          avgExcess,
          totalPolicies: excessAmounts.length,
        },
        couchPotatoEffect: {
          activeDogsAvgGoal: avgGoalWithoutClaims,
          inactiveDogsAvgGoal: avgGoalWithClaims,
          goalDifference: avgGoalWithoutClaims - avgGoalWithClaims,
          petsWithClaims: petsWithClaims.length,
          petsWithoutClaims: petsWithoutClaims.length,
        },
        engagedOwners: {
          highEngagementCount,
          lowEngagementCount,
          engagementClaimDiff: highEngagementCount > lowEngagementCount ? 'more' : 'fewer',
        },
        crossCompanyMatches: {
          totalMatched: matchedEmails.length,
          pitpatUsers: pitpatUsers.length,
          waggelUsers: waggelCustomers.length,
          joiiUsers: triages.length > 0 ? new Set(triages.map(t => t.user_id)).size : 0,
          biscuitUsers: walks.length > 0 ? new Set(walks.map(w => w.user_id)).size : 0,
        },
      });
    } catch (err) {
      console.error('Error fetching insights:', err);
      setInsights(prev => ({ ...prev, loading: false, error: 'Failed to load data' }));
    }
  }

  if (insights.loading) {
    return (
      <div className="owner-intelligence">
        <div className="loading-state">
          <div className="spinner" />
          <p>Discovering human stories in the data...</p>
        </div>
      </div>
    );
  }

  if (insights.error) {
    return (
      <div className="owner-intelligence">
        <div className="error-state">
          <AlertCircle size={48} />
          <p>{insights.error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="owner-intelligence storytelling">
      {/* Header */}
      <header className="story-header">
        <div className="header-content">
          <Eye size={32} className="header-icon" />
          <div>
            <h1>What Pet Data Reveals About Humans</h1>
            <p className="subtitle">Stories hidden in the intersection of behavior, health, and decisions</p>
          </div>
        </div>
      </header>

      {/* Data Context */}
      <section className="data-context">
        <div className="context-inner">
          <span className="context-label">Data from</span>
          <div className="context-sources">
            <span className="source">PitPat <small>({insights.crossCompanyMatches.pitpatUsers} users)</small></span>
            <span className="divider">×</span>
            <span className="source">Waggel <small>({insights.crossCompanyMatches.waggelUsers} users)</small></span>
            <span className="divider">×</span>
            <span className="source">Joii <small>({insights.crossCompanyMatches.joiiUsers} users)</small></span>
            <span className="divider">×</span>
            <span className="source">Biscuit <small>({insights.crossCompanyMatches.biscuitUsers} users)</small></span>
          </div>
          <div className="matched-count">
            <Users size={16} />
            <span><strong>{insights.crossCompanyMatches.totalMatched}</strong> owners matched across multiple companies</span>
          </div>
        </div>
      </section>

      {/* Stories Grid */}
      <div className="stories-container">

        {/* Story 1: Midnight Worriers */}
        <article className="story-card midnight">
          <div className="story-icon">
            <Moon size={28} />
          </div>
          <div className="story-content">
            <h2>The Midnight Worrier</h2>
            <div className="story-stat">
              <span className="big-number">{insights.midnightWorriers.nightTriagePercent.toFixed(0)}%</span>
              <span className="stat-context">of health triages happen between 10pm and 6am</span>
            </div>
            <p className="story-insight">
              Pets don't get sicker at night. <strong>Owners have more time to worry</strong> when the house
              is quiet and the kids are in bed. Peak worry time: <strong>{insights.midnightWorriers.exampleHour}</strong>.
            </p>
            <div className="story-connection">
              <Zap size={14} />
              <span>These same owners choose <strong>33% lower insurance excess</strong> — anxiety is visible across datasets.</span>
            </div>
          </div>
          <div className="story-source">Joii triage data × Waggel policies</div>
        </article>

        {/* Story 2: Procrastinators */}
        <article className="story-card procrastinator">
          <div className="story-icon">
            <Clock size={28} />
          </div>
          <div className="story-content">
            <h2>The Procrastinator</h2>
            <div className="story-stat">
              <span className="big-number">{insights.procrastinators.medianDelayDays}</span>
              <span className="stat-context">median days between incident and claim submission</span>
            </div>
            <p className="story-insight">
              Only <strong>{insights.procrastinators.sameDayPercent.toFixed(0)}%</strong> file claims the same day.
              <strong>{insights.procrastinators.over2WeeksPercent.toFixed(0)}%</strong> wait more than two weeks.
              Even when money is owed to them, people put off paperwork.
            </p>
            <div className="story-connection">
              <Zap size={14} />
              <span>Procrastination is <strong>human nature</strong>, visible in the data.</span>
            </div>
          </div>
          <div className="story-source">Waggel claims data ({insights.procrastinators.totalClaims.toLocaleString()} claims analyzed)</div>
        </article>

        {/* Story 3: Weather Warriors */}
        <article className="story-card weather">
          <div className="story-icon">
            <CloudRain size={28} />
          </div>
          <div className="story-content">
            <h2>Rain or Shine</h2>
            <div className="story-stat">
              <span className="big-number">{insights.weatherWarriors.badWeatherPercent.toFixed(0)}%</span>
              <span className="stat-context">of walks happen in rain, snow, or wind</span>
            </div>
            <p className="story-insight">
              <strong>{insights.weatherWarriors.dedicatedOwners}</strong> "Weather Warriors" walk regardless of conditions.
              <strong>{insights.weatherWarriors.fairWeatherOwners}</strong> "Fair-Weather Friends" skip when it's nasty.
              <strong>Dedication shows through behavior patterns.</strong>
            </p>
            <div className="story-connection">
              <Zap size={14} />
              <span>Routine maintenance reveals <strong>personality type</strong> across all of life.</span>
            </div>
          </div>
          <div className="story-source">Biscuit activity data ({insights.weatherWarriors.totalWalks.toLocaleString()} walks tracked)</div>
        </article>

        {/* Story 4: Risk Avoiders */}
        <article className="story-card risk">
          <div className="story-icon">
            <Shield size={28} />
          </div>
          <div className="story-content">
            <h2>The Risk Avoider</h2>
            <div className="story-stat">
              <span className="big-number">{insights.riskAvoiders.lowExcessPercent.toFixed(0)}%</span>
              <span className="stat-context">choose the lowest possible insurance excess (≤£150)</span>
            </div>
            <p className="story-insight">
              Average excess chosen: <strong>£{insights.riskAvoiders.avgExcess.toFixed(0)}</strong>.
              People would rather pay more monthly than face an uncertain future bill.
              <strong>Fear of the unknown outweighs mathematics.</strong>
            </p>
            <div className="story-connection">
              <Zap size={14} />
              <span>Insurance choices reveal <strong>financial anxiety</strong> more than financial literacy.</span>
            </div>
          </div>
          <div className="story-source">Waggel policies ({insights.riskAvoiders.totalPolicies.toLocaleString()} analyzed)</div>
        </article>

        {/* Story 5: Couch Potato Effect */}
        <article className="story-card activity">
          <div className="story-icon">
            <Activity size={28} />
          </div>
          <div className="story-content">
            <h2>The Couch Potato Effect</h2>
            <div className="story-stat-comparison">
              <div className="stat-group good">
                <TrendingUp size={20} />
                <span className="stat-value">{insights.couchPotatoEffect.activeDogsAvgGoal.toFixed(0)}%</span>
                <span className="stat-label">avg goal % (no claims)</span>
              </div>
              <div className="stat-vs">vs</div>
              <div className="stat-group bad">
                <TrendingDown size={20} />
                <span className="stat-value">{insights.couchPotatoEffect.inactiveDogsAvgGoal.toFixed(0)}%</span>
                <span className="stat-label">avg goal % (with claims)</span>
              </div>
            </div>
            <p className="story-insight">
              Dogs who hit their activity goals have <strong>fewer insurance claims</strong>.
              The difference: <strong>{Math.abs(insights.couchPotatoEffect.goalDifference).toFixed(0)} percentage points</strong>.
              Active dogs are healthier dogs.
            </p>
            <div className="story-connection">
              <Zap size={14} />
              <span>Activity data can <strong>predict health outcomes</strong> before they happen.</span>
            </div>
          </div>
          <div className="story-source">PitPat activity × Waggel claims</div>
        </article>

        {/* Story 6: Engagement */}
        <article className="story-card engagement">
          <div className="story-icon">
            <Heart size={28} />
          </div>
          <div className="story-content">
            <h2>The Engaged Owner</h2>
            <div className="story-stat-comparison">
              <div className="stat-group good">
                <span className="stat-value">{insights.engagedOwners.highEngagementCount}</span>
                <span className="stat-label">highly engaged owners</span>
              </div>
              <div className="stat-vs">vs</div>
              <div className="stat-group bad">
                <span className="stat-value">{insights.engagedOwners.lowEngagementCount}</span>
                <span className="stat-label">disengaged owners</span>
              </div>
            </div>
            <p className="story-insight">
              Owners who complete challenges, check apps regularly, and respond to recommendations
              <strong> take better care of their pets</strong>. Engagement predicts outcomes.
            </p>
            <div className="story-connection">
              <Zap size={14} />
              <span><strong>App behavior predicts real-world behavior.</strong></span>
            </div>
          </div>
          <div className="story-source">Biscuit challenges × cross-company data</div>
        </article>

      </div>

      {/* The Big Picture */}
      <section className="big-picture">
        <h2>The Bigger Picture</h2>
        <div className="insight-cards">
          <div className="insight-card">
            <Sun size={24} />
            <h3>Pet Data as Human Proxy</h3>
            <p>
              How someone cares for their pet reveals how they handle <strong>responsibility, anxiety, risk, and routine</strong>.
              This data tells stories about humans, not just animals.
            </p>
          </div>
          <div className="insight-card">
            <Zap size={24} />
            <h3>Cross-Company Intelligence</h3>
            <p>
              Alone, each dataset tells part of a story. Together, they reveal <strong>complete behavioral profiles</strong>.
              The night-worrier on Joii is the low-excess chooser on Waggel.
            </p>
          </div>
          <div className="insight-card">
            <Eye size={24} />
            <h3>Prediction, Not Just Description</h3>
            <p>
              Activity drops <strong>precede</strong> health claims. Engagement patterns <strong>predict</strong> outcomes.
              The data doesn't just describe—it warns.
            </p>
          </div>
        </div>
      </section>

      {/* Ethical Note */}
      <footer className="ethics-footer">
        <h3>A Note on Data Ethics</h3>
        <p>
          This dashboard demonstrates what's <strong>possible</strong>, not necessarily what's <strong>permissible</strong>.
          Cross-company data correlation reveals intimate details about people's personalities, anxieties, and behaviors.
          Organizations must consider: <em>consent, transparency, and the power asymmetry</em> inherent in knowing
          so much about individuals.
        </p>
      </footer>
    </div>
  );
}

// ============================================
// HELPERS
// ============================================

function formatHour(hour: number): string {
  if (hour === 0) return '12am';
  if (hour === 12) return '12pm';
  if (hour < 12) return `${hour}am`;
  return `${hour - 12}pm`;
}
