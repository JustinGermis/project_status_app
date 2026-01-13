/**
 * Companion Platform - Unified Data Layer
 *
 * Combines data from all sources into a single pet-centric view:
 * - PitPat (activity)
 * - Waggel (insurance, claims)
 * - Joii (triage, consultations)
 * - Biscuit (walks)
 * - _extra tables (vet records, purchases, nutrition, training, social, media, lineage, vaccinations)
 */

import { supabase } from './supabase';
import { getCorrelationPercentages, CorrelationPercentages } from './crossCompanyAnalytics';

// ============================================
// CORE TYPES
// ============================================

export interface CompanionPet {
  id: string;
  name: string;
  breed: string;
  species: string;
  ageYears: number;
  ownerEmail: string;

  // Lifecycle stage
  lifecycleStage: LifecycleStage;

  // Health score (0-100)
  healthScore: number;
  healthTrend: 'improving' | 'stable' | 'declining';

  // Activity
  activity: {
    dailyGoalPct: number;
    weeklyAvgMinutes: number;
    trend: number; // % change from last week
    recentDrop: boolean; // Alert: significant drop detected
    dropPercent?: number;
  };

  // Insurance
  insurance: {
    hasPolicy: boolean;
    monthlyPremium?: number;
    excess?: number;
    claimCount: number;
    totalClaimed: number;
    recentClaims: ClaimSummary[];
  };

  // Health records
  health: {
    lastVetVisit?: string;
    upcomingVaccinations: Vaccination[];
    conditions: string[];
    vetRecords: VetRecord[];
    predictedRisks: PredictedRisk[];
  };

  // Nutrition
  nutrition: {
    currentFood?: string;
    foodType?: string;
    appetiteStatus: 'normal' | 'reduced' | 'poor';
    giRiskLevel: 'low' | 'medium' | 'high';
  };

  // Training & behavior
  training: {
    method?: string;
    sessionsThisMonth: number;
    anxietyRisk: 'low' | 'medium' | 'high';
  };

  // Social
  social: {
    connectionCount: number;
    regularPlaymates: number;
    kennelCoughRisk: 'low' | 'medium' | 'high';
  };

  // Owner behavior signals
  ownerSignals: {
    anxietyScore: number; // 0-1
    engagementScore: number; // 0-1
    complianceScore: number; // 0-1
    lateNightTriageRate: number;
  };

  // Lineage
  lineage?: {
    sourceType: string;
    sourceName: string;
    sourceRating?: number;
    hereditaryRisks: string[];
  };

  // Actions - what should the owner do NOW
  actions: Action[];
}

export type LifecycleStage =
  | 'choosing'      // Researching
  | 'onboarding'    // First 90 days
  | 'daily_care'    // Ongoing
  | 'health_event'  // Active issue
  | 'life_change'   // Major transition
  | 'senior'        // Age 7+
  | 'end_of_life';  // Final stage

export interface Action {
  id: string;
  priority: 'urgent' | 'important' | 'suggested';
  title: string;
  description: string;
  reason: string; // Why we're suggesting this
  dataSource: string; // Which cross-company insight drove this
}

export interface ClaimSummary {
  date: string;
  condition: string;
  amount: number;
  status: string;
}

export interface Vaccination {
  name: string;
  dueDate: string;
  overdueDays: number;
}

export interface VetRecord {
  date: string;
  type: string;
  diagnosis: string;
  severity: string;
  cost: number;
  hadActivityDrop: boolean;
}

export interface PredictedRisk {
  condition: string;
  probability: number; // 0-1
  timeframe: string;
  basedOn: string; // What data led to this prediction
  preventable: boolean;
  preventionAction?: string;
}

// ============================================
// DATA FETCHING
// ============================================

// Fetch activity data in batches to work around Supabase's 1000-row default limit
async function fetchActivityDataInBatches(petIds: string[]): Promise<any[]> {
  if (petIds.length === 0) return [];

  // Split pet IDs into batches of 50 to ensure we get all activity per pet
  const batchSize = 50;
  const batches: string[][] = [];
  for (let i = 0; i < petIds.length; i += batchSize) {
    batches.push(petIds.slice(i, i + batchSize));
  }

  // Fetch activity for each batch in parallel
  const batchResults = await Promise.all(
    batches.map(batch =>
      supabase
        .from('pitpat_daily_summaries')
        .select('*')
        .in('dog_id', batch)
        .order('date', { ascending: false })
        .limit(1000)
    )
  );

  // Combine all results
  return batchResults.flatMap(r => r.data || []);
}

export async function fetchCompanionPets(ownerEmail?: string): Promise<CompanionPet[]> {
  // Fetch correlation percentages from real data (cached for performance)
  const correlationPcts = await getCorrelationPercentages();

  // First fetch pets to get their IDs - get all 14k+ dogs
  const { data: pitpatPets } = await supabase.from('pitpat_dogs').select('*').limit(15000);
  const petIds = (pitpatPets || []).map(p => p.dog_id).filter(Boolean);

  // Now fetch all other data in parallel with higher limits
  const queries = [
    // Fetch activity data in batches to work around Supabase 1000-row limit
    fetchActivityDataInBatches(petIds),
    supabase.from('waggel_pets').select('*').limit(25000),
    supabase.from('waggel_policies').select('*').limit(25000),
    supabase.from('waggel_claims').select('*').limit(10000),
    supabase.from('joii_ai_triage_sessions').select('*').limit(5000),
    supabase.from('breeder_lineage_extra').select('*').limit(1000),
    supabase.from('vet_records_extra').select('*').limit(10000),
    supabase.from('purchases_extra').select('*').limit(10000),
    supabase.from('nutrition_extra').select('*').order('date', { ascending: false }).limit(50000),
    supabase.from('training_extra').select('*').limit(15000),
    supabase.from('social_connections_extra').select('*').limit(5000),
    supabase.from('vaccinations_extra').select('*').limit(5000),
  ];

  const results = await Promise.all(queries);

  const [
    pitpatActivity, waggelPets, waggelPolicies, waggelClaims,
    joiiTriages, lineage, vetRecords, purchases, nutrition, training, social, vaccinations
  ] = results.map(r => Array.isArray(r) ? r : (r.data || []));

  // Build lookup maps
  const activityByPet = groupBy(pitpatActivity, 'dog_id');
  const policiesByCustomer = groupBy(waggelPolicies, 'customer_id');
  const claimsByPet = groupBy(waggelClaims, 'pet_id');
  const triagesByUser = groupBy(joiiTriages, 'user_id');
  const lineageByPet = keyBy(lineage, 'pet_id');
  const vetByPet = groupBy(vetRecords, 'pet_id');
  const purchasesByPet = groupBy(purchases, 'pet_id');
  const nutritionByPet = groupBy(nutrition, 'pet_id');
  const trainingByPet = groupBy(training, 'pet_id');
  const socialByPet = groupBy(social, 'pet_id');
  const vaccinationsByPet = groupBy(vaccinations, 'pet_id');

  // Build unified pet profiles
  const pets: CompanionPet[] = [];

  for (const pet of (pitpatPets || [])) {
    if (ownerEmail && pet.owner_email?.toLowerCase() !== ownerEmail.toLowerCase()) {
      continue;
    }

    const petId = pet.dog_id; // pitpat_dogs uses dog_id, not pet_id
    const activity = activityByPet[petId] || [];
    const vetRecs = vetByPet[petId] || [];
    const petPurchases = purchasesByPet[petId] || [];
    const petNutrition = nutritionByPet[petId] || [];
    const petTraining = trainingByPet[petId] || [];
    const petSocial = socialByPet[petId] || [];
    const petVaccinations = vaccinationsByPet[petId] || [];
    const petLineage = lineageByPet[petId];

    // Find matching Waggel pet
    const waggelPet = waggelPets.find(wp =>
      wp.name?.toLowerCase() === pet.name?.toLowerCase() ||
      wp.pet_id === petId
    );
    const petClaims = waggelPet ? claimsByPet[waggelPet.pet_id] || [] : [];
    const ownerPolicies = waggelPet ? policiesByCustomer[waggelPet.customer_id] || [] : [];

    // Get triages for this owner
    const ownerTriages = triagesByUser[pet.user_id] || [];

    // Calculate metrics
    const recentActivity = activity.slice(0, 14);
    const avgGoalPct = recentActivity.length > 0
      ? recentActivity.reduce((sum, a) => sum + (a.goal_percentage || 0), 0) / recentActivity.length
      : 0;

    const weekAgoActivity = activity.slice(7, 14);
    const thisWeekActivity = activity.slice(0, 7);
    const weekAgoAvg = weekAgoActivity.length > 0
      ? weekAgoActivity.reduce((sum, a) => sum + (a.total_active_minutes || 0), 0) / weekAgoActivity.length
      : 0;
    const thisWeekAvg = thisWeekActivity.length > 0
      ? thisWeekActivity.reduce((sum, a) => sum + (a.total_active_minutes || 0), 0) / thisWeekActivity.length
      : 0;
    const activityTrend = weekAgoAvg > 0 ? ((thisWeekAvg - weekAgoAvg) / weekAgoAvg) * 100 : 0;

    // Detect activity drop (potential illness indicator)
    const recentDrop = activityTrend < -20;

    // Current food from nutrition logs
    const latestNutrition = petNutrition[0];
    const currentFood = latestNutrition?.food_brand;
    const foodType = latestNutrition?.food_type;

    // GI risk based on food brand (from our correlation data)
    const giRiskLevel = getGIRiskLevel(currentFood);

    // Appetite status
    const recentMeals = petNutrition.slice(0, 14);
    const reducedAppetiteMeals = recentMeals.filter(m => m.appetite_level !== 'normal').length;
    const appetiteStatus = reducedAppetiteMeals > 4 ? 'poor' : reducedAppetiteMeals > 1 ? 'reduced' : 'normal';

    // Training method and anxiety risk
    const latestTraining = petTraining[0];
    const trainingMethod = latestTraining?.training_method;
    const sessionsThisMonth = petTraining.filter(t => {
      const date = new Date(t.session_date);
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      return date > monthAgo;
    }).length;
    const anxietyRisk = getAnxietyRisk(trainingMethod, ownerTriages);

    // Social connections and kennel cough risk
    const connectionCount = petSocial.length;
    const regularPlaymates = petSocial.filter(s => s.interaction_count > 5).length;
    const kennelCoughRisk = connectionCount > 8 ? 'high' : connectionCount > 4 ? 'medium' : 'low';

    // Vaccinations due
    const today = new Date();
    const upcomingVaccinations = petVaccinations
      .filter(v => new Date(v.due_date) > today || new Date(v.due_date) > new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000))
      .map(v => ({
        name: v.vaccine_name,
        dueDate: v.due_date,
        overdueDays: Math.max(0, Math.floor((today.getTime() - new Date(v.due_date).getTime()) / (1000 * 60 * 60 * 24)))
      }))
      .sort((a, b) => a.overdueDays - b.overdueDays);

    // Owner signals
    const lateNightTriages = ownerTriages.filter(t => {
      const hour = new Date(t.session_start).getHours();
      return hour >= 22 || hour < 6;
    });
    const lateNightTriageRate = ownerTriages.length > 0 ? lateNightTriages.length / ownerTriages.length : 0;
    const anxietyScore = calculateOwnerAnxiety(ownerTriages, ownerPolicies);

    // Predicted risks (using real correlation percentages from data)
    const predictedRisks = generatePredictedRisks({
      activityTrend,
      giRiskLevel,
      kennelCoughRisk,
      anxietyRisk,
      petLineage,
      vetRecs,
      petPurchases,
      correlationPcts
    });

    // Health score (composite)
    const healthScore = calculateHealthScore({
      avgGoalPct,
      recentDrop,
      giRiskLevel,
      appetiteStatus,
      vetRecs,
      claimCount: petClaims.length
    });

    // Determine lifecycle stage
    const ageYears = pet.age_years || waggelPet?.age_years || 3;
    const lifecycleStage = determineLifecycleStage(ageYears, vetRecs, petClaims);

    // Generate actions (using real correlation percentages from data)
    const actions = generateActions({
      recentDrop,
      activityTrend,
      upcomingVaccinations,
      appetiteStatus,
      predictedRisks,
      giRiskLevel,
      healthScore,
      correlationPcts
    });

    pets.push({
      id: petId,
      name: pet.name || 'Unknown',
      breed: pet.breed || waggelPet?.breed || 'Unknown',
      species: waggelPet?.species || 'dog',
      ageYears,
      ownerEmail: pet.owner_email || '',
      lifecycleStage,
      healthScore,
      healthTrend: activityTrend > 5 ? 'improving' : activityTrend < -10 ? 'declining' : 'stable',
      activity: {
        dailyGoalPct: Math.round(avgGoalPct),
        weeklyAvgMinutes: Math.round(thisWeekAvg),
        trend: Math.round(activityTrend),
        recentDrop,
        dropPercent: recentDrop ? Math.abs(Math.round(activityTrend)) : undefined
      },
      insurance: {
        hasPolicy: ownerPolicies.length > 0,
        monthlyPremium: ownerPolicies[0]?.monthly_premium,
        excess: ownerPolicies[0]?.excess_amount,
        claimCount: petClaims.length,
        totalClaimed: petClaims.reduce((sum, c) => sum + (parseFloat(c.settlement_amount) || 0), 0),
        recentClaims: petClaims.slice(0, 3).map(c => ({
          date: c.incident_date,
          condition: c.condition_category,
          amount: parseFloat(c.settlement_amount) || 0,
          status: c.claim_status
        }))
      },
      health: {
        lastVetVisit: vetRecs[0]?.visit_date,
        upcomingVaccinations,
        conditions: [...new Set(vetRecs.map(v => v.primary_diagnosis).filter(Boolean))].slice(0, 5),
        vetRecords: vetRecs.slice(0, 10).map(v => ({
          date: v.visit_date,
          type: v.visit_type,
          diagnosis: v.primary_diagnosis,
          severity: v.severity,
          cost: v.total_cost,
          hadActivityDrop: v.pre_visit_activity_drop || false
        })),
        predictedRisks
      },
      nutrition: {
        currentFood,
        foodType,
        appetiteStatus,
        giRiskLevel
      },
      training: {
        method: trainingMethod,
        sessionsThisMonth,
        anxietyRisk
      },
      social: {
        connectionCount,
        regularPlaymates,
        kennelCoughRisk
      },
      ownerSignals: {
        anxietyScore,
        engagementScore: Math.min(1, (sessionsThisMonth / 5) * 0.5 + (avgGoalPct / 100) * 0.5),
        complianceScore: avgGoalPct / 100,
        lateNightTriageRate
      },
      lineage: petLineage ? {
        sourceType: petLineage.source_type,
        sourceName: petLineage.source_name,
        sourceRating: petLineage.source_rating,
        hereditaryRisks: petLineage.known_hereditary_conditions || []
      } : undefined,
      actions
    });
  }

  // Sort pets to prioritize those with the most data sources connected
  // This ensures the default selected pet has nutrition, social, and vet data to show
  return pets.sort((a, b) => {
    // Count data sources for each pet
    const aDataSources = [
      a.nutrition.currentFood ? 1 : 0,
      a.social.connectionCount > 0 ? 1 : 0,
      a.health.vetRecords.length > 0 ? 1 : 0,
      a.training.method ? 1 : 0,
      a.activity.dailyGoalPct > 0 ? 1 : 0
    ].reduce((sum, v) => sum + v, 0);

    const bDataSources = [
      b.nutrition.currentFood ? 1 : 0,
      b.social.connectionCount > 0 ? 1 : 0,
      b.health.vetRecords.length > 0 ? 1 : 0,
      b.training.method ? 1 : 0,
      b.activity.dailyGoalPct > 0 ? 1 : 0
    ].reduce((sum, v) => sum + v, 0);

    // Primary sort: more data sources first
    if (bDataSources !== aDataSources) {
      return bDataSources - aDataSources;
    }

    // Secondary sort: urgent actions
    return b.actions.filter(x => x.priority === 'urgent').length - a.actions.filter(x => x.priority === 'urgent').length;
  });
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function groupBy<T>(arr: T[], key: string): Record<string, T[]> {
  return arr.reduce((acc, item) => {
    const k = (item as any)[key];
    if (k) {
      if (!acc[k]) acc[k] = [];
      acc[k].push(item);
    }
    return acc;
  }, {} as Record<string, T[]>);
}

function keyBy<T>(arr: T[], key: string): Record<string, T> {
  return arr.reduce((acc, item) => {
    const k = (item as any)[key];
    if (k) acc[k] = item;
    return acc;
  }, {} as Record<string, T>);
}

function getGIRiskLevel(foodBrand?: string): 'low' | 'medium' | 'high' {
  if (!foodBrand) return 'medium';
  const premium = ['butternut box', 'different dog', 'orijen', 'acana', "lily's kitchen"];
  const budget = ['bakers', 'pedigree', 'wagg'];
  const lower = foodBrand.toLowerCase();
  if (premium.some(p => lower.includes(p))) return 'low';
  if (budget.some(b => lower.includes(b))) return 'high';
  return 'medium';
}

function getAnxietyRisk(trainingMethod?: string, triages: any[] = []): 'low' | 'medium' | 'high' {
  const hasPositiveTraining = trainingMethod === 'positive_reinforcement' || trainingMethod === 'clicker';
  const highTriageCount = triages.length > 5;

  if (hasPositiveTraining && !highTriageCount) return 'low';
  if (!hasPositiveTraining && highTriageCount) return 'high';
  return 'medium';
}

function calculateOwnerAnxiety(triages: any[], policies: any[]): number {
  const lateNightRate = triages.length > 0
    ? triages.filter(t => {
        const hour = new Date(t.session_start).getHours();
        return hour >= 22 || hour < 6;
      }).length / triages.length
    : 0;

  const triageFreq = Math.min(triages.length / 10, 1);
  const lowExcess = policies.length > 0 && policies[0]?.excess_amount < 100;

  return Math.min(1, (lateNightRate * 0.4) + (triageFreq * 0.4) + (lowExcess ? 0.2 : 0));
}

function generatePredictedRisks(data: {
  activityTrend: number;
  giRiskLevel: string;
  kennelCoughRisk: string;
  anxietyRisk: string;
  petLineage: any;
  vetRecs: any[];
  petPurchases: any[];
  correlationPcts: CorrelationPercentages;
}): PredictedRisk[] {
  const risks: PredictedRisk[] = [];
  const pcts = data.correlationPcts;

  // Activity drop predicts illness (using real calculated percentage)
  if (data.activityTrend < -20) {
    risks.push({
      condition: 'Potential illness',
      probability: pcts.activityIllnessPercent / 100,
      timeframe: '1-2 weeks',
      basedOn: `Activity dropped ${Math.abs(Math.round(data.activityTrend))}% - this pattern precedes ${pcts.activityIllnessPercent}% of illness vet visits`,
      preventable: true,
      preventionAction: 'Schedule a wellness check'
    });
  }

  // GI risk from food (using real calculated percentage)
  if (data.giRiskLevel === 'high') {
    risks.push({
      condition: 'Digestive issues',
      probability: Math.min(0.8, pcts.giFoodRiskPercent / 100),
      timeframe: '3-6 months',
      basedOn: `Current food brand correlates with ${pcts.giFoodRiskPercent}% higher GI claims`,
      preventable: true,
      preventionAction: 'Consider switching to a premium food brand'
    });
  }

  // Kennel cough from social (using real calculated percentage)
  if (data.kennelCoughRisk === 'high') {
    risks.push({
      condition: 'Respiratory infection',
      probability: Math.min(0.5, pcts.socialKennelCoughPercent / 100),
      timeframe: '1-3 months',
      basedOn: `High social activity (8+ regular contacts) increases kennel cough risk by ${pcts.socialKennelCoughPercent}%`,
      preventable: true,
      preventionAction: 'Ensure kennel cough vaccination is current'
    });
  }

  // Anxiety from training (using real calculated percentage)
  if (data.anxietyRisk === 'high') {
    risks.push({
      condition: 'Behavioral issues',
      probability: Math.min(0.7, pcts.trainingAnxietyPercent / 100),
      timeframe: '6-12 months',
      basedOn: `Training method and owner behavior patterns suggest ${pcts.trainingAnxietyPercent}% elevated anxiety risk`,
      preventable: true,
      preventionAction: 'Consider positive reinforcement training techniques'
    });
  }

  // Hereditary risks
  if (data.petLineage?.known_hereditary_conditions?.length > 0) {
    for (const condition of data.petLineage.known_hereditary_conditions.slice(0, 2)) {
      risks.push({
        condition: condition.replace('_', ' '),
        probability: 0.35,
        timeframe: '1-3 years',
        basedOn: 'Hereditary condition present in lineage',
        preventable: false,
        preventionAction: 'Regular monitoring recommended'
      });
    }
  }

  // Supplement purchases predict issues (using real calculated percentage)
  const recentSupplements = data.petPurchases.filter(p =>
    p.preceded_health_event &&
    new Date(p.purchase_date) > new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
  );
  if (recentSupplements.length > 0) {
    const healthEventType = recentSupplements[0].health_event_type;
    if (healthEventType) {
      risks.push({
        condition: healthEventType.replace('_', ' ') + ' issue',
        probability: pcts.supplementPredictionPercent / 100,
        timeframe: '30-60 days',
        basedOn: `Recent supplement purchase pattern - ${pcts.supplementPredictionPercent}% of these purchases precede related health events`,
        preventable: true,
        preventionAction: 'Proactive vet consultation recommended'
      });
    }
  }

  return risks.sort((a, b) => b.probability - a.probability);
}

function calculateHealthScore(data: {
  avgGoalPct: number;
  recentDrop: boolean;
  giRiskLevel: string;
  appetiteStatus: string;
  vetRecs: any[];
  claimCount: number;
}): number {
  let score = 70; // Base score

  // Activity contribution (+/- 15)
  score += (data.avgGoalPct - 70) * 0.3;
  if (data.recentDrop) score -= 10;

  // Nutrition contribution (+/- 10)
  if (data.giRiskLevel === 'low') score += 5;
  if (data.giRiskLevel === 'high') score -= 5;
  if (data.appetiteStatus === 'poor') score -= 10;
  if (data.appetiteStatus === 'reduced') score -= 5;

  // Claims history (-5 per claim)
  score -= Math.min(data.claimCount * 5, 20);

  // Recent vet visits (illness = negative)
  const recentIllness = data.vetRecs.filter(v =>
    v.visit_type === 'illness' &&
    new Date(v.visit_date) > new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
  ).length;
  score -= recentIllness * 5;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function determineLifecycleStage(ageYears: number, vetRecs: any[], _claims: any[]): LifecycleStage {
  // Recent health event?
  const recentIllness = vetRecs.find(v =>
    v.visit_type === 'illness' &&
    new Date(v.visit_date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );
  if (recentIllness) return 'health_event';

  // Age-based
  if (ageYears < 1) return 'onboarding';
  if (ageYears >= 10) return 'end_of_life';
  if (ageYears >= 7) return 'senior';

  return 'daily_care';
}

function generateActions(data: {
  recentDrop: boolean;
  activityTrend: number;
  upcomingVaccinations: Vaccination[];
  appetiteStatus: string;
  predictedRisks: PredictedRisk[];
  giRiskLevel: string;
  healthScore: number;
  correlationPcts: CorrelationPercentages;
}): Action[] {
  const actions: Action[] = [];
  const pcts = data.correlationPcts;

  // Urgent: Activity drop
  if (data.recentDrop) {
    actions.push({
      id: 'activity-drop',
      priority: 'urgent',
      title: 'Activity has dropped significantly',
      description: 'Schedule a vet check - this pattern often precedes illness',
      reason: `Activity is down ${Math.abs(data.activityTrend)}% from last week`,
      dataSource: 'PitPat activity + Waggel claims correlation'
    });
  }

  // Urgent: Overdue vaccination
  const overdueVax = data.upcomingVaccinations.find(v => v.overdueDays > 14);
  if (overdueVax) {
    actions.push({
      id: 'overdue-vax',
      priority: 'urgent',
      title: `${overdueVax.name} vaccination overdue`,
      description: `${overdueVax.overdueDays} days overdue - book appointment`,
      reason: 'Vaccination compliance reduces preventable illness claims',
      dataSource: 'Vaccination records + claims analysis'
    });
  }

  // Important: Appetite issues
  if (data.appetiteStatus === 'poor') {
    actions.push({
      id: 'appetite',
      priority: 'important',
      title: 'Appetite concerns detected',
      description: 'Multiple meals with reduced appetite - monitor closely',
      reason: 'Appetite changes often correlate with health issues',
      dataSource: 'Nutrition logs + vet visit patterns'
    });
  }

  // Important: High-risk food (using real GI correlation percentage)
  if (data.giRiskLevel === 'high') {
    actions.push({
      id: 'food-risk',
      priority: 'important',
      title: 'Consider food upgrade',
      description: 'Current food brand associated with higher digestive issues',
      reason: `Premium foods show ${pcts.giFoodRiskPercent}% fewer GI-related claims`,
      dataSource: 'Nutrition + Waggel claims correlation'
    });
  }

  // Suggested: Upcoming vaccination
  const upcomingVax = data.upcomingVaccinations.find(v => v.overdueDays <= 0 && v.overdueDays > -30);
  if (upcomingVax) {
    actions.push({
      id: 'upcoming-vax',
      priority: 'suggested',
      title: `${upcomingVax.name} vaccination due soon`,
      description: `Due in ${Math.abs(upcomingVax.overdueDays)} days`,
      reason: 'Stay on schedule for optimal protection',
      dataSource: 'Vaccination schedule'
    });
  }

  // Suggested: Based on predicted risks
  const highRisk = data.predictedRisks.find(r => r.probability > 0.5 && r.preventable);
  if (highRisk && !actions.find(a => a.id === 'activity-drop')) {
    actions.push({
      id: 'predicted-risk',
      priority: 'suggested',
      title: highRisk.preventionAction || 'Preventive action recommended',
      description: `${Math.round(highRisk.probability * 100)}% chance of ${highRisk.condition.toLowerCase()} in ${highRisk.timeframe}`,
      reason: highRisk.basedOn,
      dataSource: 'Cross-company predictive model'
    });
  }

  return actions.sort((a, b) => {
    const priority = { urgent: 0, important: 1, suggested: 2 };
    return priority[a.priority] - priority[b.priority];
  });
}

// ============================================
// DAILY SCORE
// ============================================

export interface DailyScore {
  score: number; // 0-100
  trend: 'up' | 'down' | 'stable';
  factors: {
    activity: { score: number; label: string };
    nutrition: { score: number; label: string };
    health: { score: number; label: string };
    social: { score: number; label: string };
  };
  todaysFocus: string;
}

export function calculateDailyScore(pet: CompanionPet): DailyScore {
  const activityScore = Math.min(100, pet.activity.dailyGoalPct);
  const nutritionScore = pet.nutrition.appetiteStatus === 'normal' ? 90 :
                         pet.nutrition.appetiteStatus === 'reduced' ? 60 : 30;
  const healthScore = pet.healthScore;
  const socialScore = Math.min(100, pet.social.regularPlaymates * 20 + 40);

  const overall = Math.round(
    activityScore * 0.35 +
    nutritionScore * 0.20 +
    healthScore * 0.35 +
    socialScore * 0.10
  );

  // Determine focus
  let todaysFocus = "Keep up the great work!";
  if (activityScore < 70) todaysFocus = "Try to get an extra walk in today";
  else if (nutritionScore < 70) todaysFocus = "Monitor appetite at next meal";
  else if (pet.actions.find(a => a.priority === 'urgent')) todaysFocus = pet.actions[0].title;

  return {
    score: overall,
    trend: pet.activity.trend > 5 ? 'up' : pet.activity.trend < -5 ? 'down' : 'stable',
    factors: {
      activity: {
        score: activityScore,
        label: activityScore >= 80 ? 'Great' : activityScore >= 60 ? 'Good' : 'Needs attention'
      },
      nutrition: {
        score: nutritionScore,
        label: nutritionScore >= 80 ? 'Healthy appetite' : 'Monitor'
      },
      health: {
        score: healthScore,
        label: healthScore >= 80 ? 'Excellent' : healthScore >= 60 ? 'Good' : 'Check in'
      },
      social: {
        score: socialScore,
        label: pet.social.regularPlaymates > 2 ? 'Social butterfly' : 'Could use more playdates'
      }
    },
    todaysFocus
  };
}
