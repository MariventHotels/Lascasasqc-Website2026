import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import { AdminAuthProvider, useAdminAuth } from "./context/AdminAuthContext.jsx";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";
import AdminLoginPage from "./pages/AdminLoginPage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
import AdminWebsiteInquiriesPage from "./pages/AdminWebsiteInquiriesPage.jsx";
import AdminVenuesPage from "./pages/AdminVenuesPage.jsx";
import AdminSettingsPage from "./pages/AdminSettingsPage.jsx";
import AdminSchedulingPage from "./pages/AdminSchedulingPage.jsx";
import AdminReservationsPage from "./pages/AdminReservationsPage.jsx";
import AdminExperiencesPage from "./pages/AdminExperiencesPage";

function ComingSoon({ title }) {
  return (
    <section className="lcqc-dashboard-panel">
      <h2>{title}</h2>
      <p>This module is currently under development.</p>
    </section>
  );
}

function AdminAccessLayout() {
  const { admin } = useAdminAuth();
  const location = useLocation();

  const pathname = location.pathname
    .replace(/\/+$/, "")
    .toLowerCase();

  if (
    admin?.role === "inquiry_staff" &&
    pathname !== "/admin/website-inquiries"
  ) {
    return <Navigate to="/admin/website-inquiries" replace />;
  }

  return <AdminLayout />;
}

export default function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AdminAccessLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />

            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="website-inquiries" element={<AdminWebsiteInquiriesPage />} />

            <Route path="reservations" element={<AdminReservationsPage />} />

            <Route
              element={
                <ProtectedRoute allowedRoles={["super_admin", "admin"]} />
              }
            >
              <Route
                path="payments"
                element={<ComingSoon title="Payments" />}
              />

              <Route path="venues" element={<AdminVenuesPage />} />

              <Route path="experiences" element={<AdminExperiencesPage />} />

              <Route
                path="time-slots"
                element={<AdminSchedulingPage type="time-slots" />}
              />

              <Route
                path="blocked-dates"
                element={<AdminSchedulingPage type="blocked-dates" />}
              />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["super_admin"]} />}>
              <Route
                path="accounts"
                element={<ComingSoon title="Admin Accounts" />}
              />

              <Route
                path="activity-logs"
                element={<ComingSoon title="Activity Logs" />}
              />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminAuthProvider>
  );
}
