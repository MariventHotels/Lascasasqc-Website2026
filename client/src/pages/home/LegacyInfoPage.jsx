import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const pageContent = {
  about: {
    eyebrow: 'Las Casas Quezon City',
    title: 'About Las Casas Quezon City',
    description: 'Learn about Las Casas Quezon City and its heritage-inspired setting for dining, events, and celebrations.',
    body: 'Discover the stories, spaces, and experiences that make Las Casas Quezon City a distinctive place to gather.',
    action: { to: '/Home/OurStory', label: 'Explore our story' },
  },
  contact: {
    eyebrow: 'Get in touch',
    title: 'Contact Las Casas Quezon City',
    description: 'Contact Las Casas Quezon City for inquiries, reservations, and event planning.',
    body: 'For inquiries and reservations, our team is ready to help you plan your visit or event.',
    action: { to: '/Home/ContactUs', label: 'Contact the team' },
  },
  error: {
    eyebrow: 'Something went wrong',
    title: 'We could not load that page',
    description: 'An error occurred while loading a Las Casas Quezon City page.',
    body: 'Please try again, or return to the homepage to continue exploring Las Casas Quezon City.',
    action: { to: '/', label: 'Return to homepage' },
  },
};

function LegacyInfoPage({ type }) {
  const content = pageContent[type];
  return <article className="route-placeholder"><Helmet><title>{content.title} | Las Casas QC</title><meta name="description" content={content.description} /><meta property="og:title" content={content.title} /><meta property="og:description" content={content.description} /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary" /></Helmet><p className="eyebrow">{content.eyebrow}</p><h1>{content.title}</h1><p>{content.body}</p>{type === 'contact' && <p><a href="tel:+639171366796">+63 917 136 6796</a><br /><a href="mailto:contact@lascasasqc.com">contact@lascasasqc.com</a></p>}<p><Link to={content.action.to}>{content.action.label}</Link></p>{/* TODO(verify against live site): the legacy About and Contact Razor views contain default ASP.NET sample copy, so current brand content is reconstructed from the converted site pages. */}</article>;
}

export default LegacyInfoPage;
