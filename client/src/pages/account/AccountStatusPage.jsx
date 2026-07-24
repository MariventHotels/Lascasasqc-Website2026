import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import './AuthPage.css';

function AccountStatusPage({ type }) {
  const isLockout = type === 'lockout';
  const title = isLockout ? 'Account locked' : 'External login unsuccessful';
  const message = isLockout ? 'This account has been locked. Please try again later or contact support if you need help.' : 'We could not complete the external sign-in. Try logging in with your email and password instead.';
  return <main className="auth-page"><Helmet><title>{title} | Las Casas Quezon City</title><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="account-status-heading"><p className="eyebrow">Account access</p><h1 id="account-status-heading">{title}</h1><p>{message}</p><p className="auth-links"><Link to="/Account/Login">Back to login</Link><Link to="/Home/ContactUs">Contact support</Link></p></section></main>;
}

export default AccountStatusPage;
