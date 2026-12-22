import HeritageCoverflow from "../../components/ui/HeritageCoverflow.jsx";
import { promotions } from "../../data/lcqcPromotions.js";
import { Link as PopupRouterLink } from "react-router-dom";
// import { Helmet } from 'react-helmet-async';
// import { Link } from 'react-router-dom';
// import './styles/HomePage.css';

// const heroImages = [
//   '/Landing/Las Casas QC Photos-120.jpg',
//   '/Landing/Las Casas QC Photos-176.jpg',
//   '/Landing/Las Casas QC Photos-60.jpg',
//   '/Landing/Las Casas QC Photos-8.jpg',
//   '/Landing/Las Casas QC Photos-70.jpg',
// ];

// const services = [
//   { title: 'Weddings', image: '/homepage/services/daytour.jpg', to: '/Home/Weddings' },
//   { title: 'Social Events', image: '/homepage/services/social events.jpg', to: '/Home/SocialEvents' },
//   { title: 'Restaurant Dining', image: '/homepage/services/Restaurant Dining.jpg', to: '/Home/RestaurantDining' },
//   { title: 'Private Dining', image: '/homepage/services/Private Dining.jpg', to: '/Home/PrivateDining' },
//   { title: 'Boutique Suites', image: '/homepage/services/Suite.jpg', to: '/Home/BoutiqueSuites' },
//   { title: 'Photoshoots', image: '/homepage/services/Photoshoot.jpg', to: '/Home/Experiences' },
//   { title: 'Tours', image: '/homepage/services/TourandDine.jpg', to: '/Home/Experiences' },
//   { title: 'Activities & Entertainment', image: '/homepage/services/events.jpg', to: '/Home/Activities' },
// ];
// const diningHighlights = [
//   { title: 'Kusina ni Nanay Maria', image: '/dining/1.jpg' },
//   { title: 'Muni-Muni Bar & Cafe', image: '/dining/Munimuni/cocktails.jpg' },
// ];

// function HomePage() {
//   return <article className="home-page"><Helmet><title>Las Casas Quezon City</title><meta name="description" content="Discover heritage-inspired dining, celebrations, private events, and experiences at Las Casas Quezon City." /><meta property="og:title" content="Las Casas Quezon City" /><meta property="og:description" content="Heritage-inspired dining, celebrations, and experiences in Quezon City." /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary_large_image" /></Helmet><section className="home-hero" aria-label="Discover Las Casas Quezon City"><div className="home-hero-images">{heroImages.map((image, index) => <img key={image} src={image} alt="Las Casas Quezon City" width="1600" height="1000" fetchPriority={index === 0 ? 'high' : undefined} />)}</div><div className="home-hero-content"><img src="/logo/Logo LCQC brown.png" alt="Las Casas Quezon City" width="370" height="155" /><h1 id="home-heading">Heritage in the Heart of Metro</h1><p>Celebrate, dine, and create lasting memories in Quezon City.</p><Link to="/Home/ContactUs">Plan your visit</Link></div></section><section className="home-intro" aria-labelledby="discover-heading"><p className="eyebrow">Las Casas Quezon City</p><h2 id="discover-heading">A place for stories worth sharing</h2><p>Discover a distinctive setting for meaningful celebrations, memorable meals, and heritage-inspired experiences.</p></section><section className="service-grid" aria-label="Explore Las Casas Quezon City">{services.map((service) => <Link className="service-card" to={service.to} key={service.title}><img src={service.image} alt="" width="900" height="650" loading="lazy" /><span>{service.title}</span></Link>)}</section><section className="home-wedding-feature"><img src="/homepage/wedding/1.jpg" alt="Wedding celebration at Las Casas Quezon City" width="1200" height="800" loading="lazy" /><div><p className="eyebrow">Elegant destinations</p><h2>Weddings</h2><p>Celebrate your love story in a setting with character, warmth, and enduring charm.</p><Link to="/Home/Weddings">Explore wedding packages</Link></div></section><section className="home-dining" aria-labelledby="dining-heading"><header><p className="eyebrow">Gather around the table</p><h2 id="dining-heading">Dining experiences</h2></header><div className="dining-highlight-grid">{diningHighlights.map((highlight) => <Link to="/Home/RestaurantDining" key={highlight.title}><img src={highlight.image} alt={highlight.title} width="900" height="650" loading="lazy" /><span>{highlight.title}</span></Link>)}</div></section><section className="home-cta"><p className="eyebrow">Make it memorable</p><h2>Begin your Las Casas story</h2><Link to="/Home/ContactUs">Contact the team</Link></section>{/* TODO(verify against live site): confirm the active homepage promotion, carousel timing, Instagram integrations, and current service imagery before launch. */}</article>;
// }

// export default HomePage;

import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import "./styles/HomePage.css";


const services = [
  {
    title: "Weddings",
    image: "/homepage/services/daytour.jpg",
    to: "/Home/Weddings",
  },
  {
    title: "Social Events",
    image: "/homepage/services/social events.jpg",
    to: "/Home/SocialEvents",
  },
  {
    title: "Restaurant Dining",
    image: "/homepage/services/Restaurant Dining.jpg",
    to: "/Home/RestaurantDining",
  },
  {
    title: "Private Dining",
    image: "/homepage/services/Private Dining.jpg",
    to: "/Home/PrivateDining",
  },
  {
    title: "Boutique Suites",
    image: "/homepage/services/Suite.jpg",
    to: "/Home/BoutiqueSuites",
  },
  {
    title: "Photoshoots",
    image: "/homepage/services/Photoshoot.jpg",
    to: "/Home/Experiences",
  },
  {
    title: "Tours",
    image: "/homepage/services/TourandDine.jpg",
    to: "/Home/Experiences",
  },
  {
    title: "Activities & Entertainment",
    image: "/homepage/services/events.jpg",
    to: "/Home/Activities",
  },
];

const diningHighlights = [
  {
    title: "Kusina ni Nanay Maria",
    image: "/dining/1.jpg",
  },
  {
    title: "Muni-Muni Bar & Cafe",
    image: "/dining/Munimuni/cocktails.jpg",
  },
];



function PromoCarousel() {
  const trackRef = useRef(null);
  const [active, setActive] = useState(0);
  const [lastIndex, setLastIndex] = useState(0);

  function getMetrics() {
    const track = trackRef.current;

    if (!track || !track.children.length) return null;

    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = track.children[0].getBoundingClientRect().width + gap;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const last = Math.ceil(Math.max(0, maxScroll - 1) / step);

    return { track, step, maxScroll, last };
  }

  function updatePosition() {
    const metrics = getMetrics();

    if (!metrics) return;

    const { track, step, maxScroll, last } = metrics;

    setLastIndex(last);

    setActive(
      track.scrollLeft >= maxScroll - 2
        ? last
        : Math.min(last, Math.round(track.scrollLeft / step))
    );
  }

  function goTo(index) {
    const metrics = getMetrics();

    if (!metrics) return;

    const { track, step, maxScroll, last } = metrics;
    const target = Math.max(0, Math.min(index, last));

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    track.scrollTo({
      left: Math.min(target * step, maxScroll),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  useEffect(() => {
    const track = trackRef.current;

    if (!track) return;

    const observer = new ResizeObserver(updatePosition);

    observer.observe(track);
    updatePosition();

    return () => observer.disconnect();
  }, []);

  // LCQC PROMO AUTOPLAY
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const [allowAutoMotion, setAllowAutoMotion] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllowAutoMotion(!motion.matches);

    update();
    motion.addEventListener("change", update);

    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const region = track?.closest(".promo-carousel");

    if (!track || !region || autoplayPaused || !allowAutoMotion) return;

    let visible = !("IntersectionObserver" in window);
    let lastActivity = performance.now();

    const markActivity = () => {
      lastActivity = performance.now();
    };

    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
          markActivity();
        }, { threshold: 0.15 })
      : null;

    observer?.observe(track);

    track.addEventListener("scroll", markActivity, { passive: true });
    region.addEventListener("pointerdown", markActivity, { passive: true });
    region.addEventListener("keydown", markActivity);
    document.addEventListener("visibilitychange", markActivity);

    const timer = window.setInterval(() => {
      const isHovered =
        window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
        region.matches(":hover");

      const keyboardFocus = region.querySelector(":focus-visible");

      if (!visible || document.hidden || isHovered || keyboardFocus) {
        markActivity();
        return;
      }

      if (performance.now() - lastActivity < 5000) return;

      const metrics = getMetrics();

      if (!metrics || metrics.maxScroll <= 2) return;

      const { track, step, maxScroll, last } = metrics;

      const current = track.scrollLeft >= maxScroll - 2
        ? last
        : Math.round(track.scrollLeft / step);

      goTo(current >= last ? 0 : current + 1);

      markActivity();
    }, 250);

    return () => {
      window.clearInterval(timer);
      observer?.disconnect();
      track.removeEventListener("scroll", markActivity);
      region.removeEventListener("pointerdown", markActivity);
      region.removeEventListener("keydown", markActivity);
      document.removeEventListener("visibilitychange", markActivity);
    };
  }, [autoplayPaused, allowAutoMotion]);

  return (
    <div
      className="promo-carousel"
      role="region"
      aria-label="Featured promotions carousel"
    >
      <div className="promo-carousel-layout">
        <button
          type="button"
          className="promo-carousel-arrow"
          aria-label="Previous promotion"
          disabled={active === 0}
          onClick={() => goTo(active - 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>

        <div
          className="promo-carousel-track"
          ref={trackRef}
          onScroll={updatePosition}
          tabIndex={0}
          aria-label="Browse promotional offers"
        >
          {promotions.map((promo) => (
            <Link
              key={promo.image}
              to={promo.to}
              className="promo-card"
            >
              <img
                src={promo.image}
                alt={promo.title}
                loading="lazy"
                decoding="async"
                width="1080"
                height="1350"
              />

              <div className="promo-content">
                <h3>{promo.title}</h3>
                <p>{promo.description}</p>
              </div>
            </Link>
          ))}
        </div>

        <button
          type="button"
          className="promo-carousel-arrow"
          aria-label="Next promotion"
          disabled={active >= lastIndex}
          onClick={() => goTo(active + 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {lastIndex > 0 && (
        <div className="promo-carousel-dots">
          {Array.from({ length: lastIndex + 1 }, (_, index) => (
            <button
              key={index}
              type="button"
              className={index === active ? "active" : ""}
              aria-label={`Go to promotion position ${index + 1}`}
              aria-current={index === active ? "true" : undefined}
              onClick={() => goTo(index)}
            />
          ))}
          {allowAutoMotion && (
            <button
              type="button"
              className="lcqc-promo-auto-toggle"
              aria-label={autoplayPaused ? "Resume automatic promotions" : "Pause automatic promotions"}
              onClick={() => setAutoplayPaused(current => !current)}
            >
              {autoplayPaused ? "Play" : "Pause"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function HeroVideo() {
  const [allowMotion, setAllowMotion] = useState(() =>
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function updatePreference() {
      setAllowMotion(!preference.matches);
      if (preference.matches) setReady(false);
    }

    updatePreference();

    preference.addEventListener("change", updatePreference);

    return () =>
      preference.removeEventListener("change", updatePreference);
  }, []);

  return (
    <div className="home-hero-media">

      <img
        className="home-hero-poster"
        src="/videos/lcqc-hero-poster.webp"
        alt="Las Casas Quezon City heritage architecture"
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />

      {allowMotion && !failed && (
        <video
          className="home-hero-video"
          poster="/videos/lcqc-hero-poster.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          style={{
            opacity: ready ? 1 : 0,
            transition: "opacity 220ms ease"
          }}
          onPlaying={() => setReady(true)}
          onError={() => setFailed(true)}
        >
          <source
            src="/videos/lcqc-hero.mp4"
            type="video/mp4"
            onError={() => setFailed(true)}
          />
        </video>
      )}

    </div>
  );
}

function HomePage() {
  const [showWeddingPromo, setShowWeddingPromo] = useState(true);

  return (
    <article className="home-page">
      <Helmet>
        <title>Las Casas Quezon City</title>

        <meta
          name="description"
          content="Discover heritage-inspired dining, celebrations, private events, and experiences at Las Casas Quezon City."
        />

        <meta property="og:title" content="Las Casas Quezon City" />

        <meta
          property="og:description"
          content="Heritage-inspired dining, celebrations, and experiences in Quezon City."
        />

        <meta property="og:type" content="website" />

        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      {/* Hero Section */}
      <section className="home-hero lcqc-cinematic-hero" aria-labelledby="lcqc-hero-heading">
        <HeroVideo />

        <div className="lcqc-hero-copy">
          <p className="lcqc-hero-location">
            LAS CASAS QUEZON CITY
          </p>

          <h1 id="lcqc-hero-heading">
            Where Heritage
            <br />
            Meets Celebration
          </h1>

          <p className="lcqc-hero-description">
            Discover timeless architecture, distinctive Filipino dining,
            and unforgettable celebrations in the heart of Quezon City.
          </p>

          <div className="lcqc-hero-actions">
            <Link to="/Home/Experiences">
              Explore Las Casas
            </Link>

            <Link to="/Home/ContactUs">
              Plan Your Event
            </Link>
          </div>
        </div>

        {/* Floating Weddings Ads */}
        {showWeddingPromo && (
          <div className="hero-floating-card">
            <button
              className="floating-card-close"
              onClick={() => setShowWeddingPromo(false)}
              aria-label="Close promo"
            >
              ×
            </button>

            <img src="/popup/webpop-up.jpg" alt="Wedding Promo" />

            <div className="hero-floating-content">
              <h3>
                LAS CASAS
                <br />
                WEDDINGS
              </h3>

              <p>
                crafting an experience
                <br />
                beyond your expectations
              </p>

              <PopupRouterLink
                to="/Home/Weddings"
                className="hero-floating-btn"
              >
                Learn more
              </PopupRouterLink>
            </div>
          </div>
        )}
      </section>

      <div className="lcqc-editorial">

        {/* Heritage Introduction */}
        <section className="lcqc-discover">
          <div className="lcqc-discover-copy">
            <p className="lcqc-section-label">Discover Las Casas</p>

            <h2>
              A piece of heritage
              <br />
              in the heart of the city.
            </h2>

            <p>
              Step into a distinctive setting where Filipino architecture,
              dining, culture, and meaningful celebrations come together.
              Discover the charm of Las Casas Quezon City.
            </p>

            <Link className="lcqc-text-link" to="/Home/OurStory">
              Discover Our Story <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          <HeritageCoverflow />
        </section>

        {/* Promotions */}
        <section className="home-promos lcqc-editorial-promos">
          <div className="home-promos-header">
            <p className="lcqc-section-label">Featured Offers</p>
            <h2>Discover What's New</h2>
            <p>
              Seasonal offers and memorable experiences at Las Casas Quezon City.
            </p>
          </div>

          <PromoCarousel />
        </section>

        {/* Dining Experiences */}
        <section className="lcqc-editorial-section">
          <div className="lcqc-section-heading">
            <div>
              <p className="lcqc-section-label">Dining</p>
              <h2>Flavors worth discovering</h2>
            </div>

            <Link className="lcqc-text-link" to="/Home/RestaurantDining">
              Explore Dining <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          <div className="lcqc-dining-grid">
            {diningHighlights.map((highlight) => (
              <Link
                className="lcqc-dining-card"
                to="/Home/RestaurantDining"
                key={highlight.title}
              >
                <div className="lcqc-image-frame">
                  <img
                    src={highlight.image}
                    alt=""
                    width="1000"
                    height="700"
                    loading="lazy"
                    decoding="async"
                  />
                </div>

                <div className="lcqc-card-title">
                  <h3>{highlight.title}</h3>
                  <span aria-hidden="true">&rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Weddings */}
        <section className="lcqc-editorial-wedding">
          <div className="lcqc-wedding-photo">
            <img
              src="/homepage/wedding/1.jpg"
              alt="Wedding celebration at Las Casas Quezon City"
              width="1200"
              height="800"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="lcqc-wedding-copy">
            <p className="lcqc-section-label">Las Casas Weddings</p>

            <h2>Timeless moments. Lasting memories.</h2>

            <p>
              Celebrate your love story amid heritage architecture
              and an atmosphere of timeless elegance.
            </p>

            <Link className="lcqc-editorial-button" to="/Home/Weddings">
              Explore Wedding Packages
            </Link>
          </div>
        </section>

        {/* Events and Experiences */}
        <section className="lcqc-editorial-section lcqc-experiences">
          <div className="lcqc-section-heading">
            <div>
              <p className="lcqc-section-label">Events & Experiences</p>
              <h2>Make every visit memorable</h2>
            </div>
          </div>

          <div className="lcqc-experience-grid">
            {[
              ...services.filter((item) => item.title === "Social Events"),
              {
                title: "Meetings & Conferences",
                image: "/meeting/quezon.jpg",
                to: "/Home/Meetings",
              },
              ...services.filter(
                (item) =>
                  !["Weddings", "Restaurant Dining", "Social Events"].includes(
                    item.title
                  )
              ),
            ].map((service) => (
              <Link
                className="lcqc-experience-card"
                to={service.to}
                key={service.title}
              >
                <img
                  src={service.image}
                  alt=""
                  width="900"
                  height="650"
                  loading="lazy"
                  decoding="async"
                />

                <div className="lcqc-experience-title">
                  <h3>{service.title}</h3>
                  <span aria-hidden="true">&rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section className="lcqc-editorial-contact">
          <h2>Begin your Las Casas story.</h2>

          <p>Let us help you plan your next visit or celebration.</p>

          <Link to="/Home/ContactUs">
            Contact Our Team
          </Link>
        </section>
      </div>
    </article>
  );
}

export default HomePage;
