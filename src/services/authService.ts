import type { AuthError, Session, User } from '@supabase/supabase-js';
import type { Profile } from '../types/calendar';
import { prepareAvatarBlob } from '../utils/imageUtils';
import { requireSupabase, supabase } from './supabase';

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,32}$/;
const INTERNAL_EMAIL_DOMAIN = 'calendar.internal';
const AVATARS_BUCKET = 'avatars';
const AVATAR_FILE_NAME = 'avatar.jpg';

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
    .select('id, username, avatar_url, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return null;
  }
  return data as Profile | null;
}

export async function updateUsername(
  newUsername: string,
): Promise<{ username: string | null; session: Session | null; error: string | null }> {
  const usernameError = validateUsername(newUsername);
  if (usernameError) return { username: null, session: null, error: usernameError };

  const client = requireSupabase();
  const cleanUsername = newUsername.trim();

  const { data, error } = await client.rpc('change_username', {
    p_new_username: cleanUsername,
  });

  if (error) {
    const msg = error.message.toUpperCase();
    if (msg.includes('USERNAME_TAKEN') || msg.includes('DUPLICATE')) {
      return { username: null, session: null, error: 'Benutzername bereits vergeben.' };
    }
    if (msg.includes('INVALID_USERNAME')) {
      return {
        username: null,
        session: null,
        error: 'Nur Buchstaben, Zahlen und Unterstriche (3–32 Zeichen) sind erlaubt.',
      };
    }
    return {
      username: null,
      session: null,
      error: 'Benutzername konnte nicht geändert werden. Bitte versuche es erneut.',
    };
  }

  const { data: refreshData } = await client.auth.refreshSession();
  return {
    username: typeof data === 'string' ? data : cleanUsername,
    session: refreshData.session ?? null,
    error: null,
  };
}

export async function updatePassword(
  currentEmail: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ error: string | null }> {
  if (currentPassword.length === 0) {
    return { error: 'Bitte gib dein aktuelles Passwort ein.' };
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) return { error: passwordError };

  const client = requireSupabase();

  const { error: verifyError } = await client.auth.signInWithPassword({
    email: currentEmail,
    password: currentPassword,
  });

  if (verifyError) {
    return { error: 'Das aktuelle Passwort ist falsch.' };
  }

  const { error: updateError } = await client.auth.updateUser({
    password: newPassword,
  });

  if (updateError) {
    return { error: mapAuthError(updateError, 'register') };
  }

  return { error: null };
}

export async function uploadAvatar(
  userId: string,
  file: File,
): Promise<{ avatarUrl: string | null; error: string | null }> {
  let blob: Blob;
  try {
    blob = await prepareAvatarBlob(file);
  } catch (err) {
    return {
      avatarUrl: null,
      error: err instanceof Error ? err.message : 'Das Bild konnte nicht verarbeitet werden.',
    };
  }

  const client = requireSupabase();
  const path = `${userId}/${AVATAR_FILE_NAME}`;

  const { error: uploadError } = await client.storage.from(AVATARS_BUCKET).upload(path, blob, {
    upsert: true,
    contentType: 'image/jpeg',
    cacheControl: '3600',
  });

  if (uploadError) {
    return {
      avatarUrl: null,
      error:
        'Profilbild konnte nicht hochgeladen werden. Bitte prüfe, ob die Storage-Migration (002_account_settings_and_avatars.sql) ausgeführt wurde.',
    };
  }

  const { data: urlData } = client.storage.from(AVATARS_BUCKET).getPublicUrl(path);
  const avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;

  const { error: profileError } = await client
    .from('profiles')
    .update({ avatar_url: avatarUrl })
    .eq('id', userId);

  if (profileError) {
    return {
      avatarUrl: null,
      error: 'Profilbild konnte nicht im Profil gespeichert werden.',
    };
  }

  return { avatarUrl, error: null };
}

export async function removeAvatar(userId: string): Promise<{ error: string | null }> {
  const client = requireSupabase();
  const fallbackPath = `${userId}/${AVATAR_FILE_NAME}`;

  const { data: files } = await client.storage.from(AVATARS_BUCKET).list(userId);
  const pathsToRemove =
    files && files.length > 0 ? files.map((item) => `${userId}/${item.name}`) : [fallbackPath];

  await client.storage.from(AVATARS_BUCKET).remove(pathsToRemove);

  const { error: profileError } = await client
    .from('profiles')
    .update({ avatar_url: null })
    .eq('id', userId);

  if (profileError) {
    return { error: 'Profilbild konnte nicht entfernt werden.' };
  }

  return { error: null };
}
