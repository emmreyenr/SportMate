-- =============================================
-- SPORTMATE — Security Hardening Migration
-- =============================================
-- Apply this file against an EXISTING Supabase database that was built
-- from the original supabase_schema.sql. It drops the old permissive
-- policies, installs hardened ones, adds column-level guards, rate
-- limits, input-length constraints, a PII-aware public view, storage
-- bucket policies, and an admin audit table. Idempotent: safe to rerun.
--
-- How to apply:
--   psql "$SUPABASE_DB_URL" -f supabase_security_migration.sql
--   -- or paste into Supabase Dashboard → SQL Editor → Run

BEGIN;

-- ---------------------------------------------
-- 0. Drop legacy permissive policies
-- ---------------------------------------------
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

DROP POLICY IF EXISTS "Reviews are viewable by everyone" ON reviews;
DROP POLICY IF EXISTS "Authenticated users can create reviews" ON reviews;

DROP POLICY IF EXISTS "Users can see own match requests" ON match_requests;
DROP POLICY IF EXISTS "Users can create match requests" ON match_requests;
DROP POLICY IF EXISTS "Users can update own match requests" ON match_requests;

DROP POLICY IF EXISTS "Rentals are viewable by everyone" ON rentals;

DROP POLICY IF EXISTS "Users can see own rental bookings" ON rental_bookings;
DROP POLICY IF EXISTS "Users can create rental bookings" ON rental_bookings;

DROP POLICY IF EXISTS "Lessons are viewable by everyone" ON lessons;
DROP POLICY IF EXISTS "Instructors can create lessons" ON lessons;
DROP POLICY IF EXISTS "Instructors can update own lessons" ON lessons;

DROP POLICY IF EXISTS "Users can see own lesson bookings" ON lesson_bookings;
DROP POLICY IF EXISTS "Users can create lesson bookings" ON lesson_bookings;
DROP POLICY IF EXISTS "Instructors can update lesson bookings" ON lesson_bookings;

DROP POLICY IF EXISTS "Users can create reports" ON reports;
DROP POLICY IF EXISTS "Admins can see all reports" ON reports;
DROP POLICY IF EXISTS "Admins can update reports" ON reports;

DROP POLICY IF EXISTS "Users can delete own feed posts" ON feed_posts;

-- ---------------------------------------------
-- 1. Helper: is_admin()
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- ---------------------------------------------
-- 2. Profiles — locked down + column-level guard
-- ---------------------------------------------
CREATE POLICY "Profiles owner/admin read" ON profiles
  FOR SELECT USING (auth.uid() = id OR is_admin());

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can update any profile" ON profiles
  FOR UPDATE USING (is_admin());

CREATE OR REPLACE FUNCTION profiles_guard_privileged_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF is_admin() THEN RETURN NEW; END IF;
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'role cannot be changed by the user';
  END IF;
  IF NEW.banned IS DISTINCT FROM OLD.banned THEN
    RAISE EXCEPTION 'banned cannot be changed by the user';
  END IF;
  IF NEW.trust_score IS DISTINCT FROM OLD.trust_score THEN
    RAISE EXCEPTION 'trust_score cannot be changed by the user';
  END IF;
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'email is managed by auth and cannot be changed here';
  END IF;
  IF NEW.instructor_status IS DISTINCT FROM OLD.instructor_status
     AND NEW.instructor_status NOT IN ('none', 'pending') THEN
    RAISE EXCEPTION 'instructor_status approval requires admin';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS profiles_guard_privileged_columns_trg ON profiles;
CREATE TRIGGER profiles_guard_privileged_columns_trg
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION profiles_guard_privileged_columns();

DROP VIEW IF EXISTS public_profiles;
CREATE VIEW public_profiles AS
SELECT
  p.id, p.full_name, p.avatar_url, p.avatar_style, p.avatar_config,
  p.role, p.sport_level, p.trust_score, p.favorite_sports, p.bio,
  p.gender, p.instructor_status,
  CASE WHEN COALESCE((p.privacy_settings->>'show_email')::boolean, false)
       THEN p.email ELSE NULL END AS email,
  CASE WHEN COALESCE((p.privacy_settings->>'show_phone')::boolean, false)
       THEN p.phone ELSE NULL END AS phone,
  CASE WHEN p.latitude IS NULL THEN NULL
       ELSE ROUND(p.latitude::numeric, 2) END AS latitude_approx,
  CASE WHEN p.longitude IS NULL THEN NULL
       ELSE ROUND(p.longitude::numeric, 2) END AS longitude_approx,
  p.location, p.created_at
FROM profiles p
WHERE p.banned IS NOT TRUE;

GRANT SELECT ON public_profiles TO anon, authenticated;

-- ---------------------------------------------
-- 3. Reviews
-- ---------------------------------------------
CREATE POLICY "Reviews are viewable by everyone" ON reviews
  FOR SELECT USING (true);
CREATE POLICY "Users create own reviews" ON reviews
  FOR INSERT WITH CHECK (auth.uid() = reviewer_id AND reviewer_id <> reviewed_id);
CREATE POLICY "Users update own reviews" ON reviews
  FOR UPDATE USING (auth.uid() = reviewer_id);
CREATE POLICY "Users delete own reviews" ON reviews
  FOR DELETE USING (auth.uid() = reviewer_id OR is_admin());

-- ---------------------------------------------
-- 4. Match requests
-- ---------------------------------------------
CREATE POLICY "Users can see own match requests" ON match_requests
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can create match requests" ON match_requests
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND sender_id <> receiver_id);
CREATE POLICY "Users can update own match requests" ON match_requests
  FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- ---------------------------------------------
-- 5. Rentals & bookings
-- ---------------------------------------------
CREATE POLICY "Rentals are viewable by everyone" ON rentals FOR SELECT USING (true);
CREATE POLICY "Admins manage rentals" ON rentals
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Users see own rental bookings" ON rental_bookings
  FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "Users create own rental bookings" ON rental_bookings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users cancel own rental bookings" ON rental_bookings
  FOR UPDATE USING (auth.uid() = user_id OR is_admin());

-- ---------------------------------------------
-- 6. Lessons & bookings
-- ---------------------------------------------
CREATE POLICY "Lessons are viewable by everyone" ON lessons FOR SELECT USING (true);
CREATE POLICY "Approved instructors create lessons" ON lessons
  FOR INSERT WITH CHECK (
    auth.uid() = instructor_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
        AND instructor_status = 'approved'
        AND role IN ('instructor', 'admin')
    )
  );
CREATE POLICY "Instructors update own lessons" ON lessons
  FOR UPDATE USING (auth.uid() = instructor_id OR is_admin());
CREATE POLICY "Instructors delete own lessons" ON lessons
  FOR DELETE USING (auth.uid() = instructor_id OR is_admin());

CREATE POLICY "Lesson bookings visibility" ON lesson_bookings
  FOR SELECT USING (
    auth.uid() = student_id
    OR EXISTS (SELECT 1 FROM lessons l WHERE l.id = lesson_bookings.lesson_id AND l.instructor_id = auth.uid())
    OR is_admin()
  );
CREATE POLICY "Students create own lesson bookings" ON lesson_bookings
  FOR INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Student or instructor updates booking" ON lesson_bookings
  FOR UPDATE USING (
    auth.uid() = student_id
    OR EXISTS (SELECT 1 FROM lessons l WHERE l.id = lesson_bookings.lesson_id AND l.instructor_id = auth.uid())
    OR is_admin()
  );

-- ---------------------------------------------
-- 7. Reports
-- ---------------------------------------------
CREATE POLICY "Users create own reports" ON reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id AND reporter_id <> reported_id);
CREATE POLICY "Reporter or admin reads report" ON reports
  FOR SELECT USING (auth.uid() = reporter_id OR is_admin());
CREATE POLICY "Only admins update reports" ON reports
  FOR UPDATE USING (is_admin());
CREATE POLICY "Only admins delete reports" ON reports
  FOR DELETE USING (is_admin());

-- ---------------------------------------------
-- 8. Chat messages immutability + delete
-- ---------------------------------------------
DROP POLICY IF EXISTS "Senders can delete own chat messages" ON chat_messages;
CREATE POLICY "Senders can delete own chat messages" ON chat_messages
  FOR DELETE USING (auth.uid() = sender_id OR is_admin());
DROP POLICY IF EXISTS "Chat messages are immutable" ON chat_messages;
CREATE POLICY "Chat messages are immutable" ON chat_messages
  FOR UPDATE USING (false);

-- ---------------------------------------------
-- 9. Feed post delete (users or admin)
-- ---------------------------------------------
CREATE POLICY "Users or admins can delete feed posts" ON feed_posts
  FOR DELETE USING (auth.uid() = user_id OR is_admin());

-- ---------------------------------------------
-- 10. Input length CHECK constraints
-- ---------------------------------------------
ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_bio_len,
  DROP CONSTRAINT IF EXISTS profiles_full_name_len,
  DROP CONSTRAINT IF EXISTS profiles_phone_len;
ALTER TABLE profiles
  ADD CONSTRAINT profiles_bio_len CHECK (bio IS NULL OR char_length(bio) <= 500),
  ADD CONSTRAINT profiles_full_name_len CHECK (char_length(full_name) <= 80),
  ADD CONSTRAINT profiles_phone_len CHECK (phone IS NULL OR char_length(phone) <= 20);

ALTER TABLE chat_messages
  DROP CONSTRAINT IF EXISTS chat_messages_content_len;
ALTER TABLE chat_messages
  ADD CONSTRAINT chat_messages_content_len CHECK (char_length(content) BETWEEN 1 AND 2000);

ALTER TABLE feed_posts
  DROP CONSTRAINT IF EXISTS feed_posts_title_len,
  DROP CONSTRAINT IF EXISTS feed_posts_description_len;
ALTER TABLE feed_posts
  ADD CONSTRAINT feed_posts_title_len CHECK (char_length(title) <= 140),
  ADD CONSTRAINT feed_posts_description_len CHECK (description IS NULL OR char_length(description) <= 2000);

ALTER TABLE reviews
  DROP CONSTRAINT IF EXISTS reviews_comment_len;
ALTER TABLE reviews
  ADD CONSTRAINT reviews_comment_len CHECK (comment IS NULL OR char_length(comment) <= 1000);

ALTER TABLE reports
  DROP CONSTRAINT IF EXISTS reports_reason_len,
  DROP CONSTRAINT IF EXISTS reports_description_len;
ALTER TABLE reports
  ADD CONSTRAINT reports_reason_len CHECK (char_length(reason) <= 200),
  ADD CONSTRAINT reports_description_len CHECK (description IS NULL OR char_length(description) <= 2000);

ALTER TABLE help_requests
  DROP CONSTRAINT IF EXISTS help_requests_topic_len,
  DROP CONSTRAINT IF EXISTS help_requests_message_len;
ALTER TABLE help_requests
  ADD CONSTRAINT help_requests_topic_len CHECK (char_length(topic) <= 200),
  ADD CONSTRAINT help_requests_message_len CHECK (char_length(message) <= 4000);

-- ---------------------------------------------
-- 11. Rate limits
-- ---------------------------------------------
CREATE OR REPLACE FUNCTION chat_messages_rate_limit()
RETURNS TRIGGER AS $$
DECLARE cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO cnt FROM chat_messages
  WHERE sender_id = NEW.sender_id AND created_at > NOW() - INTERVAL '1 minute';
  IF cnt >= 20 THEN RAISE EXCEPTION 'rate limit exceeded for chat messages'; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS chat_messages_rate_limit_trg ON chat_messages;
CREATE TRIGGER chat_messages_rate_limit_trg
  BEFORE INSERT ON chat_messages
  FOR EACH ROW EXECUTE FUNCTION chat_messages_rate_limit();

CREATE OR REPLACE FUNCTION reports_rate_limit()
RETURNS TRIGGER AS $$
DECLARE cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO cnt FROM reports
  WHERE reporter_id = NEW.reporter_id AND created_at > NOW() - INTERVAL '1 hour';
  IF cnt >= 5 THEN RAISE EXCEPTION 'rate limit exceeded for reports'; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS reports_rate_limit_trg ON reports;
CREATE TRIGGER reports_rate_limit_trg
  BEFORE INSERT ON reports
  FOR EACH ROW EXECUTE FUNCTION reports_rate_limit();

-- ---------------------------------------------
-- 12. Admin audit table
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS admin_actions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  meta JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins read admin actions" ON admin_actions;
CREATE POLICY "Only admins read admin actions" ON admin_actions
  FOR SELECT USING (is_admin());
DROP POLICY IF EXISTS "Only admins write admin actions" ON admin_actions;
CREATE POLICY "Only admins write admin actions" ON admin_actions
  FOR INSERT WITH CHECK (is_admin() AND admin_id = auth.uid());

-- ---------------------------------------------
-- 13. Storage buckets + object policies
-- ---------------------------------------------
INSERT INTO storage.buckets (id, name, public)
  VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public)
  VALUES ('user-uploads', 'user-uploads', false) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects;
CREATE POLICY "Avatars are publicly readable" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');
DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar" ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
CREATE POLICY "Users delete own avatar" ON storage.objects
  FOR DELETE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users read own uploads" ON storage.objects;
CREATE POLICY "Users read own uploads" ON storage.objects
  FOR SELECT USING (bucket_id = 'user-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users write own uploads" ON storage.objects;
CREATE POLICY "Users write own uploads" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'user-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users manage own uploads" ON storage.objects;
CREATE POLICY "Users manage own uploads" ON storage.objects
  FOR UPDATE USING (bucket_id = 'user-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "Users delete own uploads" ON storage.objects;
CREATE POLICY "Users delete own uploads" ON storage.objects
  FOR DELETE USING (bucket_id = 'user-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ---------------------------------------------
-- 14. Admin seed (server-side replacement for client ADMIN_EMAILS)
-- ---------------------------------------------
UPDATE profiles
SET role = 'admin'
WHERE email IN (
  'adminemre@gmail.com',
  'adminberra@gmail.com',
  'adminemir@gmail.com',
  'adminrana@gmail.com',
  'adminzeynep@gmail.com'
);

COMMIT;
