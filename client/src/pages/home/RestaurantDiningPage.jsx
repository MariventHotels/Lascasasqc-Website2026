import { Helmet } from 'react-helmet-async';
import './styles/RestaurantDiningPage.css';

const restaurants = [
  { name: 'Kusina ni Nanay Maria', image: '/dining/Kusina/Kusina1.jpg', description: ['Celebrating Pinoy classics, Kusina ni Nanay Maria presents a contemporary and interesting take on familiar flavors close to home, made with quality ingredients.', 'Perfect for family gatherings, special events, or a simple dine-out, this haven will surely make hearts flutter and tummies full.'] },
  { name: 'Muni-Muni Bar & Cafe', image: '/dining/Private/cocktails-pdining.jpg', description: ['Relax at Muni-Muni Bar & Cafe, offering an extensive range of drinks fit for any occasion.', 'Coming soon.'] },
];

function RestaurantDiningPage() {
  return (
    <article className="restaurant-page">
      <Helmet>
        <title>Restaurant Dining | Las Casas Quezon City</title>
        <meta name="description" content="Explore Filipino and Italian restaurant dining, plus bar and cafe offerings, at Las Casas Quezon City." />
        <meta property="og:title" content="Restaurant Dining | Las Casas Quezon City" />
        <meta property="og:description" content="Explore restaurant dining at Las Casas Quezon City." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <header className="restaurant-hero">
        <img src="/homepage/cover/food-web hero.jpg" 
          alt="Restaurant dining at Las Casas Quezon City" 
          width="1920" height="800" fetchPriority="high" 
        />
          <div className='restaurant-hero-content'>
            <p className="eyebrow">Gather around the table</p>
            <h1 className='restaurant-title'>Restaurant Dining</h1>
            <p className='restaurant-desc'>Explore familiar Filipino flavors, Italian favorites, and inviting spaces for dining with the people you love.</p>
          </div>
      </header>

      <section className="restaurant-list" aria-label="Restaurants">
        {restaurants.map((restaurant, index) => 
        <article className="restaurant-card" key={restaurant.name}>
          <img src={restaurant.image} alt={`${restaurant.name} dining area`} 
          width="1200" height="800" loading={index ? 'lazy' : 'eager'} 
          />
          <div>
            <h2>{restaurant.name}</h2>
            {restaurant.description.map((paragraph) => 
            <p key={paragraph}>{paragraph}</p>)}
          </div>
        </article>)}
      </section>

      <aside className="restaurant-contact">
        <h2>Reservations and inquiries
        </h2>
        <p>The team is available daily from 11am to 9pm. Call 
          <a href="tel:+639563469582">+63 956 346 9582</a>.
          </p>
          </aside>
      {/* TODO(verify against live site): confirm current menu availability, restaurant operating hours, reservation workflow, and whether the external downloadable menu should be restored. */}
    </article>
  );
}

export default RestaurantDiningPage;
