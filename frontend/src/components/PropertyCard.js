import React from 'react';
import { useNavigate } from 'react-router-dom';

const PLACEHOLDER = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&q=80';

const FIELD_COLORS = {
  Engineering: '#6c63ff', MBBS: '#4ade80', Law: '#f0c040',
  MBA: '#ff6b6b', Arts: '#f472b6', Commerce: '#38bdf8',
  Science: '#fb923c', Any: '#a0a0bc', Other: '#a0a0bc',
};

export default function PropertyCard({ property }) {
  const navigate = useNavigate();
  const img = property.images?.[0] || PLACEHOLDER;
  const fieldColor = FIELD_COLORS[property.fieldTag] || '#a0a0bc';

  return (
    <div className="card prop-card" onClick={() => navigate(`/properties/${property._id}`)}>
      <div className="prop-card-img">
        <img src={img} alt={property.title} onError={e => e.target.src = PLACEHOLDER} />
        {property.fieldTag && property.fieldTag !== 'Any' && (
          <span className="badge badge-field field-tag" style={{ background: `${fieldColor}22`, color: fieldColor }}>
            {property.fieldTag}
          </span>
        )}
        {property.furnished && (
          <span style={{
            position: 'absolute', bottom: 10, left: 10,
            background: 'rgba(0,0,0,0.6)', color: '#fff',
            fontSize: 11, padding: '2px 8px', borderRadius: 20, backdropFilter: 'blur(4px)'
          }}>✨ Furnished</span>
        )}
      </div>
      <div className="prop-card-body">
        <h3 style={{ fontSize: '1rem', marginBottom: 4, color: 'var(--text)', lineHeight: 1.3 }}>
          {property.title}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text3)', fontSize: 12, marginBottom: 8 }}>
          <span>📍</span> {property.address}, {property.city}
        </div>

        <div className="prop-meta">
          <span>🛏 {property.bhk} BHK</span>
          {property.amenities?.includes('WiFi') && <span>📶 WiFi</span>}
          {property.amenities?.includes('Parking') && <span>🅿️ Park</span>}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <div className="prop-price">
            ₹{property.pricePerMonth?.toLocaleString('en-IN')}
            <span>/month</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {property.owner?.isVerified && (
              <span title="Verified Owner" style={{ fontSize: 13 }}>✅</span>
            )}
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>
              {property.owner?.name?.split(' ')[0]}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
