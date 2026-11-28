import { apiFetch, getAuthToken, setAuthToken } from '../lib/demoStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const authService = {
  async getSessionAndProfile() {
    if (!isSupabaseConfigured) {
      if (!getAuthToken()) return { user: null, profile: null };
      const data = await apiFetch('/api/auth/me');
      if (!data?.profile) {
        setAuthToken(null);
        return { user: null, profile: null };
      }
      return data;
    }

    const { data: sessionData, error } = await supabase.auth.getSession();
    if (error || !sessionData?.session?.user) {
      return { user: null, profile: null };
    }

    const authUser = sessionData.session.user;
    const { data: profile } = await supabase
      .from('profiles')
      .select('*, jurisdiction:jurisdictions(*)')
      .eq('id', authUser.id)
      .single();

    return { user: authUser, profile: profile || null };
  },

  async signIn({ identifier, email, password }) {
    const loginId = (identifier || email || '').trim();
    if (!isSupabaseConfigured) {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { identifier: loginId, password },
      });
      setAuthToken(data.token);
      return { user: data.user, profile: data.profile };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginId,
      password,
    });
    if (error) throw new Error(error.message);

    const { data: profile, error: profError } = await supabase
      .from('profiles')
      .select('*, jurisdiction:jurisdictions(*)')
      .eq('id', data.user.id)
      .single();

    if (profError) throw new Error('Unable to load user profile');
    if (!profile.is_active) {
      await supabase.auth.signOut();
      throw new Error('Your account has been suspended. Please contact support.');
    }
    return { user: data.user, profile };
  },

  async signUp({ fullName, email, phone, password }) {
    if (!isSupabaseConfigured) {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: { fullName, email, phone, password },
      });
      setAuthToken(data.token);
      return { user: data.user, profile: data.profile };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone?.trim() || '',
        },
      },
    });
    if (error) throw new Error(error.message);
    return { user: data.user, profile: null, needsEmailConfirmation: !data.session };
  },

  async signOut() {
    if (!isSupabaseConfigured) {
      try {
        await apiFetch('/api/auth/logout', { method: 'POST' });
      } catch {
        // clear token locally regardless
      }
      setAuthToken(null);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  async resetPassword(email) {
    if (!isSupabaseConfigured) {
      return {
        message: `Password recovery request recorded for ${email}. Contact support if you need manual reset assistance.`,
      };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw new Error(error.message);
    return { message: 'Password reset link sent to your email address.' };
  },
};
