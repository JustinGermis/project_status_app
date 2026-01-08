import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

// Types for cross-company user data
export interface DemoUser {
  customerId: string;
  email: string;
  firstName: string;
  lastName: string;
  postcode: string;
  city: string;
  petCount: number;
  speciesCount: number;
  speciesList: string[];
  breeds: string[];
  claimCount: number;
  conditions: string[] | null;
  hasPuppy: boolean;
  puppyBreeds: string[];
}

export interface Pet {
  petId: string;
  customerId: string;
  name: string;
  species: string;
  breed: string;
  dateOfBirth: string | null;
  ageYears: number;
  gender: string;
  neutered: boolean;
}

export interface Claim {
  claimId: string;
  petId: string;
  petName: string;
  petSpecies: string;
  incidentDate: string;
  conditionCategory: string;
  diagnosisDescription: string;
  treatmentDescription: string;
  settlementAmount: number;
}

export interface RegionalRisk {
  region: string;
  conditionCategory: string;
  claimCount: number;
  percentageOfRegion: number;
}

export interface HouseholdData {
  user: DemoUser;
  pets: Pet[];
  claims: Claim[];
  regionalRisks: RegionalRisk[];
  activityData: ActivityData[];
}

export interface ActivityData {
  petId: string;
  petName: string;
  breed: string;
  idealDailyMinutes: number;
  baselineActivityMins: number;
  activityLevel: string;
}

// Fetch list of interesting demo users
export function useDemoUsers() {
  const [users, setUsers] = useState<DemoUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchUsers() {
      try {
        // Complex query to find users with interesting data
        const { data, error: queryError } = await supabase.rpc('get_demo_users');

        if (queryError) {
          // Fallback to direct query if RPC doesn't exist
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('waggel_customers')
            .select(`
              customer_id,
              email,
              first_name,
              last_name,
              postcode,
              city
            `)
            .limit(50);

          if (fallbackError) throw fallbackError;

          // Enrich with pet data
          const enrichedUsers: DemoUser[] = [];
          for (const customer of fallbackData || []) {
            const { data: pets } = await supabase
              .from('waggel_pets')
              .select('pet_id, species, breed')
              .eq('customer_id', customer.customer_id);

            const { data: claims } = await supabase
              .from('waggel_claims')
              .select('claim_id, condition_category')
              .in('pet_id', pets?.map(p => p.pet_id) || []);

            const speciesList = [...new Set(pets?.map(p => p.species) || [])];
            const breeds = [...new Set(pets?.map(p => p.breed) || [])];
            const conditions = [...new Set(claims?.map(c => c.condition_category) || [])];

            if ((pets?.length || 0) >= 2 || (claims?.length || 0) > 0) {
              enrichedUsers.push({
                customerId: customer.customer_id,
                email: customer.email,
                firstName: customer.first_name,
                lastName: customer.last_name,
                postcode: customer.postcode,
                city: customer.city,
                petCount: pets?.length || 0,
                speciesCount: speciesList.length,
                speciesList,
                breeds,
                claimCount: claims?.length || 0,
                conditions: conditions.length > 0 ? conditions : null,
                hasPuppy: false,
                puppyBreeds: [],
              });
            }
          }

          // Sort by most interesting (multi-species, most claims)
          enrichedUsers.sort((a, b) => {
            if (b.speciesCount !== a.speciesCount) return b.speciesCount - a.speciesCount;
            return b.claimCount - a.claimCount;
          });

          setUsers(enrichedUsers.slice(0, 30));
        } else {
          setUsers(data || []);
        }
      } catch (err) {
        console.error('Error fetching demo users:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchUsers();
  }, []);

  return { users, loading, error };
}

// Fetch complete household data for a selected user
export function useHouseholdData(customerId: string | null) {
  const [data, setData] = useState<HouseholdData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!customerId) {
      setData(null);
      return;
    }

    async function fetchHouseholdData() {
      setLoading(true);
      setError(null);

      try {
        // Fetch customer info
        const { data: customer, error: customerError } = await supabase
          .from('waggel_customers')
          .select('*')
          .eq('customer_id', customerId)
          .single();

        if (customerError) throw customerError;

        // Fetch all pets
        const { data: petsData, error: petsError } = await supabase
          .from('waggel_pets')
          .select('*')
          .eq('customer_id', customerId);

        if (petsError) throw petsError;

        const pets: Pet[] = (petsData || []).map(p => ({
          petId: p.pet_id,
          customerId: p.customer_id,
          name: p.name,
          species: p.species,
          breed: p.breed,
          dateOfBirth: p.date_of_birth,
          ageYears: p.age_years,
          gender: p.gender,
          neutered: p.neutered,
        }));

        // Fetch claims for all pets
        const petIds = pets.map(p => p.petId);
        const { data: claimsData, error: claimsError } = await supabase
          .from('waggel_claims')
          .select('*')
          .in('pet_id', petIds)
          .order('incident_date', { ascending: false });

        if (claimsError) throw claimsError;

        const claims: Claim[] = (claimsData || []).map(c => {
          const pet = pets.find(p => p.petId === c.pet_id);
          return {
            claimId: c.claim_id,
            petId: c.pet_id,
            petName: pet?.name || 'Unknown',
            petSpecies: pet?.species || 'Unknown',
            incidentDate: c.incident_date,
            conditionCategory: c.condition_category,
            diagnosisDescription: c.diagnosis_description,
            treatmentDescription: c.treatment_description,
            settlementAmount: parseFloat(c.settlement_amount) || 0,
          };
        });

        // Fetch regional risks based on postcode
        const postcodePrefix = customer.postcode?.substring(0, 2) || '';
        const { data: regionalData, error: regionalError } = await supabase
          .from('waggel_claims')
          .select('condition_category, vet_clinic_postcode')
          .like('vet_clinic_postcode', `${postcodePrefix}%`);

        if (regionalError) throw regionalError;

        // Calculate regional risk percentages
        const regionCounts = new Map<string, number>();
        let totalRegional = 0;
        (regionalData || []).forEach(r => {
          if (r.condition_category) {
            regionCounts.set(r.condition_category, (regionCounts.get(r.condition_category) || 0) + 1);
            totalRegional++;
          }
        });

        const regionalRisks: RegionalRisk[] = Array.from(regionCounts.entries())
          .map(([category, count]) => ({
            region: postcodePrefix,
            conditionCategory: category,
            claimCount: count,
            percentageOfRegion: Math.round((count / totalRegional) * 100),
          }))
          .sort((a, b) => b.claimCount - a.claimCount)
          .slice(0, 5);

        // Try to fetch PitPat activity data (if available)
        const activityData: ActivityData[] = [];
        for (const pet of pets.filter(p => p.species === 'dog')) {
          const { data: pitpatData } = await supabase
            .from('pitpat_dogs')
            .select('dog_id, name, breed, ideal_daily_minutes, baseline_activity_mins, activity_level')
            .eq('breed', pet.breed)
            .limit(1);

          if (pitpatData && pitpatData.length > 0) {
            activityData.push({
              petId: pet.petId,
              petName: pet.name,
              breed: pet.breed,
              idealDailyMinutes: pitpatData[0].ideal_daily_minutes || 60,
              baselineActivityMins: pitpatData[0].baseline_activity_mins || 45,
              activityLevel: pitpatData[0].activity_level || 'moderate',
            });
          }
        }

        // Build user object
        const speciesList = [...new Set(pets.map(p => p.species))];
        const breeds = [...new Set(pets.map(p => p.breed))];
        const conditions = [...new Set(claims.map(c => c.conditionCategory))];

        const puppies = pets.filter(p => p.species === 'dog' && p.ageYears <= 1);
        const user: DemoUser = {
          customerId: customer.customer_id,
          email: customer.email,
          firstName: customer.first_name,
          lastName: customer.last_name,
          postcode: customer.postcode,
          city: customer.city,
          petCount: pets.length,
          speciesCount: speciesList.length,
          speciesList,
          breeds,
          claimCount: claims.length,
          conditions: conditions.length > 0 ? conditions : null,
          hasPuppy: puppies.length > 0,
          puppyBreeds: [...new Set(puppies.map(p => p.breed))],
        };

        setData({
          user,
          pets,
          claims,
          regionalRisks,
          activityData,
        });
      } catch (err) {
        console.error('Error fetching household data:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchHouseholdData();
  }, [customerId]);

  return { data, loading, error };
}

// Get breed-specific known risks
export function getBreedRisks(breed: string): string[] {
  const breedRisks: Record<string, string[]> = {
    'Cavalier King Charles Spaniel': ['cardiac', 'neurological', 'ophthalmology'],
    'French Bulldog': ['respiratory', 'dermatological', 'spinal'],
    'Pug': ['respiratory', 'ophthalmology', 'dermatological'],
    'Dachshund': ['musculoskeletal', 'spinal', 'dental'],
    'Labrador Retriever': ['musculoskeletal', 'digestive', 'ophthalmology'],
    'German Shepherd': ['musculoskeletal', 'digestive', 'dermatological'],
    'Golden Retriever': ['oncology', 'musculoskeletal', 'cardiac'],
    'Bulldog': ['respiratory', 'dermatological', 'ophthalmology'],
    'Boxer': ['oncology', 'cardiac', 'digestive'],
    'Cocker Spaniel': ['ear', 'ophthalmology', 'dermatological'],
    'Border Collie': ['musculoskeletal', 'ophthalmology', 'neurological'],
    'Staffordshire Bull Terrier': ['dermatological', 'musculoskeletal', 'digestive'],
  };
  return breedRisks[breed] || [];
}

// Check if a claim matches breed-specific risks
export function isBreedRelatedClaim(breed: string, conditionCategory: string): boolean {
  const risks = getBreedRisks(breed);
  return risks.includes(conditionCategory.toLowerCase());
}
