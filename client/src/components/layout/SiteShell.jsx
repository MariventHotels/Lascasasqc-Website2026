import { useLcqcMotion } from "../../hooks/useLcqcMotion.js";
import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

import Header from './Header.jsx';
import Footer from './Footer.jsx';

function SiteShell({ children }) {
  const { pathname, search, hash } = useLocation();
  useLcqcMotion(pathname, search);

  // LCQC route scroll reset
  useLayoutEffect(() => {
    if (hash) return;

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant"
    });
  }, [pathname, hash]);
  return (
    <div className="site-shell">
      <Header />
      <main id="main-content" tabIndex="-1">{children}</main>
      <Footer />
    </div>
  );
}

export default SiteShell;
