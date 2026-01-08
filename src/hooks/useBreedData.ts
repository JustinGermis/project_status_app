import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface BreedStats {
  breed: string;
  petCount: number;
  totalClaims: number;
  claimsPerPet: number;
  avgIdealMins: number;
}

interface BreedConditionStats {
  breed: string;
  conditionCategory: string;
  claimCount: number;
}

// Fetch breed statistics from Supabase
export function useBreedStats(breed: string | null) {
  const [stats, setStats] = useState<BreedStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!breed) {
      setStats(null);
      return;
    }

    async function fetchStats() {
      setLoading(true);
      setError(null);

      try {
        // Get pet IDs for this breed from Waggel
        const { data: pets, error: petsError } = await supabase
          .from('waggel_pets')
          .select('pet_id')
          .eq('breed', breed);

        if (petsError) throw petsError;

        const petCount = pets?.length || 0;
        const petIds = pets?.map(p => p.pet_id) || [];

        // Get claims count for these pets
        let totalClaims = 0;
        if (petIds.length > 0) {
          const { count, error: claimsError } = await supabase
            .from('waggel_claims')
            .select('*', { count: 'exact', head: true })
            .in('pet_id', petIds);

          if (claimsError) throw claimsError;
          totalClaims = count || 0;
        }

        // Get activity benchmark from PitPat
        const { data: pitpatData, error: pitpatError } = await supabase
          .from('pitpat_dogs')
          .select('ideal_daily_minutes')
          .eq('breed', breed)
          .limit(100);

        if (pitpatError) throw pitpatError;

        const avgIdealMins = pitpatData?.length
          ? Math.round(
              pitpatData.reduce((sum, dog) => sum + (dog.ideal_daily_minutes || 0), 0) /
                pitpatData.length
            )
          : 60;

        setStats({
          breed: breed!,
          petCount,
          totalClaims,
          claimsPerPet: petCount > 0 ? Math.round((totalClaims / petCount) * 100) / 100 : 0,
          avgIdealMins,
        });
      } catch (err) {
        console.error('Error fetching breed stats:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [breed]);

  return { stats, loading, error };
}

// Fetch condition breakdown for a breed
export function useBreedConditions(breed: string | null) {
  const [conditions, setConditions] = useState<BreedConditionStats[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!breed) {
      setConditions([]);
      return;
    }

    async function fetchConditions() {
      setLoading(true);
      setError(null);

      try {
        // Step 1: Get pet IDs for this breed
        const { data: pets, error: petsError } = await supabase
          .from('waggel_pets')
          .select('pet_id')
          .eq('breed', breed);

        if (petsError) throw petsError;

        if (!pets || pets.length === 0) {
          setConditions([]);
          return;
        }

        const petIds = pets.map(p => p.pet_id);

        // Step 2: Get claims for these pets
        const { data: claims, error: claimsError } = await supabase
          .from('waggel_claims')
          .select('condition_category')
          .in('pet_id', petIds);

        if (claimsError) throw claimsError;

        // Group by condition category
        const categoryMap = new Map<string, number>();
        claims?.forEach((claim) => {
          const category = claim.condition_category || 'other';
          categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
        });

        // Convert to array and sort by count
        const conditionList: BreedConditionStats[] = Array.from(categoryMap.entries())
          .map(([category, count]) => ({
            breed: breed!,
            conditionCategory: category,
            claimCount: count,
          }))
          .sort((a, b) => b.claimCount - a.claimCount);

        setConditions(conditionList);
      } catch (err) {
        console.error('Error fetching breed conditions:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchConditions();
  }, [breed]);

  return { conditions, loading, error };
}

// Interfaces for week-specific data
interface WeekBenchmark {
  breed: string;
  ageWeeks: number;
  avgActivityMins: number;
  activityP25: number;
  activityP75: number;
  claimRatePer100Dogs: number;
  topConditionCategory: string;
  topConditionPercentage: number;
}

interface TimelineEvent {
  breed: string;
  ageWeeksStart: number;
  eventType: 'health_risk_onset' | 'activity_change' | 'claim_spike' | 'vet_milestone';
  eventName: string;
  description: string;
  severity: 'info' | 'watch' | 'warning' | 'alert';
  dataSource: string;
  supportingStat: string;
}

// Fetch week-specific benchmark for a breed at a given age
export function useWeekBenchmark(breed: string | null, ageWeeks: number | null) {
  const [benchmark, setBenchmark] = useState<WeekBenchmark | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!breed || ageWeeks === null) {
      setBenchmark(null);
      return;
    }

    async function fetchBenchmark() {
      setLoading(true);
      setError(null);

      try {
        // Find the closest benchmark week (data is every 4 weeks)
        const targetWeek = Math.floor(ageWeeks! / 4) * 4;
        const clampedWeek = Math.max(8, Math.min(52, targetWeek || 8));

        const { data, error: queryError } = await supabase
          .from('breed_week_benchmarks')
          .select('*')
          .eq('breed', breed)
          .eq('age_weeks', clampedWeek)
          .single();

        if (queryError && queryError.code !== 'PGRST116') throw queryError;

        if (data) {
          setBenchmark({
            breed: data.breed,
            ageWeeks: data.age_weeks,
            avgActivityMins: parseFloat(data.avg_activity_mins) || 60,
            activityP25: parseFloat(data.activity_p25) || 45,
            activityP75: parseFloat(data.activity_p75) || 75,
            claimRatePer100Dogs: parseFloat(data.claim_rate_per_100_dogs) || 50,
            topConditionCategory: data.top_condition_category || 'unknown',
            topConditionPercentage: parseFloat(data.top_condition_percentage) || 0,
          });
        } else {
          setBenchmark(null);
        }
      } catch (err) {
        console.error('Error fetching week benchmark:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchBenchmark();
  }, [breed, ageWeeks]);

  return { benchmark, loading, error };
}

// Fetch timeline events for a breed
export function useTimelineEvents(breed: string | null) {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!breed) {
      setEvents([]);
      return;
    }

    async function fetchEvents() {
      setLoading(true);
      setError(null);

      try {
        const { data, error: queryError } = await supabase
          .from('breed_timeline_events')
          .select('*')
          .eq('breed', breed)
          .order('age_weeks_start', { ascending: true });

        if (queryError) throw queryError;

        const mappedEvents: TimelineEvent[] = (data || []).map((e) => ({
          breed: e.breed,
          ageWeeksStart: e.age_weeks_start,
          eventType: e.event_type,
          eventName: e.event_name,
          description: e.description,
          severity: e.severity,
          dataSource: e.data_source,
          supportingStat: e.supporting_stat,
        }));

        setEvents(mappedEvents);
      } catch (err) {
        console.error('Error fetching timeline events:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchEvents();
  }, [breed]);

  return { events, loading, error };
}

// Fetch events relevant to a specific age
export function useCurrentEvents(breed: string | null, ageWeeks: number | null) {
  const [currentEvents, setCurrentEvents] = useState<TimelineEvent[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!breed || ageWeeks === null) {
      setCurrentEvents([]);
      setUpcomingEvents([]);
      return;
    }

    async function fetchEvents() {
      setLoading(true);
      setError(null);

      try {
        const { data, error: queryError } = await supabase
          .from('breed_timeline_events')
          .select('*')
          .eq('breed', breed)
          .order('age_weeks_start', { ascending: true });

        if (queryError) throw queryError;

        const allEvents: TimelineEvent[] = (data || []).map((e) => ({
          breed: e.breed,
          ageWeeksStart: e.age_weeks_start,
          eventType: e.event_type,
          eventName: e.event_name,
          description: e.description,
          severity: e.severity,
          dataSource: e.data_source,
          supportingStat: e.supporting_stat,
        }));

        // Current events: within 4 weeks before current age
        const current = allEvents.filter(
          (e) => e.ageWeeksStart <= ageWeeks! && e.ageWeeksStart >= ageWeeks! - 4
        );

        // Upcoming events: within next 8 weeks
        const upcoming = allEvents.filter(
          (e) => e.ageWeeksStart > ageWeeks! && e.ageWeeksStart <= ageWeeks! + 8
        );

        setCurrentEvents(current);
        setUpcomingEvents(upcoming);
      } catch (err) {
        console.error('Error fetching current events:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchEvents();
  }, [breed, ageWeeks]);

  return { currentEvents, upcomingEvents, loading, error };
}

// Fetch all available breeds
export function useAvailableBreeds() {
  const [breeds, setBreeds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchBreeds() {
      try {
        const { data, error: queryError } = await supabase
          .from('pitpat_dogs')
          .select('breed')
          .not('breed', 'is', null);

        if (queryError) throw queryError;

        // Get unique breeds and sort
        const uniqueBreeds = [...new Set(data?.map((d) => d.breed) || [])].sort();
        setBreeds(uniqueBreeds);
      } catch (err) {
        console.error('Error fetching breeds:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchBreeds();
  }, []);

  return { breeds, loading, error };
}
