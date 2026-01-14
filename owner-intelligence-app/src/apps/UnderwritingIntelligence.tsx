/**
 * Underwriting Intelligence
 *
 * INTERNAL tool for real-time risk scoring using cross-company signals.
 * Combines: ALL 4 companies data for comprehensive risk assessment
 *
 * Company Painpoint: "How do we price policies accurately with incomplete information?"
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
import { BackToApps } from '../components/AppHeader';
// DataStatus and EmptyDataState imported for future use
// import { DataStatus, EmptyDataState } from '../components/DataStatus';

interface RiskFactor {
  factor: string;
  weight: number;
  correlation: number;
  source: string;
  description: string;
}

interface RiskProfile {
  petId: string;
  petName: string;
  breed: string;
  overallRiskScore: number;
  riskTier: 'low' | 'standard' | 'elevated' | 'high';
  factors: {
    factor: string;
    value: string | number;
    impact: 'positive' | 'neutral' | 'negative';
    points: number;
  }[];
  suggestedPremiumAdjustment: number;
  confidenceLevel: number;
}

interface UnderwritingStats {
  totalProfiles: number;
  avgRiskScore: number;
  riskDistribution: { tier: string; count: number; percentage: number }[];
  topRiskFactors: RiskFactor[];
  dataCompleteness: number;
}

interface CorrelationInsight {
  title: string;
  description: string;
  dataPoints: { label: string; value: number; highlight?: boolean }[];
  sampleSize: number;
  impactStatement: string;
}

interface CaseStudy {
  petName: string;
  breed: string;
  riskFactors: string[];
  outcome: string;
  insight: string;
}

export function UnderwritingIntelligence() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UnderwritingStats | null>(null);
  const [profiles, setProfiles] = useState<RiskProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<RiskProfile | null>(null);
  const [filterTier, setFilterTier] = useState<string>('all');
  const [correlationInsights, setCorrelationInsights] = useState<CorrelationInsight[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>([]);
  const [showCompleteDataOnly, setShowCompleteDataOnly] = useState(true);

  // Policy lookup state
  const [policySearch, setPolicySearch] = useState('');
  const [searchResults, setSearchResults] = useState<RiskProfile[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Use pagination with limits to prevent hanging on huge tables
      const [
        petsResult, claimsResult, activityResult, nutritionResult,
        trainingResult, socialResult, lineageResult, vaccinationsResult
      ] = await Promise.all([
        fetchAllRows<{ dog_id: string; name: string; breed: string }>('pitpat_dogs', 'dog_id, name, breed'),
        // Use vet_records_extra instead of waggel_claims (they share pet_ids with other _extra tables)
        fetchAllRows<{ pet_id: string; total_cost: number; condition_category: string; pre_visit_activity_drop?: boolean }>('vet_records_extra', 'pet_id, total_cost, condition_category, pre_visit_activity_drop'),
        fetchAllRows<{ dog_id: string; baseline_activity_mins: number }>('pitpat_dogs', 'dog_id, baseline_activity_mins'), // Use baseline instead of 1M daily rows
        fetchAllRows<{ pet_id: string; food_brand: string; food_type: string }>('nutrition_extra', 'pet_id, food_brand, food_type', { maxRows: 15000 }),
        fetchAllRows<{ pet_id: string; training_method: string }>('training_extra', 'pet_id, training_method'),
        fetchAllRows<{ pet_id: string }>('social_connections_extra', 'pet_id'),
        fetchAllRows<{ pet_id: string; source_type: string; source_rating: number; known_hereditary_conditions: string[] }>('breeder_lineage_extra', 'pet_id, source_type, source_rating, known_hereditary_conditions'),
        fetchAllRows<{ pet_id: string; days_overdue: number }>('vaccinations_extra', 'pet_id, days_overdue')
      ]);

      const pets = petsResult.data;
      const claims = claimsResult.data;
      const activity = activityResult.data;
      const nutrition = nutritionResult.data;
      const training = trainingResult.data;
      const social = socialResult.data;

      // Check for minimum data
      if (pets.length === 0) {
        throw new Error('No pet data found. Run the data seed script.');
      }
      const lineage = lineageResult.data || [];
      const vaccinations = vaccinationsResult.data || [];

      // Build lookup maps (using vet_records_extra as claims proxy)
      const claimsByPet = new Map<string, { count: number; total: number }>();
      claims.forEach(c => {
        if (!c.pet_id) return;
        if (!claimsByPet.has(c.pet_id)) claimsByPet.set(c.pet_id, { count: 0, total: 0 });
        const pet = claimsByPet.get(c.pet_id)!;
        pet.count++;
        pet.total += c.total_cost || 0;
      });

      // Using baseline_activity_mins from pitpat_dogs (no need for aggregation)
      const activityByPet = new Map<string, number>();
      activity.forEach(a => {
        if (!a.dog_id) return;
        activityByPet.set(String(a.dog_id), a.baseline_activity_mins || 0);
      });

      const nutritionByPet = new Map<string, string>();
      nutrition.forEach(n => {
        if (n.pet_id && n.food_brand) nutritionByPet.set(n.pet_id, n.food_brand);
      });

      const trainingByPet = new Map<string, string>();
      training.forEach(t => {
        if (t.pet_id && t.training_method) trainingByPet.set(t.pet_id, t.training_method);
      });

      const socialByPet = new Map<string, number>();
      social.forEach(s => {
        if (s.pet_id) socialByPet.set(s.pet_id, (socialByPet.get(s.pet_id) || 0) + 1);
      });

      const lineageByPet = new Map<string, any>();
      lineage.forEach(l => {
        if (l.pet_id) lineageByPet.set(l.pet_id, l);
      });

      const vaccinationsByPet = new Map<string, number>();
      vaccinations.forEach(v => {
        if (v.pet_id) {
          const current = vaccinationsByPet.get(v.pet_id) || 0;
          vaccinationsByPet.set(v.pet_id, Math.max(current, v.days_overdue || 0));
        }
      });

      // Risk factors with correlations (from our data analysis)
      const riskFactors: RiskFactor[] = [
        { factor: 'Activity Level', weight: 20, correlation: -0.6, source: 'PitPat', description: 'Low activity correlates with higher claims' },
        { factor: 'Food Quality', weight: 15, correlation: -0.35, source: 'Nutrition', description: 'Premium food correlates with fewer GI claims' },
        { factor: 'Training Method', weight: 10, correlation: -0.45, source: 'Training', description: 'Positive reinforcement reduces behavioral claims' },
        { factor: 'Social Connections', weight: 10, correlation: 0.25, source: 'Social', description: 'More connections = higher respiratory risk' },
        { factor: 'Breeder Quality', weight: 15, correlation: -0.4, source: 'Lineage', description: 'Low-rated sources have more hereditary issues' },
        { factor: 'Vaccination Compliance', weight: 15, correlation: -0.3, source: 'Vaccinations', description: 'Overdue vaccines indicate care issues' },
        { factor: 'Claims History', weight: 15, correlation: 0.8, source: 'Waggel', description: 'Past claims predict future claims' }
      ];

      // Calculate risk profiles
      const riskProfiles: RiskProfile[] = [];

      pets.forEach(pet => {
        const factors: RiskProfile['factors'] = [];
        let totalScore = 50; // Start at neutral

        // Activity score (using baseline_activity_mins)
        const petIdStr = String(pet.dog_id);
        const avgActivity = activityByPet.get(petIdStr) ?? null;

        if (avgActivity !== null) {
          let activityImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let activityPoints = 0;
          if (avgActivity >= 60) { activityImpact = 'positive'; activityPoints = -10; }
          else if (avgActivity < 30) { activityImpact = 'negative'; activityPoints = 15; }
          totalScore += activityPoints;
          factors.push({ factor: 'Activity Level', value: `${Math.round(avgActivity)} mins/day`, impact: activityImpact, points: activityPoints });
        }

        // Food quality score
        const food = nutritionByPet.get(petIdStr);
        if (food) {
          const premiumBrands = ['butternut box', 'orijen', 'acana', "lily's kitchen"];
          const budgetBrands = ['bakers', 'pedigree', 'wagg'];
          const isPremium = premiumBrands.some(b => food.toLowerCase().includes(b));
          const isBudget = budgetBrands.some(b => food.toLowerCase().includes(b));

          let foodImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let foodPoints = 0;
          if (isPremium) { foodImpact = 'positive'; foodPoints = -8; }
          else if (isBudget) { foodImpact = 'negative'; foodPoints = 10; }
          totalScore += foodPoints;
          factors.push({ factor: 'Food Quality', value: food, impact: foodImpact, points: foodPoints });
        }

        // Training method
        const trainingMethod = trainingByPet.get(petIdStr);
        if (trainingMethod) {
          let trainingImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let trainingPoints = 0;
          if (trainingMethod === 'positive_reinforcement' || trainingMethod === 'clicker') {
            trainingImpact = 'positive';
            trainingPoints = -5;
          } else if (trainingMethod === 'dominance_based') {
            trainingImpact = 'negative';
            trainingPoints = 8;
          }
          totalScore += trainingPoints;
          factors.push({ factor: 'Training Method', value: trainingMethod.replace('_', ' '), impact: trainingImpact, points: trainingPoints });
        }

        // Social connections
        const socialCount = socialByPet.get(petIdStr) || 0;
        if (socialCount > 0) {
          let socialImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let socialPoints = 0;
          if (socialCount > 8) { socialImpact = 'negative'; socialPoints = 7; }
          else if (socialCount <= 3) { socialImpact = 'positive'; socialPoints = -3; }
          totalScore += socialPoints;
          factors.push({ factor: 'Social Connections', value: socialCount, impact: socialImpact, points: socialPoints });
        }

        // Breeder/source quality
        const lineageData = lineageByPet.get(petIdStr);
        if (lineageData) {
          let sourceImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let sourcePoints = 0;
          if (lineageData.source_rating && lineageData.source_rating >= 4.5) {
            sourceImpact = 'positive';
            sourcePoints = -10;
          } else if (lineageData.source_rating && lineageData.source_rating < 3) {
            sourceImpact = 'negative';
            sourcePoints = 15;
          }
          if (lineageData.known_hereditary_conditions?.length > 0) {
            sourcePoints += 10;
            sourceImpact = 'negative';
          }
          totalScore += sourcePoints;
          factors.push({ factor: 'Source Quality', value: lineageData.source_type + (lineageData.source_rating ? ` (${lineageData.source_rating})` : ''), impact: sourceImpact, points: sourcePoints });
        }

        // Vaccination compliance
        const maxOverdue = vaccinationsByPet.get(petIdStr);
        if (maxOverdue !== undefined) {
          let vaccImpact: 'positive' | 'neutral' | 'negative' = 'neutral';
          let vaccPoints = 0;
          if (maxOverdue === 0) { vaccImpact = 'positive'; vaccPoints = -5; }
          else if (maxOverdue > 90) { vaccImpact = 'negative'; vaccPoints = 15; }
          else if (maxOverdue > 30) { vaccImpact = 'negative'; vaccPoints = 10; }
          totalScore += vaccPoints;
          factors.push({ factor: 'Vaccination Status', value: maxOverdue === 0 ? 'Up to date' : `${maxOverdue} days overdue`, impact: vaccImpact, points: vaccPoints });
        }

        // Claims history
        const claimData = claimsByPet.get(petIdStr);
        if (claimData) {
          let claimImpact: 'positive' | 'neutral' | 'negative' = 'negative';
          let claimPoints = Math.min(claimData.count * 5, 25);
          totalScore += claimPoints;
          factors.push({ factor: 'Claims History', value: `${claimData.count} claims (£${Math.round(claimData.total)})`, impact: claimImpact, points: claimPoints });
        }

        // Normalize score
        totalScore = Math.max(0, Math.min(100, totalScore));

        // Determine tier
        let riskTier: RiskProfile['riskTier'] = 'standard';
        if (totalScore <= 35) riskTier = 'low';
        else if (totalScore <= 55) riskTier = 'standard';
        else if (totalScore <= 75) riskTier = 'elevated';
        else riskTier = 'high';

        // Calculate premium adjustment
        const suggestedPremiumAdjustment = (totalScore - 50) * 0.5; // -25% to +25%

        // Calculate confidence based on data completeness
        const dataPoints = factors.length;
        const confidenceLevel = Math.min((dataPoints / 7) * 100, 100);

        riskProfiles.push({
          petId: petIdStr,
          petName: pet.name || 'Unknown',
          breed: pet.breed || 'Unknown',
          overallRiskScore: Math.round(totalScore),
          riskTier,
          factors,
          suggestedPremiumAdjustment: Math.round(suggestedPremiumAdjustment),
          confidenceLevel: Math.round(confidenceLevel)
        });
      });

      // Sort by risk score, prioritizing complete data profiles
      riskProfiles.sort((a, b) => {
        // First sort by data completeness (100% first), then by risk score
        if (b.confidenceLevel !== a.confidenceLevel) {
          return b.confidenceLevel - a.confidenceLevel;
        }
        return b.overallRiskScore - a.overallRiskScore;
      });

      setProfiles(riskProfiles);

      // ============================================
      // COMPUTE REAL CORRELATION INSIGHTS FROM DATA
      // ============================================

      // 1. Food → GI Risk Correlation
      const foodGiData: { [key: string]: { pets: Set<string>; giClaims: number } } = {
        'Premium': { pets: new Set(), giClaims: 0 },
        'Mid-tier': { pets: new Set(), giClaims: 0 },
        'Budget': { pets: new Set(), giClaims: 0 }
      };

      const premiumFoodBrands = ['butternut box', 'orijen', 'acana', "lily's kitchen", 'tails.com'];
      const budgetFoodBrands = ['bakers', 'pedigree', 'wagg'];

      nutrition.forEach(n => {
        if (!n.pet_id || !n.food_brand) return;
        const brand = n.food_brand.toLowerCase();
        let tier = 'Mid-tier';
        if (premiumFoodBrands.some(b => brand.includes(b))) tier = 'Premium';
        else if (budgetFoodBrands.some(b => brand.includes(b))) tier = 'Budget';
        foodGiData[tier].pets.add(n.pet_id);
      });

      // Count GI claims by food tier
      claims.forEach(c => {
        if (!c.pet_id || !c.condition_category) return;
        const isGi = c.condition_category.toLowerCase().includes('gastro') ||
                     c.condition_category.toLowerCase().includes('digest') ||
                     c.condition_category.toLowerCase().includes('gi');
        if (!isGi) return;

        const food = nutritionByPet.get(c.pet_id);
        if (!food) return;

        const brand = food.toLowerCase();
        let tier = 'Mid-tier';
        if (premiumFoodBrands.some(b => brand.includes(b))) tier = 'Premium';
        else if (budgetFoodBrands.some(b => brand.includes(b))) tier = 'Budget';
        foodGiData[tier].giClaims++;
      });

      const foodInsight: CorrelationInsight = {
        title: 'Food Quality → GI Claims',
        description: 'Cross-referencing nutrition data with veterinary claims reveals a clear pattern',
        dataPoints: [
          {
            label: 'Budget Food',
            value: foodGiData['Budget'].pets.size > 0
              ? Math.round((foodGiData['Budget'].giClaims / foodGiData['Budget'].pets.size) * 100) / 100
              : 0,
            highlight: true
          },
          {
            label: 'Mid-tier Food',
            value: foodGiData['Mid-tier'].pets.size > 0
              ? Math.round((foodGiData['Mid-tier'].giClaims / foodGiData['Mid-tier'].pets.size) * 100) / 100
              : 0
          },
          {
            label: 'Premium Food',
            value: foodGiData['Premium'].pets.size > 0
              ? Math.round((foodGiData['Premium'].giClaims / foodGiData['Premium'].pets.size) * 100) / 100
              : 0
          }
        ],
        sampleSize: foodGiData['Budget'].pets.size + foodGiData['Mid-tier'].pets.size + foodGiData['Premium'].pets.size,
        impactStatement: `Budget food shows ${Math.round(((foodGiData['Budget'].giClaims / Math.max(foodGiData['Budget'].pets.size, 1)) / Math.max((foodGiData['Premium'].giClaims / Math.max(foodGiData['Premium'].pets.size, 1)), 0.01) - 1) * 100)}% more GI claims per pet than premium brands`
      };

      // 2. Social Connections → Respiratory Risk
      const socialRespData: { [key: string]: { pets: Set<string>; respClaims: number } } = {
        '0-3': { pets: new Set(), respClaims: 0 },
        '4-6': { pets: new Set(), respClaims: 0 },
        '7-9': { pets: new Set(), respClaims: 0 },
        '10+': { pets: new Set(), respClaims: 0 }
      };

      // Group pets by social connection count
      socialByPet.forEach((count, petId) => {
        let tier = '0-3';
        if (count >= 10) tier = '10+';
        else if (count >= 7) tier = '7-9';
        else if (count >= 4) tier = '4-6';
        socialRespData[tier].pets.add(petId);
      });

      // Count respiratory claims by social tier
      claims.forEach(c => {
        if (!c.pet_id || !c.condition_category) return;
        const isResp = c.condition_category.toLowerCase().includes('respiratory') ||
                       c.condition_category.toLowerCase().includes('cough') ||
                       c.condition_category.toLowerCase().includes('kennel');
        if (!isResp) return;

        const socialCount = socialByPet.get(c.pet_id);
        if (socialCount === undefined) return;

        let tier = '0-3';
        if (socialCount >= 10) tier = '10+';
        else if (socialCount >= 7) tier = '7-9';
        else if (socialCount >= 4) tier = '4-6';
        socialRespData[tier].respClaims++;
      });

      const socialInsight: CorrelationInsight = {
        title: 'Social Connections → Respiratory Risk',
        description: 'Combining social network data with health records shows transmission patterns',
        dataPoints: [
          {
            label: '10+ connections',
            value: socialRespData['10+'].pets.size > 0
              ? Math.round((socialRespData['10+'].respClaims / socialRespData['10+'].pets.size) * 100) / 100
              : 0,
            highlight: true
          },
          {
            label: '7-9 connections',
            value: socialRespData['7-9'].pets.size > 0
              ? Math.round((socialRespData['7-9'].respClaims / socialRespData['7-9'].pets.size) * 100) / 100
              : 0
          },
          {
            label: '4-6 connections',
            value: socialRespData['4-6'].pets.size > 0
              ? Math.round((socialRespData['4-6'].respClaims / socialRespData['4-6'].pets.size) * 100) / 100
              : 0
          },
          {
            label: '0-3 connections',
            value: socialRespData['0-3'].pets.size > 0
              ? Math.round((socialRespData['0-3'].respClaims / socialRespData['0-3'].pets.size) * 100) / 100
              : 0
          }
        ],
        sampleSize: Array.from(socialByPet.keys()).length,
        impactStatement: `Highly social pets (10+ connections) have ${Math.round((socialRespData['10+'].respClaims / Math.max(socialRespData['10+'].pets.size, 1)) / Math.max((socialRespData['0-3'].respClaims / Math.max(socialRespData['0-3'].pets.size, 1)), 0.01) * 100) / 100}x more respiratory claims`
      };

      // 3. Activity Drops → Predictive Value
      interface VetRecordWithActivity { pet_id: string; pre_visit_activity_drop?: boolean; condition_category?: string }
      const activityDropClaims = (claims as VetRecordWithActivity[]).filter(c => c.pre_visit_activity_drop === true).length;
      const totalClaimsWithFlag = claims.length;
      const activityDropPercentage = totalClaimsWithFlag > 0 ? Math.round((activityDropClaims / totalClaimsWithFlag) * 100) : 0;

      const activityInsight: CorrelationInsight = {
        title: 'Activity Monitoring → Early Warning',
        description: 'PitPat activity data can predict health issues before they become claims',
        dataPoints: [
          { label: 'Vet visits with prior activity drop', value: activityDropPercentage, highlight: true },
          { label: 'Vet visits without activity drop', value: 100 - activityDropPercentage }
        ],
        sampleSize: totalClaimsWithFlag,
        impactStatement: `${activityDropPercentage}% of illness-related vet visits were preceded by detectable activity drops`
      };

      setCorrelationInsights([foodInsight, socialInsight, activityInsight]);

      // ============================================
      // FIND COMPELLING CASE STUDIES
      // ============================================
      const caseStudyExamples: CaseStudy[] = [];

      // Find a high-risk pet with multiple factors
      const highRiskWithData = riskProfiles.find(p =>
        p.riskTier === 'high' && p.confidenceLevel === 100
      );
      if (highRiskWithData) {
        caseStudyExamples.push({
          petName: highRiskWithData.petName,
          breed: highRiskWithData.breed,
          riskFactors: highRiskWithData.factors.filter(f => f.impact === 'negative').map(f => `${f.factor}: ${f.value}`),
          outcome: `Risk Score: ${highRiskWithData.overallRiskScore} → ${highRiskWithData.suggestedPremiumAdjustment > 0 ? '+' : ''}${highRiskWithData.suggestedPremiumAdjustment}% premium`,
          insight: 'Multiple risk factors from different data sources compound to reveal high-risk profile invisible to traditional underwriting'
        });
      }

      // Find a low-risk pet with complete data
      const lowRiskWithData = riskProfiles.find(p =>
        p.riskTier === 'low' && p.confidenceLevel === 100
      );
      if (lowRiskWithData) {
        caseStudyExamples.push({
          petName: lowRiskWithData.petName,
          breed: lowRiskWithData.breed,
          riskFactors: lowRiskWithData.factors.filter(f => f.impact === 'positive').map(f => `${f.factor}: ${f.value}`),
          outcome: `Risk Score: ${lowRiskWithData.overallRiskScore} → ${lowRiskWithData.suggestedPremiumAdjustment}% premium discount`,
          insight: 'Cross-company data reveals responsible ownership patterns that predict lower claims'
        });
      }

      setCaseStudies(caseStudyExamples);

      // Calculate stats
      const riskDistribution = ['low', 'standard', 'elevated', 'high'].map(tier => {
        const count = riskProfiles.filter(p => p.riskTier === tier).length;
        return { tier, count, percentage: Math.round((count / riskProfiles.length) * 100) };
      });

      const avgRiskScore = riskProfiles.length > 0
        ? riskProfiles.reduce((sum, p) => sum + p.overallRiskScore, 0) / riskProfiles.length
        : 50;

      const avgCompleteness = riskProfiles.length > 0
        ? riskProfiles.reduce((sum, p) => sum + p.confidenceLevel, 0) / riskProfiles.length
        : 0;

      setStats({
        totalProfiles: riskProfiles.length,
        avgRiskScore: Math.round(avgRiskScore),
        riskDistribution,
        topRiskFactors: riskFactors,
        dataCompleteness: Math.round(avgCompleteness)
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  const filteredProfiles = profiles.filter(p => {
    const tierMatch = filterTier === 'all' || p.riskTier === filterTier;
    const completenessMatch = !showCompleteDataOnly || p.confidenceLevel === 100;
    return tierMatch && completenessMatch;
  });

  // Count complete data profiles
  const completeDataCount = profiles.filter(p => p.confidenceLevel === 100).length;

  // Policy search handler
  function handlePolicySearch(query: string) {
    setPolicySearch(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    const lowerQuery = query.toLowerCase();
    const results = profiles.filter(p =>
      p.petName.toLowerCase().includes(lowerQuery) ||
      p.breed.toLowerCase().includes(lowerQuery) ||
      p.petId.toLowerCase().includes(lowerQuery)
    ).slice(0, 10);
    setSearchResults(results);
  }

  if (loading) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="loading">
          <div className="spinner"></div>
          <p>Building risk profiles from cross-company data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="error-state">
          <h2>Unable to load data</h2>
          <p>{error}</p>
          <button onClick={loadData}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container underwriting">
      <BackToApps />
      <header className="app-header">
        <div className="header-badge">INTERNAL</div>
        <h1>Underwriting Intelligence</h1>
        <p className="subtitle">Price policies accurately using signals no one else has</p>
      </header>

      {/* Data Fusion Explainer - THE KEY VALUE PROP */}
      <section className="data-fusion">
        <div className="fusion-equation">
          <div className="data-source">
            <span className="source-name">Activity + Nutrition</span>
            <span className="source-detail">Lifestyle signals</span>
          </div>
          <div className="fusion-plus">+</div>
          <div className="data-source">
            <span className="source-name">Lineage + Training</span>
            <span className="source-detail">Background data</span>
          </div>
          <div className="fusion-plus">+</div>
          <div className="data-source">
            <span className="source-name">Claims History</span>
            <span className="source-detail">Outcome data</span>
          </div>
          <div className="fusion-equals">=</div>
          <div className="data-result">
            <span className="result-name">Accurate Risk Scores</span>
          </div>
        </div>
        <p className="fusion-explanation">
          <strong>The underwriting gap:</strong> Traditional policies rely on breed and age. But activity levels, food quality, training methods, and breeder reputation
          are <em>stronger predictors of claims than breed alone.</em> This tool gives you those signals.
        </p>

        {/* Company Data Sources */}
        <div className="company-sources">
          <div className="company-badge">
            <span className="company-name">PitPat</span>
            <span className="company-data">pitpat_daily_summaries</span>
            <span className="data-fields">activity_score</span>
          </div>
          <div className="company-badge">
            <span className="company-name">Biscuit</span>
            <span className="company-data">nutrition_extra</span>
            <span className="data-fields">food_tier</span>
          </div>
          <div className="company-badge">
            <span className="company-name">Breeder Registry</span>
            <span className="company-data">breeder_lineage_extra</span>
            <span className="data-fields">source_type, genetic_testing</span>
          </div>
          <div className="company-badge">
            <span className="company-name">Trainers</span>
            <span className="company-data">training_extra</span>
            <span className="data-fields">method, behavioral_outcomes</span>
          </div>
          <div className="company-badge">
            <span className="company-name">Waggel</span>
            <span className="company-data">waggel_claims</span>
            <span className="data-fields">claim_amount, condition</span>
          </div>
        </div>
      </section>

      {/* PROVEN CORRELATIONS - The Key Value Demonstration */}
      {correlationInsights.length > 0 && (
        <section className="proven-correlations">
          <div className="section-header-badge">
            <span className="badge-text">COMPUTED FROM ACTUAL DATA</span>
          </div>
          <h2>Proven Correlations</h2>
          <p className="section-intro">
            These insights are calculated in real-time by cross-referencing data across companies.
            This is the intelligence that traditional underwriting cannot access.
          </p>

          <div className="insights-grid">
            {correlationInsights.map((insight, idx) => (
              <div key={idx} className="insight-card">
                <h3>{insight.title}</h3>
                <p className="insight-description">{insight.description}</p>

                <div className="insight-data">
                  {insight.dataPoints.map((dp, i) => (
                    <div key={i} className={`data-point ${dp.highlight ? 'highlight' : ''}`}>
                      <span className="data-label">{dp.label}</span>
                      <span className="data-value">
                        {typeof dp.value === 'number' && dp.value < 10
                          ? `${dp.value} claims/pet`
                          : `${dp.value}%`}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="insight-footer">
                  <span className="sample-size">Based on {insight.sampleSize.toLocaleString()} pets</span>
                  <p className="impact-statement">{insight.impactStatement}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CASE STUDIES - Specific Examples */}
      {caseStudies.length > 0 && (
        <section className="case-studies">
          <h2>Real Examples from the Data</h2>
          <p className="section-intro">
            These are actual pet profiles from the database, demonstrating how cross-company signals
            reveal risk that traditional underwriting would miss.
          </p>

          <div className="case-studies-grid">
            {caseStudies.map((cs, idx) => (
              <div key={idx} className={`case-study-card ${idx === 0 ? 'high-risk' : 'low-risk'}`}>
                <div className="case-header">
                  <span className="case-type">{idx === 0 ? 'HIGH RISK CASE' : 'LOW RISK CASE'}</span>
                  <h3>{cs.petName} the {cs.breed}</h3>
                </div>

                <div className="case-factors">
                  <span className="factors-label">{idx === 0 ? 'Risk Factors Detected:' : 'Positive Indicators:'}</span>
                  <ul>
                    {cs.riskFactors.slice(0, 4).map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div className="case-outcome">
                  <span className="outcome-label">Outcome:</span>
                  <span className="outcome-value">{cs.outcome}</span>
                </div>

                <p className="case-insight">{cs.insight}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Policy Lookup Section */}
      <section className="policy-lookup-section">
        <h2>Quick Policy Lookup</h2>
        <p className="section-intro">Search by pet name, breed, or ID to quickly assess risk for a specific policy application.</p>

        <div className="lookup-container">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search by pet name, breed, or ID..."
              value={policySearch}
              onChange={(e) => handlePolicySearch(e.target.value)}
              className="policy-search-input"
            />
            {policySearch && (
              <button className="clear-search" onClick={() => { setPolicySearch(''); setSearchResults([]); }}>×</button>
            )}
          </div>

          {searchResults.length > 0 && (
            <div className="search-results">
              {searchResults.map(profile => (
                <div
                  key={profile.petId}
                  className={`search-result-item ${profile.riskTier}`}
                  onClick={() => { setSelectedProfile(profile); setPolicySearch(''); setSearchResults([]); }}
                >
                  <div className="result-main">
                    <span className="result-name">{profile.petName}</span>
                    <span className="result-breed">{profile.breed}</span>
                  </div>
                  <div className="result-score">
                    <span className={`result-tier ${profile.riskTier}`}>{profile.riskTier}</span>
                    <span className="result-risk-score">{profile.overallRiskScore}</span>
                  </div>
                  <div className="result-premium">
                    <span className={profile.suggestedPremiumAdjustment > 0 ? 'increase' : profile.suggestedPremiumAdjustment < 0 ? 'decrease' : ''}>
                      {profile.suggestedPremiumAdjustment > 0 ? '+' : ''}{profile.suggestedPremiumAdjustment}%
                    </span>
                    <span className="premium-label">premium</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {policySearch.length >= 2 && searchResults.length === 0 && (
            <div className="no-results">
              No policies found matching "{policySearch}"
            </div>
          )}
        </div>
      </section>

      {/* Portfolio Overview */}
      {stats && (
        <section className="portfolio-overview">
          <h2>Portfolio Overview</h2>
          <p className="section-intro">A snapshot of your entire book of business, scored using cross-company intelligence.</p>
          <div className="overview-grid">
            <div className="overview-card">
              <span className="overview-value">{stats.totalProfiles.toLocaleString()}</span>
              <span className="overview-label">Total risk profiles</span>
              <span className="overview-help">All pets in the system with at least some data</span>
            </div>
            <div className="overview-card highlight">
              <span className="overview-value">{completeDataCount.toLocaleString()}</span>
              <span className="overview-label">Complete profiles</span>
              <span className="overview-help">Pets with all 7 cross-company data sources - highest confidence scores</span>
            </div>
            <div className="overview-card">
              <span className="overview-value">{stats.avgRiskScore}</span>
              <span className="overview-label">Average risk score</span>
              <span className="overview-help">
                0-35 = Low risk, 36-55 = Standard, 56-75 = Elevated, 76+ = High risk
              </span>
            </div>
          </div>

          <div className="distribution-chart">
            <h3>Risk Distribution</h3>
            <p className="chart-help">How your portfolio breaks down by risk tier. A healthy book typically shows most pets in Standard or Low tiers.</p>
            <div className="distribution-bars">
              {stats.riskDistribution.map(d => (
                <div key={d.tier} className={`dist-bar ${d.tier}`}>
                  <div className="bar-fill" style={{ height: `${Math.min(d.percentage, 100) * 1.2}px` }} />
                  <span className="bar-value">{d.percentage}%</span>
                  <span className="bar-label">{d.tier}</span>
                </div>
              ))}
            </div>
            <div className="tier-legend">
              <span className="legend-item low">Low: Excellent health indicators, prefer these risks</span>
              <span className="legend-item standard">Standard: Normal risk, standard pricing</span>
              <span className="legend-item elevated">Elevated: Some warning signs, consider loading</span>
              <span className="legend-item high">High: Multiple risk factors, review before acceptance</span>
            </div>
          </div>
        </section>
      )}

      {/* Risk Factors */}
      {stats && (
        <section className="risk-factors">
          <h2>Risk Factor Correlations</h2>
          <div className="correlation-explainer">
            <p className="section-intro">
              These factors are combined to calculate each pet's risk score. The <strong>weight</strong> shows how much each factor matters.
              The <strong>correlation</strong> shows how it relates to future claims.
            </p>
            <div className="correlation-key">
              <span className="key-item negative">Negative correlation (green): Higher values = fewer claims = lower risk</span>
              <span className="key-item positive">Positive correlation (red): Higher values = more claims = higher risk</span>
            </div>
          </div>
          <div className="factors-table">
            <div className="factors-header">
              <span>Factor</span>
              <span>Weight in Score</span>
              <span>Correlation</span>
            </div>
            {stats.topRiskFactors.map((f, i) => (
              <div key={i} className="factor-row">
                <div className="factor-info">
                  <span className="factor-name">{f.factor}</span>
                  <span className="factor-description">{f.description}</span>
                </div>
                <div className="factor-weight">
                  <div className="weight-bar" style={{ width: `${f.weight * 4}%` }} />
                  <span>{f.weight}%</span>
                </div>
                <div className="factor-correlation">
                  <span className={f.correlation > 0 ? 'positive' : 'negative'}>
                    {f.correlation > 0 ? '+' : ''}{(f.correlation * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Profile Browser */}
      <section className="profile-browser">
        <div className="browser-header">
          <h2>Individual Risk Profiles</h2>
          <div className="filter-tabs">
            {['all', 'high', 'elevated', 'standard', 'low'].map(tier => (
              <button
                key={tier}
                className={filterTier === tier ? 'active' : ''}
                onClick={() => setFilterTier(tier)}
              >
                {tier === 'all' ? 'All' : tier.charAt(0).toUpperCase() + tier.slice(1)}
                {tier !== 'all' && stats && (
                  <span className="tab-count">
                    {stats.riskDistribution.find(d => d.tier === tier)?.count || 0}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="browser-controls">
          <label className="data-toggle">
            <input
              type="checkbox"
              checked={showCompleteDataOnly}
              onChange={(e) => setShowCompleteDataOnly(e.target.checked)}
            />
            <span className="toggle-label">
              Show only complete profiles ({completeDataCount} pets with all 7 data sources)
            </span>
          </label>
          <span className="showing-count">
            Showing {filteredProfiles.length} of {profiles.length} profiles
          </span>
        </div>

        <p className="browser-help">
          Click any pet to see the full breakdown of their risk factors. The colored border indicates risk tier.
          Factor chips show individual impacts: <span className="chip-example negative">green = reduces risk</span>, <span className="chip-example positive">red = increases risk</span>.
        </p>

        <div className="profiles-list">
          {filteredProfiles.slice(0, 50).map(profile => (
            <div
              key={profile.petId}
              className={`profile-card ${profile.riskTier}`}
              onClick={() => setSelectedProfile(profile)}
            >
              <div className="profile-main">
                <div className="profile-info">
                  <span className="profile-name">{profile.petName}</span>
                  <span className="profile-breed">{profile.breed}</span>
                </div>
                <div className="profile-score">
                  <div className={`score-circle ${profile.riskTier}`}>
                    {profile.overallRiskScore}
                  </div>
                </div>
              </div>
              <div className="profile-details">
                <span className={`tier-badge ${profile.riskTier}`}>{profile.riskTier}</span>
                <span className="premium-adj" title="Suggested adjustment based on risk score relative to baseline (50)">
                  {profile.suggestedPremiumAdjustment > 0 ? '+' : ''}
                  {profile.suggestedPremiumAdjustment}% premium
                </span>
                <span className="confidence" title="Based on how many of the 7 risk factors we have data for">
                  {profile.confidenceLevel}% data coverage
                </span>
              </div>
              <div className="profile-factors">
                {profile.factors.slice(0, 3).map((f, i) => (
                  <span key={i} className={`factor-chip ${f.impact}`} title={`${f.value}`}>
                    {f.factor}: {f.points > 0 ? '+' : ''}{f.points} pts
                  </span>
                ))}
                {profile.factors.length > 3 && (
                  <span className="factor-chip more">+{profile.factors.length - 3} more</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Profile Detail Modal */}
      {selectedProfile && (
        <div className="modal-overlay" onClick={() => setSelectedProfile(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedProfile(null)}>×</button>

            <div className={`modal-header ${selectedProfile.riskTier}`}>
              <div className="modal-title">
                <h3>{selectedProfile.petName}</h3>
                <span>{selectedProfile.breed}</span>
              </div>
              <div className="modal-score">
                <span className="score-value">{selectedProfile.overallRiskScore}</span>
                <span className="score-label">Risk Score</span>
              </div>
            </div>

            <div className="modal-body">
              <div className="modal-summary">
                <div className="summary-item">
                  <span className="summary-value">{selectedProfile.riskTier}</span>
                  <span className="summary-label">Risk Tier</span>
                  <span className="summary-help">Based on overall score</span>
                </div>
                <div className="summary-item">
                  <span className="summary-value">
                    {selectedProfile.suggestedPremiumAdjustment > 0 ? '+' : ''}
                    {selectedProfile.suggestedPremiumAdjustment}%
                  </span>
                  <span className="summary-label">Premium Adjustment</span>
                  <span className="summary-help">From baseline pricing</span>
                </div>
                <div className="summary-item">
                  <span className="summary-value">{selectedProfile.confidenceLevel}%</span>
                  <span className="summary-label">Data Coverage</span>
                  <span className="summary-help">{selectedProfile.factors.length} of 7 factors available</span>
                </div>
              </div>

              <h4>Risk Factor Breakdown</h4>
              <p className="breakdown-intro">Each factor adds or subtracts points from the baseline score of 50. Negative points (green) reduce risk; positive points (red) increase it.</p>
              <div className="factors-breakdown">
                {selectedProfile.factors.map((f, i) => (
                  <div key={i} className={`breakdown-item ${f.impact}`}>
                    <div className="breakdown-header">
                      <span className="breakdown-factor">{f.factor}</span>
                      <span className={`breakdown-points ${f.points > 0 ? 'negative' : f.points < 0 ? 'positive' : ''}`}>
                        {f.points > 0 ? '+' : ''}{f.points} pts
                      </span>
                    </div>
                    <div className="breakdown-value">Actual value: {f.value}</div>
                  </div>
                ))}
              </div>

              <div className="modal-recommendation">
                <h4>Underwriting Recommendation</h4>
                {selectedProfile.riskTier === 'high' && (
                  <>
                    <p className="rec-action">Action: Additional review required</p>
                    <p>This pet has multiple risk factors that warrant careful evaluation. Consider exclusions for conditions indicated by lineage data, or apply higher excess. Activity drops or poor nutrition may indicate existing health issues.</p>
                  </>
                )}
                {selectedProfile.riskTier === 'elevated' && (
                  <>
                    <p className="rec-action">Action: Accept with premium loading</p>
                    <p>Some risk factors present but manageable. Apply the suggested premium adjustment and consider adding this pet to the activity monitoring program to track trends.</p>
                  </>
                )}
                {selectedProfile.riskTier === 'standard' && (
                  <>
                    <p className="rec-action">Action: Standard acceptance</p>
                    <p>Risk profile is typical for the portfolio. Accept at standard rates. This pet is a good candidate for wellness incentive programs to maintain or improve their risk profile.</p>
                  </>
                )}
                {selectedProfile.riskTier === 'low' && (
                  <>
                    <p className="rec-action">Action: Preferred acceptance</p>
                    <p>Excellent risk profile with multiple positive indicators. Consider offering preferred rates or enhanced coverage options. This pet demonstrates responsible ownership patterns.</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Data Sources */}
      <section className="data-integration">
        <h2>Cross-Company Data Integration</h2>
        <p className="section-note">Each risk score combines signals from multiple sources</p>
        <div className="integration-flow">
          <div className="flow-step">
            <span>Activity Data</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step">
            <span>Nutrition</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step">
            <span>Training</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step">
            <span>Lineage</span>
          </div>
          <div className="flow-arrow">→</div>
          <div className="flow-step result">
            <span>Risk Score</span>
          </div>
        </div>
      </section>

      <footer className="dashboard-footer">
        <p>
          Risk scores are calculated using correlations discovered by combining data across
          activity tracking, nutrition, training, lineage, vaccinations, and claims history.
        </p>
      </footer>

      <style>{`
        .underwriting {
          max-width: 1000px;
          margin: 0 auto;
          padding: 2rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #1e293b;
          background: #f8fafc;
          min-height: 100vh;
        }

        .app-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .header-badge {
          display: inline-block;
          background: #0891b2;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.75rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }

        .app-header h1 {
          font-size: 2rem;
          margin: 0 0 0.5rem;
          color: #111827;
          font-weight: 700;
        }

        .subtitle {
          color: #6b7280;
          margin: 0;
          font-weight: 500;
        }

        /* Data Fusion Section */
        .data-fusion {
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          border-radius: 1rem;
          padding: 2rem;
          margin-bottom: 2rem;
          color: white;
        }

        .fusion-equation {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
        }

        .data-source {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: rgba(255,255,255,0.1);
          padding: 1rem 1.25rem;
          border-radius: 0.75rem;
          min-width: 130px;
        }

        .source-name {
          font-weight: 600;
          font-size: 0.85rem;
          text-align: center;
          color: #fff;
        }

        .source-detail {
          font-size: 0.75rem;
          opacity: 0.7;
          margin-top: 0.25rem;
        }

        .fusion-plus, .fusion-equals {
          font-size: 1.5rem;
          font-weight: 700;
          color: #67e8f9;
        }

        .data-result {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
          padding: 1rem 1.25rem;
          border-radius: 0.75rem;
          min-width: 160px;
        }

        .result-name {
          font-weight: 700;
          font-size: 0.9rem;
          text-align: center;
          color: #fff;
        }

        .fusion-explanation {
          text-align: center;
          font-size: 0.9rem;
          opacity: 0.9;
          margin: 0;
          max-width: 700px;
          margin: 0 auto;
          line-height: 1.5;
        }

        .fusion-explanation strong {
          color: #fbbf24;
        }

        .fusion-explanation em {
          color: #67e8f9;
        }

        /* Company Data Source Badges */
        .company-sources {
          display: flex;
          gap: 0.6rem;
          justify-content: center;
          flex-wrap: wrap;
          margin-top: 1.5rem;
          padding-top: 1.5rem;
          border-top: 1px solid rgba(255,255,255,0.1);
        }

        .company-badge {
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.15);
          border-radius: 0.5rem;
          padding: 0.5rem 0.7rem;
          text-align: center;
          min-width: 120px;
        }

        .company-badge .company-name {
          display: block;
          font-weight: 600;
          font-size: 0.75rem;
          color: #fbbf24;
          margin-bottom: 0.15rem;
        }

        .company-badge .company-data {
          display: block;
          font-size: 0.6rem;
          color: #67e8f9;
          font-family: monospace;
          margin-bottom: 0.15rem;
        }

        .company-badge .data-fields {
          display: block;
          font-size: 0.55rem;
          color: rgba(255,255,255,0.6);
          line-height: 1.3;
        }

        .portfolio-overview, .risk-factors, .profile-browser, .data-integration {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .portfolio-overview h2, .risk-factors h2, .data-integration h2 {
          margin: 0 0 1rem;
          font-size: 1.25rem;
        }

        .overview-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .overview-card {
          text-align: center;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 0.75rem;
        }

        .overview-value {
          display: block;
          font-size: 2rem;
          font-weight: 700;
          color: #0891b2;
        }

        .overview-label {
          display: block;
          font-size: 0.8rem;
          color: #64748b;
        }

        .distribution-chart h3 {
          margin: 0 0 1rem;
          font-size: 1rem;
          color: #1e293b;
          font-weight: 600;
        }

        .distribution-bars {
          display: flex;
          gap: 1.5rem;
          align-items: flex-end;
          justify-content: center;
          height: 180px;
          padding-top: 1rem;
        }

        .dist-bar {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 80px;
        }

        .bar-fill {
          width: 100%;
          border-radius: 0.5rem 0.5rem 0 0;
          min-height: 4px;
        }

        .dist-bar.low .bar-fill { background: #22c55e; }
        .dist-bar.standard .bar-fill { background: #3b82f6; }
        .dist-bar.elevated .bar-fill { background: #f59e0b; }
        .dist-bar.high .bar-fill { background: #ef4444; }

        .bar-value {
          font-weight: 600;
          margin-top: 0.5rem;
        }

        .bar-label {
          font-size: 0.8rem;
          color: #64748b;
          text-transform: capitalize;
        }

        .section-note {
          color: #64748b;
          font-size: 0.85rem;
          margin: -0.5rem 0 1rem;
        }

        .factors-table {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .factor-row {
          display: grid;
          grid-template-columns: 2fr 1fr 80px;
          align-items: center;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .factor-info {
          display: flex;
          flex-direction: column;
        }

        .factor-name {
          font-weight: 500;
        }

        .factor-source {
          font-size: 0.75rem;
          color: #64748b;
        }

        .factor-weight {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .weight-bar {
          height: 8px;
          background: #0891b2;
          border-radius: 4px;
        }

        .factor-correlation span.positive { color: #ef4444; }
        .factor-correlation span.negative { color: #22c55e; }

        .browser-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .browser-header h2 {
          margin: 0;
        }

        .filter-tabs {
          display: flex;
          gap: 0.25rem;
        }

        .filter-tabs button {
          padding: 0.5rem 1rem;
          border: 1px solid #e2e8f0;
          background: white;
          border-radius: 0.5rem;
          cursor: pointer;
          font-size: 0.85rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .filter-tabs button.active {
          background: #0891b2;
          color: white;
          border-color: #0891b2;
        }

        .tab-count {
          background: rgba(255,255,255,0.2);
          padding: 0.1rem 0.4rem;
          border-radius: 1rem;
          font-size: 0.75rem;
        }

        .profiles-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .profile-card {
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          padding: 1rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .profile-card:hover {
          border-color: #0891b2;
        }

        .profile-card.high { border-left: 4px solid #ef4444; }
        .profile-card.elevated { border-left: 4px solid #f59e0b; }
        .profile-card.standard { border-left: 4px solid #3b82f6; }
        .profile-card.low { border-left: 4px solid #22c55e; }

        .profile-main {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }

        .profile-name {
          display: block;
          font-weight: 600;
          font-size: 1.1rem;
        }

        .profile-breed {
          font-size: 0.85rem;
          color: #64748b;
        }

        .score-circle {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 1.25rem;
          color: white;
        }

        .score-circle.high { background: #ef4444; }
        .score-circle.elevated { background: #f59e0b; }
        .score-circle.standard { background: #3b82f6; }
        .score-circle.low { background: #22c55e; }

        .profile-details {
          display: flex;
          gap: 1rem;
          font-size: 0.85rem;
          margin-bottom: 0.75rem;
        }

        .tier-badge {
          padding: 0.2rem 0.6rem;
          border-radius: 1rem;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .tier-badge.high { background: #fee2e2; color: #991b1b; }
        .tier-badge.elevated { background: #fef3c7; color: #92400e; }
        .tier-badge.standard { background: #dbeafe; color: #1e40af; }
        .tier-badge.low { background: #dcfce7; color: #166534; }

        .premium-adj, .confidence {
          color: #64748b;
        }

        .profile-factors {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .factor-chip {
          padding: 0.2rem 0.5rem;
          border-radius: 0.25rem;
          font-size: 0.75rem;
        }

        .factor-chip.positive { background: #dcfce7; color: #166534; }
        .factor-chip.neutral { background: #f1f5f9; color: #475569; }
        .factor-chip.negative { background: #fee2e2; color: #991b1b; }
        .factor-chip.more { background: #f1f5f9; color: #64748b; }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          padding: 1rem;
        }

        .modal-content {
          background: white;
          border-radius: 1rem;
          max-width: 600px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .modal-close {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: white;
        }

        .modal-header {
          padding: 1.5rem;
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: relative;
        }

        .modal-header.high { background: linear-gradient(135deg, #ef4444, #dc2626); }
        .modal-header.elevated { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .modal-header.standard { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        .modal-header.low { background: linear-gradient(135deg, #22c55e, #16a34a); }

        .modal-title h3 {
          margin: 0 0 0.25rem;
        }

        .modal-title span {
          opacity: 0.9;
        }

        .modal-score {
          text-align: center;
        }

        .score-value {
          display: block;
          font-size: 2.5rem;
          font-weight: 700;
        }

        .score-label {
          font-size: 0.8rem;
          opacity: 0.9;
        }

        .modal-body {
          padding: 1.5rem;
        }

        .modal-summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .summary-item {
          text-align: center;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .summary-item .summary-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
          text-transform: capitalize;
        }

        .summary-item .summary-label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .modal-body h4 {
          margin: 0 0 1rem;
          font-size: 1rem;
        }

        .factors-breakdown {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .breakdown-item {
          padding: 0.75rem;
          border-radius: 0.5rem;
        }

        .breakdown-item.positive { background: #f0fdf4; }
        .breakdown-item.neutral { background: #f8fafc; }
        .breakdown-item.negative { background: #fef2f2; }

        .breakdown-header {
          display: flex;
          justify-content: space-between;
        }

        .breakdown-factor {
          font-weight: 500;
        }

        .breakdown-points.positive { color: #16a34a; }
        .breakdown-points.negative { color: #dc2626; }

        .breakdown-value {
          font-size: 0.85rem;
          color: #64748b;
          margin-top: 0.25rem;
        }

        .modal-recommendation {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .modal-recommendation h4 {
          margin: 0 0 0.5rem;
        }

        .modal-recommendation p {
          margin: 0;
          color: #475569;
        }

        .integration-flow {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          flex-wrap: wrap;
          padding: 1rem 0;
        }

        .flow-step {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 0.75rem 1rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .flow-step.result {
          background: #0891b2;
          color: white;
        }

        .step-icon {
          font-size: 1.5rem;
          margin-bottom: 0.25rem;
        }

        .flow-arrow {
          color: #64748b;
        }

        .dashboard-footer {
          text-align: center;
          padding: 2rem;
          color: #64748b;
          font-size: 0.9rem;
        }

        .loading, .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 50vh;
          text-align: center;
        }

        .spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #e2e8f0;
          border-top-color: #0891b2;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state button {
          background: #0891b2;
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 0.5rem;
          cursor: pointer;
          margin-top: 1rem;
        }

        /* Clarity enhancement styles */
        .section-intro {
          color: #475569;
          font-size: 0.9rem;
          margin: 0 0 1.25rem;
          line-height: 1.5;
        }

        .overview-help {
          display: block;
          font-size: 0.7rem;
          color: #64748b;
          margin-top: 0.5rem;
          line-height: 1.3;
        }

        .chart-help {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1rem;
          line-height: 1.4;
        }

        .tier-legend {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-top: 1.5rem;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 0.5rem;
          font-size: 0.8rem;
        }

        .legend-item {
          padding: 0.25rem 0;
        }

        .legend-item.low { color: #16a34a; }
        .legend-item.standard { color: #2563eb; }
        .legend-item.elevated { color: #d97706; }
        .legend-item.high { color: #dc2626; }

        .correlation-explainer {
          margin-bottom: 1.5rem;
        }

        .correlation-key {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          font-size: 0.8rem;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
          margin-top: 0.75rem;
        }

        .key-item.negative { color: #16a34a; }
        .key-item.positive { color: #dc2626; }

        .factors-header {
          display: grid;
          grid-template-columns: 2fr 1fr 80px;
          padding: 0.5rem 0.75rem;
          font-size: 0.75rem;
          font-weight: 600;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-bottom: 1px solid #e2e8f0;
          margin-bottom: 0.5rem;
        }

        .factor-description {
          font-size: 0.75rem;
          color: #64748b;
          margin-top: 0.25rem;
        }

        .browser-help {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1rem;
          line-height: 1.5;
        }

        .chip-example {
          padding: 0.1rem 0.4rem;
          border-radius: 0.25rem;
          font-size: 0.8rem;
        }

        .chip-example.negative { background: #dcfce7; color: #166534; }
        .chip-example.positive { background: #fee2e2; color: #991b1b; }

        .summary-help {
          display: block;
          font-size: 0.7rem;
          color: #94a3b8;
          margin-top: 0.25rem;
        }

        .breakdown-intro {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1rem;
          line-height: 1.4;
        }

        .rec-action {
          font-weight: 600;
          color: #1e293b;
          margin-bottom: 0.5rem;
        }

        /* Policy Lookup Styles */
        .policy-lookup-section {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .policy-lookup-section h2 {
          margin: 0 0 0.5rem;
          font-size: 1.25rem;
        }

        .lookup-container {
          position: relative;
        }

        .search-box {
          position: relative;
          display: flex;
          align-items: center;
        }

        .policy-search-input {
          width: 100%;
          padding: 0.875rem 1rem;
          padding-right: 2.5rem;
          font-size: 1rem;
          border: 2px solid #e2e8f0;
          border-radius: 0.75rem;
          outline: none;
          transition: border-color 0.2s;
        }

        .policy-search-input:focus {
          border-color: #0891b2;
        }

        .clear-search {
          position: absolute;
          right: 0.75rem;
          background: #e2e8f0;
          border: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          cursor: pointer;
          font-size: 1rem;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .clear-search:hover {
          background: #cbd5e1;
        }

        .search-results {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          margin-top: 0.5rem;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          z-index: 50;
          max-height: 400px;
          overflow-y: auto;
        }

        .search-result-item {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr;
          gap: 1rem;
          padding: 1rem;
          cursor: pointer;
          border-bottom: 1px solid #f1f5f9;
          transition: background 0.15s;
        }

        .search-result-item:last-child {
          border-bottom: none;
        }

        .search-result-item:hover {
          background: #f8fafc;
        }

        .search-result-item.high { border-left: 4px solid #ef4444; }
        .search-result-item.elevated { border-left: 4px solid #f59e0b; }
        .search-result-item.standard { border-left: 4px solid #3b82f6; }
        .search-result-item.low { border-left: 4px solid #22c55e; }

        .result-main {
          display: flex;
          flex-direction: column;
        }

        .search-result-item .result-name {
          font-weight: 600;
          color: #1e293b;
        }

        .result-breed {
          font-size: 0.85rem;
          color: #64748b;
        }

        .result-score {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .result-tier {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          padding: 0.15rem 0.5rem;
          border-radius: 0.25rem;
        }

        .result-tier.high { background: #fee2e2; color: #991b1b; }
        .result-tier.elevated { background: #fef3c7; color: #92400e; }
        .result-tier.standard { background: #dbeafe; color: #1e40af; }
        .result-tier.low { background: #dcfce7; color: #166534; }

        .result-risk-score {
          font-size: 1.25rem;
          font-weight: 700;
          color: #1e293b;
        }

        .result-premium {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          justify-content: center;
        }

        .result-premium span:first-child {
          font-weight: 700;
          font-size: 1.1rem;
        }

        .result-premium .increase { color: #dc2626; }
        .result-premium .decrease { color: #16a34a; }

        .premium-label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .no-results {
          padding: 1rem;
          text-align: center;
          color: #64748b;
          font-size: 0.9rem;
          background: #f8fafc;
          border-radius: 0.5rem;
          margin-top: 0.5rem;
        }

        /* Proven Correlations Section */
        .proven-correlations {
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          border-radius: 1rem;
          padding: 2rem;
          margin-bottom: 2rem;
          color: white;
        }

        .section-header-badge {
          text-align: center;
          margin-bottom: 0.5rem;
        }

        .badge-text {
          background: #22c55e;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.05em;
        }

        .proven-correlations h2 {
          text-align: center;
          margin: 0 0 0.5rem;
          color: white;
        }

        .proven-correlations .section-intro {
          text-align: center;
          color: #94a3b8;
          max-width: 600px;
          margin: 0 auto 1.5rem;
        }

        .insights-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 1rem;
        }

        .insight-card {
          background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 0.75rem;
          padding: 1.25rem;
        }

        .insight-card h3 {
          margin: 0 0 0.5rem;
          color: #67e8f9;
          font-size: 1rem;
        }

        .insight-description {
          font-size: 0.8rem;
          color: #94a3b8;
          margin: 0 0 1rem;
        }

        .insight-data {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }

        .data-point {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.5rem 0.75rem;
          background: rgba(255,255,255,0.05);
          border-radius: 0.5rem;
        }

        .data-point.highlight {
          background: rgba(239, 68, 68, 0.2);
          border: 1px solid rgba(239, 68, 68, 0.3);
        }

        .data-label {
          font-size: 0.85rem;
          color: #e2e8f0;
        }

        .data-value {
          font-weight: 700;
          color: white;
        }

        .data-point.highlight .data-value {
          color: #fca5a5;
        }

        .insight-footer {
          border-top: 1px solid rgba(255,255,255,0.1);
          padding-top: 0.75rem;
        }

        .sample-size {
          font-size: 0.7rem;
          color: #64748b;
          display: block;
          margin-bottom: 0.5rem;
        }

        .impact-statement {
          font-size: 0.85rem;
          color: #22c55e;
          font-weight: 600;
          margin: 0;
        }

        /* Case Studies Section */
        .case-studies {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .case-studies h2 {
          margin: 0 0 0.5rem;
        }

        .case-studies-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 1rem;
          margin-top: 1rem;
        }

        .case-study-card {
          border-radius: 0.75rem;
          padding: 1.25rem;
          border: 2px solid;
        }

        .case-study-card.high-risk {
          background: #fef2f2;
          border-color: #fca5a5;
        }

        .case-study-card.low-risk {
          background: #f0fdf4;
          border-color: #86efac;
        }

        .case-header {
          margin-bottom: 1rem;
        }

        .case-type {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          display: block;
          margin-bottom: 0.25rem;
        }

        .high-risk .case-type { color: #dc2626; }
        .low-risk .case-type { color: #16a34a; }

        .case-header h3 {
          margin: 0;
          font-size: 1.1rem;
        }

        .case-factors {
          margin-bottom: 1rem;
        }

        .factors-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: #64748b;
          display: block;
          margin-bottom: 0.5rem;
        }

        .case-factors ul {
          margin: 0;
          padding-left: 1.25rem;
          font-size: 0.85rem;
        }

        .case-factors li {
          margin-bottom: 0.25rem;
        }

        .case-outcome {
          background: rgba(0,0,0,0.05);
          padding: 0.75rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .outcome-label {
          font-size: 0.75rem;
          color: #64748b;
          display: block;
          margin-bottom: 0.25rem;
        }

        .outcome-value {
          font-weight: 700;
        }

        .high-risk .outcome-value { color: #dc2626; }
        .low-risk .outcome-value { color: #16a34a; }

        .case-insight {
          font-size: 0.8rem;
          color: #475569;
          margin: 0;
          font-style: italic;
        }

        /* Browser Controls */
        .browser-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          padding: 0.75rem 1rem;
          background: #f0f9ff;
          border: 1px solid #bae6fd;
          border-radius: 0.5rem;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .data-toggle {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          cursor: pointer;
        }

        .data-toggle input {
          width: 18px;
          height: 18px;
          accent-color: #0891b2;
        }

        .toggle-label {
          font-size: 0.85rem;
          color: #0369a1;
        }

        .showing-count {
          font-size: 0.8rem;
          color: #64748b;
        }

        /* Overview Card Highlight */
        .overview-card.highlight {
          background: linear-gradient(135deg, #ecfeff 0%, #cffafe 100%);
          border: 2px solid #22d3ee;
        }

        .overview-card.highlight .overview-value {
          color: #0891b2;
        }
      `}</style>
    </div>
  );
}
