# Apps and Dashboards Overview

This project contains **2 separate applications** demonstrating the value of cross-company pet data correlation.

---

## Application Summary

| App | Port | Purpose | Target User |
|-----|------|---------|-------------|
| **First Year Guide** | 5173 | Puppy development tracking with breed-specific insights | New puppy owners |
| **Companion Platform** | 5174 | Unified pet health dashboard across all life stages | All pet owners |

---

## App 1: First Year Guide

**Location:** `/src/`
**Run:** `npm run dev` (port 5173)

A puppy-focused app that guides new owners through the critical first year with data-driven insights.

### Pages

#### 1. Intelligence Feed (`/`)
**Value:** Real-time cross-company insights for household pets

| What It Shows | Data Sources Combined |
|---------------|----------------------|
| Activity drops that predict illness | PitPat activity + Waggel claims |
| Breed-specific risk confirmations | Waggel claims + breed profiles |
| Cross-species pattern detection | Multiple pets in household claims |
| Regional health comparisons | Claims by postcode prefix |
| Seasonal digestive alerts | Claims by month (Dec/Jan spike) |

**Example Insight:** *"Max's activity dropped 23% - this preceded health issues 73% of the time in similar breeds"*

---

#### 2. Household Browser (`/households`)
**Value:** Browse 50 demo households with rich cross-company data

| What It Shows | Data Sources |
|---------------|--------------|
| Household pet listings | waggel_pets, waggel_customers |
| Claim history per pet | waggel_claims |
| Cross-company data availability | PitPat + Waggel match |

**Features:** Filter by puppies, multi-species, claim history. Smart sorting prioritizes interesting households.

---

#### 3. Dashboard (`/dashboard`)
**Value:** Personalized health intelligence for selected household

| What It Shows | Data Sources Combined |
|---------------|----------------------|
| Pet health summary | Waggel policies + claims |
| Activity benchmarking | PitPat daily summaries |
| Regional risk comparison | Claims by postcode |
| Breed-specific warnings | Breed profiles + claims data |

**Key Stat:** *"Low activity dogs have 60x higher claim rates"*

---

#### 4. Puppy Setup (`/puppy`)
**Value:** Onboarding wizard for first-year tracking

| What It Shows | Data Sources |
|---------------|--------------|
| Breed selection with stats | Breed profiles |
| Activity expectations | PitPat breed averages |
| Known health alerts | Breed-specific risks |

---

#### 5. Timeline (`/timeline`)
**Value:** Week-by-week milestone guide with real data benchmarks

| What It Shows | Data Sources Combined |
|---------------|----------------------|
| Weekly development milestones | Breed developmental data |
| Activity benchmarks by week | PitPat averages for breed/age |
| Claim rate by week | Waggel claims grouped by pet age |
| Top conditions per age | Claims by condition + week |

**Example:** *"At week 16, German Shepherds average 48 mins activity. Top condition: pneumonia (12% of claims)"*

---

#### 6. Risks (`/risks`)
**Value:** Breed-specific health risk profile from real claims data

| What It Shows | Data Sources |
|---------------|--------------|
| Condition distribution | waggel_claims grouped by condition |
| Risk percentages by breed | Claims / pets ratio |
| When to watch | Age-specific claim spikes |

**Example:** *"Hip dysplasia: 34% of German Shepherd claims. Watch from week 12."*

---

## App 2: Companion Platform

**Location:** `/owner-intelligence-app/src/`
**Run:** `cd owner-intelligence-app && npm run dev` (port 5174)

A comprehensive pet health operating system that combines data from multiple pet services.

### Main Views

#### 1. Insights View
**Value:** Cross-company discoveries for your pet

| What It Shows | Data Sources Combined |
|---------------|----------------------|
| Activity trend analysis | PitPat + Waggel claims correlation |
| Food brand health impact | nutrition_extra + claims |
| Social illness risk | social_connections_extra + vet records |
| Training behavior outcomes | training_extra + diagnoses |
| Owner behavior patterns | Joii triage + claim severity |

**Key Correlations Shown:**
- "75% of illness vet visits were preceded by activity drops"
- "Dogs on Butternut Box: 127 GI claims. Dogs on Bakers: 312 GI claims"
- "Pets with 9+ social connections show 25% higher respiratory illness"

---

#### 2. Journey View
**Value:** Lifecycle-stage insights with value calculations

| What It Shows | Data Sources Combined |
|---------------|----------------------|
| Early detection savings | Activity drops + claim costs |
| Breeder source outcomes | breeder_lineage_extra + claims |
| Age cohort analysis | Pets grouped by age + claims/visits |
| Owner behavior impact | Joii triage patterns + claim severity |

**Key Stats:**
- Total estimated savings from early detection
- Prevented claims estimate
- Cost difference: caught early vs late

---

#### 3. Actions View
**Value:** Prioritized recommendations based on data patterns

| Priority | Example Action | Data Source |
|----------|---------------|-------------|
| Urgent | "Activity dropped 20% - schedule vet check" | PitPat trend + claims correlation |
| Important | "Vaccination overdue by 14 days" | vaccinations_extra |
| Suggested | "Consider food upgrade (40% fewer GI issues)" | nutrition_extra + claims |

---

#### 4. Profile View
**Value:** Complete pet health profile

| What It Shows | Data Sources |
|---------------|--------------|
| Health score (0-100) | Composite from all sources |
| Lifecycle stage | Age + recent health events |
| Predicted risks | Activity, nutrition, hereditary, social |
| Lineage/breeder info | breeder_lineage_extra |

---

#### 5. Data Sources View
**Value:** Shows which data is connected and its impact

| Source | Provider | Cross-Company Value |
|--------|----------|---------------------|
| Activity | PitPat | "Predicts health events from activity patterns" |
| Insurance | Waggel | "Enables outcome tracking for all other data" |
| Nutrition | Companion | "Links diet to digestive health outcomes" |
| Vet Records | Companion | "Complete health history for predictions" |
| Training | Companion | "Correlates training methods with behavior outcomes" |
| Social | Companion | "Tracks illness transmission patterns" |

---

## Data Architecture

### Original Tables (Company Data)
| Table | Source | Contains |
|-------|--------|----------|
| `pitpat_pets` | PitPat | Activity-tracked dogs |
| `pitpat_daily_summaries` | PitPat | Daily activity records |
| `waggel_customers` | Waggel | Pet owners/households |
| `waggel_pets` | Waggel | Insured pets |
| `waggel_policies` | Waggel | Insurance policies |
| `waggel_claims` | Waggel | Insurance claims with conditions |
| `joii_ai_triage_sessions` | Joii | AI vet triage sessions |
| `joii_consultations` | Joii | Vet video consultations |
| `biscuit_activities` | Biscuit | Walk tracking data |

### Synthetic Correlation Tables
| Table | Embedded Correlation |
|-------|---------------------|
| `vet_records_extra` | 75% of illness visits have `pre_visit_activity_drop` |
| `purchases_extra` | 60% of supplements `preceded_health_event` by 30-45 days |
| `nutrition_extra` | Premium brands = 0.5x GI risk, Budget = 1.4x GI risk |
| `training_extra` | Positive reinforcement = 45% fewer anxiety diagnoses |
| `social_connections_extra` | Each 5 connections = +25% kennel cough risk |
| `vaccinations_extra` | Vaccination schedules and compliance |
| `breeder_lineage_extra` | Hereditary conditions by source |
| `media_extra` | Photo metadata with body condition scores |

---

## Key Cross-Company Value Propositions

### 1. Predictive Health Alerts
**Combining:** PitPat activity + Waggel claims
**Value:** Activity drops precede 75% of illness vet visits - catch issues 2 weeks early

### 2. Nutrition Impact Analysis
**Combining:** nutrition_extra + Waggel claims
**Value:** Show real claim rates by food brand - premium foods show 50% fewer GI issues

### 3. Social Illness Transmission
**Combining:** social_connections_extra + vet_records_extra
**Value:** Dogs with 8+ regular contacts show elevated respiratory illness risk

### 4. Owner Behavior Optimization
**Combining:** Joii triage patterns + claim outcomes
**Value:** Late-night triage users (anxious owners) catch issues earlier, have lower claim severity

### 5. Lifecycle-Aware Guidance
**Combining:** Age + breed + claims + activity
**Value:** Right advice at the right time - "At week 16, your breed's top risk is X"

---

## Running the Apps

```bash
# Main App (First Year Guide)
cd /home/user/Correlation-Synthetic-Project
npm run dev
# Opens at http://localhost:5173

# Owner Intelligence App (Companion Platform)
cd /home/user/Correlation-Synthetic-Project/owner-intelligence-app
npm run dev
# Opens at http://localhost:5174
```

**Note:** Both apps require Supabase environment variables in their respective `.env` files:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```
