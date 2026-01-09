# Owner Intelligence Analysis: What Pet Data Reveals About Humans

*Analysis based on actual queries against the cross-company pet dataset*
*Generated: January 2026*

---

## Executive Summary

By analyzing pet behavior data, we can infer detailed information about pet owners at individual, group, and population levels. This document presents findings from actual data queries across PitPat, Waggel, Joii, and Biscuit datasets.

**Key Finding:** Pet data is not just about pets. It's a proxy for understanding human behavior, psychology, finances, and lifestyle without directly surveilling the humans themselves.

---

## Part 1: Individual-Level Intelligence

### 1.1 Lifestyle & Work Schedule

**Source:** Activity timing data from PitPat (`pitpat_activity_data.hour`)

| Pattern Observed | Owner Inference |
|-----------------|-----------------|
| Activity peaks at 7-9am + 5-7pm | Traditional 9-to-5 worker |
| Midday activity (11am-2pm) | Work-from-home or flexible schedule |
| Night activity (10pm-6am) | Shift worker, night owl, or insomniac |
| Consistent throughout day | Retired, unemployed, or stay-at-home parent |
| Weekend-only activity | Busy professional, possibly long commute |

**Data Finding:** Clear bimodal distribution with peaks at 7-9am and 5-7pm confirms majority follow traditional work patterns.

### 1.2 Financial Personality

**Source:** Policy selection data from Waggel (`waggel_policies`)

| Observed Pattern | Count | Financial Profile |
|-----------------|-------|-------------------|
| Low excess (<£200) | 578 | Risk-averse, values certainty |
| High premium (>£50/mo) | 252 | Quality-focused, disposable income |
| High coverage (>£10k) | 199 | Comprehensive planner |
| Accident-only policies | 161 | Budget-constrained or risk-taker |

**Profile Distribution:**
- Risk-averse: 348 customers (35%)
- Premium-seekers: 197 customers (20%)
- Value-conscious: 35 customers (3.5%)
- Risk-takers: 31 customers (3%)

**Inference:** Policy choice reveals attitude toward money, risk tolerance, and financial comfort. Someone paying £50+/month for pet insurance has different financial circumstances than someone on accident-only cover.

### 1.3 Psychological Profile: Anxiety Levels

**Source:** Triage behavior from Joii (`joii_ai_triage_sessions`)

| Behavior | Anxiety Indicator |
|----------|-------------------|
| Late-night triage (10pm-6am) | High anxiety, can't sleep when pet is unwell |
| Booking consultation for "low urgency" AI assessment | Over-cautious, needs human reassurance |
| Self-care for "high urgency" AI assessment | Under-concerned or cost-sensitive |
| Multiple triages for same symptoms | Chronic worrier |

**Data Finding:**
- **337 users (34%)** have done late-night triage sessions
- **30 users** classified as "highly anxious" based on booking patterns
- **80 users** identified as "chronic worriers" (multiple visits, high satisfaction)

**Insight:** Late-night triage is a powerful anxiety signal. These owners lose sleep over their pets. They likely have stronger emotional attachment and may be:
- Living alone (pet is primary companion)
- Experiencing anxiety in other life areas
- More likely to respond to reassurance-focused communication

### 1.4 Commitment & Responsibility Level

**Source:** Weather data from Biscuit (`biscuit_activities.weather_condition`)

| Weather Behavior | Count | Responsibility Level |
|-----------------|-------|---------------------|
| Walks in rain/wind | 13 (hardcore + dedicated) | High commitment |
| Only good weather | 0 in sample | Lower commitment |

**Additional Responsibility Signals:**
- Neutering rate: 25% (lower than expected - varies by demographic)
- Vaccination compliance: Parseable from JSON records
- Challenge completion: 59.4% average (shows follow-through)

---

## Part 2: Group-Level Intelligence

### 2.1 Geographic Segmentation

**Source:** Postcode data from Waggel customers

| Region | Count | % of Total |
|--------|-------|------------|
| Non-London | 910 | 91% |
| London | 90 | 9% |

**Top Postcode Areas:**
1. E (East London): 48
2. PR (Preston): 33
3. DE (Derby): 30
4. LA (Lancaster): 29
5. WA (Warrington): 29

**Inference:** Customer base is predominantly outside London. This suggests:
- Marketing resonates more in suburban/rural areas
- London market is under-penetrated
- Different messaging may work for different regions

### 2.2 Breed Preference Clusters

**Source:** Pet data from Waggel (`waggel_pets.breed`)

| Breed | Count | Owner Profile Correlation |
|-------|-------|--------------------------|
| Mixed Breed | 713 | Rescue-oriented, values personality over pedigree |
| Labrador Retriever | 36 | Family-focused, traditional |
| French Bulldog | 16 | Urban, Instagram-aware, status-conscious |
| Dachshund | 12 | Independent personality |
| Golden Retriever | 12 | Family-oriented, outdoor lifestyle |

**Insight:** 71% of dogs are mixed breeds, suggesting:
- Strong rescue/adoption culture
- Less focus on pedigree
- Potentially more health-conscious (mixed breeds often healthier)

### 2.3 Household Composition

**Source:** Cross-company data (`shared_users_view`)

| Household Type | Count | % |
|---------------|-------|---|
| Single-pet | 707 | 71% |
| 2 pets | 246 | 25% |
| 3 pets | 31 | 3% |
| 4+ pets | 16 | 1.6% |
| Multi-species | 18 | 1.8% |

**Inference:**
- Multi-pet households (29%) are more committed customers
- Multi-species households (1.8%) are experienced, dedicated pet owners
- Potential for household-level products and pricing

### 2.4 Engagement Segments

**Source:** Subscription data from PitPat

| Tier | Count | Profile |
|------|-------|---------|
| Free | 581 (58%) | Price-sensitive, casual |
| Plus | 321 (32%) | Engaged, sees value |
| Premium | 98 (10%) | Power users, early adopters |

**Activity Status:**
- Active (30 days): 755 (76%)
- Dormant (30-90 days): 122 (12%)
- Churned (>90 days): 123 (12%)

**Marketing consent:** Only 38% opt-in - suggests privacy-conscious user base

---

## Part 3: Population-Level Intelligence

### 3.1 When Do Owners Worry?

**Source:** Triage timing from Joii

| Time Period | % of Triages | Insight |
|-------------|--------------|---------|
| Late night (10pm-6am) | 34% | Significant worry happens at night |
| Weekends | 30% | Aligns with more time to notice issues |
| Peak hour: 2pm | - | Mid-afternoon worry spike |
| Peak hour: 11pm | - | Can't sleep worry |

**Population Insight:** Over a third of health concerns arise at night, when owners have time to worry and notice symptoms. This has implications for:
- When to staff telehealth services
- When to send health reminders (not at night - increases anxiety)
- Targeting reassurance messaging

### 3.2 How Long Do People Wait Before Seeking Help?

**Source:** Symptom duration from Joii triage

| Wait Time | Count | % |
|-----------|-------|---|
| <24 hours | 242 | 24% |
| 1-3 days | 260 | 26% |
| 3-7 days | 255 | 26% |
| >1 week | 243 | 24% |

**Insight:** Remarkably even distribution. This suggests:
- No dominant "wait and see" vs "act immediately" culture
- Intervention timing may be condition-specific
- 24% wait over a week - potential for earlier intervention nudges

### 3.3 Claim Behavior Patterns

**Source:** Claims data from Waggel

| Behavior | Count | Insight |
|----------|-------|---------|
| Same-day submission | 0% | Nobody files immediately |
| Next-day submission | 2% | Very few are prepared |
| 2-7 days | 31% | Normal processing time |
| Over 7 days | 57% | Most people delay |
| Quick submitters | 118 | Organized, on-it |
| Slow submitters | 125 | Procrastinators or complex cases |
| High fraud risk (>50 score) | 1 | Rare outliers |

**Population Insight:** 57% take over a week to file claims. This reveals:
- Claim filing is low priority for most
- Reminder systems would accelerate cash flow
- Very low fraud signal in this population

### 3.4 Health Condition Prevalence

**Source:** Claims categories from Waggel

| Condition | Claims | Insight |
|-----------|--------|---------|
| Oncology (cancer) | 239 | Leading cause - aging population |
| Dental | 220 | Preventable with care |
| Ear | 195 | Common, recurring |
| Ophthalmology | 182 | Age-related |
| Digestive | 141 | Lifestyle/diet related |

**Population Insight:** Top conditions are largely age-related or preventable, suggesting:
- Preventive care programs could reduce claims
- Dental campaigns would have high ROI
- Cancer is the biggest cost driver

### 3.5 Gamification Response

**Source:** Challenge data from Biscuit

| Response Type | Count | % |
|--------------|-------|---|
| Achievers (>80% completion) | 32 | 6% |
| Engaged (>50% completion) | 139 | 27% |
| Casual (30-50% completion) | 262 | 51% |
| Non-responders (<30%) | 85 | 16% |

**Average completion rate:** 59.4%

**Population Insight:**
- Only 6% are true achievers - gamification has ceiling
- 51% are casual - moderate engagement
- 16% don't respond to gamification at all
- Consider different motivation strategies for different segments

---

## Part 4: Cross-Correlation Insights

### 4.1 Anxiety × Claims

**Hypothesis:** Highly anxious owners (late-night triagers) may file more claims because they're more vigilant.

**Test:** Correlate late-night triage users with claim frequency.

### 4.2 Weather Commitment × Health Outcomes

**Hypothesis:** Owners who walk in bad weather have healthier dogs (more exercise) and lower claims.

**Test:** Correlate weather_commitment_score with claim frequency and amounts.

### 4.3 Financial Profile × Consultation Behavior

**Hypothesis:** Risk-averse policy holders (low excess, high premium) also book more consultations.

**Test:** Join policy type to consultation frequency.

### 4.4 Gamification Response × Claim Prevention

**Hypothesis:** Achievers (high gamification engagement) have better health outcomes.

**Test:** Correlate challenge completion rates with claims.

---

## Part 5: Concerning Intelligence Capabilities

### 5.1 Life Event Detection

The data could potentially detect:

| Signal Combination | Possible Life Event |
|-------------------|---------------------|
| Activity drops + evening pattern shifts | Relationship breakdown |
| Daytime activity increase + premium payment delays | Job loss |
| Sudden activity changes + new GPS locations | Moving house |
| Activity collapse + vaccination gaps | Financial crisis or illness |
| Multiple pet registrations | Growing family |

### 5.2 Mental Health Indicators

| Observable Pattern | Potential Indicator |
|-------------------|---------------------|
| Declining activity over weeks | Owner depression |
| Late-night triage frequency increase | Rising anxiety |
| Long consultation durations | Need for human connection |
| Chronic worrier pattern | Generalized anxiety |

### 5.3 Socioeconomic Inference

| Data Point | Inference |
|------------|-----------|
| Policy type (accident-only vs lifetime) | Income level |
| Postcode | Neighborhood wealth |
| Breed choice (French Bulldog vs rescue) | Social values |
| Subscription tier | Willingness to pay |
| Claim filing speed | Organization level |

---

## Part 6: Summary Statistics

### Population Profile

| Metric | Value |
|--------|-------|
| Total users in analysis | ~1,000 |
| Dogs | 915 (91.5%) |
| Cats | 85 (8.5%) |
| Multi-pet households | 293 (29%) |
| Cross-company users (Biscuit + Waggel) | 1,000 (100% of sample) |
| Active in last 30 days | 76% |
| Marketing consent | 38% |
| Average walk | 2.0 km, 30 minutes |
| Average claim submission delay | 7+ days |
| Late-night worriers | 34% |
| Risk-averse financial profile | 35% |

### What We Know About the Average Owner

Based on the data, the typical owner in this population:
- Lives outside London (91%)
- Has a mixed-breed dog (71%)
- Has one pet (71%)
- Is on free subscription tier (58%)
- Is risk-averse financially (35%)
- Walks 30 minutes, 2km average
- Has worried about their pet late at night at some point (34%)
- Takes over a week to file claims (57%)
- Responds casually to gamification (51%)
- Has not opted into marketing (62%)

---

## Part 7: Ethical Considerations

This analysis demonstrates that pet data enables significant inference about pet owners' lives, psychology, and circumstances. Organizations holding this data should consider:

1. **Transparency:** Do users understand what can be inferred from their pet's data?
2. **Consent:** Is inference about human behavior covered by pet data consent?
3. **Use Limitations:** Should certain inferences be off-limits (mental health, life events)?
4. **Data Minimization:** Do we need to collect this much data?
5. **Algorithmic Fairness:** Could geographic or breed-based pricing discriminate?

The pet is a window into the owner's life. The question is whether we should look through it.

---

*Analysis generated from synthetic data. Real-world correlations may vary.*
