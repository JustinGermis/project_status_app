/**
 * COMPANION PLATFORM: Synthetic Data Generator
 *
 * Generates realistic, correlated data for all "_extra" tables
 * Data is designed to show meaningful cross-company patterns
 */

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Need service role for inserts
);

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  // How many records to generate per pet (averages)
  purchasesPerPet: 24, // ~2 years of monthly purchases
  nutritionDaysPerPet: 180, // 6 months of feeding records
  trainingSessionsPerPet: 15,
  socialConnectionsPerPet: 4,
  mediaPerPet: 30,
  vetVisitsPerPet: 6, // ~2 years
  vaccinationsPerPet: 8,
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
    { brand: "Orijen", type: "dry_kibble", pricePerKg: 8.5 },
    { brand: "Acana", type: "dry_kibble", pricePerKg: 7.2 },
    { brand: "Lily's Kitchen", type: "wet_canned", pricePerKg: 6.8 },
    { brand: "Butternut Box", type: "fresh_cooked", pricePerKg: 9.5 },
    { brand: "Different Dog", type: "fresh_cooked", pricePerKg: 8.9 },
  ],
  midRange: [
    { brand: "James Wellbeloved", type: "dry_kibble", pricePerKg: 4.5 },
    { brand: "Canagan", type: "dry_kibble", pricePerKg: 5.2 },
    { brand: "Forthglade", type: "wet_canned", pricePerKg: 4.8 },
    { brand: "Burns", type: "dry_kibble", pricePerKg: 4.2 },
  ],
  budget: [
    { brand: "Pedigree", type: "dry_kibble", pricePerKg: 2.5 },
    { brand: "Bakers", type: "dry_kibble", pricePerKg: 2.2 },
    { brand: "Wagg", type: "dry_kibble", pricePerKg: 1.8 },
    { brand: "Harringtons", type: "dry_kibble", pricePerKg: 2.8 },
  ],
};

const PRODUCTS = {
  pet_supplies: [
    { name: "Kong Classic", price: 12.99 },
    { name: "Flexi Lead 5m", price: 24.99 },
    { name: "Orthopaedic Dog Bed", price: 79.99 },
    { name: "Slow Feeder Bowl", price: 14.99 },
    { name: "Grooming Kit", price: 29.99 },
    { name: "Car Seat Cover", price: 34.99 },
    { name: "Poo Bags (300)", price: 8.99 },
    { name: "Dental Chews", price: 15.99 },
  ],
  accessories: [
    { name: "Reflective Collar", price: 18.99 },
    { name: "Harness - Anti-Pull", price: 32.99 },
    { name: "Raincoat", price: 29.99 },
    { name: "Winter Coat", price: 44.99 },
    { name: "Cooling Mat", price: 24.99 },
    { name: "Travel Water Bottle", price: 12.99 },
  ],
  medication: [
    { name: "Flea & Tick Treatment (3 month)", price: 32.99 },
    { name: "Worming Tablets", price: 18.99 },
    { name: "Joint Supplement", price: 24.99 },
    { name: "Calming Supplement", price: 19.99 },
    { name: "Probiotic", price: 22.99 },
  ],
};

const VET_CLINICS = [
  { name: "Village Vets", postcode: "SW19" },
  { name: "Companion Care", postcode: "M1" },
  { name: "Vets4Pets", postcode: "B15" },
  { name: "Medivet", postcode: "EC1" },
  { name: "The Vet", postcode: "N1" },
  { name: "PDSA", postcode: "TE1" },
  { name: "Blue Cross", postcode: "SL3" },
];

const DIAGNOSES = {
  common: [
    { diagnosis: "Ear Infection", severity: "mild", cost: 85 },
    { diagnosis: "Skin Allergy", severity: "mild", cost: 120 },
    { diagnosis: "Gastroenteritis", severity: "moderate", cost: 180 },
    { diagnosis: "Kennel Cough", severity: "mild", cost: 95 },
    { diagnosis: "Minor Wound", severity: "mild", cost: 75 },
  ],
  moderate: [
    { diagnosis: "Cruciate Ligament Injury", severity: "severe", cost: 2500 },
    { diagnosis: "Dental Disease", severity: "moderate", cost: 450 },
    { diagnosis: "Hip Dysplasia", severity: "moderate", cost: 800 },
    { diagnosis: "Pancreatitis", severity: "moderate", cost: 650 },
    { diagnosis: "Eye Infection", severity: "moderate", cost: 180 },
  ],
  serious: [
    { diagnosis: "Cancer - Mast Cell Tumor", severity: "severe", cost: 3500 },
    { diagnosis: "Intervertebral Disc Disease", severity: "severe", cost: 4500 },
    { diagnosis: "Heart Disease", severity: "severe", cost: 1200 },
    { diagnosis: "Diabetes", severity: "moderate", cost: 350 },
  ],
};

const VACCINES = [
  {
    name: "Distemper/Parvovirus (DHPPi)",
    type: "core",
    diseases: ["distemper", "parvovirus", "hepatitis", "parainfluenza"],
    cost: 45,
  },
  {
    name: "Leptospirosis",
    type: "core",
    diseases: ["leptospirosis"],
    cost: 35,
  },
  { name: "Rabies", type: "required_by_law", diseases: ["rabies"], cost: 55 },
  {
    name: "Kennel Cough (Bordetella)",
    type: "lifestyle_based",
    diseases: ["bordetella", "parainfluenza"],
    cost: 40,
  },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

function randomDate(start: Date, end: Date): Date {
  return new Date(
    start.getTime() + Math.random() * (end.getTime() - start.getTime())
  );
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

// Owner personality affects all their data
interface OwnerProfile {
  email: string;
  petIds: string[];
  personality: "anxious" | "relaxed" | "engaged" | "minimal";
  spendingTier: "budget" | "midRange" | "premium";
  compliance: number; // 0-1, affects vaccination timing, vet visits
}

function determineOwnerPersonality(
  triageCount: number,
  nightTriageRate: number,
  excessAmount: number
): OwnerProfile["personality"] {
  if (nightTriageRate > 0.3 || triageCount > 5) return "anxious";
  if (excessAmount > 300) return "relaxed";
  if (triageCount > 2) return "engaged";
  return "minimal";
}

// ============================================
// DATA GENERATORS
// ============================================

async function generateBreederLineage(
  petId: string,
  ownerEmail: string,
  profile: OwnerProfile
): Promise<any> {
  // Anxious owners more likely to research and get from reputable breeders
  // Budget owners more likely to use pet shops or questionable breeders
  const sourceWeights =
    profile.personality === "anxious"
      ? [
          { item: "reputable", weight: 60 },
          { item: "rescue", weight: 35 },
          { item: "questionable", weight: 5 },
        ]
      : profile.spendingTier === "budget"
        ? [
            { item: "reputable", weight: 20 },
            { item: "rescue", weight: 30 },
            { item: "questionable", weight: 30 },
            { item: "pet_shop", weight: 20 },
          ]
        : [
            { item: "reputable", weight: 45 },
            { item: "rescue", weight: 40 },
            { item: "questionable", weight: 10 },
            { item: "private", weight: 5 },
          ];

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
    source = { name: "Private Seller", postcode: "Unknown", rating: null };
    sourceType = sourceCategory === "pet_shop" ? "pet_shop" : "private";
  }

  const acquisitionDate = randomDate(
    new Date("2020-01-01"),
    new Date("2024-06-01")
  );

  // Bad breeders = more hereditary conditions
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
    acquisition_date: acquisitionDate.toISOString().split("T")[0],
    acquisition_age_weeks: sourceType === "rescue" ? randomInt(26, 260) : randomInt(8, 12),
    acquisition_price:
      sourceType === "rescue"
        ? randomInt(100, 300)
        : sourceType === "breeder"
          ? randomInt(800, 3500)
          : randomInt(200, 1000),
    sire_health_score:
      sourceType === "breeder" && source.rating
        ? randomFloat(source.rating / 5 - 0.2, Math.min(1, source.rating / 5 + 0.1))
        : null,
    dam_health_score:
      sourceType === "breeder" && source.rating
        ? randomFloat(source.rating / 5 - 0.2, Math.min(1, source.rating / 5 + 0.1))
        : null,
    known_hereditary_conditions:
      hereditaryConditions.length > 0 ? hereditaryConditions : null,
    genetic_testing_done: source.rating ? source.rating > 4.5 : false,
    litter_size: sourceType === "breeder" ? randomInt(4, 10) : null,
  };
}

async function generatePurchases(
  petId: string,
  ownerEmail: string,
  profile: OwnerProfile,
  count: number
): Promise<any[]> {
  const purchases: any[] = [];
  const startDate = new Date("2023-01-01");

  for (let i = 0; i < count; i++) {
    const purchaseDate = randomDate(startDate, new Date());
    const categoryWeights = [
      { item: "pet_food", weight: 40 },
      { item: "pet_supplies", weight: 25 },
      { item: "medication", weight: 15 },
      { item: "accessories", weight: 10 },
      { item: "grooming", weight: 5 },
      { item: "vet_services", weight: 5 },
    ];

    const category = weightedChoice(categoryWeights);

    let product: { name: string; price: number; brand?: string };
    let brand: string | null = null;

    if (category === "pet_food") {
      const foodPool =
        profile.spendingTier === "premium"
          ? FOOD_BRANDS.premium
          : profile.spendingTier === "midRange"
            ? FOOD_BRANDS.midRange
            : FOOD_BRANDS.budget;
      const food = randomChoice(foodPool);
      brand = food.brand;
      const kgs = randomInt(2, 12);
      product = {
        name: `${food.brand} ${food.type === "dry_kibble" ? "Dry Food" : "Wet Food"} ${kgs}kg`,
        price: parseFloat((food.pricePerKg * kgs).toFixed(2)),
      };
    } else if (category === "pet_supplies" || category === "accessories") {
      product = randomChoice(
        category === "pet_supplies" ? PRODUCTS.pet_supplies : PRODUCTS.accessories
      );
    } else if (category === "medication") {
      product = randomChoice(PRODUCTS.medication);
    } else {
      product = {
        name: category === "grooming" ? "Full Groom" : "Consultation",
        price: category === "grooming" ? randomInt(35, 65) : randomInt(40, 80),
      };
    }

    purchases.push({
      owner_email: ownerEmail,
      pet_id: petId,
      purchase_date: purchaseDate.toISOString(),
      merchant_name:
        category === "pet_food"
          ? randomChoice(["Pets at Home", "Amazon", "Zooplus", "Direct from Brand"])
          : randomChoice(["Pets at Home", "Amazon", "Pet Planet", "Local Pet Shop"]),
      merchant_category: category,
      product_name: product.name,
      product_brand: brand,
      quantity: 1,
      unit_price: product.price,
      total_price: product.price,
      purchase_channel: randomChoice(["online", "in_store", "subscription"]),
      is_subscription: category === "pet_food" && Math.random() < 0.3,
      rating_given: Math.random() < 0.3 ? randomInt(3, 5) : null,
    });
  }

  return purchases;
}

async function generateNutrition(
  petId: string,
  ownerEmail: string,
  profile: OwnerProfile,
  days: number
): Promise<any[]> {
  const records: any[] = [];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const foodPool =
    profile.spendingTier === "premium"
      ? FOOD_BRANDS.premium
      : profile.spendingTier === "midRange"
        ? FOOD_BRANDS.midRange
        : FOOD_BRANDS.budget;
  const primaryFood = randomChoice(foodPool);

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);

    // Two meals per day
    for (const mealTime of ["breakfast", "dinner"]) {
      // Occasional appetite issues
      const appetiteIssue = Math.random() < 0.05;

      records.push({
        pet_id: petId,
        owner_email: ownerEmail,
        date: date.toISOString().split("T")[0],
        meal_time: mealTime,
        food_brand: primaryFood.brand,
        food_product: `${primaryFood.brand} Adult`,
        food_type: primaryFood.type,
        portion_grams: randomInt(150, 300),
        appetite_level: appetiteIssue ? randomChoice(["reduced", "poor"]) : "normal",
        finished_meal: !appetiteIssue,
        treat_count: randomInt(0, 5),
      });
    }
  }

  return records;
}

async function generateTraining(
  petId: string,
  ownerEmail: string,
  profile: OwnerProfile,
  count: number
): Promise<any[]> {
  const records: any[] = [];
  const startDate = new Date("2023-01-01");

  // Engaged owners do more training
  const actualCount =
    profile.personality === "engaged"
      ? count * 1.5
      : profile.personality === "minimal"
        ? count * 0.3
        : count;

  const method = weightedChoice([
    { item: "positive_reinforcement", weight: 60 },
    { item: "clicker", weight: 20 },
    { item: "balanced", weight: 15 },
    { item: "relationship_based", weight: 5 },
  ]);

  for (let i = 0; i < actualCount; i++) {
    const sessionDate = randomDate(startDate, new Date());
    const type = randomChoice([
      "obedience",
      "recall",
      "leash_training",
      "socialization",
      "tricks",
    ]);

    records.push({
      pet_id: petId,
      owner_email: ownerEmail,
      session_date: sessionDate.toISOString().split("T")[0],
      session_duration_mins: randomInt(10, 45),
      trainer_type: Math.random() < 0.7 ? "owner" : randomChoice(["professional", "class"]),
      training_type: type,
      training_method: method,
      skill_level_before: randomInt(1, 5),
      skill_level_after: randomInt(4, 8),
      dog_engagement: randomChoice(["medium", "high"]),
      treats_used: randomInt(5, 30),
      session_cost: Math.random() < 0.3 ? randomInt(40, 80) : null,
    });
  }

  return records;
}

async function generateSocialConnections(
  petId: string,
  ownerEmail: string,
  allPetIds: string[],
  count: number
): Promise<any[]> {
  const connections: any[] = [];
  const otherPets = allPetIds.filter((id) => id !== petId);

  for (let i = 0; i < Math.min(count, otherPets.length); i++) {
    const connectedPetId = otherPets[randomInt(0, otherPets.length - 1)];

    connections.push({
      pet_id: petId,
      owner_email: ownerEmail,
      connected_pet_id: connectedPetId,
      connection_type: randomChoice([
        "regular_playmate",
        "dog_park_regular",
        "neighbor_dog",
        "training_classmate",
      ]),
      first_interaction_date: randomDate(new Date("2023-01-01"), new Date())
        .toISOString()
        .split("T")[0],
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

async function generateMedia(
  petId: string,
  ownerEmail: string,
  profile: OwnerProfile,
  count: number
): Promise<any[]> {
  const records: any[] = [];
  const startDate = new Date("2023-01-01");

  // Engaged owners take more photos
  const actualCount =
    profile.personality === "engaged" || profile.personality === "anxious"
      ? count * 1.5
      : count * 0.7;

  for (let i = 0; i < actualCount; i++) {
    const capturedAt = randomDate(startDate, new Date());

    records.push({
      pet_id: petId,
      owner_email: ownerEmail,
      media_type: Math.random() < 0.85 ? "photo" : "video",
      captured_at: capturedAt.toISOString(),
      context: randomChoice(["walk", "play", "rest", "milestone", "other"]),
      body_condition_score: randomInt(4, 6), // Most dogs are healthy range
      coat_condition: randomChoice(["good", "excellent"]),
      energy_level_observed: randomChoice(["normal", "high", "calm"]),
      detected_mood: randomChoice(["happy", "calm", "excited", "alert"]),
      confidence_score: randomFloat(0.7, 0.95),
      weight_estimate_kg: randomFloat(15, 35, 1),
      posture_normal: Math.random() > 0.05,
    });
  }

  return records;
}

async function generateVetRecords(
  petId: string,
  ownerEmail: string,
  profile: OwnerProfile,
  lineageData: any,
  count: number
): Promise<any[]> {
  const records: any[] = [];
  const startDate = new Date("2022-01-01");
  const clinic = randomChoice(VET_CLINICS);

  // Dogs from bad breeders have more health issues
  const hereditaryIssues = lineageData?.known_hereditary_conditions || [];
  const hasHereditaryIssues = hereditaryIssues.length > 0;

  for (let i = 0; i < count; i++) {
    const visitDate = randomDate(startDate, new Date());

    // Determine visit type and diagnosis
    let visitType: string;
    let diagnosis: any;

    if (i === 0) {
      visitType = "wellness_exam";
      diagnosis = { diagnosis: "Wellness Check - Healthy", severity: "not_applicable", cost: 55 };
    } else if (i % 3 === 0) {
      visitType = "vaccination";
      diagnosis = { diagnosis: "Vaccination Visit", severity: "not_applicable", cost: 45 };
    } else if (hasHereditaryIssues && Math.random() < 0.4) {
      visitType = "illness";
      diagnosis = randomChoice(DIAGNOSES.moderate);
    } else {
      visitType = randomChoice(["illness", "wellness_exam"]);
      diagnosis =
        visitType === "illness"
          ? randomChoice(DIAGNOSES.common)
          : { diagnosis: "Routine Checkup", severity: "not_applicable", cost: 55 };
    }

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
      total_cost: diagnosis.cost * randomFloat(0.8, 1.3),
      insurance_claimed: profile.personality !== "minimal" && diagnosis.cost > 100,
    });
  }

  return records;
}

async function generateVaccinations(
  petId: string,
  ownerEmail: string,
  profile: OwnerProfile,
  count: number
): Promise<any[]> {
  const records: any[] = [];
  const startDate = new Date("2022-01-01");

  for (const vaccine of VACCINES) {
    // Primary + boosters
    const boosterCount = vaccine.type === "core" ? 3 : 2;

    for (let i = 0; i < boosterCount; i++) {
      const adminDate = new Date(startDate);
      adminDate.setMonth(adminDate.getMonth() + i * 12);

      // Non-compliant owners have delays
      const delay =
        profile.compliance < 0.5
          ? randomInt(14, 90)
          : profile.compliance < 0.8
            ? randomInt(0, 14)
            : 0;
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

async function fetchExistingData(): Promise<{
  pets: Array<{ pet_id: string; owner_email: string }>;
  triageData: Map<string, { count: number; nightRate: number }>;
  policyData: Map<string, number>;
}> {
  // Fetch existing pets from multiple tables
  const [pitpatPets, waggelCustomers, joiiTriages, waggelPolicies] = await Promise.all([
    supabase.from("pitpat_pets").select("pet_id, owner_email").limit(1000),
    supabase.from("waggel_customers").select("customer_id, email").limit(1000),
    supabase.from("joii_ai_triage_sessions").select("user_id, session_start").limit(5000),
    supabase.from("waggel_policies").select("customer_id, excess_amount").limit(1000),
  ]);

  const pets: Array<{ pet_id: string; owner_email: string }> = [];

  // Combine pet data
  pitpatPets.data?.forEach((p) => {
    if (p.pet_id && p.owner_email) {
      pets.push({ pet_id: p.pet_id, owner_email: p.owner_email });
    }
  });

  // Build triage data map
  const triageData = new Map<string, { count: number; nightRate: number }>();
  const triageByUser = new Map<string, { total: number; night: number }>();

  joiiTriages.data?.forEach((t) => {
    if (!t.user_id) return;
    if (!triageByUser.has(t.user_id)) {
      triageByUser.set(t.user_id, { total: 0, night: 0 });
    }
    const data = triageByUser.get(t.user_id)!;
    data.total++;
    const hour = new Date(t.session_start).getHours();
    if (hour >= 22 || hour < 6) data.night++;
  });

  triageByUser.forEach((data, userId) => {
    triageData.set(userId, {
      count: data.total,
      nightRate: data.night / data.total,
    });
  });

  // Build policy data map
  const policyData = new Map<string, number>();
  waggelPolicies.data?.forEach((p) => {
    if (p.customer_id && p.excess_amount) {
      policyData.set(p.customer_id, parseFloat(p.excess_amount));
    }
  });

  return { pets, triageData, policyData };
}

async function main() {
  console.log("🚀 Starting Companion Extra Data Generation...\n");

  const { pets, triageData, policyData } = await fetchExistingData();
  console.log(`📊 Found ${pets.length} existing pets to enrich\n`);

  if (pets.length === 0) {
    console.log("⚠️  No existing pets found. Using sample data.");
    // Generate sample pets if none exist
    for (let i = 0; i < 100; i++) {
      pets.push({
        pet_id: `sample_pet_${i}`,
        owner_email: `owner${i}@example.com`,
      });
    }
  }

  const allPetIds = pets.map((p) => p.pet_id);

  // Group pets by owner
  const ownerPets = new Map<string, string[]>();
  pets.forEach((p) => {
    if (!ownerPets.has(p.owner_email)) {
      ownerPets.set(p.owner_email, []);
    }
    ownerPets.get(p.owner_email)!.push(p.pet_id);
  });

  // Generate profiles for each owner
  const ownerProfiles = new Map<string, OwnerProfile>();
  ownerPets.forEach((petIds, email) => {
    const triage = triageData.get(email) || { count: 0, nightRate: 0 };
    const excess = policyData.get(email) || 150;

    const personality = determineOwnerPersonality(triage.count, triage.nightRate, excess);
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

  console.log("📝 Generating data for each table...\n");

  // Process in batches
  const BATCH_SIZE = 50;
  const petBatches: Array<{ pet_id: string; owner_email: string }[]> = [];

  for (let i = 0; i < pets.length; i += BATCH_SIZE) {
    petBatches.push(pets.slice(i, i + BATCH_SIZE));
  }

  for (const [batchIndex, batch] of petBatches.entries()) {
    console.log(`\n🔄 Processing batch ${batchIndex + 1}/${petBatches.length}...`);

    const lineageRecords: any[] = [];
    const purchaseRecords: any[] = [];
    const nutritionRecords: any[] = [];
    const trainingRecords: any[] = [];
    const socialRecords: any[] = [];
    const mediaRecords: any[] = [];
    const vetRecords: any[] = [];
    const vaccinationRecords: any[] = [];

    for (const pet of batch) {
      const profile = ownerProfiles.get(pet.owner_email) || {
        email: pet.owner_email,
        petIds: [pet.pet_id],
        personality: "relaxed" as const,
        spendingTier: "midRange" as const,
        compliance: 0.7,
      };

      // Generate lineage first (affects other data)
      const lineage = await generateBreederLineage(pet.pet_id, pet.owner_email, profile);
      lineageRecords.push(lineage);

      // Generate other data
      purchaseRecords.push(
        ...(await generatePurchases(
          pet.pet_id,
          pet.owner_email,
          profile,
          CONFIG.purchasesPerPet
        ))
      );

      nutritionRecords.push(
        ...(await generateNutrition(
          pet.pet_id,
          pet.owner_email,
          profile,
          CONFIG.nutritionDaysPerPet
        ))
      );

      trainingRecords.push(
        ...(await generateTraining(
          pet.pet_id,
          pet.owner_email,
          profile,
          CONFIG.trainingSessionsPerPet
        ))
      );

      socialRecords.push(
        ...(await generateSocialConnections(
          pet.pet_id,
          pet.owner_email,
          allPetIds,
          CONFIG.socialConnectionsPerPet
        ))
      );

      mediaRecords.push(
        ...(await generateMedia(pet.pet_id, pet.owner_email, profile, CONFIG.mediaPerPet))
      );

      vetRecords.push(
        ...(await generateVetRecords(
          pet.pet_id,
          pet.owner_email,
          profile,
          lineage,
          CONFIG.vetVisitsPerPet
        ))
      );

      vaccinationRecords.push(
        ...(await generateVaccinations(
          pet.pet_id,
          pet.owner_email,
          profile,
          CONFIG.vaccinationsPerPet
        ))
      );
    }

    // Insert batch data
    console.log(`   📌 Inserting ${lineageRecords.length} lineage records...`);
    await supabase.from("breeder_lineage_extra").insert(lineageRecords);

    console.log(`   📌 Inserting ${purchaseRecords.length} purchase records...`);
    await supabase.from("purchases_extra").insert(purchaseRecords);

    console.log(`   📌 Inserting ${nutritionRecords.length} nutrition records...`);
    // Insert nutrition in smaller chunks (lots of records)
    for (let i = 0; i < nutritionRecords.length; i += 500) {
      await supabase.from("nutrition_extra").insert(nutritionRecords.slice(i, i + 500));
    }

    console.log(`   📌 Inserting ${trainingRecords.length} training records...`);
    await supabase.from("training_extra").insert(trainingRecords);

    console.log(`   📌 Inserting ${socialRecords.length} social records...`);
    await supabase.from("social_connections_extra").insert(socialRecords);

    console.log(`   📌 Inserting ${mediaRecords.length} media records...`);
    await supabase.from("media_extra").insert(mediaRecords);

    console.log(`   📌 Inserting ${vetRecords.length} vet records...`);
    await supabase.from("vet_records_extra").insert(vetRecords);

    console.log(`   📌 Inserting ${vaccinationRecords.length} vaccination records...`);
    await supabase.from("vaccinations_extra").insert(vaccinationRecords);
  }

  console.log("\n✅ Data generation complete!");
  console.log("\n📊 Summary:");
  console.log(`   - Pets enriched: ${pets.length}`);
  console.log(`   - Owner profiles: ${ownerProfiles.size}`);
  console.log(`   - Tables populated: 8`);
}

main().catch(console.error);
