import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { verifyVerificationCode } from '../../services/api.js';
import './AuthPage.css';

function safeReturnUrl(value) { return value?.startsWith('/') && !value.startsWith('//') ? value : '/'; }

function VerifyCodePage() {
  // These query values identify the short-lived server challenge and the safe page to visit after sign-in.
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const challenge = searchParams.get('challenge') ?? '';
  const returnUrl = safeReturnUrl(searchParams.get('ReturnUrl'));
  // This state stores the code and browser preference without retaining either beyond this page session.
  const [details, setDetails] = useState({ code: '', rememberBrowser: false });
  // This state prevents a duplicate verification request while the first is pending.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state shows a generic validation outcome without exposing account information.
  const [message, setMessage] = useState('');
  function updateDetails(event) { const { name, type, checked, value } = event.target; setDetails((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value })); }
  async function verifyCode(event) { event.preventDefault(); setMessage(''); setIsSubmitting(true); try { await verifyVerificationCode({ challenge, ...details }); navigate(returnUrl, { replace: true }); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }
  if (!/^[a-f0-9]{64}$/i.test(challenge)) return <main className="auth-page"><section aria-labelledby="verify-code-heading"><h1 id="verify-code-heading">Sign-in request expired</h1><p>Please log in again to request a new verification code.</p><p className="auth-links"><Link to="/Account/Login">Back to login</Link></p></section></main>;
  return <main className="auth-page"><Helmet><title>Verify Sign-in Code | Las Casas QC</title><meta name="description" content="Enter your Las Casas Quezon City sign-in verification code." /><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="verify-code-heading"><p className="eyebrow">Two-step sign-in</p><h1 id="verify-code-heading">Enter verification code</h1><p>We sent a six-digit code to your email address.</p><form onSubmit={verifyCode}><label>Verification code<input name="code" value={details.code} onChange={updateDetails} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength="6" maxLength="6" required /></label><label className="checkbox-label"><input name="rememberBrowser" type="checkbox" checked={details.rememberBrowser} onChange={updateDetails} /> Trust this browser for 30 days</label>{message && <p role="alert" className="form-status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Verifying...' : 'Verify and sign in'}</button></form><p className="auth-links"><Link to={`/Account/SendCode?challenge=${encodeURIComponent(challenge)}&ReturnUrl=${encodeURIComponent(returnUrl)}`}>Send another code</Link><Link to="/Account/Login">Cancel</Link></p></section></main>;
}

export default VerifyCodePage;
