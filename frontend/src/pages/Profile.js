import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const FIELDS = ['Engineering', 'MBBS', 'Law', 'MBA', 'Arts', 'Commerce', 'Science', 'Other'];

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    field: user?.field || 'Engineering',
    preferences: {
      maxBudget: user?.preferences?.maxBudget || '',
      preferredCity: user?.preferences?.preferredCity || '',
      bhk: user?.preferences?.bhk || '',
    }
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [tab, setTab] = useState('profile');

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setPref  = (k, v) => setForm(f => ({ ...f, preferences: { ...f.preferences, [k]: v } }));

  const saveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.patch('/auth/me', form);
      await refreshUser();
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed.');
    } finally { setLoading(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) { toast.error('Passwords do not match.'); return; }
    if (pwForm.newPassword.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    setPwLoading(true);
    try {
      await api.patch('/auth/change-password', { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password.');
    } finally { setPwLoading(false); }
  };

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60, maxWidth: 720 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 36 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', fontWeight: 700, color: '#fff', fontFamily: 'var(--font-head)', flexShrink: 0 }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h2 style={{ marginBottom: 4 }}>{user?.name}</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge" style={{ background: 'rgba(108,99,255,0.15)', color: 'var(--primary2)', textTransform: 'capitalize' }}>{user?.role}</span>
              <span className="badge badge-field">{user?.field}</span>
              {user?.isVerified
                ? <span className="badge badge-approved">✅ Verified</span>
                : <span className="badge badge-pending">⏳ Pending Verification</span>
              }
            </div>
          </div>
        </div>

        <div className="tabs">
          <button className={`tab-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>👤 Profile</button>
          <button className={`tab-btn ${tab === 'password' ? 'active' : ''}`} onClick={() => setTab('password')}>🔒 Password</button>
        </div>

        {tab === 'profile' && (
          <form onSubmit={saveProfile}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.name} onChange={e => setField('name', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" value={form.phone} onChange={e => setField('phone', e.target.value)} placeholder="+91 98765 43210" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Field / Profession</label>
                <select className="form-select" value={form.field} onChange={e => setField('field', e.target.value)}>
                  {FIELDS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-textarea" value={form.bio} onChange={e => setField('bio', e.target.value)} placeholder="Tell others a bit about yourself..." rows={3} />
              </div>

              {user?.role === 'tenant' && (
                <>
                  <div className="divider" />
                  <h3 style={{ fontSize: '0.95rem', color: 'var(--text2)' }}>🎯 Search Preferences</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Max Budget (₹/month)</label>
                      <input className="form-input" type="number" value={form.preferences.maxBudget} onChange={e => setPref('maxBudget', e.target.value)} placeholder="e.g. 10000" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Preferred City</label>
                      <input className="form-input" value={form.preferences.preferredCity} onChange={e => setPref('preferredCity', e.target.value)} placeholder="e.g. Nagpur" />
                    </div>
                  </div>
                  <div className="form-group" style={{ maxWidth: 200 }}>
                    <label className="form-label">Preferred BHK</label>
                    <select className="form-select" value={form.preferences.bhk} onChange={e => setPref('bhk', e.target.value)}>
                      <option value="">Any</option>
                      {[1,2,3,4].map(n => <option key={n} value={n}>{n} BHK</option>)}
                    </select>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        )}

        {tab === 'password' && (
          <form onSubmit={savePassword}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input className="form-input" type="password" value={pwForm.currentPassword} onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input className="form-input" type="password" value={pwForm.newPassword} onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))} placeholder="Min. 6 characters" required />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input className="form-input" type="password" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} required />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={pwLoading}>
                  {pwLoading ? 'Changing...' : 'Change Password'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
