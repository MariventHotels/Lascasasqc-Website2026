import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

import {
  useAdminAuth,
} from '../context/AdminAuthContext.jsx';

import '../styles/adminLogin.css';

export default function AdminLoginPage() {
  const navigate = useNavigate();

  const {
    login,
    loading,
    isAuthenticated,
    authError,
  } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setError('');
    setSubmitting(true);

    try {
      await login(email.trim(), password);

      navigate('/admin/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(
        err.message || 'Unable to sign in.'
      );
    } finally {
      setPassword('');
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="lcqc-admin-loading">
        Verifying your session...
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to="/admin/dashboard"
        replace
      />
    );
  }

  return (
    <main className="lcqc-admin-login">

      <Helmet>
        <title>Admin Login | Las Casas Quezon City</title>
        <meta
          name="robots"
          content="noindex, nofollow"
        />
      </Helmet>

      <section className="lcqc-login-brand">
        <div className="lcqc-login-brand-frame">

          <div className="lcqc-login-brand-name">
            LAS CASAS
          </div>

          <div className="lcqc-login-brand-location">
            QUEZON CITY
          </div>

          <div className="lcqc-login-brand-divider" />

          <h1>Administration Portal</h1>

          <p>Dining & Reservation Management</p>

          <span className="lcqc-login-brand-notice">
            Authorized Personnel Only
          </span>

        </div>
      </section>

      <section className="lcqc-login-content">

        <div className="lcqc-login-form-container">

          <span className="lcqc-login-eyebrow">
            Staff Access
          </span>

          <h2>Welcome back.</h2>

          <p className="lcqc-login-description">
            Sign in to manage your reservations.
          </p>

          {(error || authError) && (
            <div
              className="lcqc-login-error"
              role="alert"
            >
              {error || authError}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <div className="lcqc-login-field">
              <label htmlFor="admin-email">
                Email address
              </label>

              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                placeholder="Enter your email address"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                maxLength={254}
                disabled={submitting}
                required
              />
            </div>

            <div className="lcqc-login-field">
              <label htmlFor="admin-password">
                Password
              </label>

              <div className="lcqc-password-wrapper">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  maxLength={1024}
                  disabled={submitting}
                  required
                />

                <button
                  type="button"
                  className="lcqc-password-toggle"
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  aria-pressed={showPassword}
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="lcqc-login-submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>

          </form>

          <footer className="lcqc-login-footer">
            Las Casas Quezon City
            <br />
            Internal Management System
          </footer>

        </div>

      </section>

    </main>
  );
}