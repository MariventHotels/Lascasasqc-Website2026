import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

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
  isMobile,
  onOpen,
  onToggle,
  onClose,
  onNavigate,
}) {
  const menuId = `nav-menu-${label.toLowerCase()}`;

  return (
    <div
      className="nav-dropdown"
      onMouseEnter={() => {
        if (!isMobile) onOpen(label);
      }}
      onMouseLeave={() => {
        if (!isMobile) onClose();
      }}
    >
      <button
        type="button"
        className="nav-dropdown-summary"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => onToggle(label)}
      >
        {label}
      </button>

      <div
        id={menuId}
        className="nav-dropdown-menu"
        hidden={!isOpen}
      >
        {links.map(({ label: linkLabel, to }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
          >
            {linkLabel}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

function Header() {
  const [openLabel, setOpenLabel] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia('(max-width: 1100px)').matches
  );

  const closeTimeout = useRef(null);
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const location = useLocation();

  function clearCloseTimeout() {
    if (closeTimeout.current) {
      clearTimeout(closeTimeout.current);
      closeTimeout.current = null;
    }
  }

  function closeAll() {
    clearCloseTimeout();
    setOpenLabel(null);
    setMobileOpen(false);
  }

  function openDropdown(label) {
    clearCloseTimeout();
    setOpenLabel(label);
  }

  function toggleDropdown(label) {
    clearCloseTimeout();
    setOpenLabel((current) =>
      current === label ? null : label
    );
  }

  function closeDropdown() {
    clearCloseTimeout();

    closeTimeout.current = setTimeout(() => {
      setOpenLabel(null);
    }, 200);
  }

  function toggleMobileMenu() {
    clearCloseTimeout();
    setOpenLabel(null);
    setMobileOpen((current) => !current);
  }

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1100px)');

    function handleResize(event) {
      setIsMobile(event.matches);
      closeAll();
    }

    media.addEventListener('change', handleResize);

    return () => {
      media.removeEventListener('change', handleResize);
      clearCloseTimeout();
    };
  }, []);

  useEffect(() => {
    closeAll();
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target)
      ) {
        closeAll();
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        closeAll();

        if (isMobile && mobileOpen) {
          menuButtonRef.current?.focus();
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobile, mobileOpen]);

  function renderDropdown({ label, links }) {
    return (
      <NavDropdown
        key={label}
        label={label}
        links={links}
        isOpen={openLabel === label}
        isMobile={isMobile}
        onOpen={openDropdown}
        onToggle={toggleDropdown}
        onClose={closeDropdown}
        onNavigate={closeAll}
      />
    );
  }

  return (
    <header className="site-header" ref={headerRef}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className="brand-bar">

        <button
          ref={menuButtonRef}
          type="button"
          className={`mobile-menu-toggle ${
            mobileOpen ? 'is-open' : ''
          }`}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          aria-controls="primary-navigation"
          onClick={toggleMobileMenu}
        >
          <span />
          <span />
          <span />
        </button>

        <Link
          className="brand"
          to="/"
          aria-label="Las Casas Quezon City home"
          onClick={closeAll}
        >
          <img
            src="/logo/juico-logo3.png"
            alt="Las Casas Quezon City"
            width="250"
            height="85"
          />
        </Link>

        <NavLink
          to="/reservations"
          className="mobile-reserve-btn"
          onClick={closeAll}
        >
          RESERVE NOW
        </NavLink>

      </div>

      <nav
        id="primary-navigation"
        className={`primary-nav ${
          mobileOpen ? 'mobile-is-open' : ''
        }`}
        aria-label="Primary navigation"
      >
        <NavLink to="/" end onClick={closeAll}>
          HOME
        </NavLink>

        {dropdowns.slice(0, 2).map(renderDropdown)}

        <NavLink
          to="/Home/Activities"
          onClick={closeAll}
        >
          ACTIVITIES &amp; ENTERTAINMENT
        </NavLink>

        <NavLink
          to="/Home/Meetings"
          onClick={closeAll}
        >
          MEETINGS &amp; CONFERENCES
        </NavLink>

        {dropdowns.slice(2).map(renderDropdown)}

        <NavLink
          to="/reservations"
          className="nav-reserve-btn"
          onClick={closeAll}
        >
          RESERVE NOW
        </NavLink>

      </nav>
    </header>
  );
}

export default Header;