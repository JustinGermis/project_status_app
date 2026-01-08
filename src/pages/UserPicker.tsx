import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Dog,
  Cat,
  MapPin,
  AlertTriangle,
  ChevronRight,
  Search,
  Database,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { DemoUser } from '../hooks/useUserData';
import './UserPicker.css';

export function UserPicker() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<DemoUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'multi-species' | 'claims' | 'puppies'>('all');

  useEffect(() => {
    async function fetchDemoUsers() {
      try {
        // Efficient single-query approach: get customers with pets in one go
        const { data: petsWithCustomers, error: petsError } = await supabase
          .from('waggel_pets')
          .select(`
            pet_id,
            species,
            breed,
            age_years,
            customer_id,
            waggel_customers!inner (
              customer_id,
              email,
              first_name,
              last_name,
              postcode,
              city
            )
          `)
          .limit(800);

        if (petsError) throw petsError;

        // Get all claims in one query
        const petIds = (petsWithCustomers || []).map(p => p.pet_id);
        const { data: allClaims } = await supabase
          .from('waggel_claims')
          .select('pet_id, claim_id, condition_category')
          .in('pet_id', petIds);

        // Build claims lookup by pet_id
        const claimsByPet = new Map<string, Array<{ claim_id: string; condition_category: string }>>();
        (allClaims || []).forEach(claim => {
          const existing = claimsByPet.get(claim.pet_id) || [];
          existing.push(claim);
          claimsByPet.set(claim.pet_id, existing);
        });

        // Group pets by customer
        const customerMap = new Map<string, {
          customer: { customer_id: string; email: string; first_name: string; last_name: string; postcode: string; city: string };
          pets: Array<{ pet_id: string; species: string; breed: string; age_years: number }>;
          claims: Array<{ claim_id: string; condition_category: string }>;
        }>();

        (petsWithCustomers || []).forEach(pet => {
          const customer = pet.waggel_customers as unknown as { customer_id: string; email: string; first_name: string; last_name: string; postcode: string; city: string };
          const customerId = customer.customer_id;

          if (!customerMap.has(customerId)) {
            customerMap.set(customerId, {
              customer,
              pets: [],
              claims: [],
            });
          }

          const entry = customerMap.get(customerId)!;
          entry.pets.push({ pet_id: pet.pet_id, species: pet.species, breed: pet.breed, age_years: pet.age_years || 99 });

          // Add claims for this pet
          const petClaims = claimsByPet.get(pet.pet_id) || [];
          entry.claims.push(...petClaims);
        });

        // Convert to DemoUser array
        const enrichedUsers: DemoUser[] = [];

        customerMap.forEach(({ customer, pets, claims }) => {
          const speciesList = [...new Set(pets.map(p => p.species))];
          const breeds = [...new Set(pets.map(p => p.breed))];
          const conditions = [...new Set(claims.map(c => c.condition_category).filter(Boolean))];

          // Check for puppies (dogs age <= 1)
          const puppies = pets.filter(p => p.species === 'dog' && p.age_years <= 1);
          const hasPuppy = puppies.length > 0;
          const puppyBreeds = [...new Set(puppies.map(p => p.breed))];

          // Include users with multiple pets, claims, OR puppies
          if (pets.length >= 2 || claims.length > 0 || hasPuppy) {
            enrichedUsers.push({
              customerId: customer.customer_id,
              email: customer.email,
              firstName: customer.first_name,
              lastName: customer.last_name,
              postcode: customer.postcode || '',
              city: customer.city || '',
              petCount: pets.length,
              speciesCount: speciesList.length,
              speciesList,
              breeds,
              claimCount: claims.length,
              conditions: conditions.length > 0 ? conditions : null,
              hasPuppy,
              puppyBreeds,
            });
          }
        });

        // Sort: puppies first, then multi-species, then by claim count
        enrichedUsers.sort((a, b) => {
          // Puppies first
          if (a.hasPuppy !== b.hasPuppy) return a.hasPuppy ? -1 : 1;
          // Then multi-species
          if (b.speciesCount !== a.speciesCount) return b.speciesCount - a.speciesCount;
          // Then by claim count
          return b.claimCount - a.claimCount;
        });

        setUsers(enrichedUsers.slice(0, 50));
      } catch (err) {
        console.error('Error fetching users:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchDemoUsers();
  }, []);

  const filteredUsers = users.filter(user => {
    // Search filter
    const matchesSearch = searchTerm === '' ||
      user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.breeds.some(b => b.toLowerCase().includes(searchTerm.toLowerCase())) ||
      user.postcode.toLowerCase().includes(searchTerm.toLowerCase());

    // Category filter
    const matchesFilter =
      filter === 'all' ||
      (filter === 'multi-species' && user.speciesCount > 1) ||
      (filter === 'claims' && user.claimCount > 0) ||
      (filter === 'puppies' && user.hasPuppy);

    return matchesSearch && matchesFilter;
  });

  const selectUser = (user: DemoUser) => {
    localStorage.setItem('selectedUser', JSON.stringify(user));
    navigate('/dashboard');
  };

  return (
    <div className="user-picker-page">
      <header className="picker-header">
        <div className="container">
          <div className="picker-branding">
            <Database size={28} strokeWidth={1.5} />
            <div>
              <h1>Cross-Company Pet Intelligence</h1>
              <p>Explore personalized insights from synthetic multi-company data</p>
            </div>
          </div>
        </div>
      </header>

      <main className="picker-main">
        <div className="container">
          {/* Intro Section */}
          <section className="picker-intro">
            <Sparkles size={24} />
            <div>
              <h2>Select a Household to Explore</h2>
              <p>
                Each household has data from multiple pet companies - insurance claims,
                vet records, activity tracking. See how cross-company correlation
                creates personalized health intelligence.
              </p>
            </div>
          </section>

          {/* Filters */}
          <section className="picker-filters">
            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search by name, breed, or postcode..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="filter-chips">
              <button
                className={`filter-chip ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                All Households
              </button>
              <button
                className={`filter-chip ${filter === 'multi-species' ? 'active' : ''}`}
                onClick={() => setFilter('multi-species')}
              >
                <Cat size={14} />
                <Dog size={14} />
                Dog + Cat
              </button>
              <button
                className={`filter-chip ${filter === 'claims' ? 'active' : ''}`}
                onClick={() => setFilter('claims')}
              >
                <AlertTriangle size={14} />
                Has Claims
              </button>
              <button
                className={`filter-chip ${filter === 'puppies' ? 'active' : ''}`}
                onClick={() => setFilter('puppies')}
              >
                <Dog size={14} />
                Has Puppy
              </button>
            </div>
          </section>

          {/* Stats */}
          <section className="picker-stats">
            <div className="stat">
              <span className="stat-value">{users.length}</span>
              <span className="stat-label">Demo Households</span>
            </div>
            <div className="stat">
              <span className="stat-value">{users.filter(u => u.hasPuppy).length}</span>
              <span className="stat-label">With Puppies</span>
            </div>
            <div className="stat">
              <span className="stat-value">{users.filter(u => u.speciesCount > 1).length}</span>
              <span className="stat-label">Multi-Species</span>
            </div>
            <div className="stat">
              <span className="stat-value">{users.reduce((sum, u) => sum + u.claimCount, 0)}</span>
              <span className="stat-label">Total Claims</span>
            </div>
          </section>

          {/* User List */}
          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <p>Loading demo households...</p>
            </div>
          ) : (
            <section className="user-grid">
              {filteredUsers.map((user) => (
                <article
                  key={user.customerId}
                  className={`user-card ${user.speciesCount > 1 ? 'multi-species' : ''}`}
                  onClick={() => selectUser(user)}
                >
                  <div className="user-card-header">
                    <div className="user-name">
                      <Users size={18} />
                      <h3>{user.firstName} {user.lastName}</h3>
                    </div>
                    <ChevronRight size={18} className="card-arrow" />
                  </div>

                  <div className="user-location">
                    <MapPin size={14} />
                    <span>{user.postcode} &bull; {user.city}</span>
                  </div>

                  <div className="user-pets">
                    {user.speciesList.includes('dog') && (
                      <span className="pet-badge dog">
                        <Dog size={14} />
                        {user.breeds.filter(b => !b.includes('Domestic') && !b.includes('British')).slice(0, 2).join(', ') || 'Dog'}
                      </span>
                    )}
                    {user.speciesList.includes('cat') && (
                      <span className="pet-badge cat">
                        <Cat size={14} />
                        Cat
                      </span>
                    )}
                  </div>

                  <div className="user-stats">
                    <div className="user-stat">
                      <span className="user-stat-value">{user.petCount}</span>
                      <span className="user-stat-label">Pets</span>
                    </div>
                    <div className="user-stat">
                      <span className="user-stat-value">{user.claimCount}</span>
                      <span className="user-stat-label">Claims</span>
                    </div>
                    {user.conditions && (
                      <div className="user-stat conditions">
                        <span className="user-stat-value">{user.conditions.length}</span>
                        <span className="user-stat-label">Conditions</span>
                      </div>
                    )}
                  </div>

                  {user.conditions && user.conditions.length > 0 && (
                    <div className="user-conditions">
                      {user.conditions.slice(0, 3).map((condition, i) => (
                        <span key={i} className="condition-tag">{condition}</span>
                      ))}
                      {user.conditions.length > 3 && (
                        <span className="condition-tag more">+{user.conditions.length - 3}</span>
                      )}
                    </div>
                  )}

                  {user.hasPuppy && (
                    <div className="puppy-badge">
                      <Dog size={12} />
                      Puppy: {user.puppyBreeds.join(', ')}
                    </div>
                  )}

                  {user.speciesCount > 1 && (
                    <div className="multi-species-badge">
                      <Sparkles size={12} />
                      Multi-species household
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}

          {!loading && filteredUsers.length === 0 && (
            <div className="empty-state">
              <Search size={48} />
              <h3>No households match your search</h3>
              <p>Try adjusting your filters or search terms</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
