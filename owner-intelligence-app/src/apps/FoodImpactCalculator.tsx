/**
 * Food Impact Calculator
 *
 * Customer-facing app that helps people choose pet food based on real health outcomes.
 * Combines: nutrition_extra + vet_records_extra + waggel_claims
 *
 * JTBD: "What food is actually best for my dog? Not marketing - real outcomes."
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
import { DataStatus, EmptyDataState } from '../components/DataStatus';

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

export function FoodImpactCalculator() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<FoodComparison | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<FoodBrandStats | null>(null);
  const [currentFood, setCurrentFood] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Use pagination to fetch ALL data (not just first 1000)
      const [nutritionResult, vetResult, claimsResult] = await Promise.all([
        fetchAllRows<{ pet_id: string; food_brand: string; food_type: string; appetite_level: string }>(
          'nutrition_extra',
          'pet_id, food_brand, food_type, appetite_level'
        ),
        fetchAllRows<{ pet_id: string; condition_category: string; total_cost: number; food_brand_at_time: string }>(
          'vet_records_extra',
          'pet_id, condition_category, total_cost, food_brand_at_time'
        ),
        fetchAllRows<{ pet_id: string; settlement_amount: string; condition_category: string }>(
          'waggel_claims',
          'pet_id, settlement_amount, condition_category'
        )
      ]);

      if (nutritionResult.error) throw new Error(nutritionResult.error);
      if (vetResult.error) throw new Error(vetResult.error);
      if (claimsResult.error) throw new Error(claimsResult.error);

      const nutrition = nutritionResult.data;
      const vetRecords = vetResult.data;
      const claims = claimsResult.data;

      // Check if we have enough data
      if (nutrition.length === 0) {
        throw new Error('No nutrition data found. Run the data seed script.');
      }

      // Get unique pets per brand (most recent food)
      const petFoodMap = new Map<string, { brand: string; type: string; appetiteIssues: number; totalMeals: number }>();
      nutrition.forEach(n => {
        if (!n.pet_id || !n.food_brand) return;
        const existing = petFoodMap.get(n.pet_id);
        if (!existing) {
          petFoodMap.set(n.pet_id, {
            brand: n.food_brand,
            type: n.food_type || 'unknown',
            appetiteIssues: n.appetite_level !== 'normal' ? 1 : 0,
            totalMeals: 1
          });
        } else {
          // Update to most common brand and track appetite
          existing.totalMeals++;
          if (n.appetite_level !== 'normal') existing.appetiteIssues++;
        }
      });

      // Build GI issues by pet from vet records
      const giByPet = new Map<string, number>();
      vetRecords.forEach(v => {
        if (!v.pet_id) return;
        if (v.condition_category === 'digestive') {
          giByPet.set(v.pet_id, (giByPet.get(v.pet_id) || 0) + 1);
        }
      });

      // Also check claims for digestive issues
      claims.forEach(c => {
        if (!c.pet_id) return;
        if (c.condition_category === 'digestive' || c.condition_category === 'Digestive') {
          giByPet.set(c.pet_id, (giByPet.get(c.pet_id) || 0) + 1);
        }
      });

      // Build claims by pet
      const claimsByPet = new Map<string, { total: number; count: number }>();
      claims.forEach(c => {
        if (!c.pet_id) return;
        if (!claimsByPet.has(c.pet_id)) {
          claimsByPet.set(c.pet_id, { total: 0, count: 0 });
        }
        const pet = claimsByPet.get(c.pet_id)!;
        pet.total += parseFloat(c.settlement_amount) || 0;
        pet.count++;
      });

      // Group by brand
      const brandMap = new Map<string, {
        type: string;
        pets: string[];
        giIssues: number;
        totalClaims: number;
        totalClaimCost: number;
        appetiteIssueRate: number;
      }>();

      petFoodMap.forEach((food, petId) => {
        if (!brandMap.has(food.brand)) {
          brandMap.set(food.brand, {
            type: food.type,
            pets: [],
            giIssues: 0,
            totalClaims: 0,
            totalClaimCost: 0,
            appetiteIssueRate: 0
          });
        }
        const brand = brandMap.get(food.brand)!;
        brand.pets.push(petId);

        // Add GI issues
        const petGI = giByPet.get(petId) || 0;
        if (petGI > 0) brand.giIssues++;

        // Add claims
        const petClaims = claimsByPet.get(petId);
        if (petClaims) {
          brand.totalClaims += petClaims.count;
          brand.totalClaimCost += petClaims.total;
        }

        // Track appetite issues
        brand.appetiteIssueRate += food.appetiteIssues / food.totalMeals;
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

      // Calculate stats
      const brands: FoodBrandStats[] = [];
      brandMap.forEach((data, brand) => {
        if (data.pets.length < 2) return; // Need at least 2 pets for meaningful data

        brands.push({
          brand,
          foodType: data.type,
          petCount: data.pets.length,
          giIssueRate: (data.giIssues / data.pets.length) * 100,
          giIssueCount: data.giIssues,
          avgClaimCost: data.totalClaimCost / data.pets.length,
          totalClaims: data.totalClaims,
          appetiteIssueRate: (data.appetiteIssueRate / data.pets.length) * 100,
          tier: classifyTier(brand)
        });
      });

      // Sort by GI issue rate
      brands.sort((a, b) => a.giIssueRate - b.giIssueRate);

      const bestBrand = brands.length > 0 ? brands[0] : null;
      const worstBrand = brands.length > 0 ? brands[brands.length - 1] : null;
      const avgGIRate = brands.length > 0
        ? brands.reduce((sum, b) => sum + b.giIssueRate, 0) / brands.length
        : 0;

      const potentialSavings = bestBrand && worstBrand
        ? (worstBrand.avgClaimCost - bestBrand.avgClaimCost)
        : 0;

      setComparison({
        brands,
        bestBrand,
        worstBrand,
        avgGIRate,
        potentialSavings,
        totalPetsAnalyzed: petFoodMap.size
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  const getCurrentFoodStats = () => {
    if (!currentFood || !comparison) return null;
    return comparison.brands.find(b =>
      b.brand.toLowerCase().includes(currentFood.toLowerCase())
    );
  };

  const currentFoodStats = getCurrentFoodStats();

  if (loading) {
    return (
      <div className="app-container">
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
        requiredTables={['nutrition_extra', 'vet_records_extra', 'waggel_claims']}
      />
    );
  }

  return (
    <div className="app-container food-calculator">
      <header className="app-header">
        <h1>Food Impact Calculator</h1>
        <p className="subtitle">Real health outcomes from {comparison?.totalPetsAnalyzed.toLocaleString()} pets - see what actually works</p>
      </header>

      {/* Data Status Banner */}
      <DataStatus
        requiredTables={['nutrition_extra', 'vet_records_extra', 'waggel_claims']}
        compact={true}
      />

      {/* Key Question */}
      <section className="hero-question">
        <h2>Does pet food really affect health?</h2>
        <p>We connected feeding data with vet visits and insurance claims. Here's what the data shows.</p>
      </section>

      {/* The Big Number */}
      {comparison && comparison.bestBrand && comparison.worstBrand && (
        <section className="big-insight">
          <div className="insight-card">
            <div className="insight-number">
              {Math.round(comparison.worstBrand.giIssueRate - comparison.bestBrand.giIssueRate)}%
            </div>
            <div className="insight-text">
              <h3>Difference in digestive issues</h3>
              <p>
                Dogs on <strong>{comparison.worstBrand.brand}</strong> have a{' '}
                {Math.round(comparison.worstBrand.giIssueRate)}% digestive issue rate vs{' '}
                {Math.round(comparison.bestBrand.giIssueRate)}% for{' '}
                <strong>{comparison.bestBrand.brand}</strong>.
              </p>
            </div>
          </div>
          {comparison.potentialSavings > 0 && (
            <div className="savings-card">
              <span className="savings-label">Potential savings by switching to better food:</span>
              <span className="savings-amount">£{Math.round(comparison.potentialSavings).toLocaleString()}</span>
              <span className="savings-note">per pet in lifetime claims</span>
            </div>
          )}
        </section>
      )}

      {/* Check Your Food */}
      <section className="food-checker">
        <h3>What food does your pet eat?</h3>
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
                <span className="stat-label">digestive issue rate</span>
                <span className={`stat-comparison ${
                  currentFoodStats.giIssueRate < (comparison?.avgGIRate || 0) ? 'good' : 'bad'
                }`}>
                  {currentFoodStats.giIssueRate < (comparison?.avgGIRate || 0)
                    ? `${Math.round((comparison?.avgGIRate || 0) - currentFoodStats.giIssueRate)}% below average`
                    : `${Math.round(currentFoodStats.giIssueRate - (comparison?.avgGIRate || 0))}% above average`}
                </span>
              </div>
              <div className="result-stat">
                <span className="stat-value">£{Math.round(currentFoodStats.avgClaimCost).toLocaleString()}</span>
                <span className="stat-label">avg lifetime claims</span>
              </div>
              <div className="result-stat">
                <span className="stat-value">{currentFoodStats.petCount}</span>
                <span className="stat-label">pets in our data</span>
              </div>
            </div>

            {currentFoodStats.tier === 'budget' && comparison?.bestBrand && (
              <div className="upgrade-suggestion">
                <strong>Consider upgrading:</strong> Switching to {comparison.bestBrand.brand} could reduce
                digestive issues by {Math.round(currentFoodStats.giIssueRate - comparison.bestBrand.giIssueRate)}%
                and save ~£{Math.round(currentFoodStats.avgClaimCost - comparison.bestBrand.avgClaimCost).toLocaleString()} in claims.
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
          <p className="ranking-note">Lower digestive issue rate = better. Based on actual vet visits and claims.</p>

          <div className="brand-table">
            <div className="table-header">
              <span className="col-rank">#</span>
              <span className="col-brand">Brand</span>
              <span className="col-tier">Tier</span>
              <span className="col-gi">GI Issue Rate</span>
              <span className="col-claims">Avg Claims</span>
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
            <h3>{selectedBrand.brand}</h3>
            <button onClick={() => setSelectedBrand(null)}>×</button>
          </div>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-value">{selectedBrand.petCount}</span>
              <span className="detail-label">Pets tracked</span>
            </div>
            <div className="detail-item highlight">
              <span className="detail-value">{Math.round(selectedBrand.giIssueRate)}%</span>
              <span className="detail-label">Digestive issue rate</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">{selectedBrand.giIssueCount}</span>
              <span className="detail-label">GI cases</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">£{Math.round(selectedBrand.avgClaimCost).toLocaleString()}</span>
              <span className="detail-label">Avg lifetime claims</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">{selectedBrand.totalClaims}</span>
              <span className="detail-label">Total claims filed</span>
            </div>
            <div className="detail-item">
              <span className="detail-value">{Math.round(selectedBrand.appetiteIssueRate)}%</span>
              <span className="detail-label">Appetite issues</span>
            </div>
          </div>
        </section>
      )}

      {/* By Tier Summary */}
      {comparison && (
        <section className="tier-summary">
          <h3>Summary by Food Tier</h3>
          <div className="tier-cards">
            {['premium', 'mid-range', 'budget'].map(tier => {
              const tierBrands = comparison.brands.filter(b => b.tier === tier);
              if (tierBrands.length === 0) return null;

              const avgGI = tierBrands.reduce((s, b) => s + b.giIssueRate, 0) / tierBrands.length;
              const avgCost = tierBrands.reduce((s, b) => s + b.avgClaimCost, 0) / tierBrands.length;
              const totalPets = tierBrands.reduce((s, b) => s + b.petCount, 0);

              return (
                <div key={tier} className={`tier-card ${tier}`}>
                  <h4>{tier.charAt(0).toUpperCase() + tier.slice(1)}</h4>
                  <div className="tier-stats">
                    <div className="tier-stat">
                      <span className="stat-value">{Math.round(avgGI)}%</span>
                      <span className="stat-label">avg GI rate</span>
                    </div>
                    <div className="tier-stat">
                      <span className="stat-value">£{Math.round(avgCost).toLocaleString()}</span>
                      <span className="stat-label">avg claims</span>
                    </div>
                    <div className="tier-stat">
                      <span className="stat-value">{totalPets}</span>
                      <span className="stat-label">pets</span>
                    </div>
                  </div>
                  <div className="tier-brands">
                    {tierBrands.slice(0, 3).map(b => b.brand).join(', ')}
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
        }

        .subtitle {
          color: #64748b;
          margin: 0;
        }

        .hero-question {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          color: white;
          padding: 2rem;
          border-radius: 1rem;
          text-align: center;
          margin-bottom: 2rem;
        }

        .hero-question h2 {
          margin: 0 0 0.5rem;
        }

        .hero-question p {
          margin: 0;
          opacity: 0.9;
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
        }

        .ranking-note {
          color: #64748b;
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
      `}</style>
    </div>
  );
}
