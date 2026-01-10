-- ============================================
-- COMPANION PLATFORM: EXTRA DATA TABLES
-- Synthetic data extensions for missing sources
-- All tables have RLS enabled with "_extra" suffix
-- ============================================

-- ============================================
-- 1. BREEDER/RESCUE LINEAGE
-- Tracks where pets came from and parent health
-- ============================================

CREATE TABLE IF NOT EXISTS breeder_lineage_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id TEXT NOT NULL,
  owner_email TEXT NOT NULL,

  -- Source information
  source_type TEXT NOT NULL CHECK (source_type IN ('breeder', 'rescue', 'shelter', 'private', 'pet_shop', 'unknown')),
  source_name TEXT,
  source_location TEXT,
  source_postcode TEXT,
  source_rating DECIMAL(2,1) CHECK (source_rating >= 0 AND source_rating <= 5),
  source_verified BOOLEAN DEFAULT FALSE,

  -- Lineage information
  acquisition_date DATE,
  acquisition_age_weeks INTEGER,
  acquisition_price DECIMAL(10,2),

  -- Parent health (if known)
  sire_health_score DECIMAL(3,2) CHECK (sire_health_score >= 0 AND sire_health_score <= 1),
  dam_health_score DECIMAL(3,2) CHECK (dam_health_score >= 0 AND dam_health_score <= 1),
  known_hereditary_conditions TEXT[], -- Array of condition names
  genetic_testing_done BOOLEAN DEFAULT FALSE,
  hip_score_sire INTEGER,
  hip_score_dam INTEGER,

  -- Litter information
  litter_id TEXT,
  litter_size INTEGER,
  birth_order INTEGER,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE breeder_lineage_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own lineage data" ON breeder_lineage_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to lineage" ON breeder_lineage_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_lineage_pet_id ON breeder_lineage_extra(pet_id);
CREATE INDEX idx_lineage_source ON breeder_lineage_extra(source_type, source_name);

-- ============================================
-- 2. PURCHASE HISTORY
-- Tracks all pet-related purchases
-- ============================================

CREATE TABLE IF NOT EXISTS purchases_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_email TEXT NOT NULL,
  pet_id TEXT,

  -- Purchase details
  purchase_date TIMESTAMPTZ NOT NULL,
  merchant_name TEXT NOT NULL,
  merchant_category TEXT CHECK (merchant_category IN (
    'pet_food', 'pet_supplies', 'vet_services', 'grooming',
    'training', 'insurance', 'medication', 'accessories',
    'boarding', 'walking_service', 'daycare', 'other'
  )),

  -- Product details
  product_name TEXT NOT NULL,
  product_brand TEXT,
  product_category TEXT,
  quantity INTEGER DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'GBP',

  -- Purchase context
  purchase_channel TEXT CHECK (purchase_channel IN ('online', 'in_store', 'subscription', 'app')),
  is_subscription BOOLEAN DEFAULT FALSE,
  subscription_frequency TEXT, -- 'weekly', 'monthly', 'quarterly'

  -- Product effectiveness (tracked later)
  rating_given INTEGER CHECK (rating_given >= 1 AND rating_given <= 5),
  would_repurchase BOOLEAN,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE purchases_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own purchases" ON purchases_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to purchases" ON purchases_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_purchases_owner ON purchases_extra(owner_email);
CREATE INDEX idx_purchases_date ON purchases_extra(purchase_date);
CREATE INDEX idx_purchases_category ON purchases_extra(merchant_category);

-- ============================================
-- 3. NUTRITION TRACKING
-- Daily food and feeding records
-- ============================================

CREATE TABLE IF NOT EXISTS nutrition_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id TEXT NOT NULL,
  owner_email TEXT NOT NULL,

  -- Feeding record
  date DATE NOT NULL,
  meal_time TEXT CHECK (meal_time IN ('breakfast', 'lunch', 'dinner', 'snack', 'treat')),

  -- Food details
  food_brand TEXT NOT NULL,
  food_product TEXT NOT NULL,
  food_type TEXT CHECK (food_type IN ('dry_kibble', 'wet_canned', 'raw', 'fresh_cooked', 'mixed', 'prescription', 'homemade')),
  portion_grams DECIMAL(6,1),
  calories_estimated INTEGER,

  -- Supplements
  supplements TEXT[], -- Array of supplement names

  -- Treats
  treat_count INTEGER DEFAULT 0,
  treat_calories INTEGER DEFAULT 0,

  -- Water intake (if tracked)
  water_ml INTEGER,

  -- Feeding notes
  appetite_level TEXT CHECK (appetite_level IN ('poor', 'reduced', 'normal', 'increased', 'ravenous')),
  finished_meal BOOLEAN DEFAULT TRUE,
  vomited_after BOOLEAN DEFAULT FALSE,
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE nutrition_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own nutrition data" ON nutrition_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to nutrition" ON nutrition_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_nutrition_pet ON nutrition_extra(pet_id);
CREATE INDEX idx_nutrition_date ON nutrition_extra(date);

-- ============================================
-- 4. TRAINING RECORDS
-- Training sessions, methods, and progress
-- ============================================

CREATE TABLE IF NOT EXISTS training_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id TEXT NOT NULL,
  owner_email TEXT NOT NULL,

  -- Session details
  session_date DATE NOT NULL,
  session_duration_mins INTEGER,
  trainer_type TEXT CHECK (trainer_type IN ('owner', 'professional', 'class', 'online_course', 'app_guided')),
  trainer_name TEXT,

  -- Training focus
  training_type TEXT CHECK (training_type IN (
    'obedience', 'behavior_modification', 'socialization',
    'agility', 'tricks', 'recall', 'leash_training',
    'crate_training', 'house_training', 'anxiety_management'
  )),
  specific_skill TEXT, -- e.g., 'sit', 'stay', 'heel'

  -- Method
  training_method TEXT CHECK (training_method IN (
    'positive_reinforcement', 'clicker', 'balanced',
    'relationship_based', 'dominance_based', 'unknown'
  )),

  -- Progress tracking
  skill_level_before INTEGER CHECK (skill_level_before >= 0 AND skill_level_before <= 10),
  skill_level_after INTEGER CHECK (skill_level_after >= 0 AND skill_level_after <= 10),
  treats_used INTEGER DEFAULT 0,

  -- Behavior notes
  dog_engagement TEXT CHECK (dog_engagement IN ('low', 'medium', 'high', 'overexcited')),
  frustration_observed BOOLEAN DEFAULT FALSE,
  breakthrough_achieved BOOLEAN DEFAULT FALSE,
  notes TEXT,

  -- Cost if professional
  session_cost DECIMAL(10,2),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE training_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own training data" ON training_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to training" ON training_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_training_pet ON training_extra(pet_id);
CREATE INDEX idx_training_date ON training_extra(session_date);
CREATE INDEX idx_training_type ON training_extra(training_type);

-- ============================================
-- 5. SOCIAL CONNECTIONS
-- Relationships between pets and owners
-- ============================================

CREATE TABLE IF NOT EXISTS social_connections_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Primary pet/owner
  pet_id TEXT NOT NULL,
  owner_email TEXT NOT NULL,

  -- Connected pet/owner
  connected_pet_id TEXT,
  connected_owner_email TEXT,

  -- Connection type
  connection_type TEXT CHECK (connection_type IN (
    'regular_playmate', 'occasional_playmate', 'neighbor_dog',
    'training_classmate', 'dog_park_regular', 'family_member_dog',
    'dog_walker_shared', 'daycare_friend', 'breeder_sibling'
  )),

  -- Interaction data
  first_interaction_date DATE,
  interaction_count INTEGER DEFAULT 1,
  last_interaction_date DATE,
  typical_location TEXT, -- park name, street, etc.
  typical_location_coords POINT,

  -- Relationship quality
  compatibility_score DECIMAL(3,2) CHECK (compatibility_score >= 0 AND compatibility_score <= 1),
  play_style_match BOOLEAN,
  size_compatible BOOLEAN,
  energy_level_match BOOLEAN,
  any_incidents BOOLEAN DEFAULT FALSE,
  incident_notes TEXT,

  -- Owner relationship
  owners_connected BOOLEAN DEFAULT FALSE,
  owner_relationship TEXT CHECK (owner_relationship IN ('strangers', 'acquaintances', 'friends', 'family')),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE social_connections_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own social data" ON social_connections_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to social" ON social_connections_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_social_pet ON social_connections_extra(pet_id);
CREATE INDEX idx_social_connected ON social_connections_extra(connected_pet_id);

-- ============================================
-- 6. MEDIA RECORDS
-- Photo and video metadata (not actual files)
-- ============================================

CREATE TABLE IF NOT EXISTS media_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id TEXT NOT NULL,
  owner_email TEXT NOT NULL,

  -- Media details
  media_type TEXT CHECK (media_type IN ('photo', 'video')),
  captured_at TIMESTAMPTZ NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),

  -- Context
  context TEXT CHECK (context IN (
    'walk', 'play', 'rest', 'eating', 'training',
    'vet_visit', 'grooming', 'milestone', 'health_check', 'other'
  )),
  location_name TEXT,
  location_coords POINT,

  -- AI-derived health signals (simulated)
  body_condition_score INTEGER CHECK (body_condition_score >= 1 AND body_condition_score <= 9),
  coat_condition TEXT CHECK (coat_condition IN ('poor', 'fair', 'good', 'excellent')),
  visible_issues TEXT[], -- e.g., ['limping', 'eye_discharge', 'skin_irritation']
  energy_level_observed TEXT CHECK (energy_level_observed IN ('lethargic', 'low', 'normal', 'high', 'hyperactive')),

  -- Mood detection (simulated AI)
  detected_mood TEXT CHECK (detected_mood IN ('anxious', 'calm', 'happy', 'excited', 'tired', 'alert', 'unknown')),
  confidence_score DECIMAL(3,2),

  -- Comparison data
  weight_estimate_kg DECIMAL(4,1),
  posture_normal BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE media_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own media" ON media_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to media" ON media_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_media_pet ON media_extra(pet_id);
CREATE INDEX idx_media_date ON media_extra(captured_at);

-- ============================================
-- 7. VET RECORDS
-- Complete veterinary history
-- ============================================

CREATE TABLE IF NOT EXISTS vet_records_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id TEXT NOT NULL,
  owner_email TEXT NOT NULL,

  -- Visit details
  visit_date DATE NOT NULL,
  vet_clinic_name TEXT NOT NULL,
  vet_clinic_postcode TEXT,
  vet_name TEXT,
  visit_type TEXT CHECK (visit_type IN (
    'wellness_exam', 'vaccination', 'illness', 'injury',
    'surgery', 'dental', 'emergency', 'follow_up',
    'specialist_referral', 'lab_work', 'imaging'
  )),

  -- Findings
  weight_kg DECIMAL(5,2),
  temperature_celsius DECIMAL(4,2),
  heart_rate_bpm INTEGER,
  body_condition_score INTEGER CHECK (body_condition_score >= 1 AND body_condition_score <= 9),

  -- Diagnosis
  primary_diagnosis TEXT,
  secondary_diagnoses TEXT[],
  diagnosis_codes TEXT[], -- Veterinary diagnosis codes
  severity TEXT CHECK (severity IN ('mild', 'moderate', 'severe', 'critical', 'not_applicable')),

  -- Treatment
  treatments_performed TEXT[],
  medications_prescribed TEXT[],
  follow_up_required BOOLEAN DEFAULT FALSE,
  follow_up_date DATE,
  referral_made BOOLEAN DEFAULT FALSE,
  referral_specialist TEXT,

  -- Costs
  total_cost DECIMAL(10,2),
  insurance_claimed BOOLEAN DEFAULT FALSE,
  amount_paid_out_of_pocket DECIMAL(10,2),

  -- Notes
  vet_notes TEXT,
  owner_instructions TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vet_records_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own vet records" ON vet_records_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to vet records" ON vet_records_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_vet_pet ON vet_records_extra(pet_id);
CREATE INDEX idx_vet_date ON vet_records_extra(visit_date);
CREATE INDEX idx_vet_clinic ON vet_records_extra(vet_clinic_postcode);

-- ============================================
-- 8. VACCINATION SCHEDULE
-- Vaccination records and due dates
-- ============================================

CREATE TABLE IF NOT EXISTS vaccinations_extra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id TEXT NOT NULL,
  owner_email TEXT NOT NULL,

  -- Vaccine details
  vaccine_name TEXT NOT NULL,
  vaccine_type TEXT CHECK (vaccine_type IN (
    'core', 'non_core', 'required_by_law', 'lifestyle_based'
  )),
  disease_protected TEXT[], -- e.g., ['distemper', 'parvovirus', 'rabies']

  -- Administration
  date_administered DATE NOT NULL,
  administered_by TEXT, -- Vet name or clinic
  clinic_name TEXT,
  batch_number TEXT,
  manufacturer TEXT,

  -- Schedule
  due_date DATE, -- When next dose is due
  is_booster BOOLEAN DEFAULT FALSE,
  booster_number INTEGER, -- 1st, 2nd, 3rd booster etc.
  series_complete BOOLEAN DEFAULT FALSE,

  -- Compliance
  days_overdue INTEGER DEFAULT 0, -- Calculated: due_date - date_administered
  reminder_sent BOOLEAN DEFAULT FALSE,
  reminder_sent_date DATE,

  -- Reaction tracking
  adverse_reaction BOOLEAN DEFAULT FALSE,
  reaction_details TEXT,
  reaction_severity TEXT CHECK (reaction_severity IN ('mild', 'moderate', 'severe', 'none')),

  -- Cost
  cost DECIMAL(10,2),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE vaccinations_extra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own vaccination data" ON vaccinations_extra
  FOR SELECT USING (auth.jwt() ->> 'email' = owner_email);

CREATE POLICY "Service role has full access to vaccinations" ON vaccinations_extra
  FOR ALL USING (auth.role() = 'service_role');

CREATE INDEX idx_vaccines_pet ON vaccinations_extra(pet_id);
CREATE INDEX idx_vaccines_due ON vaccinations_extra(due_date);

-- ============================================
-- SUMMARY VIEW: Companion Owner Profile
-- Unified view across all extra tables
-- ============================================

CREATE OR REPLACE VIEW companion_owner_profile_extra AS
SELECT
  p.owner_email,
  p.pet_id,

  -- Lineage summary
  bl.source_type,
  bl.source_rating,
  bl.genetic_testing_done,

  -- Purchase summary (last 90 days)
  (SELECT COUNT(*) FROM purchases_extra px WHERE px.owner_email = p.owner_email AND px.purchase_date > NOW() - INTERVAL '90 days') as purchases_90d,
  (SELECT SUM(total_price) FROM purchases_extra px WHERE px.owner_email = p.owner_email AND px.purchase_date > NOW() - INTERVAL '90 days') as spend_90d,

  -- Nutrition summary
  (SELECT food_type FROM nutrition_extra nx WHERE nx.pet_id = p.pet_id ORDER BY date DESC LIMIT 1) as current_food_type,

  -- Training summary
  (SELECT COUNT(*) FROM training_extra tx WHERE tx.pet_id = p.pet_id) as total_training_sessions,
  (SELECT training_method FROM training_extra tx WHERE tx.pet_id = p.pet_id ORDER BY session_date DESC LIMIT 1) as current_training_method,

  -- Social summary
  (SELECT COUNT(*) FROM social_connections_extra sx WHERE sx.pet_id = p.pet_id) as social_connections,

  -- Health summary
  (SELECT body_condition_score FROM media_extra mx WHERE mx.pet_id = p.pet_id ORDER BY captured_at DESC LIMIT 1) as latest_body_condition,
  (SELECT COUNT(*) FROM vet_records_extra vx WHERE vx.pet_id = p.pet_id AND vx.visit_date > NOW() - INTERVAL '1 year') as vet_visits_1y,

  -- Vaccination compliance
  (SELECT COUNT(*) FROM vaccinations_extra vax WHERE vax.pet_id = p.pet_id AND vax.due_date < NOW() AND vax.series_complete = FALSE) as overdue_vaccines

FROM (
  SELECT DISTINCT pet_id, owner_email
  FROM breeder_lineage_extra
  UNION
  SELECT DISTINCT pet_id, owner_email
  FROM nutrition_extra
) p
LEFT JOIN breeder_lineage_extra bl ON bl.pet_id = p.pet_id;

-- ============================================
-- GRANT PERMISSIONS
-- ============================================

GRANT SELECT ON companion_owner_profile_extra TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
