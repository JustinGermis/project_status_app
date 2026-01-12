/**
 * Cross-Company Data Fetching and Matching
 * Joins data across PitPat, Waggel, Joii, and Biscuit
 */

import { supabase } from './supabase';

// ============================================
// PAGINATION HELPER
// ============================================

/**
 * Fetch all rows from a table using pagination to bypass the 1000 row limit.
 * Supabase/PostgREST has a default max of 1000 rows per request.
 */
async function fetchAllRows(
  table: string,
  columns: string = '*',
  maxRows: number = 50000
): Promise<any[]> {
  const PAGE_SIZE = 1000;
  let allData: any[] = [];
  let offset = 0;
  let hasMore = true;

  while (hasMore && allData.length < maxRows) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      console.error(`Error fetching ${table}:`, error);
      break;
    }

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allData = [...allData, ...data];
      offset += PAGE_SIZE;
      if (data.length < PAGE_SIZE) {
        hasMore = false;
      }
    }
  }

  return allData;
}

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface MatchedOwner {
  id: string;
  email?: string;
  // PitPat data
  pitpat?: {
    userId: string;
    dogs: PitPatDog[];
    avgActivityGoalPct: number;
    activityVolatility: number;
    lastLoginDaysAgo: number;
  };
  // Waggel data
  waggel?: {
    customerId: string;
    postcode: string;
    pets: WaggelPet[];
    policies: WaggelPolicy[];
    claims: WaggelClaim[];
    totalClaimAmount: number;
    claimCount: number;
    avgExcess: number;
    avgPremium: number;
  };
  // Joii data
  joii?: {
    triageSessions: JoiiTriage[];
    consultations: JoiiConsultation[];
    triageCount: number;
    lateNightTriageRate: number;
    bookingRate: number;
    avgUrgencyLevel: number;
  };
  // Biscuit data
  biscuit?: {
    activities: BiscuitActivity[];
    avgWalkDistance: number;
    weatherResilience: number; // % of walks in bad weather
    challengeCompletionRate: number;
  };
}

interface PitPatDog {
  dogId: string;
  name: string;
  breed: string;
  idealDailyMinutes: number;
  baselineActivityMins: number;
  dailySummaries: { date: string; goalPct: number; activeMins: number }[];
}

interface WaggelPet {
  petId: string;
  name: string;
  species: string;
  breed: string;
  ageYears: number;
}

interface WaggelPolicy {
  monthlyPremium: number;
  excessAmount: number;
  annualLimit: number;
}

interface WaggelClaim {
  claimId: string;
  petId: string;
  incidentDate: string;
  submissionDate: string;
  conditionCategory: string;
  settlementAmount: number;
}

interface JoiiTriage {
  sessionId: string;
  sessionStart: string;
  urgencyLevel: string;
  userAction: string;
  confidenceScore: number;
}

interface JoiiConsultation {
  consultationId: string;
  conditionCategory: string;
  outcomeStatus: string;
}

interface BiscuitActivity {
  activityId: string;
  date: string;
  distanceKm: number;
  durationMinutes: number;
  weatherCondition: string;
}

// ============================================
// DATA FETCHING
// ============================================

/**
 * Fetch and match all cross-company data
 * Returns matched owners with data from all available sources
 */
export async function fetchCrossCompanyData(): Promise<MatchedOwner[]> {
  // Fetch all data in parallel using pagination to get full datasets
  const [
    pitpatUsersData,
    pitpatDogsData,
    pitpatSummariesData,
    waggelCustomersData,
    waggelPetsData,
    waggelPoliciesData,
    waggelClaimsData,
    joiiTriagesData,
    _joiiConsultationsData,
    biscuitActivitiesData
  ] = await Promise.all([
    fetchAllRows('pitpat_users', '*', 5000),
    fetchAllRows('pitpat_dogs', '*', 15000),
    fetchAllRows('pitpat_daily_summaries', '*', 50000),
    fetchAllRows('waggel_customers', '*', 5000),
    fetchAllRows('waggel_pets', '*', 25000),
    fetchAllRows('waggel_policies', '*', 25000),
    fetchAllRows('waggel_claims', '*', 10000),
    fetchAllRows('joii_ai_triage_sessions', '*', 10000),
    fetchAllRows('joii_consultations', '*', 10000),
    fetchAllRows('biscuit_activities', '*', 20000)
  ]);

  // Build lookup maps
  const pitpatUserMap = new Map<string, any>();
  const waggelCustomerMap = new Map<string, any>();

  // Index PitPat users by email
  pitpatUsersData.forEach(user => {
    if (user.email) {
      pitpatUserMap.set(user.email.toLowerCase(), user);
    }
  });

  // Index Waggel customers by email
  waggelCustomersData.forEach(customer => {
    if (customer.email) {
      waggelCustomerMap.set(customer.email.toLowerCase(), customer);
    }
  });

  // Find all unique emails across both systems
  const allEmails = new Set<string>();
  pitpatUsersData.forEach(u => u.email && allEmails.add(u.email.toLowerCase()));
  waggelCustomersData.forEach(c => c.email && allEmails.add(c.email.toLowerCase()));

  // Build matched owners
  const matchedOwners: MatchedOwner[] = [];

  for (const email of allEmails) {
    const owner: MatchedOwner = {
      id: email,
      email
    };

    // Match PitPat data
    const pitpatUser = pitpatUserMap.get(email);
    if (pitpatUser) {
      const userDogs = pitpatDogsData.filter(d => d.user_id === pitpatUser.user_id);
      const dogIds = new Set(userDogs.map(d => d.dog_id));
      const summaries = pitpatSummariesData.filter(s => dogIds.has(s.dog_id));

      const goalPcts = summaries.map(s => s.goal_percentage || 0).filter(p => p > 0);
      const avgGoalPct = goalPcts.length > 0
        ? goalPcts.reduce((a, b) => a + b, 0) / goalPcts.length
        : 0;

      // Calculate volatility (std dev of goal %)
      const volatility = calculateStdDev(goalPcts);

      // Days since last login
      const lastLogin = new Date(pitpatUser.last_login_date);
      const daysSinceLogin = Math.floor((Date.now() - lastLogin.getTime()) / (1000 * 60 * 60 * 24));

      owner.pitpat = {
        userId: pitpatUser.user_id,
        dogs: userDogs.map(d => ({
          dogId: d.dog_id,
          name: d.name,
          breed: d.breed,
          idealDailyMinutes: d.ideal_daily_minutes || 60,
          baselineActivityMins: d.baseline_activity_mins || 0,
          dailySummaries: summaries
            .filter(s => s.dog_id === d.dog_id)
            .map(s => ({
              date: s.date,
              goalPct: s.goal_percentage || 0,
              activeMins: s.total_active_minutes || 0
            }))
        })),
        avgActivityGoalPct: avgGoalPct,
        activityVolatility: volatility,
        lastLoginDaysAgo: daysSinceLogin
      };
    }

    // Match Waggel data
    const waggelCustomer = waggelCustomerMap.get(email);
    if (waggelCustomer) {
      const customerPets = waggelPetsData.filter(p => p.customer_id === waggelCustomer.customer_id);
      const customerPolicies = waggelPoliciesData.filter(p => p.customer_id === waggelCustomer.customer_id);
      const customerClaims = waggelClaimsData.filter(c => c.customer_id === waggelCustomer.customer_id);

      const totalClaimAmount = customerClaims.reduce((sum, c) => sum + (parseFloat(c.settlement_amount) || 0), 0);
      const avgExcess = customerPolicies.length > 0
        ? customerPolicies.reduce((sum, p) => sum + (parseFloat(p.excess_amount) || 0), 0) / customerPolicies.length
        : 0;
      const avgPremium = customerPolicies.length > 0
        ? customerPolicies.reduce((sum, p) => sum + (parseFloat(p.monthly_premium) || 0), 0) / customerPolicies.length
        : 0;

      owner.waggel = {
        customerId: waggelCustomer.customer_id,
        postcode: waggelCustomer.postcode || '',
        pets: customerPets.map(p => ({
          petId: p.pet_id,
          name: p.name,
          species: p.species,
          breed: p.breed,
          ageYears: p.age_years || 0
        })),
        policies: customerPolicies.map(p => ({
          monthlyPremium: parseFloat(p.monthly_premium) || 0,
          excessAmount: parseFloat(p.excess_amount) || 0,
          annualLimit: parseFloat(p.annual_limit) || 0
        })),
        claims: customerClaims.map(c => ({
          claimId: c.claim_id,
          petId: c.pet_id,
          incidentDate: c.incident_date,
          submissionDate: c.submission_date,
          conditionCategory: c.condition_category,
          settlementAmount: parseFloat(c.settlement_amount) || 0
        })),
        totalClaimAmount,
        claimCount: customerClaims.length,
        avgExcess,
        avgPremium
      };
    }

    // Match Joii data (by user_id pattern matching or pet correlation)
    // For now, match based on pet names or similar heuristics
    const ownerPetNames = new Set([
      ...(owner.pitpat?.dogs.map(d => d.name.toLowerCase()) || []),
      ...(owner.waggel?.pets.map(p => p.name.toLowerCase()) || [])
    ]);

    if (ownerPetNames.size > 0) {
      // Find triages where pet name might match (simplified matching)
      const matchedTriages = joiiTriagesData.filter(t => {
        // Match by user_id if we have it, or by pet correlation
        return t.user_id && (
          owner.pitpat?.userId === t.user_id ||
          owner.waggel?.customerId === t.user_id
        );
      });

      if (matchedTriages.length > 0) {
        const lateNightTriages = matchedTriages.filter(t => {
          const hour = new Date(t.session_start).getHours();
          return hour >= 22 || hour < 6;
        });

        const bookings = matchedTriages.filter(t => t.user_action === 'book_consultation');

        const urgencyScores: Record<string, number> = {
          'low': 1, 'routine': 2, 'medium': 2, 'urgent': 3, 'high': 3, 'emergency': 4
        };
        const avgUrgency = matchedTriages.length > 0
          ? matchedTriages.reduce((sum, t) => sum + (urgencyScores[t.urgency_level] || 2), 0) / matchedTriages.length
          : 0;

        owner.joii = {
          triageSessions: matchedTriages.map(t => ({
            sessionId: t.session_id || t.triage_id,
            sessionStart: t.session_start,
            urgencyLevel: t.urgency_level,
            userAction: t.user_action,
            confidenceScore: t.confidence_score || 0
          })),
          consultations: [],
          triageCount: matchedTriages.length,
          lateNightTriageRate: matchedTriages.length > 0 ? lateNightTriages.length / matchedTriages.length : 0,
          bookingRate: matchedTriages.length > 0 ? bookings.length / matchedTriages.length : 0,
          avgUrgencyLevel: avgUrgency
        };
      }
    }

    // Match Biscuit data
    const matchedActivities = biscuitActivitiesData.filter(a => {
      return a.user_id && (
        owner.pitpat?.userId === a.user_id ||
        owner.waggel?.customerId === a.user_id
      );
    });

    if (matchedActivities.length > 0) {
      const badWeatherWalks = matchedActivities.filter(a =>
        ['rain', 'light_rain', 'snow', 'windy'].includes(a.weather_condition)
      );

      owner.biscuit = {
        activities: matchedActivities.map(a => ({
          activityId: a.activity_id,
          date: a.date || a.start_time,
          distanceKm: a.distance_km || 0,
          durationMinutes: a.duration_minutes || 0,
          weatherCondition: a.weather_condition || 'unknown'
        })),
        avgWalkDistance: matchedActivities.reduce((sum, a) => sum + (a.distance_km || 0), 0) / matchedActivities.length,
        weatherResilience: matchedActivities.length > 0 ? badWeatherWalks.length / matchedActivities.length : 0,
        challengeCompletionRate: 0 // Would need challenges table
      };
    }

    // Only include owners with data from at least 2 sources
    const sourceCount = [owner.pitpat, owner.waggel, owner.joii, owner.biscuit].filter(Boolean).length;
    if (sourceCount >= 2) {
      matchedOwners.push(owner);
    }
  }

  return matchedOwners;
}

// ============================================
// DERIVED METRICS
// ============================================

/**
 * Calculate anxiety score from Joii behavior
 * Higher = more anxious
 */
export function calculateAnxietyScore(owner: MatchedOwner): number {
  if (!owner.joii) return 0;

  const triageFreqWeight = 0.40;
  const lateNightWeight = 0.35;
  const bookingRateWeight = 0.25;

  // Normalize triage frequency (assume max 10 per month is very high)
  const triageFreqNorm = Math.min(owner.joii.triageCount / 10, 1);

  return (
    triageFreqWeight * triageFreqNorm +
    lateNightWeight * owner.joii.lateNightTriageRate +
    bookingRateWeight * owner.joii.bookingRate
  );
}

/**
 * Calculate insurance risk tolerance
 * Higher = more willing to take risk (high excess, low premium)
 */
export function calculateRiskTolerance(owner: MatchedOwner): number {
  if (!owner.waggel || owner.waggel.policies.length === 0) return 0.5;

  // Normalize excess (assume £500 is max reasonable)
  const excessNorm = Math.min(owner.waggel.avgExcess / 500, 1);

  // Normalize premium inversely (assume £80/mo is high)
  const premiumNorm = 1 - Math.min(owner.waggel.avgPremium / 80, 1);

  return (excessNorm + premiumNorm) / 2;
}

/**
 * Calculate activity compliance score
 * Higher = meets activity goals more consistently
 */
export function calculateActivityCompliance(owner: MatchedOwner): number {
  if (!owner.pitpat) return 0;
  return Math.min(owner.pitpat.avgActivityGoalPct / 100, 1);
}

/**
 * Calculate engagement score across all platforms
 */
export function calculateEngagementScore(owner: MatchedOwner): number {
  let score = 0;
  let weights = 0;

  if (owner.pitpat) {
    // Login recency (0-1, 1 = logged in today)
    const loginScore = Math.max(0, 1 - owner.pitpat.lastLoginDaysAgo / 90);
    score += loginScore * 0.3;
    weights += 0.3;
  }

  if (owner.biscuit) {
    // Activity frequency (assume 1 walk per day is good)
    const walkScore = Math.min(owner.biscuit.activities.length / 30, 1);
    score += walkScore * 0.4;
    weights += 0.4;
  }

  if (owner.joii) {
    // Using the platform at all is engagement
    const useScore = owner.joii.triageCount > 0 ? 1 : 0;
    score += useScore * 0.3;
    weights += 0.3;
  }

  return weights > 0 ? score / weights : 0;
}

/**
 * Build feature vector for clustering
 */
export function buildFeatureVector(owner: MatchedOwner): number[] {
  return [
    calculateActivityCompliance(owner),
    owner.pitpat?.activityVolatility || 0,
    calculateAnxietyScore(owner),
    owner.joii?.lateNightTriageRate || 0,
    calculateRiskTolerance(owner),
    owner.waggel?.avgPremium ? owner.waggel.avgPremium / 80 : 0.5,
    owner.waggel?.claimCount ? Math.min(owner.waggel.claimCount / 5, 1) : 0,
    calculateEngagementScore(owner),
    owner.biscuit?.weatherResilience || 0
  ];
}

// ============================================
// ANALYSIS-READY DATA EXTRACTION
// ============================================

/**
 * Extract paired data for correlation analysis
 */
export function extractCorrelationPairs(owners: MatchedOwner[]): {
  activityVsClaims: { activity: number[]; claims: number[] };
  anxietyVsExcess: { anxiety: number[]; excess: number[] };
  engagementVsClaims: { engagement: number[]; claims: number[] };
} {
  const activityVsClaims = { activity: [] as number[], claims: [] as number[] };
  const anxietyVsExcess = { anxiety: [] as number[], excess: [] as number[] };
  const engagementVsClaims = { engagement: [] as number[], claims: [] as number[] };

  for (const owner of owners) {
    // Activity vs Claims (need both PitPat and Waggel)
    if (owner.pitpat && owner.waggel) {
      activityVsClaims.activity.push(owner.pitpat.avgActivityGoalPct);
      activityVsClaims.claims.push(owner.waggel.claimCount);
    }

    // Anxiety vs Excess (need both Joii and Waggel)
    if (owner.joii && owner.waggel && owner.waggel.policies.length > 0) {
      anxietyVsExcess.anxiety.push(calculateAnxietyScore(owner));
      anxietyVsExcess.excess.push(owner.waggel.avgExcess);
    }

    // Engagement vs Claims (need Waggel)
    if (owner.waggel) {
      engagementVsClaims.engagement.push(calculateEngagementScore(owner));
      engagementVsClaims.claims.push(owner.waggel.claimCount);
    }
  }

  return { activityVsClaims, anxietyVsExcess, engagementVsClaims };
}

/**
 * Extract groups for effect size comparison
 */
export function extractComparisonGroups(owners: MatchedOwner[]): {
  highActivityClaims: number[];
  lowActivityClaims: number[];
  anxiousClaims: number[];
  relaxedClaims: number[];
} {
  const highActivityClaims: number[] = [];
  const lowActivityClaims: number[] = [];
  const anxiousClaims: number[] = [];
  const relaxedClaims: number[] = [];

  for (const owner of owners) {
    if (owner.pitpat && owner.waggel) {
      if (owner.pitpat.avgActivityGoalPct >= 80) {
        highActivityClaims.push(owner.waggel.claimCount);
      } else if (owner.pitpat.avgActivityGoalPct < 50) {
        lowActivityClaims.push(owner.waggel.claimCount);
      }
    }

    if (owner.joii && owner.waggel) {
      const anxiety = calculateAnxietyScore(owner);
      if (anxiety >= 0.6) {
        anxiousClaims.push(owner.waggel.claimCount);
      } else if (anxiety < 0.3) {
        relaxedClaims.push(owner.waggel.claimCount);
      }
    }
  }

  return { highActivityClaims, lowActivityClaims, anxiousClaims, relaxedClaims };
}

/**
 * Build contingency table for odds ratio
 */
export function buildContingencyTable(
  owners: MatchedOwner[],
  exposureFn: (o: MatchedOwner) => boolean,
  outcomeFn: (o: MatchedOwner) => boolean
): { a: number; b: number; c: number; d: number } {
  let a = 0, b = 0, c = 0, d = 0;

  for (const owner of owners) {
    const exposed = exposureFn(owner);
    const outcome = outcomeFn(owner);

    if (exposed && outcome) a++;
    else if (exposed && !outcome) b++;
    else if (!exposed && outcome) c++;
    else d++;
  }

  return { a, b, c, d };
}

// ============================================
// HELPERS
// ============================================

function calculateStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const squareDiffs = values.map(v => Math.pow(v - avg, 2));
  return Math.sqrt(squareDiffs.reduce((a, b) => a + b, 0) / (values.length - 1));
}
