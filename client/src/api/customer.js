import { apiRequest } from './client';
import { normalizeProduct } from './products';

function normalizeOrder(order) {
  return {
    ...order,
    total: order.total ?? order.totalAmount,
    items: (order.items || []).map((item) => ({
      ...item,
      product: item.product || {
        id: item.productId,
        name: item.productName,
        active: true,
      },
    })),
  };
}

function normalizeReview(review) {
  return {
    ...review,
    author: review.author || review.customerName || 'BSCO müşterisi',
  };
}

export function toggleFavorite(productId) {
  return apiRequest(`/api/favorites/${productId}`, {
    method: 'POST',
  });
}

export async function getFavorites() {
  const products = await apiRequest('/api/favorites');
  return Array.isArray(products) ? products.map(normalizeProduct) : products;
}

export async function getProductComments(productId) {
  const reviews = await apiRequest(`/api/products/${productId}/reviews`, { auth: false });
  return Array.isArray(reviews) ? reviews.map(normalizeReview) : reviews;
}

export async function getMyProductComment(productId) {
  const review = await apiRequest(`/api/products/${productId}/reviews/mine`);
  return review ? normalizeReview(review) : null;
}

export async function addProductComment(productId, payload) {
  return normalizeReview(await apiRequest(`/api/products/${productId}/reviews`, {
    method: 'POST',
    body: payload,
  }));
}

export async function updateProductComment(productId, payload) {
  return normalizeReview(await apiRequest(`/api/products/${productId}/reviews/mine`, {
    method: 'PUT',
    body: payload,
  }));
}

export function createPurchase(payload, authenticated = true) {
  return apiRequest('/api/orders', {
    method: 'POST',
    body: payload,
    auth: authenticated,
  }).then(normalizeOrder);
}

export function validateDiscountCoupon(code) {
  return apiRequest('/api/coupons/validate', {
    method: 'POST',
    body: { code },
    auth: false,
  });
}

export async function getPurchases() {
  const orders = await apiRequest('/api/orders');
  return Array.isArray(orders) ? orders.map(normalizeOrder) : orders;
}
