import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import PropertyCard from '../components/PropertyCard';

const CITIES  = ['Nagpur', 'Pune', 'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata'];
const FIELDS  = ['Any', 'Engineering', 'MBBS', 'Law', 'MBA', 'Arts', 'Commerce', 'Science'];
const BHK_OPT = ['Any', '1', '2', '3', '4'];

export default function Properties() {
  const [params, setParams] = useSearchParams();

  const [properties, setProperties] = useState([]);
  const [total, setTotal]           = useState(0);
  const [pages, setPages]           = useState(1);
  const [loading, setLoading]       = useState(true);

  const [filters, setFilters] = useState({
    city:     params.get('city')  || '',
    field:    params.get('field') || '',
    bhk:      '',
    minPrice: '',
    maxPrice: '',
    sort:     'createdAt',
    page:     1,
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const fetchProperties = useCallback(async (f) => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (f.city)     p.set('city', f.city);
      if (f.field && f.field !== 'Any') p.set('field', f.field);
      if (f.bhk && f.bhk !== 'Any')    p.set('bhk', f.bhk);
      if (f.minPrice) p.set('minPrice', f.minPrice);
      if (f.maxPrice) p.set('maxPrice', f.maxPrice);
      p.set('sort', f.sort);
      p.set('page', f.page);
      p.set('limit', 12);

      const res = await api.get(`/properties?${p.toString()}`);
      setProperties(res.data.properties || []);
      setTotal(res.data.total || 0);
      setPages(res.data.pages || 1);
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchProperties(filters); }, [filters, fetchProperties]);

  const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val, page: 1 }));
  const resetFilters = () => setFilters({ city: '', field: '', bhk: '', minPrice: '', maxPrice: '', sort: 'createdAt', page: 1 });

  return (
    <div className="page" style={{ minHeight: '100vh' }}>
      <div className="container" style={{ paddingTop: 32, paddingBottom: 60 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <h2>Browse Properties</h2>
            <p style={{ marginTop: 4 }}>{loading ? '...' : `${total} verified listings found`}</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setSidebarOpen(s => !s)} style={{ display: 'none' }} id="filter-toggle">
            🔧 Filters
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 28 }}>
          {/* ─── Filter Sidebar ────────────────────────────────── */}
          <aside style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, height: 'fit-content', position: 'sticky', top: 90 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: '0.95rem' }}>🔧 Filters</h3>
              <button className="btn btn-ghost btn-sm" onClick={resetFilters}>Reset</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" placeholder="e.g. Nagpur" value={filters.city} onChange={e => setFilter('city', e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">Field / Profession</label>
                <select className="form-select" value={filters.field} onChange={e => setFilter('field', e.target.value)}>
                  {FIELDS.map(f => <option key={f} value={f === 'Any' ? '' : f}>{f}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">BHK</label>
                <select className="form-select" value={filters.bhk} onChange={e => setFilter('bhk', e.target.value)}>
                  {BHK_OPT.map(b => <option key={b} value={b === 'Any' ? '' : b}>{b === 'Any' ? 'Any BHK' : `${b} BHK`}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Price Range (₹/mo)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="form-input" type="number" placeholder="Min" value={filters.minPrice} onChange={e => setFilter('minPrice', e.target.value)} style={{ width: '50%' }} />
                  <input className="form-input" type="number" placeholder="Max" value={filters.maxPrice} onChange={e => setFilter('maxPrice', e.target.value)} style={{ width: '50%' }} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Sort By</label>
                <select className="form-select" value={filters.sort} onChange={e => setFilter('sort', e.target.value)}>
                  <option value="createdAt">Newest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </aside>

          {/* ─── Property Grid ─────────────────────────────────── */}
          <main>
            {loading ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 24 }}>
                {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : properties.length === 0 ? (
              <div className="empty-state">
                <div className="icon">🏠</div>
                <h3>No properties found</h3>
                <p>Try adjusting your filters</p>
                <button className="btn btn-secondary" onClick={resetFilters} style={{ marginTop: 16 }}>Clear Filters</button>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 24 }}>
                  {properties.map(p => <PropertyCard key={p._id} property={p} />)}
                </div>
                {/* Pagination */}
                {pages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 36 }}>
                    <button className="btn btn-secondary btn-sm" disabled={filters.page <= 1} onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>← Prev</button>
                    {[...Array(pages)].map((_, i) => (
                      <button key={i} className={`btn btn-sm ${filters.page === i + 1 ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}>
                        {i + 1}
                      </button>
                    ))}
                    <button className="btn btn-secondary btn-sm" disabled={filters.page >= pages} onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>Next →</button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          aside { display: none; }
          #filter-toggle { display: flex !important; }
          main { grid-column: 1; }
        }
      `}</style>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      <div style={{ height: 200, background: 'var(--bg3)', animation: 'pulse 1.5s ease-in-out infinite' }} />
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ height: 16, background: 'var(--bg3)', borderRadius: 4, width: '80%' }} />
        <div style={{ height: 12, background: 'var(--bg3)', borderRadius: 4, width: '60%' }} />
        <div style={{ height: 12, background: 'var(--bg3)', borderRadius: 4, width: '40%' }} />
      </div>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.6} }`}</style>
    </div>
  );
}
