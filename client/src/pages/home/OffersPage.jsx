import { promotions } from "../../data/lcqcPromotions.js";
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { submitInquiry } from '../../services/api.js';
import './styles/OffersPage.css';

const initialInquiry = { name: '', age: '', address: '', email: '', contactNumber: '', eventType: promotions[0].title, guestCount: '', eventDate: '' };

function OffersPage() {
  // This state tracks the original offer-inquiry fields while the visitor completes the form.
  const [inquiry, setInquiry] = useState(initialInquiry);
  // This state prevents duplicated messages while the form is being delivered.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state displays a safe, human-readable result after a submission attempt.
  const [message, setMessage] = useState('');

  function updateInquiry(event) {
    const { name, value } = event.target;
    setInquiry((current) => ({ ...current, [name]: value }));
  }

  async function submitOfferInquiry(event) {
    event.preventDefault();
    setMessage('');
    setIsSubmitting(true);
    try {
      await submitInquiry(inquiry);
      setMessage('Thank you. Your inquiry has been sent.');
      setInquiry(initialInquiry);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <article className="offers-page">
      <Helmet>
        <title>Special Offers | Las Casas Quezon City</title>
        <meta name="description" content="Explore special dining offers and celebrations at Las Casas Quezon City." />
        <meta property="og:title" content="Special Offers | Las Casas Quezon City" />
        <meta property="og:description" content="Explore special offers at Las Casas Quezon City." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <header className="lcqc-offers-intro">
  <p className="eyebrow">Featured Offers</p>
  <h1>Discover What's New</h1>
  <p>Explore featured offers and experiences at Las Casas Quezon City.</p>
</header>

<section className="lcqc-offer-list" aria-label="Featured offers">
  {promotions.map((promo) => (
    <article className="lcqc-offer-card" key={promo.title}>
      <div className="lcqc-offer-photo">
        <img
          src={promo.image}
          alt={promo.title}
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="lcqc-offer-copy">
        <h2>{promo.title}</h2>
        <p>{promo.description}</p>

        <button
          type="button"
          onClick={() => {
            setInquiry((current) => ({
              ...current,
              eventType: promo.title,
            }));

            document
              .getElementById("offer-inquiry")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          Inquire About This Offer
        </button>
      </div>
    </article>
  ))}
</section>
      <section className="offer-inquiry" id="offer-inquiry" aria-labelledby="offer-inquiry-heading"><div><p className="eyebrow">Ask about this offer</p><h2 id="offer-inquiry-heading">Send an inquiry</h2><p>Availability and current offer terms must be confirmed with the Las Casas team.</p></div><form onSubmit={submitOfferInquiry}><label>Name<input name="name" value={inquiry.name} onChange={updateInquiry} maxLength="100" required autoComplete="name" /></label><label>Age<input name="age" type="number" value={inquiry.age} onChange={updateInquiry} min="1" max="120" required /></label><label>Address<input name="address" value={inquiry.address} onChange={updateInquiry} maxLength="250" required autoComplete="street-address" /></label><label>Email<input name="email" type="email" value={inquiry.email} onChange={updateInquiry} required autoComplete="email" /></label><label>Contact number<input name="contactNumber" type="tel" value={inquiry.contactNumber} onChange={updateInquiry} pattern="[+0-9][0-9 ()-]{6,24}" required autoComplete="tel" /></label><label>Selected offer
  <select name="eventType" value={inquiry.eventType} onChange={updateInquiry}>
    {promotions.map((promo) => (
      <option key={promo.title}>{promo.title}</option>
    ))}
  </select>
</label>
<label>Number of guests<input name="guestCount" type="number" value={inquiry.guestCount} onChange={updateInquiry} min="1" max="10000" required /></label><label>Target date<input name="eventDate" type="date" value={inquiry.eventDate} onChange={updateInquiry} required /></label>{message && <p className="form-status" role="status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending inquiry...' : 'Send inquiry'}</button></form></section>
      {/* TODO(verify against live site): this Father’s Day offer may be expired. Confirm dates, pricing, terms, availability, recipient, and reCAPTCHA enforcement before publishing. */}
    </article>
  );
}

export default OffersPage;
