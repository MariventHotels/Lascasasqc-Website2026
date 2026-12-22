import CinematicPageHero from "../../components/ui/CinematicPageHero.jsx";
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { submitInquiry } from '../../services/api.js';
import './styles/ExperiencesPage.css';

const experiences = [
  { name: 'Tour and Dine', image: '/experiences/DayTour/TourandDine1.jpg', description: 'Enjoy moments away from the busy city without even leaving it. The original package advertised traditional Filipino snacks, including a choice of Puto Bumbong or Bibingka, Kakanin, and Sago’t Gulaman.' },
  { name: 'Photoshoots', image: '/experiences/PhotoShoots/Photoshoot.jpg', description: 'Find yourselves a world away from busy Quezon City while taking enchanting photographs with a touch of nostalgia.' },
];
const blankForm = { name: '', age: '', address: '', email: '', contactNumber: '', eventType: 'Tour and Dine', guestCount: '', eventDate: '' };

function ExperiencesPage() {
  const [searchParams] = useSearchParams();
  const type = searchParams.get('type');
  const isPrenup = type === 'prenup';
  const isPhotoView = isPrenup || type === 'photoshoots';

  const pageTitle = isPrenup
    ? 'Prenup Photoshoots'
    : isPhotoView ? 'Photoshoots' : 'Heritage Experiences';

  const defaultExperience = isPhotoView
    ? 'Photoshoots'
    : 'Tour and Dine';

  const displayedExperiences = isPhotoView
    ? experiences.filter(item => item.name === 'Photoshoots')
    : experiences;
  // This state stores the selected experience and the visitor information entered in the inquiry form.
  const [form, setForm] = useState({
    ...blankForm,
    eventType: defaultExperience,
  });

  useEffect(() => {
    setForm(current => ({
      ...current,
      eventType: defaultExperience,
    }));
  }, [defaultExperience]);
  // This state prevents accidental duplicate form submissions while the request is underway.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state presents a clear success or error message after the visitor submits the form.
  const [message, setMessage] = useState('');

  function selectExperience(name) {
    setForm((current) => ({ ...current, eventType: name }));
    document.getElementById('experience-inquiry')?.scrollIntoView({ behavior: 'smooth' });
  }

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function sendInquiry(event) {
    event.preventDefault();
    setMessage('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !/^[+\d][\d\s()-]{6,24}$/.test(form.contactNumber)) {
      setMessage('Enter a valid email address and contact number.');
      return;
    }
    setIsSubmitting(true);
    try {
      await submitInquiry(form);
      setMessage('Thank you. Your inquiry has been sent.');
      setForm({ ...blankForm, eventType: defaultExperience });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <article className="experiences-page">
      <Helmet>
        <title>{pageTitle} | Las Casas Quezon City</title>
        <meta name="description" content="Discover Tour and Dine and heritage-inspired photoshoot experiences at Las Casas Quezon City." />
        <meta property="og:title" content="Experiences | Las Casas Quezon City" />
        <meta property="og:description" content="Discover heritage-inspired experiences at Las Casas Quezon City." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <CinematicPageHero
  video="/videos/lcqc-heritage-hero.mp4"
  poster="/videos/lcqc-heritage-hero.webp"
>
  <p className="eyebrow">Make a day of it</p><h1>{pageTitle}</h1><p>Slow down, celebrate, and make memories in the heart of Quezon City.</p><a className="lcqc-guest-action" href="#experience-inquiry">Plan Your Experience</a>
</CinematicPageHero>
      <section className="experience-list" aria-label="Available experiences">
        {displayedExperiences.map((experience, index) => <article className="experience-card" key={experience.name}><img src={experience.image} alt={`${experience.name} at Las Casas Quezon City`} width="1200" height="800" loading={index ? 'lazy' : 'eager'} /><div><h2>{experience.name}</h2><p>{experience.description}</p><button type="button" onClick={() => selectExperience(experience.name)}>Inquire about {experience.name}</button></div></article>)}
      </section>
      <section className="experience-form" id="experience-inquiry" aria-labelledby="experience-inquiry-heading"><div><p className="eyebrow">Plan your visit</p><h2 id="experience-inquiry-heading">Make an inquiry</h2><p>For inquiries and reservations, call <a href="tel:+639171366796">+63 917 136 6796</a> or email <a href="mailto:contact@lascasasqc.com">contact@lascasasqc.com</a>.</p><p><strong>Photoshoot inquiries:</strong> <a href="tel:+639209495531">+63 920 949 5531</a></p></div><form onSubmit={sendInquiry}><label>Name<input name="name" value={form.name} onChange={updateForm} minLength="1" maxLength="100" required autoComplete="name" /></label><label>Age<input name="age" type="number" value={form.age} onChange={updateForm} min="1" max="120" required /></label><label>Address<input name="address" value={form.address} onChange={updateForm} minLength="1" maxLength="250" required autoComplete="street-address" /></label><label>Email<input name="email" type="email" value={form.email} onChange={updateForm} required autoComplete="email" /></label><label>Contact number<input name="contactNumber" type="tel" value={form.contactNumber} onChange={updateForm} required autoComplete="tel" /></label><label>Experience<select name="eventType" value={form.eventType} onChange={updateForm}>{displayedExperiences.map((experience) => <option key={experience.name}>{experience.name}</option>)}</select></label><label>Number of guests<input name="guestCount" type="number" value={form.guestCount} onChange={updateForm} min="1" max="10000" required /></label><label>Preferred date<input name="eventDate" type="date" value={form.eventDate} onChange={updateForm} required /></label>{message && <p role="status" className="form-status">{message}</p>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Sending inquiry...' : 'Send inquiry'}</button></form></section>
      {/* TODO(verify against live site): confirm reCAPTCHA enforcement and the configured inquiry recipient before launch. */}
    </article>
  );
}

export default ExperiencesPage;
