import CinematicPageHero from "../../components/ui/CinematicPageHero.jsx";
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { submitInquiry } from '../../services/api.js';
import './styles/WeddingsPage.css';

const weddingPackages = [
  { name: 'Intimate Weddings', image: '/wedding/Intimate/3.jpg', description: '“Smaller” doesn’t have to be “simpler.” Create magical moments with the people who truly matter in an intimate environment for loved ones and close-knit friends.' },
  { name: 'Classic Weddings', image: '/wedding/Classic/ClassicA.jpg', description: 'For couples who prefer timelessness over trends, delicate florals and minimal decor over extravagant details, an enduring classic wedding is an ideal choice.' },
  { name: 'Signature Weddings', image: '/wedding/Signature/1.jpg', description: 'Incorporate the couple’s personal touches and create a unique, personalized experience with a Signature Wedding Package.' },
  { name: 'Grand Weddings', image: '/wedding/Grand/grand1.jpg', description: 'Tailor a dream nuptial to perfection, with the unique and majestic Las Casas architecture as the backdrop.' },
];
const initialInquiry = { name: '', age: '', address: '', email: '', contactNumber: '', eventType: 'Intimate Weddings', guestCount: '', eventDate: '' };

function WeddingsPage() {
  const [searchParams] = useSearchParams();
  const isCivil = searchParams.get('type') === 'civil';

  const pageTitle = isCivil
    ? 'Civil Weddings'
    : 'Weddings';

  const defaultEvent = isCivil
    ? 'Civil Weddings'
    : initialInquiry.eventType;
  // This state stores wedding inquiry data and the selected wedding package together.
  const [inquiry, setInquiry] = useState({
    ...initialInquiry,
    eventType: defaultEvent,
  });

  useEffect(() => {
    setInquiry(current => ({
      ...current,
      eventType: defaultEvent,
    }));
  }, [defaultEvent]);
  // This state disables repeat clicks while a wedding inquiry is sent to the server.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state provides the visitor with a safe submission result message.
  const [message, setMessage] = useState('');

  function selectPackage(eventType) { setInquiry((current) => ({ ...current, eventType })); document.getElementById('wedding-inquiry')?.scrollIntoView({ behavior: 'smooth' }); }
  function updateInquiry(event) { const { name, value } = event.target; setInquiry((current) => ({ ...current, [name]: value })); }
  async function sendInquiry(event) { event.preventDefault(); setMessage(''); setIsSubmitting(true); try { await submitInquiry(inquiry); setMessage('Thank you. Your wedding inquiry has been sent.'); setInquiry({ ...initialInquiry, eventType: defaultEvent }); } catch (error) { setMessage(error.message); } finally { setIsSubmitting(false); } }

  return <article className="weddings-page"><Helmet><title>{pageTitle} | Las Casas Quezon City</title><meta name="description" content="Plan intimate, classic, signature, or grand weddings at Las Casas Quezon City." /><meta property="og:title" content="Weddings | Las Casas Quezon City" /><meta property="og:description" content="Plan a heritage-inspired wedding at Las Casas Quezon City." /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary_large_image" /></Helmet><CinematicPageHero
  video="/videos/lcqc-weddings-hero.mp4"
  poster="/videos/lcqc-weddings-hero.webp"
>
  <p className="eyebrow">Your love story</p><h1>{pageTitle}</h1><p>{isCivil ? "Celebrate your union in a heritage-inspired setting. Contact our wedding team for civil ceremony arrangements, available venues and package details." : "Celebrate your day in a heritage-inspired setting with a wedding package suited to your vision."}</p>
<a className="lcqc-event-hero-action" href="#wedding-inquiry">Plan Your Wedding</a>
</CinematicPageHero>{!isCivil && <section className="wedding-package-list" aria-label="Wedding packages">{weddingPackages.map((weddingPackage) => <article className="wedding-package-card" key={weddingPackage.name}><img src={weddingPackage.image} alt={`${weddingPackage.name} at Las Casas Quezon City`} width="1200" height="800" loading="lazy" /><div><h2>{weddingPackage.name}</h2><p>{weddingPackage.description}</p><button type="button" onClick={() => selectPackage(weddingPackage.name)}>Inquire about this package</button></div></article>)}</section>}<section className="wedding-inquiry" id="wedding-inquiry" aria-labelledby="wedding-inquiry-heading"><div><p className="eyebrow">Begin planning</p><h2 id="wedding-inquiry-heading">Send a wedding inquiry</h2><p>The team is available daily from 11am to 9pm. Call <a href="tel:+639209495531">+63 920 949 5531</a> or email <a href="mailto:maritoniesamlero@lascasasfilipinas.com">maritoniesamlero@lascasasfilipinas.com</a>.</p></div><form onSubmit={sendInquiry}><label>Name<input name="name" value={inquiry.name} onChange={updateInquiry} maxLength="100" required autoComplete="name" /></label><label>Age<input name="age" type="number" value={inquiry.age} onChange={updateInquiry} min="1" max="120" required /></label><label>Address<input name="address" value={inquiry.address} onChange={updateInquiry} maxLength="250" required autoComplete="street-address" /></label><label>Email<input name="email" type="email" value={inquiry.email} onChange={updateInquiry} required autoComplete="email" /></label><label>Contact number<input name="contactNumber" type="tel" value={inquiry.contactNumber} onChange={updateInquiry} pattern="[+0-9][0-9 ()-]{6,24}" required autoComplete="tel" /></label><label>Wedding inquiry type<select name="eventType" value={inquiry.eventType} onChange={updateInquiry}><option value="Civil Weddings">Civil Weddings</option>{weddingPackages.map((weddingPackage) => <option key={weddingPackage.name}>{weddingPackage.name}</option>)}</select></label><label>Number of guests<input name="guestCount" type="number" value={inquiry.guestCount} onChange={updateInquiry} min="1" max="10000" required /></label><label>Target date<input name="eventDate" type="date" value={inquiry.eventDate} onChange={updateInquiry} required /></label>{message && <p className="form-status" role="status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending inquiry...' : 'Send inquiry'}</button></form></section>{/* TODO(verify against live site): confirm package contents, pricing, dates, recipient, and reCAPTCHA enforcement before launch. */}</article>;
}

export default WeddingsPage;
