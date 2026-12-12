import { apiRequest } from './client';
import { normalizeUser } from './users';

export async function loginRequest(credentials) {
  const result = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: credentials,
    auth: false,
  });
  return {
    ...result,
    token: result.accessToken,
    user: normalizeUser(result.user),
  };
}

export function registerRequest(payload) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: {
      email: payload.email,
      password: payload.password,
      name: payload.firstName,
      surname: payload.lastName,
      telephoneNumber: payload.phone,
      marketingEmailsAllowed: Boolean(payload.marketingEmailsAllowed),
    },
    auth: false,
  });
}

export function requestPasswordReset(email) {
  return apiRequest('/api/auth/password-reset/request', {
    method: 'POST',
    body: { email },
    auth: false,
  });
}

export function validatePasswordReset(token) {
  const params = new URLSearchParams({ token });
  return apiRequest(`/api/auth/password-reset/validate?${params}`, {
    auth: false,
  });
}

export function confirmPasswordReset(token, newPassword) {
  return apiRequest('/api/auth/password-reset/confirm', {
    method: 'POST',
    body: { token, newPassword },
    auth: false,
  });
}
