/**
 * Example React component demonstrating statistical methods
 * for pet data analytics dashboard
 */

import { useState, useEffect } from 'react';
import {
  pearsonCorrelation,
  spearmanCorrelation,
  compositeScore,
  kMeans,
  cohensD,
  oddsRatio,
  relativeRisk,
  minMaxNormalize,
  type Signal
} from '../src/utils/statistics';

interface PetData {
  id: string;
  name: string;
  breed: string;
  age: number;
  activityMinutes: number;
  weight: number;
  claimCount: number;
  breedRiskScore: number;
}

export function StatisticsExample() {
  const [pets, setPets] = useState<PetData[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);

  // Sample data
  useEffect(() => {
    const samplePets: PetData[] = [
      { id: '1', name: 'Max', breed: 'Labrador', age: 5, activityMinutes: 60, weight: 30, claimCount: 1, breedRiskScore: 2 },
      { id: '2', name: 'Bella', breed: 'French Bulldog', age: 3, activityMinutes: 30, weight: 12, claimCount: 0, breedRiskScore: 4 },
      { id: '3', name: 'Charlie', breed: 'Mixed', age: 7, activityMinutes: 45, weight: 25, claimCount: 3, breedRiskScore: 2 },
      { id: '4', name: 'Luna', breed: 'Golden Retriever', age: 4, activityMinutes: 75, weight: 28, claimCount: 0, breedRiskScore: 3 },
      { id: '5', name: 'Cooper', breed: 'Beagle', age: 8, activityMinutes: 40, weight: 15, claimCount: 2, breedRiskScore: 2 },
      { id: '6', name: 'Daisy', breed: 'Labrador', age: 2, activityMinutes: 90, weight: 27, claimCount: 0, breedRiskScore: 2 },
      { id: '7', name: 'Rocky', breed: 'German Shepherd', age: 6, activityMinutes: 55, weight: 35, claimCount: 1, breedRiskScore: 3 },
      { id: '8', name: 'Molly', breed: 'Poodle', age: 9, activityMinutes: 35, weight: 8, claimCount: 4, breedRiskScore: 3 },
    ];
    setPets(samplePets);
  }, []);

  // Run analysis when pets data is loaded
  useEffect(() => {
    if (pets.length === 0) return;

    const results = runAnalysis(pets);
    setAnalysis(results);
  }, [pets]);

  function runAnalysis(petData: PetData[]) {
    // 1. CORRELATION ANALYSIS
    const activityLevels = petData.map(p => p.activityMinutes);
    const claimCounts = petData.map(p => p.claimCount);
    const ages = petData.map(p => p.age);

    // Does activity correlate with claims? (expect negative)
    const activityClaimCorr = pearsonCorrelation(activityLevels, claimCounts);

    // Does age correlate with claims? (expect positive, use Spearman)
    const ageClaimCorr = spearmanCorrelation(ages, claimCounts);

    // 2. RISK SCORING
    const riskScores = petData.map(pet => {
      const signals: Signal[] = [
        {
          name: 'age',
          value: pet.age,
          min: 0,
          max: 15,
          weight: 0.25,
          invert: false // older = higher risk
        },
        {
          name: 'breedRisk',
          value: pet.breedRiskScore,
          min: 1,
          max: 5,
          weight: 0.30,
          invert: false
        },
        {
          name: 'activity',
          value: pet.activityMinutes,
          min: 0,
          max: 120,
          weight: 0.20,
          invert: true // high activity = low risk
        },
        {
          name: 'claimHistory',
          value: pet.claimCount,
          min: 0,
          max: 5,
          weight: 0.25,
          invert: false
        }
      ];

      const score = compositeScore(signals, 'minmax');
      let tier: 'low' | 'medium' | 'high' = 'low';
      if (score >= 70) tier = 'high';
      else if (score >= 40) tier = 'medium';

      return {
        petId: pet.id,
        petName: pet.name,
        score: parseFloat(score.toFixed(1)),
        tier
      };
    });

    // 3. CLUSTERING (Owner segments based on pet characteristics)
    const features = petData.map(pet => [
      pet.age / 15, // Normalize age
      pet.activityMinutes / 120, // Normalize activity
      pet.claimCount / 5, // Normalize claims
      pet.breedRiskScore / 5 // Normalize breed risk
    ]);

    const clustering = kMeans(features, 3);
    const segments = petData.map((pet, i) => ({
      ...pet,
      segment: clustering.assignments[i]
    }));

    // Count pets per segment
    const segmentCounts = clustering.clusters.map((cluster, i) => ({
      segment: i,
      count: cluster.length,
      avgActivity: cluster.reduce((sum, idx) => sum + petData[idx].activityMinutes, 0) / cluster.length,
      avgClaims: cluster.reduce((sum, idx) => sum + petData[idx].claimCount, 0) / cluster.length
    }));

    // 4. EFFECT SIZE (Compare young vs old dogs)
    const youngDogs = petData.filter(p => p.age < 5);
    const oldDogs = petData.filter(p => p.age >= 5);

    const ageEffect = youngDogs.length > 0 && oldDogs.length > 0
      ? cohensD(
          youngDogs.map(p => p.activityMinutes),
          oldDogs.map(p => p.activityMinutes)
        )
      : null;

    // 5. ODDS RATIO (Does low activity predict claims?)
    // Create 2x2 contingency table
    let lowActivityWithClaim = 0;
    let lowActivityNoClaim = 0;
    let normalActivityWithClaim = 0;
    let normalActivityNoClaim = 0;

    petData.forEach(pet => {
      const isLowActivity = pet.activityMinutes < 45;
      const hasClaim = pet.claimCount > 0;

      if (isLowActivity && hasClaim) lowActivityWithClaim++;
      else if (isLowActivity && !hasClaim) lowActivityNoClaim++;
      else if (!isLowActivity && hasClaim) normalActivityWithClaim++;
      else normalActivityNoClaim++;
    });

    const activityClaimOR = lowActivityNoClaim > 0 && normalActivityNoClaim > 0
      ? oddsRatio(
          lowActivityWithClaim,
          lowActivityNoClaim,
          normalActivityWithClaim,
          normalActivityNoClaim
        )
      : null;

    // 6. RELATIVE RISK (Does high breed risk predict claims?)
    let highBreedWithClaim = 0;
    let highBreedNoClaim = 0;
    let lowBreedWithClaim = 0;
    let lowBreedNoClaim = 0;

    petData.forEach(pet => {
      const isHighRisk = pet.breedRiskScore >= 3;
      const hasClaim = pet.claimCount > 0;

      if (isHighRisk && hasClaim) highBreedWithClaim++;
      else if (isHighRisk && !hasClaim) highBreedNoClaim++;
      else if (!isHighRisk && hasClaim) lowBreedWithClaim++;
      else lowBreedNoClaim++;
    });

    const breedClaimRR = lowBreedNoClaim > 0 && highBreedNoClaim > 0
      ? relativeRisk(
          highBreedWithClaim,
          highBreedNoClaim,
          lowBreedWithClaim,
          lowBreedNoClaim
        )
      : null;

    return {
      correlations: {
        activityClaims: activityClaimCorr,
        ageClaims: ageClaimCorr
      },
      riskScores,
      clustering: {
        segments: segmentCounts,
        assignments: segments
      },
      effectSize: ageEffect,
      oddsRatio: activityClaimOR,
      relativeRisk: breedClaimRR
    };
  }

  if (!analysis) {
    return <div className="p-4">Loading analysis...</div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold mb-6">Pet Data Statistical Analysis</h1>

      {/* Correlation Analysis */}
      <section className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">1. Correlation Analysis</h2>

        <div className="space-y-3">
          <div className="border-l-4 border-blue-500 pl-4">
            <h3 className="font-medium">Activity vs Claims (Pearson)</h3>
            <p className="text-sm text-gray-600">
              r = {analysis.correlations.activityClaims.coefficient.toFixed(3)}, n = {analysis.correlations.activityClaims.n}
            </p>
            <p className="text-sm">
              {analysis.correlations.activityClaims.coefficient < 0
                ? '✓ Negative correlation: Higher activity = fewer claims'
                : 'Positive correlation: Higher activity = more claims'}
            </p>
          </div>

          <div className="border-l-4 border-green-500 pl-4">
            <h3 className="font-medium">Age vs Claims (Spearman)</h3>
            <p className="text-sm text-gray-600">
              ρ = {analysis.correlations.ageClaims.coefficient.toFixed(3)}, n = {analysis.correlations.ageClaims.n}
            </p>
            <p className="text-sm">
              {analysis.correlations.ageClaims.coefficient > 0
                ? '✓ Positive correlation: Older pets = more claims'
                : 'Negative correlation: Older pets = fewer claims'}
            </p>
          </div>
        </div>
      </section>

      {/* Risk Scores */}
      <section className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">2. Risk Scoring (Composite)</h2>

        <div className="space-y-2">
          {analysis.riskScores.map((score: any) => (
            <div key={score.petId} className="flex items-center justify-between p-3 border rounded">
              <span className="font-medium">{score.petName}</span>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">{score.score}/100</span>
                <span className={`px-3 py-1 rounded text-sm font-medium ${
                  score.tier === 'high' ? 'bg-red-100 text-red-700' :
                  score.tier === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-green-100 text-green-700'
                }`}>
                  {score.tier.toUpperCase()}
                </span>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 text-sm text-gray-600">
          Risk score combines: Age (25%), Breed Risk (30%), Activity (20%), Claim History (25%)
        </p>
      </section>

      {/* Clustering */}
      <section className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">3. K-Means Clustering (k=3)</h2>

        <div className="grid grid-cols-3 gap-4">
          {analysis.clustering.segments.map((seg: any) => (
            <div key={seg.segment} className="border rounded p-4">
              <h3 className="font-medium mb-2">Segment {seg.segment + 1}</h3>
              <p className="text-sm text-gray-600">Pets: {seg.count}</p>
              <p className="text-sm text-gray-600">Avg Activity: {seg.avgActivity.toFixed(1)} min</p>
              <p className="text-sm text-gray-600">Avg Claims: {seg.avgClaims.toFixed(1)}</p>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <h3 className="font-medium mb-2">Segment Assignments:</h3>
          <div className="grid grid-cols-4 gap-2">
            {analysis.clustering.assignments.map((pet: any) => (
              <div key={pet.id} className="text-sm p-2 border rounded">
                {pet.name}: <span className="font-medium">Seg {pet.segment + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Effect Size */}
      {analysis.effectSize && (
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">4. Effect Size (Cohen's d)</h2>

          <div className="border-l-4 border-purple-500 pl-4">
            <h3 className="font-medium">Young Dogs vs Old Dogs: Activity Levels</h3>
            <p className="text-sm text-gray-600 mt-2">
              Cohen's d = {analysis.effectSize.d} ({analysis.effectSize.magnitude} effect)
            </p>
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <p className="text-sm font-medium">Young Dogs (&lt;5 years)</p>
                <p className="text-sm text-gray-600">{analysis.effectSize.mean1} ± {analysis.effectSize.sd1} min/day</p>
              </div>
              <div>
                <p className="text-sm font-medium">Old Dogs (≥5 years)</p>
                <p className="text-sm text-gray-600">{analysis.effectSize.mean2} ± {analysis.effectSize.sd2} min/day</p>
              </div>
            </div>
            <p className="text-sm mt-3">
              {analysis.effectSize.magnitude === 'large' || analysis.effectSize.magnitude === 'very large'
                ? '✓ Clinically meaningful difference - age significantly affects activity'
                : '✗ Not clinically meaningful - similar activity levels'}
            </p>
          </div>
        </section>
      )}

      {/* Odds Ratio */}
      {analysis.oddsRatio && (
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">5. Odds Ratio</h2>

          <div className="border-l-4 border-orange-500 pl-4">
            <h3 className="font-medium">Does Low Activity Predict Claims?</h3>
            <p className="text-sm text-gray-600 mt-2">
              OR = {analysis.oddsRatio.or} [95% CI: {analysis.oddsRatio.ci95[0]}, {analysis.oddsRatio.ci95[1]}]
            </p>
            <p className="text-sm mt-2">
              {analysis.oddsRatio.interpretation}
            </p>
            <p className="text-sm mt-2 font-medium">
              {analysis.oddsRatio.significant
                ? '✓ Statistically significant (CI does not include 1.0)'
                : '✗ Not statistically significant (CI includes 1.0)'}
            </p>
          </div>
        </section>
      )}

      {/* Relative Risk */}
      {analysis.relativeRisk && (
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">6. Relative Risk</h2>

          <div className="border-l-4 border-red-500 pl-4">
            <h3 className="font-medium">Does High Breed Risk Predict Claims?</h3>
            <p className="text-sm text-gray-600 mt-2">
              RR = {analysis.relativeRisk.rr} [95% CI: {analysis.relativeRisk.ci95[0]}, {analysis.relativeRisk.ci95[1]}]
            </p>
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <p className="text-sm font-medium">High-Risk Breeds (score ≥3)</p>
                <p className="text-sm text-gray-600">Claim Risk: {analysis.relativeRisk.riskExposed}%</p>
              </div>
              <div>
                <p className="text-sm font-medium">Low-Risk Breeds (score &lt;3)</p>
                <p className="text-sm text-gray-600">Claim Risk: {analysis.relativeRisk.riskUnexposed}%</p>
              </div>
            </div>
            <p className="text-sm mt-3">
              Risk Difference: {analysis.relativeRisk.riskDifference}%
            </p>
            <p className="text-sm mt-2">
              {analysis.relativeRisk.interpretation}
            </p>
            <p className="text-sm mt-2 font-medium">
              {analysis.relativeRisk.significant
                ? '✓ Statistically significant'
                : '✗ Not statistically significant'}
            </p>
          </div>
        </section>
      )}

      {/* Implementation Notes */}
      <section className="bg-gray-50 rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Implementation Notes</h2>
        <ul className="list-disc list-inside space-y-2 text-sm text-gray-700">
          <li>All calculations run client-side in React (no backend required)</li>
          <li>Pearson used for linear relationships, Spearman for ordinal/non-linear</li>
          <li>Risk scores use weighted composite of normalized signals</li>
          <li>K-means clusters pets into similar groups (k=3 optimal for this data)</li>
          <li>Cohen's d measures effect magnitude (independent of sample size)</li>
          <li>Odds Ratio for retrospective analysis (case-control)</li>
          <li>Relative Risk for prospective analysis (cohort studies)</li>
        </ul>
      </section>

      {/* Data Table */}
      <section className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Raw Data</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 text-left">Name</th>
                <th className="px-4 py-2 text-left">Breed</th>
                <th className="px-4 py-2 text-right">Age</th>
                <th className="px-4 py-2 text-right">Activity (min)</th>
                <th className="px-4 py-2 text-right">Weight (kg)</th>
                <th className="px-4 py-2 text-right">Claims</th>
                <th className="px-4 py-2 text-right">Breed Risk</th>
              </tr>
            </thead>
            <tbody>
              {pets.map((pet) => (
                <tr key={pet.id} className="border-t">
                  <td className="px-4 py-2">{pet.name}</td>
                  <td className="px-4 py-2">{pet.breed}</td>
                  <td className="px-4 py-2 text-right">{pet.age}</td>
                  <td className="px-4 py-2 text-right">{pet.activityMinutes}</td>
                  <td className="px-4 py-2 text-right">{pet.weight}</td>
                  <td className="px-4 py-2 text-right">{pet.claimCount}</td>
                  <td className="px-4 py-2 text-right">{pet.breedRiskScore}/5</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
