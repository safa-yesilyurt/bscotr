import {
  API_BASE,
  apiRequest,
  getApiErrorMessage,
  getStoredToken,
  ApiError,
  resolveMediaUrl,
} from './client';

export function getSiteContent() {
  return apiRequest('/api/site-content', { auth: false });
}

export function updateSiteContent(content) {
  return apiRequest('/api/admin/site-content', {
    method: 'PUT',
    body: content,
  });
}

export function resetSiteContent() {
  return apiRequest('/api/admin/site-content/reset', { method: 'POST' });
}

export function submitContactMessage(payload) {
  return apiRequest('/api/contact', {
    method: 'POST',
    body: payload,
  });
}

export function getMyMessages() {
  return apiRequest('/api/contact/mine');
}

export async function uploadMedia(file) {
  const formData = new FormData();
  formData.append('file', file);
  const headers = {};
  const token = getStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}/api/admin/media`, {
      method: 'POST',
      headers,
      body: formData,
    });
  } catch {
    throw new ApiError('Sunucuya bağlanılamadı. Backend servisinin çalıştığından emin olun.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  let payload = null;
  try {
    payload = contentType.includes('application/json')
      ? await response.json()
      : { message: await response.text() };
  } catch {
    payload = null;
  }
  if (!response.ok) {
    throw new ApiError(
      getApiErrorMessage(response.status, '/api/admin/media', Boolean(token)),
      response.status,
      payload
    );
  }
  return {
    ...payload,
    path: payload?.url,
    url: resolveMediaUrl(payload?.url),
  };
}
