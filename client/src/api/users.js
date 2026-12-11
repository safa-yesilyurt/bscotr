import { apiRequest } from './client';

export function normalizeUser(user) {
  if (!user) return user;
  const roles = user.roles || (user.role ? [user.role] : []);
  return {
    ...user,
    firstName: user.firstName ?? user.name ?? '',
    lastName: user.lastName ?? user.surname ?? '',
    phone: user.phone ?? user.telephoneNumber ?? '',
    roles,
  };
}

function toUserRequest(user) {
  return {
    name: user.firstName !== undefined ? user.firstName : user.name,
    surname: user.lastName !== undefined ? user.lastName : user.surname,
    telephoneNumber: user.phone !== undefined ? user.phone : user.telephoneNumber,
    address: user.address,
    city: user.city,
    district: user.district,
    postalCode: user.postalCode,
    newPassword: user.newPassword || null,
  };
}

export async function getCurrentUser() {
  return normalizeUser(await apiRequest('/api/users/me'));
}

export async function getAllUsers() {
  const users = await apiRequest('/api/users');
  return Array.isArray(users) ? users.map(normalizeUser) : users;
}

export async function updateUser(id, payload) {
  return normalizeUser(await apiRequest(`/api/users/${id}`, {
    method: 'PUT',
    body: toUserRequest(payload),
  }));
}

export async function updateCurrentUser(payload) {
  return normalizeUser(await apiRequest('/api/users/me', {
    method: 'PUT',
    body: toUserRequest(payload),
  }));
}

export async function updateMarketingPreference(allowed) {
  return normalizeUser(await apiRequest('/api/users/me/marketing-preference', {
    method: 'PATCH',
    body: { allowed },
  }));
}

export function deleteUser(id) {
  return apiRequest(`/api/users/${id}`, {
    method: 'DELETE',
  });
}

export function deleteCurrentUser() {
  return apiRequest('/api/users/me', {
    method: 'DELETE',
  });
}
