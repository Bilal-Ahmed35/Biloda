-- =============================================================================
-- BILODA Migration 0003: Supabase Storage Buckets & Security Policies
-- =============================================================================

-- 1. Public Pins Bucket (10 MB max, image MIME types only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'pins',
  'pins',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Private Pins Bucket (10 MB max, private = true, signed URLs only for owner)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'private-pins',
  'private-pins',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 3. Avatars Bucket (5 MB max, image MIME types only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- Storage RLS Policies (scoped by user folder prefix: <auth.uid()>/<filename>)
-- -----------------------------------------------------------------------------

-- Public 'pins' bucket
CREATE POLICY "Public pin images are readable by anyone"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'pins');

CREATE POLICY "Authenticated users can upload to their own pins folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pins'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their own pin images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'pins'
    AND auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'pins'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own pin images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'pins'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Private 'private-pins' bucket (strictly owner-only read/write/delete)
CREATE POLICY "Only owners can read their private pin images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'private-pins'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Authenticated users can upload to their own private-pins folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'private-pins'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their own private pin images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'private-pins'
    AND auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'private-pins'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own private pin images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'private-pins'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Public 'avatars' bucket
CREATE POLICY "Avatar images are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Authenticated users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
