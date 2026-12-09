import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';

import {
  adminLogin,
  adminLogout,
  getCurrentAdmin,
} from '../services/adminApi.js';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const clearAuth = useCallback(() => {
    setAdmin(null);
    setExpiresAt(null);
  }, []);

  // Verify the existing session
  const refreshSession = useCallback(
    async (signal) => {
      try {
        const response = await getCurrentAdmin(signal);

        if (signal?.aborted) return;

        setAdmin(response.admin);
        setExpiresAt(response.session.expires_at);
        setAuthError(null);

        return response.admin;
      } catch (error) {
        if (signal?.aborted) return;

        clearAuth();

        if (error.status === 401 || error.status === 403) {
          setAuthError(null);
          return null;
        }

        setAuthError(
          'Unable to verify your session. Please try again.'
        );

        return null;
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [clearAuth]
  );

  // Check session when the admin portal opens
  useEffect(() => {
    const controller = new AbortController();

    refreshSession(controller.signal);

    return () => controller.abort();
  }, [refreshSession]);

  // Clear frontend authentication when session expires
  useEffect(() => {
    if (!expiresAt) return;

    const remaining =
      new Date(expiresAt).getTime() - Date.now();

    if (remaining <= 0) {
      clearAuth();
      return;
    }

    const timer = setTimeout(() => {
      clearAuth();
    }, remaining);

    return () => clearTimeout(timer);
  }, [expiresAt, clearAuth]);

  // Admin login
  async function login(email, password) {
    const response = await adminLogin(email, password);

    setAdmin(response.admin);
    setExpiresAt(response.session.expires_at);
    setAuthError(null);

    return response.admin;
  }

  // Admin logout
  async function logout() {
    try {
      await adminLogout();

      clearAuth();
      setAuthError(null);
    } catch (error) {
      if (error.status === 401) {
        clearAuth();
        return;
      }

      throw error;
    }
  }

  function hasRole(...roles) {
    return Boolean(
      admin && roles.includes(admin.role)
    );
  }

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        expiresAt,
        loading,
        authError,
        isAuthenticated: Boolean(admin),
        login,
        logout,
        hasRole,
        refreshSession,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error(
      'useAdminAuth must be used inside AdminAuthProvider.'
    );
  }

  return context;
}