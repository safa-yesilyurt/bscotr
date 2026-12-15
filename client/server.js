import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const port = Number(process.env.PORT || 3000);
const apiOrigin = (process.env.API_ORIGIN || 'http://localhost:8080').replace(/\/+$/, '');
const template = await readFile(new URL('./dist/index.html', import.meta.url), 'utf8');
const renderer = await import('./dist-ssr/entry-server.js');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function setMeta(html, attribute, key, value) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp(`<meta(?=[^>]*\\b${attribute}=["']${escapedKey}["'])[^>]*>`, 'i');
  return html.replace(matcher, (tag) => {
    const content = `content="${escapeHtml(value)}"`;
    return /\bcontent=["'][^"']*["']/i.test(tag)
      ? tag.replace(/\bcontent=["'][^"']*["']/i, content)
      : tag.replace(/\/?>$/, ` ${content}>`);
  });
}

function setCanonical(html, url) {
  return html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${escapeHtml(url)}">`);
}

function setTitle(html, title) {
  return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
}

async function fetchJson(path) {
  const response = await fetch(`${apiOrigin}${path}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`SSR data request ${path} failed with HTTP ${response.status}`);
  }
  return response.json();
}

function makeProductSchema(product, canonicalUrl) {
  const imageUrls = product.images?.length
    ? product.images.map((image) => new URL(renderer.normalizeProduct({ ...product, images: [image] }).imageUrl, 'https://bsco.tr').href)
    : [new URL(product.imageUrl || renderer.DEFAULT_SEO_IMAGE, 'https://bsco.tr').href];
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: imageUrls,
    sku: product.id,
    brand: { '@type': 'Brand', name: 'BS Collection' },
    ...(Number(product.reviewCount) > 0 && Number.isFinite(Number(product.averageRating)) && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: Number(product.averageRating).toFixed(1),
        reviewCount: Number(product.reviewCount),
        bestRating: '5',
        worstRating: '1',
      },
    }),
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'TRY',
      price: Number(product.discountPrice || product.price).toFixed(2),
      availability: Object.values(product.stock || {}).some((quantity) => Number(quantity) > 0)
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
}

function makePageSchema(path, seo) {
  const pageType = path === '/about'
    ? 'AboutPage'
    : path === '/collection'
      ? 'CollectionPage'
      : 'WebPage';
  return {
    '@context': 'https://schema.org',
    '@type': pageType,
    name: seo.title,
    description: seo.description,
    url: `https://bsco.tr${path}`,
    inLanguage: 'tr-TR',
    isPartOf: { '@type': 'WebSite', name: 'BS Collection', url: 'https://bsco.tr/' },
  };
}

function renderHtml(path, markup, initialData, seo, product) {
  const canonicalPath = product?.canonicalPath || path;
  const canonicalUrl = `https://bsco.tr${canonicalPath === '/' ? '/' : canonicalPath}`;
  const title = initialData.productError
    ? 'BS Collection | Ürün bulunamadı'
    : product
      ? `BS Collection | ${product.name}`
      : seo.title;
  const description = product
    ? `${product.name} | ${product.description?.trim() || 'BS Collection abiye ve gece elbisesi koleksiyonundan özel tasarım.'}`.slice(0, 155)
    : seo.description;
  const imageUrl = product?.imageUrl
    ? new URL(product.imageUrl, 'https://bsco.tr').href
    : renderer.DEFAULT_SEO_IMAGE;
  let html = setTitle(template, title);
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:url', canonicalUrl);
  html = setMeta(html, 'property', 'og:type', product ? 'product' : 'website');
  html = setMeta(html, 'property', 'og:image', imageUrl);
  html = setMeta(
    html,
    'name',
    'robots',
    initialData.productError ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'
  );
  html = setMeta(html, 'name', 'twitter:title', title);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'twitter:image', imageUrl);
  html = initialData.productError
    ? html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, '')
    : setCanonical(html, canonicalUrl);
  const schema = product ? makeProductSchema(product, canonicalUrl) : makePageSchema(path, seo);
  if (!initialData.productError) {
    html = html.replace('</head>', `<script type="application/ld+json">${safeJson(schema)}</script></head>`);
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${markup}</div>`);
  html = html.replace(
    '</body>',
    `<script>window.__BSCO_INITIAL_DATA__=${safeJson(initialData)};</script></body>`
  );
  return html;
}

async function handleRequest(request, response) {
  const requestUrl = new URL(request.url || '/', 'http://localhost');
  const path = requestUrl.pathname.replace(/\/+$/, '') || '/';
  if (path === '/healthz') {
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('ok');
    return;
  }
  const isProductPage = /^\/product\/[^/]+$/.test(path);
  if (!['/', '/collection', '/about'].includes(path) && !isProductPage) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  const [productsResponse, siteContent] = await Promise.all([
    fetchJson('/api/products'),
    fetchJson('/api/site-content'),
  ]);
  if (!Array.isArray(productsResponse)) {
    throw new Error('SSR products response was not an array');
  }
  const products = productsResponse.map(renderer.normalizeProduct);
  let product = null;
  let productError = '';
  if (isProductPage) {
    const slug = path.split('/').pop();
    const matched = products.find((item) => renderer.getProductSlug(item, products) === slug);
    const legacyId = renderer.getProductIdFromSlug(slug);
    product = matched || (legacyId
      ? products.find((item) => item.id.toLowerCase().startsWith(legacyId.toLowerCase()))
      : null);
    if (product) {
      product = {
        ...product,
        slug,
        canonicalPath: renderer.getProductPath(product, products),
      };
    } else {
      productError = 'Ürün bulunamadı.';
    }
  }
  const cookie = request.headers.cookie || '';
  const initialData = {
    products,
    product,
    productError,
    siteContent: siteContent || {},
    showIntro: !/(?:^|;\s*)bsco-intro-seen=true(?:;|$)/.test(cookie),
  };
  const markup = renderer.render(`${path}${requestUrl.search}`, initialData);
  const seo = renderer.SEO_ROUTES[path] || renderer.SEO_ROUTES['/'];
  const html = renderHtml(path, markup, initialData, seo, product);
  response.writeHead(productError ? 404 : 200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(html);
}

createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error('SSR request failed:', error);
    if (!response.headersSent) {
      response.writeHead(502, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
    }
    response.end('Page content is temporarily unavailable.');
  });
}).listen(port, '0.0.0.0', () => {
  console.log(`SSR server listening on ${port}`);
});
