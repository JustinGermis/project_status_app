// Breed data from across companies
export interface BreedInfo {
  breed: string;
  petCount: number;
  avgIdealMins: number;
  claimCount: number;
  claimsPerPet: number;
}

// Condition patterns by breed
export interface BreedCondition {
  breed: string;
  conditionCategory: string;
  claimCount: number;
  percentage: number;
}

// Puppy profile for the first year guide
export interface PuppyProfile {
  id: string;
  name: string;
  breed: string;
  birthDate: Date;
  ageWeeks: number;
  ageMonths: number;
}

// Week in the first year timeline
export interface TimelineWeek {
  weekNumber: number;
  title: string;
  milestones: string[];
  healthChecks: string[];
  activityGuidance: string;
  warnings: string[];
  isCurrent: boolean;
}

// Breed-specific risk info
export interface BreedRisk {
  category: string;
  riskLevel: 'low' | 'medium' | 'high';
  description: string;
  typicalOnsetAge: string;
  claimCount: number;
}

// Activity benchmark by breed
export interface ActivityBenchmark {
  breed: string;
  puppyMins: number;  // 8-16 weeks
  adolescentMins: number;  // 4-8 months
  youngAdultMins: number;  // 8-12 months
  adultMins: number;  // 12+ months
}
