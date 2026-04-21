import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import PropertyMap from '../components/PropertyMap';
import { format } from 'date-fns';

const PLACEHOLDER = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80';

export default function PropertyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [imgIdx, setImgIdx]     = useState(0);
  const [showBooking, setShowBooking] = useState(false);
  const [bookForm, setBookForm] = useState({ message: '', moveInDate: '', duration: 11 });
  const [booking, setBooking]   = useState(false);

  useEffect(() => {
    api.get(`/properties/${id}`)
      .then(r => setProperty(r.data.property))
      .catch(() => navigate('/properties'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) { navigate('/login'); return; }
    if (!user.isVerified) { toast.error('Your account must be verified by admin first.'); return; }
    setBooking(true);
    try {
      await api.post('/bookings', { propertyId: property._id, ...bookForm });
      toast.success('Booking request sent successfully!');
      setShowBooking(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Booking failed.');
    } finally { setBooking(false); }
  };

  if (loading) return <div className="page-loader"><div className="spinner" /><p>Loading property...</p></div>;
  if (!property) return null;

  const images = property.images?.length ? property.images : [PLACEHOLDER];

  return (
    <div className="page" style={{ paddingTop: 80 }}>
      <div className="container" style={{ paddingBottom: 60 }}>
        {/* Breadcrumb */}
        <div style={{ marginBottom: 20, fontSize: 13, color: 'var(--text3)' }}>
          <Link to="/properties" style={{ color: 'var(--text3)' }}>← Back to listings</Link>
          {' '} / {property.title}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 32 }}>
          {/* ─── Left Column ──────────────────────────────── */}
          <div>
            {/* Image Gallery */}
            <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', marginBottom: 16, position: 'relative' }}>
              <img
                src={images[imgIdx]}
                alt={property.title}
                onError={e => e.target.src = PLACEHOLDER}
                style={{ width: '100%', height: 420, objectFit: 'cover', display: 'block' }}
              />
              {property.fieldTag && property.fieldTag !== 'Any' && (
                <span className="badge badge-field" style={{ position: 'absolute', top: 16, right: 16, fontSize: 12 }}>
                  {property.fieldTag}
                </span>
              )}
              {property.furnished && (
                <span style={{ position: 'absolute', top: 16, left: 16, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 12, padding: '3px 10px', borderRadius: 20 }}>✨ Furnished</span>
              )}
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
                {images.map((img, i) => (
                  <div key={i} onClick={() => setImgIdx(i)} style={{
                    width: 72, height: 52, borderRadius: 8, overflow: 'hidden', cursor: 'pointer',
                    border: `2px solid ${i === imgIdx ? 'var(--primary)' : 'transparent'}`,
                    opacity: i === imgIdx ? 1 : 0.6,
                  }}>
                    <img src={img} alt="" onError={e => e.target.src = PLACEHOLDER} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            )}

            {/* Title & Location */}
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontSize: '1.8rem', marginBottom: 8 }}>{property.title}</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text3)', fontSize: 14, marginBottom: 12 }}>
                <span>📍</span> {property.address}, {property.city}
              </div>
              <div className="prop-meta" style={{ fontSize: 14, gap: 20 }}>
                <span>🛏 {property.bhk} BHK</span>
                <span>📅 Available from {property.availableFrom ? format(new Date(property.availableFrom), 'dd MMM yyyy') : 'Now'}</span>
              </div>
            </div>

            {/* Description */}
            <div className="card" style={{ marginBottom: 24 }}>
              <div className="card-body">
                <h3 style={{ marginBottom: 12 }}>About this Property</h3>
                <p style={{ lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{property.description}</p>
              </div>
            </div>

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <div className="card" style={{ marginBottom: 24 }}>
                <div className="card-body">
                  <h3 style={{ marginBottom: 16 }}>Amenities</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {property.amenities.map(a => (
                      <span key={a} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 14px', fontSize: 13, color: 'var(--text2)' }}>
                        {amenityIcon(a)} {a}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Map */}
            <div className="card" style={{ marginBottom: 24 }}>
              <div className="card-body">
                <h3 style={{ marginBottom: 16 }}>📍 Location on Map</h3>
                <PropertyMap lat={property.location?.lat} lng={property.location?.lng} title={property.title} height="320px" />
              </div>
            </div>
          </div>

          {/* ─── Right Column ──────────────────────────────── */}
          <div style={{ position: 'sticky', top: 90, height: 'fit-content' }}>
            {/* Price Card */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-body">
                <div style={{ fontFamily: 'var(--font-head)', fontSize: '2rem', fontWeight: 800, color: 'var(--primary2)', marginBottom: 4 }}>
                  ₹{property.pricePerMonth?.toLocaleString('en-IN')}
                  <span style={{ fontSize: '0.9rem', color: 'var(--text3)', fontFamily: 'var(--font-body)', fontWeight: 400 }}>/month</span>
                </div>
                <p style={{ fontSize: 13, marginBottom: 16 }}>Security Deposit: ~₹{(property.pricePerMonth * 2)?.toLocaleString('en-IN')}</p>

                {user?.role === 'tenant' ? (
                  <button className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => setShowBooking(true)}>
                    📋 Request Booking
                  </button>
                ) : !user ? (
                  <Link to="/login" className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center', display: 'flex' }}>
                    Log in to Book
                  </Link>
                ) : null}
              </div>
            </div>

            {/* Owner Card */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-body">
                <h3 style={{ marginBottom: 16, fontSize: '0.95rem' }}>Listed by</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: '1rem', fontFamily: 'var(--font-head)', flexShrink: 0 }}>
                    {property.owner?.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {property.owner?.name}
                      {property.owner?.isVerified && <span title="Verified Owner" style={{ fontSize: 13 }}>✅</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>{property.owner?.field}</div>
                  </div>
                </div>
                {user && (
                  <div style={{ fontSize: 13, color: 'var(--text2)' }}>
                    <div>✉️ {property.owner?.email}</div>
                    {property.owner?.phone && <div style={{ marginTop: 4 }}>📞 {property.owner?.phone}</div>}
                  </div>
                )}
              </div>
            </div>

            {/* Field Tag Info */}
            {property.fieldTag && property.fieldTag !== 'Any' && (
              <div className="alert alert-info" style={{ fontSize: 13 }}>
                🎓 This property is recommended for <strong>{property.fieldTag}</strong> students/professionals.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Booking Modal ──────────────────────────────────── */}
      {showBooking && (
        <div className="modal-overlay" onClick={() => setShowBooking(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📋 Request Booking</h3>
              <button className="modal-close" onClick={() => setShowBooking(false)}>✕</button>
            </div>
            <form onSubmit={handleBook}>
              <div className="modal-body">
                <div style={{ background: 'var(--bg3)', borderRadius: 8, padding: '12px 14px', fontSize: 13, color: 'var(--text2)' }}>
                  <strong style={{ color: 'var(--text)' }}>{property.title}</strong><br />
                  ₹{property.pricePerMonth?.toLocaleString('en-IN')}/month · {property.city}
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Move-In Date</label>
                  <input className="form-input" type="date" value={bookForm.moveInDate} onChange={e => setBookForm(f => ({ ...f, moveInDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lease Duration (months)</label>
                  <select className="form-select" value={bookForm.duration} onChange={e => setBookForm(f => ({ ...f, duration: Number(e.target.value) }))}>
                    {[3,6,11,12,24].map(d => <option key={d} value={d}>{d} months</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Message to Owner (optional)</label>
                  <textarea className="form-textarea" placeholder="Introduce yourself, mention your field, any questions..." value={bookForm.message} onChange={e => setBookForm(f => ({ ...f, message: e.target.value }))} rows={4} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBooking(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={booking}>
                  {booking ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 960px) {
          .container > div { grid-template-columns: 1fr !important; }
          aside { position: relative !important; top: 0 !important; }
        }
      `}</style>
    </div>
  );
}

function amenityIcon(a) {
  const map = { WiFi: '📶', Parking: '🅿️', AC: '❄️', Furnished: '🛋️', Kitchen: '🍳', Laundry: '🧺', Security: '🔒', 'Power Backup': '⚡' };
  return map[a] || '✔';
}
