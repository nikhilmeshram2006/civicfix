import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { authService } from '../services/authService';
import { realtimeService } from '../services/realtimeService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const { user: activeUser, profile: activeProfile } = await authService.getSessionAndProfile();
      setUser(activeUser);
      setProfile(activeProfile);
    } catch {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();

    const unsubRealtime = realtimeService.subscribe(() => {
      refreshProfile();
    });

    if (!isSupabaseConfigured || !supabase) {
      return () => {
        unsubRealtime();
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      refreshProfile();
    });

    return () => {
      unsubRealtime();
      listener?.subscription?.unsubscribe();
    };
  }, [refreshProfile]);

  const signIn = useCallback(async (credentials) => {
    const result = await authService.signIn(credentials);
    setUser(result.user);
    setProfile(result.profile);
    return result;
  }, []);

  const signUp = useCallback(
    async (payload) => {
      const result = await authService.signUp(payload);
      if (!result.needsEmailConfirmation) {
        setUser(result.user);
        setProfile(result.profile);
        if (isSupabaseConfigured) {
          await refreshProfile();
        }
      }
      return result;
    },
    [refreshProfile]
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      role: profile?.role || null,
      isAuthenticated: Boolean(user && profile),
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [user, profile, loading, signIn, signUp, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
