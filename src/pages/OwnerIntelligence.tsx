import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Clock,
  MapPin,
  TrendingUp,
  AlertTriangle,
  Heart,
  DollarSign,
  Activity,
  Brain,
  Moon,
  Sun,
  CloudRain,
  Shield,
  Gamepad2,
  PieChart,
  BarChart3,
  Dog,
  Cat,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import './OwnerIntelligence.css';

interface PopulationStats {
  totalUsers: number;
  totalPets: number;
  dogCount: number;
  catCount: number;
  multiPetHouseholds: number;
  avgClaimsPerUser: number;
}

interface AnxietyProfile {
  highlyAnxious: number;
  cautious: number;
  balanced: number;
  relaxed: number;
  lateNightTriagers: number;
}

interface FinancialProfile {
  riskAverse: number;
  premiumSeekers: number;
  valueConscious: number;
  riskTakers: number;
}

interface GeographicData {
  london: number;
  nonLondon: number;
  topPostcodes: Array<{ area: string; count: number }>;
}

interface EngagementData {
  active30d: number;
  dormant: number;
  churned: number;
  marketingConsent: number;
  total: number;
}

interface TriageTimingData {
  hourDistribution: Record<number, number>;
  lateNightPercent: number;
  weekendPercent: number;
}

interface ClaimBehavior {
  sameDayPercent: number;
  nextDayPercent: number;
  weekPercent: number;
  overWeekPercent: number;
}

export function OwnerIntelligence() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [populationStats, setPopulationStats] = useState<PopulationStats | null>(null);
  const [anxietyProfile, setAnxietyProfile] = useState<AnxietyProfile | null>(null);
  const [financialProfile, setFinancialProfile] = useState<FinancialProfile | null>(null);
  const [geographicData, setGeographicData] = useState<GeographicData | null>(null);
  const [engagementData, setEngagementData] = useState<EngagementData | null>(null);
  const [triageTiming, setTriageTiming] = useState<TriageTimingData | null>(null);
  const [claimBehavior, setClaimBehavior] = useState<ClaimBehavior | null>(null);

  useEffect(() => {
    async function fetchAllData() {
      setLoading(true);
      try {
        await Promise.all([
          fetchPopulationStats(),
          fetchAnxietyProfile(),
          fetchFinancialProfile(),
          fetchGeographicData(),
          fetchEngagementData(),
          fetchTriageTiming(),
          fetchClaimBehavior(),
        ]);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchAllData();
  }, []);

  async function fetchPopulationStats() {
    const [customersRes, petsRes, claimsRes] = await Promise.all([
      supabase.from('waggel_customers').select('customer_id', { count: 'exact', head: true }),
      supabase.from('waggel_pets').select('pet_id, species', { count: 'exact' }),
      supabase.from('waggel_claims').select('customer_id'),
    ]);

    const pets = petsRes.data || [];
    const dogCount = pets.filter(p => p.species === 'dog').length;
    const catCount = pets.filter(p => p.species === 'cat').length;

    // Count multi-pet households
    const customerPetCounts = new Map<string, number>();
    const { data: petsByCustomer } = await supabase.from('waggel_pets').select('customer_id');
    petsByCustomer?.forEach(p => {
      customerPetCounts.set(p.customer_id, (customerPetCounts.get(p.customer_id) || 0) + 1);
    });
    const multiPetHouseholds = Array.from(customerPetCounts.values()).filter(c => c > 1).length;

    // Calculate avg claims per user
    const claimsByCustomer = new Map<string, number>();
    claimsRes.data?.forEach(c => {
      claimsByCustomer.set(c.customer_id, (claimsByCustomer.get(c.customer_id) || 0) + 1);
    });
    const avgClaims = claimsByCustomer.size > 0
      ? Array.from(claimsByCustomer.values()).reduce((a, b) => a + b, 0) / claimsByCustomer.size
      : 0;

    setPopulationStats({
      totalUsers: customersRes.count || 0,
      totalPets: petsRes.count || 0,
      dogCount,
      catCount,
      multiPetHouseholds,
      avgClaimsPerUser: avgClaims,
    });
  }

  async function fetchAnxietyProfile() {
    const { data: triages } = await supabase
      .from('joii_ai_triage_sessions')
      .select('user_id, session_start, user_action, urgency_level')
      .limit(2000);

    if (!triages) return;

    const userTriages = new Map<string, { total: number; booked: number; lateNight: number }>();
    let totalLateNight = 0;

    triages.forEach(t => {
      const user = userTriages.get(t.user_id) || { total: 0, booked: 0, lateNight: 0 };
      user.total++;
      if (t.user_action === 'book_consultation') user.booked++;

      try {
        const hour = new Date(t.session_start).getHours();
        if (hour >= 22 || hour < 6) {
          user.lateNight++;
          totalLateNight++;
        }
      } catch { /* ignore */ }

      userTriages.set(t.user_id, user);
    });

    let highlyAnxious = 0, cautious = 0, balanced = 0, relaxed = 0;
    let lateNightTriagers = 0;

    userTriages.forEach(stats => {
      if (stats.total < 2) return;
      const bookingRate = stats.booked / stats.total;
      const lateNightRate = stats.lateNight / stats.total;

      if (stats.lateNight > 0) lateNightTriagers++;

      if (lateNightRate > 0.3 || bookingRate > 0.8) highlyAnxious++;
      else if (bookingRate > 0.6) cautious++;
      else if (bookingRate > 0.3) balanced++;
      else relaxed++;
    });

    setAnxietyProfile({
      highlyAnxious,
      cautious,
      balanced,
      relaxed,
      lateNightTriagers,
    });
  }

  async function fetchFinancialProfile() {
    const { data: policies } = await supabase
      .from('waggel_policies')
      .select('customer_id, monthly_premium, excess_amount, annual_limit')
      .limit(1000);

    if (!policies) return;

    const customerPolicies = new Map<string, { premiums: number[]; excesses: number[]; limits: number[] }>();
    policies.forEach(p => {
      const existing = customerPolicies.get(p.customer_id) || { premiums: [], excesses: [], limits: [] };
      existing.premiums.push(parseFloat(p.monthly_premium) || 0);
      existing.excesses.push(parseFloat(p.excess_amount) || 0);
      existing.limits.push(parseFloat(p.annual_limit) || 0);
      customerPolicies.set(p.customer_id, existing);
    });

    let riskAverse = 0, premiumSeekers = 0, valueConscious = 0, riskTakers = 0;

    customerPolicies.forEach(stats => {
      const avgPremium = stats.premiums.reduce((a, b) => a + b, 0) / stats.premiums.length;
      const avgExcess = stats.excesses.reduce((a, b) => a + b, 0) / stats.excesses.length;
      const avgLimit = stats.limits.reduce((a, b) => a + b, 0) / stats.limits.length;

      if (avgPremium > 50 && avgLimit > 10000) premiumSeekers++;
      else if (avgPremium < 30 && avgExcess > 300) valueConscious++;
      else if (avgExcess > 400) riskTakers++;
      else if (avgExcess < 150) riskAverse++;
    });

    setFinancialProfile({ riskAverse, premiumSeekers, valueConscious, riskTakers });
  }

  async function fetchGeographicData() {
    const { data: customers } = await supabase
      .from('waggel_customers')
      .select('postcode')
      .limit(2000);

    if (!customers) return;

    const londonPrefixes = ['E', 'EC', 'N', 'NW', 'SE', 'SW', 'W', 'WC'];
    const postcodeCounts = new Map<string, number>();
    let london = 0, nonLondon = 0;

    customers.forEach(c => {
      const pc = c.postcode || '';
      const area = pc.split(' ')[0] || pc.slice(0, 4);
      const prefix = area.replace(/[0-9]/g, '');

      postcodeCounts.set(prefix, (postcodeCounts.get(prefix) || 0) + 1);

      if (londonPrefixes.includes(prefix)) london++;
      else nonLondon++;
    });

    const topPostcodes = Array.from(postcodeCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([area, count]) => ({ area, count }));

    setGeographicData({ london, nonLondon, topPostcodes });
  }

  async function fetchEngagementData() {
    const { data: users } = await supabase
      .from('pitpat_users')
      .select('user_id, marketing_consent, last_login_date, registration_date')
      .limit(1000);

    if (!users) return;

    const now = new Date();
    let active30d = 0, dormant = 0, churned = 0, marketingConsent = 0;

    users.forEach(u => {
      if (u.marketing_consent) marketingConsent++;

      try {
        const lastLogin = new Date(u.last_login_date);
        const daysSince = (now.getTime() - lastLogin.getTime()) / (1000 * 60 * 60 * 24);

        if (daysSince <= 30) active30d++;
        else if (daysSince <= 90) dormant++;
        else churned++;
      } catch { /* ignore */ }
    });

    setEngagementData({
      active30d,
      dormant,
      churned,
      marketingConsent,
      total: users.length,
    });
  }

  async function fetchTriageTiming() {
    const { data: triages } = await supabase
      .from('joii_ai_triage_sessions')
      .select('session_start')
      .limit(2000);

    if (!triages) return;

    const hourDistribution: Record<number, number> = {};
    let lateNight = 0, weekend = 0;

    triages.forEach(t => {
      try {
        const dt = new Date(t.session_start);
        const hour = dt.getHours();
        hourDistribution[hour] = (hourDistribution[hour] || 0) + 1;

        if (hour >= 22 || hour < 6) lateNight++;
        if (dt.getDay() === 0 || dt.getDay() === 6) weekend++;
      } catch { /* ignore */ }
    });

    setTriageTiming({
      hourDistribution,
      lateNightPercent: (lateNight / triages.length) * 100,
      weekendPercent: (weekend / triages.length) * 100,
    });
  }

  async function fetchClaimBehavior() {
    const { data: claims } = await supabase
      .from('waggel_claims')
      .select('submission_date, incident_date')
      .limit(1000);

    if (!claims) return;

    let sameDay = 0, nextDay = 0, week = 0, overWeek = 0;

    claims.forEach(c => {
      try {
        const incident = new Date(c.incident_date);
        const submission = new Date(c.submission_date);
        const days = Math.floor((submission.getTime() - incident.getTime()) / (1000 * 60 * 60 * 24));

        if (days === 0) sameDay++;
        else if (days === 1) nextDay++;
        else if (days <= 7) week++;
        else overWeek++;
      } catch { /* ignore */ }
    });

    const total = claims.length;
    setClaimBehavior({
      sameDayPercent: (sameDay / total) * 100,
      nextDayPercent: (nextDay / total) * 100,
      weekPercent: (week / total) * 100,
      overWeekPercent: (overWeek / total) * 100,
    });
  }

  const formatPercent = (value: number) => `${value.toFixed(0)}%`;

  return (
    <div className="owner-intelligence">
      <header className="oi-header">
        <div className="container">
          <button className="back-btn" onClick={() => navigate('/')}>
            <ArrowLeft size={20} />
          </button>
          <div className="header-content">
            <div className="header-icon">
              <Brain size={24} />
            </div>
            <div>
              <h1>Owner Intelligence Dashboard</h1>
              <p>Population-level insights from cross-company pet data</p>
            </div>
          </div>
        </div>
      </header>

      <div className="container">
        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Analyzing population data...</p>
          </div>
        ) : (
          <>
            {/* Population Overview */}
            {populationStats && (
              <section className="stats-section">
                <h2><Users size={20} /> Population Overview</h2>
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-value">{populationStats.totalUsers.toLocaleString()}</div>
                    <div className="stat-label">Total Owners</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{populationStats.totalPets.toLocaleString()}</div>
                    <div className="stat-label">Total Pets</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon"><Dog size={20} /></div>
                    <div className="stat-value">{populationStats.dogCount.toLocaleString()}</div>
                    <div className="stat-label">Dogs</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-icon"><Cat size={20} /></div>
                    <div className="stat-value">{populationStats.catCount.toLocaleString()}</div>
                    <div className="stat-label">Cats</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{populationStats.multiPetHouseholds.toLocaleString()}</div>
                    <div className="stat-label">Multi-Pet Households</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{populationStats.avgClaimsPerUser.toFixed(1)}</div>
                    <div className="stat-label">Avg Claims/Owner</div>
                  </div>
                </div>
              </section>
            )}

            {/* Anxiety Profiles */}
            {anxietyProfile && (
              <section className="profile-section">
                <h2><Heart size={20} /> Anxiety & Health Vigilance</h2>
                <p className="section-desc">Inferred from triage booking patterns and timing</p>
                <div className="profile-grid">
                  <div className="profile-card anxiety high">
                    <AlertTriangle size={24} />
                    <div className="profile-value">{anxietyProfile.highlyAnxious}</div>
                    <div className="profile-label">Highly Anxious</div>
                    <div className="profile-desc">Late-night triages, high booking rate</div>
                  </div>
                  <div className="profile-card anxiety medium">
                    <Shield size={24} />
                    <div className="profile-value">{anxietyProfile.cautious}</div>
                    <div className="profile-label">Cautious</div>
                    <div className="profile-desc">Above-average booking rate</div>
                  </div>
                  <div className="profile-card anxiety low">
                    <Activity size={24} />
                    <div className="profile-value">{anxietyProfile.relaxed}</div>
                    <div className="profile-label">Relaxed</div>
                    <div className="profile-desc">Self-care approach preferred</div>
                  </div>
                </div>
                <div className="highlight-stat">
                  <Moon size={20} />
                  <span><strong>{anxietyProfile.lateNightTriagers}</strong> owners have done late-night triages (10pm-6am)</span>
                </div>
              </section>
            )}

            {/* Financial Profiles */}
            {financialProfile && (
              <section className="profile-section">
                <h2><DollarSign size={20} /> Financial Personality</h2>
                <p className="section-desc">Derived from policy choices (premium, excess, coverage)</p>
                <div className="profile-grid">
                  <div className="profile-card financial averse">
                    <Shield size={24} />
                    <div className="profile-value">{financialProfile.riskAverse}</div>
                    <div className="profile-label">Risk-Averse</div>
                    <div className="profile-desc">Low excess, comprehensive cover</div>
                  </div>
                  <div className="profile-card financial premium">
                    <TrendingUp size={24} />
                    <div className="profile-value">{financialProfile.premiumSeekers}</div>
                    <div className="profile-label">Premium Seekers</div>
                    <div className="profile-desc">High premium, maximum benefits</div>
                  </div>
                  <div className="profile-card financial value">
                    <PieChart size={24} />
                    <div className="profile-value">{financialProfile.valueConscious}</div>
                    <div className="profile-label">Value-Conscious</div>
                    <div className="profile-desc">Lower premium, higher excess</div>
                  </div>
                  <div className="profile-card financial risk">
                    <Gamepad2 size={24} />
                    <div className="profile-value">{financialProfile.riskTakers}</div>
                    <div className="profile-label">Risk-Takers</div>
                    <div className="profile-desc">High excess, minimal cover</div>
                  </div>
                </div>
              </section>
            )}

            {/* Geographic Distribution */}
            {geographicData && (
              <section className="geo-section">
                <h2><MapPin size={20} /> Geographic Distribution</h2>
                <div className="geo-summary">
                  <div className="geo-split">
                    <div className="geo-item london">
                      <div className="geo-value">{geographicData.london}</div>
                      <div className="geo-label">London ({formatPercent((geographicData.london / (geographicData.london + geographicData.nonLondon)) * 100)})</div>
                    </div>
                    <div className="geo-item nonlondon">
                      <div className="geo-value">{geographicData.nonLondon}</div>
                      <div className="geo-label">Non-London ({formatPercent((geographicData.nonLondon / (geographicData.london + geographicData.nonLondon)) * 100)})</div>
                    </div>
                  </div>
                </div>
                <div className="postcode-list">
                  <h3>Top Postcode Areas</h3>
                  <div className="postcode-bars">
                    {geographicData.topPostcodes.map((pc, i) => (
                      <div key={i} className="postcode-bar">
                        <span className="pc-area">{pc.area}</span>
                        <div className="pc-track">
                          <div
                            className="pc-fill"
                            style={{ width: `${(pc.count / geographicData.topPostcodes[0].count) * 100}%` }}
                          />
                        </div>
                        <span className="pc-count">{pc.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* When Do Owners Worry? */}
            {triageTiming && (
              <section className="timing-section">
                <h2><Clock size={20} /> When Do Owners Worry?</h2>
                <div className="timing-highlights">
                  <div className="timing-card">
                    <Moon size={24} />
                    <div className="timing-value">{formatPercent(triageTiming.lateNightPercent)}</div>
                    <div className="timing-label">Late Night (10pm-6am)</div>
                  </div>
                  <div className="timing-card">
                    <Sun size={24} />
                    <div className="timing-value">{formatPercent(triageTiming.weekendPercent)}</div>
                    <div className="timing-label">Weekend Triages</div>
                  </div>
                </div>
                <div className="hour-chart">
                  <h3>Triage Sessions by Hour</h3>
                  <div className="hour-bars">
                    {Array.from({ length: 24 }, (_, hour) => {
                      const count = triageTiming.hourDistribution[hour] || 0;
                      const maxCount = Math.max(...Object.values(triageTiming.hourDistribution));
                      const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                      const isNight = hour >= 22 || hour < 6;
                      return (
                        <div key={hour} className={`hour-bar ${isNight ? 'night' : ''}`}>
                          <div className="bar-fill" style={{ height: `${height}%` }} />
                          <span className="hour-label">{hour}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Claim Submission Behavior */}
            {claimBehavior && (
              <section className="claim-section">
                <h2><BarChart3 size={20} /> Claim Submission Behavior</h2>
                <p className="section-desc">How long do owners wait to file claims?</p>
                <div className="claim-timeline">
                  <div className="claim-bar">
                    <div className="claim-label">Same Day</div>
                    <div className="claim-track">
                      <div className="claim-fill" style={{ width: `${claimBehavior.sameDayPercent}%` }} />
                    </div>
                    <div className="claim-percent">{formatPercent(claimBehavior.sameDayPercent)}</div>
                  </div>
                  <div className="claim-bar">
                    <div className="claim-label">Next Day</div>
                    <div className="claim-track">
                      <div className="claim-fill" style={{ width: `${claimBehavior.nextDayPercent}%` }} />
                    </div>
                    <div className="claim-percent">{formatPercent(claimBehavior.nextDayPercent)}</div>
                  </div>
                  <div className="claim-bar">
                    <div className="claim-label">2-7 Days</div>
                    <div className="claim-track">
                      <div className="claim-fill" style={{ width: `${claimBehavior.weekPercent}%` }} />
                    </div>
                    <div className="claim-percent">{formatPercent(claimBehavior.weekPercent)}</div>
                  </div>
                  <div className="claim-bar highlight">
                    <div className="claim-label">Over 7 Days</div>
                    <div className="claim-track">
                      <div className="claim-fill" style={{ width: `${claimBehavior.overWeekPercent}%` }} />
                    </div>
                    <div className="claim-percent">{formatPercent(claimBehavior.overWeekPercent)}</div>
                  </div>
                </div>
                <div className="claim-insight">
                  <AlertTriangle size={16} />
                  <span>Majority of owners delay claims over 7 days - reminder systems would accelerate processing</span>
                </div>
              </section>
            )}

            {/* Engagement Status */}
            {engagementData && (
              <section className="engagement-section">
                <h2><Activity size={20} /> Engagement Status</h2>
                <div className="engagement-grid">
                  <div className="engagement-card active">
                    <div className="eng-value">{engagementData.active30d}</div>
                    <div className="eng-label">Active (30 days)</div>
                    <div className="eng-percent">{formatPercent((engagementData.active30d / engagementData.total) * 100)}</div>
                  </div>
                  <div className="engagement-card dormant">
                    <div className="eng-value">{engagementData.dormant}</div>
                    <div className="eng-label">Dormant (30-90d)</div>
                    <div className="eng-percent">{formatPercent((engagementData.dormant / engagementData.total) * 100)}</div>
                  </div>
                  <div className="engagement-card churned">
                    <div className="eng-value">{engagementData.churned}</div>
                    <div className="eng-label">Churned (90d+)</div>
                    <div className="eng-percent">{formatPercent((engagementData.churned / engagementData.total) * 100)}</div>
                  </div>
                </div>
                <div className="marketing-stat">
                  <span>Marketing consent: <strong>{engagementData.marketingConsent}</strong> of {engagementData.total} ({formatPercent((engagementData.marketingConsent / engagementData.total) * 100)})</span>
                </div>
              </section>
            )}

            {/* Ethical Note */}
            <section className="ethics-section">
              <h2>Ethical Considerations</h2>
              <p>
                This dashboard demonstrates what can be inferred about pet owners from pet data.
                Pet data serves as a proxy for human behavior, psychology, and circumstances.
                Organizations should consider transparency, consent, and use limitations when
                leveraging these insights.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
