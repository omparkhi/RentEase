import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const AMENITIES  = ['WiFi', 'Parking', 'AC', 'Furnished', 'Kitchen', 'Laundry', 'Security', 'Power Backup'];
const FIELD_TAGS = ['Any', 'Engineering', 'MBBS', 'Law', 'MBA', 'Arts', 'Commerce', 'Science', 'Other'];

// ─── Click-on-map to pick location ───────────────────────────
function MapPicker({ coords, setCoords }) {
  useMapEvents({
    click(e) {
      setCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
    }
  });
  return coords.lat ? <Marker position={[coords.lat, coords.lng]} /> : null;
}

export default function AddPropertyModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({
    title: '', description: '', address: '', city: '',
    pricePerMonth: '', bhk: '2', fieldTag: 'Any',
    amenities: [], furnished: false, availableFrom: '',
  });
  const [images, setImages]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [coords, setCoords]   = useState({ lat: null, lng: null });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]); // India center default
  const [showMap, setShowMap] = useState(false);

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleAmenity = (a) => setForm(f => ({
    ...f,
    amenities: f.amenities.includes(a)
      ? f.amenities.filter(x => x !== a)
      : [...f.amenities, a]
  }));

  // ─── Use device GPS ──────────────────────────────────────────
  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        setMapCenter([latitude, longitude]);
        setShowMap(true);
        toast.success('📍 Current location pinned!');
        setGpsLoading(false);
      },
      (error) => {
        setGpsLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            toast.error('Location permission denied. Please allow location access in your browser.');
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error('Location unavailable. Try searching by address.');
            break;
          default:
            toast.error('Could not get location. Try searching by address.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // ─── Search by address (Nominatim) ──────────────────────────
  const searchByAddress = async () => {
    const query = [form.address, form.city, 'India'].filter(Boolean).join(', ');
    if (!form.city) {
      toast.error('Please enter a city first.');
      return;
    }
    setSearchLoading(true);
    try {
      // Try full address first, fallback to city only
      const attempts = [
        query,
        `${form.city}, India`,
      ];

      let found = false;
      for (const attempt of attempts) {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(attempt)}&format=json&limit=1&countrycodes=in`;
        const res = await fetch(url, {
          headers: {
            'Accept-Language': 'en',
            'User-Agent': 'YourRentingService/1.0 (college project)'
          }
        });
        const data = await res.json();
        if (data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          setCoords({ lat, lng });
          setMapCenter([lat, lng]);
          setShowMap(true);
          toast.success(`📍 Found: ${data[0].display_name.split(',').slice(0, 2).join(',')}`);
          found = true;
          break;
        }
      }

      if (!found) {
        toast.error('Address not found. Try "Use Current Location" instead.');
        setShowMap(true); // Show map anyway so they can click manually
      }
    } catch (e) {
      toast.error('Search failed. Use current location or click on the map.');
      setShowMap(true);
    } finally {
      setSearchLoading(false);
    }
  };

  // ─── Submit ──────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.address || !form.city || !form.pricePerMonth) {
      toast.error('Fill in all required fields.');
      return;
    }
    if (!coords.lat || !coords.lng) {
      toast.error('Please pin the property location on the map first.');
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'amenities') fd.append(k, JSON.stringify(v));
        else fd.append(k, v);
      });
      fd.append('lat', coords.lat);
      fd.append('lng', coords.lng);
      images.forEach(img => fd.append('images', img));

      await api.post('/properties', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Property submitted for admin approval!');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add property.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 660 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🏠 Add New Property</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">

            {/* Title */}
            <div className="form-group">
              <label className="form-label">Listing Title *</label>
              <input className="form-input" value={form.title}
                onChange={e => setField('title', e.target.value)}
                placeholder="e.g. Spacious 2BHK near AIIMS Nagpur" required />
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea className="form-textarea" value={form.description}
                onChange={e => setField('description', e.target.value)}
                placeholder="Describe the property, neighbourhood, landmarks..." rows={3} required />
            </div>

            {/* Address + City */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Address *</label>
                <input className="form-input" value={form.address}
                  onChange={e => setField('address', e.target.value)}
                  placeholder="Street / Area" required />
              </div>
              <div className="form-group">
                <label className="form-label">City *</label>
                <input className="form-input" value={form.city}
                  onChange={e => setField('city', e.target.value)}
                  placeholder="e.g. Nagpur" required />
              </div>
            </div>

            {/* ─── Location Picker ─────────────────────────── */}
            <div style={{
              background: 'var(--bg3)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius2)', padding: 16,
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 12 }}>
                📍 Pin Property Location *
              </div>

              {/* Button row */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                {/* GPS Button */}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={useCurrentLocation}
                  disabled={gpsLoading}
                  style={{ flex: 1 }}
                >
                  {gpsLoading ? '📡 Getting GPS...' : '📡 Use Current Location'}
                </button>

                {/* Search Button */}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={searchByAddress}
                  disabled={searchLoading}
                  style={{ flex: 1 }}
                >
                  {searchLoading ? '🔍 Searching...' : '🔍 Search by Address'}
                </button>

                {/* Toggle map */}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowMap(s => !s)}
                >
                  {showMap ? 'Hide Map' : '🗺 Show Map'}
                </button>
              </div>

              {/* Coords display */}
              {coords.lat && (
                <div style={{
                  fontSize: 12, color: 'var(--green)', marginBottom: 10,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <span className="dot dot-green" />
                  Location pinned: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </div>
              )}

              {/* Map */}
              {showMap && (
                <div style={{ borderRadius: 8, overflow: 'hidden' }}>
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6 }}>
                    💡 Click anywhere on the map to manually pin location
                  </p>
                  <MapContainer
                    key={`${mapCenter[0]}-${mapCenter[1]}`}
                    center={mapCenter}
                    zoom={coords.lat ? 15 : 5}
                    style={{ height: 260, width: '100%' }}
                    scrollWheelZoom={true}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; OpenStreetMap contributors'
                    />
                    <MapPicker coords={coords} setCoords={setCoords} />
                  </MapContainer>
                </div>
              )}
            </div>

            {/* Price + BHK */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Monthly Rent (₹) *</label>
                <input className="form-input" type="number" value={form.pricePerMonth}
                  onChange={e => setField('pricePerMonth', e.target.value)}
                  placeholder="e.g. 8000" required />
              </div>
              <div className="form-group">
                <label className="form-label">BHK *</label>
                <select className="form-select" value={form.bhk}
                  onChange={e => setField('bhk', e.target.value)}>
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} BHK</option>)}
                </select>
              </div>
            </div>

            {/* Field Tag + Available From */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Field Tag</label>
                <select className="form-select" value={form.fieldTag}
                  onChange={e => setField('fieldTag', e.target.value)}>
                  {FIELD_TAGS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Available From</label>
                <input className="form-input" type="date" value={form.availableFrom}
                  onChange={e => setField('availableFrom', e.target.value)} />
              </div>
            </div>

            {/* Amenities */}
            <div className="form-group">
              <label className="form-label">Amenities</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {AMENITIES.map(a => (
                  <button key={a} type="button" onClick={() => toggleAmenity(a)}
                    style={{
                      padding: '5px 12px', borderRadius: 20, fontSize: 12,
                      cursor: 'pointer', border: '1px solid', transition: 'var(--transition)',
                      borderColor: form.amenities.includes(a) ? 'var(--primary)' : 'var(--border)',
                      background: form.amenities.includes(a) ? 'rgba(108,99,255,0.15)' : 'transparent',
                      color: form.amenities.includes(a) ? 'var(--primary2)' : 'var(--text3)',
                    }}>{a}</button>
                ))}
              </div>
            </div>

            {/* Furnished */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" id="furnished" checked={form.furnished}
                onChange={e => setField('furnished', e.target.checked)}
                style={{ width: 16, height: 16 }} />
              <label htmlFor="furnished" style={{ fontSize: 14, color: 'var(--text2)', cursor: 'pointer' }}>
                Fully Furnished
              </label>
            </div>

            {/* Images */}
            <div className="form-group">
              <label className="form-label">Property Photos (up to 5)</label>
              <input type="file" accept="image/*" multiple
                onChange={e => setImages(Array.from(e.target.files).slice(0, 5))}
                style={{
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  color: 'var(--text)', borderRadius: 'var(--radius2)',
                  padding: '8px 12px', fontSize: 13, width: '100%',
                }} />
              {images.length > 0 && (
                <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>
                  {images.length} photo(s) selected
                </p>
              )}
            </div>

            <div className="alert alert-info" style={{ fontSize: 13 }}>
              ℹ️ Your listing will be reviewed by admin before going live.
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}