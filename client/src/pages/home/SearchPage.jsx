import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import './styles/SearchPage.css';

const searchablePages = [
  { title: 'Our Story', description: 'The heritage story behind Las Casas Quezon City.', path: '/Home/OurStory', terms: 'history heritage casas collection' },
  { title: 'Weddings', description: 'Intimate, classic, signature, and grand wedding packages.', path: '/Home/Weddings', terms: 'wedding vows couples celebration venue' },
  { title: 'Social Events', description: 'Debuts, birthdays, baptisms, and despedida de soltera celebrations.', path: '/Home/SocialEvents', terms: 'birthday debut baptism party celebration' },
  { title: 'Restaurant Dining', description: 'Filipino restaurant, bar, and cafe dining experiences.', path: '/Home/RestaurantDining', terms: 'food kusina muni muni filipino restaurant bar cafe buffet' },
  { title: 'Private Dining', description: 'Private dining spaces for celebrations and small meetings.', path: '/Home/PrivateDining', terms: 'private dinner tea room casa monroy palanca castillo' },
  { title: 'Experiences', description: 'Tour and Dine and heritage-inspired photoshoots.', path: '/Home/Experiences', terms: 'tour photoshoot day tour experience' },
  { title: 'Activities & Event Spaces', description: 'Heritage-inspired spaces for gatherings and milestones.', path: '/Home/Activities', terms: 'chapel garden plaza casa juico event space' },
  { title: 'Meetings & Conferences', description: 'Corporate rooms and proposal requests for meetings.', path: '/Home/Meetings', terms: 'corporate conference frisco quezon juico meeting' },
  { title: 'Boutique Suites', description: 'Casa Boix heritage rooms and museum plans.', path: '/Home/BoutiqueSuites', terms: 'suite rooms casa boix hotel' },
  { title: 'Contact Us', description: 'Contact departments, directions, and transportation information.', path: '/Home/ContactUs', terms: 'contact address map phone email directions' },
  { title: 'Press', description: 'Archived press stories and media contact information.', path: '/Home/News', terms: 'news press media archive' },
];

function SearchPage() {
  // This state stores the visitor's search words as they type into the search field.
  const [query, setQuery] = useState('');
  // This state lets the page wait until form submission before presenting search results.
  const [hasSearched, setHasSearched] = useState(false);
  // This calculation filters only the migrated public-page index, replacing the missing legacy search database.
  const results = useMemo(() => { const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean); return words.length ? searchablePages.filter((page) => words.every((word) => `${page.title} ${page.description} ${page.terms}`.toLowerCase().includes(word))) : []; }, [query]);
  function search(event) { event.preventDefault(); setHasSearched(true); }
  return <article className="search-page"><Helmet><title>Search | Las Casas Quezon City</title><meta name="description" content="Search Las Casas Quezon City pages for events, dining, spaces, and experiences." /><meta property="og:title" content="Search | Las Casas Quezon City" /><meta property="og:description" content="Search Las Casas Quezon City pages." /><meta property="og:type" content="website" /><meta name="twitter:card" content="summary_large_image" /></Helmet><header className="search-intro"><p className="eyebrow">Explore Las Casas</p><h1>What are you looking for?</h1><form onSubmit={search}><label htmlFor="site-search">Search the site</label><div><input id="site-search" value={query} onChange={(event) => setQuery(event.target.value)} list="search-suggestions" placeholder="Try dining, weddings, tours, or contact" maxLength="100" /><button type="submit">Search</button></div><datalist id="search-suggestions">{['Dining', 'Weddings', 'Tours', 'Photoshoots', 'Private dining', 'Meetings', 'Contact', 'Heritage'].map((item) => <option key={item} value={item} />)}</datalist></form></header>{hasSearched && <section className="search-results" aria-live="polite"><h2>{results.length ? `Results for “${query.trim()}”` : 'No results found'}</h2>{results.length ? <div>{results.map((result) => <article key={result.path}><h3>{result.title}</h3><p>{result.description}</p><Link to={result.path}>Explore {result.title}</Link></article>)}</div> : <p>Try a broader term such as dining, weddings, events, or contact.</p>}</section>}{/* TODO(verify against live site): the original database-backed search included records unavailable in this package. Expand this client index or implement a CMS-backed search API as pages and content are added. */}</article>;
}

export default SearchPage;
