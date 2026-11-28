import { apiFetch } from '../lib/demoStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const notificationService = {
  async getNotifications(userId) {
    if (!userId) return [];
    if (!isSupabaseConfigured) {
      return apiFetch('/api/me/notifications');
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async markAsRead(notificationId) {
    if (!isSupabaseConfigured) {
      return apiFetch(`/api/me/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: 'POST',
      });
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    if (error) throw new Error(error.message);
  },

  async markAllAsRead(userId) {
    if (!userId) return;
    if (!isSupabaseConfigured) {
      return apiFetch('/api/me/notifications/read-all', { method: 'POST' });
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) throw new Error(error.message);
  },
};
