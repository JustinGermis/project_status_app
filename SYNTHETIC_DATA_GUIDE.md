# Synthetic Data Guide

This document describes all the data generated for the cross-company pet platform demonstration.

---

## Data Sources Overview

### Company Data (Original Tables)

Data simulating real pet service companies:

| Company | Tables | Description |
|---------|--------|-------------|
| **PitPat** | `pitpat_pets`, `pitpat_daily_summaries` | Activity tracking collars |
| **Waggel** | `waggel_customers`, `waggel_pets`, `waggel_policies`, `waggel_claims` | Pet insurance |
| **Joii** | `joii_ai_triage_sessions`, `joii_consultations` | AI vet triage & video consultations |
| **Biscuit** | `biscuit_activities` | Dog walking service |

### Synthetic Correlation Data (Extra Tables)

Generated data with **embedded correlations** to demonstrate cross-company value:

| Table | Records per Pet | Purpose |
|-------|-----------------|---------|
| `vet_records_extra` | ~6 | Complete vet visit history with correlation flags |
| `purchases_extra` | ~24 | Purchase history with health event predictions |
| `nutrition_extra` | ~360 | Daily feeding logs (180 days × 2 meals) |
| `training_extra` | ~15 | Training sessions with method tracking |
| `social_connections_extra` | ~4 | Pet social graph for illness spread |
| `vaccinations_extra` | ~8 | Vaccination schedule and compliance |
| `breeder_lineage_extra` | 1 | Pet origin and hereditary risk data |
| `media_extra` | ~30 | Photo metadata with body condition |

---

## Embedded Correlations

The data generator embeds these **real statistical correlations** that apps can discover:

### 1. Activity Predicts Illness (75%)

**Correlation:** 75% of illness vet visits are preceded by a significant activity drop in the 1-2 weeks before.

**Tables involved:**
- `pitpat_daily_summaries` → daily activity levels
- `vet_records_extra` → `pre_visit_activity_drop`, `activity_drop_percent`, `activity_drop_days_before`

**Example query result:** "Max's activity dropped 23% over 12 days before his March 3rd gastroenteritis diagnosis"

---

### 2. Food Brand Affects GI Claims

**Correlation:** Premium food brands show 50% fewer GI issues; budget brands show 40% more.

**GI Risk Multipliers by Brand:**

| Tier | Brands | GI Risk Multiplier |
|------|--------|-------------------|
| Premium | Butternut Box, Different Dog | 0.5x - 0.55x |
| Premium | Orijen, Acana, Lily's Kitchen | 0.6x - 0.7x |
| Mid-range | James Wellbeloved, Canagan, Burns | 0.8x - 0.9x |
| Budget | Pedigree | 1.2x |
| Budget | Wagg | 1.3x |
| Budget | Bakers | 1.4x |

**Tables involved:**
- `nutrition_extra` → `food_brand`, `food_type`
- `vet_records_extra` → `food_brand_at_time`, `condition_category`
- `waggel_claims` → claim outcomes

**Example query result:** "Dogs on Butternut Box: 127 GI claims. Dogs on Bakers: 312 GI claims."

---

### 3. Supplements Predict Health Events (60%)

**Correlation:** 60% of supplement purchases (joint, digestive, anxiety) occur 30-45 days BEFORE a related health event.

**Supplement → Health Event Mapping:**

| Supplement Type | Predicts Condition | Lead Time |
|-----------------|-------------------|-----------|
| Joint Supplement (Yumove) | Musculoskeletal | 45 days |
| Glucosamine Tablets | Musculoskeletal | 30 days |
| Calming Supplement | Anxiety | 21 days |
| Probiotic Paste | Digestive | 14 days |
| Skin & Coat Supplement | Skin | 30 days |
| Senior Vitality Plus | Age-related | 60 days |

**Tables involved:**
- `purchases_extra` → `preceded_health_event`, `health_event_type`, `days_before_event`
- `vet_records_extra` → `condition_category`

**Example query result:** "Sarah bought Yumove 38 days before Max's hip dysplasia diagnosis"

---

### 4. Social Connections → Respiratory Illness (+25% per 5 connections)

**Correlation:** Each 5 social connections increases kennel cough risk by 25%.

**Tables involved:**
- `social_connections_extra` → `connection_type`, `interaction_count`
- `vet_records_extra` → respiratory diagnoses

**Example query result:** "Pets with 9+ connections show 45% higher respiratory illness rate than pets with 0-2 connections"

---

### 5. Training Method → Anxiety Diagnoses (-45%)

**Correlation:** Positive reinforcement training results in 45% fewer anxiety-related behavioral diagnoses.

**Training Methods:**
- `positive_reinforcement` - Best outcomes
- `clicker` - Good outcomes
- `balanced` - Average outcomes
- `dominance_based` - Worst outcomes (1.8x anxiety risk)

**Tables involved:**
- `training_extra` → `training_method`, `trainer_type`
- `vet_records_extra` → `training_method_used`, behavioral diagnoses

**Example query result:** "Positive reinforcement: 12% anxiety diagnosis rate. Dominance-based: 22% rate."

---

### 6. Breeder Quality → Hereditary Issues

**Correlation:** Low-rated breeders (rating < 3) have significantly higher hereditary condition rates.

**Source Types and Outcomes:**

| Source Type | Examples | Avg Rating | Hereditary Risk |
|-------------|----------|------------|-----------------|
| Reputable Breeder | Meadowbrook Kennels, Heritage Hounds | 4.5-4.9 | Low |
| Rescue | Dogs Trust, Battersea | 4.4-4.8 | Variable |
| Questionable | Puppies4U, Budget Breeders | 2.1-2.8 | High |
| Pet Shop | Various | 3.0 | Medium-High |

**Hereditary Conditions Tracked:**
- Hip dysplasia (40% chance if low-rated breeder)
- Eye problems (30% chance)
- Heart conditions (20% chance)

**Tables involved:**
- `breeder_lineage_extra` → `source_type`, `source_rating`, `known_hereditary_conditions`
- `waggel_claims` → claim patterns by lineage

---

### 7. Owner Personality Affects Outcomes

**Correlation:** Owner behavior patterns (derived from triage usage) correlate with claim severity.

**Owner Personality Types:**
| Type | Indicators | Effect |
|------|------------|--------|
| Anxious | Night triages, high triage count, low excess | Earlier detection, lower claim severity |
| Engaged | Moderate triage use, consistent monitoring | Good outcomes |
| Relaxed | High insurance excess, few triages | Average outcomes |
| Minimal | Very low engagement | Later detection, higher claim costs |

**Tables involved:**
- `joii_ai_triage_sessions` → session timing, confidence scores
- `waggel_policies` → excess amounts
- `waggel_claims` → settlement amounts

---

## Table Schemas

### vet_records_extra

```sql
pet_id TEXT
owner_email TEXT
visit_date DATE
vet_clinic_name TEXT
vet_clinic_postcode TEXT
visit_type TEXT  -- wellness_exam, vaccination, illness, injury, surgery, dental, emergency
weight_kg DECIMAL
body_condition_score INTEGER (1-9)
primary_diagnosis TEXT
severity TEXT  -- mild, moderate, severe, critical
total_cost DECIMAL
insurance_claimed BOOLEAN

-- Correlation fields
condition_category TEXT  -- digestive, respiratory, musculoskeletal, behavioral, etc.
pre_visit_activity_drop BOOLEAN
activity_drop_percent INTEGER
activity_drop_days_before INTEGER
food_brand_at_time TEXT
training_method_used TEXT
social_connection_count INTEGER
```

### purchases_extra

```sql
owner_email TEXT
pet_id TEXT
purchase_date TIMESTAMPTZ
merchant_name TEXT
merchant_category TEXT  -- pet_food, pet_supplies, vet_services, grooming, medication
product_name TEXT
product_brand TEXT
quantity INTEGER
unit_price DECIMAL
total_price DECIMAL
purchase_channel TEXT  -- online, in_store, subscription
is_subscription BOOLEAN

-- Correlation fields
preceded_health_event BOOLEAN
health_event_type TEXT
days_before_event INTEGER
```

### nutrition_extra

```sql
pet_id TEXT
owner_email TEXT
date DATE
meal_time TEXT  -- breakfast, lunch, dinner, snack, treat
food_brand TEXT
food_product TEXT
food_type TEXT  -- dry_kibble, wet_canned, raw, fresh_cooked, mixed, prescription
portion_grams DECIMAL
appetite_level TEXT  -- poor, reduced, normal, increased, ravenous
finished_meal BOOLEAN
treat_count INTEGER

-- Correlation fields
near_illness_date BOOLEAN
```

### training_extra

```sql
pet_id TEXT
owner_email TEXT
session_date DATE
session_duration_mins INTEGER
trainer_type TEXT  -- owner, professional, class, online_course
training_type TEXT  -- obedience, behavior_modification, socialization, anxiety_management
training_method TEXT  -- positive_reinforcement, clicker, balanced, dominance_based
skill_level_before INTEGER (0-10)
skill_level_after INTEGER (0-10)
dog_engagement TEXT  -- low, medium, high, overexcited
treats_used INTEGER
session_cost DECIMAL
```

### social_connections_extra

```sql
pet_id TEXT
owner_email TEXT
connected_pet_id TEXT
connection_type TEXT  -- regular_playmate, dog_park_regular, neighbor_dog, training_classmate
first_interaction_date DATE
interaction_count INTEGER
compatibility_score DECIMAL (0-1)
play_style_match BOOLEAN
any_incidents BOOLEAN
owners_connected BOOLEAN
owner_relationship TEXT  -- strangers, acquaintances, friends, family
```

### breeder_lineage_extra

```sql
pet_id TEXT
owner_email TEXT
source_type TEXT  -- breeder, rescue, shelter, private, pet_shop
source_name TEXT
source_postcode TEXT
source_rating DECIMAL (0-5)
source_verified BOOLEAN
acquisition_date DATE
acquisition_age_weeks INTEGER
acquisition_price DECIMAL
sire_health_score DECIMAL (0-1)
dam_health_score DECIMAL (0-1)
known_hereditary_conditions TEXT[]  -- array of condition names
genetic_testing_done BOOLEAN
litter_size INTEGER
```

### vaccinations_extra

```sql
pet_id TEXT
owner_email TEXT
vaccine_name TEXT  -- DHPPi, Leptospirosis, Rabies, Kennel Cough
vaccine_type TEXT  -- core, non_core, required_by_law, lifestyle_based
disease_protected TEXT[]
date_administered DATE
due_date DATE
is_booster BOOLEAN
booster_number INTEGER
days_overdue INTEGER
cost DECIMAL
adverse_reaction BOOLEAN
reaction_severity TEXT  -- mild, moderate, severe, none
```

### media_extra

```sql
pet_id TEXT
owner_email TEXT
media_type TEXT  -- photo, video
captured_at TIMESTAMPTZ
context TEXT  -- walk, play, rest, eating, health_check
body_condition_score INTEGER (1-9)
coat_condition TEXT  -- poor, fair, good, excellent
energy_level_observed TEXT  -- lethargic, low, normal, high
detected_mood TEXT  -- anxious, calm, happy, excited, tired
confidence_score DECIMAL
weight_estimate_kg DECIMAL
posture_normal BOOLEAN

-- Correlation fields
near_health_event BOOLEAN
```

---

## Data Generation

### Running the Generator

```bash
cd supabase/seed
SUPABASE_URL=your_url SUPABASE_SERVICE_ROLE_KEY=your_key npx ts-node generate_companion_extra_data.ts
```

### Generation Configuration

```typescript
const CONFIG = {
  purchasesPerPet: 24,
  nutritionDaysPerPet: 180,
  trainingSessionsPerPet: 15,
  socialConnectionsPerPet: 4,
  mediaPerPet: 30,
  vetVisitsPerPet: 6,
  vaccinationsPerPet: 8,
};
```

### Estimated Total Records

For 500 pets:
- ~3,000 vet records
- ~12,000 purchases
- ~180,000 nutrition logs
- ~7,500 training sessions
- ~2,000 social connections
- ~15,000 media records
- ~4,000 vaccination records
- ~500 lineage records

**Total: ~225,000 records** with embedded correlations

---

## Querying the Correlations

### Activity → Illness Correlation

```sql
SELECT
  COUNT(*) FILTER (WHERE pre_visit_activity_drop = true) as with_drop,
  COUNT(*) as total_illness_visits,
  ROUND(100.0 * COUNT(*) FILTER (WHERE pre_visit_activity_drop = true) / COUNT(*), 1) as correlation_pct
FROM vet_records_extra
WHERE visit_type = 'illness';
```

### Food Brand → GI Claims

```sql
SELECT
  food_brand_at_time as brand,
  COUNT(*) as total_visits,
  COUNT(*) FILTER (WHERE condition_category = 'digestive') as gi_visits,
  ROUND(100.0 * COUNT(*) FILTER (WHERE condition_category = 'digestive') / COUNT(*), 1) as gi_pct
FROM vet_records_extra
WHERE food_brand_at_time IS NOT NULL
GROUP BY food_brand_at_time
ORDER BY gi_pct DESC;
```

### Supplement Purchase Prediction Accuracy

```sql
SELECT
  health_event_type,
  COUNT(*) as purchase_count,
  COUNT(*) FILTER (WHERE preceded_health_event = true) as preceded_event,
  ROUND(100.0 * COUNT(*) FILTER (WHERE preceded_health_event = true) / COUNT(*), 1) as prediction_accuracy,
  ROUND(AVG(days_before_event), 0) as avg_days_before
FROM purchases_extra
WHERE merchant_category = 'medication'
GROUP BY health_event_type
HAVING health_event_type IS NOT NULL;
```

### Social Connections → Respiratory Illness

```sql
WITH pet_social AS (
  SELECT pet_id, COUNT(*) as connection_count
  FROM social_connections_extra
  GROUP BY pet_id
)
SELECT
  CASE
    WHEN connection_count <= 2 THEN '0-2'
    WHEN connection_count <= 5 THEN '3-5'
    WHEN connection_count <= 8 THEN '6-8'
    ELSE '9+'
  END as connection_bucket,
  COUNT(DISTINCT ps.pet_id) as pet_count,
  COUNT(DISTINCT vr.id) FILTER (WHERE vr.condition_category = 'respiratory') as respiratory_cases,
  ROUND(100.0 * COUNT(DISTINCT vr.id) FILTER (WHERE vr.condition_category = 'respiratory') / COUNT(DISTINCT ps.pet_id), 1) as respiratory_rate
FROM pet_social ps
LEFT JOIN vet_records_extra vr ON vr.pet_id = ps.pet_id
GROUP BY 1
ORDER BY 1;
```

---

## Files Reference

| File | Purpose |
|------|---------|
| `supabase/migrations/20260110_companion_extra_tables.sql` | Table schemas and RLS policies |
| `supabase/seed/generate_companion_extra_data.ts` | Data generator with correlations |
| `CLAUDE.md` | Quick reference for development |
