import { apiRequest, resolveMediaUrl } from './client';

export function normalizeProduct(product) {
  if (!product) return product;
  return {
    ...product,
    imageUrl: resolveMediaUrl(product.images?.[0]),
    stock: product.stock || product.sizesAndStocks || {},
  };
}

function getBaseProductSlug(name) {
  const slug = String(name || 'urun')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'urun';
}

export function getProductSlug(product, products = []) {
  const slug = getBaseProductSlug(product?.name);
  const matchingProducts = products.filter((item) => getBaseProductSlug(item.name) === slug);
  return matchingProducts.length > 1 ? `${slug}-${product.id.slice(0, 8)}` : slug;
}

export function getProductPath(product, products = []) {
  return `/product/${getProductSlug(product, products)}`;
}

export function getProductIdFromSlug(slug) {
  const legacyMatch = String(slug || '').match(
    /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
  );
  if (legacyMatch) return legacyMatch[1];
  const match = String(slug || '').match(
    /-([0-9a-f]{8})$/i
  );
  return match?.[1] || null;
}

function toProductRequest(product) {
  return {
    name: product.name,
    description: product.description,
    price: product.price,
    discountPrice: product.discountPrice || null,
    images: product.images || [],
    sizesAndStocks: product.stock || product.sizesAndStocks,
  };
}

export async function getProducts({ refresh = false } = {}) {
  const cacheKey = 'bsco_products_cache';
  let cached = null;
  try {
    const stored = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    cached = Array.isArray(stored?.data)
      && stored.data.every((product) => Number.isFinite(Number(product.unitsSold)))
      ? stored
      : null;
  } catch {
    // Ignore malformed cache data.
  }

  let etag = null;
  const response = await apiRequest('/api/products', {
    auth: false,
    allowNotModified: true,
    headers: !refresh && cached?.etag ? { 'If-None-Match': cached.etag } : {},
    onResponse: (result) => {
      etag = result.headers.get('ETag');
    },
  });
  if (response?.notModified && cached) {
    return cached.data.map(normalizeProduct);
  }
  if (response?.notModified) {
    return getProducts({ refresh: true });
  }

  const products = response;
  const normalized = Array.isArray(products) ? products.map(normalizeProduct) : products;
  if (Array.isArray(products)) {
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ etag, data: products }));
    } catch {
      // Ignore storage quota errors.
    }
  }
  return normalized;
}

export async function getProduct(id) {
  return normalizeProduct(await apiRequest(`/api/products/${id}`, { auth: false }));
}

export async function createProduct(payload) {
  const product = await apiRequest('/api/products', {
    method: 'POST',
    body: toProductRequest(payload),
  });
  invalidateProductCache();
  return normalizeProduct(product);
}

export async function updateProduct(id, payload) {
  const product = await apiRequest(`/api/products/${id}`, {
    method: 'PUT',
    body: toProductRequest(payload),
  });
  invalidateProductCache();
  return normalizeProduct(product);
}

export async function deactivateProduct(id) {
  const result = await apiRequest(`/api/products/${id}`, {
    method: 'DELETE',
  });
  invalidateProductCache();
  return result;
}

export function invalidateProductCache() {
  try {
    localStorage.removeItem('bsco_products_cache');
  } catch {
    // Ignore unavailable browser storage.
  }
}
