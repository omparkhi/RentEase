import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import Logo from "../assets/rentease2.png";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const { unreadCount, notifications, markAllRead } = useSocket() || {};
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  const isActive = (path) => location.pathname === path;

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: scrolled ? "rgba(13,13,20,0.95)" : "rgba(13,13,20,0.7)",
        backdropFilter: "blur(16px)",
        borderBottom: `1px solid ${scrolled ? "rgba(42,42,66,0.8)" : "transparent"}`,
        transition: "all 0.3s ease",
        height: "68px",
      }}
    >
      <div
        className="container"
        style={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.1rem",
              fontWeight: 800,
              fontFamily: "var(--font-head)",
            }}
          >
            <img src={Logo} />
          </div>

          <span
            style={{
              fontFamily: "var(--font-head)",
              fontWeight: 700,
              fontSize: "1.05rem",
              color: "var(--text)",
            }}
          >
            Rent<span style={{ color: "var(--primary2)" }}>Ease</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div
          style={{ display: "flex", alignItems: "center", gap: 8 }}
          className="desktop-nav"
        >
          <NavLink to="/properties" active={isActive("/properties")}>
            🏘 Browse
          </NavLink>
          {user && (
            <NavLink to="/dashboard" active={isActive("/dashboard")}>
              ⚡ Dashboard
            </NavLink>
          )}
          {user?.role === "admin" && (
            <NavLink to="/admin" active={isActive("/admin")}>
              🛡 Admin
            </NavLink>
          )}

          {user ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginLeft: 8,
              }}
            >
              <Link
                to="/profile"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 12px",
                  borderRadius: "var(--radius2)",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                  fontSize: 13,
                }}
              >
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    background: "var(--primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#fff",
                  }}
                >
                  {user.name?.[0]?.toUpperCase()}
                </span>
                {user.name?.split(" ")[0]}
              </Link>
              <button
                onClick={logout}
                className="btn btn-ghost btn-sm"
                style={{ color: "var(--text3)" }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8, marginLeft: 8 }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {user && (
          <div style={{ position: "relative" }}>
            <button
              onClick={() => {
                setShowNotifs((s) => !s);
                markAllRead?.();
              }}
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius2)",
                padding: "7px 12px",
                color: "var(--text)",
                cursor: "pointer",
                position: "relative",
                fontSize: 16,
              }}
            >
              🔔
              {unreadCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    background: "var(--accent)",
                    color: "#fff",
                    borderRadius: "50%",
                    width: 18,
                    height: 18,
                    fontSize: 10,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "110%",
                  width: 320,
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  boxShadow: "var(--shadow)",
                  zIndex: 200,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border)",
                    fontWeight: 600,
                    fontSize: 13,
                  }}
                >
                  🔔 Notifications
                </div>
                <div style={{ maxHeight: 320, overflowY: "auto" }}>
                  {!notifications?.length ? (
                    <div
                      style={{
                        padding: 20,
                        textAlign: "center",
                        color: "var(--text3)",
                        fontSize: 13,
                      }}
                    >
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: "12px 16px",
                          borderBottom: "1px solid var(--border)",
                          fontSize: 13,
                          color: n.read ? "var(--text3)" : "var(--text)",
                          background: n.read
                            ? "transparent"
                            : "rgba(108,99,255,0.05)",
                        }}
                      >
                        <div>{n.message}</div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--text3)",
                            marginTop: 3,
                          }}
                        >
                          {new Date(n.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile Hamburger */}
        <button
          onClick={() => setMenuOpen((m) => !m)}
          style={{
            background: "none",
            border: "none",
            color: "var(--text)",
            fontSize: "1.4rem",
            display: "none",
          }}
          className="hamburger"
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div
          style={{
            position: "absolute",
            top: "68px",
            left: 0,
            right: 0,
            background: "rgba(13,13,20,0.98)",
            backdropFilter: "blur(16px)",
            borderBottom: "1px solid var(--border)",
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <MobileLink to="/properties">🏘 Browse Properties</MobileLink>
          {user && <MobileLink to="/dashboard">⚡ Dashboard</MobileLink>}
          {user?.role === "admin" && (
            <MobileLink to="/admin">🛡 Admin Panel</MobileLink>
          )}
          {user && <MobileLink to="/profile">👤 Profile</MobileLink>}
          {user ? (
            <button
              onClick={logout}
              style={{
                ...mobileLinkStyle,
                color: "var(--red)",
                textAlign: "left",
              }}
            >
              🚪 Sign Out
            </button>
          ) : (
            <>
              <MobileLink to="/login">Log In</MobileLink>
              <MobileLink to="/register">Sign Up →</MobileLink>
            </>
          )}
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .hamburger { display: block !important; }
        }
      `}</style>
    </nav>
  );
}

function NavLink({ to, children, active }) {
  return (
    <Link
      to={to}
      style={{
        padding: "7px 14px",
        borderRadius: "var(--radius2)",
        fontSize: 14,
        fontWeight: 500,
        color: active ? "var(--primary2)" : "var(--text2)",
        background: active ? "rgba(108,99,255,0.12)" : "transparent",
        transition: "var(--transition)",
      }}
      onMouseEnter={(e) => {
        if (!active) e.target.style.color = "var(--text)";
      }}
      onMouseLeave={(e) => {
        if (!active) e.target.style.color = "var(--text2)";
      }}
    >
      {children}
    </Link>
  );
}

const mobileLinkStyle = {
  padding: "11px 14px",
  borderRadius: "var(--radius2)",
  fontSize: 15,
  color: "var(--text2)",
  background: "none",
  border: "none",
  cursor: "pointer",
  width: "100%",
};
function MobileLink({ to, children }) {
  return (
    <Link to={to} style={mobileLinkStyle}>
      {children}
    </Link>
  );
}
