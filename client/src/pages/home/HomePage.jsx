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

const promotions = [
  {
    title: "Festive Buffet Nights",
    image: "/promos/festive-buffet-2026.jpg",
    description:
      "Enjoy crispy lechon baboy and Filipino favorites from December 17-23 for PHP 1,099 per person.",
    to: "/Home/RestaurantDining",
  },
  {
    title: "Simbang Gabi at Las Casas",
    image: "/promos/simbang-gabi-2026.jpg",
    description:
      "Celebrate Simbang Gabi from December 15-23 and Christmas Day Mass on December 25.",
    to: "/Home/Activities",
  },
  {
    title: "Live Entertainment",
    image: "/promos/tiangco.jpg",
    description:
      "Experience memorable celebrations and live entertainment at Las Casas Quezon City.",
    to: "/Home/Activities",
  },
  {
    title: "Elegant Event Spaces",
    image: "/promos/event-spaces.jpg",
    description:
      "Discover charming venues for intimate gatherings, corporate events, and grand celebrations.",
    to: "/Home/Activities",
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
        </div>
      )}
    </div>
  );
}

function HeroVideo() {
  const [allowMotion, setAllowMotion] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function updatePreference() {
      setAllowMotion(!preference.matches);
    }

    updatePreference();

    preference.addEventListener("change", updatePreference);

    return () =>
      preference.removeEventListener("change", updatePreference);
  }, []);

  return (
    <div className="home-hero-media">
      {allowMotion === true && !failed && (
        <video
          className="home-hero-video"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          onError={() => setFailed(true)}
        >
          <source
            src="/videos/lcqc-hero.mp4"
            type="video/mp4"
            onError={() => setFailed(true)}
          />
        </video>
      )}

      {(allowMotion === false || failed) && (
        <img
          className="home-hero-poster"
          src="/Landing/Las Casas QC Photos-120.jpg"
          alt="Heritage architecture at Las Casas Quezon City"
        />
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
      <section className="home-hero" aria-label="Discover Las Casas Quezon City">
        <HeroVideo />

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

              <a
                href="https://www.lascasasfilipinas.com/Weddings"
                target="_blank"
                rel="noopener noreferrer"
                className="hero-floating-btn"
              >
                Learn more
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Featured Promos */}
      <section className="home-promos">
        <div className="home-promos-header">
          <p className="featured-offers">Featured Offers</p>
          <h2>Discover What's New</h2>
          <p>
            Explore curated experiences, seasonal promotions, and unforgettable
            moments at Las Casas Quezon City.
          </p>
        </div>

        <PromoCarousel />
      </section>

      {/* Weddings */}
      <section className="home-wedding-feature">
        <img
          src="/homepage/wedding/1.jpg"
          alt="Wedding celebration at Las Casas Quezon City"
          width="1200"
          height="800"
          loading="lazy"
        />

        <div>
          <p className="eyebrow">Elegant destinations</p>

          <h2>Weddings</h2>

          <p>
            Celebrate your love story in a setting with character, warmth, and
            enduring charm.
          </p>

          <Link to="/Home/Weddings">Explore wedding packages</Link>
        </div>
      </section>

      {/* Services */}
      <section
        className="service-grid"
        aria-label="Explore Las Casas Quezon City"
      >
        {services.map((service) => (
          <Link className="service-card" to={service.to} key={service.title}>
            <img
              src={service.image}
              alt=""
              width="900"
              height="650"
              loading="lazy"
            />

            <span>{service.title}</span>
          </Link>
        ))}
      </section>

      {/* Dining */}
      <section className="home-dining" aria-labelledby="dining-heading">
        <header>
          <p className="eyebrow">Gather around the table</p>

          <h2 id="dining-heading">Dining experiences</h2>
        </header>

        <div className="dining-highlight-grid">
          {diningHighlights.map((highlight) => (
            <Link to="/Home/RestaurantDining" key={highlight.title}>
              <img
                src={highlight.image}
                alt={highlight.title}
                width="900"
                height="650"
                loading="lazy"
              />

              <span>{highlight.title}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="home-cta">
        <p className="eyebrow">Make it memorable</p>

        <h2>Begin your Las Casas story</h2>

        <Link to="/Home/ContactUs">Contact the team</Link>
      </section>
    </article>
  );
}

export default HomePage;
