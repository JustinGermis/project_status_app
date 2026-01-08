# UX Discovery Document: First Year Guide

## Prototype Name
**First Year Guide** - Breed-specific roadmap for new puppy owners

---

## The Customer Moment

**When does this happen?**
- Time of day: Evenings (after work) or weekends
- Frequency: Daily in first weeks, then weekly check-ins
- Trigger event: Just got a puppy, or about to get one

**Where is the customer?**
- Physical location: Home, on the couch, possibly with puppy nearby
- Device most likely used: Phone (70%), Tablet (20%), Laptop (10%)

**What emotional state?**
- Primary emotion: Overwhelmed excitement mixed with anxiety
- Stress level: 4/5 (high - fear of "doing it wrong")
- Time pressure: 3/5 (moderate - want to get things right from the start)

---

## The Customer Need

**What triggered this?**
New puppy owner drowning in conflicting advice from Google, breeders, vets, friends, TikTok. "When do I vaccinate? Is this behaviour normal? What should I feed them? When can they go outside? What's that lump? Are they sleeping too much?"

**What question are they trying to answer?**
"What should I be doing/expecting RIGHT NOW with my specific breed at this specific age?"

**What decision are they trying to make?**
- Is this behaviour/symptom normal for my breed at this age?
- What should I prioritise this week?
- When should I be worried vs when am I overthinking?

**What would success look like for them?**
"I know exactly what to expect this month, I'm not surprised by anything, and I feel confident I'm doing the right things at the right time for MY breed."

---

## Cross-Company Data Flow

```
Waggel (breed risk scores, claim patterns) ──┐
                                             │
Biscuit (vaccination schedules, vet costs) ──├──> First Year Timeline
                                             │    with breed-specific
PitPat (activity benchmarks by breed/age) ───┘    guidance & warnings
```

---

## Data Available (Verified)

### Breed Activity Benchmarks (PitPat)
- Labrador: 88 mins/day
- French Bulldog: 45 mins/day
- Border Collie: 110 mins/day
- Pug: 38 mins/day

### Breed Condition Patterns (Waggel Claims)
- French Bulldog: Respiratory (105), Digestive (713), Musculoskeletal (1071)
- Cavalier: Cardiac (30), Musculoskeletal (306)
- Cocker: Ear (44), Ophthalmology (39)
- Pug: Respiratory (62), Ophthalmology (20)
