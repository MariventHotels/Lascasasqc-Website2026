import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { register } from '../../services/api.js';
import './AuthPage.css';

function RegisterPage() {
  // This state holds new account credentials until they pass client and server validation.
  const [details, setDetails] = useState({ email: '', password: '', confirmPassword: '' });
  // This state prevents duplicate account-creation requests while the server is responding.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state gives the visitor direct feedback about registration success or validation issues.
  const [message, setMessage] = useState('');
  function updateDetails(event) { const { name, value } = event.target; setDetails((current) => ({ ...current, [name]: value })); }
  async function createAccount(event) { event.preventDefault(); setMessage(''); if (details.password !== details.confirmPassword) { setMessage('The password confirmation does not match.'); return; } setIsSubmitting(true); try { const response = await register(details); setMessage(response.message); setDetails({ email: '', password: '', confirmPassword: '' }); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }
  return <main className="auth-page"><Helmet><title>Create Account | Las Casas Quezon City</title><meta name="description" content="Create a Las Casas Quezon City account." /><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="register-heading"><p className="eyebrow">Account access</p><h1 id="register-heading">Create account</h1><form onSubmit={createAccount}><label>Email address<input name="email" type="email" value={details.email} onChange={updateDetails} required autoComplete="email" /></label><label>Password<input name="password" type="password" value={details.password} onChange={updateDetails} minLength="12" maxLength="128" required autoComplete="new-password" /><small>Use at least 12 characters.</small></label><label>Confirm password<input name="confirmPassword" type="password" value={details.confirmPassword} onChange={updateDetails} minLength="12" maxLength="128" required autoComplete="new-password" /></label>{message && <p role="status" className="form-status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Creating account...' : 'Create account'}</button></form><p className="auth-links"><Link to="/Account/Login">Already have an account? Log in</Link></p></section>{/* TODO(verify against live site): add a verified transactional-email provider and require email confirmation before granting account access. */}</main>;
}

export default RegisterPage;
