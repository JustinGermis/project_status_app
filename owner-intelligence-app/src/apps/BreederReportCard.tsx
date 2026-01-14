/**
 * Breeder Report Card
 *
 * Customer-facing app that helps people choose where to get their pet.
 * Combines: breeder_lineage_extra + waggel_claims
 *
 * JTBD: "Is this breeder/rescue reputable? What will my pet's health look like?"
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
import { BackToApps } from '../components/AppHeader';
// DataStatus and EmptyDataState imported for future use
// import { DataStatus, EmptyDataState } from '../components/DataStatus';

interface LineageRecord {
  pet_id: string;
  source_type: string;
  source_name: string;
  source_rating: number | null;
  known_hereditary_conditions: string[] | null;
  genetic_testing_done: boolean;
}

interface SourceStats {
  sourceType: string;
  sourceName: string;
  sourceRating: number | null;
  petCount: number;
  avgClaimCost: number;
  totalClaims: number;
  claimsPerPet: number;
  hereditaryConditionRate: number;
  topConditions: { condition: string; count: number }[];
  geneticTestingRate: number;
}

interface SourceComparison {
  byType: {
    type: string;
    petCount: number;
    avgClaimCost: number;
    avgClaimsPerPet: number;
    hereditaryRate: number;
  }[];
  topSources: SourceStats[];
  worstSources: SourceStats[];
  rescueVsBreeder: {
    rescueAvgCost: number;
    breederAvgCost: number;
    rescuePets: number;
    breederPets: number;
    savingsWithRescue: number;
  };
}

export function BreederReportCard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<SourceComparison | null>(null);
  const [selectedSource, setSelectedSource] = useState<SourceStats | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [allSources, setAllSources] = useState<SourceStats[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      // Use pagination to fetch ALL data
      // Use vet_records_extra instead of waggel_claims (they share pet_ids with breeder_lineage_extra)
      const [lineageResult, vetResult] = await Promise.all([
        fetchAllRows<LineageRecord>(
          'breeder_lineage_extra',
          'pet_id, source_type, source_name, source_rating, known_hereditary_conditions, genetic_testing_done'
        ),
        fetchAllRows<{ pet_id: string; total_cost: number; condition_category: string }>(
          'vet_records_extra',
          'pet_id, total_cost, condition_category'
        )
      ]);

      if (lineageResult.error) throw new Error(lineageResult.error);
      if (vetResult.error) throw new Error(vetResult.error);

      const lineage = lineageResult.data;
      const vetRecords = vetResult.data;

      // Check for minimum data
      if (lineage.length === 0) {
        throw new Error('No breeder/lineage data found. Run the data seed script.');
      }

      // Build vet costs map by pet_id (using vet_records_extra which overlaps with breeder_lineage_extra)
      const claimsByPet = new Map<string, { total: number; count: number; conditions: string[] }>();
      vetRecords.forEach(v => {
        if (!v.pet_id) return;
        if (!claimsByPet.has(v.pet_id)) {
          claimsByPet.set(v.pet_id, { total: 0, count: 0, conditions: [] });
        }
        const pet = claimsByPet.get(v.pet_id)!;
        pet.total += v.total_cost || 0;
        pet.count += 1;
        if (v.condition_category) pet.conditions.push(v.condition_category);
      });

      // Group by source
      const sourceMap = new Map<string, {
        type: string;
        name: string;
        rating: number | null;
        pets: string[];
        hereditaryCount: number;
        geneticTestingCount: number;
      }>();

      lineage.forEach(l => {
        const key = `${l.source_type}:${l.source_name}`;
        if (!sourceMap.has(key)) {
          sourceMap.set(key, {
            type: l.source_type,
            name: l.source_name || 'Unknown',
            rating: l.source_rating,
            pets: [],
            hereditaryCount: 0,
            geneticTestingCount: 0
          });
        }
        const source = sourceMap.get(key)!;
        source.pets.push(l.pet_id);
        if (l.known_hereditary_conditions && l.known_hereditary_conditions.length > 0) source.hereditaryCount++;
        if (l.genetic_testing_done) source.geneticTestingCount++;
      });

      // Calculate stats for each source
      const sourceStats: SourceStats[] = [];
      sourceMap.forEach((source, _key) => {
        let totalCost = 0;
        let totalClaims = 0;
        const conditionCounts = new Map<string, number>();

        source.pets.forEach(petId => {
          const petClaims = claimsByPet.get(petId);
          if (petClaims) {
            totalCost += petClaims.total;
            totalClaims += petClaims.count;
            petClaims.conditions.forEach(c => {
              conditionCounts.set(c, (conditionCounts.get(c) || 0) + 1);
            });
          }
        });

        const topConditions = Array.from(conditionCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([condition, count]) => ({ condition, count }));

        sourceStats.push({
          sourceType: source.type,
          sourceName: source.name,
          sourceRating: source.rating,
          petCount: source.pets.length,
          avgClaimCost: source.pets.length > 0 ? totalCost / source.pets.length : 0,
          totalClaims,
          claimsPerPet: source.pets.length > 0 ? totalClaims / source.pets.length : 0,
          hereditaryConditionRate: source.pets.length > 0 ? (source.hereditaryCount / source.pets.length) * 100 : 0,
          topConditions,
          geneticTestingRate: source.pets.length > 0 ? (source.geneticTestingCount / source.pets.length) * 100 : 0
        });
      });

      setAllSources(sourceStats);

      // Group by type
      const typeMap = new Map<string, { pets: number; cost: number; claims: number; hereditary: number }>();
      sourceStats.forEach(s => {
        if (!typeMap.has(s.sourceType)) {
          typeMap.set(s.sourceType, { pets: 0, cost: 0, claims: 0, hereditary: 0 });
        }
        const t = typeMap.get(s.sourceType)!;
        t.pets += s.petCount;
        t.cost += s.avgClaimCost * s.petCount;
        t.claims += s.totalClaims;
        t.hereditary += (s.hereditaryConditionRate / 100) * s.petCount;
      });

      const byType = Array.from(typeMap.entries()).map(([type, data]) => ({
        type,
        petCount: data.pets,
        avgClaimCost: data.pets > 0 ? data.cost / data.pets : 0,
        avgClaimsPerPet: data.pets > 0 ? data.claims / data.pets : 0,
        hereditaryRate: data.pets > 0 ? (data.hereditary / data.pets) * 100 : 0
      })).sort((a, b) => a.avgClaimCost - b.avgClaimCost);

      // Get top and worst sources (with enough pets)
      const significantSources = sourceStats.filter(s => s.petCount >= 3);
      const topSources = [...significantSources]
        .sort((a, b) => a.avgClaimCost - b.avgClaimCost)
        .slice(0, 5);
      const worstSources = [...significantSources]
        .sort((a, b) => b.avgClaimCost - a.avgClaimCost)
        .slice(0, 5);

      // Rescue vs breeder comparison
      const rescueData = byType.find(t => t.type === 'rescue');
      const breederData = byType.find(t => t.type === 'breeder');

      setComparison({
        byType,
        topSources,
        worstSources,
        rescueVsBreeder: {
          rescueAvgCost: rescueData?.avgClaimCost || 0,
          breederAvgCost: breederData?.avgClaimCost || 0,
          rescuePets: rescueData?.petCount || 0,
          breederPets: breederData?.petCount || 0,
          savingsWithRescue: (breederData?.avgClaimCost || 0) - (rescueData?.avgClaimCost || 0)
        }
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  const filteredSources = allSources.filter(s =>
    s.sourceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.sourceType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="loading">
          <div className="spinner"></div>
          <p>Analyzing breeder and rescue outcomes...</p>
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
    <div className="app-container breeder-report">
      <BackToApps />
      <header className="app-header">
        <h1>Breeder & Rescue Report Card</h1>
        <p className="subtitle">Compare health outcomes before you choose where to get your pet</p>
      </header>

      {/* Data Fusion Explainer - THE KEY VALUE PROP */}
      <section className="data-fusion">
        <div className="fusion-equation">
          <div className="data-source">
            <span className="source-name">Breeder/Rescue Records</span>
            <span className="source-detail">Source & lineage data</span>
          </div>
          <div className="fusion-plus">+</div>
          <div className="data-source">
            <span className="source-name">Lifetime Vet Records</span>
            <span className="source-detail">{allSources.reduce((s, a) => s + a.petCount, 0).toLocaleString()} pets tracked</span>
          </div>
          <div className="fusion-equals">=</div>
          <div className="data-result">
            <span className="result-name">Which Sources Have Healthier Pets</span>
          </div>
        </div>
        <p className="fusion-explanation">
          <strong>Previously impossible:</strong> Breeders don't see long-term health outcomes. Vets don't know where pets came from.
          By linking these records, we can finally answer: <em>which breeders and rescues produce the healthiest pets?</em>
        </p>

        {/* Company Data Sources */}
        <div className="company-sources">
          <div className="company-badge">
            <span className="company-name">Breeder Registry</span>
            <span className="company-data">breeder_lineage_extra</span>
            <span className="data-fields">source_type, source_name, hereditary_conditions, genetic_testing</span>
          </div>
          <div className="company-badge">
            <span className="company-name">Waggel / Joii</span>
            <span className="company-data">vet_records_extra</span>
            <span className="data-fields">total_cost, condition_category, visit_type</span>
          </div>
        </div>
      </section>

      {/* Source Type Comparison */}
      {comparison && (
        <section className="type-comparison">
          <h3>Health Outcomes by Source Type</h3>
          <p className="section-intro">
            Average vet costs and health issues for pets from different source types. Lower costs and hereditary rates indicate healthier pets.
          </p>
          <div className="comparison-cards">
            {comparison.byType.map(type => (
              <div key={type.type} className={`type-card ${type.type}`}>
                <div className="type-header">
                  <h4>{type.type.replace('_', ' ')}</h4>
                </div>
                <div className="type-stats">
                  <div className="stat">
                    <span className="stat-value">{type.petCount}</span>
                    <span className="stat-label">pets in data</span>
                  </div>
                  <div className="stat highlight">
                    <span className="stat-value">£{Math.round(type.avgClaimCost).toLocaleString()}</span>
                    <span className="stat-label">avg lifetime vet costs</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{type.avgClaimsPerPet.toFixed(1)}</span>
                    <span className="stat-label">vet visits per pet</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{Math.round(type.hereditaryRate)}%</span>
                    <span className="stat-label">with hereditary issues</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="comparison-note">
            <strong>Key metrics:</strong> "Lifetime vet costs" = total insurance claims per pet. "Hereditary issues" = % of pets with genetic/inherited conditions.
          </p>
        </section>
      )}

      {/* Rescue vs Breeder Highlight */}
      {comparison && comparison.rescueVsBreeder.rescuePets > 0 && comparison.rescueVsBreeder.breederPets > 0 && (
        <section className="rescue-highlight">
          <div className="highlight-content">
            <div className="highlight-text">
              <h3>Key Finding: Rescue vs Breeder Health Costs</h3>
              <p>
                Based on {comparison.rescueVsBreeder.rescuePets.toLocaleString()} rescue pets vs {comparison.rescueVsBreeder.breederPets.toLocaleString()} from breeders,
                rescues average <strong>£{Math.round(comparison.rescueVsBreeder.rescueAvgCost).toLocaleString()}</strong> in
                lifetime vet costs vs <strong>£{Math.round(comparison.rescueVsBreeder.breederAvgCost).toLocaleString()}</strong> from breeders.
                {comparison.rescueVsBreeder.savingsWithRescue > 0 && (
                  <span className="savings"> That's £{Math.round(Math.abs(comparison.rescueVsBreeder.savingsWithRescue)).toLocaleString()} less on average.</span>
                )}
              </p>
              <p className="highlight-note">
                Note: This compares averages. Individual results vary significantly based on the specific source and pet.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Search Sources */}
      <section className="source-search">
        <h3>Look Up a Specific Source</h3>
        <p className="search-intro">Search for a specific breeder, rescue, or shelter to see their health outcome track record.</p>
        <input
          type="text"
          placeholder="Search breeders, rescues, or shelters..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="search-input"
        />

        {searchTerm && (
          <div className="search-results">
            {filteredSources.length === 0 ? (
              <p className="no-results">No sources found matching "{searchTerm}"</p>
            ) : (
              <div className="results-list">
                {filteredSources.slice(0, 10).map((source, i) => (
                  <div
                    key={i}
                    className="source-result"
                    onClick={() => setSelectedSource(source)}
                  >
                    <div className="result-main">
                      <span className="result-name">{source.sourceName}</span>
                      <span className="result-type">{source.sourceType}</span>
                    </div>
                    <div className="result-stats">
                      <span className="result-pets">{source.petCount} pets</span>
                      <span className="result-cost">£{Math.round(source.avgClaimCost).toLocaleString()} avg claims</span>
                      {source.sourceRating && (
                        <span className="result-rating">★ {source.sourceRating.toFixed(1)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Selected Source Detail */}
      {selectedSource && (
        <section className="source-detail">
          <div className="detail-header">
            <h3>{selectedSource.sourceName} - Health Report</h3>
            <button className="close-btn" onClick={() => setSelectedSource(null)}>×</button>
          </div>
          <div className="detail-content">
            <div className="detail-row">
              <span className="detail-label">Source Type</span>
              <span className="detail-value">{selectedSource.sourceType}</span>
              <span className="detail-help">Breeder, rescue, shelter, etc.</span>
            </div>
            {selectedSource.sourceRating && (
              <div className="detail-row">
                <span className="detail-label">Customer Rating</span>
                <span className="detail-value">{selectedSource.sourceRating.toFixed(1)} / 5</span>
                <span className="detail-help">From pet owner reviews</span>
              </div>
            )}
            <div className="detail-row">
              <span className="detail-label">Sample Size</span>
              <span className="detail-value">{selectedSource.petCount} pets</span>
              <span className="detail-help">Larger samples = more reliable data</span>
            </div>
            <div className="detail-row highlight">
              <span className="detail-label">Avg Lifetime Vet Costs</span>
              <span className="detail-value">£{Math.round(selectedSource.avgClaimCost).toLocaleString()}</span>
              <span className="detail-help">Total insurance claims per pet</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Vet Visits per Pet</span>
              <span className="detail-value">{selectedSource.claimsPerPet.toFixed(1)}</span>
              <span className="detail-help">Average number of treatments</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Hereditary Issues</span>
              <span className={`detail-value ${selectedSource.hereditaryConditionRate > 20 ? 'warning' : ''}`}>
                {Math.round(selectedSource.hereditaryConditionRate)}%
              </span>
              <span className="detail-help">% with genetic/inherited conditions</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Genetic Testing</span>
              <span className="detail-value">{Math.round(selectedSource.geneticTestingRate)}%</span>
              <span className="detail-help">% of pets tested before sale</span>
            </div>
            {selectedSource.topConditions.length > 0 && (
              <div className="detail-conditions">
                <span className="detail-label">Most Common Health Issues</span>
                <ul>
                  {selectedSource.topConditions.map((c, i) => (
                    <li key={i}>{c.condition} ({c.count} cases)</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Top Sources */}
      {comparison && (
        <section className="rankings">
          <p className="rankings-intro">
            Sources ranked by average lifetime vet costs per pet. Only sources with 3+ pets are included for statistical reliability. Click any row for full details.
          </p>
          <div className="ranking-section">
            <h3>Healthiest Outcomes (Lowest Vet Costs)</h3>
            <p className="ranking-note">Pets from these sources have the fewest health issues</p>
            <div className="ranking-list">
              {comparison.topSources.map((source, i) => (
                <div key={i} className="ranking-item good" onClick={() => setSelectedSource(source)}>
                  <span className="rank">#{i + 1}</span>
                  <div className="ranking-info">
                    <span className="ranking-name">{source.sourceName}</span>
                    <span className="ranking-type">{source.sourceType} • {source.petCount} pets tracked</span>
                  </div>
                  <div className="ranking-cost">
                    <span className="cost-value">£{Math.round(source.avgClaimCost).toLocaleString()}</span>
                    <span className="cost-label">avg lifetime costs</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="ranking-section">
            <h3>Most Health Issues (Highest Vet Costs)</h3>
            <p className="ranking-note">Pets from these sources tend to have more health problems</p>
            <div className="ranking-list">
              {comparison.worstSources.map((source, i) => (
                <div key={i} className="ranking-item warning" onClick={() => setSelectedSource(source)}>
                  <span className="rank">#{i + 1}</span>
                  <div className="ranking-info">
                    <span className="ranking-name">{source.sourceName}</span>
                    <span className="ranking-type">{source.sourceType} • {source.petCount} pets tracked</span>
                  </div>
                  <div className="ranking-cost">
                    <span className="cost-value">£{Math.round(source.avgClaimCost).toLocaleString()}</span>
                    <span className="cost-label">avg lifetime costs</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* What This Means */}
      <section className="explainer">
        <h3>How to Use This</h3>
        <div className="explainer-grid">
          <div className="explainer-item">
            <div className="explainer-number">1</div>
            <h4>Research Before You Choose</h4>
            <p>Search for specific breeders or rescues to see their track record before committing.</p>
          </div>
          <div className="explainer-item">
            <div className="explainer-number">2</div>
            <h4>Understand Real Costs</h4>
            <p>The purchase price is just the start. Health outcomes vary significantly by source.</p>
          </div>
          <div className="explainer-item">
            <div className="explainer-number">3</div>
            <h4>Check Genetic Testing</h4>
            <p>Sources with high genetic testing rates tend to have fewer hereditary health issues.</p>
          </div>
        </div>
      </section>

      {/* Data Source */}
      <footer className="data-footer">
        <p>
          <strong>Data sources:</strong> Breeder lineage records + Insurance claims data
        </p>
        <p className="data-note">
          This analysis combines pet origin data with actual health insurance claims to show real-world outcomes.
          More data = better insights.
        </p>
      </footer>

      <style>{`
        .breeder-report {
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
          gap: 1rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
        }

        .data-source {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: rgba(59, 130, 246, 0.3);
          border: 1px solid rgba(147, 197, 253, 0.4);
          padding: 1rem 1.25rem;
          border-radius: 0.75rem;
          min-width: 140px;
        }

        .source-name {
          font-weight: 700;
          font-size: 0.9rem;
          text-align: center;
          color: #fff;
          text-shadow: 0 1px 2px rgba(0,0,0,0.3);
        }

        .source-detail {
          font-size: 0.75rem;
          color: #93c5fd;
          margin-top: 0.25rem;
        }

        .fusion-plus, .fusion-equals {
          font-size: 1.5rem;
          font-weight: 700;
          color: #93c5fd;
        }

        .data-result {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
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
          color: #93c5fd;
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
          color: #93c5fd;
          font-family: monospace;
          margin-bottom: 0.25rem;
        }

        .company-badge .data-fields {
          display: block;
          font-size: 0.65rem;
          color: rgba(255,255,255,0.6);
          line-height: 1.3;
        }

        .hero-question h2 {
          margin: 0 0 0.5rem;
          font-size: 1.5rem;
        }

        .hero-question p {
          margin: 0;
          opacity: 0.9;
        }

        .type-comparison {
          margin-bottom: 2rem;
        }

        .type-comparison h3 {
          margin: 0 0 1rem;
          color: #FFFFFF;
          font-weight: 600;
        }

        .comparison-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 1rem;
        }

        .type-card {
          background: white;
          border-radius: 0.75rem;
          padding: 1.25rem;
          border: 1px solid #e2e8f0;
        }

        .type-card.rescue { border-left: 4px solid #10b981; }
        .type-card.breeder { border-left: 4px solid #3b82f6; }
        .type-card.pet_shop { border-left: 4px solid #f59e0b; }
        .type-card.private { border-left: 4px solid #8b5cf6; }
        .type-card.shelter { border-left: 4px solid #06b6d4; }

        .type-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }

        .type-icon {
          font-size: 1.5rem;
        }

        .type-header h4 {
          margin: 0;
          text-transform: capitalize;
          font-size: 1rem;
        }

        .type-stats {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .stat {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .stat.highlight {
          background: #f0f9ff;
          padding: 0.5rem;
          border-radius: 0.5rem;
          margin: 0.25rem 0;
        }

        .stat-value {
          font-weight: 600;
          color: #0f172a;
        }

        .stat-label {
          font-size: 0.8rem;
          color: #64748b;
        }

        .rescue-highlight {
          background: #f0fdf4;
          border: 1px solid #86efac;
          border-radius: 0.75rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .highlight-content {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
        }

        .highlight-icon {
          font-size: 2rem;
        }

        .highlight-text h3 {
          margin: 0 0 0.5rem;
          color: #166534;
        }

        .highlight-text p {
          margin: 0;
          color: #15803d;
        }

        .savings {
          font-weight: 600;
        }

        .source-search {
          margin-bottom: 2rem;
        }

        .source-search h3 {
          margin: 0 0 1rem;
          color: #FFFFFF;
          font-weight: 600;
        }

        .search-input {
          width: 100%;
          padding: 1rem;
          font-size: 1rem;
          border: 2px solid #e2e8f0;
          border-radius: 0.5rem;
          outline: none;
          transition: border-color 0.2s;
        }

        .search-input:focus {
          border-color: #3b82f6;
        }

        .search-results {
          margin-top: 1rem;
        }

        .no-results {
          color: #64748b;
          text-align: center;
          padding: 1rem;
        }

        .results-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .source-result {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .source-result:hover {
          border-color: #3b82f6;
          background: #f8fafc;
        }

        .result-main {
          display: flex;
          flex-direction: column;
        }

        .result-name {
          font-weight: 600;
        }

        .result-type {
          font-size: 0.85rem;
          color: #64748b;
          text-transform: capitalize;
        }

        .result-stats {
          display: flex;
          gap: 1rem;
          font-size: 0.85rem;
          color: #64748b;
        }

        .result-rating {
          color: #f59e0b;
        }

        .source-detail {
          background: white;
          border: 2px solid #3b82f6;
          border-radius: 0.75rem;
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

        .close-btn {
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: #64748b;
        }

        .detail-content {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .detail-row {
          display: flex;
          justify-content: space-between;
          padding: 0.5rem 0;
          border-bottom: 1px solid #f1f5f9;
        }

        .detail-row.highlight {
          background: #fef3c7;
          padding: 0.75rem;
          border-radius: 0.5rem;
          border: none;
        }

        .detail-label {
          color: #64748b;
        }

        .detail-value {
          font-weight: 600;
        }

        .detail-value.warning {
          color: #dc2626;
        }

        .detail-conditions {
          margin-top: 0.5rem;
        }

        .detail-conditions ul {
          margin: 0.5rem 0 0;
          padding-left: 1.5rem;
        }

        .rankings {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2rem;
          margin-bottom: 2rem;
        }

        @media (max-width: 768px) {
          .rankings {
            grid-template-columns: 1fr;
          }
        }

        .ranking-section h3 {
          margin: 0 0 0.25rem;
          color: #FFFFFF;
          font-weight: 600;
        }

        .ranking-note {
          color: #C4B5CD;
          font-size: 0.85rem;
          margin: 0 0 1rem;
        }

        .ranking-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .ranking-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background: white;
          border-radius: 0.5rem;
          border: 1px solid #e2e8f0;
          cursor: pointer;
          transition: all 0.2s;
        }

        .ranking-item:hover {
          transform: translateX(4px);
        }

        .ranking-item.good {
          border-left: 3px solid #10b981;
        }

        .ranking-item.warning {
          border-left: 3px solid #f59e0b;
        }

        .rank {
          font-weight: 700;
          color: #64748b;
          width: 2rem;
        }

        .ranking-info {
          flex: 1;
        }

        .ranking-name {
          display: block;
          font-weight: 600;
        }

        .ranking-type {
          font-size: 0.8rem;
          color: #64748b;
        }

        .ranking-cost {
          text-align: right;
        }

        .cost-value {
          display: block;
          font-weight: 600;
          color: #0f172a;
        }

        .cost-label {
          font-size: 0.75rem;
          color: #64748b;
        }

        .explainer {
          background: #f8fafc;
          border-radius: 0.75rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .explainer h3 {
          margin: 0 0 1rem;
          text-align: center;
        }

        .explainer-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
        }

        @media (max-width: 768px) {
          .explainer-grid {
            grid-template-columns: 1fr;
          }
        }

        .explainer-item {
          text-align: center;
        }

        .explainer-number {
          width: 2.5rem;
          height: 2.5rem;
          border-radius: 50%;
          background: #059669;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 1.25rem;
          margin: 0 auto 0.75rem;
        }

        .explainer-item h4 {
          margin: 0 0 0.5rem;
          font-size: 1rem;
        }

        .explainer-item p {
          margin: 0;
          font-size: 0.9rem;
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

        .loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 50vh;
        }

        .spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #e2e8f0;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state {
          text-align: center;
          padding: 4rem 2rem;
        }

        .error-state button {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 0.5rem;
          cursor: pointer;
          margin-top: 1rem;
        }

        /* Clarity enhancement styles */
        .section-intro {
          color: #C4B5CD;
          font-size: 0.9rem;
          margin: 0 0 1rem;
          line-height: 1.4;
        }

        .comparison-note {
          color: #64748b;
          font-size: 0.85rem;
          margin: 1rem 0 0;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 0.5rem;
        }

        .highlight-note {
          font-size: 0.85rem;
          color: #15803d;
          margin-top: 0.75rem;
          font-style: italic;
        }

        .search-intro {
          color: #C4B5CD;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .detail-help {
          display: block;
          font-size: 0.7rem;
          color: #94a3b8;
          margin-top: 0.25rem;
        }

        .detail-row {
          display: flex;
          flex-direction: column;
          padding: 0.5rem 0;
          border-bottom: 1px solid #f1f5f9;
        }

        .detail-row .detail-value {
          margin-top: 0.25rem;
        }

        .rankings-intro {
          color: #C4B5CD;
          font-size: 0.9rem;
          margin: 0 0 1.5rem;
          line-height: 1.4;
        }
      `}</style>
    </div>
  );
}
