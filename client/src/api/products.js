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

export async function getProducts() {
  const cacheKey = 'bsco_products_cache';
  const cacheMaxAge = 5 * 60 * 1000;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (
      Array.isArray(cached?.data)
      && cached.data.every((product) => Number.isFinite(Number(product.unitsSold)))
      && Date.now() - Number(cached.timestamp) < cacheMaxAge
    ) {
      return cached.data.map(normalizeProduct);
    }
    if (Array.isArray(cached) && cached.every((product) => Number.isFinite(Number(product.unitsSold)))) {
      return cached.map(normalizeProduct);
    }
  } catch {
    // Ignore malformed cache data.
  }
  const products = await apiRequest('/api/products', { auth: false });
  const normalized = Array.isArray(products) ? products.map(normalizeProduct) : products;
  if (Array.isArray(products)) {
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: products }));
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
  return normalizeProduct(await apiRequest('/api/products', {
    method: 'POST',
    body: toProductRequest(payload),
  }));
}

export async function updateProduct(id, payload) {
  return normalizeProduct(await apiRequest(`/api/products/${id}`, {
    method: 'PUT',
    body: toProductRequest(payload),
  }));
}

export function deactivateProduct(id) {
  return apiRequest(`/api/products/${id}`, {
    method: 'DELETE',
  });
}
