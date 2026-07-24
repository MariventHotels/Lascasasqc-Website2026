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
//   return <article className="home-page"><Helmet><title>Las Casas Quezon City</title><meta name="description" content="Discover heritage-inspired dining, celebrations, private events, and experiences at Las Casas Quezon City." /><meta property="og:title" content="Las Casas Quezon City" /><meta property="og:description" content="Heritage-inspired dining, celebrations, and experiences in Quezon City." /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary_large_image" /></Helmet><section className="home-hero" aria-labelledby="home-heading"><div className="home-hero-images">{heroImages.map((image, index) => <img key={image} src={image} alt="Las Casas Quezon City" width="1600" height="1000" fetchPriority={index === 0 ? 'high' : undefined} />)}</div><div className="home-hero-content"><img src="/logo/Logo LCQC brown.png" alt="Las Casas Quezon City" width="370" height="155" /><h1 id="home-heading">Heritage in the Heart of Metro</h1><p>Celebrate, dine, and create lasting memories in Quezon City.</p><Link to="/Home/ContactUs">Plan your visit</Link></div></section><section className="home-intro" aria-labelledby="discover-heading"><p className="eyebrow">Las Casas Quezon City</p><h2 id="discover-heading">A place for stories worth sharing</h2><p>Discover a distinctive setting for meaningful celebrations, memorable meals, and heritage-inspired experiences.</p></section><section className="service-grid" aria-label="Explore Las Casas Quezon City">{services.map((service) => <Link className="service-card" to={service.to} key={service.title}><img src={service.image} alt="" width="900" height="650" loading="lazy" /><span>{service.title}</span></Link>)}</section><section className="home-wedding-feature"><img src="/homepage/wedding/1.jpg" alt="Wedding celebration at Las Casas Quezon City" width="1200" height="800" loading="lazy" /><div><p className="eyebrow">Elegant destinations</p><h2>Weddings</h2><p>Celebrate your love story in a setting with character, warmth, and enduring charm.</p><Link to="/Home/Weddings">Explore wedding packages</Link></div></section><section className="home-dining" aria-labelledby="dining-heading"><header><p className="eyebrow">Gather around the table</p><h2 id="dining-heading">Dining experiences</h2></header><div className="dining-highlight-grid">{diningHighlights.map((highlight) => <Link to="/Home/RestaurantDining" key={highlight.title}><img src={highlight.image} alt={highlight.title} width="900" height="650" loading="lazy" /><span>{highlight.title}</span></Link>)}</div></section><section className="home-cta"><p className="eyebrow">Make it memorable</p><h2>Begin your Las Casas story</h2><Link to="/Home/ContactUs">Contact the team</Link></section>{/* TODO(verify against live site): confirm the active homepage promotion, carousel timing, Instagram integrations, and current service imagery before launch. */}</article>;
// }

// export default HomePage;

import { useState } from "react";
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import './styles/HomePage.css';

const heroImages = [
  '/Landing/Las Casas QC Photos-120.jpg',
  '/Landing/Las Casas QC Photos-176.jpg',
  '/Landing/Las Casas QC Photos-60.jpg',
  '/Landing/Las Casas QC Photos-8.jpg',
  '/Landing/Las Casas QC Photos-70.jpg',
];

const services = [
  {
    title: 'Weddings',
    image: '/homepage/services/daytour.jpg',
    to: '/Home/Weddings',
  },
  {
    title: 'Social Events',
    image: '/homepage/services/social events.jpg',
    to: '/Home/SocialEvents',
  },
  {
    title: 'Restaurant Dining',
    image: '/homepage/services/Restaurant Dining.jpg',
    to: '/Home/RestaurantDining',
  },
  {
    title: 'Private Dining',
    image: '/homepage/services/Private Dining.jpg',
    to: '/Home/PrivateDining',
  },
  {
    title: 'Boutique Suites',
    image: '/homepage/services/Suite.jpg',
    to: '/Home/BoutiqueSuites',
  },
  {
    title: 'Photoshoots',
    image: '/homepage/services/Photoshoot.jpg',
    to: '/Home/Experiences',
  },
  {
    title: 'Tours',
    image: '/homepage/services/TourandDine.jpg',
    to: '/Home/Experiences',
  },
  {
    title: 'Activities & Entertainment',
    image: '/homepage/services/events.jpg',
    to: '/Home/Activities',
  },
];

const diningHighlights = [
  {
    title: 'Kusina ni Nanay Maria',
    image: '/dining/1.jpg',
  },
  {
    title: 'Muni-Muni Bar & Cafe',
    image: '/dining/Munimuni/cocktails.jpg',
  },
];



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

        <meta
          property="og:title"
          content="Las Casas Quezon City"
        />

        <meta
          property="og:description"
          content="Heritage-inspired dining, celebrations, and experiences in Quezon City."
        />

        <meta property="og:type" content="website" />

        <meta
          name="twitter:card"
          content="summary_large_image"
        />
      </Helmet>

      {/* Hero Section */}
      <section
        className="home-hero"
        aria-labelledby="home-heading"
      >
        <div className="home-hero-images">
          {heroImages.map((image, index) => (
            <img
              key={image}
              src={image}
              alt="Las Casas Quezon City"
              width="1600"
              height="1000"
              fetchPriority={index === 0 ? 'high' : undefined}
            />
          ))}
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

            <img
              src="/popup/webpop-up.jpg"
              alt="Wedding Promo"
            />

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
            Explore curated experiences, seasonal promotions,
            and unforgettable moments at Las Casas Quezon City.
          </p>
        </div>

        <div className="promo-grid">

          <Link to="/Home/Experiences" className="promo-card">
            <img
              src="/promos/promo1.jpg"
              alt="Wedding Packages"
            />
            <div className="promo-content">
              <h3>Heritage Day Tour</h3>
              <p>
                Explore the rich history and timeless architecture of Las Casas with a self-guided cultural day tour experience.
              </p>
            </div>
          </Link>

          <Link to="/Home/RestaurantDining" className="promo-card">
            <img
              src="/promos/promo2.jpg"
              alt="Dining Experiences"
            />
            <div className="promo-content">
              <h3>Weekend Buffet Feast</h3>
              <p>
                Indulge in a lavish buffet experience featuring local and international flavors, available every weekend.
              </p>
            </div>
          </Link>

          <Link to="/Home/BoutiqueSuites" className="promo-card">
            <img
              src="/promos/promo3.jpg"
              alt="Boutique Suites"
            />
            <div className="promo-content">
              <h3>Weekday Salo-Salo Special</h3>
              <p>
                Enjoy a hearty set meal perfect for family gatherings, team lunches, and casual weekday dining.
              </p>
            </div>
          </Link>

        </div>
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
          <p className="eyebrow">
            Elegant destinations
          </p>

          <h2>Weddings</h2>

          <p>
            Celebrate your love story in a setting with
            character, warmth, and enduring charm.
          </p>

          <Link to="/Home/Weddings">
            Explore wedding packages
          </Link>
        </div>
      </section>

      {/* Services */}
      <section
        className="service-grid"
        aria-label="Explore Las Casas Quezon City"
      >
        {services.map((service) => (
          <Link
            className="service-card"
            to={service.to}
            key={service.title}
          >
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
      <section
        className="home-dining"
        aria-labelledby="dining-heading"
      >
        <header>
          <p className="eyebrow">
            Gather around the table
          </p>

          <h2 id="dining-heading">
            Dining experiences
          </h2>
        </header>

        <div className="dining-highlight-grid">
          {diningHighlights.map((highlight) => (
            <Link
              to="/Home/RestaurantDining"
              key={highlight.title}
            >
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
        <p className="eyebrow">
          Make it memorable
        </p>

        <h2>
          Begin your Las Casas story
        </h2>

        <Link to="/Home/ContactUs">
          Contact the team
        </Link>
      </section>
    </article>
  );
}

export default HomePage;