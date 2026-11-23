import { apiRequest } from './client';

export function getNotifications() {
  return apiRequest('/api/notifications');
}

export function getUnreadNotificationCount() {
  return apiRequest('/api/notifications/unread-count');
}

export function markNotificationRead(id) {
  return apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
}

export function markAllNotificationsRead() {
  return apiRequest('/api/notifications/read-all', { method: 'PATCH' });
}
