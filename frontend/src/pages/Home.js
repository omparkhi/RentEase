import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';
import PropertyCard from '../components/PropertyCard';

const FIELDS = ['Engineering', 'MBBS', 'Law', 'MBA', 'Arts', 'Commerce', 'Science'];

export default function Home() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/properties?limit=6').then(r => setFeatured(r.data.properties || [])).finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/properties${search ? `?city=${encodeURIComponent(search)}` : ''}`);
  };

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      {/* ─── Hero ─────────────────────────────────────────────── */}
      <section style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        background: `radial-gradient(ellipse 80% 60% at 50% 0%, rgba(108,99,255,0.15) 0%, transparent 60%),
                     radial-gradient(ellipse 40% 40% at 80% 60%, rgba(255,107,107,0.08) 0%, transparent 50%),
                     var(--bg)`,
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Background grid */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.03,
          backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />

        <div className="container" style={{ position: 'relative', textAlign: 'center', paddingTop: '80px', paddingBottom: '80px' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(108,99,255,0.12)', border: '1px solid rgba(108,99,255,0.3)',
            borderRadius: 20, padding: '6px 16px', marginBottom: 24,
            fontSize: 13, color: 'var(--primary2)',
          }}>
            <span className="dot dot-green" /> Smart · Verified · Broker-Free
          </div>

          <h1 style={{ marginBottom: 20, maxWidth: 720, margin: '0 auto 20px' }}>
            Find Your Perfect{' '}
            <span style={{ color: 'var(--primary2)' }}>Rental Home</span>
            {' '}Without a Broker
          </h1>

          <p style={{ fontSize: '1.1rem', maxWidth: 520, margin: '0 auto 40px', color: 'var(--text2)' }}>
            Connect directly with verified property owners. Save on brokerage. Find like-minded roommates from your field.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 0, maxWidth: 560, margin: '0 auto 60px', background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by city (e.g. Nagpur, Pune...)"
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                padding: '14px 20px', color: 'var(--text)', fontSize: 15,
              }}
            />
            <button type="submit" className="btn btn-primary" style={{ borderRadius: 0, padding: '14px 24px' }}>
              🔍 Search
            </button>
          </form>

          {/* Stats */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 48, flexWrap: 'wrap' }}>
            {[['0', 'Brokers'], ['100%', 'Verified Listings'], ['3', 'User Roles'], ['Free', 'Platform']].map(([val, label]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary2)' }}>{val}</div>
                <div style={{ color: 'var(--text3)', fontSize: 13 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Field Grouping Feature ───────────────────────────── */}
      <section className="section" style={{ background: 'var(--bg2)' }}>
        <div className="container">
          <div className="section-title" style={{ textAlign: 'center', marginBottom: 48 }}>
            <h2>Find Your Community</h2>
            <p style={{ marginTop: 8 }}>Browse properties tagged for your profession or field of study</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            {FIELDS.map(field => (
              <button
                key={field}
                onClick={() => navigate(`/properties?field=${field}`)}
                className="btn btn-secondary"
                style={{ fontSize: 14, gap: 6 }}
              >
                {fieldEmoji(field)} {field}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Featured Listings ────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32 }}>
            <div>
              <h2>Latest Listings</h2>
              <p>Fresh verified properties, no broker involved</p>
            </div>
            <Link to="/properties" className="btn btn-secondary btn-sm">View All →</Link>
          </div>
          {loading ? (
            <div className="spinner" />
          ) : featured.length === 0 ? (
            <div className="empty-state">
              <div className="icon">🏠</div>
              <h3>No listings yet</h3>
              <p>Be the first to list a property</p>
            </div>
          ) : (
            <div className="grid-3">
              {featured.map(p => <PropertyCard key={p._id} property={p} />)}
            </div>
          )}
        </div>
      </section>

      {/* ─── How It Works ─────────────────────────────────────── */}
      <section className="section" style={{ background: 'var(--bg2)' }}>
        <div className="container">
          <div className="section-title" style={{ textAlign: 'center', marginBottom: 48 }}>
            <h2>How It Works</h2>
          </div>
          <div className="grid-3">
            {[
              { n: '01', icon: '📝', title: 'Register & Verify', desc: 'Create your account as a tenant or owner. Admin verifies your identity.' },
              { n: '02', icon: '🔍', title: 'Search & Discover', desc: 'Filter by city, budget, BHK, and your professional field for tailored results.' },
              { n: '03', icon: '🤝', title: 'Book & Move In', desc: 'Send a booking request, get owner approval, and download your rent agreement.' },
            ].map(step => (
              <div key={step.n} style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: 28,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <span style={{ fontFamily: 'var(--font-head)', fontSize: '0.85rem', color: 'var(--text3)', fontWeight: 700 }}>{step.n}</span>
                  <span style={{ fontSize: '1.6rem' }}>{step.icon}</span>
                </div>
                <h3 style={{ marginBottom: 8 }}>{step.title}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.6 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ──────────────────────────────────────────────── */}
      <section className="section">
        <div className="container" style={{ textAlign: 'center' }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(255,107,107,0.1))',
            border: '1px solid var(--border2)', borderRadius: 'var(--radius)',
            padding: '60px 40px',
          }}>
            <h2 style={{ marginBottom: 12 }}>Ready to ditch the broker?</h2>
            <p style={{ marginBottom: 28 }}>Join thousands of tenants and owners on India's smartest rental platform.</p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/register?role=tenant" className="btn btn-primary btn-lg">Find a Home 🏠</Link>
              <Link to="/register?role=owner" className="btn btn-secondary btn-lg">List Property 🔑</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: 'var(--bg2)', borderTop: '1px solid var(--border)', padding: '32px 0', textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>
        <div className="container">
          <p>© 2025 Your Renting Service · Priyadarshini Bhagwati College of Engineering, Nagpur · IT Dept 2024–25</p>
          <p style={{ marginTop: 4 }}>Smart. Verified. Broker-Free.</p>
        </div>
      </footer>
    </div>
  );
}

function fieldEmoji(field) {
  const map = { Engineering: '⚙️', MBBS: '🩺', Law: '⚖️', MBA: '💼', Arts: '🎨', Commerce: '📊', Science: '🔬' };
  return map[field] || '📚';
}
