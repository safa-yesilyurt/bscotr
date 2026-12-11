import {
  API_BASE,
  apiRequest,
  getApiErrorMessage,
  getStoredToken,
  ApiError,
  resolveMediaUrl,
} from './client';

export function getSiteContent() {
  const cacheKey = 'bsco_site_content_cache';
  const cacheMaxAge = 5 * 60 * 1000;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cached?.data && Date.now() - Number(cached.timestamp) < cacheMaxAge) {
      return Promise.resolve(cached.data);
    }
    if (cached && !cached.data) {
      return Promise.resolve(cached);
    }
  } catch {
    // Ignore malformed cache data.
  }
  return apiRequest('/api/site-content', { auth: false }).then((content) => {
    if (content) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: content }));
      } catch {
        // Ignore storage quota errors.
      }
    }
    return content;
  });
}

export function updateSiteContent(content) {
  try {
    localStorage.removeItem('bsco_site_content_cache');
  } catch {
    // Ignore storage errors.
  }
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
