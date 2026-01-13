-- ============================================
-- ORIGINAL COMPANY TABLES
-- These simulate data from the 4 pet companies
-- ============================================

-- ============================================
-- 1. PITPAT (Activity Tracking)
-- ============================================

CREATE TABLE IF NOT EXISTS pitpat_pets (
  pet_id TEXT PRIMARY KEY,
  owner_email TEXT NOT NULL,
  name TEXT NOT NULL,
  breed TEXT,
  date_of_birth DATE,
  weight_kg DECIMAL(5,2),
  gender TEXT CHECK (gender IN ('male', 'female')),
  activity_goal_minutes INTEGER DEFAULT 60,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pitpat_pets_owner ON pitpat_pets(owner_email);

CREATE TABLE IF NOT EXISTS pitpat_daily_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dog_id TEXT NOT NULL REFERENCES pitpat_pets(pet_id),
  date DATE NOT NULL,
  total_active_minutes INTEGER NOT NULL,
  goal_minutes INTEGER,
  goal_percentage INTEGER,
  rest_minutes INTEGER,
  walk_count INTEGER,
  longest_walk_minutes INTEGER,
  UNIQUE(dog_id, date)
);

CREATE INDEX idx_pitpat_daily_dog ON pitpat_daily_summaries(dog_id);
CREATE INDEX idx_pitpat_daily_date ON pitpat_daily_summaries(date);

-- ============================================
-- 2. WAGGEL (Pet Insurance)
-- ============================================

CREATE TABLE IF NOT EXISTS waggel_customers (
  customer_id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  postcode TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_waggel_customers_email ON waggel_customers(email);

CREATE TABLE IF NOT EXISTS waggel_pets (
  pet_id TEXT PRIMARY KEY,
  customer_id TEXT REFERENCES waggel_customers(customer_id),
  name TEXT NOT NULL,
  species TEXT DEFAULT 'dog',
  breed TEXT,
  date_of_birth DATE,
  gender TEXT,
  neutered BOOLEAN,
  microchip_number TEXT
);

CREATE INDEX idx_waggel_pets_customer ON waggel_pets(customer_id);

CREATE TABLE IF NOT EXISTS waggel_policies (
  policy_id TEXT PRIMARY KEY,
  customer_id TEXT REFERENCES waggel_customers(customer_id),
  pet_id TEXT REFERENCES waggel_pets(pet_id),
  policy_type TEXT CHECK (policy_type IN ('accident_only', 'time_limited', 'lifetime', 'maximum_benefit')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  premium_monthly DECIMAL(10,2),
  excess_amount DECIMAL(10,2),
  annual_limit INTEGER,
  status TEXT DEFAULT 'active'
);

CREATE INDEX idx_waggel_policies_customer ON waggel_policies(customer_id);
CREATE INDEX idx_waggel_policies_pet ON waggel_policies(pet_id);

CREATE TABLE IF NOT EXISTS waggel_claims (
  claim_id TEXT PRIMARY KEY,
  policy_id TEXT REFERENCES waggel_policies(policy_id),
  pet_id TEXT,
  claim_date DATE NOT NULL,
  condition TEXT,
  condition_category TEXT,
  treatment_date DATE,
  vet_name TEXT,
  claim_amount DECIMAL(10,2),
  settlement_amount DECIMAL(10,2),
  status TEXT CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_waggel_claims_pet ON waggel_claims(pet_id);
CREATE INDEX idx_waggel_claims_date ON waggel_claims(claim_date);
CREATE INDEX idx_waggel_claims_category ON waggel_claims(condition_category);

-- ============================================
-- 3. JOII (AI Triage & Consultations)
-- ============================================

CREATE TABLE IF NOT EXISTS joii_ai_triage_sessions (
  session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  pet_id TEXT,
  pet_name TEXT,
  pet_species TEXT DEFAULT 'dog',
  pet_breed TEXT,
  session_start TIMESTAMPTZ NOT NULL,
  session_end TIMESTAMPTZ,
  primary_symptom TEXT,
  symptom_duration TEXT,
  confidence DECIMAL(3,2),
  urgency_level TEXT CHECK (urgency_level IN ('low', 'medium', 'high', 'emergency')),
  recommended_action TEXT CHECK (recommended_action IN ('monitor', 'vet_visit', 'emergency', 'telehealth')),
  user_followed_advice BOOLEAN,
  ended_in_vet_visit BOOLEAN
);

CREATE INDEX idx_joii_triage_user ON joii_ai_triage_sessions(user_id);
CREATE INDEX idx_joii_triage_pet ON joii_ai_triage_sessions(pet_id);
CREATE INDEX idx_joii_triage_urgency ON joii_ai_triage_sessions(urgency_level);

CREATE TABLE IF NOT EXISTS joii_consultations (
  consultation_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  pet_id TEXT,
  pet_name TEXT,
  vet_name TEXT,
  consultation_type TEXT CHECK (consultation_type IN ('general', 'follow_up', 'second_opinion', 'emergency')),
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration_minutes INTEGER,
  symptoms_discussed TEXT,
  diagnosis TEXT,
  prescription_given BOOLEAN,
  follow_up_required BOOLEAN,
  satisfaction_rating INTEGER CHECK (satisfaction_rating >= 1 AND satisfaction_rating <= 5)
);

CREATE INDEX idx_joii_consult_user ON joii_consultations(user_id);
CREATE INDEX idx_joii_consult_pet ON joii_consultations(pet_id);

-- ============================================
-- 4. BISCUIT (Dog Walking)
-- ============================================

CREATE TABLE IF NOT EXISTS biscuit_activities (
  activity_id TEXT PRIMARY KEY,
  pet_id TEXT NOT NULL,
  owner_email TEXT,
  pet_name TEXT,
  activity_type TEXT CHECK (activity_type IN ('walk', 'group_walk', 'park_visit', 'daycare', 'overnight')),
  walker_name TEXT,
  scheduled_start TIMESTAMPTZ,
  actual_start TIMESTAMPTZ,
  actual_end TIMESTAMPTZ,
  duration_minutes INTEGER,
  distance_km DECIMAL(5,2),
  route_name TEXT,
  weather_conditions TEXT,
  behavior_notes TEXT,
  poop_count INTEGER,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5)
);

CREATE INDEX idx_biscuit_pet ON biscuit_activities(pet_id);
CREATE INDEX idx_biscuit_owner ON biscuit_activities(owner_email);
CREATE INDEX idx_biscuit_date ON biscuit_activities(scheduled_start);

-- ============================================
-- ENABLE RLS (optional - for demo we keep open)
-- ============================================

-- Note: For the demo, we're not enabling RLS on these tables
-- In production, you'd add policies based on user authentication
