import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import { useAuth } from './AuthContext';

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadedForUserId, setLoadedForUserId] = useState(null);
  const previousCount = useRef(null);

  const loadNotifications = useCallback(async (showLiveAlert = false) => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [items, unread] = await Promise.all([
        getNotifications(),
        getUnreadNotificationCount(),
      ]);
      const nextCount = unread?.count || 0;
      setNotifications(Array.isArray(items) ? items : []);
      setUnreadCount(nextCount);
      setLoadedForUserId(user?.id ?? null);
      if (showLiveAlert && previousCount.current !== null && nextCount > previousCount.current) {
        const newest = Array.isArray(items) ? items.find((item) => !item.read) : null;
        if (newest) window.dispatchEvent(new CustomEvent('bsco-live-notification', { detail: newest }));
      }
      previousCount.current = nextCount;
    } catch {
      // Keep the current UI state when polling temporarily fails.
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    previousCount.current = null;
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setLoadedForUserId(null);
      return undefined;
    }
    setLoadedForUserId(null);
    loadNotifications(false);
    const timer = window.setInterval(() => loadNotifications(true), 15000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, loadNotifications]);

  async function markRead(id) {
    await markNotificationRead(id);
    const wasUnread = notifications.some((item) => item.id === id && !item.read);
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, read: true } : item));
    if (wasUnread) setUnreadCount((count) => Math.max(0, count - 1));
  }

  async function markAllRead() {
    await markAllNotificationsRead();
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);
  }

  return (
    <NotificationsContext.Provider value={{
      notifications,
      unreadCount,
      loading,
      loadedForUserId,
      loadNotifications,
      markRead,
      markAllRead,
    }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications must be used within NotificationsProvider');
  return context;
}
