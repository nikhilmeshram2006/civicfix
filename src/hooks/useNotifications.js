import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAuthToken } from '../lib/demoStore';
import { isSupabaseConfigured } from '../lib/supabase';
import { notificationService } from '../services/notificationService';
import { useAuth } from './useAuth';
import { useRealtimeRefresh } from './useRealtime';

export function useNotifications() {
  const { profile } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(
    async ({ silent = false } = {}) => {
      if (!profile?.id || (!isSupabaseConfigured && !getAuthToken())) {
        setNotifications([]);
        return;
      }
      if (!silent) setLoading(true);
      try {
        const rows = await notificationService.getNotifications(profile.id);
        setNotifications(rows);
      } catch {
        // Keep UI resilient
      } finally {
        setLoading(false);
      }
    },
    [profile?.id]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useRealtimeRefresh(() => refresh({ silent: true }));

  const markAsRead = useCallback(async (id) => {
    await notificationService.markAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!profile?.id) return;
    await notificationService.markAllAsRead(profile.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, [profile?.id]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  return {
    notifications,
    unreadCount,
    loading,
    refresh,
    markAsRead,
    markAllAsRead,
  };
}
