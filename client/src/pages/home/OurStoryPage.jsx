import { Helmet } from 'react-helmet-async';
import './styles/OurStoryPage.css';

const storyParagraphs = [
  'Las Casas Filipinas de Acuzar Quezon City is the first venture of Marivent Hotels and Resorts Inc. under the Las Casas Heritage Collection.',
  'It first opened its doors to the public in February 2018. Las Casas Quezon City aligns with Las Casas Filipinas de Acuzar in Bagac, Bataan in its patriotic advocacy of preserving and restoring Spanish-Filipino houses built in the 18th-century era.',
  'You need not take long rides and travel to witness the brand’s promise of serene wonders. Las Casas Quezon City serves as an extension of the Filipino craftsmanship that the brand practices.',
  'Situated in the heart of Quezon City along Roosevelt Avenue, Las Casas Filipinas de Acuzar - Quezon City is your Heritage Haven in the Heart of Metro. It is an events space, restaurant, and museum that brings the well-loved Las Casas experience from Bataan into the city.',
];

function OurStoryPage() {
  return (
    <article className="our-story-page">
      <Helmet>
        <title>Our Story | Las Casas Quezon City</title>
        <meta name="description" content="Discover the heritage story behind Las Casas Quezon City, an events space, restaurant, and museum in the heart of Metro Manila." />
        <meta property="og:title" content="Our Story | Las Casas Quezon City" />
        <meta property="og:description" content="Discover the heritage story behind Las Casas Quezon City." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <section className="our-story-hero" aria-labelledby="our-story-heading">
        <div className="our-story-image-wrap">
          <picture>
            <img
              src="/ourstory/LCQC entrance_compress(2).jpg"
              alt="The entrance of Las Casas Quezon City"
              width="5472"
              height="3648"
              fetchPriority="high"
            />
          </picture>
        </div>
        <div className="our-story-copy">
          <p className="eyebrow">Las Casas Heritage Collection</p>
          <h1 id="our-story-heading">Our Story</h1>
          {storyParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </section>
      {/* TODO(verify against live site): the Razor view displayed a server-triggered “Let's stay connected” modal. Its trigger and purpose cannot be determined without the missing controller source. */}
    </article>
  );
}

export default OurStoryPage;
