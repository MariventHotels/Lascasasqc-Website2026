import CinematicPageHero from "../../components/ui/CinematicPageHero.jsx";
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { submitInquiry } from '../../services/api.js';
import './styles/SocialEventsPage.css';

const eventTypes = [
  { name: 'Debut', image: '/events/Debut/Debut1.jpg', description: 'Throw a well-curated debut party for a once-in-a-lifetime coming-of-age milestone. Choose a casual and cozy celebration or a traditional event.' },
  { name: 'Birthday', image: '/events/Birthday/birthday2.jpg', description: 'Pair an Instagram-worthy venue with a sumptuous feast and let the Las Casas QC team help plan a celebration.' },
  { name: 'Baptismal', image: '/events/Baptism/Baptism2.jpg', description: 'Prepare a classic and smart setting with solemnity for the whole family as they welcome a bundle of joy.' },
  { name: 'Despedida de Soltera', image: '/despedida/despedida de soltera1.jpg', description: 'Celebrate a send-off party in a heritage haven, with a setting for intimate gatherings of close family and friends.' },
];
const blankInquiry = { name: '', age: '', address: '', email: '', contactNumber: '', eventType: 'Debut', guestCount: '', eventDate: '' };

function SocialEventsPage() {
  // This state stores each inquiry field so the selected celebration type follows the visitor to the form.
  const [inquiry, setInquiry] = useState(blankInquiry);
  // This state prevents duplicate inquiry submissions while the server is handling the request.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state gives the visitor a safe result message after submitting the inquiry.
  const [message, setMessage] = useState('');

  function chooseEvent(eventType) { setInquiry((current) => ({ ...current, eventType })); document.getElementById('social-inquiry')?.scrollIntoView({ behavior: 'smooth' }); }
  function updateInquiry(event) { const { name, value } = event.target; setInquiry((current) => ({ ...current, [name]: value })); }
  async function sendInquiry(event) { event.preventDefault(); setMessage(''); setIsSubmitting(true); try { await submitInquiry(inquiry); setMessage('Thank you. Your inquiry has been sent.'); setInquiry(blankInquiry); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }

  return <article className="social-events-page"><Helmet><title>Social Events | Las Casas Quezon City</title><meta name="description" content="Celebrate debuts, birthdays, baptisms, and despedida de soltera events at Las Casas Quezon City." /><meta property="og:title" content="Social Events | Las Casas Quezon City" /><meta property="og:description" content="Celebrate special milestones at Las Casas Quezon City." /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary_large_image" /></Helmet><CinematicPageHero
  video="/videos/lcqc-events-hero.mp4"
  poster="/videos/lcqc-events-hero.webp"
>
  <p className="eyebrow">Celebrate together</p><h1>Social Events</h1><p>Mark every milestone in a heritage-inspired setting at Las Casas Quezon City.</p>
<a className="lcqc-event-hero-action" href="#social-inquiry">Plan Your Celebration</a>
</CinematicPageHero><section className="social-event-list" aria-label="Social event types">{eventTypes.map((eventType) => <article className="social-event-card" key={eventType.name}><img src={eventType.image} alt={`${eventType.name} celebration at Las Casas Quezon City`} width="1200" height="800" loading="lazy" /><div><h2>{eventType.name}</h2><p>{eventType.description}</p><button type="button" onClick={() => chooseEvent(eventType.name)}>Inquire about {eventType.name}</button></div></article>)}</section><section className="social-inquiry" id="social-inquiry" aria-labelledby="social-inquiry-heading"><div><p className="eyebrow">Start planning</p><h2 id="social-inquiry-heading">Send an inquiry</h2><p>The team is available daily from 11am to 6pm. Call <a href="tel:+639052895531">+63 905 289 5531</a> or email <a href="mailto:maritoniesamlero@lascasasfilipinas.com">maritoniesamlero@lascasasfilipinas.com</a>.</p><p><strong>Baptismal inquiries:</strong> <a href="tel:+639458271931">+63 945 827 1931</a></p></div><form onSubmit={sendInquiry}><label>Name<input name="name" value={inquiry.name} onChange={updateInquiry} maxLength="100" required autoComplete="name" /></label><label>Age<input name="age" type="number" value={inquiry.age} onChange={updateInquiry} min="1" max="120" required /></label><label>Address<input name="address" value={inquiry.address} onChange={updateInquiry} maxLength="250" required autoComplete="street-address" /></label><label>Email<input name="email" type="email" value={inquiry.email} onChange={updateInquiry} required autoComplete="email" /></label><label>Contact number<input name="contactNumber" type="tel" value={inquiry.contactNumber} onChange={updateInquiry} pattern="[+0-9][0-9 ()-]{6,24}" required autoComplete="tel" /></label><label>Event type<select name="eventType" value={inquiry.eventType} onChange={updateInquiry}>{eventTypes.map((eventType) => <option key={eventType.name}>{eventType.name}</option>)}</select></label><label>Number of guests<input name="guestCount" type="number" value={inquiry.guestCount} onChange={updateInquiry} min="1" max="10000" required /></label><label>Target date<input name="eventDate" type="date" value={inquiry.eventDate} onChange={updateInquiry} required /></label>{message && <p role="status" className="form-status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending inquiry...' : 'Send inquiry'}</button></form></section>{/* TODO(verify against live site): confirm event availability, pricing, configured recipient, and reCAPTCHA enforcement before launch. */}</article>;
}

export default SocialEventsPage;
