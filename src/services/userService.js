import { apiFetch } from '../lib/demoStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const userService = {
  async updateProfile(userId, { fullName, phone }) {
    if (!userId) throw new Error('Authentication required');

    if (!isSupabaseConfigured) {
      return apiFetch('/api/me/profile', {
        method: 'PATCH',
        body: { fullName, phone },
      });
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone?.trim() || null,
      })
      .eq('id', userId)
      .select('*, jurisdiction:jurisdictions(*)')
      .single();

    if (error) throw new Error(error.message);
    return data;
  },

  async exportPersonalData(userId) {
    if (!isSupabaseConfigured) {
      return apiFetch('/api/me/export');
    }

    const [{ data: profile }, { data: issues }, { data: comments }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('issues').select('*').eq('created_by', userId),
      supabase.from('issue_comments').select('*').eq('user_id', userId),
    ]);
    return { profile, issues, comments, exportedAt: new Date().toISOString() };
  },
};
