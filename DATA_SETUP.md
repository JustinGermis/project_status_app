# Data Setup Guide

This guide explains how to set up the synthetic data for the Companion Platform demo apps.

## Quick Start

```bash
# 1. Set environment variables
export SUPABASE_URL="https://your-project.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# 2. Apply migrations (creates tables)
cd supabase
supabase db push
# Or manually run SQL files in Supabase dashboard

# 3. Generate all data
cd seed
npm install
npm run seed:all
```

## What Gets Created

### Step 1: Original Company Tables

Created by `generate_original_company_data.ts`:

| Table | Records | Description |
|-------|---------|-------------|
| `pitpat_pets` | 500 | Pet profiles with activity tracking |
| `pitpat_daily_summaries` | 90,000 | 180 days of activity data per pet |
| `waggel_customers` | ~300 | Insurance customers |
| `waggel_pets` | 500 | Insured pets |
| `waggel_policies` | 500 | Insurance policies |
| `waggel_claims` | ~600 | Insurance claims with conditions |
| `joii_ai_triage_sessions` | ~800 | AI symptom triage sessions |
| `joii_consultations` | ~400 | Video vet consultations |
| `biscuit_activities` | ~5,000 | Dog walking records |

### Step 2: Correlated Extra Tables

Created by `generate_companion_extra_data.ts`:

| Table | Records | Correlations Embedded |
|-------|---------|----------------------|
| `vet_records_extra` | ~3,000 | Activity drops before illness (75%) |
| `nutrition_extra` | ~180,000 | Food brand → GI issues |
| `purchases_extra` | ~12,000 | Supplements predict health events (60%) |
| `training_extra` | ~7,500 | Training method → anxiety |
| `social_connections_extra` | ~2,000 | Social contacts → kennel cough |
| `vaccinations_extra` | ~4,000 | Compliance tracking |
| `breeder_lineage_extra` | 500 | Source type → health outcomes |
| `media_extra` | ~15,000 | Body condition near illness |

## Embedded Correlations

The data generator creates **real statistical correlations** that the apps can discover:

1. **Activity Predicts Illness (75%)** - Activity drops 1-2 weeks before vet visits
2. **Food Brand → GI Claims** - Premium food = 50% fewer digestive issues
3. **Supplements Predict Health (60%)** - Joint supplements bought ~45 days before orthopedic issues
4. **Social Connections → Respiratory** - +25% kennel cough risk per 5 connections
5. **Training Method → Anxiety** - Positive reinforcement = 45% fewer anxiety issues

## Troubleshooting

### Apps showing zeros/empty states

1. Check if tables exist: Run migrations first
2. Check if data exists: Run seed scripts
3. Check pagination: Apps use `fetchAllRows()` to get past 1000-row limit

### Migration errors

If tables already exist, the migrations use `IF NOT EXISTS` so should be safe to re-run.

### Seed errors

The seed scripts are idempotent - running them again will add more data. To reset:

```sql
TRUNCATE pitpat_pets CASCADE;
TRUNCATE waggel_customers CASCADE;
-- etc.
```

## Data Dependencies

```
Original Company Data (must run first)
    │
    ├── pitpat_pets ──────────────┐
    ├── pitpat_daily_summaries    │
    ├── waggel_* tables           │
    ├── joii_* tables             │
    └── biscuit_activities        │
                                  │
                                  ▼
           ┌──────────────────────────────────────┐
           │   generate_companion_extra_data.ts  │
           │   (reads existing data, adds        │
           │    correlated _extra tables)        │
           └──────────────────────────────────────┘
                                  │
                                  ▼
              vet_records_extra, nutrition_extra,
              purchases_extra, training_extra,
              social_connections_extra, vaccinations_extra,
              breeder_lineage_extra, media_extra
```

## Apps That Use This Data

| App | Route | Required Tables |
|-----|-------|-----------------|
| Food Impact Calculator | `/apps/food-impact` | nutrition_extra, vet_records_extra, waggel_claims |
| Activity Early Warning | `/apps/early-warning` | pitpat_daily_summaries, vet_records_extra |
| Breeder Report Card | `/apps/breeder-report-card` | breeder_lineage_extra, waggel_claims |
| Social Risk Network | `/apps/social-risk` | social_connections_extra, vet_records_extra, vaccinations_extra |
| Claims Prevention | `/apps/claims-prevention` | All tables |
| Underwriting Intelligence | `/apps/underwriting` | All tables |
