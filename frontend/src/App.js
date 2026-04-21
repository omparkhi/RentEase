import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import './index.css';

// Layout
import Navbar from './components/Navbar';

// Pages
import Home         from './pages/Home';
import Login        from './pages/Login';
import Register     from './pages/Register';
import Properties   from './pages/Properties';
import PropertyDetail from './pages/PropertyDetail';
import Dashboard    from './pages/Dashboard';
import AdminPanel   from './pages/AdminPanel';
import Profile      from './pages/Profile';
import NotFound     from './pages/NotFound';

// Route Guards
function RequireAuth({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loader"><div className="spinner"/><p>Loading...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"           element={<Home />} />
        <Route path="/properties" element={<Properties />} />
        <Route path="/properties/:id" element={<PropertyDetail />} />

        <Route path="/login"    element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

        <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/profile"   element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="/admin"     element={<RequireAuth role="admin"><AdminPanel /></RequireAuth>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
      <SocketProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1f1f31',
              color: '#e8e8f0',
              border: '1px solid #2a2a42',
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#4ade80', secondary: '#0d0d14' } },
            error: { iconTheme: { primary: '#f87171', secondary: '#0d0d14' } },
          }}
        />
        </SocketProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
