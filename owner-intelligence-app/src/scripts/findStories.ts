import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

async function findHumanStories() {
  console.log("=== CROSS-COMPANY HUMAN STORIES ===\n");

  // Story 1: Late-night worriers and their insurance choices
  console.log("📖 STORY 1: THE MIDNIGHT WORRIERS");
  console.log("-----------------------------------");

  const { data: triages } = await supabase
    .from('joii_triage_sessions')
    .select('owner_email, session_start, urgency_result');

  const { data: policies } = await supabase
    .from('waggel_policies')
    .select('owner_email, excess_amount, monthly_premium');

  if (triages && policies) {
    // Find owners who triage at night
    const ownerTriageTimes: Record<string, { nightTriages: number; totalTriages: number }> = {};

    triages.forEach((t: any) => {
      if (!ownerTriageTimes[t.owner_email]) {
        ownerTriageTimes[t.owner_email] = { nightTriages: 0, totalTriages: 0 };
      }
      ownerTriageTimes[t.owner_email].totalTriages++;

      const hour = new Date(t.session_start).getHours();
      if (hour >= 22 || hour < 6) {
        ownerTriageTimes[t.owner_email].nightTriages++;
      }
    });

    // Match with insurance
    const policyMap: Record<string, any> = {};
    policies.forEach((p: any) => policyMap[p.owner_email] = p);

    const nightWorriers: number[] = [];
    const dayTimeUsers: number[] = [];

    Object.entries(ownerTriageTimes).forEach(([email, data]) => {
      const policy = policyMap[email];
      if (policy && data.totalTriages >= 2) {
        const nightRate = data.nightTriages / data.totalTriages;
        if (nightRate > 0.3) {
          nightWorriers.push(policy.excess_amount);
        } else {
          dayTimeUsers.push(policy.excess_amount);
        }
      }
    });

    if (nightWorriers.length > 0 && dayTimeUsers.length > 0) {
      const avgNightExcess = nightWorriers.reduce((a, b) => a + b, 0) / nightWorriers.length;
      const avgDayExcess = dayTimeUsers.reduce((a, b) => a + b, 0) / dayTimeUsers.length;

      console.log("Late-night worriers (>30% triages after 10pm): " + nightWorriers.length + " owners");
      console.log("Their average excess: £" + avgNightExcess.toFixed(0));
      console.log("Daytime triagers: " + dayTimeUsers.length + " owners");
      console.log("Their average excess: £" + avgDayExcess.toFixed(0));
      console.log("Difference: " + ((avgDayExcess - avgNightExcess) / avgDayExcess * 100).toFixed(0) + "% lower excess chosen by worriers");
    }
  }

  // Story 2: Active dogs and claims
  console.log("\n📖 STORY 2: THE COUCH POTATO EFFECT");
  console.log("-----------------------------------");

  const { data: activity } = await supabase
    .from('pitpat_daily_summaries')
    .select('pet_id, goal_percentage, date');

  const { data: claims } = await supabase
    .from('waggel_claims')
    .select('pet_id, claim_amount, status, incident_date, claim_date');

  const { data: petOwners } = await supabase
    .from('pitpat_dogs')
    .select('pet_id, owner_email');

  if (activity && claims && petOwners) {
    // Calculate average activity per pet
    const petActivity: Record<string, number[]> = {};
    activity.forEach((a: any) => {
      if (!petActivity[a.pet_id]) petActivity[a.pet_id] = [];
      petActivity[a.pet_id].push(a.goal_percentage);
    });

    const petAvgActivity: Record<string, number> = {};
    Object.entries(petActivity).forEach(([petId, goals]) => {
      petAvgActivity[petId] = goals.reduce((a, b) => a + b, 0) / goals.length;
    });

    // Get pets with claims
    const petsWithClaims = new Set(claims.map((c: any) => c.pet_id));

    // Compare activity
    const activeNoClaim: number[] = [];
    const activeWithClaim: number[] = [];

    Object.entries(petAvgActivity).forEach(([petId, avg]) => {
      if (petsWithClaims.has(petId)) {
        activeWithClaim.push(avg);
      } else {
        activeNoClaim.push(avg);
      }
    });

    if (activeNoClaim.length > 0 && activeWithClaim.length > 0) {
      const avgNoClaim = activeNoClaim.reduce((a, b) => a + b, 0) / activeNoClaim.length;
      const avgWithClaim = activeWithClaim.reduce((a, b) => a + b, 0) / activeWithClaim.length;

      console.log("Pets WITHOUT claims: " + activeNoClaim.length);
      console.log("Average activity goal achievement: " + avgNoClaim.toFixed(0) + "%");
      console.log("Pets WITH claims: " + activeWithClaim.length);
      console.log("Average activity goal achievement: " + avgWithClaim.toFixed(0) + "%");
      console.log("Difference: " + (avgNoClaim - avgWithClaim).toFixed(0) + " percentage points");
    }
  }

  // Story 3: Weather warriors vs fair-weather walkers
  console.log("\n📖 STORY 3: RAIN OR SHINE");
  console.log("-----------------------------------");

  const { data: walks } = await supabase
    .from('biscuit_walks')
    .select('pet_id, owner_email, weather_condition, walk_duration_mins');

  if (walks && claims) {
    const ownerWeatherProfile: Record<string, { badWeather: number; total: number }> = {};

    walks.forEach((w: any) => {
      if (!ownerWeatherProfile[w.owner_email]) {
        ownerWeatherProfile[w.owner_email] = { badWeather: 0, total: 0 };
      }
      ownerWeatherProfile[w.owner_email].total++;
      if (['rainy', 'stormy', 'snowy'].includes(w.weather_condition?.toLowerCase())) {
        ownerWeatherProfile[w.owner_email].badWeather++;
      }
    });

    // Find dedicated vs fair-weather walkers
    const dedicated: string[] = [];
    const fairWeather: string[] = [];

    Object.entries(ownerWeatherProfile).forEach(([email, data]) => {
      if (data.total >= 10) {
        const badWeatherRate = data.badWeather / data.total;
        if (badWeatherRate > 0.2) {
          dedicated.push(email);
        } else if (badWeatherRate < 0.1) {
          fairWeather.push(email);
        }
      }
    });

    console.log("\"Weather Warriors\" (walk in rain >20% of time): " + dedicated.length + " owners");
    console.log("\"Fair-Weather Friends\" (avoid rain <10% of walks): " + fairWeather.length + " owners");
  }

  // Story 4: The procrastination pattern
  console.log("\n📖 STORY 4: PROCRASTINATION IN THE DATA");
  console.log("---------------------------------------");

  if (claims) {
    const claimDelays: number[] = [];

    claims.forEach((c: any) => {
      if (c.incident_date && c.claim_date) {
        const incident = new Date(c.incident_date);
        const claimed = new Date(c.claim_date);
        const days = Math.floor((claimed.getTime() - incident.getTime()) / (1000 * 60 * 60 * 24));
        if (days >= 0 && days < 365) {
          claimDelays.push(days);
        }
      }
    });

    if (claimDelays.length > 0) {
      claimDelays.sort((a, b) => a - b);
      const sameDay = claimDelays.filter(d => d === 0).length;
      const within3Days = claimDelays.filter(d => d <= 3).length;
      const within7Days = claimDelays.filter(d => d <= 7).length;
      const over30Days = claimDelays.filter(d => d > 30).length;

      console.log("Total claims analyzed: " + claimDelays.length);
      console.log("Filed same day: " + sameDay + " (" + (sameDay/claimDelays.length*100).toFixed(0) + "%)");
      console.log("Filed within 3 days: " + within3Days + " (" + (within3Days/claimDelays.length*100).toFixed(0) + "%)");
      console.log("Filed within 7 days: " + within7Days + " (" + (within7Days/claimDelays.length*100).toFixed(0) + "%)");
      console.log("Waited over 30 days: " + over30Days + " (" + (over30Days/claimDelays.length*100).toFixed(0) + "%)");
      console.log("Median delay: " + claimDelays[Math.floor(claimDelays.length/2)] + " days");
    }
  }

  // Story 5: Engagement correlation
  console.log("\n📖 STORY 5: THE ENGAGED OWNER EFFECT");
  console.log("------------------------------------");

  const { data: challenges } = await supabase
    .from('biscuit_challenges')
    .select('owner_email, completion_status, challenge_type');

  if (challenges && policies) {
    const ownerEngagement: Record<string, { completed: number; total: number }> = {};

    challenges.forEach((c: any) => {
      if (!ownerEngagement[c.owner_email]) {
        ownerEngagement[c.owner_email] = { completed: 0, total: 0 };
      }
      ownerEngagement[c.owner_email].total++;
      if (c.completion_status === 'completed') {
        ownerEngagement[c.owner_email].completed++;
      }
    });

    const policyMap: Record<string, any> = {};
    policies.forEach((p: any) => policyMap[p.owner_email] = p);

    const highEngagementPremiums: number[] = [];
    const lowEngagementPremiums: number[] = [];

    Object.entries(ownerEngagement).forEach(([email, data]) => {
      const policy = policyMap[email];
      if (policy && data.total >= 3) {
        const rate = data.completed / data.total;
        if (rate > 0.7) {
          highEngagementPremiums.push(policy.monthly_premium);
        } else if (rate < 0.3) {
          lowEngagementPremiums.push(policy.monthly_premium);
        }
      }
    });

    if (highEngagementPremiums.length > 0 && lowEngagementPremiums.length > 0) {
      const avgHigh = highEngagementPremiums.reduce((a, b) => a + b, 0) / highEngagementPremiums.length;
      const avgLow = lowEngagementPremiums.reduce((a, b) => a + b, 0) / lowEngagementPremiums.length;

      console.log("High engagement (>70% challenges completed): " + highEngagementPremiums.length + " owners");
      console.log("Average monthly premium: £" + avgHigh.toFixed(2));
      console.log("Low engagement (<30% challenges completed): " + lowEngagementPremiums.length + " owners");
      console.log("Average monthly premium: £" + avgLow.toFixed(2));
    }
  }

  // Story 6: The urgency paradox
  console.log("\n📖 STORY 6: THE URGENCY PARADOX");
  console.log("-------------------------------");

  if (triages) {
    const urgencyCounts: Record<string, number> = {};
    let emergencyNightCount = 0;
    let emergencyDayCount = 0;

    triages.forEach((t: any) => {
      urgencyCounts[t.urgency_result] = (urgencyCounts[t.urgency_result] || 0) + 1;

      if (t.urgency_result === 'emergency') {
        const hour = new Date(t.session_start).getHours();
        if (hour >= 22 || hour < 6) {
          emergencyNightCount++;
        } else {
          emergencyDayCount++;
        }
      }
    });

    console.log("Urgency distribution:");
    Object.entries(urgencyCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([urgency, count]) => {
        console.log("  " + urgency + ": " + count + " (" + (count/triages.length*100).toFixed(0) + "%)");
      });

    const totalEmergency = emergencyNightCount + emergencyDayCount;
    if (totalEmergency > 0) {
      console.log("\nEmergency triages at night: " + emergencyNightCount + " (" + (emergencyNightCount/totalEmergency*100).toFixed(0) + "%)");
      console.log("Emergency triages during day: " + emergencyDayCount + " (" + (emergencyDayCount/totalEmergency*100).toFixed(0) + "%)");
    }
  }

  console.log("\n=== END OF STORIES ===");
}

findHumanStories().catch(console.error);
