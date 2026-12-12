import { apiRequest, resolveMediaUrl } from './client';

export function normalizeProduct(product) {
  if (!product) return product;
  return {
    ...product,
    imageUrl: resolveMediaUrl(product.images?.[0]),
    stock: product.stock || product.sizesAndStocks || {},
  };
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
