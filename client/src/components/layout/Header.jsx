import { useState, useRef, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';

const dropdowns = [
  {
    label: 'DINING',
    links: [
      { label: 'RESTAURANT DINING', to: '/Home/RestaurantDining' },
      { label: 'PRIVATE DINING', to: '/Home/PrivateDining' },
    ],
  },
  {
    label: 'EXPERIENCES',
    links: [
      { label: 'WEDDINGS', to: '/Home/Weddings' },
      { label: 'SOCIAL EVENTS', to: '/Home/SocialEvents' },
      { label: 'HERITAGE EXPERIENCES', to: '/Home/Experiences' },
    ],
  },
  {
    label: 'MORE',
    links: [
      { label: 'BOUTIQUE SUITE', to: '/Home/BoutiqueSuites' },
      { label: 'OUR STORY', to: '/Home/OurStory' },
      { label: 'PRESS', to: '/Home/News' },
      { label: 'CONTACT US', to: '/Home/ContactUs' },
    ],
  },
];

    function NavDropdown({
      label,
      links,
      isOpen,
      onToggle,
      onClose,
    }) {
  return (
    <div
      className="nav-dropdown"
      onMouseEnter={() => onToggle(label)}
      onMouseLeave={onClose}
    >
      <button
        type="button"
        className="nav-dropdown-summary"
        aria-expanded={isOpen}
      >
        {label}
      </button>
      {isOpen && (
        <div className="nav-dropdown-menu">
          {links.map(({ label: linkLabel, to }) => (
            <NavLink key={to} to={to} onClick={onClose}>
              {linkLabel}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function Header() {
  const [openLabel, setOpenLabel] = useState(null);
  const closeTimeout = useRef(null);  
  const navRef = useRef(null);

  // Close any open dropdown when clicking outside the nav
  useEffect(() => {
    function handleClickOutside(e) {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenLabel(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function openDropdown(label) {
  if (closeTimeout.current) {
    clearTimeout(closeTimeout.current);
  }

  setOpenLabel(label);
}

function closeDropdown() {
  closeTimeout.current = setTimeout(() => {
    setOpenLabel(null);
  }, 200);
}

  return (
    <header className="site-header">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="brand-bar">
        <Link className="brand" to="/" aria-label="Las Casas Quezon City home">
          <img
            src="/logo/juico-logo3.png"
            alt="Las Casas Quezon City"
            width="250"
            height="85"
          />
        </Link>
      </div>
      <nav className="primary-nav" aria-label="Primary navigation" ref={navRef}>
        <NavLink to="/">HOME</NavLink>

        {dropdowns.slice(0, 2).map(({ label, links }) => (
          <NavDropdown
            key={label}
            label={label}
            links={links}
            isOpen={openLabel === label}
            onToggle={() => openDropdown(label)}
            onClose={closeDropdown}
          />
        ))}

        <NavLink to="/Home/Activities">ACTIVITIES &amp; ENTERTAINMENT</NavLink>
        <NavLink to="/Home/Meetings">MEETINGS &amp; CONFERENCES</NavLink>

        {dropdowns.slice(2).map(({ label, links }) => (
          <NavDropdown
            key={label}
            label={label}
            links={links}
            isOpen={openLabel === label}
            onToggle={() => openDropdown(label)}
            onClose={closeDropdown}
          />
        ))}
      </nav>
    </header>
  );
}

export default Header;