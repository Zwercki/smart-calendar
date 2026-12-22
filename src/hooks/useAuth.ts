import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '../types/calendar';
import {
  fetchProfile,
  getCurrentSession,
  signInWithUsername,
  signOut as signOutService,
  signUpWithUsername,
  subscribeToAuthChanges,
} from '../services/authService';
import { isSupabaseConfigured } from '../services/supabase';

interface UseAuthResult {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  username: string;
  loading: boolean;
  isConfigured: boolean;
  signIn: (username: string, password: string) => Promise<string | null>;
  signUp: (username: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

export function useAuth(): UseAuthResult {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const loadUserProfile = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.user) {
      setProfile(null);
      return;
    }
    const fetched = await fetchProfile(activeSession.user.id);
    setProfile(fetched);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    getCurrentSession().then(async (initialSession) => {
      if (!isMounted) return;
      setSession(initialSession);
      await loadUserProfile(initialSession);
      if (isMounted) setLoading(false);
    });

    const unsubscribe = subscribeToAuthChanges((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession);
      void loadUserProfile(nextSession);
      setLoading(false);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [loadUserProfile]);

  const signIn = useCallback(async (usernameInput: string, passwordInput: string) => {
    const result = await signInWithUsername(usernameInput, passwordInput);
    if (!result.error && result.session) {
      setSession(result.session);
      await loadUserProfile(result.session);
    }
    return result.error;
  }, [loadUserProfile]);

  const signUp = useCallback(async (usernameInput: string, passwordInput: string) => {
    const result = await signUpWithUsername(usernameInput, passwordInput);
    if (!result.error && result.session) {
      setSession(result.session);
      await loadUserProfile(result.session);
    }
    return result.error;
  }, [loadUserProfile]);

  const signOut = useCallback(async () => {
    await signOutService();
    setSession(null);
    setProfile(null);
  }, []);

  const user = session?.user ?? null;
  const fallbackName =
    typeof user?.user_metadata?.username === 'string'
      ? user.user_metadata.username
      : (user?.email?.split('@')[0] ?? 'Benutzer');
  const username = profile?.username ?? fallbackName;

  return {
    session,
    user,
    profile,
    username,
    loading,
    isConfigured: isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
  };
}
