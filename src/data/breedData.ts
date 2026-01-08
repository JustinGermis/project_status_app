// Breed-specific first year timeline data
// Activity benchmarks derived from PitPat data
// Risk patterns derived from Waggel claims data

export interface BreedProfile {
  breed: string;
  activityMins: {
    puppy: number;      // 8-16 weeks (50% of adult)
    adolescent: number; // 4-8 months (75% of adult)
    youngAdult: number; // 8-12 months (90% of adult)
    adult: number;      // 12+ months (100%)
  };
  topRisks: {
    category: string;
    level: 'low' | 'medium' | 'high';
    description: string;
    watchFrom: string;
  }[];
  temperament: string;
  size: 'small' | 'medium' | 'large' | 'giant';
}

// Data derived from Supabase queries
export const BREED_PROFILES: Record<string, BreedProfile> = {
  'Labrador Retriever': {
    breed: 'Labrador Retriever',
    activityMins: { puppy: 44, adolescent: 66, youngAdult: 79, adult: 88 },
    topRisks: [
      { category: 'Musculoskeletal', level: 'high', description: 'Hip & elbow dysplasia common', watchFrom: '4 months' },
      { category: 'Digestive', level: 'high', description: 'Will eat ANYTHING - foreign body risk', watchFrom: '3 months' },
      { category: 'Ophthalmology', level: 'medium', description: 'Progressive retinal atrophy', watchFrom: '6 months' },
    ],
    temperament: 'Friendly, active, outgoing',
    size: 'large',
  },
  'French Bulldog': {
    breed: 'French Bulldog',
    activityMins: { puppy: 22, adolescent: 34, youngAdult: 40, adult: 45 },
    topRisks: [
      { category: 'Respiratory', level: 'high', description: 'BOAS - breathing difficulties, especially in heat', watchFrom: 'birth' },
      { category: 'Musculoskeletal', level: 'high', description: 'Spinal issues (IVDD), patella problems', watchFrom: '6 months' },
      { category: 'Dermatological', level: 'high', description: 'Skin fold infections, allergies', watchFrom: '3 months' },
      { category: 'Digestive', level: 'high', description: 'Sensitive stomachs, flatulence', watchFrom: '2 months' },
    ],
    temperament: 'Playful, adaptable, smart',
    size: 'small',
  },
  'Golden Retriever': {
    breed: 'Golden Retriever',
    activityMins: { puppy: 44, adolescent: 66, youngAdult: 79, adult: 88 },
    topRisks: [
      { category: 'Musculoskeletal', level: 'medium', description: 'Hip dysplasia risk', watchFrom: '4 months' },
      { category: 'Oncology', level: 'medium', description: 'Higher cancer rates than average', watchFrom: '12 months' },
      { category: 'Dermatological', level: 'medium', description: 'Hot spots and allergies', watchFrom: '6 months' },
    ],
    temperament: 'Friendly, reliable, devoted',
    size: 'large',
  },
  'German Shepherd': {
    breed: 'German Shepherd',
    activityMins: { puppy: 52, adolescent: 79, youngAdult: 94, adult: 105 },
    topRisks: [
      { category: 'Musculoskeletal', level: 'high', description: 'Hip & elbow dysplasia very common', watchFrom: '4 months' },
      { category: 'Dermatological', level: 'medium', description: 'Skin allergies and sensitivities', watchFrom: '6 months' },
      { category: 'Digestive', level: 'medium', description: 'Sensitive digestion, bloat risk', watchFrom: '6 months' },
    ],
    temperament: 'Confident, courageous, smart',
    size: 'large',
  },
  'Cocker Spaniel': {
    breed: 'Cocker Spaniel',
    activityMins: { puppy: 37, adolescent: 55, youngAdult: 66, adult: 74 },
    topRisks: [
      { category: 'Ear', level: 'high', description: 'Ear infections due to floppy ears', watchFrom: '2 months' },
      { category: 'Ophthalmology', level: 'high', description: 'Eye problems including cataracts', watchFrom: '6 months' },
      { category: 'Musculoskeletal', level: 'medium', description: 'Hip dysplasia possible', watchFrom: '6 months' },
    ],
    temperament: 'Happy, smart, gentle',
    size: 'medium',
  },
  'Cavalier King Charles Spaniel': {
    breed: 'Cavalier King Charles Spaniel',
    activityMins: { puppy: 26, adolescent: 40, youngAdult: 48, adult: 53 },
    topRisks: [
      { category: 'Cardiac', level: 'high', description: 'Mitral valve disease very common', watchFrom: '12 months' },
      { category: 'Neurological', level: 'medium', description: 'Syringomyelia risk', watchFrom: '6 months' },
      { category: 'Musculoskeletal', level: 'medium', description: 'Patella luxation', watchFrom: '4 months' },
    ],
    temperament: 'Affectionate, gentle, graceful',
    size: 'small',
  },
  'Pug': {
    breed: 'Pug',
    activityMins: { puppy: 19, adolescent: 28, youngAdult: 34, adult: 38 },
    topRisks: [
      { category: 'Respiratory', level: 'high', description: 'BOAS - brachycephalic breathing issues', watchFrom: 'birth' },
      { category: 'Ophthalmology', level: 'high', description: 'Eye injuries due to prominent eyes', watchFrom: '2 months' },
      { category: 'Dermatological', level: 'high', description: 'Skin fold infections', watchFrom: '2 months' },
      { category: 'Musculoskeletal', level: 'medium', description: 'Hip dysplasia, spinal issues', watchFrom: '6 months' },
    ],
    temperament: 'Charming, mischievous, loving',
    size: 'small',
  },
  'Border Collie': {
    breed: 'Border Collie',
    activityMins: { puppy: 55, adolescent: 82, youngAdult: 99, adult: 110 },
    topRisks: [
      { category: 'Musculoskeletal', level: 'medium', description: 'Hip dysplasia possible', watchFrom: '6 months' },
      { category: 'Ophthalmology', level: 'medium', description: 'Collie eye anomaly', watchFrom: '6 weeks' },
      { category: 'Neurological', level: 'low', description: 'Epilepsy occasionally seen', watchFrom: '12 months' },
    ],
    temperament: 'Energetic, intelligent, keen',
    size: 'medium',
  },
  'Staffordshire Bull Terrier': {
    breed: 'Staffordshire Bull Terrier',
    activityMins: { puppy: 40, adolescent: 59, youngAdult: 71, adult: 79 },
    topRisks: [
      { category: 'Dermatological', level: 'medium', description: 'Skin allergies common', watchFrom: '6 months' },
      { category: 'Musculoskeletal', level: 'medium', description: 'Hip dysplasia, cruciate issues', watchFrom: '6 months' },
      { category: 'Ophthalmology', level: 'low', description: 'Cataracts occasionally', watchFrom: '12 months' },
    ],
    temperament: 'Brave, tenacious, affectionate',
    size: 'medium',
  },
  'Mixed Breed': {
    breed: 'Mixed Breed',
    activityMins: { puppy: 33, adolescent: 50, youngAdult: 59, adult: 66 },
    topRisks: [
      { category: 'General', level: 'low', description: 'Generally healthier due to genetic diversity', watchFrom: 'N/A' },
      { category: 'Digestive', level: 'medium', description: 'Standard puppy digestive sensitivity', watchFrom: '2 months' },
    ],
    temperament: 'Varies - unique personality',
    size: 'medium',
  },
};

// First year timeline - universal milestones with breed-specific additions
export interface WeekMilestone {
  week: number;
  phase: 'early' | 'puppy' | 'adolescent' | 'young';
  title: string;
  milestones: string[];
  vetTasks: string[];
  trainingFocus: string[];
  commonConcerns: string[];
}

export const FIRST_YEAR_TIMELINE: WeekMilestone[] = [
  // Early puppy (8-12 weeks)
  {
    week: 8,
    phase: 'early',
    title: 'Welcome Home Week',
    milestones: ['Settling into new home', 'Meeting family members', 'Learning name'],
    vetTasks: ['First vaccination (if not done by breeder)', 'Initial health check', 'Discuss worming schedule'],
    trainingFocus: ['Crate introduction', 'Toilet training begins', 'Name recognition'],
    commonConcerns: ['Crying at night (normal!)', 'Not eating much first day', 'Sleeping a LOT (18-20 hours)'],
  },
  {
    week: 9,
    phase: 'early',
    title: 'Routine Building',
    milestones: ['Starting to recognize routine', 'More confident in home'],
    vetTasks: [],
    trainingFocus: ['Consistent toilet schedule', 'Gentle handling all over', 'Short play sessions'],
    commonConcerns: ['Biting everything', 'Accidents still happening', 'Whining when alone'],
  },
  {
    week: 10,
    phase: 'early',
    title: 'Socialization Window Opens',
    milestones: ['Critical socialization period', 'Curiosity peaks'],
    vetTasks: [],
    trainingFocus: ['Expose to household sounds', 'Meet vaccinated dogs', 'Car rides'],
    commonConcerns: ['Fear periods may start', 'Increased mouthing'],
  },
  {
    week: 11,
    phase: 'early',
    title: 'Learning Accelerates',
    milestones: ['Picking up cues faster', 'More coordinated'],
    vetTasks: [],
    trainingFocus: ['Sit command', 'Recall foundations', 'Lead introduction'],
    commonConcerns: ['Testing boundaries', 'Selective hearing'],
  },
  {
    week: 12,
    phase: 'puppy',
    title: 'Second Vaccination Week',
    milestones: ['More independent', 'Personality emerging'],
    vetTasks: ['Second vaccination', 'Weight check', 'Discuss neutering timeline'],
    trainingFocus: ['Down command', 'Stay basics', 'Walking on lead'],
    commonConcerns: ['May be sleepy after vaccine', 'Teeth getting sharper'],
  },
  // Puppy phase (12-16 weeks)
  {
    week: 14,
    phase: 'puppy',
    title: 'Exploration Mode',
    milestones: ['Fully vaccinated (can go outside!)', 'First real walks'],
    vetTasks: [],
    trainingFocus: ['Loose lead walking', 'Meeting other dogs', 'New environments'],
    commonConcerns: ['Overwhelmed by outside world', 'Pulling on lead', 'Eating things off ground'],
  },
  {
    week: 16,
    phase: 'puppy',
    title: 'Third Vaccination',
    milestones: ['Growing rapidly', 'Teething intensifies'],
    vetTasks: ['Final puppy vaccination', 'Microchip if not done'],
    trainingFocus: ['Recall in distracting environments', 'Leave it command'],
    commonConcerns: ['Chewing EVERYTHING', 'Bloody gums (teething)', 'Less interested in food'],
  },
  // Adolescent phase (4-8 months)
  {
    week: 20,
    phase: 'adolescent',
    title: 'Adolescence Begins',
    milestones: ['Hormonal changes starting', 'Testing boundaries'],
    vetTasks: ['Discuss spay/neuter timing'],
    trainingFocus: ['Reinforce all basics', 'Impulse control games'],
    commonConcerns: ['Selective deafness', 'Regression in training', 'More interested in other dogs'],
  },
  {
    week: 24,
    phase: 'adolescent',
    title: '6 Month Mark',
    milestones: ['Adult teeth coming in', 'Near adult height (large breeds still growing)'],
    vetTasks: ['6-month health check', 'Dental check'],
    trainingFocus: ['Advanced recall', 'Settle command', 'Public manners'],
    commonConcerns: ['Increased independence', 'May challenge rules', 'High energy'],
  },
  {
    week: 32,
    phase: 'adolescent',
    title: 'Peak Adolescence',
    milestones: ['Most challenging behavior period', 'Sexual maturity approaching'],
    vetTasks: ['Neutering often done now'],
    trainingFocus: ['Consistency is key', 'Structured exercise', 'Mental stimulation'],
    commonConcerns: ['Ignoring commands', 'Increased reactivity', 'Destructive if bored'],
  },
  // Young adult (8-12 months)
  {
    week: 36,
    phase: 'young',
    title: 'Maturing',
    milestones: ['Starting to calm down', 'Better focus'],
    vetTasks: [],
    trainingFocus: ['Proofing commands', 'Off-lead reliability', 'Canine good citizen skills'],
    commonConcerns: ['Still has energy bursts', 'May still be growing (large breeds)'],
  },
  {
    week: 44,
    phase: 'young',
    title: 'Nearly There',
    milestones: ['More reliable', 'Personality settled'],
    vetTasks: [],
    trainingFocus: ['Advanced training optional', 'Sports introduction', 'Trick training'],
    commonConcerns: ['Occasional regression', 'Needs continued mental stimulation'],
  },
  {
    week: 52,
    phase: 'young',
    title: 'First Birthday!',
    milestones: ['Officially an adult (mentally still maturing)', 'Core training complete'],
    vetTasks: ['Annual vaccination booster', 'Full health check', 'Transition to adult food'],
    trainingFocus: ['Maintain training', 'New challenges and activities'],
    commonConcerns: ['Large breeds still maturing until 2-3 years', 'Maintain exercise routine'],
  },
];

// Get breeds list for dropdown
export const BREED_LIST = Object.keys(BREED_PROFILES).sort();
