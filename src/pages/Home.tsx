import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dog, Calendar, ChevronRight, AlertCircle } from 'lucide-react';
import { Header } from '../components/Header';
import { useAvailableBreeds } from '../hooks/useBreedData';
import { BREED_PROFILES } from '../data/breedData';
import './Home.css';

interface PuppySetup {
  name: string;
  breed: string;
  birthDate: string;
}

export function Home() {
  const navigate = useNavigate();
  const { breeds, loading: breedsLoading } = useAvailableBreeds();
  const [setup, setSetup] = useState<PuppySetup>({
    name: '',
    breed: '',
    birthDate: '',
  });
  const [savedPuppy, setSavedPuppy] = useState<PuppySetup | null>(null);

  // Load saved puppy from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('puppyProfile');
    if (saved) {
      setSavedPuppy(JSON.parse(saved));
    }
  }, []);

  // Calculate age in weeks
  const calculateAgeWeeks = (birthDate: string): number => {
    const birth = new Date(birthDate);
    const now = new Date();
    const diffTime = now.getTime() - birth.getTime();
    const diffWeeks = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7));
    return Math.max(0, diffWeeks);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (setup.name && setup.breed && setup.birthDate) {
      localStorage.setItem('puppyProfile', JSON.stringify(setup));
      navigate('/timeline');
    }
  };

  const handleContinue = () => {
    navigate('/timeline');
  };

  const handleStartNew = () => {
    setSavedPuppy(null);
    localStorage.removeItem('puppyProfile');
  };

  // Get breed profile for display
  const breedProfile = setup.breed ? BREED_PROFILES[setup.breed] : null;

  // Filter breeds to show only those in our profile data OR from Supabase
  const availableBreeds = breeds.length > 0
    ? breeds.filter(b => BREED_PROFILES[b] || true)
    : Object.keys(BREED_PROFILES);

  return (
    <div className="home">
      <Header />

      <main className="home-main">
        <div className="container">
          {/* Hero Section */}
          <section className="home-hero">
            <h1>Your Puppy's First Year</h1>
            <p>
              A personalised guide for your breed, at your puppy's exact age.
              Powered by real health data from thousands of dogs.
            </p>
          </section>

          {/* Continue with saved puppy */}
          {savedPuppy && (
            <section className="home-saved">
              <div className="saved-card">
                <div className="saved-info">
                  <Dog size={32} className="saved-icon" />
                  <div>
                    <h3>{savedPuppy.name}</h3>
                    <p>
                      {savedPuppy.breed} &bull; {calculateAgeWeeks(savedPuppy.birthDate)} weeks old
                    </p>
                  </div>
                </div>
                <div className="saved-actions">
                  <button className="btn btn-primary" onClick={handleContinue}>
                    Continue
                    <ChevronRight size={18} />
                  </button>
                  <button className="btn btn-ghost" onClick={handleStartNew}>
                    Start New
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Setup Form */}
          {!savedPuppy && (
            <section className="home-setup">
              <form onSubmit={handleSubmit} className="setup-form">
                <h2>Tell us about your puppy</h2>

                <div className="form-group">
                  <label htmlFor="name">Puppy's Name</label>
                  <input
                    type="text"
                    id="name"
                    value={setup.name}
                    onChange={(e) => setSetup({ ...setup, name: e.target.value })}
                    placeholder="e.g., Max, Bella, Charlie"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="breed">Breed</label>
                  <select
                    id="breed"
                    value={setup.breed}
                    onChange={(e) => setSetup({ ...setup, breed: e.target.value })}
                    required
                    disabled={breedsLoading}
                  >
                    <option value="">Select breed...</option>
                    {availableBreeds.map((breed) => (
                      <option key={breed} value={breed}>
                        {breed}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="birthDate">Date of Birth</label>
                  <input
                    type="date"
                    id="birthDate"
                    value={setup.birthDate}
                    onChange={(e) => setSetup({ ...setup, birthDate: e.target.value })}
                    max={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>

                {/* Breed preview */}
                {breedProfile && (
                  <div className="breed-preview">
                    <h3>About {breedProfile.breed}s</h3>
                    <div className="breed-stats">
                      <div className="breed-stat">
                        <span className="stat-label">Daily Activity</span>
                        <span className="stat-value">{breedProfile.activityMins.adult} mins</span>
                      </div>
                      <div className="breed-stat">
                        <span className="stat-label">Size</span>
                        <span className="stat-value">{breedProfile.size}</span>
                      </div>
                      <div className="breed-stat">
                        <span className="stat-label">Temperament</span>
                        <span className="stat-value">{breedProfile.temperament}</span>
                      </div>
                    </div>
                    {breedProfile.topRisks.some((r) => r.level === 'high') && (
                      <div className="breed-warning">
                        <AlertCircle size={16} />
                        <span>
                          {breedProfile.breed}s have some breed-specific health considerations.
                          We'll show you what to watch for.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={!setup.name || !setup.breed || !setup.birthDate}
                >
                  Get My Personalised Guide
                  <ChevronRight size={18} />
                </button>
              </form>
            </section>
          )}

          {/* Value Props */}
          <section className="home-features">
            <h2>What you'll get</h2>
            <div className="features-grid">
              <div className="feature-card">
                <Calendar size={24} className="feature-icon" />
                <h3>Week-by-Week Timeline</h3>
                <p>Know exactly what to expect and when, from vaccinations to training milestones.</p>
              </div>
              <div className="feature-card">
                <AlertCircle size={24} className="feature-icon" />
                <h3>Breed-Specific Alerts</h3>
                <p>Health risks specific to your breed, with typical onset ages and what to watch for.</p>
              </div>
              <div className="feature-card">
                <Dog size={24} className="feature-icon" />
                <h3>Activity Guidance</h3>
                <p>How much exercise your puppy needs at each age, based on real activity data.</p>
              </div>
            </div>
          </section>

          {/* Data source attribution */}
          <section className="home-attribution">
            <p>
              Insights powered by anonymised data from PitPat activity trackers,
              Waggel insurance claims, and Biscuit health records.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
