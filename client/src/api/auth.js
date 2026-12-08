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
    },
    auth: false,
  });
}
