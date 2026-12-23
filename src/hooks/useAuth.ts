import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '../types/calendar';
import {
  fetchProfile,
  getCurrentSession,
  removeAvatar as removeAvatarService,
  signInWithUsername,
  signOut as signOutService,
  signUpWithUsername,
  subscribeToAuthChanges,
  updatePassword as updatePasswordService,
  updateUsername as updateUsernameService,
  uploadAvatar as uploadAvatarService,
  usernameToInternalEmail,
} from '../services/authService';
import { isSupabaseConfigured } from '../services/supabase';

interface UseAuthResult {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  username: string;
  avatarUrl: string | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (username: string, password: string) => Promise<string | null>;
  signUp: (username: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  updateUsername: (newUsername: string) => Promise<string | null>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  uploadAvatar: (file: File) => Promise<string | null>;
  removeAvatar: () => Promise<string | null>;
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

  const signIn = useCallback(
    async (usernameInput: string, passwordInput: string) => {
      const result = await signInWithUsername(usernameInput, passwordInput);
      if (!result.error && result.session) {
        setSession(result.session);
        await loadUserProfile(result.session);
      }
      return result.error;
    },
    [loadUserProfile],
  );

  const signUp = useCallback(
    async (usernameInput: string, passwordInput: string) => {
      const result = await signUpWithUsername(usernameInput, passwordInput);
      if (!result.error && result.session) {
        setSession(result.session);
        await loadUserProfile(result.session);
      }
      return result.error;
    },
    [loadUserProfile],
  );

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
  const avatarUrl = profile?.avatar_url ?? null;

  const updateUsername = useCallback(
    async (newUsername: string) => {
      const result = await updateUsernameService(newUsername);
      if (!result.error && result.username) {
        const nextName = result.username;
        setProfile((prev) => (prev ? { ...prev, username: nextName } : prev));
        if (result.session) {
          setSession(result.session);
        }
      }
      return result.error;
    },
    [],
  );

  const updatePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const currentEmail = user?.email ?? usernameToInternalEmail(username);
      const result = await updatePasswordService(currentEmail, currentPassword, newPassword);
      return result.error;
    },
    [user?.email, username],
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!user) return 'Nicht angemeldet.';
      const result = await uploadAvatarService(user.id, file);
      if (!result.error && result.avatarUrl) {
        const nextUrl = result.avatarUrl;
        setProfile((prev) =>
          prev
            ? { ...prev, avatar_url: nextUrl }
            : {
                id: user.id,
                username,
                avatar_url: nextUrl,
                created_at: new Date().toISOString(),
              },
        );
      }
      return result.error;
    },
    [user, username],
  );

  const removeAvatar = useCallback(async () => {
    if (!user) return 'Nicht angemeldet.';
    const result = await removeAvatarService(user.id);
    if (!result.error) {
      setProfile((prev) => (prev ? { ...prev, avatar_url: null } : prev));
    }
    return result.error;
  }, [user]);

  return {
    session,
    user,
    profile,
    username,
    avatarUrl,
    loading,
    isConfigured: isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    updateUsername,
    updatePassword,
    uploadAvatar,
    removeAvatar,
  };
}
