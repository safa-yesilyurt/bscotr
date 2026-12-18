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
  return typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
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

export function getApiErrorMessage(status, path, authenticated = false) {
  const endpoint = path.split('?')[0];
  if (status === 0) return 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.';
  if (status === 400) return 'Gönderilen bilgiler eksik veya geçersiz. Lütfen alanları kontrol edin.';
  if (status === 401 && endpoint === '/api/auth/login') {
    return 'E-posta adresinizi veya şifrenizi kontrol edip tekrar deneyin.';
  }
  if (status === 401 && authenticated) {
    return 'Oturum süreniz doldu veya geçersiz. Devam etmek için yeniden giriş yapın.';
  }
  if (status === 401) return 'Bu işlem için kimlik doğrulaması başarısız oldu.';
  if (status === 403) return 'Bu işlem için yetkiniz bulunmuyor.';
  if (status === 404) return 'İstenen kayıt bulunamadı veya artık mevcut değil.';
  if (status === 409 && endpoint === '/api/auth/register') {
    return 'Bu e-posta adresiyle daha önce hesap oluşturulmuş. Giriş yapabilirsiniz.';
  }
  if (status === 409) return 'İşlem mevcut bilgilerle tamamlanamıyor. Bilgileri kontrol edip tekrar deneyin.';
  if (status === 413) return 'Gönderdiğiniz dosya veya içerik izin verilen boyutu aşıyor.';
  if (status === 422) return 'Gönderilen bilgiler işlenemedi. Lütfen kontrol edip tekrar deneyin.';
  if (status === 429) return 'Çok sık istek gönderildi. Lütfen kısa bir süre bekleyip tekrar deneyin.';
  if (status >= 500) return 'Sunucuda geçici bir sorun oluştu. Lütfen daha sonra tekrar deneyin.';
  return 'İşlem gerçekleştirilemedi. Lütfen tekrar deneyin.';
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    auth = true,
    headers = {},
    allowNotModified = false,
    onResponse,
  } = options;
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

  onResponse?.(response);
  if (response.status === 304 && allowNotModified) {
    return { notModified: true };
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
    const hasAuthToken = auth && Boolean(getStoredToken());
    if (response.status === 401 && hasAuthToken) {
      window.dispatchEvent(new Event('bsco-auth-expired'));
    }
    const endpoint = path.split('?')[0];
    const couponValidation = endpoint === '/api/coupons/validate';
    const passwordResetConfirmation = endpoint === '/api/auth/password-reset/confirm';
    const message = (couponValidation || passwordResetConfirmation) && response.status === 400
      ? (
          payload?.detail
          || payload?.message
          || payload?.title
          || (couponValidation
            ? 'İndirim kodu geçerli değil. Kodu ve kullanım durumunu kontrol edin.'
            : 'Şifre yenileme bağlantısı geçersiz veya süresi dolmuş. Yeni bağlantı isteyin.')
        )
      : getApiErrorMessage(response.status, path, hasAuthToken);
    throw new ApiError(
      message,
      response.status,
      payload
    );
  }

  return payload;
}
