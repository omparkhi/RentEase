import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', textAlign: 'center', paddingTop: 0 }}>
      <div>
        <div style={{ fontFamily: 'var(--font-head)', fontSize: '6rem', fontWeight: 800, color: 'var(--border2)', lineHeight: 1 }}>404</div>
        <h2 style={{ marginBottom: 12, marginTop: 16 }}>Page Not Found</h2>
        <p style={{ marginBottom: 28 }}>The page you're looking for doesn't exist or has been moved.</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <Link to="/" className="btn btn-primary">Go Home</Link>
          <Link to="/properties" className="btn btn-secondary">Browse Properties</Link>
        </div>
      </div>
    </div>
  );
}
