import { Helmet } from 'react-helmet-async';

function PlaceholderPage({ pageName }) {
  const title = pageName === 'Home' ? 'Las Casas Quezon City' : `${pageName} | Las Casas QC`;
  return (
    <article className="route-placeholder">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content="Las Casas Quezon City heritage dining, events, and experiences." />
      </Helmet>
      <p className="eyebrow">Migration foundation</p>
      <h1>{pageName}</h1>
      <p>This route is ready. Its original Razor content will be converted in a later per-page phase.</p>
    </article>
  );
}

export default PlaceholderPage;
