# Claude Instructions for Correlation-Synthetic-Project

## CRITICAL REQUIREMENT

**THE WHOLE POINT OF THIS PROJECT IS TO USE THE SYNTHETIC DATA.**

Do NOT:
- Display hardcoded/placeholder text about correlations
- Show static example insights
- Build pretty UIs that don't query actual data

DO:
- Query the actual database tables
- Calculate real correlations from the data
- Show specific examples with real values from queries
- Display population-level aggregates computed from actual records

## The Data We Have

### Original Tables (existing companies)
- `pitpat_pets`, `pitpat_daily_summaries` - Activity tracking
- `waggel_customers`, `waggel_pets`, `waggel_policies`, `waggel_claims` - Insurance
- `joii_ai_triage_sessions`, `joii_consultations` - Vet consultations
- `biscuit_activities` - Walk tracking

### Extra Tables (generated with correlations)
- `vet_records_extra` - Has `food_brand_at_time`, `pre_visit_activity_drop` columns
- `purchases_extra` - Has `preceded_health_event`, `health_event_type`, `days_before_event`
- `nutrition_extra` - Food logs with brands that have GI risk multipliers
- `training_extra` - Training methods linked to behavioral outcomes
- `social_connections_extra` - Pet social graph for illness transmission
- `vaccinations_extra` - Vaccination schedules
- `breeder_lineage_extra` - Hereditary risk data
- `media_extra` - Photo metadata with body condition

### Built-in Correlations
The data generator embedded these correlations:
- 75% of illness vet visits have activity drops in prior 2 weeks
- Premium food brands (Butternut Box, etc.) = 0.5x GI risk multiplier
- Budget food brands (Bakers, etc.) = 1.4x GI risk multiplier
- 60% of supplement purchases precede related health events by 30-45 days
- Each 5 social connections = +25% kennel cough risk
- Positive reinforcement training = 45% fewer anxiety diagnoses

## What The App Must Show

1. **Real queries** - "Dogs on Butternut Box: 127 GI claims. Dogs on Bakers: 312 GI claims."
2. **Actual correlations** - Query activity before vet visits, show the real percentage
3. **Specific examples** - "Max's activity dropped 23% before his March 3rd vet visit"
4. **Population stats** - Rankings, averages, distributions from actual data

## Remember

If you're building UI that shows insights about cross-company data correlations,
those insights MUST come from actual database queries, not hardcoded strings.
