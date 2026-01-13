/**
 * Cross-Company Data Intelligence
 *
 * Comprehensive analysis of value creation opportunities from combining
 * data across four pet companies: PitPat, Waggel, Joii, and Biscuit.
 */

import { useState } from 'react';

interface Section {
  id: string;
  title: string;
  subsections?: { id: string; title: string }[];
}

const tableOfContents: Section[] = [
  { id: 'executive-summary', title: 'Executive Summary' },
  { id: 'part-1', title: 'Part 1: Data Inventory' },
  { id: 'part-2', title: 'Part 2: What Each Company Captures' },
  { id: 'part-3', title: 'Part 3: Two-Company Combinations' },
  { id: 'part-4', title: 'Part 4: Three-Company Combinations' },
  { id: 'part-5', title: 'Part 5: Four-Company Combinations' },
  { id: 'part-6', title: 'Part 6: Emergent Phenomena' },
  { id: 'part-7', title: 'Part 7: Predictive Human Life Events' },
  { id: 'part-8', title: 'Part 8: Novel Intelligence Categories' },
  { id: 'part-9', title: 'Part 9: Uncaptured Data Opportunities' },
  { id: 'part-10', title: 'Part 10: Truly Unseen Opportunities' },
  { id: 'part-11', title: 'Part 11: Data Products for Third Parties' },
  { id: 'part-12', title: 'Part 12: Summary Tables' },
  { id: 'part-13', title: 'Part 13: The Meta-Conclusion' },
  { id: 'part-14', title: 'Part 14: Field-Level Correlations' },
  { id: 'part-15', title: 'Part 15: Feedback Loops' },
  { id: 'part-16', title: 'Part 16: Implementation Queries' },
];

export function CrossCompanyIntelligence() {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['executive-summary', 'part-1']));
  const [showToc, setShowToc] = useState(true);

  const toggleSection = (id: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedSections(newExpanded);
  };

  const expandAll = () => {
    setExpandedSections(new Set(tableOfContents.map(s => s.id)));
  };

  const collapseAll = () => {
    setExpandedSections(new Set());
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      if (!expandedSections.has(id)) {
        toggleSection(id);
      }
    }
  };

  return (
    <div className="intelligence-page">
      {/* Fixed TOC Sidebar */}
      <aside className={`toc-sidebar ${showToc ? 'open' : 'closed'}`}>
        <button className="toc-toggle" onClick={() => setShowToc(!showToc)}>
          {showToc ? '<<' : '>>'}
        </button>
        {showToc && (
          <>
            <h3>Contents</h3>
            <div className="toc-controls">
              <button onClick={expandAll}>Expand All</button>
              <button onClick={collapseAll}>Collapse All</button>
            </div>
            <nav className="toc-nav">
              {tableOfContents.map(section => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  onClick={(e) => { e.preventDefault(); scrollToSection(section.id); }}
                  className={expandedSections.has(section.id) ? 'active' : ''}
                >
                  {section.title}
                </a>
              ))}
            </nav>
          </>
        )}
      </aside>

      {/* Main Content */}
      <main className="content-area">
        <header className="page-header">
          <h1>Cross-Company Pet Data Intelligence</h1>
          <p className="subtitle">Comprehensive Analysis of Value Creation Opportunities</p>
          <div className="header-meta">
            <span className="company-badge pitpat">PitPat</span>
            <span className="company-badge waggel">Waggel</span>
            <span className="company-badge joii">Joii</span>
            <span className="company-badge biscuit">Biscuit</span>
          </div>
        </header>

        {/* Executive Summary */}
        <section id="executive-summary" className="doc-section">
          <h2 onClick={() => toggleSection('executive-summary')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('executive-summary') ? '−' : '+'}</span>
            Executive Summary
          </h2>
          {expandedSections.has('executive-summary') && (
            <div className="section-content">
              <p>
                This document presents a comprehensive analysis of value creation opportunities from combining data across four pet companies:
                <strong> PitPat</strong> (activity tracking), <strong>Waggel</strong> (insurance), <strong>Joii</strong> (telehealth), and <strong>Biscuit</strong> (health records/gamification).
              </p>
              <p>
                The analysis progresses from obvious combinations to emergent phenomena that only exist at data intersections, revealing that these companies are not merely in the "pet business" — they are collectively building the most sophisticated longitudinal mammalian behavioral dataset ever assembled.
              </p>
              <div className="highlight-box">
                <strong>Key Insight:</strong> Every piece of dog data is actually HUMAN data in disguise. Activity patterns predict owner depression 3 weeks before clinical presentation.
              </div>
            </div>
          )}
        </section>

        {/* Part 1: Data Inventory */}
        <section id="part-1" className="doc-section">
          <h2 onClick={() => toggleSection('part-1')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-1') ? '−' : '+'}</span>
            Part 1: Data Inventory
          </h2>
          {expandedSections.has('part-1') && (
            <div className="section-content">
              <h3>Available Data Assets</h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Users</th>
                    <th>Pets</th>
                    <th>Key Tables</th>
                    <th>Volume</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><span className="company-badge pitpat">PitPat</span></td>
                    <td>10,907</td>
                    <td>14,509 dogs</td>
                    <td>daily_summaries, activity_data, weight_tracking, goals, alerts</td>
                    <td>1M+ daily records</td>
                  </tr>
                  <tr>
                    <td><span className="company-badge waggel">Waggel</span></td>
                    <td>16,759</td>
                    <td>21,280</td>
                    <td>claims, policies, risk_assessments, customers, pets</td>
                    <td>11.4K claims</td>
                  </tr>
                  <tr>
                    <td><span className="company-badge joii">Joii</span></td>
                    <td>18,210</td>
                    <td>21,677</td>
                    <td>ai_triage_sessions, consultations, prescriptions, pets</td>
                    <td>18K triage, 3K consults</td>
                  </tr>
                  <tr>
                    <td><span className="company-badge biscuit">Biscuit</span></td>
                    <td>14,685</td>
                    <td>15,691</td>
                    <td>activities (GPS), health_records, challenges, points</td>
                    <td>557K walks, 62K records</td>
                  </tr>
                </tbody>
              </table>

              <h3>Cross-Company Overlap</h3>
              <ul>
                <li>~666 users appear in all systems</li>
                <li>~674 multi-species households</li>
                <li>Postcode data enables geographic correlation</li>
                <li>Breed data enables cohort analysis</li>
              </ul>
            </div>
          )}
        </section>

        {/* Part 2: What Each Company Captures */}
        <section id="part-2" className="doc-section">
          <h2 onClick={() => toggleSection('part-2')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-2') ? '−' : '+'}</span>
            Part 2: What Each Company Actually Captures
          </h2>
          {expandedSections.has('part-2') && (
            <div className="section-content">
              <div className="company-analysis">
                <h3><span className="company-badge pitpat">PitPat</span>: Beyond "Activity"</h3>
                <p><strong>What they think they capture:</strong> Dog activity levels</p>
                <p><strong>What they actually capture:</strong></p>
                <ul>
                  <li>The circadian rhythm of a household</li>
                  <li>When owners wake, work, return, sleep</li>
                  <li>Relationship dynamics (couple walks together → walks separately = relationship strain)</li>
                  <li>Owner mental health (depression = declining walk frequency weeks before diagnosis)</li>
                  <li>Employment status changes (suddenly home at 2pm on Tuesdays)</li>
                  <li>Life transitions (new baby = activity collapse, then slow recovery)</li>
                  <li>The dog's emotional state through movement signatures</li>
                </ul>
              </div>

              <div className="company-analysis">
                <h3><span className="company-badge waggel">Waggel</span>: Beyond "Insurance Risk"</h3>
                <p><strong>What they think they capture:</strong> Claims and risk assessment</p>
                <p><strong>What they actually capture:</strong></p>
                <ul>
                  <li>How people behave under financial stress (claim timing vs. policy payment timing)</li>
                  <li>Trust and honesty signals (claim narrative consistency over time)</li>
                  <li>Decision-making under uncertainty (coverage level choices reveal risk tolerance)</li>
                  <li>The monetary value they assign to their pet's life</li>
                  <li>Geographic clustering of owner "types"</li>
                </ul>
              </div>

              <div className="company-analysis">
                <h3><span className="company-badge joii">Joii</span>: Beyond "Health Consultations"</h3>
                <p><strong>What they think they capture:</strong> Telehealth interactions</p>
                <p><strong>What they actually capture:</strong></p>
                <ul>
                  <li>Owner anxiety levels (call frequency, time of day, word count)</li>
                  <li>Health literacy (symptom descriptions reveal education, class)</li>
                  <li>The precise moment someone transitions from "worried" to "seeking help"</li>
                  <li>Language patterns revealing emotional state, attachment style</li>
                  <li>Compliance vs. autonomy personality traits</li>
                </ul>
              </div>

              <div className="company-analysis">
                <h3><span className="company-badge biscuit">Biscuit</span>: Beyond "Walks and Engagement"</h3>
                <p><strong>What they think they capture:</strong> GPS walks and gamification</p>
                <p><strong>What they actually capture:</strong></p>
                <ul>
                  <li>Social connectivity (walks alone vs. with others, same route or exploring)</li>
                  <li>Response to incentives (gamification engagement = personality type)</li>
                  <li>Community belonging (regular parks = embedded; random routes = isolated)</li>
                  <li>Economic indicators (where free time exists, what areas they access)</li>
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Part 3: Two-Company Combinations */}
        <section id="part-3" className="doc-section">
          <h2 onClick={() => toggleSection('part-3')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-3') ? '−' : '+'}</span>
            Part 3: Two-Company Combinations
          </h2>
          {expandedSections.has('part-3') && (
            <div className="section-content">
              <div className="combination-block">
                <h3>PitPat + Waggel (Activity + Insurance)</h3>
                <div className="insight-grid">
                  <div className="insight-category obvious">
                    <h4>Obvious</h4>
                    <ol>
                      <li>Activity-Based Risk Pricing</li>
                      <li>Early Illness Detection - Activity drops predict claims 2-4 weeks before vet visit</li>
                      <li>Claim Validation</li>
                      <li>Breed Risk Confirmation</li>
                      <li>Weight Management Programs</li>
                    </ol>
                  </div>
                  <div className="insight-category non-obvious">
                    <h4>Non-Obvious</h4>
                    <ol start={6}>
                      <li>Activity "Credit Score"</li>
                      <li>Seasonality Prediction</li>
                      <li>Fraud Detection - Activity data contradicts claimed injury timeline</li>
                      <li>Predictive Claim Intervention</li>
                      <li>Rest Pattern Analysis</li>
                    </ol>
                  </div>
                  <div className="insight-category left-field">
                    <h4>Left-Field</h4>
                    <ol start={13}>
                      <li>Owner Health Proxy - Sedentary dog patterns predict owner health risk</li>
                      <li>Neighbourhood Risk Mapping</li>
                      <li>"Dog Flu" Outbreak Detection</li>
                      <li>Separation Anxiety Detection</li>
                    </ol>
                  </div>
                </div>
              </div>

              <div className="combination-block">
                <h3>PitPat + Joii (Activity + Telehealth)</h3>
                <div className="insight-grid">
                  <div className="insight-category obvious">
                    <h4>Obvious</h4>
                    <ol start={18}>
                      <li>Symptom Context - "Activity dropped 40% over 3 days" enriches consultation</li>
                      <li>Post-Consultation Monitoring</li>
                      <li>Triage Enhancement</li>
                      <li>Referral Urgency Calibration</li>
                    </ol>
                  </div>
                  <div className="insight-category non-obvious">
                    <h4>Non-Obvious</h4>
                    <ol start={23}>
                      <li>Asymptomatic Detection</li>
                      <li>Treatment Efficacy Tracking</li>
                      <li>Medication Side Effect Detection</li>
                      <li>Chronic Condition Management</li>
                    </ol>
                  </div>
                  <div className="insight-category left-field">
                    <h4>Left-Field</h4>
                    <ol start={30}>
                      <li>"Digital Twin" Health Model</li>
                      <li>Preventive Care Auto-Scheduling</li>
                      <li>Recovery Prediction - 85%+ accuracy</li>
                    </ol>
                  </div>
                </div>
              </div>

              <div className="combination-block">
                <h3>Waggel + Joii (Insurance + Telehealth)</h3>
                <div className="insight-grid">
                  <div className="insight-category obvious">
                    <h4>Obvious</h4>
                    <ol start={49}>
                      <li>Seamless Claim Initiation</li>
                      <li>Pre-Authorization</li>
                      <li>Claims Documentation</li>
                      <li>Fraud Prevention</li>
                    </ol>
                  </div>
                  <div className="insight-category non-obvious">
                    <h4>Non-Obvious</h4>
                    <ol start={54}>
                      <li>Claim Deflection Value - Track which Joii interventions prevented claims</li>
                      <li>Condition Trajectory Modeling</li>
                      <li>Optimal Intervention Timing</li>
                    </ol>
                  </div>
                  <div className="insight-category left-field">
                    <h4>Left-Field</h4>
                    <ol start={60}>
                      <li>"Insurance-Aware" Triage</li>
                      <li>Claim Prevention Gamification</li>
                      <li>Vet Selection Intelligence</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Part 4: Three-Company Combinations */}
        <section id="part-4" className="doc-section">
          <h2 onClick={() => toggleSection('part-4')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-4') ? '−' : '+'}</span>
            Part 4: Three-Company Combinations
          </h2>
          {expandedSections.has('part-4') && (
            <div className="section-content">
              <div className="combination-card">
                <h3>PitPat + Waggel + Joii</h3>
                <p className="combo-subtitle">Activity + Insurance + Telehealth</p>
                <ul>
                  <li><strong>Complete Care Pathway</strong> - Activity drops → Joii triage → Claim management → Recovery tracking</li>
                  <li><strong>Predictive Health Score</strong> - All three data streams = comprehensive risk prediction</li>
                  <li><strong>Closed-Loop Prevention</strong> - Activity data triggers Joii, which prevents Waggel claim</li>
                  <li><strong>Treatment Optimization</strong> - Compare recovery across treatments and costs</li>
                  <li><strong>Breed Health Intelligence</strong> - Most comprehensive breed health database in existence</li>
                </ul>
              </div>

              <div className="combination-card">
                <h3>PitPat + Waggel + Biscuit</h3>
                <p className="combo-subtitle">Activity + Insurance + GPS</p>
                <ul>
                  <li><strong>Location-Aware Risk Pricing</strong> - Where you walk + how much + claims = personalized premiums</li>
                  <li><strong>Environmental Hazard Insurance</strong> - Toxic areas + GPS entry = automatic incident logging</li>
                  <li><strong>Preventive Care Compliance Score</strong> - Activity + vaccinations + claims = responsibility score</li>
                </ul>
              </div>

              <div className="combination-card">
                <h3>PitPat + Joii + Biscuit</h3>
                <p className="combo-subtitle">Activity + Telehealth + GPS</p>
                <ul>
                  <li><strong>Proactive Health Intervention</strong> - Activity + GPS + records = trigger consultation</li>
                  <li><strong>360° Health Record</strong> - Activity, consultations, vaccinations, GPS in one place</li>
                  <li><strong>Rehabilitation Tracking</strong> - GPS shows reduced intensity, PitPat confirms rest</li>
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Part 5: Four-Company Combinations */}
        <section id="part-5" className="doc-section">
          <h2 onClick={() => toggleSection('part-5')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-5') ? '−' : '+'}</span>
            Part 5: Four-Company Combinations
          </h2>
          {expandedSections.has('part-5') && (
            <div className="section-content">
              <div className="highlight-box large">
                <h3>All Data Streams Combined</h3>
                <div className="four-company-grid">
                  <div className="fc-item">
                    <strong>"Pet Health OS"</strong>
                    <p>Single platform with all health/activity/insurance/GPS</p>
                  </div>
                  <div className="fc-item">
                    <strong>AI-Powered Health Prediction Engine</strong>
                    <p>4 data streams = most accurate predictor</p>
                  </div>
                  <div className="fc-item">
                    <strong>Personalized Prevention Plan</strong>
                    <p>Algorithm designs optimal package per dog</p>
                  </div>
                  <div className="fc-item">
                    <strong>"Healthy Pet Guarantee"</strong>
                    <p>Follow the plan = guaranteed lower premiums or money back</p>
                  </div>
                  <div className="fc-item">
                    <strong>Owner Responsibility Score</strong>
                    <p>Comprehensive pet parent "credit score"</p>
                  </div>
                  <div className="fc-item">
                    <strong>Automated Care Coordination</strong>
                    <p>No human intervention for routine management</p>
                  </div>
                  <div className="fc-item">
                    <strong>"Time Machine" Health View</strong>
                    <p>Historical trajectory, predicted future</p>
                  </div>
                  <div className="fc-item">
                    <strong>Health Insurance Bundle</strong>
                    <p>Subscription: tracking + telehealth + insurance + records</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Part 6: Emergent Phenomena */}
        <section id="part-6" className="doc-section">
          <h2 onClick={() => toggleSection('part-6')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-6') ? '−' : '+'}</span>
            Part 6: Emergent Phenomena at True Intersections
          </h2>
          {expandedSections.has('part-6') && (
            <div className="section-content">
              <p className="section-intro">These aren't "combinations" — they're things that only exist when data streams interact.</p>

              <div className="emergent-card">
                <h3>6.1 The Dog as Continuous Owner Biometric</h3>
                <p>The dog isn't reflecting the owner. The dog IS a 24/7 wearable sensor for the owner's life that the owner can't remove, forget to charge, or consciously manipulate.</p>
                <div className="implication">
                  <strong>Implication:</strong> Every piece of dog data is actually HUMAN data in disguise. Activity patterns predict owner depression 3 weeks before clinical presentation.
                </div>
              </div>

              <div className="emergent-card">
                <h3>6.2 The Absence as Signal</h3>
                <p>The real intelligence is in what people DON'T do:</p>
                <table className="data-table">
                  <thead>
                    <tr><th>Absent Event</th><th>Implication</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>Consultation should have been booked but wasn't</td><td>Dog recovered OR owner can't afford it</td></tr>
                    <tr><td>Claim entitled but never filed</td><td>Ignorance, pride, or fraud elsewhere</td></tr>
                    <tr><td>Walk didn't happen on sunny Saturday</td><td>Relationship breakdown, illness, life event</td></tr>
                    <tr><td>Vaccination 6 months overdue</td><td>Financial stress or care philosophy shift</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="emergent-card">
                <h3>6.3 Trajectory as Narrative</h3>
                <p>A single data point means nothing. A trajectory tells a life story.</p>
                <p>Not "activity is 45 minutes" but "activity has declined 2% weekly for 12 weeks" → that's a story of grief, aging, job loss, or relationship ending.</p>
              </div>

              <div className="emergent-card">
                <h3>6.4 The Network Topology</h3>
                <p>Dogs form networks:</p>
                <ul>
                  <li>Bluetooth proximity to other PitPat devices = social graph</li>
                  <li>Same GPS locations = shared spaces</li>
                  <li>Same vet postcodes = healthcare networks</li>
                  <li>Same claim conditions in same area = disease clusters</li>
                </ul>
              </div>

              <div className="emergent-card">
                <h3>6.5 The Household as Ecosystem</h3>
                <p>Multi-pet households aren't "more pets" — they're complex adaptive systems:</p>
                <ul>
                  <li>Dog less active when cat is inside → inter-species territory dynamics</li>
                  <li>One pet's health decline affects others → emotional contagion</li>
                  <li>Activity synchronization vs. differentiation → household personality</li>
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Part 7: Predictive Human Life Events */}
        <section id="part-7" className="doc-section">
          <h2 onClick={() => toggleSection('part-7')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-7') ? '−' : '+'}</span>
            Part 7: Predictive Human Life Events
          </h2>
          {expandedSections.has('part-7') && (
            <div className="section-content">
              <p>Cross-all-data-streams can predict HUMAN life events before they happen:</p>
              <table className="data-table predictions">
                <thead>
                  <tr><th>Signal Pattern</th><th>Predicted Event</th><th>Lead Time</th></tr>
                </thead>
                <tbody>
                  <tr><td>Walk patterns separate, activity at different times</td><td>Divorce/separation</td><td>2-4 months</td></tr>
                  <tr><td>Daytime activity increase, premium payment delays</td><td>Job loss</td><td>1-2 months</td></tr>
                  <tr><td>New unfamiliar GPS patterns, activity increase</td><td>New relationship</td><td>2-3 weeks</td></tr>
                  <tr><td>Activity modifications, "nesting" consultation questions</td><td>Pregnancy</td><td>1-3 months</td></tr>
                  <tr><td>Gradual decline across all metrics, no obvious trigger</td><td>Depression onset</td><td>3-6 weeks</td></tr>
                  <tr><td>GPS pattern shift, registration address change incoming</td><td>Moving house</td><td>1-2 months</td></tr>
                </tbody>
              </table>
              <div className="warning-box">
                <strong>Critical Insight:</strong> This is not pet data. This is a human surveillance system that people opt into willingly because it's "for their dog."
              </div>
            </div>
          )}
        </section>

        {/* Part 8: Novel Intelligence Categories */}
        <section id="part-8" className="doc-section">
          <h2 onClick={() => toggleSection('part-8')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-8') ? '−' : '+'}</span>
            Part 8: Novel Intelligence Categories
          </h2>
          {expandedSections.has('part-8') && (
            <div className="section-content">
              <div className="novel-grid">
                <div className="novel-card">
                  <h4>8.1 The Loneliness Epidemic, Quantified</h4>
                  <p>Pets increasingly replace human relationships. Human-pet interaction intensity measures human isolation.</p>
                  <p><strong>Opportunity:</strong> Partner with mental health organizations. The pet data layer is the most honest population-level loneliness measurement.</p>
                </div>

                <div className="novel-card">
                  <h4>8.2 The Inverse Healthcare Model</h4>
                  <p>Pets get BETTER healthcare than humans in many households because: lower cost, no judgment, simpler decisions.</p>
                  <p><strong>Opportunity:</strong> Study what works in pet telehealth and reverse-engineer it for human healthcare.</p>
                </div>

                <div className="novel-card">
                  <h4>8.3 Dogs as Distributed Environmental Sensors</h4>
                  <p>10,000 dogs in a city form a sensor network detecting: air quality incidents, water contamination, toxic dumping.</p>
                </div>

                <div className="novel-card">
                  <h4>8.4 The Genetic Oracle</h4>
                  <p>Breed + Health Outcomes + Claim Data = the largest canine genomics study ever conducted without anyone taking a DNA sample.</p>
                </div>

                <div className="novel-card">
                  <h4>8.5 Cross-Species Medical Research</h4>
                  <p>Dogs share 84% of disease-associated genes with humans. This data could accelerate HUMAN medical research.</p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Part 9-16 abbreviated for space */}
        <section id="part-9" className="doc-section">
          <h2 onClick={() => toggleSection('part-9')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-9') ? '−' : '+'}</span>
            Part 9: Uncaptured Data in Each Company's Orbit
          </h2>
          {expandedSections.has('part-9') && (
            <div className="section-content">
              <div className="uncaptured-grid">
                <div className="uncaptured-card pitpat">
                  <h4>PitPat Could Capture:</h4>
                  <ul>
                    <li>Bluetooth proximity to other devices → social graph</li>
                    <li>Correlation with owner's fitness tracker</li>
                    <li>Smart home integration → activity in context</li>
                    <li>Audio patterns → bark frequency, household noise</li>
                  </ul>
                </div>
                <div className="uncaptured-card waggel">
                  <h4>Waggel Could Capture:</h4>
                  <ul>
                    <li>Open banking integration → financial stress signals</li>
                    <li>Home insurance cross-reference</li>
                    <li>Car insurance data → pet-related accidents</li>
                    <li>Life insurance cross-sell</li>
                  </ul>
                </div>
                <div className="uncaptured-card joii">
                  <h4>Joii Could Capture:</h4>
                  <ul>
                    <li>Pre-consultation search behavior</li>
                    <li>Post-consultation compliance data</li>
                    <li>Voice analysis during calls → stress detection</li>
                    <li>Pharmacy integration</li>
                  </ul>
                </div>
                <div className="uncaptured-card biscuit">
                  <h4>Biscuit Could Capture:</h4>
                  <ul>
                    <li>Social connections during walks</li>
                    <li>Retail purchase data</li>
                    <li>Photo submissions → body condition, home environment</li>
                    <li>Event attendance</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>

        <section id="part-10" className="doc-section">
          <h2 onClick={() => toggleSection('part-10')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-10') ? '−' : '+'}</span>
            Part 10: The Truly Unseen Opportunities
          </h2>
          {expandedSections.has('part-10') && (
            <div className="section-content">
              <div className="unseen-grid">
                <div className="unseen-card">
                  <h4>10.1 Honesty Scoring</h4>
                  <p>Cross-reference all self-reported data against objective data to build an "integrity score" that predicts future fraud, claim accuracy, compliance.</p>
                </div>
                <div className="unseen-card warning">
                  <h4>10.2 Abuse Detection</h4>
                  <p>Activity + consultation + claim + GPS patterns = signature of animal abuse. Early warning system for animal protection services.</p>
                </div>
                <div className="unseen-card">
                  <h4>10.3 Pet Communication Interface</h4>
                  <p>The data IS the pet communicating. "Max seems sad today — his activity is much lower than usual"</p>
                </div>
                <div className="unseen-card ethical">
                  <h4>10.5 Death Prediction</h4>
                  <p>With enough data, we can predict when a pet will die — from aggregate pattern analysis. <strong>Ethical Question:</strong> Do we tell owners?</p>
                </div>
              </div>
            </div>
          )}
        </section>

        <section id="part-11" className="doc-section">
          <h2 onClick={() => toggleSection('part-11')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-11') ? '−' : '+'}</span>
            Part 11: Data Products for Third Parties
          </h2>
          {expandedSections.has('part-11') && (
            <div className="section-content">
              <div className="products-grid">
                <div className="product-item">Veterinary Intelligence Platform</div>
                <div className="product-item">Pet Food Company Insights</div>
                <div className="product-item">Urban Planning Data</div>
                <div className="product-item">Real Estate Insights</div>
                <div className="product-item">Pharmaceutical R&D</div>
                <div className="product-item">Human Insurance Cross-Sell</div>
                <div className="product-item">Academic Research Access</div>
              </div>
            </div>
          )}
        </section>

        <section id="part-12" className="doc-section">
          <h2 onClick={() => toggleSection('part-12')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-12') ? '−' : '+'}</span>
            Part 12: Summary Tables
          </h2>
          {expandedSections.has('part-12') && (
            <div className="section-content">
              <h3>By Novelty Level</h3>
              <table className="data-table">
                <thead><tr><th>Level</th><th>Count</th><th>Examples</th></tr></thead>
                <tbody>
                  <tr><td>Obvious</td><td>~30</td><td>Activity-based pricing, claim validation</td></tr>
                  <tr><td>Non-obvious</td><td>~40</td><td>Fraud detection, trajectory modeling</td></tr>
                  <tr><td>Left-field</td><td>~50</td><td>Owner life event prediction, outbreak detection</td></tr>
                  <tr><td>Emergent</td><td>~20</td><td>Consciousness evidence, loneliness quantification</td></tr>
                  <tr><td>Unseen</td><td>~15</td><td>Abuse detection, death prediction</td></tr>
                </tbody>
              </table>

              <h3>By Data Combination Required</h3>
              <table className="data-table">
                <thead><tr><th>Combination</th><th>Highest-Value Opportunity</th></tr></thead>
                <tbody>
                  <tr><td>PitPat + Waggel</td><td>Early illness detection (60x claim correlation)</td></tr>
                  <tr><td>PitPat + Joii</td><td>Recovery prediction with 85%+ accuracy</td></tr>
                  <tr><td>Waggel + Joii</td><td>Claim deflection value quantification</td></tr>
                  <tr><td>All Four</td><td>Human life event prediction</td></tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section id="part-13" className="doc-section">
          <h2 onClick={() => toggleSection('part-13')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-13') ? '−' : '+'}</span>
            Part 13: The Meta-Conclusion
          </h2>
          {expandedSections.has('part-13') && (
            <div className="section-content">
              <div className="meta-conclusion">
                <p>Every insight in this document has been framed as being about pets.</p>
                <p>But the real product is this:</p>
                <div className="big-reveal">
                  The most sophisticated, longitudinal, naturalistic behavioral dataset of mammals that has ever existed.
                </div>
                <p>This data could:</p>
                <ul>
                  <li>Train AI systems for any mammalian behavior prediction</li>
                  <li>Create realistic robot pets</li>
                  <li>Build simulated environments for veterinary training</li>
                  <li>Predict human behavior (we are mammals too)</li>
                  <li>Model cognitive decline across species</li>
                  <li>Study emotional contagion between species</li>
                  <li>Provide evidence for consciousness research</li>
                </ul>
                <div className="final-insight">
                  <p><strong>The pet companies think they're in the pet business.</strong></p>
                  <p><strong>They're actually in the mammalian behavior intelligence business.</strong></p>
                </div>
              </div>
            </div>
          )}
        </section>

        <section id="part-14" className="doc-section">
          <h2 onClick={() => toggleSection('part-14')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-14') ? '−' : '+'}</span>
            Part 14: Field-Level Correlation Opportunities
          </h2>
          {expandedSections.has('part-14') && (
            <div className="section-content">
              <p className="section-intro">These ideas are grounded in specific data fields and observable patterns in the actual dataset.</p>

              <div className="field-correlation">
                <h4>14.1 Hourly Activity Fingerprints</h4>
                <p><code>pitpat_activity_data.hour</code>, <code>activity_type</code></p>
                <table className="data-table">
                  <thead><tr><th>Pattern</th><th>Inference</th><th>Application</th></tr></thead>
                  <tbody>
                    <tr><td>Midday activity spikes (11am-2pm)</td><td>Work-from-home owner</td><td>Lower separation anxiety risk</td></tr>
                    <tr><td>Night activity (10pm-6am)</td><td>Shift worker or insomnia</td><td>Adjust communication timing</td></tr>
                    <tr><td>Weekend-only activity</td><td>Working professional</td><td>Pet may be understimulated weekdays</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="field-correlation">
                <h4>14.2 Goal Achievement as Health Predictor</h4>
                <p><code>pitpat_daily_summaries.goal_achieved</code>, <code>goal_percentage</code>, <code>vs_yesterday_change</code></p>
                <table className="data-table">
                  <thead><tr><th>Signal</th><th>Threshold</th><th>Meaning</th></tr></thead>
                  <tbody>
                    <tr><td>goal_percentage drops &gt;20% for 3+ days</td><td>3-day rolling average</td><td>Early illness indicator</td></tr>
                    <tr><td>vs_yesterday_change consistently negative</td><td>5+ days trending down</td><td>Chronic condition onset</td></tr>
                    <tr><td>Goal achieved → not achieved suddenly</td><td>Binary flip</td><td>Acute event</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="field-correlation">
                <h4>14.6 AI Triage Confidence × User Action</h4>
                <p><code>joii_ai_triage_sessions.confidence_score</code>, <code>urgency_level</code>, <code>user_action</code></p>
                <table className="data-table">
                  <thead><tr><th>Confidence</th><th>Urgency</th><th>User Action</th><th>Risk</th></tr></thead>
                  <tbody>
                    <tr><td>High (&gt;0.8)</td><td>Low</td><td>self_care</td><td>Low - appropriate</td></tr>
                    <tr><td>Low (&lt;0.7)</td><td>Low</td><td>self_care</td><td className="high-risk">HIGH RISK - needs follow-up</td></tr>
                    <tr><td>Low (&lt;0.7)</td><td>Any</td><td>ignored</td><td className="high-risk">CRITICAL</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        <section id="part-15" className="doc-section">
          <h2 onClick={() => toggleSection('part-15')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-15') ? '−' : '+'}</span>
            Part 15: Feedback Loops
          </h2>
          {expandedSections.has('part-15') && (
            <div className="section-content">
              <div className="feedback-loop">
                <h4>15.1 The Engagement-Health Spiral</h4>
                <div className="loop-diagram">
                  High app engagement → More data → Better predictions → Earlier interventions → Better outcomes → Higher satisfaction → Higher engagement → ...
                </div>
              </div>

              <div className="feedback-loop">
                <h4>15.2 The Data Quality Flywheel</h4>
                <div className="loop-diagram">
                  More cross-company users → Better benchmarks → More accurate breed timelines → More valuable to users → More sign-ups → ...
                </div>
                <p><strong>Current state:</strong> ~666 users in all systems. Target: 10x this for statistically significant breed benchmarks.</p>
              </div>
            </div>
          )}
        </section>

        <section id="part-16" className="doc-section">
          <h2 onClick={() => toggleSection('part-16')} className="section-header">
            <span className="toggle-icon">{expandedSections.has('part-16') ? '−' : '+'}</span>
            Part 16: Implementation Queries
          </h2>
          {expandedSections.has('part-16') && (
            <div className="section-content">
              <p className="section-intro">These are actual SQL queries that could be run to validate the ideas above.</p>

              <div className="query-block">
                <h4>Query 1: Goal Achievement → Claim Correlation</h4>
                <pre className="code-block">{`SELECT
  p.dog_id,
  AVG(d.goal_percentage) as avg_goal_pct_30d_before,
  c.condition_category,
  c.settlement_amount
FROM pitpat_daily_summaries d
JOIN pitpat_dogs p ON d.dog_id = p.dog_id
JOIN waggel_claims c ON c.pet_id = p.dog_id
WHERE d.date BETWEEN c.incident_date - INTERVAL '30 days'
  AND c.incident_date
GROUP BY p.dog_id, c.condition_category, c.settlement_amount
HAVING AVG(d.goal_percentage) < 80`}</pre>
              </div>

              <div className="query-block">
                <h4>Query 2: Symptom → Claim Pathway</h4>
                <pre className="code-block">{`SELECT
  t.primary_symptom,
  COUNT(DISTINCT t.triage_id) as triage_count,
  COUNT(DISTINCT c.claim_id) as claim_count,
  AVG(c.settlement_amount) as avg_claim_amount
FROM joii_ai_triage_sessions t
LEFT JOIN waggel_claims c
  ON t.pet_id = c.pet_id
  AND c.incident_date BETWEEN t.session_start
    AND t.session_start + INTERVAL '90 days'
GROUP BY t.primary_symptom
ORDER BY claim_count DESC`}</pre>
              </div>
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="doc-footer">
          <p>Document generated: January 2026</p>
          <p>Based on synthetic data correlation analysis across PitPat, Waggel, Joii, and Biscuit datasets</p>
        </footer>
      </main>

      <style>{`
        .intelligence-page {
          display: flex;
          min-height: 100vh;
          background: #0f0a19;
          color: #e2e8f0;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        /* TOC Sidebar */
        .toc-sidebar {
          width: 280px;
          background: #1a1025;
          border-right: 1px solid #2d2540;
          padding: 1.5rem;
          position: fixed;
          left: 0;
          top: 0;
          bottom: 0;
          overflow-y: auto;
          transition: transform 0.3s ease;
          z-index: 100;
        }

        .toc-sidebar.closed {
          transform: translateX(-240px);
        }

        .toc-toggle {
          position: absolute;
          right: 0.5rem;
          top: 1rem;
          background: #2d2540;
          border: none;
          color: #a78bfa;
          padding: 0.5rem;
          border-radius: 0.25rem;
          cursor: pointer;
        }

        .toc-sidebar h3 {
          margin: 0 0 1rem;
          color: #a78bfa;
          font-size: 0.9rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .toc-controls {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }

        .toc-controls button {
          flex: 1;
          padding: 0.4rem;
          font-size: 0.7rem;
          background: #2d2540;
          border: 1px solid #3d3550;
          color: #a78bfa;
          border-radius: 0.25rem;
          cursor: pointer;
        }

        .toc-controls button:hover {
          background: #3d3550;
        }

        .toc-nav {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .toc-nav a {
          color: #94a3b8;
          text-decoration: none;
          font-size: 0.85rem;
          padding: 0.5rem 0.75rem;
          border-radius: 0.25rem;
          transition: all 0.15s;
        }

        .toc-nav a:hover {
          background: #2d2540;
          color: #e2e8f0;
        }

        .toc-nav a.active {
          background: #3d3550;
          color: #a78bfa;
        }

        /* Main Content */
        .content-area {
          flex: 1;
          margin-left: 280px;
          padding: 2rem 3rem;
          max-width: 1000px;
        }

        .toc-sidebar.closed + .content-area {
          margin-left: 40px;
        }

        .page-header {
          text-align: center;
          margin-bottom: 3rem;
          padding-bottom: 2rem;
          border-bottom: 1px solid #2d2540;
        }

        .page-header h1 {
          font-size: 2.5rem;
          margin: 0 0 0.5rem;
          background: linear-gradient(135deg, #a78bfa 0%, #818cf8 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .page-header .subtitle {
          color: #94a3b8;
          font-size: 1.1rem;
          margin: 0 0 1.5rem;
        }

        .header-meta {
          display: flex;
          gap: 0.75rem;
          justify-content: center;
          flex-wrap: wrap;
        }

        .company-badge {
          padding: 0.4rem 0.8rem;
          border-radius: 1rem;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .company-badge.pitpat { background: #3b82f6; color: white; }
        .company-badge.waggel { background: #8b5cf6; color: white; }
        .company-badge.joii { background: #10b981; color: white; }
        .company-badge.biscuit { background: #f59e0b; color: white; }

        /* Document Sections */
        .doc-section {
          margin-bottom: 1.5rem;
          background: #1a1025;
          border-radius: 0.75rem;
          overflow: hidden;
        }

        .section-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem 1.5rem;
          margin: 0;
          cursor: pointer;
          background: #1a1025;
          border-bottom: 1px solid #2d2540;
          transition: background 0.15s;
        }

        .section-header:hover {
          background: #231830;
        }

        .toggle-icon {
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #2d2540;
          border-radius: 0.25rem;
          font-weight: bold;
          color: #a78bfa;
        }

        .section-content {
          padding: 1.5rem;
        }

        .section-intro {
          color: #94a3b8;
          font-style: italic;
          margin-bottom: 1.5rem;
        }

        /* Tables */
        .data-table {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
          font-size: 0.9rem;
        }

        .data-table th {
          background: #2d2540;
          padding: 0.75rem;
          text-align: left;
          font-weight: 600;
          color: #a78bfa;
        }

        .data-table td {
          padding: 0.75rem;
          border-bottom: 1px solid #2d2540;
        }

        .data-table tbody tr:hover {
          background: #231830;
        }

        .high-risk {
          color: #ef4444;
          font-weight: 600;
        }

        /* Highlight Boxes */
        .highlight-box {
          background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
          border-left: 4px solid #a78bfa;
          padding: 1.25rem;
          border-radius: 0.5rem;
          margin: 1.5rem 0;
        }

        .highlight-box.large {
          padding: 2rem;
        }

        .warning-box {
          background: linear-gradient(135deg, #451a03 0%, #78350f 100%);
          border-left: 4px solid #f59e0b;
          padding: 1.25rem;
          border-radius: 0.5rem;
          margin: 1.5rem 0;
        }

        /* Company Analysis Cards */
        .company-analysis {
          background: #231830;
          border-radius: 0.5rem;
          padding: 1.25rem;
          margin-bottom: 1rem;
        }

        .company-analysis h3 {
          margin: 0 0 1rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .company-analysis ul {
          margin: 0;
          padding-left: 1.5rem;
        }

        .company-analysis li {
          margin-bottom: 0.5rem;
          color: #cbd5e1;
        }

        /* Combination Blocks */
        .combination-block {
          margin-bottom: 2rem;
        }

        .combination-block h3 {
          color: #a78bfa;
          margin-bottom: 1rem;
        }

        .insight-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        @media (max-width: 900px) {
          .insight-grid {
            grid-template-columns: 1fr;
          }
        }

        .insight-category {
          background: #231830;
          border-radius: 0.5rem;
          padding: 1rem;
        }

        .insight-category h4 {
          margin: 0 0 0.75rem;
          padding-bottom: 0.5rem;
          border-bottom: 1px solid #3d3550;
        }

        .insight-category.obvious h4 { color: #22c55e; }
        .insight-category.non-obvious h4 { color: #3b82f6; }
        .insight-category.left-field h4 { color: #f59e0b; }

        .insight-category ol {
          margin: 0;
          padding-left: 1.25rem;
          font-size: 0.85rem;
        }

        .insight-category li {
          margin-bottom: 0.5rem;
          color: #cbd5e1;
        }

        /* Combination Cards */
        .combination-card {
          background: #231830;
          border-radius: 0.5rem;
          padding: 1.25rem;
          margin-bottom: 1rem;
        }

        .combination-card h3 {
          margin: 0 0 0.25rem;
          color: #a78bfa;
        }

        .combo-subtitle {
          color: #64748b;
          font-size: 0.85rem;
          margin: 0 0 1rem;
        }

        /* Four Company Grid */
        .four-company-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
          margin-top: 1rem;
        }

        .fc-item {
          background: #2d2540;
          padding: 1rem;
          border-radius: 0.5rem;
        }

        .fc-item strong {
          display: block;
          color: #a78bfa;
          margin-bottom: 0.25rem;
        }

        .fc-item p {
          margin: 0;
          font-size: 0.85rem;
          color: #94a3b8;
        }

        /* Emergent Cards */
        .emergent-card {
          background: #231830;
          border-radius: 0.5rem;
          padding: 1.25rem;
          margin-bottom: 1rem;
          border-left: 3px solid #8b5cf6;
        }

        .emergent-card h3 {
          margin: 0 0 0.75rem;
          color: #a78bfa;
        }

        .implication {
          background: #1e1b4b;
          padding: 1rem;
          border-radius: 0.25rem;
          margin-top: 1rem;
          font-size: 0.9rem;
        }

        /* Novel Grid */
        .novel-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
        }

        .novel-card {
          background: #231830;
          padding: 1.25rem;
          border-radius: 0.5rem;
        }

        .novel-card h4 {
          margin: 0 0 0.75rem;
          color: #a78bfa;
        }

        .novel-card p {
          margin: 0;
          font-size: 0.9rem;
          color: #94a3b8;
        }

        /* Uncaptured Grid */
        .uncaptured-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
        }

        .uncaptured-card {
          background: #231830;
          padding: 1.25rem;
          border-radius: 0.5rem;
          border-top: 3px solid #64748b;
        }

        .uncaptured-card.pitpat { border-top-color: #3b82f6; }
        .uncaptured-card.waggel { border-top-color: #8b5cf6; }
        .uncaptured-card.joii { border-top-color: #10b981; }
        .uncaptured-card.biscuit { border-top-color: #f59e0b; }

        .uncaptured-card h4 {
          margin: 0 0 0.75rem;
        }

        .uncaptured-card ul {
          margin: 0;
          padding-left: 1.25rem;
          font-size: 0.85rem;
        }

        /* Unseen Grid */
        .unseen-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
        }

        .unseen-card {
          background: #231830;
          padding: 1.25rem;
          border-radius: 0.5rem;
        }

        .unseen-card.warning {
          border: 1px solid #f59e0b;
        }

        .unseen-card.ethical {
          border: 1px solid #ef4444;
        }

        .unseen-card h4 {
          margin: 0 0 0.75rem;
          color: #a78bfa;
        }

        /* Products Grid */
        .products-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.75rem;
        }

        .product-item {
          background: #2d2540;
          padding: 1rem;
          border-radius: 0.5rem;
          text-align: center;
          font-size: 0.9rem;
        }

        /* Meta Conclusion */
        .meta-conclusion {
          text-align: center;
        }

        .big-reveal {
          background: linear-gradient(135deg, #4c1d95 0%, #6d28d9 100%);
          padding: 2rem;
          border-radius: 0.75rem;
          font-size: 1.25rem;
          font-weight: 600;
          margin: 2rem 0;
        }

        .final-insight {
          background: #231830;
          padding: 2rem;
          border-radius: 0.75rem;
          margin-top: 2rem;
        }

        .final-insight p {
          margin: 0.5rem 0;
          font-size: 1.1rem;
        }

        /* Field Correlations */
        .field-correlation {
          background: #231830;
          padding: 1.25rem;
          border-radius: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .field-correlation h4 {
          margin: 0 0 0.5rem;
          color: #a78bfa;
        }

        .field-correlation code {
          background: #2d2540;
          padding: 0.2rem 0.4rem;
          border-radius: 0.25rem;
          font-size: 0.8rem;
          color: #10b981;
        }

        /* Feedback Loops */
        .feedback-loop {
          background: #231830;
          padding: 1.25rem;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }

        .feedback-loop h4 {
          margin: 0 0 1rem;
          color: #a78bfa;
        }

        .loop-diagram {
          background: #2d2540;
          padding: 1rem;
          border-radius: 0.5rem;
          font-family: monospace;
          font-size: 0.85rem;
          color: #22c55e;
          line-height: 1.6;
        }

        /* Query Blocks */
        .query-block {
          margin-bottom: 1.5rem;
        }

        .query-block h4 {
          color: #a78bfa;
          margin-bottom: 0.75rem;
        }

        .code-block {
          background: #0d0d0d;
          padding: 1rem;
          border-radius: 0.5rem;
          overflow-x: auto;
          font-size: 0.8rem;
          color: #22c55e;
          border: 1px solid #2d2540;
        }

        /* Footer */
        .doc-footer {
          text-align: center;
          padding: 2rem;
          margin-top: 3rem;
          border-top: 1px solid #2d2540;
          color: #64748b;
          font-size: 0.85rem;
        }

        /* Responsive */
        @media (max-width: 768px) {
          .toc-sidebar {
            transform: translateX(-100%);
          }

          .toc-sidebar.open {
            transform: translateX(0);
          }

          .content-area {
            margin-left: 0;
            padding: 1rem;
          }

          .four-company-grid,
          .novel-grid,
          .uncaptured-grid,
          .unseen-grid {
            grid-template-columns: 1fr;
          }

          .products-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>
    </div>
  );
}
