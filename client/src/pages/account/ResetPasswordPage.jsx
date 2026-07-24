import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../services/api.js';
import './AuthPage.css';

function ResetPasswordPage() {
  // This reads the one-time reset token from the link sent to the visitor's email address.
  const [searchParams] = useSearchParams();
  // This state holds the new password and confirmation until both match.
  const [details, setDetails] = useState({ password: '', confirmPassword: '' });
  // This state prevents a reset link from being submitted more than once at a time.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state displays the safe completion or error message returned by the reset flow.
  const [message, setMessage] = useState('');
  const token = searchParams.get('token') ?? '';
  function updateDetails(event) { const { name, value } = event.target; setDetails((current) => ({ ...current, [name]: value })); }
  async function updatePassword(event) { event.preventDefault(); setMessage(''); if (details.password !== details.confirmPassword) { setMessage('The password confirmation does not match.'); return; } setIsSubmitting(true); try { const response = await resetPassword({ token, password: details.password }); setMessage(response.message); setDetails({ password: '', confirmPassword: '' }); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }
  return <main className="auth-page"><Helmet><title>Reset Password | Las Casas Quezon City</title><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="reset-heading"><p className="eyebrow">Account recovery</p><h1 id="reset-heading">Reset password</h1>{!token ? <p className="form-status">This reset link is incomplete. Request a new password reset link.</p> : <form onSubmit={updatePassword}><label>New password<input name="password" type="password" value={details.password} onChange={updateDetails} minLength="12" maxLength="128" required autoComplete="new-password" /><small>Use at least 12 characters.</small></label><label>Confirm new password<input name="confirmPassword" type="password" value={details.confirmPassword} onChange={updateDetails} minLength="12" maxLength="128" required autoComplete="new-password" /></label>{message && <p className="form-status" role="status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Resetting password...' : 'Reset password'}</button></form>}<p className="auth-links"><Link to="/Account/ForgotPassword">Request a new reset link</Link><Link to="/Account/Login">Back to login</Link></p></section></main>;
}

export default ResetPasswordPage;
