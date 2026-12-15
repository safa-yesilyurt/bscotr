import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_SEO_IMAGE, NO_INDEX_ROUTES, SEO_ROUTES } from '../src/seo.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const outputDirectory = path.resolve(scriptDirectory, '../dist');

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function setTagAttribute(html, selector, attribute, value) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagPattern = new RegExp(`<meta\\s+${escapedSelector}(?:\\s|>)[^>]*>`);
  const escapedValue = escapeHtml(value);
  if (tagPattern.test(html)) {
    return html.replace(tagPattern, (tag) => {
      const attributePattern = new RegExp(`\\s${attribute}="[^"]*"`);
      return attributePattern.test(tag)
        ? tag.replace(attributePattern, ` ${attribute}="${escapedValue}"`)
        : tag.replace(/>$/, ` ${attribute}="${escapedValue}">`);
    });
  }
  return html.replace('</head>', `  <meta ${selector} ${attribute}="${escapedValue}">\n</head>`);
}

function applyPageMetadata(html, route, seo) {
  const canonicalUrl = `https://bsco.tr${route === '/' ? '/' : route}`;
  const shouldIndex = !NO_INDEX_ROUTES.includes(route);
  let page = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(seo.title)}</title>`);
  const tags = [
    ['name="description"', 'content', seo.description],
    ['name="robots"', 'content', shouldIndex ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'],
    ['property="og:title"', 'content', seo.title],
    ['property="og:description"', 'content', seo.description],
    ['property="og:url"', 'content', canonicalUrl],
    ['property="og:image"', 'content', DEFAULT_SEO_IMAGE],
    ['property="og:image:alt"', 'content', 'BS Collection özel tasarım abiye koleksiyonu'],
    ['name="twitter:title"', 'content', seo.title],
    ['name="twitter:description"', 'content', seo.description],
    ['name="twitter:image"', 'content', DEFAULT_SEO_IMAGE],
  ];
  for (const [selector, attribute, value] of tags) {
    page = setTagAttribute(page, selector, attribute, value);
  }

  if (shouldIndex) {
    page = page.replace(
      /<link rel="canonical" href="[^"]*">/,
      `<link rel="canonical" href="${canonicalUrl}">`
    );
    const pageType = route === '/about' ? 'AboutPage' : route === '/collection' ? 'CollectionPage' : 'WebPage';
    const schema = {
      '@context': 'https://schema.org',
      '@type': pageType,
      name: seo.title,
      description: seo.description,
      url: canonicalUrl,
      inLanguage: 'tr-TR',
      isPartOf: { '@type': 'WebSite', name: 'BS Collection', url: 'https://bsco.tr/' },
    };
    page = page.replace(
      '</head>',
      `  <script type="application/ld+json" data-page-schema="true">${JSON.stringify(schema)}</script>\n</head>`
    );
  } else {
    page = page.replace(/\s*<link rel="canonical" href="[^"]*">/, '');
  }
  return page;
}

const template = await readFile(path.join(outputDirectory, 'index.html'), 'utf8');
const routes = {
  ...SEO_ROUTES,
  '/account': { title: 'BS Collection | Hesabım', description: 'BSCO müşteri hesabı.' },
  '/admin': { title: 'BS Collection | Yönetim', description: 'BSCO yönetim paneli.' },
  '/unsubscribe': { title: 'BS Collection | E-posta aboneliği', description: 'BSCO e-posta abonelik tercihleri.' },
};

for (const [route, seo] of Object.entries(routes)) {
  if (route === '/') continue;
  const routeDirectory = path.join(outputDirectory, route.slice(1));
  await mkdir(routeDirectory, { recursive: true });
  await writeFile(
    path.join(routeDirectory, 'index.html'),
    applyPageMetadata(template, route, seo),
    'utf8'
  );
}
