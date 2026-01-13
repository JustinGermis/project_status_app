import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Companion } from './pages/Companion'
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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Companion />} />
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
  )
}

export default App
