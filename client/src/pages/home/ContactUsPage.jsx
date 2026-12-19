import { Helmet } from 'react-helmet-async';
import './styles/ContactUsPage.css';

const contactTeams = [
  {
    title: 'Restaurant Reservations',
    hours: 'Open from 9am to 6pm',
    phones: ['+63 945 827 1932'],
    email: 'contact@lascasasqc.com'
  },
  {
    title: 'Weddings & Photoshoots',
    hours: 'Open from 11am to 9pm',
    phones: ['+63 920 949 5531'],
    email: 'maritoniesamlero@lascasasfilipinas.com'
  },
  {
    title: 'Corporate & Government Events',
    hours: 'Open from 11am to 10pm',
    phones: [
      '+63 910 485 0380',
      '+63 926 676 7516',
      '+63 945 827 1933'
    ],
    email: 'contact@lascasasqc.com'
  },
  {
    title: 'Baptismal Events',
    hours: '',
    phones: ['+63 945 827 1931'],
    email: ''
  },
  {
    title: 'Social Events',
    hours: 'Open from 11am to 6pm',
    phones: ['+63 905 289 5531'],
    email: 'maritoniesamlero@lascasasfilipinas.com'
  },
  {
    title: 'Private Dining',
    hours: 'Open from 10am to 7pm',
    phones: ['+63 938 822 4522'],
    email: 'privatedining@lascasasqc.com'
  },
  {
    title: 'General Inquiries',
    hours: '',
    phones: [],
    email: 'contact@lascasasqc.com'
  }
];

function ContactUsPage() {
  return <article className="contact-page"><Helmet><title>Contact Us | Las Casas Quezon City</title><meta name="description" content="Contact Las Casas Quezon City for restaurant reservations, weddings, corporate events, and private dining." /><meta property="og:title" content="Contact Us | Las Casas Quezon City" /><meta property="og:description" content="Contact Las Casas Quezon City for reservations and events." /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary_large_image" /></Helmet><header className="contact-hero"><img src="/homepage/cover/REDEFINE-4014.jpg" alt="Las Casas Quezon City" width="1920" height="800" fetchPriority="high" /><div><p className="eyebrow">We would love to hear from you</p><h1>Contact Us</h1></div></header><section className="contact-team-section" aria-label="Contact departments">{contactTeams.map((team) => <article className="contact-team" key={team.title}><h2>{team.title}</h2>{team.hours && <p>{team.hours}</p>}
{team.phones.map((phone) => (
  <p key={phone}>
    <a href={`tel:${phone.replace(/\s/g, '')}`}>
      {phone}
    </a>
  </p>
))}
{team.email && (
  <p>
    <a href={`mailto:${team.email}`}>
      {team.email}
    </a>
  </p>
)}</article>)}</section><section className="transport-section" aria-labelledby="transport-heading"><header><p className="eyebrow">Find us</p><h2 id="transport-heading">Transportation</h2><p>Las Casas Filipinas de Acuzar - Quezon City is located at 134 Fernando Poe Jr. Avenue, San Francisco del Monte, Metro Manila, Philippines.</p></header><div className="transport-grid"><iframe title="Map showing Las Casas Quezon City" src="https://maps.google.com/maps?q=las%20casas%20quezon%20city&t=&z=13&ie=UTF8&iwloc=&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /><div><h3>From Manila</h3><p><strong>Jeep:</strong> Take the jeep going to Muñoz until you reach LCQC along Roosevelt Avenue.</p><p><strong>Bus or UV Express:</strong> Take a Litex or SM Fairview route. At Pantranco, take the jeep going to Muñoz, or take a tricycle beside FisherMall.</p><h3>From Monumento</h3><p><strong>LRT Line 1:</strong> Travel to Roosevelt Station, then take the jeep in front of Muñoz Market going to Pantranco.</p><p><strong>EDSA Carousel:</strong> Travel to Roosevelt Avenue, then take the jeep in front of Muñoz Market going to Pantranco.</p><h3>From Cubao</h3><p><strong>MRT Line 3:</strong> Travel to Quezon Avenue Station, take the EDSA Carousel to Roosevelt Avenue Station, then continue by jeep toward Pantranco.</p><p><strong>Jeep:</strong> From Cubao Crossing, take the Roces Avenue-Pantranco jeep, then change to a Muñoz-bound jeep at Pantranco.</p></div></div></section>{/* TODO(verify against live site): confirm all department phone numbers, email addresses, opening hours, map location, and whether the Instagram widget should be reintroduced with a consent-reviewed provider. */}</article>;
}

export default ContactUsPage;
