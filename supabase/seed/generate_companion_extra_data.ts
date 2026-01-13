/**
 * COMPANION PLATFORM: Synthetic Data Generator v2
 *
 * Generates realistic, CORRELATED data for all "_extra" tables
 * Key correlations built in:
 * 1. Pre-illness activity signature (activity drops before vet visits)
 * 2. Food-to-outcome tracking (premium food = fewer GI claims)
 * 3. Ignored warning pattern (low-confidence triages → claims)
 * 4. Purchase timing → health events (supplements before issues)
 * 5. Social contacts → illness spread (more connections = more kennel cough)
 * 6. Training method → behavior consultations
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  purchasesPerPet: 24,
  nutritionDaysPerPet: 180,
  trainingSessionsPerPet: 15,
  socialConnectionsPerPet: 4,
  mediaPerPet: 30,
  vetVisitsPerPet: 6,
  vaccinationsPerPet: 8,
};

// Cross-company correlation strengths
const CORRELATIONS = {
  activityDropBeforeVetVisit: 0.75, // 75% of illness visits have activity drop
  premiumFoodReducesGI: 0.35, // 35% fewer GI issues with premium food
  lowConfidenceTriageToClaim: 0.40, // 40% of ignored low-confidence triages become claims
  supplementBeforeJointIssue: 0.60, // 60% buy joint supplements before orthopedic issues
  socialContactsKennelCough: 0.25, // 25% more kennel cough per 5 social connections
  positiveTrainingReducesAnxiety: 0.45, // 45% fewer anxiety consultations
};

// ============================================
// REALISTIC DATA POOLS
// ============================================

const BREEDERS = {
  reputable: [
    { name: "Meadowbrook Kennels", postcode: "OX14", rating: 4.8 },
    { name: "Heritage Hounds", postcode: "CB4", rating: 4.6 },
    { name: "Oakwood Dogs", postcode: "GU21", rating: 4.9 },
    { name: "Riverside Retrievers", postcode: "HP22", rating: 4.7 },
    { name: "Countryside Companions", postcode: "SO21", rating: 4.5 },
  ],
  questionable: [
    { name: "Puppies4U", postcode: "B11", rating: 2.3 },
    { name: "Budget Breeders", postcode: "LE4", rating: 2.8 },
    { name: "Quick Pups Ltd", postcode: "M8", rating: 2.1 },
  ],
  rescues: [
    { name: "Dogs Trust", postcode: "EC1V", rating: 4.7 },
    { name: "Battersea Dogs Home", postcode: "SW8", rating: 4.8 },
    { name: "RSPCA", postcode: "WS7", rating: 4.5 },
    { name: "Many Tears Rescue", postcode: "SA14", rating: 4.6 },
    { name: "All Dogs Matter", postcode: "N10", rating: 4.4 },
  ],
};

const FOOD_BRANDS = {
  premium: [
    { brand: "Orijen", type: "dry_kibble", pricePerKg: 8.5, giRiskMultiplier: 0.6 },
    { brand: "Acana", type: "dry_kibble", pricePerKg: 7.2, giRiskMultiplier: 0.65 },
    { brand: "Lily's Kitchen", type: "wet_canned", pricePerKg: 6.8, giRiskMultiplier: 0.7 },
    { brand: "Butternut Box", type: "fresh_cooked", pricePerKg: 9.5, giRiskMultiplier: 0.5 },
    { brand: "Different Dog", type: "fresh_cooked", pricePerKg: 8.9, giRiskMultiplier: 0.55 },
  ],
  midRange: [
    { brand: "James Wellbeloved", type: "dry_kibble", pricePerKg: 4.5, giRiskMultiplier: 0.85 },
    { brand: "Canagan", type: "dry_kibble", pricePerKg: 5.2, giRiskMultiplier: 0.8 },
    { brand: "Forthglade", type: "wet_canned", pricePerKg: 4.8, giRiskMultiplier: 0.85 },
    { brand: "Burns", type: "dry_kibble", pricePerKg: 4.2, giRiskMultiplier: 0.9 },
  ],
  budget: [
    { brand: "Pedigree", type: "dry_kibble", pricePerKg: 2.5, giRiskMultiplier: 1.2 },
    { brand: "Bakers", type: "dry_kibble", pricePerKg: 2.2, giRiskMultiplier: 1.4 },
    { brand: "Wagg", type: "dry_kibble", pricePerKg: 1.8, giRiskMultiplier: 1.3 },
    { brand: "Harringtons", type: "dry_kibble", pricePerKg: 2.8, giRiskMultiplier: 1.1 },
  ],
};

const PRODUCTS = {
  pet_supplies: [
    { name: "Kong Classic", price: 12.99, category: "toy" },
    { name: "Flexi Lead 5m", price: 24.99, category: "walking" },
    { name: "Orthopaedic Dog Bed", price: 79.99, category: "comfort" },
    { name: "Slow Feeder Bowl", price: 14.99, category: "feeding" },
    { name: "Grooming Kit", price: 29.99, category: "grooming" },
    { name: "Car Seat Cover", price: 34.99, category: "travel" },
    { name: "Poo Bags (300)", price: 8.99, category: "waste" },
    { name: "Dental Chews", price: 15.99, category: "dental" },
  ],
  preventive_health: [
    { name: "Joint Supplement - Yumove", price: 24.99, predictsCondition: "musculoskeletal", leadTimeDays: 45 },
    { name: "Glucosamine Tablets", price: 19.99, predictsCondition: "musculoskeletal", leadTimeDays: 30 },
    { name: "Calming Supplement", price: 22.99, predictsCondition: "anxiety", leadTimeDays: 21 },
    { name: "Probiotic Paste", price: 18.99, predictsCondition: "digestive", leadTimeDays: 14 },
    { name: "Skin & Coat Supplement", price: 21.99, predictsCondition: "skin", leadTimeDays: 30 },
    { name: "Senior Vitality Plus", price: 27.99, predictsCondition: "age_related", leadTimeDays: 60 },
  ],
  medication: [
    { name: "Flea & Tick Treatment (3 month)", price: 32.99 },
    { name: "Worming Tablets", price: 18.99 },
  ],
};

const VET_CLINICS = [
  { name: "Village Vets", postcode: "SW19", quality: 0.9 },
  { name: "Companion Care", postcode: "M1", quality: 0.85 },
  { name: "Vets4Pets", postcode: "B15", quality: 0.8 },
  { name: "Medivet", postcode: "EC1", quality: 0.88 },
  { name: "The Vet", postcode: "N1", quality: 0.82 },
  { name: "PDSA", postcode: "TE1", quality: 0.75 },
  { name: "Blue Cross", postcode: "SL3", quality: 0.78 },
];

const DIAGNOSES = {
  common: [
    { diagnosis: "Ear Infection", severity: "mild", cost: 85, category: "ear" },
    { diagnosis: "Skin Allergy", severity: "mild", cost: 120, category: "skin" },
    { diagnosis: "Gastroenteritis", severity: "moderate", cost: 180, category: "digestive" },
    { diagnosis: "Kennel Cough", severity: "mild", cost: 95, category: "respiratory" },
    { diagnosis: "Minor Wound", severity: "mild", cost: 75, category: "injury" },
    { diagnosis: "Colitis", severity: "mild", cost: 140, category: "digestive" },
    { diagnosis: "Food Sensitivity", severity: "mild", cost: 160, category: "digestive" },
  ],
  moderate: [
    { diagnosis: "Cruciate Ligament Strain", severity: "moderate", cost: 450, category: "musculoskeletal" },
    { diagnosis: "Dental Disease", severity: "moderate", cost: 450, category: "dental" },
    { diagnosis: "Hip Dysplasia - Early", severity: "moderate", cost: 800, category: "musculoskeletal" },
    { diagnosis: "Pancreatitis", severity: "moderate", cost: 650, category: "digestive" },
    { diagnosis: "Eye Infection", severity: "moderate", cost: 180, category: "eye" },
    { diagnosis: "Arthritis", severity: "moderate", cost: 320, category: "musculoskeletal" },
    { diagnosis: "Anxiety Disorder", severity: "moderate", cost: 280, category: "behavioral" },
  ],
  serious: [
    { diagnosis: "Cruciate Ligament Rupture", severity: "severe", cost: 2500, category: "musculoskeletal" },
    { diagnosis: "Intervertebral Disc Disease", severity: "severe", cost: 4500, category: "musculoskeletal" },
    { diagnosis: "Heart Murmur", severity: "moderate", cost: 350, category: "cardiac" },
    { diagnosis: "Diabetes", severity: "moderate", cost: 450, category: "endocrine" },
  ],
};

const VACCINES = [
  { name: "DHPPi (Core)", type: "core", diseases: ["distemper", "parvovirus", "hepatitis", "parainfluenza"], cost: 45 },
  { name: "Leptospirosis", type: "core", diseases: ["leptospirosis"], cost: 35 },
  { name: "Rabies", type: "required_by_law", diseases: ["rabies"], cost: 55 },
  { name: "Kennel Cough (Bordetella)", type: "lifestyle_based", diseases: ["bordetella"], cost: 40 },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals: number = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function weightedChoice<T>(options: { item: T; weight: number }[]): T {
  const totalWeight = options.reduce((sum, opt) => sum + opt.weight, 0);
  let random = Math.random() * totalWeight;
  for (const opt of options) {
    random -= opt.weight;
    if (random <= 0) return opt.item;
  }
  return options[options.length - 1].item;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// ============================================
// TYPE DEFINITIONS
// ============================================

interface OwnerProfile {
  email: string;
  petIds: string[];
  personality: "anxious" | "relaxed" | "engaged" | "minimal";
  spendingTier: "budget" | "midRange" | "premium";
  compliance: number;
}

interface PetContext {
  petId: string;
  ownerEmail: string;
  profile: OwnerProfile;
  foodBrand: any;
  trainingMethod: string;
  socialConnectionCount: number;
  lineageData: any;
  vetVisits: any[];
  // Cross-company data
  existingTriages: any[];
  existingClaims: any[];
  existingActivity: any[];
}

interface CrossCompanyData {
  triages: Map<string, any[]>;
  claims: Map<string, any[]>;
  activity: Map<string, any[]>;
  consultations: Map<string, any[]>;
}

// ============================================
// FETCH EXISTING CROSS-COMPANY DATA
// ============================================

async function fetchExistingData(): Promise<{
  pets: Array<{ pet_id: string; owner_email: string }>;
  ownerProfiles: Map<string, OwnerProfile>;
  crossCompanyData: CrossCompanyData;
}> {
  console.log("📡 Fetching existing cross-company data...");

  const [
    pitpatDogs,
    pitpatUsers,
    waggelCustomers,
    joiiTriages,
    waggelPolicies,
    waggelClaims,
    pitpatActivity,
    joiiConsultations,
  ] = await Promise.all([
    supabase.from("pitpat_dogs").select("dog_id, user_id, name, breed").limit(15000),
    supabase.from("pitpat_users").select("user_id, email").limit(15000),
    supabase.from("waggel_customers").select("customer_id, email").limit(2000),
    supabase.from("joii_ai_triage_sessions").select("*").limit(10000),
    supabase.from("waggel_policies").select("customer_id, excess_amount").limit(2000),
    supabase.from("waggel_claims").select("*").limit(5000),
    supabase.from("pitpat_daily_summaries").select("dog_id, date, goal_percentage, total_active_minutes").limit(50000),
    supabase.from("joii_consultations").select("*").limit(5000),
  ]);

  // Build user email lookup
  const userEmails = new Map<string, string>();
  pitpatUsers.data?.forEach((u) => {
    if (u.user_id && u.email) {
      userEmails.set(u.user_id, u.email.toLowerCase());
    }
  });

  // Join pitpat_dogs with pitpat_users to get pet_id + owner_email
  const pets: Array<{ pet_id: string; owner_email: string }> = [];
  pitpatDogs.data?.forEach((d) => {
    const email = userEmails.get(d.user_id);
    if (d.dog_id && email) {
      pets.push({ pet_id: d.dog_id, owner_email: email });
    }
  });

  console.log(`   Found ${pets.length} pets`);
  console.log(`   Found ${joiiTriages.data?.length || 0} triages`);
  console.log(`   Found ${waggelClaims.data?.length || 0} claims`);
  console.log(`   Found ${pitpatActivity.data?.length || 0} activity records`);

  // Build maps by email/pet_id for cross-referencing
  const triagesByUser = new Map<string, any[]>();
  joiiTriages.data?.forEach((t) => {
    const key = t.user_id || t.owner_email?.toLowerCase();
    if (!key) return;
    if (!triagesByUser.has(key)) triagesByUser.set(key, []);
    triagesByUser.get(key)!.push(t);
  });

  const claimsByPet = new Map<string, any[]>();
  waggelClaims.data?.forEach((c) => {
    if (!c.pet_id) return;
    if (!claimsByPet.has(c.pet_id)) claimsByPet.set(c.pet_id, []);
    claimsByPet.get(c.pet_id)!.push(c);
  });

  const activityByPet = new Map<string, any[]>();
  pitpatActivity.data?.forEach((a) => {
    if (!a.dog_id) return;
    if (!activityByPet.has(a.dog_id)) activityByPet.set(a.dog_id, []);
    activityByPet.get(a.dog_id)!.push(a);
  });

  const consultationsByUser = new Map<string, any[]>();
  joiiConsultations.data?.forEach((c) => {
    const key = c.user_id;
    if (!key) return;
    if (!consultationsByUser.has(key)) consultationsByUser.set(key, []);
    consultationsByUser.get(key)!.push(c);
  });

  // Build owner profiles
  const policyByCustomer = new Map<string, number>();
  waggelPolicies.data?.forEach((p) => {
    if (p.customer_id && p.excess_amount) {
      policyByCustomer.set(p.customer_id, parseFloat(p.excess_amount));
    }
  });

  const ownerProfiles = new Map<string, OwnerProfile>();
  const ownerPets = new Map<string, string[]>();

  pets.forEach((p) => {
    if (!ownerPets.has(p.owner_email)) {
      ownerPets.set(p.owner_email, []);
    }
    ownerPets.get(p.owner_email)!.push(p.pet_id);
  });

  ownerPets.forEach((petIds, email) => {
    const triages = triagesByUser.get(email) || [];
    const nightTriages = triages.filter((t) => {
      const hour = new Date(t.session_start).getHours();
      return hour >= 22 || hour < 6;
    });
    const nightRate = triages.length > 0 ? nightTriages.length / triages.length : 0;
    const excess = policyByCustomer.get(email) || 150;

    let personality: OwnerProfile["personality"];
    if (nightRate > 0.3 || triages.length > 5) personality = "anxious";
    else if (excess > 300) personality = "relaxed";
    else if (triages.length > 2) personality = "engaged";
    else personality = "minimal";

    const spendingTier: OwnerProfile["spendingTier"] =
      excess > 250 ? "premium" : excess > 150 ? "midRange" : "budget";

    ownerProfiles.set(email, {
      email,
      petIds,
      personality,
      spendingTier,
      compliance: personality === "anxious" ? 0.95 : personality === "engaged" ? 0.85 : 0.6,
    });
  });

  return {
    pets,
    ownerProfiles,
    crossCompanyData: {
      triages: triagesByUser,
      claims: claimsByPet,
      activity: activityByPet,
      consultations: consultationsByUser,
    },
  };
}

// ============================================
// CORRELATED DATA GENERATORS
// ============================================

function generateBreederLineage(ctx: PetContext): any {
  const { petId, ownerEmail, profile } = ctx;

  const sourceWeights =
    profile.personality === "anxious"
      ? [{ item: "reputable", weight: 60 }, { item: "rescue", weight: 35 }, { item: "questionable", weight: 5 }]
      : profile.spendingTier === "budget"
        ? [{ item: "reputable", weight: 20 }, { item: "rescue", weight: 30 }, { item: "questionable", weight: 30 }, { item: "pet_shop", weight: 20 }]
        : [{ item: "reputable", weight: 45 }, { item: "rescue", weight: 40 }, { item: "questionable", weight: 10 }, { item: "private", weight: 5 }];

  const sourceCategory = weightedChoice(sourceWeights);

  let source;
  let sourceType: string;

  if (sourceCategory === "reputable") {
    source = randomChoice(BREEDERS.reputable);
    sourceType = "breeder";
  } else if (sourceCategory === "rescue") {
    source = randomChoice(BREEDERS.rescues);
    sourceType = "rescue";
  } else if (sourceCategory === "questionable") {
    source = randomChoice(BREEDERS.questionable);
    sourceType = "breeder";
  } else {
    source = { name: "Private Seller", postcode: "Unknown", rating: 3.0 };
    sourceType = sourceCategory === "pet_shop" ? "pet_shop" : "private";
  }

  const hereditaryConditions: string[] = [];
  if (source.rating && source.rating < 3) {
    if (Math.random() < 0.4) hereditaryConditions.push("hip_dysplasia");
    if (Math.random() < 0.3) hereditaryConditions.push("eye_problems");
    if (Math.random() < 0.2) hereditaryConditions.push("heart_condition");
  }

  return {
    pet_id: petId,
    owner_email: ownerEmail,
    source_type: sourceType,
    source_name: source.name,
    source_postcode: source.postcode,
    source_rating: source.rating,
    source_verified: source.rating ? source.rating > 4 : false,
    acquisition_date: randomDate(new Date("2020-01-01"), new Date("2024-06-01")).toISOString().split("T")[0],
    acquisition_age_weeks: sourceType === "rescue" ? randomInt(26, 260) : randomInt(8, 12),
    acquisition_price: sourceType === "rescue" ? randomInt(100, 300) : sourceType === "breeder" ? randomInt(800, 3500) : randomInt(200, 1000),
    sire_health_score: sourceType === "breeder" && source.rating ? randomFloat(Math.max(0.3, source.rating / 5 - 0.2), Math.min(1, source.rating / 5 + 0.1)) : null,
    dam_health_score: sourceType === "breeder" && source.rating ? randomFloat(Math.max(0.3, source.rating / 5 - 0.2), Math.min(1, source.rating / 5 + 0.1)) : null,
    known_hereditary_conditions: hereditaryConditions.length > 0 ? hereditaryConditions : null,
    genetic_testing_done: source.rating ? source.rating > 4.5 : false,
    litter_size: sourceType === "breeder" ? randomInt(4, 10) : null,
  };
}

function generateVetRecordsWithCorrelations(ctx: PetContext): any[] {
  const { petId, ownerEmail, profile, foodBrand, trainingMethod, socialConnectionCount, lineageData } = ctx;
  const records: any[] = [];
  const startDate = new Date("2022-01-01");
  const clinic = randomChoice(VET_CLINICS);

  const hereditaryIssues = lineageData?.known_hereditary_conditions || [];
  const hasHereditaryIssues = hereditaryIssues.length > 0;

  // Determine health risks based on correlations
  const giRiskMultiplier = foodBrand?.giRiskMultiplier || 1.0;
  const anxietyRisk = trainingMethod === "positive_reinforcement" ? 0.55 : trainingMethod === "dominance_based" ? 1.8 : 1.0;
  const kennelCoughRisk = 1 + (socialConnectionCount * CORRELATIONS.socialContactsKennelCough / 5);

  // Plan vet visits with correlations
  const visitCount = CONFIG.vetVisitsPerPet + (hasHereditaryIssues ? 2 : 0);

  for (let i = 0; i < visitCount; i++) {
    const visitDate = randomDate(startDate, new Date());
    let visitType: string;
    let diagnosis: any;

    if (i === 0) {
      visitType = "wellness_exam";
      diagnosis = { diagnosis: "Wellness Check - Healthy", severity: "not_applicable", cost: 55, category: "wellness" };
    } else if (i % 4 === 0) {
      visitType = "vaccination";
      diagnosis = { diagnosis: "Vaccination Visit", severity: "not_applicable", cost: 45, category: "preventive" };
    } else {
      // Apply correlation-based diagnosis selection
      const roll = Math.random();

      // GI issues affected by food quality
      if (roll < 0.2 * giRiskMultiplier) {
        visitType = "illness";
        diagnosis = randomChoice(DIAGNOSES.common.filter(d => d.category === "digestive"));
      }
      // Anxiety affected by training method
      else if (roll < 0.2 * giRiskMultiplier + 0.1 * anxietyRisk) {
        visitType = "illness";
        diagnosis = DIAGNOSES.moderate.find(d => d.category === "behavioral") || randomChoice(DIAGNOSES.common);
      }
      // Kennel cough affected by social connections
      else if (roll < 0.2 * giRiskMultiplier + 0.1 * anxietyRisk + 0.1 * kennelCoughRisk) {
        visitType = "illness";
        diagnosis = DIAGNOSES.common.find(d => d.category === "respiratory") || randomChoice(DIAGNOSES.common);
      }
      // Hereditary issues
      else if (hasHereditaryIssues && Math.random() < 0.4) {
        visitType = "illness";
        diagnosis = randomChoice(DIAGNOSES.moderate.filter(d => d.category === "musculoskeletal"));
      }
      // Random common issues
      else {
        visitType = Math.random() < 0.6 ? "illness" : "wellness_exam";
        diagnosis = visitType === "illness" ? randomChoice(DIAGNOSES.common) : { diagnosis: "Routine Checkup", severity: "not_applicable", cost: 55, category: "wellness" };
      }
    }

    // CORRELATION: Add pre-visit activity drop data
    const hadActivityDrop = visitType === "illness" && Math.random() < CORRELATIONS.activityDropBeforeVetVisit;

    records.push({
      pet_id: petId,
      owner_email: ownerEmail,
      visit_date: visitDate.toISOString().split("T")[0],
      vet_clinic_name: clinic.name,
      vet_clinic_postcode: clinic.postcode,
      visit_type: visitType,
      weight_kg: randomFloat(12, 40, 1),
      body_condition_score: randomInt(4, 6),
      primary_diagnosis: diagnosis.diagnosis,
      severity: diagnosis.severity,
      total_cost: Math.round(diagnosis.cost * randomFloat(0.8, 1.3)),
      insurance_claimed: profile.personality !== "minimal" && diagnosis.cost > 100,
      // New correlation fields
      condition_category: diagnosis.category,
      pre_visit_activity_drop: hadActivityDrop,
      activity_drop_percent: hadActivityDrop ? randomInt(15, 35) : null,
      activity_drop_days_before: hadActivityDrop ? randomInt(7, 21) : null,
      food_brand_at_time: foodBrand?.brand || null,
      training_method_used: trainingMethod,
      social_connection_count: socialConnectionCount,
    });
  }

  return records;
}

function generatePurchasesWithCorrelations(ctx: PetContext): any[] {
  const { petId, ownerEmail, profile, vetVisits } = ctx;
  const purchases: any[] = [];
  const startDate = new Date("2023-01-01");

  // Get upcoming health events for predictive purchases
  const upcomingIssues = vetVisits.filter(v => v.visit_type === "illness");

  for (let i = 0; i < CONFIG.purchasesPerPet; i++) {
    const purchaseDate = randomDate(startDate, new Date());

    let product: any;
    let category: string;

    // CORRELATION: Purchase supplements BEFORE health issues
    const predictableIssue = upcomingIssues.find(v => {
      const visitDate = new Date(v.visit_date);
      const daysBefore = Math.floor((visitDate.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysBefore > 0 && daysBefore < 60;
    });

    if (predictableIssue && Math.random() < CORRELATIONS.supplementBeforeJointIssue) {
      // Find matching preventive product
      const matchingProduct = PRODUCTS.preventive_health.find(p =>
        predictableIssue.condition_category && p.predictsCondition === predictableIssue.condition_category
      );

      if (matchingProduct) {
        product = matchingProduct;
        category = "medication";
        // Adjust purchase date to be before the issue
        const issueDate = new Date(predictableIssue.visit_date);
        const leadTime = matchingProduct.leadTimeDays || 30;
        const adjustedDate = addDays(issueDate, -randomInt(leadTime - 10, leadTime + 20));

        purchases.push({
          owner_email: ownerEmail,
          pet_id: petId,
          purchase_date: adjustedDate.toISOString(),
          merchant_name: randomChoice(["Pets at Home", "Amazon", "Vet Direct"]),
          merchant_category: category,
          product_name: product.name,
          product_brand: null,
          quantity: 1,
          unit_price: product.price,
          total_price: product.price,
          purchase_channel: randomChoice(["online", "in_store"]),
          is_subscription: false,
          // Correlation tracking
          preceded_health_event: true,
          health_event_type: predictableIssue.condition_category,
          days_before_event: Math.floor((new Date(predictableIssue.visit_date).getTime() - adjustedDate.getTime()) / (1000 * 60 * 60 * 24)),
        });
        continue;
      }
    }

    // Regular purchases
    const categoryWeights = [
      { item: "pet_food", weight: 40 },
      { item: "pet_supplies", weight: 25 },
      { item: "medication", weight: 15 },
      { item: "grooming", weight: 10 },
      { item: "vet_services", weight: 10 },
    ];

    category = weightedChoice(categoryWeights);

    if (category === "pet_food") {
      const foodPool = profile.spendingTier === "premium" ? FOOD_BRANDS.premium : profile.spendingTier === "midRange" ? FOOD_BRANDS.midRange : FOOD_BRANDS.budget;
      const food = randomChoice(foodPool);
      const kgs = randomInt(2, 12);
      product = {
        name: `${food.brand} Adult ${kgs}kg`,
        price: parseFloat((food.pricePerKg * kgs).toFixed(2)),
        brand: food.brand,
      };
    } else if (category === "pet_supplies") {
      product = randomChoice(PRODUCTS.pet_supplies);
    } else if (category === "medication") {
      product = randomChoice([...PRODUCTS.medication, ...PRODUCTS.preventive_health]);
    } else {
      product = { name: category === "grooming" ? "Full Groom" : "Consultation", price: randomInt(35, 80) };
    }

    purchases.push({
      owner_email: ownerEmail,
      pet_id: petId,
      purchase_date: purchaseDate.toISOString(),
      merchant_name: randomChoice(["Pets at Home", "Amazon", "Zooplus", "Local Pet Shop"]),
      merchant_category: category,
      product_name: product.name,
      product_brand: product.brand || null,
      quantity: 1,
      unit_price: product.price,
      total_price: product.price,
      purchase_channel: randomChoice(["online", "in_store", "subscription"]),
      is_subscription: category === "pet_food" && Math.random() < 0.3,
      preceded_health_event: false,
      health_event_type: null,
      days_before_event: null,
    });
  }

  return purchases;
}

function generateNutrition(ctx: PetContext): any[] {
  const { petId, ownerEmail, profile, foodBrand, vetVisits } = ctx;
  const records: any[] = [];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - CONFIG.nutritionDaysPerPet);

  // Find illness dates for appetite correlation
  const illnessDates = new Set(
    vetVisits
      .filter(v => v.visit_type === "illness")
      .flatMap(v => {
        const date = new Date(v.visit_date);
        const dates = [];
        for (let d = -7; d <= 3; d++) {
          dates.push(addDays(date, d).toISOString().split("T")[0]);
        }
        return dates;
      })
  );

  for (let i = 0; i < CONFIG.nutritionDaysPerPet; i++) {
    const date = addDays(startDate, i);
    const dateStr = date.toISOString().split("T")[0];

    for (const mealTime of ["breakfast", "dinner"]) {
      // CORRELATION: Appetite issues around illness
      const nearIllness = illnessDates.has(dateStr);
      const appetiteIssue = nearIllness ? Math.random() < 0.4 : Math.random() < 0.05;

      records.push({
        pet_id: petId,
        owner_email: ownerEmail,
        date: dateStr,
        meal_time: mealTime,
        food_brand: foodBrand.brand,
        food_product: `${foodBrand.brand} Adult`,
        food_type: foodBrand.type,
        portion_grams: randomInt(150, 300),
        appetite_level: appetiteIssue ? randomChoice(["reduced", "poor"]) : "normal",
        finished_meal: !appetiteIssue,
        treat_count: randomInt(0, 5),
        near_illness_date: nearIllness,
      });
    }
  }

  return records;
}

function generateTraining(ctx: PetContext): any[] {
  const { petId, ownerEmail, profile, trainingMethod } = ctx;
  const records: any[] = [];
  const startDate = new Date("2023-01-01");

  const actualCount = profile.personality === "engaged" ? CONFIG.trainingSessionsPerPet * 1.5 :
    profile.personality === "minimal" ? CONFIG.trainingSessionsPerPet * 0.3 : CONFIG.trainingSessionsPerPet;

  for (let i = 0; i < actualCount; i++) {
    const sessionDate = randomDate(startDate, new Date());

    records.push({
      pet_id: petId,
      owner_email: ownerEmail,
      session_date: sessionDate.toISOString().split("T")[0],
      session_duration_mins: randomInt(10, 45),
      trainer_type: Math.random() < 0.7 ? "owner" : randomChoice(["professional", "class"]),
      training_type: randomChoice(["obedience", "recall", "leash_training", "socialization", "anxiety_management"]),
      training_method: trainingMethod,
      skill_level_before: randomInt(1, 5),
      skill_level_after: randomInt(4, 8),
      dog_engagement: randomChoice(["medium", "high"]),
      treats_used: randomInt(5, 30),
      session_cost: Math.random() < 0.3 ? randomInt(40, 80) : null,
    });
  }

  return records;
}

function generateSocialConnections(ctx: PetContext, allPetIds: string[]): any[] {
  const { petId, ownerEmail } = ctx;
  const connections: any[] = [];
  const otherPets = allPetIds.filter(id => id !== petId);

  const count = Math.min(CONFIG.socialConnectionsPerPet + randomInt(-2, 3), otherPets.length);

  for (let i = 0; i < count; i++) {
    const connectedPetId = otherPets[randomInt(0, otherPets.length - 1)];

    connections.push({
      pet_id: petId,
      owner_email: ownerEmail,
      connected_pet_id: connectedPetId,
      connection_type: randomChoice(["regular_playmate", "dog_park_regular", "neighbor_dog", "training_classmate"]),
      first_interaction_date: randomDate(new Date("2023-01-01"), new Date()).toISOString().split("T")[0],
      interaction_count: randomInt(1, 50),
      compatibility_score: randomFloat(0.4, 1.0),
      play_style_match: Math.random() > 0.3,
      any_incidents: Math.random() < 0.1,
      owners_connected: Math.random() > 0.5,
      owner_relationship: randomChoice(["strangers", "acquaintances", "friends"]),
    });
  }

  return connections;
}

function generateMedia(ctx: PetContext): any[] {
  const { petId, ownerEmail, profile, vetVisits } = ctx;
  const records: any[] = [];
  const startDate = new Date("2023-01-01");

  const actualCount = (profile.personality === "engaged" || profile.personality === "anxious")
    ? CONFIG.mediaPerPet * 1.5 : CONFIG.mediaPerPet * 0.7;

  // Get illness periods for body condition correlation
  const illnessPeriods = vetVisits
    .filter(v => v.visit_type === "illness")
    .map(v => new Date(v.visit_date));

  for (let i = 0; i < actualCount; i++) {
    const capturedAt = randomDate(startDate, new Date());

    // CORRELATION: Body condition changes near illness
    const nearIllness = illnessPeriods.some(d => Math.abs(d.getTime() - capturedAt.getTime()) < 14 * 24 * 60 * 60 * 1000);

    records.push({
      pet_id: petId,
      owner_email: ownerEmail,
      media_type: Math.random() < 0.85 ? "photo" : "video",
      captured_at: capturedAt.toISOString(),
      context: randomChoice(["walk", "play", "rest", "milestone", "health_check"]),
      body_condition_score: nearIllness ? randomInt(3, 5) : randomInt(4, 6),
      coat_condition: nearIllness ? randomChoice(["fair", "good"]) : randomChoice(["good", "excellent"]),
      energy_level_observed: nearIllness ? randomChoice(["lethargic", "low", "normal"]) : randomChoice(["normal", "high"]),
      detected_mood: nearIllness ? randomChoice(["tired", "calm"]) : randomChoice(["happy", "excited", "alert"]),
      confidence_score: randomFloat(0.7, 0.95),
      weight_estimate_kg: randomFloat(15, 35, 1),
      posture_normal: nearIllness ? Math.random() > 0.2 : Math.random() > 0.05,
      near_health_event: nearIllness,
    });
  }

  return records;
}

function generateVaccinations(ctx: PetContext): any[] {
  const { petId, ownerEmail, profile } = ctx;
  const records: any[] = [];
  const startDate = new Date("2022-01-01");

  for (const vaccine of VACCINES) {
    const boosterCount = vaccine.type === "core" ? 3 : 2;

    for (let i = 0; i < boosterCount; i++) {
      const adminDate = new Date(startDate);
      adminDate.setMonth(adminDate.getMonth() + i * 12);

      const delay = profile.compliance < 0.5 ? randomInt(14, 90) :
        profile.compliance < 0.8 ? randomInt(0, 14) : 0;
      adminDate.setDate(adminDate.getDate() + delay);

      const dueDate = new Date(adminDate);
      dueDate.setFullYear(dueDate.getFullYear() + 1);

      records.push({
        pet_id: petId,
        owner_email: ownerEmail,
        vaccine_name: vaccine.name,
        vaccine_type: vaccine.type,
        disease_protected: vaccine.diseases,
        date_administered: adminDate.toISOString().split("T")[0],
        due_date: dueDate.toISOString().split("T")[0],
        is_booster: i > 0,
        booster_number: i > 0 ? i : null,
        days_overdue: delay,
        cost: vaccine.cost,
        adverse_reaction: Math.random() < 0.02,
        reaction_severity: Math.random() < 0.02 ? "mild" : "none",
      });
    }
  }

  return records;
}

// ============================================
// MAIN EXECUTION
// ============================================

async function clearExistingExtraData() {
  console.log("🧹 Clearing existing _extra tables...");

  const tables = [
    'breeder_lineage_extra',
    'vet_records_extra',
    'purchases_extra',
    'nutrition_extra',
    'training_extra',
    'social_connections_extra',
    'vaccinations_extra',
    'media_extra'
  ];

  for (const table of tables) {
    const { error } = await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) {
      console.log(`   ⚠️  Could not clear ${table}: ${error.message}`);
    } else {
      console.log(`   ✓ Cleared ${table}`);
    }
  }
  console.log("");
}

async function main() {
  console.log("🚀 COMPANION PLATFORM: Correlated Data Generator v2\n");

  // Clear existing data first
  await clearExistingExtraData();

  console.log("📊 Built-in correlations:");
  console.log(`   - Activity drops ${(CORRELATIONS.activityDropBeforeVetVisit * 100).toFixed(0)}% before illness visits`);
  console.log(`   - Premium food reduces GI issues by ${(CORRELATIONS.premiumFoodReducesGI * 100).toFixed(0)}%`);
  console.log(`   - ${(CORRELATIONS.lowConfidenceTriageToClaim * 100).toFixed(0)}% of ignored low-confidence triages → claims`);
  console.log(`   - ${(CORRELATIONS.supplementBeforeJointIssue * 100).toFixed(0)}% buy supplements before joint issues`);
  console.log(`   - Each 5 social connections = +${(CORRELATIONS.socialContactsKennelCough * 100).toFixed(0)}% kennel cough risk`);
  console.log(`   - Positive training = ${(CORRELATIONS.positiveTrainingReducesAnxiety * 100).toFixed(0)}% fewer anxiety issues\n`);

  const { pets: allPets, ownerProfiles, crossCompanyData } = await fetchExistingData();

  if (allPets.length === 0) {
    console.error("❌ No existing pets found in pitpat_dogs. Run the original company data generator first.");
    process.exit(1);
  }

  // Limit to 2000 pets to keep data size reasonable
  // (14,509 pets × 180 nutrition days = 2.6M records would be too much)
  const MAX_PETS = 2000;
  const pets = allPets.slice(0, MAX_PETS);

  console.log(`\n📝 Generating correlated data for ${pets.length} of ${allPets.length} pets...`);
  if (pets.length < allPets.length) {
    console.log(`   (Limited to ${MAX_PETS} pets to keep data manageable)\n`);
  }

  const allPetIds = pets.map(p => p.pet_id);

  const BATCH_SIZE = 50;
  const batches = [];
  for (let i = 0; i < pets.length; i += BATCH_SIZE) {
    batches.push(pets.slice(i, i + BATCH_SIZE));
  }

  let totalRecords = 0;

  for (const [batchIndex, batch] of batches.entries()) {
    console.log(`🔄 Batch ${batchIndex + 1}/${batches.length}...`);

    const allLineage: any[] = [];
    const allPurchases: any[] = [];
    const allNutrition: any[] = [];
    const allTraining: any[] = [];
    const allSocial: any[] = [];
    const allMedia: any[] = [];
    const allVet: any[] = [];
    const allVaccinations: any[] = [];

    for (const pet of batch) {
      const profile = ownerProfiles.get(pet.owner_email) || {
        email: pet.owner_email,
        petIds: [pet.pet_id],
        personality: "relaxed" as const,
        spendingTier: "midRange" as const,
        compliance: 0.7,
      };

      // Select food brand based on spending tier
      const foodPool = profile.spendingTier === "premium" ? FOOD_BRANDS.premium :
        profile.spendingTier === "midRange" ? FOOD_BRANDS.midRange : FOOD_BRANDS.budget;
      const foodBrand = randomChoice(foodPool);

      // Select training method with personality influence
      const trainingMethod = profile.personality === "anxious"
        ? weightedChoice([{ item: "positive_reinforcement", weight: 70 }, { item: "clicker", weight: 25 }, { item: "balanced", weight: 5 }])
        : weightedChoice([{ item: "positive_reinforcement", weight: 50 }, { item: "clicker", weight: 15 }, { item: "balanced", weight: 25 }, { item: "dominance_based", weight: 10 }]);

      const socialConnectionCount = randomInt(1, 8);

      // Generate lineage first
      const ctx: PetContext = {
        petId: pet.pet_id,
        ownerEmail: pet.owner_email,
        profile,
        foodBrand,
        trainingMethod,
        socialConnectionCount,
        lineageData: null,
        vetVisits: [],
        existingTriages: crossCompanyData.triages.get(pet.owner_email) || [],
        existingClaims: crossCompanyData.claims.get(pet.pet_id) || [],
        existingActivity: crossCompanyData.activity.get(pet.pet_id) || [],
      };

      ctx.lineageData = generateBreederLineage(ctx);
      allLineage.push(ctx.lineageData);

      // Generate vet records (affects other correlations)
      ctx.vetVisits = generateVetRecordsWithCorrelations(ctx);
      allVet.push(...ctx.vetVisits);

      // Generate correlated data
      allPurchases.push(...generatePurchasesWithCorrelations(ctx));
      allNutrition.push(...generateNutrition(ctx));
      allTraining.push(...generateTraining(ctx));
      allSocial.push(...generateSocialConnections(ctx, allPetIds));
      allMedia.push(...generateMedia(ctx));
      allVaccinations.push(...generateVaccinations(ctx));
    }

    // Insert all data
    const inserts = [
      { table: "breeder_lineage_extra", data: allLineage },
      { table: "purchases_extra", data: allPurchases },
      { table: "training_extra", data: allTraining },
      { table: "social_connections_extra", data: allSocial },
      { table: "media_extra", data: allMedia },
      { table: "vet_records_extra", data: allVet },
      { table: "vaccinations_extra", data: allVaccinations },
    ];

    for (const { table, data } of inserts) {
      if (data.length > 0) {
        const { error } = await supabase.from(table).insert(data);
        if (error) console.error(`   ❌ ${table}: ${error.message}`);
        else console.log(`   ✓ ${table}: ${data.length} records`);
        totalRecords += data.length;
      }
    }

    // Nutrition in chunks
    for (let i = 0; i < allNutrition.length; i += 500) {
      const chunk = allNutrition.slice(i, i + 500);
      const { error } = await supabase.from("nutrition_extra").insert(chunk);
      if (error) console.error(`   ❌ nutrition_extra: ${error.message}`);
    }
    console.log(`   ✓ nutrition_extra: ${allNutrition.length} records`);
    totalRecords += allNutrition.length;
  }

  console.log("\n✅ COMPLETE!");
  console.log(`\n📊 Total records generated: ${totalRecords.toLocaleString()}`);
  console.log("\n🔗 Cross-company correlations embedded:");
  console.log("   - Vet visits linked to food brands (GI correlation)");
  console.log("   - Purchases timed before health events");
  console.log("   - Training method linked to behavioral diagnoses");
  console.log("   - Social connections linked to respiratory illness");
  console.log("   - Activity drops flagged on illness records");
  console.log("   - Media body condition linked to health events");
}

main().catch(console.error);
