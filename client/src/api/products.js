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
    images: product.images || [],
    sizesAndStocks: product.stock || product.sizesAndStocks,
  };
}

export async function getProducts() {
  const products = await apiRequest('/api/products', { auth: false });
  return Array.isArray(products) ? products.map(normalizeProduct) : products;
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
