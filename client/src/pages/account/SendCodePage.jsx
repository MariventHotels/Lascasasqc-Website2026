import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { sendVerificationCode } from '../../services/api.js';
import './AuthPage.css';

function safeReturnUrl(value) { return value?.startsWith('/') && !value.startsWith('//') ? value : '/'; }

function SendCodePage() {
  // These query values carry the short-lived, opaque login challenge between the legacy MVC-compatible pages.
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const challenge = searchParams.get('challenge') ?? '';
  const returnUrl = safeReturnUrl(searchParams.get('ReturnUrl'));
  // This state tracks the one supported delivery provider, email, as in the reconstructed identity flow.
  const [provider, setProvider] = useState('email');
  // This state prevents duplicate emails while the delivery request is processing.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state gives the visitor a clear, safe delivery or error result.
  const [message, setMessage] = useState('');
  async function requestCode(event) { event.preventDefault(); setMessage(''); setIsSubmitting(true); try { const response = await sendVerificationCode({ challenge, provider }); setMessage(response.message); navigate(`/Account/VerifyCode?challenge=${encodeURIComponent(challenge)}&ReturnUrl=${encodeURIComponent(returnUrl)}`, { replace: true }); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }
  if (!/^[a-f0-9]{64}$/i.test(challenge)) return <main className="auth-page"><section aria-labelledby="send-code-heading"><h1 id="send-code-heading">Sign-in request expired</h1><p>Please log in again to request a verification code.</p><p className="auth-links"><Link to="/Account/Login">Back to login</Link></p></section></main>;
  return <main className="auth-page"><Helmet><title>Send Verification Code | Las Casas QC</title><meta name="description" content="Choose how to receive a Las Casas Quezon City sign-in verification code." /><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="send-code-heading"><p className="eyebrow">Two-step sign-in</p><h1 id="send-code-heading">Send verification code</h1><p>Choose where we should send your code.</p><form onSubmit={requestCode}><label>Verification method<select value={provider} onChange={(event) => setProvider(event.target.value)}><option value="email">Email</option></select></label>{message && <p role="status" className="form-status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending code...' : 'Send code'}</button></form><p className="auth-links"><Link to="/Account/Login">Cancel and return to login</Link></p></section></main>;
}

export default SendCodePage;
