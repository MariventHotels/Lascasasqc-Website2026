import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { submitInquiry } from '../../services/api.js';
import './styles/ActivitiesPage.css';

const venues = [
  { name: 'St. Joseph Chapel', image: '/spaces/CHAPEL/StJosephschapel1.jpg', description: 'Intricate brick and woodwork create a solemn setting for intimate celebrations and special masses.' },
  { name: 'Casa Juico', image: '/spaces/JUICO/Juico1.jpg', description: 'An indoor function hall that can be divided into smaller spaces for flexible gatherings.' },
  { name: 'Casa Monroy', image: '/spaces/MONROY/Monroy1.jpg', description: 'A replica of an 1892 Quiapo casa with a bedroom, bathroom amenities, dining area, and private-function space.' },
  { name: 'Plaza', image: '/spaces/PLAZA/Plaza.jpg', description: 'An open setting against archival houses that needs minimal decoration for memorable celebrations.' },
  { name: 'Garden', image: '/spaces/GARDEN/garden1.jpg', description: 'Garden areas that can be divided into smaller sections for simple to grand gatherings.' },
  { name: 'Upper Castillo', image: '/spaces/Upper Castillo/UpperCastillo1.jpg', description: 'An Edwardian-inspired space influenced by the original Casa Castillo in Rosales, Pangasinan.' },
  { name: 'Casa Palanca', image: '/spaces/Upper Munimuni/CasaPalanca1.jpg', description: 'A heritage-inspired space based on the house of Don Carlos Palanca in Binondo.' },
  { name: 'Shops', image: '/spaces/SHOPS/Shops1.jpg', description: 'Coming soon.' },
];

const emptyInquiry = { name: '', age: '', address: '', email: '', contactNumber: '', eventType: 'St. Joseph Chapel', guestCount: '', eventDate: '' };

function ActivitiesPage() {
  // This state holds the visitor's form values so React can validate and submit them safely.
  const [inquiry, setInquiry] = useState(emptyInquiry);
  // This state keeps field-specific feedback visible beside the input that needs attention.
  const [errors, setErrors] = useState({});
  // This state prevents duplicate submissions while the server is processing the form.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state communicates a safe success or failure message without exposing server details.
  const [statusMessage, setStatusMessage] = useState('');

  function validate(values) {
    const nextErrors = {};
    if (!values.name.trim() || values.name.trim().length > 100) nextErrors.name = 'Enter a name of up to 100 characters.';
    if (!Number.isInteger(Number(values.age)) || Number(values.age) < 1 || Number(values.age) > 120) nextErrors.age = 'Enter an age from 1 to 120.';
    if (!values.address.trim() || values.address.trim().length > 250) nextErrors.address = 'Enter an address of up to 250 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = 'Enter a valid email address.';
    if (!/^[+\d][\d\s()-]{6,24}$/.test(values.contactNumber)) nextErrors.contactNumber = 'Enter a valid contact number.';
    if (!Number.isInteger(Number(values.guestCount)) || Number(values.guestCount) < 1 || Number(values.guestCount) > 10000) nextErrors.guestCount = 'Enter a guest count from 1 to 10,000.';
    if (!values.eventDate) nextErrors.eventDate = 'Select an event date.';
    return nextErrors;
  }

  function updateField(event) {
    const { name, value } = event.target;
    setInquiry((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate(inquiry);
    setErrors(nextErrors);
    setStatusMessage('');
    if (Object.keys(nextErrors).length) return;
    setIsSubmitting(true);
    try {
      await submitInquiry(inquiry);
      setStatusMessage('Thank you. Your inquiry has been sent.');
      setInquiry(emptyInquiry);
    } catch (error) {
      setStatusMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <article className="activities-page">
      <Helmet>
        <title>Activities & Spaces | Las Casas Quezon City</title>
        <meta name="description" content="Explore heritage-inspired event spaces and activities at Las Casas Quezon City." />
        <meta property="og:title" content="Activities & Spaces | Las Casas Quezon City" />
        <meta property="og:description" content="Explore heritage-inspired event spaces at Las Casas Quezon City." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <header className="activities-intro">
        <p className="eyebrow">Las Casas Quezon City</p>
        <h1>Activities &amp; Event Spaces</h1>
        <p>Explore distinctive spaces for celebrations, gatherings, and heritage-inspired experiences.</p>
      <a className="lcqc-guest-action" href="#activity-inquiry">Inquire About a Venue</a></header>
      <section className="venue-grid" aria-label="Event spaces">
        {venues.map((venue, index) => (
          <article className="venue-card" key={venue.name}>
            <img src={venue.image} alt={`${venue.name} at Las Casas Quezon City`} width="1200" height="800" loading={index === 0 ? 'eager' : 'lazy'} />
            <div><h2>{venue.name}</h2><p>{venue.description}</p><a href="#activity-inquiry">Make an inquiry about {venue.name}</a></div>
          </article>
        ))}
      </section>
      <section className="inquiry-section" id="activity-inquiry" aria-labelledby="inquiry-heading">
        <div><p className="eyebrow">Plan your event</p><h2 id="inquiry-heading">Send an inquiry</h2><p>For inquiries and reservations, contact the team at <a href="tel:+639563469582">+63 956 346 9582</a> or <a href="mailto:weddings@lascasasqc.com">weddings@lascasasqc.com</a>.</p></div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <Field label="Name" name="name" value={inquiry.name} error={errors.name} onChange={updateField} autoComplete="name" />
            <Field label="Age" name="age" type="number" value={inquiry.age} error={errors.age} onChange={updateField} min="1" max="120" />
            <Field label="Address" name="address" value={inquiry.address} error={errors.address} onChange={updateField} autoComplete="street-address" />
            <Field label="Email" name="email" type="email" value={inquiry.email} error={errors.email} onChange={updateField} autoComplete="email" />
            <Field label="Contact number" name="contactNumber" type="tel" value={inquiry.contactNumber} error={errors.contactNumber} onChange={updateField} autoComplete="tel" />
            <label>Type of event<select name="eventType" value={inquiry.eventType} onChange={updateField}>{venues.slice(0, 5).map((venue) => <option key={venue.name}>{venue.name}</option>)}</select></label>
            <Field label="Number of guests" name="guestCount" type="number" value={inquiry.guestCount} error={errors.guestCount} onChange={updateField} min="1" max="10000" />
            <Field label="Target date" name="eventDate" type="date" value={inquiry.eventDate} error={errors.eventDate} onChange={updateField} />
          </div>
          {statusMessage && <p className="form-status" role="status">{statusMessage}</p>}
          <button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending inquiry…' : 'Send inquiry'}</button>
        </form>
      </section>
      {/* TODO(verify against live site): confirm whether reCAPTCHA was enforced by the original SendInquiry controller and whether every listed space should be selectable. */}
    </article>
  );
}

function Field({ label, name, type = 'text', value, error, onChange, ...attributes }) {
  const id = `activity-${name}`;
  return <label htmlFor={id}>{label}<input id={id} name={name} type={type} value={value} onChange={onChange} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} required {...attributes} />{error && <span id={`${id}-error`} className="field-error">{error}</span>}</label>;
}

export default ActivitiesPage;
