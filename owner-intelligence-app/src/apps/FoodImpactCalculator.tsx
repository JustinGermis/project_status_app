/**
 * Food Impact Calculator
 *
 * Customer-facing app that helps people choose pet food based on real health outcomes.
 * Combines: nutrition_extra + vet_records_extra
 *
 * JTBD: "What food is actually best for my dog? Not marketing - real outcomes."
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
import { DataStatus, EmptyDataState } from '../components/DataStatus';
import { BackToApps } from '../components/AppHeader';

interface FoodBrandStats {
  brand: string;
  foodType: string;
  petCount: number;
  giIssueRate: number;
  giIssueCount: number;
  avgClaimCost: number;
  totalClaims: number;
  appetiteIssueRate: number;
  tier: 'premium' | 'mid-range' | 'budget' | 'unknown';
}

interface FoodComparison {
  brands: FoodBrandStats[];
  bestBrand: FoodBrandStats | null;
  worstBrand: FoodBrandStats | null;
  avgGIRate: number;
  potentialSavings: number;
  totalPetsAnalyzed: number;
}

interface PetProfile {
  pet_id: string;
  pet_name: string;
  breed: string;
  current_food: string;
  gi_visits: number;
  total_visits: number;
  total_vet_cost: number;
}

export function FoodImpactCalculator() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<FoodComparison | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<FoodBrandStats | null>(null);
  const [currentFood, setCurrentFood] = useState<string>('');

  // Pet lookup state
  const [petSearch, setPetSearch] = useState('');
  const [petResults, setPetResults] = useState<PetProfile[]>([]);
  const [selectedPet, setSelectedPet] = useState<PetProfile | null>(null);
  const [petSearching, setPetSearching] = useState(false);
  const [allPets, setAllPets] = useState<PetProfile[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Load vet records and pet profiles in parallel
      const [vetResult, breederResult, nutritionResult] = await Promise.all([
        fetchAllRows<{ pet_id: string; condition_category: string; total_cost: number; food_brand_at_time: string; visit_type: string }>(
          'vet_records_extra',
          'pet_id, condition_category, total_cost, food_brand_at_time, visit_type'
        ),
        fetchAllRows<{ pet_id: string; pet_name: string; breed: string }>(
          'breeder_lineage_extra',
          'pet_id, pet_name, breed'
        ),
        fetchAllRows<{ pet_id: string; food_brand: string }>(
          'nutrition_extra',
          'pet_id, food_brand'
        )
      ]);

      if (vetResult.error) throw new Error(vetResult.error);

      const vetRecords = vetResult.data;

      // Check if we have enough data
      if (vetRecords.length === 0) {
        throw new Error('No vet records found. Run the data seed script.');
      }

      // Use vet_records_extra.food_brand_at_time for direct food-health correlation
      // This tells us exactly what food a pet was eating when they visited the vet
      const brandMap = new Map<string, {
        pets: Set<string>;
        totalVisits: number;
        giVisits: number;
        totalCost: number;
      }>();

      vetRecords.forEach(v => {
        if (!v.food_brand_at_time) return;

        const brand = v.food_brand_at_time;
        if (!brandMap.has(brand)) {
          brandMap.set(brand, {
            pets: new Set(),
            totalVisits: 0,
            giVisits: 0,
            totalCost: 0
          });
        }

        const data = brandMap.get(brand)!;
        data.pets.add(v.pet_id);
        data.totalVisits++;
        data.totalCost += v.total_cost || 0;

        if (v.condition_category === 'Gastrointestinal') {
          data.giVisits++;
        }
      });

      // Classify brands by tier
      const premiumBrands = ['butternut box', 'different dog', 'orijen', 'acana', "lily's kitchen"];
      const budgetBrands = ['bakers', 'pedigree', 'wagg', 'harringtons'];

      const classifyTier = (brand: string): 'premium' | 'mid-range' | 'budget' | 'unknown' => {
        const lower = brand.toLowerCase();
        if (premiumBrands.some(p => lower.includes(p))) return 'premium';
        if (budgetBrands.some(b => lower.includes(b))) return 'budget';
        return 'mid-range';
      };

      // Calculate stats per brand
      const brands: FoodBrandStats[] = [];
      let totalPets = 0;

      brandMap.forEach((data, brand) => {
        const petCount = data.pets.size;
        if (petCount < 5) return; // Need at least 5 pets for meaningful data

        totalPets += petCount;

        // GI rate = % of vet visits that were digestive issues
        const giIssueRate = data.totalVisits > 0
          ? (data.giVisits / data.totalVisits) * 100
          : 0;

        brands.push({
          brand,
          foodType: classifyTier(brand) === 'premium' ? 'premium' : 'kibble',
          petCount,
          giIssueRate,
          giIssueCount: data.giVisits,
          avgClaimCost: data.totalCost / petCount, // Avg vet cost per pet
          totalClaims: data.totalVisits,
          appetiteIssueRate: 0, // Not available from vet records
          tier: classifyTier(brand)
        });
      });

      // Sort by GI issue rate (lower is better)
      brands.sort((a, b) => a.giIssueRate - b.giIssueRate);

      const bestBrand = brands.length > 0 ? brands[0] : null;
      const worstBrand = brands.length > 0 ? brands[brands.length - 1] : null;
      const avgGIRate = brands.length > 0
        ? brands.reduce((sum, b) => sum + b.giIssueRate, 0) / brands.length
        : 0;

      const potentialSavings = bestBrand && worstBrand
        ? Math.max(0, worstBrand.avgClaimCost - bestBrand.avgClaimCost)
        : 0;

      setComparison({
        brands,
        bestBrand,
        worstBrand,
        avgGIRate,
        potentialSavings,
        totalPetsAnalyzed: totalPets
      });

      // Build pet profiles for lookup feature
      const petNameMap = new Map<string, { pet_name: string; breed: string }>();
      breederResult.data.forEach(b => {
        if (b.pet_id && b.pet_name && !petNameMap.has(b.pet_id)) {
          petNameMap.set(b.pet_id, { pet_name: b.pet_name, breed: b.breed });
        }
      });

      const petFoodMap = new Map<string, string>();
      nutritionResult.data.forEach(n => {
        if (n.pet_id && n.food_brand && !petFoodMap.has(n.pet_id)) {
          petFoodMap.set(n.pet_id, n.food_brand);
        }
      });

      // Aggregate vet data per pet
      const petVetData = new Map<string, { gi_visits: number; total_visits: number; total_cost: number }>();
      vetRecords.forEach(v => {
        if (!petVetData.has(v.pet_id)) {
          petVetData.set(v.pet_id, { gi_visits: 0, total_visits: 0, total_cost: 0 });
        }
        const data = petVetData.get(v.pet_id)!;
        data.total_visits++;
        data.total_cost += v.total_cost || 0;
        if (v.condition_category === 'Gastrointestinal') {
          data.gi_visits++;
        }
      });

      // Build complete pet profiles
      const profiles: PetProfile[] = [];
      petNameMap.forEach((info, pet_id) => {
        const food = petFoodMap.get(pet_id) || 'Unknown';
        const vetData = petVetData.get(pet_id) || { gi_visits: 0, total_visits: 0, total_cost: 0 };
        profiles.push({
          pet_id,
          pet_name: info.pet_name,
          breed: info.breed,
          current_food: food,
          gi_visits: vetData.gi_visits,
          total_visits: vetData.total_visits,
          total_vet_cost: vetData.total_cost
        });
      });

      setAllPets(profiles);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  // Pet search effect
  useEffect(() => {
    if (petSearch.length < 2) {
      setPetResults([]);
      return;
    }
    setPetSearching(true);
    const searchLower = petSearch.toLowerCase();
    const results = allPets.filter(p =>
      p.pet_name.toLowerCase().includes(searchLower) ||
      p.breed.toLowerCase().includes(searchLower)
    ).slice(0, 8);
    setPetResults(results);
    setPetSearching(false);
  }, [petSearch, allPets]);

  const getCurrentFoodStats = () => {
    if (!currentFood || !comparison) return null;
    return comparison.brands.find(b =>
      b.brand.toLowerCase().includes(currentFood.toLowerCase())
    );
  };

  const currentFoodStats = getCurrentFoodStats();

  // Get food stats for selected pet
  const getSelectedPetFoodStats = () => {
    if (!selectedPet || !comparison) return null;
    return comparison.brands.find(b =>
      b.brand.toLowerCase() === selectedPet.current_food.toLowerCase()
    );
  };

  const selectedPetFoodStats = getSelectedPetFoodStats();

  if (loading) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="loading">
          <div className="spinner"></div>
          <p>Analyzing food brands and health outcomes...</p>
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

  // Check for empty/insufficient data
  if (!comparison || comparison.brands.length === 0) {
    return (
      <EmptyDataState
        title="No Food Data Available"
        description="We need nutrition and health data to show food impact correlations."
        requiredTables={['nutrition_extra', 'vet_records_extra']}
      />
    );
  }

  return (
    <div className="app-container food-calculator">
      <BackToApps />
      <header className="app-header">
        <h1>Food Impact Calculator</h1>
        <p className="subtitle">How your food choice affects vet bills</p>
      </header>

      {/* Data Fusion Explainer - THE KEY VALUE PROP */}
      <section className="data-fusion">
        <div className="fusion-equation">
          <div className="data-source">
            <span className="source-name">Feeding Records</span>
            <span className="source-detail">{comparison?.totalPetsAnalyzed.toLocaleString() || '—'} pets</span>
          </div>
          <div className="fusion-plus">+</div>
          <div className="data-source">
            <span className="source-name">Vet Visit Records</span>
            <span className="source-detail">Diagnoses & costs</span>
          </div>
          <div className="fusion-equals">=</div>
          <div className="data-result">
            <span className="result-name">Which Foods Cause Problems</span>
          </div>
        </div>
        <p className="fusion-explanation">
          <strong>Previously impossible:</strong> Pet food companies don't see vet bills. Vets don't track what pets eat.
          By combining these datasets, we can finally answer: <em>does food brand actually affect health outcomes?</em>
        </p>

        {/* Company Data Sources */}
        <div className="company-sources">
          <div className="company-badge">
            <span className="company-name">Biscuit / Retailers</span>
            <span className="company-data">nutrition_extra</span>
            <span className="data-fields">food_brand, food_type, serving_size</span>
          </div>
          <div className="company-badge">
            <span className="company-name">Waggel / Joii</span>
            <span className="company-data">vet_records_extra</span>
            <span className="data-fields">food_brand_at_time, condition_category, total_cost</span>
          </div>
        </div>
      </section>

      {/* Data Status Banner */}
      <DataStatus
        requiredTables={['nutrition_extra', 'vet_records_extra']}
        compact={true}
      />

      {/* Pet Lookup Section - NEW INTERACTIVE FEATURE */}
      <section className="pet-lookup-section">
        <h3>🔍 Look Up Your Pet</h3>
        <p className="lookup-intro">Search for your pet to see their current food and personalized recommendations.</p>

        <div className="pet-search-container">
          <input
            type="text"
            placeholder="Search by pet name or breed (e.g., Max, Labrador)..."
            value={petSearch}
            onChange={e => { setPetSearch(e.target.value); setSelectedPet(null); }}
            className="pet-search-input"
          />
          {petSearching && <span className="searching">Searching...</span>}
        </div>

        {petResults.length > 0 && !selectedPet && (
          <div className="pet-results">
            {petResults.map(pet => (
              <div
                key={pet.pet_id}
                className="pet-result-item"
                onClick={() => { setSelectedPet(pet); setPetSearch(''); setPetResults([]); }}
              >
                <span className="pet-result-name">{pet.pet_name}</span>
                <span className="pet-result-breed">{pet.breed}</span>
                <span className="pet-result-food">Currently on: {pet.current_food}</span>
              </div>
            ))}
          </div>
        )}

        {selectedPet && (
          <div className="selected-pet-card">
            <div className="selected-pet-header">
              <div>
                <h4>{selectedPet.pet_name}</h4>
                <span className="pet-breed">{selectedPet.breed}</span>
              </div>
              <button className="close-btn" onClick={() => setSelectedPet(null)}>×</button>
            </div>

            <div className="pet-food-analysis">
              <div className="current-food-box">
                <span className="label">Current Food</span>
                <span className="food-name">{selectedPet.current_food}</span>
                {selectedPetFoodStats && (
                  <span className={`food-tier ${selectedPetFoodStats.tier}`}>
                    {selectedPetFoodStats.tier} tier
                  </span>
                )}
              </div>

              <div className="pet-stats-row">
                <div className="pet-stat">
                  <span className="value">{selectedPet.total_visits}</span>
                  <span className="label">Vet visits</span>
                </div>
                <div className="pet-stat">
                  <span className="value">{selectedPet.gi_visits}</span>
                  <span className="label">GI issues</span>
                </div>
                <div className="pet-stat">
                  <span className="value">£{Math.round(selectedPet.total_vet_cost).toLocaleString()}</span>
                  <span className="label">Total vet costs</span>
                </div>
              </div>

              {selectedPetFoodStats && comparison?.bestBrand && selectedPetFoodStats.tier !== 'premium' && (
                <div className="upgrade-recommendation">
                  <strong>💡 Recommendation:</strong> Switching from {selectedPet.current_food} to{' '}
                  <strong>{comparison.bestBrand.brand}</strong> could reduce GI issues by{' '}
                  {Math.round(selectedPetFoodStats.giIssueRate - comparison.bestBrand.giIssueRate)}% and save approximately{' '}
                  £{Math.round(selectedPetFoodStats.avgClaimCost - comparison.bestBrand.avgClaimCost).toLocaleString()} in vet bills.
                </div>
              )}

              {selectedPetFoodStats && selectedPetFoodStats.tier === 'premium' && (
                <div className="already-optimal">
                  ✅ <strong>{selectedPet.pet_name}</strong> is already on one of the best foods for digestive health!
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* The Big Number */}
      {comparison && comparison.bestBrand && comparison.worstBrand && (
        <section className="big-insight">
          <div className="insight-card">
            <div className="insight-number">
              {Math.round(comparison.worstBrand.giIssueRate - comparison.bestBrand.giIssueRate)}%
            </div>
            <div className="insight-text">
              <h3>Gap in digestive issues between best and worst foods</h3>
              <p>
                Dogs eating <strong>{comparison.worstBrand.brand}</strong> have{' '}
                {Math.round(comparison.worstBrand.giIssueRate)}% of their vet visits for digestive problems, vs only{' '}
                {Math.round(comparison.bestBrand.giIssueRate)}% for dogs on{' '}
                <strong>{comparison.bestBrand.brand}</strong>.
              </p>
              <p className="insight-explainer">
                "Digestive issue rate" = percentage of all vet visits that were for stomach/GI problems. Lower is better.
              </p>
            </div>
          </div>
          {comparison.potentialSavings > 0 && (
            <div className="savings-card">
              <span className="savings-label">Switching from worst to best food could save:</span>
              <span className="savings-amount">£{Math.round(comparison.potentialSavings).toLocaleString()}</span>
              <span className="savings-note">in average lifetime vet costs per pet</span>
            </div>
          )}
        </section>
      )}

      {/* Check Your Food */}
      <section className="food-checker">
        <h3>Check your pet's food</h3>
        <p className="checker-intro">Type your food brand below to see how it compares to others in our database.</p>
        <input
          type="text"
          placeholder="Enter your pet's food brand..."
          value={currentFood}
          onChange={e => setCurrentFood(e.target.value)}
          className="food-input"
        />

        {currentFoodStats && (
          <div className={`your-food-result ${currentFoodStats.tier}`}>
            <div className="result-header">
              <h4>{currentFoodStats.brand}</h4>
              <span className={`tier-badge ${currentFoodStats.tier}`}>{currentFoodStats.tier}</span>
            </div>
            <div className="result-stats">
              <div className="result-stat">
                <span className="stat-value">{Math.round(currentFoodStats.giIssueRate)}%</span>
                <span className="stat-label">GI issue rate</span>
                <span className="stat-help">% of vet visits for digestive issues</span>
                <span className={`stat-comparison ${
                  currentFoodStats.giIssueRate < (comparison?.avgGIRate || 0) ? 'good' : 'bad'
                }`}>
                  {currentFoodStats.giIssueRate < (comparison?.avgGIRate || 0)
                    ? `${Math.round((comparison?.avgGIRate || 0) - currentFoodStats.giIssueRate)}% better than average`
                    : `${Math.round(currentFoodStats.giIssueRate - (comparison?.avgGIRate || 0))}% worse than average`}
                </span>
              </div>
              <div className="result-stat">
                <span className="stat-value">£{Math.round(currentFoodStats.avgClaimCost).toLocaleString()}</span>
                <span className="stat-label">avg vet costs</span>
                <span className="stat-help">Total lifetime vet bills per pet</span>
              </div>
              <div className="result-stat">
                <span className="stat-value">{currentFoodStats.petCount}</span>
                <span className="stat-label">sample size</span>
                <span className="stat-help">Pets on this food in our data</span>
              </div>
            </div>

            {currentFoodStats.tier === 'budget' && comparison?.bestBrand && (
              <div className="upgrade-suggestion">
                <strong>Consider upgrading:</strong> Switching to {comparison.bestBrand.brand} could reduce
                digestive issues by {Math.round(currentFoodStats.giIssueRate - comparison.bestBrand.giIssueRate)}%
                and save approximately £{Math.round(currentFoodStats.avgClaimCost - comparison.bestBrand.avgClaimCost).toLocaleString()} in vet bills over your pet's lifetime.
              </div>
            )}
          </div>
        )}

        {currentFood && !currentFoodStats && (
          <div className="no-data">
            <p>We don't have enough data for "{currentFood}" yet.</p>
            <p>Try a common brand like Butternut Box, Pedigree, Orijen, or Bakers.</p>
          </div>
        )}
      </section>

      {/* Brand Rankings */}
      {comparison && (
        <section className="brand-rankings">
          <h3>All Brands Ranked by Digestive Health</h3>
          <p className="ranking-intro">
            Brands sorted from best (lowest GI issues) to worst. Click any row for more details.
          </p>
          <div className="column-legend">
            <span><strong>Tier:</strong> Premium (fresh/high-end), Mid-range, or Budget</span>
            <span><strong>GI Rate:</strong> % of vet visits that were for digestive/stomach issues (lower = better)</span>
            <span><strong>Avg Claims:</strong> Average total vet costs per pet over their lifetime</span>
          </div>

          <div className="brand-table">
            <div className="table-header">
              <span className="col-rank">Rank</span>
              <span className="col-brand">Brand</span>
              <span className="col-tier">Tier</span>
              <span className="col-gi">GI Rate</span>
              <span className="col-claims">Avg Costs</span>
              <span className="col-pets">Pets</span>
            </div>
            {comparison.brands.map((brand, i) => (
              <div
                key={brand.brand}
                className={`table-row ${selectedBrand?.brand === brand.brand ? 'selected' : ''}`}
                onClick={() => setSelectedBrand(brand)}
              >
                <span className="col-rank">{i + 1}</span>
                <span className="col-brand">{brand.brand}</span>
                <span className={`col-tier tier-${brand.tier}`}>{brand.tier}</span>
                <span className="col-gi">
                  <span className={`gi-bar ${brand.giIssueRate < comparison.avgGIRate ? 'good' : 'bad'}`}
                    style={{ width: `${Math.min(brand.giIssueRate * 2, 100)}%` }}
                  />
                  {Math.round(brand.giIssueRate)}%
                </span>
                <span className="col-claims">£{Math.round(brand.avgClaimCost).toLocaleString()}</span>
                <span className="col-pets">{brand.petCount}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Selected Brand Detail */}
      {selectedBrand && (
        <section className="brand-detail">
          <div className="detail-header">
            <h3>{selectedBrand.brand} - Detailed Breakdown</h3>
            <button onClick={() => setSelectedBrand(null)}>×</button>
          </div>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-value">{selectedBrand.petCount}</span>
              <span className="detail-label">Pets in sample</span>
              <span className="detail-help">Dogs eating this food in our data</span>
            </div>
            <div className="detail-item highlight">
              <span className="detail-value">{Math.round(selectedBrand.giIssueRate)}%</span>
              <span className="detail-label">GI issue rate</span>
              <span className="detail-help">% of vet visits for digestive problems</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">{selectedBrand.giIssueCount}</span>
              <span className="detail-label">Total GI cases</span>
              <span className="detail-help">Number of digestive-related vet visits</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">£{Math.round(selectedBrand.avgClaimCost).toLocaleString()}</span>
              <span className="detail-label">Avg vet costs</span>
              <span className="detail-help">Lifetime vet bills per pet</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">{selectedBrand.totalClaims}</span>
              <span className="detail-label">Total vet visits</span>
              <span className="detail-help">All vet visits (not just GI)</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">{Math.round(selectedBrand.appetiteIssueRate)}%</span>
              <span className="detail-label">Appetite issues</span>
              <span className="detail-help">Data not available</span>
            </div>
          </div>
        </section>
      )}

      {/* By Tier Summary */}
      {comparison && (
        <section className="tier-summary">
          <h3>Summary by Food Category</h3>
          <p className="tier-intro">
            Foods grouped by price/quality tier. Premium foods (fresh, human-grade ingredients) consistently show better health outcomes than budget options.
          </p>
          <div className="tier-cards">
            {['premium', 'mid-range', 'budget'].map(tier => {
              const tierBrands = comparison.brands.filter(b => b.tier === tier);
              if (tierBrands.length === 0) return null;

              const avgGI = tierBrands.reduce((s, b) => s + b.giIssueRate, 0) / tierBrands.length;
              const avgCost = tierBrands.reduce((s, b) => s + b.avgClaimCost, 0) / tierBrands.length;
              const totalPets = tierBrands.reduce((s, b) => s + b.petCount, 0);

              const tierDescriptions: Record<string, string> = {
                'premium': 'Fresh, human-grade, or high-end brands',
                'mid-range': 'Standard quality kibble and wet food',
                'budget': 'Economy and value brands'
              };

              return (
                <div key={tier} className={`tier-card ${tier}`}>
                  <h4>{tier.charAt(0).toUpperCase() + tier.slice(1)}</h4>
                  <p className="tier-description">{tierDescriptions[tier]}</p>
                  <div className="tier-stats">
                    <div className="tier-stat">
                      <span className="stat-value">{Math.round(avgGI)}%</span>
                      <span className="stat-label">avg GI rate</span>
                    </div>
                    <div className="tier-stat">
                      <span className="stat-value">£{Math.round(avgCost).toLocaleString()}</span>
                      <span className="stat-label">avg vet costs</span>
                    </div>
                    <div className="tier-stat">
                      <span className="stat-value">{totalPets}</span>
                      <span className="stat-label">pets tracked</span>
                    </div>
                  </div>
                  <div className="tier-brands">
                    <strong>Brands:</strong> {tierBrands.slice(0, 3).map(b => b.brand).join(', ')}
                    {tierBrands.length > 3 && ` +${tierBrands.length - 3} more`}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Explainer */}
      <section className="explainer">
        <h3>How This Works</h3>
        <div className="explainer-steps">
          <div className="step">
            <div className="step-number">1</div>
            <div className="step-content">
              <h4>We track what pets eat</h4>
              <p>Daily feeding logs tell us which brand each pet is on.</p>
            </div>
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <div className="step-content">
              <h4>We track health outcomes</h4>
              <p>Vet visits and insurance claims show actual health results.</p>
            </div>
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <div className="step-content">
              <h4>We connect the dots</h4>
              <p>By linking food to outcomes across thousands of pets, we see what really works.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Data Footer */}
      <footer className="data-footer">
        <p><strong>Data sources:</strong> Nutrition logs + Vet records + Insurance claims</p>
        <p className="data-note">
          No single company could show you this. It takes combining feeding data, vet visits, and insurance claims
          to reveal the true impact of food choices.
        </p>
      </footer>

      <style>{`
        .food-calculator {
          max-width: 900px;
          margin: 0 auto;
          padding: 2rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #1e293b;
        }

        .app-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .app-header h1 {
          font-size: 2rem;
          margin: 0 0 0.5rem;
          color: #FFFFFF;
          font-weight: 700;
        }

        .subtitle {
          color: #C4B5CD;
          margin: 0;
          font-weight: 500;
        }

        /* Data Fusion Section - The key value prop */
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
          gap: 1rem;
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
          min-width: 140px;
        }

        .source-name {
          font-weight: 600;
          font-size: 0.9rem;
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
          color: #86efac;
        }

        .data-result {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
          padding: 1rem 1.25rem;
          border-radius: 0.75rem;
          min-width: 180px;
        }

        .result-name {
          font-weight: 700;
          font-size: 0.95rem;
          text-align: center;
          color: #fff;
        }

        .fusion-explanation {
          text-align: center;
          font-size: 0.95rem;
          opacity: 0.9;
          margin: 0;
          max-width: 600px;
          margin: 0 auto;
          line-height: 1.5;
        }

        .fusion-explanation strong {
          color: #fbbf24;
        }

        .fusion-explanation em {
          color: #86efac;
        }

        /* Company Data Source Badges */
        .company-sources {
          display: flex;
          gap: 1rem;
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
          padding: 0.75rem 1rem;
          text-align: center;
          min-width: 180px;
        }

        .company-badge .company-name {
          display: block;
          font-weight: 600;
          font-size: 0.85rem;
          color: #fbbf24;
          margin-bottom: 0.25rem;
        }

        .company-badge .company-data {
          display: block;
          font-size: 0.7rem;
          color: #86efac;
          font-family: monospace;
          margin-bottom: 0.25rem;
        }

        .company-badge .data-fields {
          display: block;
          font-size: 0.65rem;
          color: rgba(255,255,255,0.6);
          line-height: 1.3;
        }

        .big-insight {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .insight-card {
          display: flex;
          gap: 1.5rem;
          align-items: center;
          background: #fef3c7;
          padding: 1.5rem;
          border-radius: 1rem;
          border: 2px solid #f59e0b;
        }

        .insight-number {
          font-size: 3rem;
          font-weight: 700;
          color: #d97706;
        }

        .insight-text h3 {
          margin: 0 0 0.5rem;
          color: #92400e;
        }

        .insight-text p {
          margin: 0;
          color: #78350f;
        }

        .savings-card {
          background: #dcfce7;
          border: 1px solid #86efac;
          border-radius: 0.75rem;
          padding: 1rem 1.5rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .savings-label {
          color: #166534;
        }

        .savings-amount {
          font-size: 1.5rem;
          font-weight: 700;
          color: #15803d;
        }

        .savings-note {
          color: #22c55e;
          font-size: 0.9rem;
        }

        .food-checker {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .food-checker h3 {
          margin: 0 0 1rem;
          color: #1e293b;
          font-weight: 600;
        }

        .food-input {
          width: 100%;
          padding: 1rem;
          font-size: 1.1rem;
          border: 2px solid #e2e8f0;
          border-radius: 0.5rem;
          outline: none;
        }

        .food-input:focus {
          border-color: #059669;
        }

        .your-food-result {
          margin-top: 1.5rem;
          padding: 1.5rem;
          border-radius: 0.75rem;
          border: 2px solid;
        }

        .your-food-result.premium {
          background: #f0fdf4;
          border-color: #86efac;
        }

        .your-food-result.mid-range {
          background: #fefce8;
          border-color: #fde047;
        }

        .your-food-result.budget {
          background: #fef2f2;
          border-color: #fca5a5;
        }

        .result-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }

        .result-header h4 {
          margin: 0;
        }

        .tier-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.8rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .tier-badge.premium {
          background: #dcfce7;
          color: #166534;
        }

        .tier-badge.mid-range {
          background: #fef9c3;
          color: #854d0e;
        }

        .tier-badge.budget {
          background: #fee2e2;
          color: #991b1b;
        }

        .result-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        .result-stat {
          text-align: center;
        }

        .result-stat .stat-value {
          display: block;
          font-size: 1.5rem;
          font-weight: 700;
        }

        .result-stat .stat-label {
          display: block;
          font-size: 0.8rem;
          color: #64748b;
        }

        .stat-comparison {
          display: block;
          font-size: 0.75rem;
          margin-top: 0.25rem;
          font-weight: 500;
        }

        .stat-comparison.good {
          color: #16a34a;
        }

        .stat-comparison.bad {
          color: #dc2626;
        }

        .upgrade-suggestion {
          margin-top: 1rem;
          padding: 1rem;
          background: white;
          border-radius: 0.5rem;
          font-size: 0.9rem;
        }

        .no-data {
          margin-top: 1rem;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 0.5rem;
          text-align: center;
          color: #64748b;
        }

        .brand-rankings {
          margin-bottom: 2rem;
        }

        .brand-rankings h3 {
          margin: 0 0 0.25rem;
          color: #FFFFFF;
          font-weight: 600;
        }

        .ranking-note {
          color: #C4B5CD;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .brand-table {
          background: white;
          border-radius: 0.75rem;
          border: 1px solid #e2e8f0;
          overflow: hidden;
        }

        .table-header {
          display: grid;
          grid-template-columns: 3rem 1fr 5rem 8rem 6rem 4rem;
          padding: 0.75rem 1rem;
          background: #f8fafc;
          font-weight: 600;
          font-size: 0.85rem;
          color: #64748b;
        }

        .table-row {
          display: grid;
          grid-template-columns: 3rem 1fr 5rem 8rem 6rem 4rem;
          padding: 0.75rem 1rem;
          border-top: 1px solid #f1f5f9;
          cursor: pointer;
          transition: background 0.2s;
        }

        .table-row:hover {
          background: #f8fafc;
        }

        .table-row.selected {
          background: #eff6ff;
        }

        .col-rank {
          color: #64748b;
          font-weight: 600;
        }

        .col-brand {
          font-weight: 500;
        }

        .col-tier {
          font-size: 0.75rem;
          text-transform: uppercase;
        }

        .tier-premium { color: #16a34a; }
        .tier-mid-range { color: #ca8a04; }
        .tier-budget { color: #dc2626; }

        .col-gi {
          position: relative;
        }

        .gi-bar {
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          height: 4px;
          border-radius: 2px;
          opacity: 0.3;
        }

        .gi-bar.good { background: #22c55e; }
        .gi-bar.bad { background: #ef4444; }

        .brand-detail {
          background: #eff6ff;
          border: 2px solid #3b82f6;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .detail-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }

        .detail-header h3 {
          margin: 0;
        }

        .detail-header button {
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: #64748b;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        .detail-item {
          text-align: center;
          padding: 0.75rem;
          background: white;
          border-radius: 0.5rem;
        }

        .detail-item.highlight {
          background: #dbeafe;
        }

        .detail-item .detail-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
        }

        .detail-item .detail-label {
          display: block;
          font-size: 0.75rem;
          color: #64748b;
        }

        .tier-summary {
          margin-bottom: 2rem;
        }

        .tier-summary h3 {
          margin: 0 0 1rem;
          color: #FFFFFF;
          font-weight: 600;
        }

        .tier-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        @media (max-width: 768px) {
          .tier-cards {
            grid-template-columns: 1fr;
          }
          .result-stats {
            grid-template-columns: 1fr;
          }
          .table-header, .table-row {
            grid-template-columns: 2rem 1fr 4rem 5rem;
          }
          .col-claims, .col-pets {
            display: none;
          }
        }

        .tier-card {
          padding: 1.25rem;
          border-radius: 0.75rem;
          border: 2px solid;
        }

        .tier-card.premium {
          background: #f0fdf4;
          border-color: #86efac;
        }

        .tier-card.mid-range {
          background: #fefce8;
          border-color: #fde047;
        }

        .tier-card.budget {
          background: #fef2f2;
          border-color: #fca5a5;
        }

        .tier-card h4 {
          margin: 0 0 1rem;
        }

        .tier-stats {
          display: flex;
          justify-content: space-between;
          margin-bottom: 1rem;
        }

        .tier-stat {
          text-align: center;
        }

        .tier-stat .stat-value {
          display: block;
          font-weight: 700;
        }

        .tier-stat .stat-label {
          display: block;
          font-size: 0.75rem;
          color: #64748b;
        }

        .tier-brands {
          font-size: 0.8rem;
          color: #64748b;
        }

        .explainer {
          background: #f8fafc;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .explainer h3 {
          margin: 0 0 1.5rem;
          text-align: center;
          color: #1e293b;
          font-weight: 600;
        }

        .explainer-steps {
          display: flex;
          gap: 2rem;
        }

        @media (max-width: 768px) {
          .explainer-steps {
            flex-direction: column;
          }
        }

        .step {
          flex: 1;
          display: flex;
          gap: 1rem;
        }

        .step-number {
          width: 2rem;
          height: 2rem;
          background: #059669;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          flex-shrink: 0;
        }

        .step-content h4 {
          margin: 0 0 0.25rem;
          font-size: 0.95rem;
        }

        .step-content p {
          margin: 0;
          font-size: 0.85rem;
          color: #64748b;
        }

        .data-footer {
          text-align: center;
          padding-top: 2rem;
          border-top: 1px solid #e2e8f0;
          color: #64748b;
          font-size: 0.85rem;
        }

        .data-note {
          margin-top: 0.5rem;
          font-size: 0.8rem;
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
          border-top-color: #059669;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state button {
          background: #059669;
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 0.5rem;
          cursor: pointer;
          margin-top: 1rem;
        }

        /* Clarity enhancement styles */
        .insight-explainer {
          font-size: 0.85rem;
          color: #78350f;
          margin-top: 0.5rem;
          font-style: italic;
        }

        .checker-intro {
          color: #64748b;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .stat-help {
          display: block;
          font-size: 0.65rem;
          color: #94a3b8;
          margin-top: 0.25rem;
        }

        .ranking-intro {
          color: #C4B5CD;
          font-size: 0.9rem;
          margin: 0 0 0.75rem;
        }

        .column-legend {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          font-size: 0.8rem;
          color: #94a3b8;
          padding: 0.75rem 1rem;
          background: rgba(255,255,255,0.05);
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .detail-help {
          display: block;
          font-size: 0.65rem;
          color: #94a3b8;
          margin-top: 0.25rem;
        }

        .tier-intro {
          color: #C4B5CD;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .tier-description {
          font-size: 0.8rem;
          color: #64748b;
          margin: 0 0 1rem;
        }

        /* Pet Lookup Section Styles */
        .pet-lookup-section {
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
          border: 2px solid #10b981;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .pet-lookup-section h3 {
          margin: 0 0 0.5rem;
          color: #065f46;
          font-size: 1.25rem;
        }

        .lookup-intro {
          color: #047857;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .pet-search-container {
          position: relative;
        }

        .pet-search-input {
          width: 100%;
          padding: 1rem;
          font-size: 1rem;
          border: 2px solid #10b981;
          border-radius: 0.5rem;
          outline: none;
          background: white;
        }

        .pet-search-input:focus {
          border-color: #059669;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
        }

        .searching {
          position: absolute;
          right: 1rem;
          top: 50%;
          transform: translateY(-50%);
          color: #64748b;
          font-size: 0.85rem;
        }

        .pet-results {
          margin-top: 0.5rem;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          overflow: hidden;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }

        .pet-result-item {
          padding: 0.75rem 1rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          cursor: pointer;
          border-bottom: 1px solid #f1f5f9;
          transition: background 0.2s;
        }

        .pet-result-item:last-child {
          border-bottom: none;
        }

        .pet-result-item:hover {
          background: #f0fdf4;
        }

        .pet-result-name {
          font-weight: 600;
          color: #1e293b;
        }

        .pet-result-breed {
          color: #64748b;
          font-size: 0.85rem;
        }

        .pet-result-food {
          margin-left: auto;
          font-size: 0.8rem;
          color: #059669;
        }

        .selected-pet-card {
          margin-top: 1rem;
          background: white;
          border-radius: 0.75rem;
          padding: 1.25rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .selected-pet-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 1rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid #e2e8f0;
        }

        .selected-pet-header h4 {
          margin: 0;
          font-size: 1.25rem;
          color: #1e293b;
        }

        .pet-breed {
          color: #64748b;
          font-size: 0.9rem;
        }

        .close-btn {
          background: none;
          border: none;
          font-size: 1.5rem;
          color: #94a3b8;
          cursor: pointer;
          padding: 0;
          line-height: 1;
        }

        .close-btn:hover {
          color: #64748b;
        }

        .current-food-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .current-food-box .label {
          font-size: 0.75rem;
          color: #64748b;
          text-transform: uppercase;
        }

        .current-food-box .food-name {
          font-size: 1.25rem;
          font-weight: 600;
          color: #1e293b;
          margin: 0.25rem 0;
        }

        .food-tier {
          font-size: 0.75rem;
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .food-tier.premium {
          background: #dcfce7;
          color: #166534;
        }

        .food-tier.mid-range {
          background: #fef9c3;
          color: #854d0e;
        }

        .food-tier.budget {
          background: #fee2e2;
          color: #991b1b;
        }

        .pet-stats-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin-bottom: 1rem;
        }

        .pet-stat {
          text-align: center;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .pet-stat .value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
          color: #1e293b;
        }

        .pet-stat .label {
          display: block;
          font-size: 0.75rem;
          color: #64748b;
        }

        .upgrade-recommendation {
          background: #fef3c7;
          border: 1px solid #f59e0b;
          border-radius: 0.5rem;
          padding: 1rem;
          font-size: 0.9rem;
          color: #92400e;
        }

        .already-optimal {
          background: #dcfce7;
          border: 1px solid #22c55e;
          border-radius: 0.5rem;
          padding: 1rem;
          font-size: 0.9rem;
          color: #166534;
        }
      `}</style>
    </div>
  );
}
