import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppsIndex } from './apps/AppsIndex'
import { JobSolutionsShowcase } from './apps/JobSolutionsShowcase'
import { DataOverviewDashboard } from './apps/DataOverviewDashboard'
import { BreederReportCard } from './apps/BreederReportCard'
import { FoodImpactCalculator } from './apps/FoodImpactCalculator'
import { ActivityEarlyWarning } from './apps/ActivityEarlyWarning'
import { ClaimsPreventionDashboard } from './apps/ClaimsPreventionDashboard'
import { UnderwritingIntelligence } from './apps/UnderwritingIntelligence'
import { SocialRiskNetwork } from './apps/SocialRiskNetwork'
import { CrossCompanyIntelligence } from './apps/CrossCompanyIntelligence'
import { PasswordGate } from './components/PasswordGate'

function App() {
  return (
    <PasswordGate>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/apps" replace />} />
          <Route path="/apps" element={<AppsIndex />} />
          <Route path="/apps/job-solutions" element={<JobSolutionsShowcase />} />
          <Route path="/apps/data-overview" element={<DataOverviewDashboard />} />
          <Route path="/apps/breeder-report-card" element={<BreederReportCard />} />
          <Route path="/apps/food-impact" element={<FoodImpactCalculator />} />
          <Route path="/apps/early-warning" element={<ActivityEarlyWarning />} />
          <Route path="/apps/claims-prevention" element={<ClaimsPreventionDashboard />} />
          <Route path="/apps/underwriting" element={<UnderwritingIntelligence />} />
          <Route path="/apps/social-risk" element={<SocialRiskNetwork />} />
          <Route path="/apps/cross-company-intelligence" element={<CrossCompanyIntelligence />} />
        </Routes>
      </BrowserRouter>
    </PasswordGate>
  )
}

export default App
