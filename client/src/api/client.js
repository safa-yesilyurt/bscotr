import { FALLBACK_IMAGE } from '../utils/format';

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const TOKEN_KEY = 'bsco_auth_token';
const MEDIA_PATH_PATTERN =
  /^\/media\/(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{64})\.(?:jpg|png|gif|webp)$/i;

export function resolveApiUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function resolveMediaUrl(path) {
  return MEDIA_PATH_PATTERN.test(path || '') ? resolveApiUrl(path) : FALLBACK_IMAGE;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

function extractErrorMessage(payload, status) {
  if (!payload) {
    if (status === 401) return 'Oturumunuz geçersiz veya süresi dolmuş. Lütfen tekrar giriş yapın.';
    if (status === 403) return 'Bu işlem için yetkiniz bulunmuyor.';
    if (status === 404) return 'İstenen kayıt bulunamadı.';
    return `İşlem başarısız oldu (HTTP ${status}).`;
  }
  if (typeof payload === 'string') return payload;
  if (payload.message && payload.message !== 'No message available') return payload.message;
  if (payload.detail) return payload.detail;
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    return payload.errors
      .map((err) => err.defaultMessage || err.message || String(err))
      .join(' · ');
  }
  if (payload.error) return payload.error;
  return `İşlem başarısız oldu (HTTP ${status}).`;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, auth = true, headers = {} } = options;
  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(resolveApiUrl(path), {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Sunucuya bağlanılamadı. Backend servisinin çalıştığından emin olun.', 0);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  let payload = null;
  try {
    if (contentType.includes('application/json')) {
      payload = await response.json();
    } else {
      const text = await response.text();
      payload = text ? { message: text } : null;
    }
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && auth && getStoredToken()) {
      window.dispatchEvent(new Event('bsco-auth-expired'));
    }
    throw new ApiError(extractErrorMessage(payload, response.status), response.status, payload);
  }

  return payload;
}
