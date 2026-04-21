import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { generateAgreementPDF } from '../utils/pdfGenerator';
import { format } from 'date-fns';
import AddPropertyModal from '../components/AddPropertyModal';
import PropertyCard from '../components/PropertyCard';

export default function Dashboard() {
  const { user, isOwner, isTenant } = useAuth();
  const [tab, setTab] = useState(isTenant ? 'bookings' : 'listings');

  return (
    <div className="page">
      <div className="container">
        <div className="dash-layout">
          {/* ─── Sidebar ──────────────────────────────────────── */}
          <aside className="dash-sidebar">
            <div style={{ padding: '12px 14px 16px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: '1rem', fontFamily: 'var(--font-head)', marginBottom: 10 }}>
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{user?.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2, textTransform: 'capitalize' }}>
                {user?.role} · {user?.field}
              </div>
              {!user?.isVerified && (
                <div style={{ marginTop: 8, background: 'rgba(240,192,64,0.12)', border: '1px solid rgba(240,192,64,0.3)', borderRadius: 6, padding: '4px 8px', fontSize: 11, color: 'var(--gold)' }}>
                  ⏳ Pending Verification
                </div>
              )}
              {user?.isVerified && (
                <div style={{ marginTop: 8, background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 6, padding: '4px 8px', fontSize: 11, color: 'var(--green)' }}>
                  ✅ Verified Account
                </div>
              )}
            </div>

            {isTenant && (
              <>
                <NavItem icon="📋" label="My Bookings" active={tab === 'bookings'} onClick={() => setTab('bookings')} />
                <NavItem icon="📄" label="Agreements" active={tab === 'agreements'} onClick={() => setTab('agreements')} />
                <NavItem icon="👥" label="Suggested Roommates" active={tab === 'roommates'} onClick={() => setTab('roommates')} />
                <NavItem icon="🏘" label="Field Properties" active={tab === 'fieldProps'} onClick={() => setTab('fieldProps')} />
              </>
            )}
            {isOwner && (
              <>
                <NavItem icon="🏠" label="My Listings" active={tab === 'listings'} onClick={() => setTab('listings')} />
                <NavItem icon="📬" label="Booking Requests" active={tab === 'requests'} onClick={() => setTab('requests')} />
                <NavItem icon="📄" label="Agreements" active={tab === 'agreements'} onClick={() => setTab('agreements')} />
              </>
            )}

            <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <Link to="/profile">
                <NavItem icon="👤" label="Profile Settings" active={false} onClick={() => {}} />
              </Link>
              <Link to="/properties">
                <NavItem icon="🔍" label="Browse Properties" active={false} onClick={() => {}} />
              </Link>
            </div>
          </aside>

          {/* ─── Content ─────────────────────────────────────── */}
          <main className="dash-content fade-in">
            {!user?.isVerified && user?.role !== 'admin' && (
              <div className="verify-banner">
                ⏳ Your account is pending admin verification. Some features may be limited until verified.
              </div>
            )}

            {tab === 'bookings'  && <TenantBookings />}
            {tab === 'agreements'&& <Agreements role={user?.role} />}
            {tab === 'roommates' && <Roommates />}
            {tab === 'fieldProps'&& <FieldProperties />}
            {tab === 'listings'  && <OwnerListings />}
            {tab === 'requests'  && <BookingRequests />}
          </main>
        </div>
      </div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <button className={`dash-nav-item ${active ? 'active' : ''}`} onClick={onClick}>
      <span className="icon">{icon}</span> {label}
    </button>
  );
}

// ─── Tenant: Bookings ─────────────────────────────────────────
function TenantBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    api.get('/bookings/my').then(r => setBookings(r.data.bookings || [])).finally(() => setLoading(false));
  }, []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this booking request?')) return;
    try {
      await api.patch(`/bookings/${id}/cancel`);
      setBookings(bs => bs.map(b => b._id === id ? { ...b, status: 'cancelled' } : b));
      toast.success('Booking cancelled.');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed.'); }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2>My Booking Requests</h2>
      </div>
      {bookings.length === 0 ? (
        <div className="empty-state">
          <div className="icon">📋</div>
          <h3>No booking requests yet</h3>
          <p>Browse and request a property to get started</p>
          <Link to="/properties" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Properties</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {bookings.map(b => (
            <div key={b._id} className="card">
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <h3 style={{ fontSize: '1rem' }}>{b.property?.title}</h3>
                    <StatusBadge status={b.status} />
                  </div>
                  <p style={{ fontSize: 13, marginBottom: 6 }}>📍 {b.property?.address}, {b.property?.city}</p>
                  <p style={{ fontSize: 13, marginBottom: 4 }}>💰 ₹{b.property?.pricePerMonth?.toLocaleString('en-IN')}/month · {b.property?.bhk} BHK</p>
                  <p style={{ fontSize: 13, color: 'var(--text3)' }}>👤 Owner: {b.owner?.name}</p>
                  {b.ownerResponse && (
                    <div className="alert alert-info" style={{ marginTop: 10, fontSize: 13 }}>
                      Owner's response: "{b.ownerResponse}"
                    </div>
                  )}
                  {b.message && <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 6 }}>Your note: {b.message}</p>}
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>Requested on {format(new Date(b.createdAt), 'dd MMM yyyy')}</p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                  {b.status === 'pending' && (
                    <button className="btn btn-danger btn-sm" onClick={() => cancel(b._id)}>Cancel</button>
                  )}
                  {b.status === 'approved' && (
                    <Link to={`/properties/${b.property?._id}`} className="btn btn-secondary btn-sm">View Property</Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Owner: Listings ──────────────────────────────────────────
function OwnerListings() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showAdd, setShowAdd]       = useState(false);

  const load = () => api.get('/properties/owner/my').then(r => setProperties(r.data.properties || [])).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const del = async (id) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      await api.delete(`/properties/${id}`);
      setProperties(ps => ps.filter(p => p._id !== id));
      toast.success('Property deleted.');
    } catch (err) { toast.error('Failed to delete.'); }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2>My Listings</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Add Property</button>
      </div>
      {properties.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🏠</div>
          <h3>No listings yet</h3>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowAdd(true)}>+ Add First Property</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {properties.map(p => (
            <div key={p._id} className="card">
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', gap: 16, alignItems: 'center' }}>
                <div style={{ width: 80, height: 60, borderRadius: 8, overflow: 'hidden', background: 'var(--bg3)', flexShrink: 0 }}>
                  <img src={p.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=200&q=80'} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.style.display = 'none'} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <h3 style={{ fontSize: '0.95rem' }}>{p.title}</h3>
                    <StatusBadge status={p.status} />
                    {!p.isActive && <span className="badge" style={{ background: 'rgba(96,96,128,0.2)', color: 'var(--text3)' }}>Paused</span>}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text3)' }}>📍 {p.city} · 🛏 {p.bhk} BHK · ₹{p.pricePerMonth?.toLocaleString('en-IN')}/mo</p>
                  {p.fieldTag && p.fieldTag !== 'Any' && <span className="badge badge-field" style={{ marginTop: 4, fontSize: 10 }}>{p.fieldTag}</span>}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/properties/${p._id}`} className="btn btn-ghost btn-sm">View</Link>
                  <button className="btn btn-danger btn-sm" onClick={() => del(p._id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {showAdd && <AddPropertyModal onClose={() => setShowAdd(false)} onSuccess={() => { setShowAdd(false); load(); }} />}
    </div>
  );
}

// ─── Owner: Booking Requests ──────────────────────────────────
function BookingRequests() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [responding, setResponding] = useState(null);
  const [respForm, setRespForm] = useState({ status: '', message: '' });

  useEffect(() => {
    api.get('/bookings/incoming').then(r => setBookings(r.data.bookings || [])).finally(() => setLoading(false));
  }, []);

  const respond = async (id) => {
    if (!respForm.status) { toast.error('Choose approve or reject.'); return; }
    try {
      const res = await api.patch(`/bookings/${id}/respond`, { status: respForm.status, ownerResponse: respForm.message });
      setBookings(bs => bs.map(b => b._id === id ? res.data.booking : b));
      setResponding(null);
      toast.success(`Booking ${respForm.status}!`);
    } catch (err) { toast.error(err.response?.data?.error || 'Failed.'); }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>Booking Requests</h2>
      {bookings.length === 0 ? (
        <div className="empty-state"><div className="icon">📬</div><h3>No requests yet</h3><p>Booking requests from tenants will appear here</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {bookings.map(b => (
            <div key={b._id} className="card">
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, marginBottom: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{b.tenant?.name}</span>
                      {b.tenant?.isVerified && <span style={{ fontSize: 12 }}>✅</span>}
                      <span className="badge badge-field" style={{ fontSize: 10 }}>{b.tenant?.field}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text3)' }}>✉️ {b.tenant?.email} · 📞 {b.tenant?.phone || 'N/A'}</p>
                    <p style={{ fontSize: 13, marginTop: 4 }}>🏠 <strong>{b.property?.title}</strong> · {b.property?.city}</p>
                    {b.message && <p style={{ fontSize: 13, marginTop: 6, fontStyle: 'italic', color: 'var(--text2)' }}>"{b.message}"</p>}
                    <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>{format(new Date(b.createdAt), 'dd MMM yyyy, hh:mm a')}</p>
                  </div>
                  {b.status === 'pending' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => { setResponding(b._id); setRespForm({ status: '', message: '' }); }}>
                      Respond
                    </button>
                  )}
                </div>

                {responding === b._id && (
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {['approved', 'rejected'].map(s => (
                        <button key={s} type="button"
                          onClick={() => setRespForm(f => ({ ...f, status: s }))}
                          style={{
                            flex: 1, padding: '8px', borderRadius: 8, border: '2px solid',
                            borderColor: respForm.status === s ? (s === 'approved' ? 'var(--green)' : 'var(--red)') : 'var(--border)',
                            background: respForm.status === s ? (s === 'approved' ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)') : 'transparent',
                            color: respForm.status === s ? (s === 'approved' ? 'var(--green)' : 'var(--red)') : 'var(--text3)',
                            cursor: 'pointer', fontWeight: 600, fontSize: 13, textTransform: 'capitalize',
                          }}>
                          {s === 'approved' ? '✅ Approve' : '❌ Reject'}
                        </button>
                      ))}
                    </div>
                    <textarea className="form-textarea" placeholder="Optional message to tenant..." value={respForm.message} onChange={e => setRespForm(f => ({ ...f, message: e.target.value }))} rows={2} />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setResponding(null)}>Cancel</button>
                      <button className="btn btn-primary btn-sm" onClick={() => respond(b._id)}>Submit Response</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Agreements ───────────────────────────────────────────────
function Agreements({ role }) {
  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [genModal, setGenModal] = useState(null);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    api.get('/agreements/my').then(r => setAgreements(r.data.agreements || []));
    if (role === 'tenant') api.get('/bookings/my').then(r => setBookings((r.data.bookings || []).filter(b => b.status === 'approved')));
    else api.get('/bookings/incoming').then(r => setBookings((r.data.bookings || []).filter(b => b.status === 'approved')));
    setLoading(false);
  }, [role]);

  const generate = async (booking, dates) => {
    try {
      const res = await api.post('/agreements/generate', {
        bookingId: booking._id,
        startDate: dates.start,
        endDate: dates.end,
        securityDeposit: booking.property?.pricePerMonth * 2,
      });
      const agr = res.data.agreement;
      generateAgreementPDF(agr);
      setAgreements(a => [agr, ...a.filter(x => x._id !== agr._id)]);
      toast.success('Agreement generated and downloaded!');
      setGenModal(null);
    } catch (err) { toast.error(err.response?.data?.error || 'Failed.'); }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2>Rent Agreements</h2>
        {bookings.length > 0 && (
          <button className="btn btn-primary btn-sm" onClick={() => setGenModal(true)}>+ Generate Agreement</button>
        )}
      </div>

      {agreements.length === 0 ? (
        <div className="empty-state">
          <div className="icon">📄</div>
          <h3>No agreements yet</h3>
          <p>Agreements will appear here after a booking is approved</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {agreements.map(a => (
            <div key={a._id} className="card">
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '0.95rem', marginBottom: 4 }}>{a.property?.title}</h3>
                  <p style={{ fontSize: 13, color: 'var(--text3)' }}>
                    {format(new Date(a.startDate), 'dd MMM yyyy')} → {format(new Date(a.endDate), 'dd MMM yyyy')}
                  </p>
                  <p style={{ fontSize: 13, marginTop: 4 }}>₹{a.rentAmount?.toLocaleString('en-IN')}/month · Deposit: ₹{a.securityDeposit?.toLocaleString('en-IN')}</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>Generated {format(new Date(a.signedAt), 'dd MMM yyyy')}</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => generateAgreementPDF(a)}>
                  ⬇ Download PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {genModal && bookings.length > 0 && (
        <GenerateAgreementModal
          bookings={bookings}
          onClose={() => setGenModal(false)}
          onGenerate={generate}
        />
      )}
    </div>
  );
}

function GenerateAgreementModal({ bookings, onClose, onGenerate }) {
  const [sel, setSel] = useState(bookings[0]?._id || '');
  const [start, setStart] = useState('');
  const [end, setEnd]     = useState('');

  const selectedBooking = bookings.find(b => b._id === sel);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>📄 Generate Rent Agreement</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Select Approved Booking</label>
            <select className="form-select" value={sel} onChange={e => setSel(e.target.value)}>
              {bookings.map(b => (
                <option key={b._id} value={b._id}>{b.property?.title} — {b.tenant?.name || b.owner?.name}</option>
              ))}
            </select>
          </div>
          {selectedBooking && (
            <div style={{ background: 'var(--bg3)', borderRadius: 8, padding: '12px 14px', fontSize: 13, color: 'var(--text2)' }}>
              ₹{selectedBooking.property?.pricePerMonth?.toLocaleString('en-IN')}/month · {selectedBooking.property?.city}
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input className="form-input" type="date" value={start} onChange={e => setStart(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input className="form-input" type="date" value={end} onChange={e => setEnd(e.target.value)} required />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!start || !end} onClick={() => onGenerate(selectedBooking, { start, end })}>
            Generate & Download PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tenant: Roommate Suggestions ────────────────────────────
function Roommates() {
  const { user } = useAuth();
  const [roommates, setRoommates] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    api.get('/users/roommates').then(r => setRoommates(r.data.roommates || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2>Suggested Roommates</h2>
        <p style={{ marginTop: 4 }}>Verified tenants from your field: <strong style={{ color: 'var(--primary2)' }}>{user?.field}</strong></p>
      </div>
      {roommates.length === 0 ? (
        <div className="empty-state"><div className="icon">👥</div><h3>No roommate suggestions yet</h3><p>We'll suggest verified tenants from your field as they join</p></div>
      ) : (
        <div className="grid-3">
          {roommates.map(r => (
            <div key={r._id} className="card">
              <div className="card-body" style={{ textAlign: 'center', padding: 24 }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', fontWeight: 700, color: '#fff', fontFamily: 'var(--font-head)', margin: '0 auto 14px' }}>
                  {r.name?.[0]?.toUpperCase()}
                </div>
                <h3 style={{ fontSize: '0.95rem', marginBottom: 4 }}>{r.name}</h3>
                <span className="badge badge-field" style={{ marginBottom: 8 }}>{r.field}</span>
                {r.bio && <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>{r.bio}</p>}
                {r.preferences?.preferredCity && (
                  <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>📍 Looking in {r.preferences.preferredCity}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tenant: Field-Based Properties ──────────────────────────
function FieldProperties() {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/properties/field/suggestions').then(r => setData(r.data.properties || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2>Properties For Your Field</h2>
        <p style={{ marginTop: 4 }}>Listings recommended for <strong style={{ color: 'var(--primary2)' }}>{user?.field}</strong> students/professionals</p>
      </div>
      {data.length === 0 ? (
        <div className="empty-state"><div className="icon">🏘</div><h3>No field-specific listings</h3><p>We'll show properties tagged for your field as they become available</p></div>
      ) : (
        <div className="grid-3">
          {data.map(p => <PropertyCard key={p._id} property={p} />)}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status}</span>;
}
