import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../../services/api.js';
import './AuthPage.css';

function ForgotPasswordPage() {
  // This state stores the email address to which password reset instructions may be sent.
  const [email, setEmail] = useState('');
  // This state prevents duplicate reset-email requests while the server processes the first one.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state gives the visitor a generic, privacy-preserving request result.
  const [message, setMessage] = useState('');
  async function requestReset(event) { event.preventDefault(); setMessage(''); setIsSubmitting(true); try { const response = await requestPasswordReset(email); setMessage(response.message); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }
  return <main className="auth-page"><Helmet><title>Forgot Password | Las Casas Quezon City</title><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="forgot-heading"><p className="eyebrow">Account recovery</p><h1 id="forgot-heading">Forgot password?</h1><p>Enter your email address and we will send password reset instructions if an account exists.</p><form onSubmit={requestReset}><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>{message && <p className="form-status" role="status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending instructions...' : 'Send reset instructions'}</button></form><p className="auth-links"><Link to="/Account/Login">Back to login</Link></p></section></main>;
}

export default ForgotPasswordPage;
