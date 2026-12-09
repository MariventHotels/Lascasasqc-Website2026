import {
  Navigate,
  Outlet,
} from 'react-router-dom';

import {
  useAdminAuth,
} from '../context/AdminAuthContext.jsx';

export default function ProtectedRoute({
  allowedRoles,
}) {
  const {
    admin,
    loading,
    authError,
    isAuthenticated,
    refreshSession,
  } = useAdminAuth();

  if (loading) {
    return (
      <div className="lcqc-admin-loading">
        <p>Verifying your session...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="lcqc-admin-loading">
        <p>{authError}</p>

        <button onClick={() => refreshSession()}>
          Try again
        </button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/admin/login"
        replace
      />
    );
  }

  if (
    allowedRoles?.length &&
    !allowedRoles.includes(admin.role)
  ) {
    return (
      <div className="lcqc-admin-access-denied">
        <h2>Access denied</h2>

        <p>
          You do not have permission to access this page.
        </p>
      </div>
    );
  }

  return <Outlet />;
}