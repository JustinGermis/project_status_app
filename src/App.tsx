import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { IntelligenceFeed } from './pages/IntelligenceFeed';
import { UserPicker } from './pages/UserPicker';
import { Dashboard } from './pages/Dashboard';
import { Home } from './pages/Home';
import { Timeline } from './pages/Timeline';
import { Risks } from './pages/Risks';
import { OwnerIntelligence } from './pages/OwnerIntelligence';
import './styles/variables.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<IntelligenceFeed />} />
        <Route path="/households" element={<UserPicker />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/puppy" element={<Home />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/risks" element={<Risks />} />
        <Route path="/owner-intelligence" element={<OwnerIntelligence />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
