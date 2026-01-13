import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Companion } from './pages/Companion'
import { AppsIndex } from './apps/AppsIndex'
import { BreederReportCard } from './apps/BreederReportCard'
import { FoodImpactCalculator } from './apps/FoodImpactCalculator'
import { ActivityEarlyWarning } from './apps/ActivityEarlyWarning'
import { ClaimsPreventionDashboard } from './apps/ClaimsPreventionDashboard'
import { UnderwritingIntelligence } from './apps/UnderwritingIntelligence'
import { SocialRiskNetwork } from './apps/SocialRiskNetwork'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Companion />} />
        <Route path="/apps" element={<AppsIndex />} />
        <Route path="/apps/breeder-report-card" element={<BreederReportCard />} />
        <Route path="/apps/food-impact" element={<FoodImpactCalculator />} />
        <Route path="/apps/early-warning" element={<ActivityEarlyWarning />} />
        <Route path="/apps/claims-prevention" element={<ClaimsPreventionDashboard />} />
        <Route path="/apps/underwriting" element={<UnderwritingIntelligence />} />
        <Route path="/apps/social-risk" element={<SocialRiskNetwork />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
