import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { login } from '../../services/api.js';
import './AuthPage.css';

function LoginPage() {
  // This navigation helper moves a verified visitor into the protected code flow or back to a safe site path.
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // This state stores the email, password, and session preference entered by the visitor.
  const [credentials, setCredentials] = useState({ email: '', password: '', rememberMe: false });
  // This state prevents repeated login requests while the server is checking credentials.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state displays a safe result message without revealing sensitive account details.
  const [message, setMessage] = useState('');
  function updateCredentials(event) { const { name, type, checked, value } = event.target; setCredentials((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value })); }
  async function signIn(event) { event.preventDefault(); setMessage(''); setIsSubmitting(true); try { const response = await login(credentials); if (response.requiresTwoFactor) { const returnUrl = searchParams.get('ReturnUrl')?.startsWith('/') ? searchParams.get('ReturnUrl') : '/'; navigate(`/Account/SendCode?challenge=${encodeURIComponent(response.challenge)}&ReturnUrl=${encodeURIComponent(returnUrl)}`); return; } setMessage(response.message); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }
  return <main className="auth-page"><Helmet><title>Log In | Las Casas Quezon City</title><meta name="description" content="Log in to your Las Casas Quezon City account." /><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="login-heading"><p className="eyebrow">Account access</p><h1 id="login-heading">Log in</h1><form onSubmit={signIn}><label>Email address<input name="email" type="email" value={credentials.email} onChange={updateCredentials} required autoComplete="email" /></label><label>Password<input name="password" type="password" value={credentials.password} onChange={updateCredentials} minLength="8" maxLength="128" required autoComplete="current-password" /></label><label className="checkbox-label"><input name="rememberMe" type="checkbox" checked={credentials.rememberMe} onChange={updateCredentials} /> Remember me for 30 days</label>{message && <p role="status" className="form-status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Logging in...' : 'Log in'}</button></form><p className="auth-links"><Link to="/Account/Register">Create an account</Link><Link to="/Account/ForgotPassword">Forgot your password?</Link></p></section>{/* TODO(verify against live site): confirm account eligibility, required email verification, lockout thresholds, and multi-factor authentication requirements before launch. */}</main>;
}

export default LoginPage;
