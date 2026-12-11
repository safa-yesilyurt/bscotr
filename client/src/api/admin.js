import { apiRequest } from './client';
import { normalizeProduct } from './products';
import { normalizeUser } from './users';

export function getAdminDashboard() {
  return apiRequest('/api/admin/dashboard');
}

export async function getAdminProducts() {
  const products = await apiRequest('/api/admin/products');
  return Array.isArray(products) ? products.map(normalizeProduct) : products;
}

export async function activateProduct(id) {
  return normalizeProduct(await apiRequest(`/api/admin/products/${id}/activate`, {
    method: 'PUT',
  }));
}

export function getAdminPurchases() {
  return apiRequest('/api/admin/orders').then(normalizeOrders);
}

export async function updatePurchaseStatus(id, status, trackingCode = null) {
  const order = await apiRequest(`/api/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: { status, trackingCode },
  });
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

export function getAdminComments() {
  return apiRequest('/api/admin/comments');
}

export function deleteAdminComment(id) {
  return apiRequest(`/api/admin/comments/${id}`, { method: 'DELETE' });
}

export function getAdminMessages() {
  return apiRequest('/api/admin/messages');
}

export function getAdminCoupons() {
  return apiRequest('/api/admin/coupons');
}

export function createAdminCoupon(payload) {
  return apiRequest('/api/admin/coupons', {
    method: 'POST',
    body: payload,
  });
}

export function updateAdminCoupon(id, payload) {
  return apiRequest(`/api/admin/coupons/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export function deleteAdminCoupon(id) {
  return apiRequest(`/api/admin/coupons/${id}`, {
    method: 'DELETE',
  });
}

export function getAdminCampaignTemplate() {
  return apiRequest('/api/admin/campaign');
}

export function saveAdminCampaignTemplate(template) {
  return apiRequest('/api/admin/campaign', {
    method: 'PUT',
    body: template,
  });
}

export function sendAdminCampaign() {
  return apiRequest('/api/admin/campaign/send', { method: 'POST' });
}

export function setAdminMessageRead(id, read) {
  return apiRequest(`/api/admin/messages/${id}/read?read=${Boolean(read)}`, { method: 'PUT' });
}

export function replyAdminMessage(id, reply) {
  return apiRequest(`/api/admin/messages/${id}/reply`, {
    method: 'PATCH',
    body: { reply },
  });
}

export function deleteAdminMessage(id) {
  return apiRequest(`/api/admin/messages/${id}`, { method: 'DELETE' });
}

export function updateAdminUser(id, user) {
  return apiRequest(`/api/admin/users/${id}`, {
    method: 'PUT',
    body: {
      name: user.firstName,
      surname: user.lastName,
      telephoneNumber: user.phone,
      address: user.address,
      city: user.city,
      district: user.district,
      postalCode: user.postalCode,
    },
  }).then(normalizeUser);
}

function normalizeOrders(orders) {
  return Array.isArray(orders)
    ? orders.map((order) => ({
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
      }))
    : orders;
}
