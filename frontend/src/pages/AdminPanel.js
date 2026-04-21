import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { format } from 'date-fns';

export default function AdminPanel() {
  const [tab, setTab] = useState('stats');

  return (
    <div className="page">
      <div className="container">
        <div style={{ marginBottom: 28, paddingTop: 32 }}>
          <h2>🛡 Admin Panel</h2>
          <p style={{ marginTop: 4 }}>Manage users, listings, and platform health</p>
        </div>

        <div className="tabs">
          {[['stats','📊 Overview'],['users','👥 Users'],['properties','🏠 Properties'],['bookings','📋 Bookings']].map(([k, l]) => (
            <button key={k} className={`tab-btn ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        <div className="fade-in">
          {tab === 'stats'      && <AdminStats />}
          {tab === 'users'      && <AdminUsers />}
          {tab === 'properties' && <AdminProperties />}
          {tab === 'bookings'   && <AdminBookings />}
        </div>
      </div>
    </div>
  );
}

// ─── Stats ────────────────────────────────────────────────────
function AdminStats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/admin/stats').then(r => setStats(r.data)).catch(() => toast.error('Failed to load stats'));
  }, []);

  if (!stats) return <div className="spinner" />;

  const cards = [
    { label: 'Total Users', value: stats.users.total, sub: `${stats.users.tenants} tenants · ${stats.users.owners} owners`, color: 'var(--primary2)' },
    { label: 'Pending Verifications', value: stats.users.pendingVerification, sub: 'Accounts awaiting review', color: 'var(--gold)', alert: stats.users.pendingVerification > 0 },
    { label: 'Approved Listings', value: stats.properties.approved, sub: `${stats.properties.pending} pending review`, color: 'var(--green)' },
    { label: 'Total Bookings', value: stats.bookings.total, sub: `${stats.bookings.pending} pending responses`, color: 'var(--accent)' },
    { label: 'Agreements Generated', value: stats.agreements.total, sub: 'Digital rent agreements', color: 'var(--primary2)' },
    { label: 'Properties Pending', value: stats.properties.pending, sub: 'Waiting for approval', color: 'var(--gold)', alert: stats.properties.pending > 0 },
  ];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
        {cards.map(c => (
          <div key={c.label} className="stat-card" style={{ borderLeft: `3px solid ${c.color}` }}>
            <div className="stat-value" style={{ color: c.color }}>{c.value}</div>
            <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)', marginTop: 4 }}>{c.label}</div>
            <div className="stat-label">{c.sub}</div>
            {c.alert && c.value > 0 && (
              <div style={{ marginTop: 8 }}><span className="dot dot-gold" /> Action needed</div>
            )}
          </div>
        ))}
      </div>

      <div className="alert alert-info">
        💡 To create the first admin account, POST to <code>/api/admin/create</code> with name, email & password (only works if no admin exists yet).
      </div>
    </div>
  );
}

// ─── Users ────────────────────────────────────────────────────
function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ role: '', verified: '' });

  const load = () => {
    const p = new URLSearchParams();
    if (filter.role) p.set('role', filter.role);
    if (filter.verified !== '') p.set('verified', filter.verified);
    api.get(`/admin/users?${p.toString()}`).then(r => setUsers(r.data.users || [])).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const verify = async (id) => {
    try {
      const res = await api.patch(`/admin/users/${id}/verify`);
      setUsers(u => u.map(x => x._id === id ? res.data.user : x));
      toast.success('User verified!');
    } catch { toast.error('Failed.'); }
  };

  const ban = async (id, isBanned) => {
    try {
      const res = await api.patch(`/admin/users/${id}/ban`, { ban: !isBanned });
      setUsers(u => u.map(x => x._id === id ? res.data.user : x));
      toast.success(res.data.message);
    } catch { toast.error('Failed.'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <h3 style={{ flex: 1 }}>All Users ({users.length})</h3>
        <select className="form-select" style={{ width: 'auto' }} value={filter.role} onChange={e => setFilter(f => ({ ...f, role: e.target.value }))}>
          <option value="">All Roles</option>
          <option value="tenant">Tenants</option>
          <option value="owner">Owners</option>
        </select>
        <select className="form-select" style={{ width: 'auto' }} value={filter.verified} onChange={e => setFilter(f => ({ ...f, verified: e.target.value }))}>
          <option value="">All Status</option>
          <option value="false">Unverified</option>
          <option value="true">Verified</option>
        </select>
      </div>

      {loading ? <div className="spinner" /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {users.map(u => (
            <div key={u._id} className="card" style={{ opacity: u.isBanned ? 0.6 : 1 }}>
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                    {u.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', gap: 6, alignItems: 'center' }}>
                      {u.name}
                      <span className="badge" style={{ fontSize: 10, background: 'rgba(108,99,255,0.15)', color: 'var(--primary2)', textTransform: 'capitalize' }}>{u.role}</span>
                      {u.isVerified && <span style={{ fontSize: 12 }}>✅</span>}
                      {u.isBanned && <span className="badge badge-rejected" style={{ fontSize: 10 }}>Banned</span>}
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text3)' }}>{u.email} · {u.field} · Joined {format(new Date(u.createdAt), 'dd MMM yyyy')}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {!u.isVerified && (
                    <button className="btn btn-success btn-sm" onClick={() => verify(u._id)}>✅ Verify</button>
                  )}
                  <button
                    className={`btn btn-sm ${u.isBanned ? 'btn-secondary' : 'btn-danger'}`}
                    onClick={() => ban(u._id, u.isBanned)}
                  >
                    {u.isBanned ? 'Unban' : '🚫 Ban'}
                  </button>
                </div>
              </div>
            </div>
          ))}
          {users.length === 0 && <div className="empty-state"><div className="icon">👥</div><h3>No users found</h3></div>}
        </div>
      )}
    </div>
  );
}

// ─── Properties ───────────────────────────────────────────────
function AdminProperties() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  const load = () => {
    api.get(`/admin/properties?status=${filter}`).then(r => setProperties(r.data.properties || [])).finally(() => setLoading(false));
  };

  useEffect(() => { setLoading(true); load(); }, [filter]);

  const approve = async (id, status) => {
    try {
      const res = await api.patch(`/admin/properties/${id}/approve`, { status });
      setProperties(p => p.map(x => x._id === id ? res.data.property : x));
      toast.success(`Property ${status}!`);
    } catch { toast.error('Failed.'); }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      await api.delete(`/admin/properties/${id}`);
      setProperties(p => p.filter(x => x._id !== id));
      toast.success('Property removed.');
    } catch { toast.error('Failed.'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center' }}>
        <h3 style={{ flex: 1 }}>Properties</h3>
        <select className="form-select" style={{ width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="pending">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? <div className="spinner" /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {properties.map(p => (
            <div key={p._id} className="card">
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'start' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4, display: 'flex', gap: 8, alignItems: 'center' }}>
                    {p.title}
                    <span className={`badge badge-${p.status}`} style={{ fontSize: 10 }}>{p.status}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text3)' }}>📍 {p.address}, {p.city} · 🛏 {p.bhk} BHK · ₹{p.pricePerMonth?.toLocaleString('en-IN')}/mo</p>
                  <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>
                    👤 Owner: {p.owner?.name} ({p.owner?.email}) {p.owner?.isVerified ? '✅' : '⚠️ Not verified'}
                  </p>
                  {p.fieldTag && <span className="badge badge-field" style={{ marginTop: 6, fontSize: 10 }}>{p.fieldTag}</span>}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {p.status === 'pending' && (
                    <>
                      <button className="btn btn-success btn-sm" onClick={() => approve(p._id, 'approved')}>✅ Approve</button>
                      <button className="btn btn-danger btn-sm" onClick={() => approve(p._id, 'rejected')}>❌ Reject</button>
                    </>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={() => del(p._id)}>🗑 Delete</button>
                </div>
              </div>
            </div>
          ))}
          {properties.length === 0 && <div className="empty-state"><div className="icon">🏠</div><h3>No {filter} properties</h3></div>}
        </div>
      )}
    </div>
  );
}

// ─── Bookings ─────────────────────────────────────────────────
function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/bookings').then(r => setBookings(r.data.bookings || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <h3 style={{ marginBottom: 20 }}>All Bookings ({bookings.length})</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {bookings.map(b => (
          <div key={b._id} className="card">
            <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4, display: 'flex', gap: 8 }}>
                  {b.property?.title}
                  <span className={`badge badge-${b.status}`} style={{ fontSize: 10 }}>{b.status}</span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text3)' }}>
                  👤 Tenant: {b.tenant?.name} · 🔑 Owner: {b.owner?.name}
                </p>
                <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>
                  📅 {format(new Date(b.createdAt), 'dd MMM yyyy, hh:mm a')}
                </p>
              </div>
              <span style={{ fontSize: 13, color: 'var(--text3)' }}>{b.property?.city}</span>
            </div>
          </div>
        ))}
        {bookings.length === 0 && <div className="empty-state"><div className="icon">📋</div><h3>No bookings yet</h3></div>}
      </div>
    </div>
  );
}
