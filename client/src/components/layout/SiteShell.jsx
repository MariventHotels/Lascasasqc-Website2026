import Header from './Header.jsx';
import Footer from './Footer.jsx';

function SiteShell({ children }) {
  return (
    <div className="site-shell">
      <Header />
      <main id="main-content" tabIndex="-1">{children}</main>
      <Footer />
    </div>
  );
}

export default SiteShell;
