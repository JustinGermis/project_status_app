# Statistical Methods Examples

This directory contains practical examples of statistical methods for the pet data analytics dashboard.

## Files

### `StatisticsExample.tsx`

A complete React component demonstrating all statistical methods in action:

- **Correlation Analysis**: Pearson and Spearman correlations
- **Risk Scoring**: Composite weighted scores from multiple signals
- **K-Means Clustering**: Segmenting pets into similar groups
- **Effect Size**: Cohen's d to measure meaningful differences
- **Odds Ratio**: Association between exposures and outcomes
- **Relative Risk**: Prospective risk analysis

## Usage

### 1. Import the component:

```tsx
import { StatisticsExample } from './examples/StatisticsExample';

function App() {
  return <StatisticsExample />;
}
```

### 2. Use individual statistical functions:

```tsx
import { pearsonCorrelation, compositeScore } from './src/utils/statistics';

// Example: Correlation
const activityLevels = [45, 60, 30, 75, 50];
const claimCounts = [2, 1, 3, 0, 2];
const result = pearsonCorrelation(activityLevels, claimCounts);

console.log(`r = ${result.coefficient}, n = ${result.n}`);

// Example: Risk Score
const signals = [
  { name: 'age', value: 7, min: 0, max: 15, weight: 0.3, invert: false },
  { name: 'activity', value: 45, min: 0, max: 120, weight: 0.4, invert: true },
  { name: 'claims', value: 2, min: 0, max: 5, weight: 0.3, invert: false }
];

const riskScore = compositeScore(signals, 'minmax');
console.log(`Risk Score: ${riskScore}/100`);
```

## Real-World Applications

### For Pet Health Dashboard

1. **Activity vs Claims Correlation**
   - Identify if exercise reduces health issues
   - Guide owners on optimal activity levels

2. **Owner Anxiety Segmentation**
   - Cluster owners by triage behavior
   - Personalize communication strategies

3. **Breed Risk Scoring**
   - Combine age, breed, activity, history
   - Predict future claim likelihood

4. **Treatment Effectiveness**
   - Compare outcomes between groups (Cohen's d)
   - Measure which interventions work best

### For Insurance Pricing

1. **Risk Tier Validation**
   - Does current risk model predict claims? (Odds Ratio)
   - Recalibrate using activity data

2. **Premium Optimization**
   - Cluster customers into segments
   - Offer personalized pricing

3. **Claim Prevention**
   - Identify high-risk pets early
   - Proactive health interventions

## Testing

Run the example component to see all statistical methods with sample data:

```bash
npm run dev
# Navigate to the StatisticsExample component
```

The example uses 8 sample pets with varied characteristics to demonstrate each statistical method.

## Learn More

See `/STATISTICAL_METHODS.md` for:
- Detailed mathematical formulas
- When to use each method
- Implementation details
- Best practices
- References

## Dependencies

The example uses TypeScript utilities from `/src/utils/statistics.ts`:

- ✅ No external statistical libraries required
- ✅ All calculations client-side
- ✅ React-compatible
- ✅ TypeScript typed

For production use with larger datasets, consider:
- `simple-statistics` for more functions
- `ml-kmeans` for advanced clustering
- Web Workers for heavy computations
