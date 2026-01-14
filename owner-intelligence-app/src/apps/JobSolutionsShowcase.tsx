/**
 * Cross-Company Job Solutions Showcase
 *
 * Demonstrates how combining data across Waggel, Biscuit, Joii, and PitPat
 * enables customer jobs that are impossible with single-company data.
 *
 * Framework: Start with the job customers are trying to get done,
 * not with company capabilities.
 */

import { useState, useEffect } from 'react';
import { fetchAllRows } from '../lib/supabasePagination';
import { BackToApps } from '../components/AppHeader';

interface JobCategory {
  id: string;
  name: string;
  emoji: string;
  description: string;
  jobs: Job[];
}

interface Job {
  id: number;
  title: string;
  customerContext: string[];
  coreEmotion: string;
  singleCompanyFailures: { company: string; limitation: string }[];
  crossCompanyEnablers: string[];
  solutionName: string;
  solutionDemo: React.ReactNode;
}

interface DemoData {
  petName: string;
  breed: string;
  avgActivity: number;
  recentActivityDrop: number;
  weightStatus: string;
  vaccinationStatus: string;
  claimsHistory: number;
  connectionCount: number;
}

export function JobSolutionsShowcase() {
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('high-anxiety');
  const [expandedJob, setExpandedJob] = useState<number | null>(1);
  const [demoData, setDemoData] = useState<DemoData | null>(null);

  useEffect(() => {
    loadDemoData();
  }, []);

  async function loadDemoData() {
    // Default fallback data
    const fallbackData: DemoData = {
      petName: 'Max',
      breed: 'Labrador',
      avgActivity: 55,
      recentActivityDrop: 40,
      weightStatus: 'healthy',
      vaccinationStatus: 'current',
      claimsHistory: 2,
      connectionCount: 6
    };

    try {
      // Load real data to populate demo scenarios
      const [petsResult, vetResult, socialResult] = await Promise.all([
        fetchAllRows<{ dog_id: string; name: string; breed: string; baseline_activity_mins: number }>(
          'pitpat_dogs', 'dog_id, name, breed, baseline_activity_mins', { maxRows: 100 }
        ),
        fetchAllRows<{ pet_id: string; total_cost: number; pre_visit_activity_drop: boolean }>(
          'vet_records_extra', 'pet_id, total_cost, pre_visit_activity_drop', { maxRows: 500 }
        ),
        fetchAllRows<{ pet_id: string }>(
          'social_connections_extra', 'pet_id', { maxRows: 1000 }
        )
      ]);

      // Pick a random pet for demos
      const pets = petsResult.data;
      if (pets.length > 0) {
        const pet = pets[Math.floor(Math.random() * Math.min(pets.length, 50))];
        const petId = String(pet.dog_id);

        // Count claims for this pet
        const petClaims = vetResult.data.filter(v => v.pet_id === petId);
        const activityDrops = petClaims.filter(v => v.pre_visit_activity_drop);

        // Count social connections
        const connections = socialResult.data.filter(s => s.pet_id === petId).length;

        setDemoData({
          petName: pet.name || 'Max',
          breed: pet.breed || 'Labrador',
          avgActivity: pet.baseline_activity_mins || 55,
          recentActivityDrop: activityDrops.length > 0 ? 40 : 0,
          weightStatus: 'healthy',
          vaccinationStatus: 'current',
          claimsHistory: petClaims.length,
          connectionCount: connections
        });
      } else {
        setDemoData(fallbackData);
      }
    } catch (err) {
      // Use fallback demo data
      setDemoData(fallbackData);
    } finally {
      setLoading(false);
    }
  }

  // Build job categories with solutions
  const categories: JobCategory[] = [
    {
      id: 'high-anxiety',
      name: 'High-Anxiety Moments',
      emoji: '1',
      description: 'Urgent situations where customers need immediate clarity and confidence',
      jobs: [
        {
          id: 1,
          title: '"Know if this is an emergency or if I\'m overreacting"',
          customerContext: [
            '11pm, dog acting lethargic',
            "Don't want to pay £200 emergency vet if unnecessary",
            "Don't want to risk waiting if it's serious"
          ],
          coreEmotion: 'FEAR of making wrong choice',
          singleCompanyFailures: [
            { company: 'Joii alone', limitation: "Can tell symptoms sound concerning, but can't tell if THIS DOG's behavior is unusual. No baseline for 'normal for this dog'." },
            { company: 'PitPat alone', limitation: "Can show activity dropped 40% today, but can't interpret if that's medically significant. No clinical context." },
            { company: 'Waggel alone', limitation: "Has claims history (past problems), but no real-time activity or symptoms. Can't help in the moment." }
          ],
          crossCompanyEnablers: [
            "PitPat activity data → 'Activity dropped 40% at 3pm today, unusual for Tuesdays'",
            "Biscuit health logs → 'Owner logged not eating and seems tired 6 hours ago'",
            "Joii symptom checker → 'Lethargy + appetite loss + breed = moderate concern'",
            "Waggel risk profile → 'This dog's breed/age has 15% emergency rate for these symptoms'"
          ],
          solutionName: '"Should I Panic?"',
          solutionDemo: (
            <div className="solution-mockup emergency">
              <div className="mockup-header moderate">
                <span className="concern-level">MODERATE CONCERN</span>
                <span className="concern-note">Based on {demoData?.petName || 'Max'}'s normal patterns and symptoms</span>
              </div>
              <div className="mockup-body">
                <h4>TODAY'S UNUSUAL SIGNALS:</h4>
                <ul className="signal-list">
                  <li><span className="signal-icon warning">!</span> Activity: 40% below normal (significant)</li>
                  <li><span className="signal-icon warning">!</span> Eating: Skipped 2 meals (very unusual for {demoData?.petName || 'Max'})</li>
                  <li><span className="signal-icon info">i</span> Behavior: Owner reports lethargy</li>
                </ul>
                <div className="recommendation-box">
                  <h4>RECOMMENDATION:</h4>
                  <p className="rec-action">Call Joii vet NOW for phone assessment</p>
                  <p className="rec-why"><strong>WHY:</strong> {demoData?.breed || 'Labrador'}s with these symptoms need same-day evaluation. 85% of similar cases were minor, but 15% needed treatment within 24 hours.</p>
                  <p className="rec-cost"><strong>COST ESTIMATE:</strong> £0 (covered by Joii) or £80-150 if in-person visit needed (Waggel excess: £99)</p>
                </div>
              </div>
            </div>
          )
        },
        {
          id: 2,
          title: '"Catch problems before they become emergencies"',
          customerContext: [
            'Want to be a responsible owner',
            "Don't want to miss early warning signs",
            "Don't want to obsess and over-monitor"
          ],
          coreEmotion: 'GUILT + ANXIETY about missing something',
          singleCompanyFailures: [
            { company: 'Activity tracker alone', limitation: "Can show trends but can't interpret medical significance" },
            { company: 'Vet records alone', limitation: "Only sees problems after they happen, no prediction" },
            { company: 'Insurance alone', limitation: "Knows breed risks but not THIS dog's specific trajectory" }
          ],
          crossCompanyEnablers: [
            'PitPat activity trends (7-day rolling average)',
            'Biscuit weight logs (weekly measurements)',
            'Waggel breed/age risk factors (what to watch for)',
            'Joii symptom history (past concerns)'
          ],
          solutionName: '"Early Warning System"',
          solutionDemo: (
            <div className="solution-mockup early-warning">
              <div className="mockup-header warning">
                <span className="concern-level">HEALTH PATTERN DETECTED</span>
              </div>
              <div className="mockup-body">
                <h4>{demoData?.petName || 'Charlie'}'s Activity Trend (3 weeks):</h4>
                <div className="trend-chart">
                  <div className="trend-row"><span>Week 1:</span> <span className="trend-value">67 min/day</span></div>
                  <div className="trend-row"><span>Week 2:</span> <span className="trend-value down">61 min/day (-9%)</span></div>
                  <div className="trend-row"><span>Week 3:</span> <span className="trend-value down">58 min/day (-13% total)</span></div>
                </div>
                <p className="additional-signal">+ Weight: +0.8kg over same period</p>
                <p className="additional-signal">+ Breed risk: {demoData?.breed || 'German Shepherd'}s prone to hip dysplasia</p>
                <div className="interpretation-box">
                  <h4>WHAT THIS MIGHT MEAN:</h4>
                  <p>Early arthritis or joint discomfort. This pattern often appears 3-6 months before owners notice limping.</p>
                </div>
                <div className="recommendation-box">
                  <h4>RECOMMENDED ACTION:</h4>
                  <p>Book Joii vet check to assess gait and joints.</p>
                  <p className="savings-note">Early intervention can prevent £2,000-4,000 surgery.</p>
                </div>
              </div>
            </div>
          )
        },
        {
          id: 3,
          title: '"Get help at 3am without judgment"',
          customerContext: [
            'Puppy vomited twice, now seems okay',
            "It's 3:17am, no vets open",
            "Google says 'could be anything from nothing to fatal'"
          ],
          coreEmotion: 'PANIC + SHAME (am I being hysterical?)',
          singleCompanyFailures: [
            { company: 'Symptom checker alone', limitation: "Generic advice, doesn't know THIS dog's history or current state" },
            { company: 'Activity data alone', limitation: "Can show if active now, but can't interpret significance" },
            { company: 'Claims history alone', limitation: "Past problems don't help assess current situation" }
          ],
          crossCompanyEnablers: [
            "Biscuit logs → 'Dog has vomited 3 times in past 2 months, all minor'",
            "PitPat real-time → 'Currently active (playing), not lethargic'",
            "Joii symptom checker → 'Vomiting + active + breed + age = low concern'",
            "Waggel breed data → 'Cocker Spaniels: 80% of vomiting cases resolve without treatment'"
          ],
          solutionName: '"3am Panic Button"',
          solutionDemo: (
            <div className="solution-mockup panic-button">
              <div className="mockup-header low">
                <span className="concern-level">LOW CONCERN - Monitor Tonight</span>
              </div>
              <div className="mockup-body">
                <h4>Daisy's Context:</h4>
                <ul className="context-list">
                  <li><strong>Age:</strong> 2 years (healthy adult)</li>
                  <li><strong>History:</strong> Vomited 3 times this year (mild stomach)</li>
                  <li><strong>Right now:</strong> Still playful (activity normal)</li>
                  <li><strong>Last ate:</strong> 6pm (5 hours ago)</li>
                </ul>
                <div className="assessment-box">
                  <h4>ASSESSMENT:</h4>
                  <p>Likely ate something she shouldn't have. Based on Daisy's history and current activity, this will probably resolve on its own.</p>
                </div>
                <div className="tonight-plan">
                  <h4>TONIGHT:</h4>
                  <ul>
                    <li>Withhold food until morning</li>
                    <li>Offer small amounts of water</li>
                    <li>Monitor for lethargy or more vomiting</li>
                  </ul>
                </div>
                <div className="escalation-box">
                  <h4>CALL JOII VET NOW IF:</h4>
                  <ul>
                    <li>Vomits 2+ more times</li>
                    <li>Becomes lethargic (check activity on PitPat)</li>
                    <li>Blood in vomit</li>
                    <li>Not eating/drinking by morning</li>
                  </ul>
                </div>
                <p className="cost-line"><strong>COST:</strong> No vet visit needed = £0 tonight</p>
              </div>
            </div>
          )
        }
      ]
    },
    {
      id: 'chronic-anxiety',
      name: 'Chronic Anxiety Jobs',
      emoji: '2',
      description: 'Ongoing worries that erode peace of mind over time',
      jobs: [
        {
          id: 4,
          title: '"Feel confident I\'m doing enough"',
          customerContext: [
            'Work full-time, dog alone 8 hours',
            "Guilt about not walking dog 'enough'",
            'Comparison anxiety (Instagram dogs having adventures)'
          ],
          coreEmotion: 'GUILT + INADEQUACY',
          singleCompanyFailures: [
            { company: 'Activity tracker alone', limitation: "Shows minutes but can't say if that's 'enough' for THIS dog" },
            { company: 'Health records alone', limitation: "Can show outcomes but not connect to owner behavior" },
            { company: 'Generic advice', limitation: "Says '60 mins/day' but doesn't account for breed, age, individual needs" }
          ],
          crossCompanyEnablers: [
            "Waggel breed/age data → 'French Bulldogs age 4: low exercise needs due to breathing'",
            "PitPat activity tracking → 'Your dog: 35 min/day average'",
            "Biscuit weight logs → 'Healthy weight maintained at current activity'",
            "Joii health assessments → 'No joint/weight/behavior issues'"
          ],
          solutionName: '"Is This Enough?"',
          solutionDemo: (
            <div className="solution-mockup enough">
              <div className="mockup-header success">
                <span className="concern-level">{demoData?.petName || 'BRUCE'} IS THRIVING</span>
              </div>
              <div className="mockup-body">
                <div className="activity-summary">
                  <h4>Your Activity This Month:</h4>
                  <p className="big-number">{demoData?.avgActivity || 37} min/day average</p>
                  <p>Range: 22-58 min/day</p>
                </div>
                <div className="validation-box">
                  <h4>IS THIS ENOUGH? Yes! Here's why:</h4>
                  <ul className="check-list">
                    <li>Weight: Stable at healthy 11kg (Biscuit)</li>
                    <li>Energy: No destructive behavior logged (Biscuit)</li>
                    <li>Health: No joint issues, healthy assessment (Joii)</li>
                    <li>Breed needs: {demoData?.breed || 'French Bulldogs'} need 30-45 min/day</li>
                  </ul>
                </div>
                <div className="comparison-box">
                  <h4>YOUR DOG vs "INSTAGRAM DOGS":</h4>
                  <div className="breed-comparison">
                    <div className="breed-row">Border Collies need 90+ min/day</div>
                    <div className="breed-row">Labradors need 60-90 min/day</div>
                    <div className="breed-row highlight">{demoData?.breed || 'French Bulldogs'} need 30-45 min/day ← {demoData?.petName || 'Bruce'}</div>
                  </div>
                </div>
                <div className="outcome-box">
                  <h4>YOU'RE DOING GREAT:</h4>
                  <p>{demoData?.petName || 'Bruce'}'s health outcomes are in the <strong>top 25%</strong> for his breed. The variation (22-58 min) is GOOD—shows flexibility and response to his daily needs.</p>
                </div>
              </div>
            </div>
          )
        },
        {
          id: 5,
          title: '"Know I can afford to keep my pet if something happens"',
          customerContext: [
            'Love my dog, but budget is tight',
            "Terrified of £5,000 emergency I can't afford",
            "Don't want to face 'pay or put down' decision"
          ],
          coreEmotion: 'FEAR of losing pet due to money',
          singleCompanyFailures: [
            { company: 'Insurance alone', limitation: "Shows coverage but not how YOUR behavior affects risk" },
            { company: 'Activity data alone', limitation: "Can show patterns but not financial implications" },
            { company: 'Vet records alone', limitation: "Shows past costs but not future predictions" }
          ],
          crossCompanyEnablers: [
            "Waggel risk assessment → 'Your dog's lifetime claim risk: 65%, avg £3,200'",
            "Biscuit engagement → 'Users who log weight weekly: 40% fewer expensive claims'",
            "PitPat activity → 'Active dogs: £800 less in claims over lifetime'",
            "Joii preventive → 'Early consultations prevent 30% of emergency claims'"
          ],
          solutionName: '"Your Financial Safety Net"',
          solutionDemo: (
            <div className="solution-mockup financial">
              <div className="mockup-header">
                <span className="concern-level">YOUR LIFETIME PET COST FORECAST</span>
                <span className="concern-note">Luna (Cocker Spaniel, Age 3)</span>
              </div>
              <div className="mockup-body">
                <div className="scenario-comparison">
                  <div className="scenario current">
                    <h4>SCENARIO 1: Your Current Path</h4>
                    <div className="cost-breakdown">
                      <div className="cost-row">Insurance: £45/month × 12 years = £6,480</div>
                      <div className="cost-row">Expected claims (covered): £2,800</div>
                      <div className="cost-row">Preventive care: £600</div>
                      <div className="cost-row total">TOTAL: £7,278 over lifetime</div>
                    </div>
                  </div>
                  <div className="scenario optimized">
                    <h4>SCENARIO 2: If You Optimize</h4>
                    <div className="your-behaviors">
                      <p>Current activity: {demoData?.avgActivity || 58} min/day (top 30%)</p>
                      <p>Weight tracking: Weekly (reduces obesity risk 40%)</p>
                      <p>Joii usage: 2 consults/year (catches early issues)</p>
                    </div>
                    <div className="financial-impact">
                      <h5>FINANCIAL IMPACT:</h5>
                      <p>• 35% lower claim probability</p>
                      <p>• Expected claims: £1,820 (vs £2,800) = <strong>SAVE £980</strong></p>
                    </div>
                    <div className="cost-row total green">TOTAL: £6,498 over lifetime</div>
                  </div>
                </div>
                <div className="peace-of-mind">
                  <h4>PEACE OF MIND:</h4>
                  <p>Your maximum exposure (worst case) is capped at £18,579, and based on your current care pattern, you're tracking toward the lower end (£6,498).</p>
                  <p className="reassurance">You will NOT face a "pay or put down" decision.</p>
                </div>
              </div>
            </div>
          )
        }
      ]
    },
    {
      id: 'identity-social',
      name: 'Identity & Social Jobs',
      emoji: '3',
      description: 'Validating self-worth and creating meaning through pet ownership',
      jobs: [
        {
          id: 6,
          title: '"Prove I\'m a good owner (to myself and others)"',
          customerContext: [
            'First-time owner, feeling like imposter',
            'Friends/family judge pet choices',
            'Social media comparisons'
          ],
          coreEmotion: 'INADEQUACY + NEED FOR VALIDATION',
          singleCompanyFailures: [
            { company: 'Activity data alone', limitation: "Shows one dimension but not overall care quality" },
            { company: 'Health records alone', limitation: "Shows outcomes but not owner effort" },
            { company: 'Insurance alone', limitation: "Shows coverage but not care quality" }
          ],
          crossCompanyEnablers: [
            'Biscuit health tracking → Consistency of logs, weight management',
            'PitPat activity → Exercise adequacy for breed/age',
            'Joii preventive use → Proactive vs reactive care',
            'Waggel claims → Health outcomes, preventable vs unavoidable'
          ],
          solutionName: '"Your Pet Care Report"',
          solutionDemo: (
            <div className="solution-mockup report-card">
              <div className="mockup-header success">
                <span className="concern-level">{demoData?.petName || 'MILO'}'S CARE QUALITY REPORT</span>
              </div>
              <div className="mockup-body">
                <div className="overall-score">
                  <span className="score-number">8.7</span>
                  <span className="score-label">/10 (Top 15% of owners)</span>
                </div>
                <div className="score-breakdown">
                  <div className="score-category">
                    <h4>Physical Health <span className="cat-score">9.2/10</span></h4>
                    <div className="sub-scores">
                      <div className="sub-row">Exercise <span>9.5/10</span> ({demoData?.avgActivity || 58} min/day, breed needs 45)</div>
                      <div className="sub-row">Weight management <span>8.8/10</span> (Stable, healthy range)</div>
                      <div className="sub-row">Preventive care <span>9.3/10</span> (Checkups on schedule)</div>
                    </div>
                  </div>
                  <div className="score-category">
                    <h4>Mental Enrichment <span className="cat-score">8.1/10</span></h4>
                    <div className="sub-scores">
                      <div className="sub-row">Activity variety <span>7.8/10</span> (4 different walk routes)</div>
                      <div className="sub-row">Social interaction <span>8.5/10</span> ({demoData?.connectionCount || 2} dog park visits/week)</div>
                      <div className="sub-row">Training/games <span>8.0/10</span> (Regular engagement)</div>
                    </div>
                  </div>
                  <div className="score-category">
                    <h4>Proactive Care <span className="cat-score">8.9/10</span></h4>
                    <div className="sub-scores">
                      <div className="sub-row">Health monitoring <span>9.1/10</span> (Weekly weight checks)</div>
                      <div className="sub-row">Early intervention <span>8.8/10</span> (Joii consult before issues)</div>
                      <div className="sub-row">Financial planning <span>8.8/10</span> (Insured, emergency fund)</div>
                    </div>
                  </div>
                </div>
                <div className="validation-statement">
                  <p><strong>YOU ARE A GOOD OWNER.</strong> The evidence proves it.</p>
                </div>
              </div>
            </div>
          )
        },
        {
          id: 7,
          title: '"Create daily structure and purpose"',
          customerContext: [
            'WFH, days blur together',
            'Struggling with routine/discipline',
            'Pet provides forced structure'
          ],
          coreEmotion: 'NEED FOR MEANING + ACCOMPLISHMENT',
          singleCompanyFailures: [
            { company: 'Activity tracker alone', limitation: "Shows when you walk but not how it fits your life" },
            { company: 'Health logs alone', limitation: "Records events but doesn't optimize routine" },
            { company: 'Generic advice', limitation: "Suggests schedules but doesn't know YOUR patterns" }
          ],
          crossCompanyEnablers: [
            'Biscuit logs → When you typically do activities',
            "PitPat activity → Your dog's optimal routine emerges",
            'Joii consultations → Health outcomes from consistency',
            'Waggel claims → Cost of routine disruption'
          ],
          solutionName: '"Your Rhythm"',
          solutionDemo: (
            <div className="solution-mockup rhythm">
              <div className="mockup-header">
                <span className="concern-level">YOUR DAILY RHYTHM</span>
                <span className="concern-note">Optimized for You & {demoData?.petName || 'Charlie'}</span>
              </div>
              <div className="mockup-body">
                <div className="routine-block">
                  <h4>MORNING ROUTINE (7:00-9:00am)</h4>
                  <p className="consistency-badge">Your pattern: 94% consistent weekdays</p>
                  <ul className="routine-steps">
                    <li><span className="time">7:15am</span> Wake up, let {demoData?.petName || 'Charlie'} out</li>
                    <li><span className="time">7:30am</span> Feed breakfast ({demoData?.petName || 'Charlie'}'s peak hunger)</li>
                    <li><span className="time">8:00am</span> Morning walk (35 min avg)</li>
                  </ul>
                  <div className="why-works">
                    <h5>WHY THIS WORKS FOR YOU:</h5>
                    <ul>
                      <li>{demoData?.petName || 'Charlie'}'s activity peak: 8am-10am (PitPat data)</li>
                      <li>Your energy: Highest before work starts</li>
                      <li>{demoData?.petName || 'Charlie'} maintains weight with morning exercise</li>
                    </ul>
                  </div>
                </div>
                <div className="impact-box">
                  <h4>YOUR IMPACT:</h4>
                  <p>Days you follow this rhythm: {demoData?.petName || 'Charlie'}'s health score <strong>8.9/10</strong></p>
                  <p>Days you don't: {demoData?.petName || 'Charlie'}'s health score <strong>7.1/10</strong></p>
                  <p className="highlight">YOUR routine creates {demoData?.petName || 'Charlie'}'s health.</p>
                </div>
                <div className="streaks">
                  <h4>STREAKS & ACCOMPLISHMENTS:</h4>
                  <p>Current streak: <strong>12 days</strong> following rhythm</p>
                  <p>This month: <strong>89% consistency</strong> (your best yet!)</p>
                </div>
              </div>
            </div>
          )
        }
      ]
    },
    {
      id: 'life-transition',
      name: 'Life Transition Jobs',
      emoji: '4',
      description: 'Navigating major changes without abandoning responsibilities',
      jobs: [
        {
          id: 8,
          title: '"Navigate major life change without abandoning my pet"',
          customerContext: [
            'New baby on the way, worried about managing pet + infant',
            'New job with longer hours, guilt about less time',
            'Moving house, stress about pet adjusting'
          ],
          coreEmotion: 'FEAR of failing pet during transition',
          singleCompanyFailures: [
            { company: 'Activity tracker alone', limitation: "Can show decline but can't provide guidance" },
            { company: 'Vet advice alone', limitation: "Generic tips, doesn't know YOUR situation" },
            { company: 'Insurance alone', limitation: "Covers problems but doesn't prevent them" }
          ],
          crossCompanyEnablers: [
            'Waggel demographic data → Other customers who had babies, moved, etc.',
            'PitPat activity → How activity patterns changed during transitions',
            'Biscuit logs → What adjustments successful customers made',
            'Joii consultations → Common concerns during transitions, outcomes'
          ],
          solutionName: '"Your Transition Playbook"',
          solutionDemo: (
            <div className="solution-mockup transition">
              <div className="mockup-header">
                <span className="concern-level">NEW BABY TRANSITION PLAN</span>
                <span className="concern-note">Based on 347 customers with your profile</span>
              </div>
              <div className="mockup-body">
                <div className="situation-box">
                  <h4>YOUR SITUATION:</h4>
                  <ul>
                    <li><strong>Dog:</strong> {demoData?.petName || 'Bella'} ({demoData?.breed || 'Labrador'}, age 5, medium energy)</li>
                    <li><strong>Baby due:</strong> 6 weeks</li>
                    <li><strong>Your concern:</strong> "Will I have time for both?"</li>
                  </ul>
                </div>
                <div className="phase-box">
                  <h4>WEEKS 0-4 (Baby Newborn):</h4>
                  <p className="reality-check">Reality: Survival mode. Lower your expectations.</p>
                  <div className="what-happens">
                    <h5>WHAT ACTUALLY HAPPENS (from other customers):</h5>
                    <ul>
                      <li>Average activity drops to 35 min/day</li>
                      <li>60% of walks are shorter than planned</li>
                      <li>Partners/friends help with 40% of dog care</li>
                    </ul>
                  </div>
                  <div className="minimum-routine">
                    <h5>YOUR MINIMUM VIABLE ROUTINE:</h5>
                    <ul>
                      <li><strong>Morning:</strong> 15-20 min walk (partner does this)</li>
                      <li><strong>Evening:</strong> 15-20 min walk or backyard play</li>
                      <li><strong>Feeding/basics:</strong> On schedule (critical for stability)</li>
                    </ul>
                  </div>
                </div>
                <div className="success-metrics">
                  <h4>SUCCESS METRICS (from similar customers):</h4>
                  <ul className="check-list">
                    <li>73% maintained dog's healthy weight</li>
                    <li>82% reported no behavioral issues</li>
                    <li>91% kept their dog (no rehoming)</li>
                  </ul>
                </div>
                <p className="reassurance">YOU WILL GET THROUGH THIS.</p>
              </div>
            </div>
          )
        }
      ]
    },
    {
      id: 'meaning-connection',
      name: 'Meaning & Connection Jobs',
      emoji: '5',
      description: 'Finding deeper purpose and preserving memories',
      jobs: [
        {
          id: 9,
          title: '"Create moments of connection in isolated life"',
          customerContext: [
            'Living alone, WFH, minimal social interaction',
            'Pet is primary relationship',
            'Seeking meaningful connection moments'
          ],
          coreEmotion: 'LONELINESS + NEED FOR BONDING',
          singleCompanyFailures: [
            { company: 'Activity tracker alone', limitation: "Shows minutes together but not quality" },
            { company: 'Health logs alone', limitation: "Records events but not emotional connection" },
            { company: 'Generic tips', limitation: "'Spend quality time' doesn't tell you WHEN or HOW" }
          ],
          crossCompanyEnablers: [
            "Biscuit logs → When you log positive moments ('cuddle time,' 'played fetch')",
            "PitPat activity → When you're most engaged with dog",
            'Your routine patterns → When you have time/energy for quality moments'
          ],
          solutionName: '"Your Connection Moments"',
          solutionDemo: (
            <div className="solution-mockup connection">
              <div className="mockup-header success">
                <span className="concern-level">YOUR WEEKLY CONNECTION QUALITY REPORT</span>
              </div>
              <div className="mockup-body">
                <div className="headline-stat">
                  <span className="big-number">12</span>
                  <span className="stat-label">HIGH-QUALITY BONDING MOMENTS THIS WEEK</span>
                  <p className="improvement">(You averaged 8/week last month - 50% improvement!)</p>
                </div>
                <div className="best-times">
                  <h4>YOUR BEST CONNECTION TIMES:</h4>
                  <div className="time-block">
                    <h5>MORNING CUDDLES (7:00-7:30am)</h5>
                    <p className="quality-score">Quality score: 9.2/10</p>
                    <p><strong>Why it works:</strong> Both of you just waking up, calm energy. Your cortisol lowest at this time. {demoData?.petName || 'Max'}'s tail wags: 45/min (high happiness)</p>
                    <p className="keep-doing">Keep doing this. It's your best moment.</p>
                  </div>
                  <div className="time-block">
                    <h5>EVENING WALKS (7:00-7:45pm)</h5>
                    <p className="quality-score">Quality score: 8.8/10</p>
                    <p><strong>Why it works:</strong> Both energized (post-workday relief). {demoData?.petName || 'Max'}'s activity enthusiasm: Top 10% energy. Phone mostly in pocket (present).</p>
                    <p className="keep-doing">This is when you're most TOGETHER.</p>
                  </div>
                </div>
                <div className="quality-summary">
                  <h4>Quality &gt; Quantity:</h4>
                  <p>Minutes together: 247 this week</p>
                  <p>High-quality minutes: <strong>156 (63%)</strong></p>
                </div>
                <p className="validation-statement">YOU'RE NOT ALONE WITH {(demoData?.petName || 'MAX').toUpperCase()}.<br/>You're creating connection that matters.</p>
              </div>
            </div>
          )
        },
        {
          id: 10,
          title: '"Leave legacy and meaning through pet relationship"',
          customerContext: [
            'Aging pet (years 10-15)',
            'Awareness of limited time',
            'Want to capture memories and meaning'
          ],
          coreEmotion: 'GRIEF PREPARATION + LEGACY PRESERVATION',
          singleCompanyFailures: [
            { company: 'Activity data alone', limitation: "Just numbers, no narrative or meaning" },
            { company: 'Health records alone', limitation: "Medical history, not life story" },
            { company: 'Photos alone', limitation: "Images but no context or analysis" }
          ],
          crossCompanyEnablers: [
            'Entire history → All data from puppy to senior',
            'Milestone moments → First walk, health challenges overcome, adventures',
            'Patterns evolved → How relationship changed over time',
            'Impact quantified → What this pet gave you'
          ],
          solutionName: '"Your Story Together"',
          solutionDemo: (
            <div className="solution-mockup legacy">
              <div className="mockup-header legacy-header">
                <span className="concern-level">LUCY'S LIFE STORY</span>
                <span className="concern-note">2012-2026 (14 years together)</span>
              </div>
              <div className="mockup-body">
                <div className="chapter">
                  <h4>CHAPTER 1: THE BEGINNING (2012-2014)</h4>
                  <p className="milestone">First walk logged: May 15, 2012 - Richmond Park</p>
                  <p>Early memories: 487 walks in year 1, 2,847 health logs (you tracked everything!)</p>
                </div>
                <div className="chapter">
                  <h4>CHAPTER 2: THE ADVENTURES (2015-2019)</h4>
                  <p>Peak activity: 2017 (avg 78 min/day)</p>
                  <p className="milestone">Longest walk: 8.2 miles (Lake District, July 2018)</p>
                </div>
                <div className="impact-section">
                  <h4>YOUR IMPACT ON LUCY:</h4>
                  <div className="impact-stats">
                    <p>Total walks together: <strong>5,847</strong></p>
                    <p>Total miles: <strong>11,234</strong></p>
                    <p>Years added through good care: <strong>2-3 estimated</strong></p>
                  </div>
                  <p className="highlight">Her life is longer and better because of you.</p>
                </div>
                <div className="gave-you-section">
                  <h4>WHAT LUCY GAVE YOU:</h4>
                  <ul>
                    <li>Days you left the house because of her: 4,891/5,110 (96%)</li>
                    <li>Social connections via her: 47 people you'd never have met</li>
                    <li>Taught you patience, routine, care</li>
                  </ul>
                </div>
                <div className="final-statement">
                  <p><strong>You gave her a good life.</strong></p>
                  <p><strong>She gave you a better one.</strong></p>
                </div>
              </div>
            </div>
          )
        }
      ]
    }
  ];

  const activeJobs = categories.find(c => c.id === activeCategory)?.jobs || [];

  if (loading) {
    return (
      <div className="app-container">
        <BackToApps />
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading job solutions framework...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container job-solutions">
      <BackToApps />
      <header className="app-header">
        <h1>Cross-Company Job Solutions</h1>
        <p className="subtitle">Customer-centric design: solving jobs impossible with single-company data</p>
      </header>

      {/* Framework Intro */}
      <section className="framework-intro">
        <div className="intro-content">
          <div className="key-insight">
            <h3>Key Insight</h3>
            <p>The most valuable jobs are the ones customers struggle with most—and those are exactly the jobs that require seeing across multiple dimensions of pet ownership.</p>
          </div>
          <div className="framework-steps">
            <h3>Framework: Job → Data → Solution</h3>
            <div className="steps">
              <div className="step">
                <span className="step-num">1</span>
                <span>Identify the job customers are trying to get done</span>
              </div>
              <div className="step">
                <span className="step-num">2</span>
                <span>Show why single-company data fails to fulfill it</span>
              </div>
              <div className="step">
                <span className="step-num">3</span>
                <span>Reveal how cross-company data enables the job</span>
              </div>
              <div className="step">
                <span className="step-num">4</span>
                <span>Design the customer experience that fulfills the job</span>
              </div>
            </div>
          </div>
        </div>
        <div className="organizing-principle">
          <strong>Organizing Principle:</strong> Customer moments that matter, not company capabilities
        </div>
      </section>

      {/* Category Tabs */}
      <nav className="category-tabs">
        {categories.map(cat => (
          <button
            key={cat.id}
            className={`category-tab ${activeCategory === cat.id ? 'active' : ''}`}
            onClick={() => { setActiveCategory(cat.id); setExpandedJob(null); }}
          >
            <span className="cat-part">Part {cat.emoji}</span>
            <span className="cat-name">{cat.name}</span>
          </button>
        ))}
      </nav>

      {/* Category Description */}
      <div className="category-description">
        <p>{categories.find(c => c.id === activeCategory)?.description}</p>
      </div>

      {/* Jobs List */}
      <section className="jobs-list">
        {activeJobs.map(job => (
          <div key={job.id} className={`job-card ${expandedJob === job.id ? 'expanded' : ''}`}>
            <button
              className="job-header"
              onClick={() => setExpandedJob(expandedJob === job.id ? null : job.id)}
            >
              <span className="job-number">Job {job.id}</span>
              <span className="job-title">{job.title}</span>
              <span className="expand-icon">{expandedJob === job.id ? '−' : '+'}</span>
            </button>

            {expandedJob === job.id && (
              <div className="job-content">
                {/* Customer Context */}
                <div className="content-section context">
                  <h4>Customer Context</h4>
                  <ul>
                    {job.customerContext.map((ctx, i) => (
                      <li key={i}>{ctx}</li>
                    ))}
                  </ul>
                  <p className="core-emotion">Core emotion: <strong>{job.coreEmotion}</strong></p>
                </div>

                {/* Why Single-Company Fails */}
                <div className="content-section failures">
                  <h4>Why Single-Company Data Fails</h4>
                  <div className="failures-table">
                    {job.singleCompanyFailures.map((failure, i) => (
                      <div key={i} className="failure-row">
                        <span className="company-name">{failure.company}</span>
                        <span className="limitation">{failure.limitation}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cross-Company Enablers */}
                <div className="content-section enablers">
                  <h4>How Cross-Company Data Enables the Job</h4>
                  <ul className="enablers-list">
                    {job.crossCompanyEnablers.map((enabler, i) => (
                      <li key={i}>{enabler}</li>
                    ))}
                  </ul>
                </div>

                {/* Solution Demo */}
                <div className="content-section solution">
                  <h4>The Customer Solution: {job.solutionName}</h4>
                  <p className="solution-intro">What the customer sees:</p>
                  {job.solutionDemo}
                </div>

                {/* Job Fulfilled */}
                <div className="content-section fulfilled">
                  <h4>Job Fulfilled</h4>
                  <ul className="check-list">
                    <li>Eliminates anxiety through evidence specific to THIS dog</li>
                    <li>Gives clear next action (not ambiguous 'monitor')</li>
                    <li>Provides financial transparency</li>
                    <li>Uses personalized data, not generic advice</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Measurement Framework */}
      <section className="measurement-section">
        <h2>Measurement: Job Completion Metrics</h2>
        <div className="metrics-comparison">
          <div className="metrics-column stop">
            <h4>Stop Measuring These (Company Metrics):</h4>
            <ul>
              <li>App engagement time</li>
              <li>Feature usage rates</li>
              <li>Click-through rates</li>
              <li>DAU/MAU</li>
            </ul>
          </div>
          <div className="metrics-column start">
            <h4>Start Measuring These (Job Metrics):</h4>
            <ul>
              <li>% panic moments resolved without vet</li>
              <li>Cost saved via early detection</li>
              <li>Guilt reduction scores</li>
              <li>Care decision confidence</li>
              <li>Pet rehoming rate reduction</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Conclusion */}
      <section className="conclusion-section">
        <h2>Customer-Centric Wins</h2>
        <div className="conclusion-content">
          <div className="not-box">
            <h4>The most valuable use of cross-company data is NOT:</h4>
            <ul>
              <li>"What can we sell customers?"</li>
              <li>"How do we monetize the data?"</li>
              <li>"What features can we build?"</li>
            </ul>
          </div>
          <div className="is-box">
            <h4>The most valuable use IS:</h4>
            <ul>
              <li>"What jobs are customers struggling with?"</li>
              <li>"How can we help them complete those jobs?"</li>
              <li>"What's impossible with single-company data but possible with pooled data?"</li>
            </ul>
          </div>
        </div>
        <div className="key-takeaway">
          <p>When you solve the jobs customers care about most, the business outcomes follow: <strong>customer retention</strong> (you're irreplaceable), <strong>willingness to pay</strong> (you're valuable), <strong>word of mouth</strong> (you're remarkable), and <strong>data sharing consent</strong> (you're trustworthy).</p>
          <p className="final-line">Start with the job. The solution will follow.</p>
        </div>
      </section>

      <style>{`
        .job-solutions {
          max-width: 1100px;
          margin: 0 auto;
          padding: 2rem;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #1e293b;
          background: #f8fafc;
          min-height: 100vh;
        }

        .app-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .app-header h1 {
          font-size: 2.25rem;
          margin: 0 0 0.5rem;
          color: #0f172a;
          font-weight: 700;
        }

        .subtitle {
          color: #64748b;
          margin: 0;
          font-size: 1.1rem;
        }

        /* Framework Intro */
        .framework-intro {
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          border-radius: 1rem;
          padding: 2rem;
          margin-bottom: 2rem;
          color: white;
        }

        .intro-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2rem;
        }

        @media (max-width: 768px) {
          .intro-content {
            grid-template-columns: 1fr;
          }
        }

        .key-insight {
          background: rgba(251, 191, 36, 0.15);
          border-left: 4px solid #fbbf24;
          padding: 1rem 1.25rem;
          border-radius: 0 0.5rem 0.5rem 0;
        }

        .key-insight h3 {
          margin: 0 0 0.5rem;
          color: #fbbf24;
        }

        .key-insight p {
          margin: 0;
          line-height: 1.5;
        }

        .framework-steps h3 {
          margin: 0 0 1rem;
          color: #e2e8f0;
        }

        .steps {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .step {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-size: 0.9rem;
        }

        .step-num {
          width: 24px;
          height: 24px;
          background: #3b82f6;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 0.8rem;
          flex-shrink: 0;
        }

        .organizing-principle {
          margin-top: 1.5rem;
          padding-top: 1rem;
          border-top: 1px solid rgba(255,255,255,0.2);
          text-align: center;
          font-style: italic;
          color: #94a3b8;
        }

        /* Category Tabs */
        .category-tabs {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1rem;
          flex-wrap: wrap;
        }

        .category-tab {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 0.75rem 1rem;
          border: 2px solid #e2e8f0;
          background: white;
          border-radius: 0.75rem;
          cursor: pointer;
          transition: all 0.2s;
          min-width: 140px;
        }

        .category-tab:hover {
          border-color: #3b82f6;
        }

        .category-tab.active {
          background: #3b82f6;
          border-color: #3b82f6;
          color: white;
        }

        .cat-part {
          font-size: 0.75rem;
          opacity: 0.7;
        }

        .cat-name {
          font-size: 0.85rem;
          font-weight: 600;
        }

        .category-description {
          background: #eff6ff;
          padding: 1rem 1.25rem;
          border-radius: 0.5rem;
          margin-bottom: 1.5rem;
          color: #1e40af;
        }

        .category-description p {
          margin: 0;
        }

        /* Jobs List */
        .jobs-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .job-card {
          background: white;
          border-radius: 0.75rem;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .job-header {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1.25rem;
          background: white;
          border: none;
          cursor: pointer;
          text-align: left;
        }

        .job-header:hover {
          background: #f8fafc;
        }

        .job-number {
          background: #3b82f6;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.8rem;
          font-weight: 600;
          flex-shrink: 0;
        }

        .job-title {
          flex: 1;
          font-size: 1.1rem;
          font-weight: 500;
          color: #1e293b;
        }

        .expand-icon {
          font-size: 1.5rem;
          color: #64748b;
          font-weight: 300;
        }

        .job-card.expanded .job-header {
          border-bottom: 1px solid #e2e8f0;
        }

        .job-content {
          padding: 1.5rem;
        }

        .content-section {
          margin-bottom: 1.5rem;
          padding-bottom: 1.5rem;
          border-bottom: 1px solid #f1f5f9;
        }

        .content-section:last-child {
          margin-bottom: 0;
          padding-bottom: 0;
          border-bottom: none;
        }

        .content-section h4 {
          margin: 0 0 0.75rem;
          font-size: 1rem;
          color: #1e293b;
        }

        .content-section.context ul {
          margin: 0 0 0.75rem;
          padding-left: 1.25rem;
        }

        .content-section.context li {
          margin-bottom: 0.25rem;
          color: #475569;
        }

        .core-emotion {
          background: #fef3c7;
          padding: 0.5rem 0.75rem;
          border-radius: 0.25rem;
          margin: 0;
          font-size: 0.9rem;
        }

        /* Failures Table */
        .failures-table {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .failure-row {
          display: grid;
          grid-template-columns: 140px 1fr;
          gap: 1rem;
          padding: 0.75rem;
          background: #fef2f2;
          border-radius: 0.5rem;
          align-items: start;
        }

        .company-name {
          font-weight: 600;
          color: #991b1b;
          font-size: 0.85rem;
        }

        .limitation {
          font-size: 0.85rem;
          color: #7f1d1d;
        }

        /* Enablers List */
        .enablers-list {
          margin: 0;
          padding-left: 1.25rem;
        }

        .enablers-list li {
          margin-bottom: 0.5rem;
          color: #166534;
          background: #f0fdf4;
          padding: 0.5rem 0.75rem;
          margin-left: -1.25rem;
          padding-left: 2rem;
          border-radius: 0.25rem;
        }

        /* Solution Section */
        .content-section.solution {
          background: #f8fafc;
          margin: 0 -1.5rem;
          padding: 1.5rem;
          border-bottom: none;
        }

        .solution-intro {
          color: #64748b;
          font-size: 0.9rem;
          margin-bottom: 1rem;
        }

        /* Solution Mockups */
        .solution-mockup {
          background: white;
          border-radius: 0.75rem;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          border: 1px solid #e2e8f0;
        }

        .mockup-header {
          padding: 1rem 1.25rem;
          color: white;
          background: #64748b;
        }

        .mockup-header.moderate { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .mockup-header.warning { background: linear-gradient(135deg, #f59e0b, #ea580c); }
        .mockup-header.low { background: linear-gradient(135deg, #22c55e, #16a34a); }
        .mockup-header.success { background: linear-gradient(135deg, #22c55e, #16a34a); }
        .mockup-header.legacy-header { background: linear-gradient(135deg, #8b5cf6, #7c3aed); }

        .concern-level {
          display: block;
          font-weight: 700;
          font-size: 1rem;
        }

        .concern-note {
          display: block;
          font-size: 0.85rem;
          opacity: 0.9;
          margin-top: 0.25rem;
        }

        .mockup-body {
          padding: 1.25rem;
        }

        .mockup-body h4 {
          margin: 0 0 0.75rem;
          font-size: 0.9rem;
          color: #374151;
        }

        .mockup-body h5 {
          margin: 0.75rem 0 0.5rem;
          font-size: 0.85rem;
          color: #475569;
        }

        .signal-list {
          list-style: none;
          margin: 0 0 1rem;
          padding: 0;
        }

        .signal-list li {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.5rem;
          font-size: 0.9rem;
        }

        .signal-icon {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
        }

        .signal-icon.warning { background: #fef3c7; color: #92400e; }
        .signal-icon.info { background: #dbeafe; color: #1e40af; }

        .recommendation-box, .assessment-box, .interpretation-box {
          background: #eff6ff;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-top: 1rem;
        }

        .recommendation-box h4, .assessment-box h4, .interpretation-box h4 {
          color: #1e40af;
          margin: 0 0 0.5rem;
        }

        .rec-action {
          font-weight: 600;
          color: #1e40af;
          margin: 0 0 0.5rem;
        }

        .rec-why, .rec-cost {
          font-size: 0.85rem;
          color: #475569;
          margin: 0.5rem 0;
        }

        .savings-note {
          color: #16a34a;
          font-weight: 600;
          font-size: 0.9rem;
        }

        .trend-chart {
          background: #f8fafc;
          padding: 0.75rem;
          border-radius: 0.5rem;
          margin-bottom: 0.75rem;
        }

        .trend-row {
          display: flex;
          justify-content: space-between;
          padding: 0.25rem 0;
          font-size: 0.9rem;
        }

        .trend-value { font-weight: 600; }
        .trend-value.down { color: #dc2626; }

        .additional-signal {
          font-size: 0.85rem;
          color: #64748b;
          margin: 0.25rem 0;
        }

        .context-list {
          list-style: none;
          padding: 0;
          margin: 0 0 1rem;
        }

        .context-list li {
          padding: 0.25rem 0;
          font-size: 0.9rem;
        }

        .tonight-plan, .escalation-box {
          margin-top: 1rem;
        }

        .tonight-plan ul, .escalation-box ul {
          margin: 0.5rem 0 0;
          padding-left: 1.25rem;
        }

        .tonight-plan li, .escalation-box li {
          font-size: 0.9rem;
          margin-bottom: 0.25rem;
        }

        .escalation-box {
          background: #fef2f2;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .escalation-box h4 {
          color: #991b1b;
        }

        .cost-line {
          margin-top: 1rem;
          font-size: 0.9rem;
        }

        /* Enough Solution */
        .activity-summary {
          text-align: center;
          margin-bottom: 1rem;
        }

        .big-number {
          font-size: 2rem;
          font-weight: 700;
          color: #16a34a;
          margin: 0;
        }

        .validation-box, .comparison-box, .outcome-box {
          background: #f0fdf4;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .check-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .check-list li {
          padding: 0.25rem 0;
          padding-left: 1.5rem;
          position: relative;
        }

        .check-list li::before {
          content: "✓";
          position: absolute;
          left: 0;
          color: #16a34a;
          font-weight: 700;
        }

        .breed-comparison {
          font-size: 0.9rem;
        }

        .breed-row {
          padding: 0.25rem 0;
        }

        .breed-row.highlight {
          background: #dcfce7;
          padding: 0.5rem;
          border-radius: 0.25rem;
          font-weight: 600;
        }

        /* Financial Solution */
        .scenario-comparison {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          margin-bottom: 1rem;
        }

        @media (max-width: 600px) {
          .scenario-comparison {
            grid-template-columns: 1fr;
          }
        }

        .scenario {
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .scenario.current {
          background: #f8fafc;
        }

        .scenario.optimized {
          background: #f0fdf4;
        }

        .scenario h4 {
          margin: 0 0 0.75rem;
          font-size: 0.9rem;
        }

        .cost-breakdown {
          font-size: 0.85rem;
        }

        .cost-row {
          padding: 0.25rem 0;
        }

        .cost-row.total {
          border-top: 1px solid #e2e8f0;
          margin-top: 0.5rem;
          padding-top: 0.5rem;
          font-weight: 600;
        }

        .cost-row.total.green {
          color: #16a34a;
        }

        .your-behaviors {
          font-size: 0.85rem;
          margin-bottom: 0.75rem;
        }

        .financial-impact {
          background: rgba(255,255,255,0.5);
          padding: 0.75rem;
          border-radius: 0.25rem;
          margin-bottom: 0.75rem;
        }

        .peace-of-mind {
          background: #eff6ff;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .reassurance {
          font-weight: 700;
          color: #1e40af;
          margin-top: 0.5rem;
        }

        /* Report Card Solution */
        .overall-score {
          text-align: center;
          margin-bottom: 1.5rem;
        }

        .score-number {
          font-size: 3rem;
          font-weight: 700;
          color: #16a34a;
        }

        .score-label {
          font-size: 1rem;
          color: #64748b;
        }

        .score-breakdown {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .score-category {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .score-category h4 {
          display: flex;
          justify-content: space-between;
          margin: 0 0 0.5rem;
        }

        .cat-score {
          color: #16a34a;
        }

        .sub-scores {
          font-size: 0.85rem;
        }

        .sub-row {
          display: flex;
          justify-content: space-between;
          padding: 0.25rem 0;
          color: #64748b;
        }

        .validation-statement {
          text-align: center;
          margin-top: 1rem;
          font-size: 1.1rem;
        }

        /* Rhythm Solution */
        .routine-block {
          margin-bottom: 1.5rem;
        }

        .consistency-badge {
          background: #dcfce7;
          color: #166534;
          display: inline-block;
          padding: 0.25rem 0.75rem;
          border-radius: 1rem;
          font-size: 0.8rem;
          margin-bottom: 0.75rem;
        }

        .routine-steps {
          list-style: none;
          padding: 0;
          margin: 0 0 1rem;
        }

        .routine-steps li {
          display: flex;
          gap: 0.75rem;
          padding: 0.5rem 0;
          border-bottom: 1px solid #f1f5f9;
        }

        .time {
          font-weight: 600;
          color: #3b82f6;
          width: 60px;
        }

        .why-works {
          background: #f8fafc;
          padding: 0.75rem;
          border-radius: 0.5rem;
        }

        .why-works ul {
          margin: 0;
          padding-left: 1.25rem;
          font-size: 0.85rem;
        }

        .impact-box {
          background: #fef3c7;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .impact-box .highlight {
          font-weight: 700;
          color: #92400e;
          margin-top: 0.5rem;
        }

        .streaks {
          background: #f0fdf4;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        /* Transition Solution */
        .situation-box {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .situation-box ul {
          margin: 0.5rem 0 0;
          padding-left: 1.25rem;
        }

        .phase-box {
          border: 2px solid #e2e8f0;
          border-radius: 0.5rem;
          padding: 1rem;
          margin-bottom: 1rem;
        }

        .reality-check {
          font-style: italic;
          color: #64748b;
          margin-bottom: 0.75rem;
        }

        .what-happens, .minimum-routine {
          background: #f8fafc;
          padding: 0.75rem;
          border-radius: 0.25rem;
          margin-bottom: 0.75rem;
        }

        .success-metrics {
          background: #f0fdf4;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        /* Connection Solution */
        .headline-stat {
          text-align: center;
          margin-bottom: 1.5rem;
        }

        .headline-stat .big-number {
          font-size: 3.5rem;
        }

        .stat-label {
          display: block;
          font-size: 0.9rem;
          color: #64748b;
        }

        .improvement {
          color: #16a34a;
          font-size: 0.9rem;
        }

        .best-times {
          margin-bottom: 1rem;
        }

        .time-block {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 0.75rem;
        }

        .time-block h5 {
          margin: 0 0 0.5rem;
          color: #1e293b;
        }

        .quality-score {
          color: #16a34a;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }

        .keep-doing {
          font-style: italic;
          color: #7c3aed;
          margin-top: 0.5rem;
        }

        .quality-summary {
          background: #f0fdf4;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        /* Legacy Solution */
        .chapter {
          border-left: 3px solid #8b5cf6;
          padding-left: 1rem;
          margin-bottom: 1rem;
        }

        .milestone {
          color: #7c3aed;
          font-weight: 500;
        }

        .impact-section, .gave-you-section {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .impact-stats p {
          margin: 0.25rem 0;
        }

        .final-statement {
          text-align: center;
          padding: 1rem;
          background: linear-gradient(135deg, #f0f4ff 0%, #faf5ff 100%);
          border-radius: 0.5rem;
        }

        .final-statement p {
          margin: 0.25rem 0;
          font-size: 1.1rem;
        }

        /* Fulfilled Section */
        .content-section.fulfilled {
          background: #f0fdf4;
          margin: 0 -1.5rem -1.5rem;
          padding: 1.5rem;
          border-radius: 0 0 0.75rem 0.75rem;
        }

        /* Measurement Section */
        .measurement-section {
          background: white;
          border-radius: 1rem;
          padding: 1.5rem;
          margin-bottom: 2rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .measurement-section h2 {
          margin: 0 0 1rem;
          font-size: 1.25rem;
        }

        .metrics-comparison {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
        }

        @media (max-width: 600px) {
          .metrics-comparison {
            grid-template-columns: 1fr;
          }
        }

        .metrics-column {
          padding: 1rem;
          border-radius: 0.75rem;
        }

        .metrics-column.stop {
          background: #fef2f2;
        }

        .metrics-column.start {
          background: #f0fdf4;
        }

        .metrics-column h4 {
          margin: 0 0 0.75rem;
          font-size: 0.95rem;
        }

        .metrics-column.stop h4 {
          color: #991b1b;
        }

        .metrics-column.start h4 {
          color: #166534;
        }

        .metrics-column ul {
          margin: 0;
          padding-left: 1.25rem;
        }

        .metrics-column li {
          margin-bottom: 0.25rem;
          font-size: 0.9rem;
        }

        /* Conclusion */
        .conclusion-section {
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          border-radius: 1rem;
          padding: 2rem;
          color: white;
        }

        .conclusion-section h2 {
          margin: 0 0 1.5rem;
          text-align: center;
        }

        .conclusion-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
          margin-bottom: 1.5rem;
        }

        @media (max-width: 600px) {
          .conclusion-content {
            grid-template-columns: 1fr;
          }
        }

        .not-box, .is-box {
          padding: 1rem;
          border-radius: 0.75rem;
        }

        .not-box {
          background: rgba(239, 68, 68, 0.2);
          border: 1px solid rgba(239, 68, 68, 0.3);
        }

        .is-box {
          background: rgba(34, 197, 94, 0.2);
          border: 1px solid rgba(34, 197, 94, 0.3);
        }

        .not-box h4, .is-box h4 {
          margin: 0 0 0.75rem;
          font-size: 0.9rem;
        }

        .not-box ul, .is-box ul {
          margin: 0;
          padding-left: 1.25rem;
        }

        .not-box li, .is-box li {
          margin-bottom: 0.25rem;
          font-size: 0.9rem;
        }

        .key-takeaway {
          background: rgba(255,255,255,0.1);
          padding: 1.25rem;
          border-radius: 0.75rem;
          text-align: center;
        }

        .key-takeaway p {
          margin: 0 0 0.75rem;
          line-height: 1.6;
        }

        .final-line {
          font-size: 1.1rem;
          font-weight: 600;
          color: #fbbf24;
          margin: 0 !important;
        }

        /* Loading */
        .loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 50vh;
        }

        .spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #e2e8f0;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
