import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loginRequest, registerRequest } from '../api/auth';
import { getStoredToken, setStoredToken } from '../api/client';
import { getCurrentUser } from '../api/users';

const AuthContext = createContext(null);

function redirectSessionEndToSoftHome() {
  const path = window.location.pathname;
  const staysOnPublicPage = path === '/'
    || path === '/collection'
    || path === '/about'
    || path === '/hakkimizda'
    || path === '/faq'
    || path === '/story';
  if (staysOnPublicPage) return;

  window.sessionStorage.removeItem('bsco-intro-seen');
  document.cookie = 'bsco-intro-seen=; Path=/; Max-Age=0; SameSite=Lax';
  window.location.replace('/');
}

export function AuthProvider({ children, deferBrowserAuth = false }) {
  const [token, setToken] = useState(() => {
    if (deferBrowserAuth) return null;
    const storedToken = getStoredToken();
    if (storedToken) {
      setStoredToken(null);
    }
    return null;
  });
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!deferBrowserAuth);
  const [loading, setLoading] = useState(deferBrowserAuth);

  useEffect(() => {
    if (!deferBrowserAuth) return;
    const storedToken = getStoredToken();
    if (storedToken) {
      setStoredToken(null);
      redirectSessionEndToSoftHome();
    }
    setToken(null);
    setAuthReady(true);
  }, [deferBrowserAuth]);

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const profile = await getCurrentUser();
      setUser(profile);
      return profile;
    } catch (error) {
      if (error?.status === 401) logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (!authReady) return;
    if (token) {
      setLoading(true);
      refreshUser();
    } else {
      setUser(null);
      setLoading(false);
    }
  }, [authReady, token, refreshUser]);

  useEffect(() => {
    if (!token) return undefined;
    let expirationTimer;
    let handled = false;

    function expireSession() {
      if (handled) return;
      handled = true;
      logout();
      redirectSessionEndToSoftHome();
    }

    function handleUnauthorized() {
      expireSession();
    }

    window.addEventListener('bsco-auth-expired', handleUnauthorized);
    try {
      const encodedPayload = token.split('.')[1];
      const payload = JSON.parse(atob(encodedPayload.replace(/-/g, '+').replace(/_/g, '/')));
      if (Number.isFinite(payload.exp)) {
        expirationTimer = window.setTimeout(
          expireSession,
          Math.max(0, payload.exp * 1000 - Date.now())
        );
      }
    } catch {
      // The API will still end the session when it rejects an invalid token.
    }

    return () => {
      window.removeEventListener('bsco-auth-expired', handleUnauthorized);
      if (expirationTimer) window.clearTimeout(expirationTimer);
    };
  }, [token, logout]);

  const login = useCallback(async (email, password) => {
    const result = await loginRequest({ email, password });
    setStoredToken(result.token);
    setToken(result.token);
    const profile = await getCurrentUser();
    setUser(profile);
    return { ...result, user: profile, roles: profile.roles };
  }, []);

  const register = useCallback(async (formData) => {
    await registerRequest(formData);
    return login(formData.email, formData.password);
  }, [login]);

  const isAuthenticated = Boolean(token && user);
  const isAdmin = Boolean(user?.roles?.includes('ADMIN'));

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated,
      isAdmin,
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [token, user, loading, isAuthenticated, isAdmin, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
