import "../../styles/lcqcVisualRefresh.css";
import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const dropdowns = [
  {
    label: "DINING",
    links: [
      { label: "RESTAURANT DINING", to: "/Home/RestaurantDining" },
      { label: "PRIVATE DINING", to: "/Home/PrivateDining" },
    ],
  },
  {
    label: "EVENTS",
    links: [
      { label: "CORPORATE EVENTS", to: "/Home/Meetings?type=corporate" },
      { label: "SOCIAL EVENTS", to: "/Home/SocialEvents" },
      { label: "GOVERNMENT EVENTS", to: "/Home/Meetings?type=government" },
      { label: "PHOTOSHOOTS", to: "/Home/Experiences?type=photoshoots" },
    ],
  },
  {
    label: "WEDDINGS",
    links: [
      { label: "PRENUP", to: "/Home/Experiences?type=prenup" },
      { label: "CIVIL WEDDINGS", to: "/Home/Weddings?type=civil" },
      { label: "WEDDING PACKAGES", to: "/Home/Weddings" },
    ],
  },
  {
    label: "MORE",
    links: [
      { label: "HERITAGE EXPERIENCES", to: "/Home/Experiences" },
      { label: "BOUTIQUE SUITE", to: "/Home/BoutiqueSuites" },
      { label: "OUR STORY", to: "/Home/OurStory" },
      { label: "PRESS", to: "/Home/News" },
      { label: "CONTACT US", to: "/Home/ContactUs" },
    ],
  },
];

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openLabel, setOpenLabel] = useState(null);
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  const isHome = ["/", "/home/index"].includes(
    location.pathname.toLowerCase()
  );

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 32);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateScroll);
    };
  }, [location.pathname]);

  function closeMenu() {
    setMobileOpen(false);
    setOpenLabel(null);
  }

  useEffect(() => {
    closeMenu();
  }, [location.pathname]);

  useEffect(() => {
    function handleOutside(event) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target)
      ) {
        closeMenu();
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        closeMenu();

        if (window.matchMedia("(max-width: 1200px)").matches) {
          menuButtonRef.current?.focus();
        }
      }
    }

    const desktop = window.matchMedia("(min-width: 1201px)");

    function handleResize(event) {
      if (event.matches) closeMenu();
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    desktop.addEventListener("change", handleResize);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
      desktop.removeEventListener("change", handleResize);
    };
  }, []);

  function renderDropdown({ label, links }) {
    const isOpen = openLabel === label;
    const menuId = `nav-${label.toLowerCase()}`;

    return (
      <div
        className="nav-dropdown"
        key={label}
        onMouseEnter={() => {
          if (
            window.matchMedia(
              "(min-width: 1201px) and (hover: hover)"
            ).matches
          ) {
            setOpenLabel(label);
          }
        }}
        onMouseLeave={() => {
          if (
            window.matchMedia(
              "(min-width: 1201px) and (hover: hover)"
            ).matches
          ) {
            setOpenLabel((current) =>
              current === label ? null : current
            );
          }
        }}
      >
        <button
          type="button"
          className="nav-dropdown-summary"
          aria-expanded={isOpen}
          aria-controls={menuId}
          onClick={() =>
            setOpenLabel((current) =>
              current === label ? null : label
            )
          }
        >
          {label}
        </button>

        <div
          id={menuId}
          className="nav-dropdown-menu"
          hidden={!isOpen}
        >
          {links.map(({ label: linkLabel, to }) => {
            const active =
              `${location.pathname}${location.search}`.toLowerCase() ===
              to.toLowerCase();

            return (
              <Link
                key={to}
                to={to}
                className={active ? "active" : undefined}
                aria-current={active ? "page" : undefined}
                onClick={closeMenu}
              >
                {linkLabel}
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <header className={`site-header lcqc-responsive-header lcqc-visual-header ${isHome ? "is-home" : ""} ${scrolled ? "is-scrolled" : ""} ${mobileOpen ? "is-menu-open" : ""}`} ref={headerRef}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className="brand-bar">
        <Link
          className="brand"
          to="/"
          aria-label="Las Casas Quezon City home"
          onClick={closeMenu}
        >
          <img
            src="/logo/juico-logo3.png"
            alt="Las Casas Quezon City"
            width="250"
            height="85"
          />
        </Link>

        <button
          ref={menuButtonRef}
          className={`lcqc-menu-toggle ${mobileOpen ? "is-open" : ""}`}
          type="button"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          aria-controls="lcqc-primary-navigation"
          onClick={() => {
            setMobileOpen((current) => !current);
            setOpenLabel(null);
          }}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <nav
        id="lcqc-primary-navigation"
        className={`primary-nav ${mobileOpen ? "is-mobile-open" : ""}`}
        aria-label="Primary navigation"
      >
        <NavLink to="/" onClick={closeMenu}>
          HOME
        </NavLink>

        {dropdowns.slice(0, 3).map(renderDropdown)}

        <NavLink to="/Home/Activities" onClick={closeMenu}>
          ACTIVITIES &amp; ENTERTAINMENT
        </NavLink>

        <NavLink to="/Home/Meetings" onClick={closeMenu}>
          MEETINGS &amp; CONFERENCES
        </NavLink>

        {dropdowns.slice(3).map(renderDropdown)}

        {import.meta.env.VITE_RESERVATIONS_ENABLED === "true" && (
          <NavLink
            to="/reservations"
            className="nav-reserve-btn"
            onClick={closeMenu}
          >
            RESERVE NOW
          </NavLink>
        )}
      </nav>
    </header>
  );
}

export default Header;
