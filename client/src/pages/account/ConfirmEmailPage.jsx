import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';
import { confirmEmail } from '../../services/api.js';
import './AuthPage.css';

function ConfirmEmailPage() {
  // This reads the one-time email confirmation token from the link sent during registration.
  const [searchParams] = useSearchParams();
  // This state prevents an email confirmation link from being submitted repeatedly.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state displays the safe confirmation status supplied by the server.
  const [message, setMessage] = useState('');
  const token = searchParams.get('token') ?? '';
  async function verifyEmail() { setMessage(''); setIsSubmitting(true); try { const response = await confirmEmail(token); setMessage(response.message); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }
  return <main className="auth-page"><Helmet><title>Confirm Email | Las Casas Quezon City</title><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="confirm-heading"><p className="eyebrow">Account confirmation</p><h1 id="confirm-heading">Confirm your email</h1>{!token ? <p className="form-status">This confirmation link is incomplete. Register again or contact support.</p> : <><p>Confirm your email address to activate account access.</p><button type="button" onClick={verifyEmail} disabled={isSubmitting}>{isSubmitting ? 'Confirming email...' : 'Confirm email'}</button></>}{message && <p className="form-status" role="status">{message}</p>}<p className="auth-links"><Link to="/Account/Login">Back to login</Link></p></section></main>;
}

export default ConfirmEmailPage;
