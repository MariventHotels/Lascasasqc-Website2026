import { Helmet } from 'react-helmet-async';
import './styles/PrivateDiningPage.css';
import './styles/DiningRefresh.css';

const privateSpaces = [
  { name: 'Upper Castillo', image: '/spaces/Upper Castillo/UpperCastillo3.jpg', description: 'Originally located in Rosales, Pangasinan, the house that Casa Castillo takes inspiration from features sinuous ladies of the Edwardian period that influenced the country between 1910 and 1920.', area: 'Casa Castillo', size: 'Ground floor: 152 sqm; second floor: 187 sqm', capacity: '60 persons' },
  { name: 'Casa Monroy', image: '/spaces/MONROY/Monroy2.jpg', description: 'Built on May 5, 1892, Casa Monroy was originally located along Calle Arlegui in Quiapo, Manila. Its Las Casas replica has a bedroom, complete bathroom amenities, and a dining area for private functions.', area: 'Casa Monroy', size: 'Ground floor: 95 sqm; second floor: 121 sqm', capacity: '60 persons' },
  { name: 'Casa Palanca', image: '/spaces/Upper Munimuni/CasaPalanca2.jpg', description: 'Owned by Don Carlos Palanca, the original house was built on Calle Rosario, Binondo on September 14, 1891.', area: 'Casa Palanca', size: 'Ground floor: 116 sqm; second floor: 137 sqm', capacity: '50 persons' },
];

function PrivateDiningPage() {
  return (
    <article className="private-dining-page">
      <Helmet>
        <title>Private Dining | Las Casas Quezon City</title>
        <meta name="description" content="Discover private dining spaces for intimate celebrations, meetings, and memorable meals at Las Casas Quezon City." />
        <meta property="og:title" content="Private Dining | Las Casas Quezon City" />
        <meta property="og:description" content="Discover private dining spaces at Las Casas Quezon City." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <section className="private-dining-hero" aria-labelledby="private-dining-heading">
        <img src="/dining/Private/private Dining.jpg" alt="The Tea Room private dining space" width="1200" height="800" fetchPriority="high" />
        <div><p className="eyebrow">Tea Room</p><h1 id="private-dining-heading">Private Dining</h1><p>Have a unique dining experience with family and friends. It is perfect for brainstorming, small private meetings, or intimate milestone celebrations. Share good food with good friends.</p>
<a className="lcqc-dining-hero-button" href="#private-dining-reservations">
  Inquire About Private Dining
</a></div>
      </section>
      <section className="private-space-list" aria-label="Private dining spaces">
        {privateSpaces.map((space, index) => <article className="private-space" key={space.name}><img src={space.image} alt={`${space.name} private dining space`} width="1200" height="800" loading={index ? 'lazy' : 'eager'} /><div><h2>{space.name}</h2><p>{space.description}</p><dl className="lcqc-space-details">
  <div>
    <dt>Area</dt>
    <dd>{space.area}</dd>
  </div>

  <div>
    <dt>Capacity</dt>
    <dd>{space.capacity}</dd>
  </div>

  <div className="lcqc-space-size">
    <dt>Floor Area</dt>
    <dd>{space.size}</dd>
  </div>
</dl></div></article>)}
      </section>
      <aside className="private-contact" id="private-dining-reservations">
  <h2>Plan a Private Dining Experience</h2>
  <p>Our team is available daily from 10am to 7pm.</p>

  <div className="lcqc-dining-contact-actions">
    <a href="tel:+639388224522">Call +63 938 822 4522</a>
    <a href="mailto:privatedining@lascasasqc.com">
      Email Our Team
    </a>
  </div>
</aside>
      {/* TODO(verify against live site): confirm current availability, capacity figures, opening hours, and contact details before launch. */}
    </article>
  );
}

export default PrivateDiningPage;
