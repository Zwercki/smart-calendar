import type { AuthError, Session, User } from '@supabase/supabase-js';
import type { Profile } from '../types/calendar';
import { requireSupabase, supabase } from './supabase';

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,32}$/;
const INTERNAL_EMAIL_DOMAIN = 'calendar.internal';

export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (trimmed.length < 3) {
    return 'Der Benutzername muss mindestens 3 Zeichen lang sein.';
  }
  if (trimmed.length > 32) {
    return 'Der Benutzername darf maximal 32 Zeichen lang sein.';
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return 'Nur Buchstaben, Zahlen und Unterstriche sind erlaubt.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'Das Passwort muss mindestens 8 Zeichen lang sein.';
  }
  return null;
}

export function usernameToInternalEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${INTERNAL_EMAIL_DOMAIN}`;
}

function mapAuthError(error: AuthError | Error, mode: 'login' | 'register'): string {
  const msg = error.message.toLowerCase();

  if (
    msg.includes('already registered') ||
    msg.includes('user already exists') ||
    msg.includes('duplicate')
  ) {
    return 'Benutzername bereits vergeben.';
  }
  if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
    return mode === 'login'
      ? 'Benutzername oder Passwort ist falsch.'
      : 'Die Anmeldung mit diesen Daten war nicht möglich.';
  }
  if (msg.includes('email not confirmed')) {
    return 'E-Mail-Bestätigung ist in Supabase noch aktiv. Bitte „Confirm email“ in den Supabase Auth-Einstellungen deaktivieren.';
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return 'Das Passwort erfüllt nicht die Mindestanforderungen (mind. 8 Zeichen).';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Zu viele Versuche. Bitte warte einen Moment und versuche es erneut.';
  }
  if (msg.includes('network') || msg.includes('failed to fetch')) {
    return 'Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung und die Supabase-URL.';
  }
  return mode === 'login'
    ? 'Anmeldung fehlgeschlagen. Bitte überprüfe deine Eingaben.'
    : 'Registrierung fehlgeschlagen. Bitte versuche es erneut.';
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session;
}

export function subscribeToAuthChanges(
  callback: (event: string, session: Session | null) => void,
): () => void {
  if (!supabase) return () => undefined;
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
  return () => {
    subscription.unsubscribe();
  };
}

export async function signUpWithUsername(
  username: string,
  password: string,
): Promise<{ user: User | null; session: Session | null; error: string | null }> {
  const usernameError = validateUsername(username);
  if (usernameError) return { user: null, session: null, error: usernameError };

  const passwordError = validatePassword(password);
  if (passwordError) return { user: null, session: null, error: passwordError };

  const client = requireSupabase();
  const cleanUsername = username.trim();
  const email = usernameToInternalEmail(cleanUsername);

  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: { username: cleanUsername },
    },
  });

  if (error) {
    return { user: null, session: null, error: mapAuthError(error, 'register') };
  }

  return {
    user: data.user,
    session: data.session,
    error: data.session
      ? null
      : 'Konto wurde erstellt, aber es konnte keine Sitzung gestartet werden. Bitte deaktiviere „Confirm email“ in Supabase Auth.',
  };
}

export async function signInWithUsername(
  username: string,
  password: string,
): Promise<{ user: User | null; session: Session | null; error: string | null }> {
  const usernameError = validateUsername(username);
  if (usernameError) return { user: null, session: null, error: usernameError };

  if (password.length === 0) {
    return { user: null, session: null, error: 'Bitte gib dein Passwort ein.' };
  }

  const client = requireSupabase();
  const email = usernameToInternalEmail(username);

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { user: null, session: null, error: mapAuthError(error, 'login') };
  }

  return { user: data.user, session: data.session, error: null };
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error('Abmeldung fehlgeschlagen. Bitte versuche es erneut.');
  }
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('id, username, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return null;
  }
  return data as Profile | null;
}
