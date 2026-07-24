import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import './AuthPage.css';

function ExternalLoginConfirmationPage() {
  return <main className="auth-page"><Helmet><title>External Login | Las Casas Quezon City</title><meta name="robots" content="noindex" /></Helmet><section aria-labelledby="external-login-heading"><p className="eyebrow">Account access</p><h1 id="external-login-heading">External login is not configured</h1><p>Sign in with your Las Casas Quezon City email and password. External sign-in providers can be enabled once their approved credentials and callback URLs are available.</p><p className="auth-links"><Link to="/Account/Login">Go to login</Link><Link to="/Home/ContactUs">Contact support</Link></p></section>{/* TODO(verify against live site): select an approved OAuth provider, create client credentials, configure callback URLs, and complete the external account-linking flow. */}</main>;
}

export default ExternalLoginConfirmationPage;
