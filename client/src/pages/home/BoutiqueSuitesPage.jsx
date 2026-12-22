import CinematicPageHero from "../../components/ui/CinematicPageHero.jsx";
import { Link } from "react-router-dom";
import { Helmet } from 'react-helmet-async';
import './styles/BoutiqueSuitesPage.css';

const suiteImages = [
  '/Botique/LCQC Rooms1.jpg',
  '/Botique/LCQC Rooms2.jpg',
  '/Botique/LCQC Rooms3.jpg',
  '/Botique/LCQC Rooms4.jpg',
];

function BoutiqueSuitesPage() {
  return (
    <article className="boutique-page">
      <Helmet>
        <title>Boutique Suites | Las Casas Quezon City</title>
        <meta name="description" content="Discover Casa Boix, a heritage house at Las Casas Quezon City planned for museum and wedding-rental spaces." />
        <meta property="og:title" content="Boutique Suites | Las Casas Quezon City" />
        <meta property="og:description" content="Discover Casa Boix at Las Casas Quezon City." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <CinematicPageHero
  video="/videos/lcqc-suites-hero.mp4"
  poster="/videos/lcqc-suites-hero.webp"
>
  <p className="eyebrow">A heritage stay</p>
        <h1>Boutique Suites</h1>
</CinematicPageHero>
      <section className="boutique-feature" aria-labelledby="casa-boix-heading">
        <div className="boutique-gallery" aria-label="Casa Boix gallery">
          {suiteImages.map((image, index) => <img key={image} src={image} alt={`Casa Boix room ${index + 1}`} width="1200" height="800" loading={index ? 'lazy' : 'eager'} />)}
        </div>
        <div className="boutique-copy">
          <p className="eyebrow">Casa Boix</p>
          <h2 id="casa-boix-heading">A home with a continuing story</h2>
          <p>Sometimes called the Teotico House, the original Casa Boix still stands on A. Bautista Street, formerly Barbosa Street, in Quiapo, Manila.</p>
          <p>Casa Boix at Las Casas will soon house one of the museums on the ground floor. A separate stair access will lead to the second floor, where four rooms are planned for wedding rentals.</p>
          <Link className="lcqc-guest-action" to="/Home/ContactUs">
            Inquire About Casa Boix
          </Link>
        </div>
      </section>
      {/* TODO(verify against live site): confirm whether the planned museum and wedding-rental rooms are now open, and add live availability only after a booking system is selected. */}
    </article>
  );
}

export default BoutiqueSuitesPage;
