-- =============================================================================
-- Custom-Kalender-Web-App (v1) – Supabase Datenbank-Schema, Trigger & RLS
-- =============================================================================
-- Ausführung: Kompletten Inhalt im Supabase SQL-Editor einfügen und ausführen.
--
-- WICHTIGER HINWEIS ZUR AUTH-KONFIGURATION:
-- Da die App Benutzernamen intern auf <lowercase_username>@calendar.internal
-- abbildet, muss im Supabase Dashboard unter:
--   Authentication -> Sign In / Providers -> Email
-- die Option "Confirm email" DEAKTIVIERT werden.
-- So können sich Nutzer sofort ohne E-Mail-Bestätigung registrieren & anmelden.
-- =============================================================================

-- Benötigte Extension für gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- 1. TABELLEN
-- =============================================================================

-- 1.1 Profile (verknüpft mit auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  avatar_url TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-zA-Z0-9_]{3,32}$')
);

-- Case-insensitive Eindeutigkeit für Benutzernamen sicherstellen
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username));

-- 1.2 Kalender
CREATE TABLE IF NOT EXISTS public.calendars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'blue',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT calendars_name_not_empty CHECK (char_length(trim(name)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_calendars_owner
  ON public.calendars (owner_id);

-- 1.3 Kalender-Mitglieder (bereits vorbereitet für späteres Teilen)
CREATE TABLE IF NOT EXISTS public.calendar_members (
  calendar_id UUID NOT NULL REFERENCES public.calendars(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (calendar_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_calendar_members_user
  ON public.calendar_members (user_id);

-- 1.4 Events (alle Zeitstempel in UTC als TIMESTAMPTZ)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_id UUID NOT NULL REFERENCES public.calendars(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  all_day BOOLEAN NOT NULL DEFAULT false,
  rrule TEXT NULL,
  reminder_minutes INTEGER NULL,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT events_title_not_empty CHECK (char_length(trim(title)) > 0),
  CONSTRAINT events_valid_time_range CHECK (end_time >= start_time),
  CONSTRAINT events_reminder_non_negative CHECK (reminder_minutes IS NULL OR reminder_minutes >= 0)
);

CREATE INDEX IF NOT EXISTS idx_events_calendar_time
  ON public.events (calendar_id, start_time, end_time);

-- =============================================================================
-- 2. RLS-HILFSFUNKTIONEN (SECURITY DEFINER gegen zirkuläre Rekursion)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_calendar_owner(p_calendar_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.calendars c
    WHERE c.id = p_calendar_id
      AND c.owner_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_calendar_member(p_calendar_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.calendar_members cm
    WHERE cm.calendar_id = p_calendar_id
      AND cm.user_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_calendar(p_calendar_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.calendars c
    WHERE c.id = p_calendar_id
      AND c.owner_id = p_user_id
  )
  OR EXISTS (
    SELECT 1
    FROM public.calendar_members cm
    WHERE cm.calendar_id = p_calendar_id
      AND cm.user_id = p_user_id
      AND cm.role IN ('owner', 'editor')
  );
$$;

REVOKE ALL ON FUNCTION public.is_calendar_owner(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_calendar_member(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_edit_calendar(UUID, UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_calendar_owner(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_calendar_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_calendar(UUID, UUID) TO authenticated;

-- =============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- 3.1 Policies: profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own"
  ON public.profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = id);

-- 3.2 Policies: calendars
DROP POLICY IF EXISTS "calendars_select_own_or_member" ON public.calendars;
CREATE POLICY "calendars_select_own_or_member"
  ON public.calendars FOR SELECT
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.is_calendar_member(id, auth.uid())
  );

DROP POLICY IF EXISTS "calendars_insert_owner" ON public.calendars;
CREATE POLICY "calendars_insert_owner"
  ON public.calendars FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "calendars_update_owner" ON public.calendars;
CREATE POLICY "calendars_update_owner"
  ON public.calendars FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "calendars_delete_owner" ON public.calendars;
CREATE POLICY "calendars_delete_owner"
  ON public.calendars FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- 3.3 Policies: calendar_members
DROP POLICY IF EXISTS "calendar_members_select_own_or_owner" ON public.calendar_members;
CREATE POLICY "calendar_members_select_own_or_owner"
  ON public.calendar_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_calendar_owner(calendar_id, auth.uid())
  );

DROP POLICY IF EXISTS "calendar_members_insert_owner" ON public.calendar_members;
CREATE POLICY "calendar_members_insert_owner"
  ON public.calendar_members FOR INSERT
  TO authenticated
  WITH CHECK (public.is_calendar_owner(calendar_id, auth.uid()));

DROP POLICY IF EXISTS "calendar_members_update_owner" ON public.calendar_members;
CREATE POLICY "calendar_members_update_owner"
  ON public.calendar_members FOR UPDATE
  TO authenticated
  USING (public.is_calendar_owner(calendar_id, auth.uid()))
  WITH CHECK (public.is_calendar_owner(calendar_id, auth.uid()));

DROP POLICY IF EXISTS "calendar_members_delete_owner_or_self" ON public.calendar_members;
CREATE POLICY "calendar_members_delete_owner_or_self"
  ON public.calendar_members FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_calendar_owner(calendar_id, auth.uid())
  );

-- 3.4 Policies: events
DROP POLICY IF EXISTS "events_select_member_or_owner" ON public.events;
CREATE POLICY "events_select_member_or_owner"
  ON public.events FOR SELECT
  TO authenticated
  USING (
    public.is_calendar_owner(calendar_id, auth.uid())
    OR public.is_calendar_member(calendar_id, auth.uid())
  );

DROP POLICY IF EXISTS "events_insert_editor_or_owner" ON public.events;
CREATE POLICY "events_insert_editor_or_owner"
  ON public.events FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.can_edit_calendar(calendar_id, auth.uid())
  );

DROP POLICY IF EXISTS "events_update_editor_or_owner" ON public.events;
CREATE POLICY "events_update_editor_or_owner"
  ON public.events FOR UPDATE
  TO authenticated
  USING (public.can_edit_calendar(calendar_id, auth.uid()))
  WITH CHECK (public.can_edit_calendar(calendar_id, auth.uid()));

DROP POLICY IF EXISTS "events_delete_editor_or_owner" ON public.events;
CREATE POLICY "events_delete_editor_or_owner"
  ON public.events FOR DELETE
  TO authenticated
  USING (public.can_edit_calendar(calendar_id, auth.uid()));

-- =============================================================================
-- 4. AUTOMATISCHE TRIGGER
-- =============================================================================

-- 4.1 Beim Anlegen eines neuen Kalenders den Owner automatisch in calendar_members eintragen
CREATE OR REPLACE FUNCTION public.handle_new_calendar()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.calendar_members (calendar_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (calendar_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_calendar_created ON public.calendars;
CREATE TRIGGER on_calendar_created
  AFTER INSERT ON public.calendars
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_calendar();

-- 4.2 Bei neuer User-Registrierung automatisch Profil & Standard-Kalender ("Privat", blau) anlegen
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username TEXT;
  v_calendar_id UUID;
BEGIN
  -- Benutzernamen aus raw_user_meta_data oder Fallback aus E-Mail-Präfix ermitteln
  v_username := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'username'), ''),
    split_part(NEW.email, '@', 1)
  );

  -- Fallback auf gültiges Format kürzen/bereinigen, falls E-Mail-Präfix Sonderzeichen enthält
  v_username := regexp_replace(v_username, '[^a-zA-Z0-9_]', '_', 'g');
  IF char_length(v_username) < 3 THEN
    v_username := 'user_' || substr(replace(NEW.id::text, '-', ''), 1, 8);
  END IF;
  v_username := substr(v_username, 1, 32);

  -- Profil anlegen
  INSERT INTO public.profiles (id, username)
  VALUES (NEW.id, v_username)
  ON CONFLICT (id) DO NOTHING;

  -- Standard-Kalender ("Privat", blau) anlegen
  INSERT INTO public.calendars (owner_id, name, color, is_default)
  VALUES (NEW.id, 'Privat', 'blue', true)
  RETURNING id INTO v_calendar_id;

  -- Owner-Mitgliedschaft (idempotent, falls on_calendar_created ebenfalls läuft)
  IF v_calendar_id IS NOT NULL THEN
    INSERT INTO public.calendar_members (calendar_id, user_id, role)
    VALUES (v_calendar_id, NEW.id, 'owner')
    ON CONFLICT (calendar_id, user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- 5. KONTOEINSTELLUNGEN: BENUTZERNAME ÄNDERN & AVATAR-STORAGE
-- =============================================================================

CREATE OR REPLACE FUNCTION public.change_username(p_new_username TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_clean TEXT := trim(p_new_username);
  v_new_email TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF v_clean IS NULL OR v_clean !~ '^[a-zA-Z0-9_]{3,32}$' THEN
    RAISE EXCEPTION 'INVALID_USERNAME';
  END IF;

  v_new_email := lower(v_clean) || '@calendar.internal';

  IF EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE lower(username) = lower(v_clean)
      AND id <> v_user_id
  ) OR EXISTS (
    SELECT 1
    FROM auth.users
    WHERE lower(email) = v_new_email
      AND id <> v_user_id
  ) THEN
    RAISE EXCEPTION 'USERNAME_TAKEN';
  END IF;

  UPDATE public.profiles
  SET username = v_clean
  WHERE id = v_user_id;

  UPDATE auth.users
  SET email = v_new_email,
      raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('username', v_clean),
      updated_at = now()
  WHERE id = v_user_id;

  UPDATE auth.identities
  SET identity_data = COALESCE(identity_data, '{}'::jsonb) || jsonb_build_object('email', v_new_email),
      updated_at = now()
  WHERE user_id = v_user_id
    AND provider = 'email';

  RETURN v_clean;
END;
$$;

REVOKE ALL ON FUNCTION public.change_username(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.change_username(TEXT) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "avatars_public_select" ON storage.objects;
CREATE POLICY "avatars_public_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_insert_own" ON storage.objects;
CREATE POLICY "avatars_insert_own"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_update_own" ON storage.objects;
CREATE POLICY "avatars_update_own"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_delete_own" ON storage.objects;
CREATE POLICY "avatars_delete_own"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
