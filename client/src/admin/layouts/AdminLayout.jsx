import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { Helmet } from "react-helmet-async";

import { useAdminAuth } from "../context/AdminAuthContext.jsx";

import "../styles/adminDashboard.css";

const allRoles = ["super_admin", "admin", "staff"];
const managementRoles = ["super_admin", "admin"];

const navigation = [
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    roles: allRoles,
  },
  {
    label: "Website Inquiries",
    path: "/admin/website-inquiries",
    roles: [...allRoles, "inquiry_staff"],
  },
  {
    label: "Reservations",
    path: "/admin/reservations",
    roles: allRoles,
  },
  {
    label: "Payments",
    path: "/admin/payments",
    roles: managementRoles,
  },
  {
    label: "Dining Venues",
    path: "/admin/venues",
    roles: managementRoles,
  },
  {
    label: "Dining & Experiences",
    path: "/admin/experiences",
    roles: managementRoles,
  },
  {
    label: "Time Slots",
    path: "/admin/time-slots",
    roles: managementRoles,
  },
  {
    label: "Blocked Dates",
    path: "/admin/blocked-dates",
    roles: managementRoles,
  },
  {
    label: "Booking Settings",
    path: "/admin/settings",
    roles: managementRoles,
  },
  {
    label: "Admin Accounts",
    path: "/admin/accounts",
    roles: ["super_admin"],
  },
  {
    label: "Activity Logs",
    path: "/admin/activity-logs",
    roles: ["super_admin"],
  },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  const { admin, logout } = useAdminAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const roleLabel = {
    super_admin: "Super Admin",
    admin: "Administrator",
    staff: "Staff",
    inquiry_staff: "Inquiry Staff",
  }[admin.role];

  async function handleLogout() {
    if (signingOut) return;

    setSigningOut(true);
    setError("");

    try {
      await logout();

      navigate("/admin/login", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Unable to sign out.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="lcqc-admin-shell">
      <Helmet>
        <title>Administration | Las Casas Quezon City</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <aside className={`lcqc-admin-sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="lcqc-sidebar-brand">
          <span>LAS CASAS</span>
          <small>QUEZON CITY</small>
        </div>

        <div className="lcqc-sidebar-label">Management</div>

        <nav aria-label="Admin navigation">
          {navigation
            .filter((item) => item.roles.includes(admin.role))
            .map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `lcqc-sidebar-link ${isActive ? "is-active" : ""}`
                }
              >
                {item.label}
              </NavLink>
            ))}
        </nav>

        <div className="lcqc-sidebar-account">
          <strong>{admin.full_name}</strong>
          <small>{roleLabel}</small>

          <button type="button" onClick={handleLogout} disabled={signingOut}>
            {signingOut ? "Signing out..." : "Sign out"}
          </button>

          {error && <p role="alert">{error}</p>}
        </div>
      </aside>

      <div className="lcqc-admin-workspace">
        <header className="lcqc-admin-header">
          <button
            type="button"
            className="lcqc-admin-menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
          >
            Menu
          </button>

          <span>Administration Portal</span>

          <strong>{roleLabel}</strong>
        </header>

        <main className="lcqc-admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
