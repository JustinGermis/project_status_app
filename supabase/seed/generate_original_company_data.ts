/**
 * ORIGINAL COMPANY DATA: Seed Generator
 *
 * Generates realistic data for the 4 original company tables:
 * - PitPat (activity tracking)
 * - Waggel (pet insurance)
 * - Joii (AI triage & consultations)
 * - Biscuit (dog walking)
 *
 * This MUST be run BEFORE generate_companion_extra_data.ts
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
  totalPets: 500,
  activityDaysPerPet: 180,
  claimsPerCustomer: 3,
  triagesPerUser: 4,
  consultationsPerUser: 2,
  walksPerPet: 50,
};

// ============================================
// DATA POOLS
// ============================================

const FIRST_NAMES = [
  "Max", "Bella", "Charlie", "Luna", "Cooper", "Daisy", "Buddy", "Sadie",
  "Rocky", "Molly", "Duke", "Bailey", "Bear", "Maggie", "Tucker", "Sophie",
  "Jack", "Chloe", "Oliver", "Lucy", "Zeus", "Penny", "Leo", "Zoey",
  "Milo", "Stella", "Winston", "Lily", "Bentley", "Coco", "Bruno", "Ruby",
  "Finn", "Rosie", "Murphy", "Gracie", "Jasper", "Ellie", "Oscar", "Millie",
  "Archie", "Nala", "Thor", "Piper", "Gus", "Willow", "Sam", "Harley"
];

const BREEDS = [
  "Labrador Retriever", "French Bulldog", "Golden Retriever", "German Shepherd",
  "Poodle", "Bulldog", "Beagle", "Rottweiler", "Dachshund", "Yorkshire Terrier",
  "Boxer", "Cavalier King Charles Spaniel", "Siberian Husky", "Doberman",
  "Great Dane", "Shih Tzu", "Border Collie", "Cocker Spaniel", "Bernese Mountain Dog",
  "Pug", "Vizsla", "Australian Shepherd", "Pembroke Welsh Corgi", "Maltese",
  "Miniature Schnauzer", "Chihuahua", "Bichon Frise", "Shetland Sheepdog",
  "Staffordshire Bull Terrier", "Jack Russell Terrier", "Mixed Breed"
];

const CLAIM_CONDITIONS = [
  { condition: "Gastroenteritis", category: "Digestive", avgCost: 450 },
  { condition: "Ear Infection", category: "Ear", avgCost: 180 },
  { condition: "Skin Allergy", category: "Skin", avgCost: 320 },
  { condition: "Cruciate Ligament", category: "Musculoskeletal", avgCost: 2800 },
  { condition: "Dental Disease", category: "Dental", avgCost: 650 },
  { condition: "Gastric Upset", category: "Digestive", avgCost: 280 },
  { condition: "Eye Infection", category: "Eye", avgCost: 220 },
  { condition: "Kennel Cough", category: "Respiratory", avgCost: 190 },
  { condition: "Arthritis", category: "Musculoskeletal", avgCost: 420 },
  { condition: "Colitis", category: "Digestive", avgCost: 350 },
  { condition: "Foreign Body Ingestion", category: "Emergency", avgCost: 1200 },
  { condition: "Pancreatitis", category: "Digestive", avgCost: 890 },
  { condition: "Urinary Tract Infection", category: "Urinary", avgCost: 280 },
  { condition: "Hot Spot", category: "Skin", avgCost: 180 },
  { condition: "Anxiety Related", category: "Behavioral", avgCost: 340 },
];

const TRIAGE_SYMPTOMS = [
  { symptom: "vomiting", urgency: "medium", action: "monitor" },
  { symptom: "diarrhea", urgency: "medium", action: "monitor" },
  { symptom: "lethargy", urgency: "medium", action: "vet_visit" },
  { symptom: "loss_of_appetite", urgency: "low", action: "monitor" },
  { symptom: "limping", urgency: "medium", action: "vet_visit" },
  { symptom: "excessive_scratching", urgency: "low", action: "monitor" },
  { symptom: "coughing", urgency: "medium", action: "vet_visit" },
  { symptom: "eye_discharge", urgency: "low", action: "monitor" },
  { symptom: "ear_shaking", urgency: "low", action: "monitor" },
  { symptom: "breathing_difficulty", urgency: "high", action: "emergency" },
  { symptom: "seizure", urgency: "high", action: "emergency" },
  { symptom: "bleeding", urgency: "high", action: "emergency" },
  { symptom: "collapse", urgency: "high", action: "emergency" },
];

const UK_POSTCODES = [
  "SW1A", "W1K", "EC1V", "N1", "E1", "SE1", "NW1", "WC1A", "SW3", "W2",
  "M1", "M2", "M20", "M3", "L1", "L2", "L8", "B1", "B15", "B29",
  "LS1", "LS2", "S1", "S10", "NE1", "NE6", "G1", "G12", "EH1", "CF10",
  "BS1", "BS8", "BA1", "OX1", "CB1", "NG1", "LE1", "CV1"
];

// ============================================
// HELPERS
// ============================================

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals: number = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function generateEmail(firstName: string, index: number): string {
  const domains = ["gmail.com", "outlook.com", "yahoo.co.uk", "hotmail.com", "icloud.com"];
  return `${firstName.toLowerCase()}${index}@${randomChoice(domains)}`;
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// ============================================
// GENERATORS
// ============================================

interface PetOwner {
  email: string;
  customerId: string;
  firstName: string;
  lastName: string;
  postcode: string;
  pets: PetData[];
}

interface PetData {
  petId: string;
  name: string;
  breed: string;
  dateOfBirth: Date;
  weight: number;
  gender: string;
}

function generateOwnersAndPets(): PetOwner[] {
  const owners: PetOwner[] = [];
  let petIndex = 0;

  // Create owners with 1-3 pets each
  while (petIndex < CONFIG.totalPets) {
    const firstName = randomChoice(FIRST_NAMES);
    const lastName = randomChoice(["Smith", "Jones", "Williams", "Brown", "Taylor", "Davies", "Wilson", "Evans", "Thomas", "Roberts", "Johnson", "Walker", "Wright", "Thompson", "White", "Robinson", "Hall", "Green", "Martin", "Wood"]);

    const owner: PetOwner = {
      email: generateEmail(firstName, owners.length),
      customerId: generateUUID(),
      firstName,
      lastName,
      postcode: randomChoice(UK_POSTCODES),
      pets: [],
    };

    const numPets = Math.min(randomInt(1, 3), CONFIG.totalPets - petIndex);

    for (let i = 0; i < numPets; i++) {
      const petName = randomChoice(FIRST_NAMES.filter(n => n !== firstName));
      const breed = randomChoice(BREEDS);

      owner.pets.push({
        petId: `pet_${petIndex.toString().padStart(4, '0')}`,
        name: petName,
        breed,
        dateOfBirth: randomDate(new Date("2015-01-01"), new Date("2023-06-01")),
        weight: randomFloat(3, 45, 1),
        gender: Math.random() < 0.5 ? "male" : "female",
      });

      petIndex++;
    }

    owners.push(owner);
  }

  return owners;
}

async function generatePitPatData(owners: PetOwner[]): Promise<void> {
  console.log("\n🐕 Generating PitPat data...");

  const pets: any[] = [];
  const dailySummaries: any[] = [];

  for (const owner of owners) {
    for (const pet of owner.pets) {
      // PitPat pet record
      pets.push({
        pet_id: pet.petId,
        owner_email: owner.email,
        name: pet.name,
        breed: pet.breed,
        date_of_birth: pet.dateOfBirth.toISOString().split("T")[0],
        weight_kg: pet.weight,
        gender: pet.gender,
        activity_goal_minutes: randomInt(30, 90),
        created_at: randomDate(new Date("2022-01-01"), new Date("2023-06-01")).toISOString(),
      });

      // Daily activity summaries
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - CONFIG.activityDaysPerPet);

      // Base activity level varies by dog
      const baseActivity = randomInt(40, 100);

      for (let day = 0; day < CONFIG.activityDaysPerPet; day++) {
        const date = addDays(startDate, day);

        // Simulate some activity drops (for illness correlation)
        let activityModifier = 1.0;
        if (Math.random() < 0.05) {
          // 5% chance of starting a "drop period"
          activityModifier = randomFloat(0.5, 0.8);
        }

        const totalActive = Math.round(baseActivity * activityModifier * randomFloat(0.8, 1.2));
        const goal = randomInt(30, 90);

        dailySummaries.push({
          dog_id: pet.petId,
          date: date.toISOString().split("T")[0],
          total_active_minutes: totalActive,
          goal_minutes: goal,
          goal_percentage: Math.round((totalActive / goal) * 100),
          rest_minutes: randomInt(600, 900),
          walk_count: randomInt(1, 4),
          longest_walk_minutes: randomInt(15, 60),
        });
      }
    }
  }

  // Insert pets
  console.log(`   Inserting ${pets.length} pets...`);
  for (let i = 0; i < pets.length; i += 500) {
    const chunk = pets.slice(i, i + 500);
    const { error } = await supabase.from("pitpat_pets").insert(chunk);
    if (error) console.error(`   ❌ pitpat_pets: ${error.message}`);
  }
  console.log(`   ✓ pitpat_pets: ${pets.length} records`);

  // Insert daily summaries
  console.log(`   Inserting ${dailySummaries.length} daily summaries...`);
  for (let i = 0; i < dailySummaries.length; i += 1000) {
    const chunk = dailySummaries.slice(i, i + 1000);
    const { error } = await supabase.from("pitpat_daily_summaries").insert(chunk);
    if (error) console.error(`   ❌ pitpat_daily_summaries: ${error.message}`);
  }
  console.log(`   ✓ pitpat_daily_summaries: ${dailySummaries.length} records`);
}

async function generateWaggelData(owners: PetOwner[]): Promise<void> {
  console.log("\n🛡️ Generating Waggel data...");

  const customers: any[] = [];
  const waggelPets: any[] = [];
  const policies: any[] = [];
  const claims: any[] = [];

  for (const owner of owners) {
    // Customer record
    const customerId = owner.customerId;
    customers.push({
      customer_id: customerId,
      email: owner.email,
      first_name: owner.firstName,
      last_name: owner.lastName,
      postcode: owner.postcode,
      phone: `07${randomInt(100000000, 999999999)}`,
      created_at: randomDate(new Date("2021-01-01"), new Date("2023-01-01")).toISOString(),
    });

    for (const pet of owner.pets) {
      // Waggel pet record
      waggelPets.push({
        pet_id: pet.petId,
        customer_id: customerId,
        name: pet.name,
        species: "dog",
        breed: pet.breed,
        date_of_birth: pet.dateOfBirth.toISOString().split("T")[0],
        gender: pet.gender,
        neutered: Math.random() < 0.7,
        microchip_number: `9${randomInt(10000000000000, 99999999999999)}`,
      });

      // Policy record
      const policyStart = randomDate(new Date("2022-01-01"), new Date("2023-06-01"));
      const excessAmount = randomChoice([100, 150, 200, 250, 300]);
      const premiumMonthly = randomFloat(15, 45, 2);

      policies.push({
        policy_id: generateUUID(),
        customer_id: customerId,
        pet_id: pet.petId,
        policy_type: randomChoice(["accident_only", "time_limited", "lifetime"]),
        start_date: policyStart.toISOString().split("T")[0],
        end_date: addDays(policyStart, 365).toISOString().split("T")[0],
        premium_monthly: premiumMonthly,
        excess_amount: excessAmount,
        annual_limit: randomChoice([3000, 5000, 7500, 10000]),
        status: "active",
      });

      // Claims (some pets have none, some have several)
      const numClaims = Math.random() < 0.6 ? randomInt(0, CONFIG.claimsPerCustomer) : 0;

      for (let c = 0; c < numClaims; c++) {
        const condition = randomChoice(CLAIM_CONDITIONS);
        const claimAmount = Math.round(condition.avgCost * randomFloat(0.5, 1.5));
        const claimDate = randomDate(policyStart, new Date());

        claims.push({
          claim_id: generateUUID(),
          policy_id: policies[policies.length - 1].policy_id,
          pet_id: pet.petId,
          claim_date: claimDate.toISOString().split("T")[0],
          condition: condition.condition,
          condition_category: condition.category,
          treatment_date: claimDate.toISOString().split("T")[0],
          vet_name: randomChoice(["Village Vets", "Companion Care", "Vets4Pets", "Medivet", "The Vet"]),
          claim_amount: claimAmount,
          settlement_amount: Math.round(Math.max(0, claimAmount - excessAmount) * 0.9),
          status: randomChoice(["approved", "approved", "approved", "pending", "rejected"]),
          submitted_at: addDays(claimDate, randomInt(1, 7)).toISOString(),
        });
      }
    }
  }

  // Insert customers
  console.log(`   Inserting ${customers.length} customers...`);
  for (let i = 0; i < customers.length; i += 500) {
    const chunk = customers.slice(i, i + 500);
    const { error } = await supabase.from("waggel_customers").insert(chunk);
    if (error) console.error(`   ❌ waggel_customers: ${error.message}`);
  }
  console.log(`   ✓ waggel_customers: ${customers.length} records`);

  // Insert pets
  console.log(`   Inserting ${waggelPets.length} pets...`);
  for (let i = 0; i < waggelPets.length; i += 500) {
    const chunk = waggelPets.slice(i, i + 500);
    const { error } = await supabase.from("waggel_pets").insert(chunk);
    if (error) console.error(`   ❌ waggel_pets: ${error.message}`);
  }
  console.log(`   ✓ waggel_pets: ${waggelPets.length} records`);

  // Insert policies
  console.log(`   Inserting ${policies.length} policies...`);
  for (let i = 0; i < policies.length; i += 500) {
    const chunk = policies.slice(i, i + 500);
    const { error } = await supabase.from("waggel_policies").insert(chunk);
    if (error) console.error(`   ❌ waggel_policies: ${error.message}`);
  }
  console.log(`   ✓ waggel_policies: ${policies.length} records`);

  // Insert claims
  console.log(`   Inserting ${claims.length} claims...`);
  for (let i = 0; i < claims.length; i += 500) {
    const chunk = claims.slice(i, i + 500);
    const { error } = await supabase.from("waggel_claims").insert(chunk);
    if (error) console.error(`   ❌ waggel_claims: ${error.message}`);
  }
  console.log(`   ✓ waggel_claims: ${claims.length} records`);
}

async function generateJoiiData(owners: PetOwner[]): Promise<void> {
  console.log("\n🩺 Generating Joii data...");

  const triages: any[] = [];
  const consultations: any[] = [];

  for (const owner of owners) {
    // Some users have more triages (anxious owners)
    const numTriages = Math.random() < 0.3 ? randomInt(0, CONFIG.triagesPerUser * 2) : randomInt(0, CONFIG.triagesPerUser);

    for (let t = 0; t < numTriages; t++) {
      const pet = randomChoice(owner.pets);
      const symptom = randomChoice(TRIAGE_SYMPTOMS);
      const sessionStart = randomDate(new Date("2023-01-01"), new Date());
      const confidence = randomFloat(0.3, 0.95);

      triages.push({
        session_id: generateUUID(),
        user_id: owner.email,
        pet_id: pet.petId,
        pet_name: pet.name,
        pet_species: "dog",
        pet_breed: pet.breed,
        session_start: sessionStart.toISOString(),
        session_end: addDays(sessionStart, 0).toISOString(),
        primary_symptom: symptom.symptom,
        symptom_duration: randomChoice(["less_than_24h", "1_3_days", "3_7_days", "over_1_week"]),
        confidence: confidence,
        urgency_level: symptom.urgency,
        recommended_action: symptom.action,
        user_followed_advice: Math.random() < 0.7,
        ended_in_vet_visit: symptom.urgency === "high" || (symptom.action === "vet_visit" && Math.random() < 0.6),
      });
    }

    // Consultations (video calls with vets)
    const numConsults = randomInt(0, CONFIG.consultationsPerUser);

    for (let c = 0; c < numConsults; c++) {
      const pet = randomChoice(owner.pets);
      const consultDate = randomDate(new Date("2023-01-01"), new Date());

      consultations.push({
        consultation_id: generateUUID(),
        user_id: owner.email,
        pet_id: pet.petId,
        pet_name: pet.name,
        vet_name: randomChoice(["Dr. Sarah Wilson", "Dr. James Chen", "Dr. Emma Brown", "Dr. Michael Davis"]),
        consultation_type: randomChoice(["general", "follow_up", "second_opinion", "emergency"]),
        scheduled_at: consultDate.toISOString(),
        started_at: consultDate.toISOString(),
        ended_at: addDays(consultDate, 0).toISOString(),
        duration_minutes: randomInt(10, 30),
        symptoms_discussed: randomChoice(TRIAGE_SYMPTOMS.map(s => s.symptom)),
        diagnosis: randomChoice(CLAIM_CONDITIONS).condition,
        prescription_given: Math.random() < 0.4,
        follow_up_required: Math.random() < 0.3,
        satisfaction_rating: randomInt(3, 5),
      });
    }
  }

  // Insert triages
  console.log(`   Inserting ${triages.length} triages...`);
  for (let i = 0; i < triages.length; i += 500) {
    const chunk = triages.slice(i, i + 500);
    const { error } = await supabase.from("joii_ai_triage_sessions").insert(chunk);
    if (error) console.error(`   ❌ joii_ai_triage_sessions: ${error.message}`);
  }
  console.log(`   ✓ joii_ai_triage_sessions: ${triages.length} records`);

  // Insert consultations
  console.log(`   Inserting ${consultations.length} consultations...`);
  for (let i = 0; i < consultations.length; i += 500) {
    const chunk = consultations.slice(i, i + 500);
    const { error } = await supabase.from("joii_consultations").insert(chunk);
    if (error) console.error(`   ❌ joii_consultations: ${error.message}`);
  }
  console.log(`   ✓ joii_consultations: ${consultations.length} records`);
}

async function generateBiscuitData(owners: PetOwner[]): Promise<void> {
  console.log("\n🦴 Generating Biscuit data...");

  const activities: any[] = [];
  const walkerNames = ["Tom", "Sarah", "Mike", "Emma", "Jake", "Lucy", "Chris", "Amy"];

  for (const owner of owners) {
    // Only some owners use walking services
    if (Math.random() < 0.4) continue;

    for (const pet of owner.pets) {
      const numWalks = randomInt(10, CONFIG.walksPerPet);

      for (let w = 0; w < numWalks; w++) {
        const walkDate = randomDate(new Date("2023-01-01"), new Date());

        activities.push({
          activity_id: generateUUID(),
          pet_id: pet.petId,
          owner_email: owner.email,
          pet_name: pet.name,
          activity_type: randomChoice(["walk", "walk", "walk", "group_walk", "park_visit"]),
          walker_name: randomChoice(walkerNames),
          scheduled_start: walkDate.toISOString(),
          actual_start: walkDate.toISOString(),
          actual_end: addDays(walkDate, 0).toISOString(),
          duration_minutes: randomInt(30, 90),
          distance_km: randomFloat(1, 5, 1),
          route_name: randomChoice(["Park Loop", "River Walk", "Village Circuit", "Forest Trail", "Beach Route"]),
          weather_conditions: randomChoice(["sunny", "cloudy", "light_rain", "windy"]),
          behavior_notes: randomChoice([
            "Great walk! Very friendly with other dogs.",
            "A bit tired today, took it slow.",
            "Full of energy, ran the whole time.",
            "Good recall practice.",
            "Met some new friends at the park.",
            null,
          ]),
          poop_count: randomInt(1, 3),
          rating: randomInt(4, 5),
        });
      }
    }
  }

  // Insert activities
  console.log(`   Inserting ${activities.length} activities...`);
  for (let i = 0; i < activities.length; i += 500) {
    const chunk = activities.slice(i, i + 500);
    const { error } = await supabase.from("biscuit_activities").insert(chunk);
    if (error) console.error(`   ❌ biscuit_activities: ${error.message}`);
  }
  console.log(`   ✓ biscuit_activities: ${activities.length} records`);
}

// ============================================
// MAIN EXECUTION
// ============================================

async function main() {
  console.log("🚀 ORIGINAL COMPANY DATA: Seed Generator\n");
  console.log("This generates the base data for PitPat, Waggel, Joii, and Biscuit.");
  console.log("Run this BEFORE generate_companion_extra_data.ts\n");

  console.log("📊 Configuration:");
  console.log(`   - Total pets: ${CONFIG.totalPets}`);
  console.log(`   - Activity days per pet: ${CONFIG.activityDaysPerPet}`);
  console.log(`   - Claims per customer: up to ${CONFIG.claimsPerCustomer}`);
  console.log(`   - Triages per user: up to ${CONFIG.triagesPerUser}`);
  console.log(`   - Walks per pet: up to ${CONFIG.walksPerPet}`);

  // Generate owner/pet structure first
  console.log("\n👥 Generating owners and pets...");
  const owners = generateOwnersAndPets();
  console.log(`   Created ${owners.length} owners with ${owners.reduce((sum, o) => sum + o.pets.length, 0)} pets`);

  // Generate each company's data
  await generatePitPatData(owners);
  await generateWaggelData(owners);
  await generateJoiiData(owners);
  await generateBiscuitData(owners);

  console.log("\n✅ COMPLETE!");
  console.log("\n📋 Next steps:");
  console.log("   1. Run: npx tsx generate_companion_extra_data.ts");
  console.log("   2. This will create correlated data in the _extra tables");
}

main().catch(console.error);
