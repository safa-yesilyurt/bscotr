import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { AppProviders, AppShell } from './App';
import { DEFAULT_SEO_IMAGE, SEO_ROUTES } from './seo';
import { getProductIdFromSlug, getProductPath, getProductSlug, normalizeProduct } from './api/products';
import IntroAnimation from './components/IntroAnimation';

export {
  DEFAULT_SEO_IMAGE,
  SEO_ROUTES,
  getProductIdFromSlug,
  getProductPath,
  getProductSlug,
  normalizeProduct,
};

export function render(url, initialData) {
  return renderToString(
    <>
      {initialData.showIntro && <IntroAnimation onComplete={() => {}} />}
      <AppProviders initialData={initialData}>
      <StaticRouter location={url}>
          <AppShell />
      </StaticRouter>
      </AppProviders>
    </>
  );
}
