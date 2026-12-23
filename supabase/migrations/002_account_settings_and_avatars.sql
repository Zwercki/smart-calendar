-- =============================================================================
-- Migration 002: Kontoeinstellungen (Profilbild, Benutzername-Änderung, Storage)
-- =============================================================================

-- 1. Spalte avatar_url in profiles ergänzen
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT NULL;

-- 2. Atomare RPC-Funktion zum Ändern des Benutzernamens
--    Aktualisiert profiles, auth.users (E-Mail + Metadata) und auth.identities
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

-- 3. Storage-Bucket "avatars" (öffentlich lesbar, max. 5 MB, nur Bilder)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- 4. RLS-Policies auf storage.objects für den Bucket "avatars"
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
