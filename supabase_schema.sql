-- =============================================
-- SPORTMATE - Supabase Database Schema
-- =============================================

-- 1. Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'instructor', 'admin')),
  sport_level TEXT DEFAULT 'Orta' CHECK (sport_level IN ('Başlangıç', 'Orta', 'İleri')),
  trust_score NUMERIC(3,1) DEFAULT 5.0 CHECK (trust_score >= 0 AND trust_score <= 5),
  favorite_sports TEXT[] DEFAULT '{}',
  bio TEXT,
  phone TEXT,
  banned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS instructor_status TEXT DEFAULT 'none'
    CHECK (instructor_status IN ('none', 'pending', 'approved')),
  ADD COLUMN IF NOT EXISTS instructor_application JSONB,
  ADD COLUMN IF NOT EXISTS gender TEXT CHECK (gender IN ('female', 'male', 'other')),
  ADD COLUMN IF NOT EXISTS avatar_style TEXT DEFAULT 'energy',
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS avatar_config JSONB DEFAULT jsonb_build_object(
    'skin_tone', 'acik',
    'hair_style', 'short',
    'hair_color', 'kumral',
    'outfit_color', 'mor',
    'accessory', 'none'
  ),
  ADD COLUMN IF NOT EXISTS privacy_settings JSONB DEFAULT jsonb_build_object(
    'show_email', false,
    'show_phone', false,
    'allow_messages', true,
    'show_availability', true
  );

-- 2. Reviews / Ratings
CREATE TABLE IF NOT EXISTS reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reviewer_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reviewed_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(reviewer_id, reviewed_id)
);

-- 3. Match Requests
CREATE TABLE IF NOT EXISTS match_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  receiver_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  sport TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'completed')),
  message TEXT,
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Rentals (Saha & Ekipman)
CREATE TABLE IF NOT EXISTS rentals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('saha', 'ekipman')),
  sport TEXT,
  price INTEGER NOT NULL,
  location TEXT,
  image_url TEXT,
  description TEXT,
  available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE rentals
  ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS rating NUMERIC(3,1) DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
  ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS owner_availability TEXT[] DEFAULT '{}';

-- 5. Rental Bookings
CREATE TABLE IF NOT EXISTS rental_bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  rental_id UUID REFERENCES rentals(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  booking_date TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Lessons (Eğitimci dersleri)
CREATE TABLE IF NOT EXISTS lessons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instructor_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  sport TEXT NOT NULL,
  price INTEGER NOT NULL,
  description TEXT,
  available BOOLEAN DEFAULT TRUE,
  max_students INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE lessons
  ADD COLUMN IF NOT EXISTS level TEXT DEFAULT 'Orta'
    CHECK (level IN ('Başlangıç', 'Orta', 'İleri')),
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] DEFAULT '{}';

-- 7. Lesson Bookings
CREATE TABLE IF NOT EXISTS lesson_bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Reports (Şikayetler)
CREATE TABLE IF NOT EXISTS reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reporter_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reported_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'resolved')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Direct chat threads
CREATE TABLE IF NOT EXISTS chat_threads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_a UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  user_b UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT,
  context_type TEXT DEFAULT 'direct' CHECK (context_type IN ('direct', 'partner', 'lesson')),
  last_message TEXT,
  read_by_user_a_at TIMESTAMPTZ,
  read_by_user_b_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE chat_threads
  ADD COLUMN IF NOT EXISTS read_by_user_a_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS read_by_user_b_at TIMESTAMPTZ;

-- 10. Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  thread_id UUID REFERENCES chat_threads(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Availability posts
CREATE TABLE IF NOT EXISTS availability_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  sport TEXT NOT NULL,
  available_date DATE NOT NULL,
  time_label TEXT NOT NULL,
  location TEXT,
  note TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE availability_posts
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] DEFAULT '{}';

-- 12. Help requests
CREATE TABLE IF NOT EXISTS help_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Feed posts
CREATE TABLE IF NOT EXISTS feed_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  sport TEXT,
  location TEXT,
  image_url TEXT,
  gallery_urls TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Push token prep
CREATE TABLE IF NOT EXISTS notification_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  provider TEXT NOT NULL DEFAULT 'apns' CHECK (provider IN ('apns', 'fcm', 'expo')),
  token TEXT NOT NULL UNIQUE,
  device_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE rental_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE help_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE feed_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_tokens ENABLE ROW LEVEL SECURITY;

-- Helper: is current caller an admin? SECURITY DEFINER avoids recursive RLS.
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- ---------------------------------------------
-- Profiles
-- ---------------------------------------------
-- Raw table read is restricted to the owner and admins. Public consumers
-- must go through the public_profiles view below, which strips PII and
-- honours privacy_settings.
CREATE POLICY "Profiles owner/admin read" ON profiles
  FOR SELECT USING (auth.uid() = id OR is_admin());

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can update any profile" ON profiles
  FOR UPDATE USING (is_admin());

-- Block self-escalation: a user cannot change role/banned/trust_score/email.
-- Admins bypass via the separate admin policy above.
CREATE OR REPLACE FUNCTION profiles_guard_privileged_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF is_admin() THEN
    RETURN NEW;
  END IF;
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
  -- instructor_status: users may request 'pending', only admins may approve.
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
  FOR EACH ROW
  EXECUTE FUNCTION profiles_guard_privileged_columns();

-- Public-facing projection. Strips email/phone/precise location unless
-- the owning user opted-in via privacy_settings.
CREATE OR REPLACE VIEW public_profiles AS
SELECT
  p.id,
  p.full_name,
  p.avatar_url,
  p.avatar_style,
  p.avatar_config,
  p.role,
  p.sport_level,
  p.trust_score,
  p.favorite_sports,
  p.bio,
  p.gender,
  p.instructor_status,
  CASE WHEN COALESCE((p.privacy_settings->>'show_email')::boolean, false)
       THEN p.email ELSE NULL END AS email,
  CASE WHEN COALESCE((p.privacy_settings->>'show_phone')::boolean, false)
       THEN p.phone ELSE NULL END AS phone,
  -- Coarse location only; exact coords never exposed through the view.
  CASE WHEN p.latitude IS NULL THEN NULL
       ELSE ROUND(p.latitude::numeric, 2) END AS latitude_approx,
  CASE WHEN p.longitude IS NULL THEN NULL
       ELSE ROUND(p.longitude::numeric, 2) END AS longitude_approx,
  p.location,
  p.created_at
FROM profiles p
WHERE p.banned IS NOT TRUE;

GRANT SELECT ON public_profiles TO anon, authenticated;

-- ---------------------------------------------
-- Reviews
-- ---------------------------------------------
CREATE POLICY "Reviews are viewable by everyone" ON reviews
  FOR SELECT USING (true);

CREATE POLICY "Users create own reviews" ON reviews
  FOR INSERT WITH CHECK (
    auth.uid() = reviewer_id
    AND reviewer_id <> reviewed_id
  );

CREATE POLICY "Users update own reviews" ON reviews
  FOR UPDATE USING (auth.uid() = reviewer_id);

CREATE POLICY "Users delete own reviews" ON reviews
  FOR DELETE USING (auth.uid() = reviewer_id OR is_admin());

-- ---------------------------------------------
-- Match requests
-- ---------------------------------------------
CREATE POLICY "Users can see own match requests" ON match_requests
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create match requests" ON match_requests
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND sender_id <> receiver_id);

CREATE POLICY "Users can update own match requests" ON match_requests
  FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- ---------------------------------------------
-- Rentals (managed by admins)
-- ---------------------------------------------
CREATE POLICY "Rentals are viewable by everyone" ON rentals
  FOR SELECT USING (true);

CREATE POLICY "Admins manage rentals" ON rentals
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Users see own rental bookings" ON rental_bookings
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

CREATE POLICY "Users create own rental bookings" ON rental_bookings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users cancel own rental bookings" ON rental_bookings
  FOR UPDATE USING (auth.uid() = user_id OR is_admin());

-- ---------------------------------------------
-- Lessons
-- ---------------------------------------------
CREATE POLICY "Lessons are viewable by everyone" ON lessons
  FOR SELECT USING (true);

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

-- Lesson bookings: students see their own; instructors see bookings on
-- their lessons; admins see everything.
CREATE POLICY "Lesson bookings visibility" ON lesson_bookings
  FOR SELECT USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM lessons l
      WHERE l.id = lesson_bookings.lesson_id
        AND l.instructor_id = auth.uid()
    )
    OR is_admin()
  );

CREATE POLICY "Students create own lesson bookings" ON lesson_bookings
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Student or instructor updates booking" ON lesson_bookings
  FOR UPDATE USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM lessons l
      WHERE l.id = lesson_bookings.lesson_id
        AND l.instructor_id = auth.uid()
    )
    OR is_admin()
  );

-- ---------------------------------------------
-- Reports (abuse / moderation)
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
-- Chat
-- ---------------------------------------------
CREATE POLICY "Participants can view own chat threads" ON chat_threads
  FOR SELECT USING (auth.uid() = user_a OR auth.uid() = user_b);

CREATE POLICY "Authenticated users can create chat threads" ON chat_threads
  FOR INSERT WITH CHECK (auth.uid() = user_a OR auth.uid() = user_b);

CREATE POLICY "Participants can update own chat threads" ON chat_threads
  FOR UPDATE USING (auth.uid() = user_a OR auth.uid() = user_b);

CREATE POLICY "Participants can view chat messages" ON chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chat_threads
      WHERE chat_threads.id = chat_messages.thread_id
        AND (chat_threads.user_a = auth.uid() OR chat_threads.user_b = auth.uid())
    )
  );

CREATE POLICY "Participants can send chat messages" ON chat_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM chat_threads
      WHERE chat_threads.id = chat_messages.thread_id
        AND (chat_threads.user_a = auth.uid() OR chat_threads.user_b = auth.uid())
    )
  );

CREATE POLICY "Senders can delete own chat messages" ON chat_messages
  FOR DELETE USING (auth.uid() = sender_id OR is_admin());

-- Messages are immutable after send (audit integrity).
CREATE POLICY "Chat messages are immutable" ON chat_messages
  FOR UPDATE USING (false);

-- Availability posts
CREATE POLICY "Availability posts are viewable by everyone" ON availability_posts
  FOR SELECT USING (true);

CREATE POLICY "Users can create own availability posts" ON availability_posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own availability posts" ON availability_posts
  FOR UPDATE USING (auth.uid() = user_id);

-- Help requests
CREATE POLICY "Users can create own help requests" ON help_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own help requests" ON help_requests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all help requests" ON help_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update help requests" ON help_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Feed posts
CREATE POLICY "Feed posts are viewable by everyone" ON feed_posts
  FOR SELECT USING (true);

CREATE POLICY "Users can create own feed posts" ON feed_posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own feed posts" ON feed_posts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users or admins can delete feed posts" ON feed_posts
  FOR DELETE USING (auth.uid() = user_id OR is_admin());

-- Notification tokens
CREATE POLICY "Users can view own notification tokens" ON notification_tokens
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own notification tokens" ON notification_tokens
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own notification tokens" ON notification_tokens
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own notification tokens" ON notification_tokens
  FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- FUNCTIONS & TRIGGERS
-- =============================================

-- Auto-update trust_score when new review is added
CREATE OR REPLACE FUNCTION update_trust_score()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET trust_score = (
    SELECT COALESCE(AVG(rating), 5.0)
    FROM reviews
    WHERE reviewed_id = NEW.reviewed_id
  )
  WHERE id = NEW.reviewed_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_review_insert
  AFTER INSERT ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_trust_score();

CREATE OR REPLACE FUNCTION touch_chat_thread()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE chat_threads
  SET last_message = NEW.content,
      read_by_user_a_at = CASE WHEN user_a = NEW.sender_id THEN NOW() ELSE read_by_user_a_at END,
      read_by_user_b_at = CASE WHEN user_b = NEW.sender_id THEN NOW() ELSE read_by_user_b_at END,
      updated_at = NOW()
  WHERE id = NEW.thread_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_chat_message_insert
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION touch_chat_thread();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- 15. In-app notifications (aggregated)
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('match', 'lesson', 'rental', 'review', 'message', 'achievement', 'system')),
  title TEXT NOT NULL,
  body TEXT,
  read BOOLEAN DEFAULT FALSE,
  ref_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications" ON notifications
  FOR INSERT WITH CHECK (true);

-- 16. Activity feed
CREATE TABLE IF NOT EXISTS activity_feed (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('match', 'review', 'availability', 'lesson', 'rental', 'achievement')),
  title TEXT NOT NULL,
  description TEXT,
  meta JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Activity feed is viewable by everyone" ON activity_feed
  FOR SELECT USING (true);

CREATE POLICY "Users can create own activity" ON activity_feed
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 17. User achievements
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  achievement_key TEXT NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, achievement_key)
);

ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Achievements are viewable by everyone" ON user_achievements
  FOR SELECT USING (true);

CREATE POLICY "System can insert achievements" ON user_achievements
  FOR INSERT WITH CHECK (true);

-- 18. User photos (gallery)
CREATE TABLE IF NOT EXISTS user_photos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  photo_url TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Photos are viewable by everyone" ON user_photos
  FOR SELECT USING (true);

CREATE POLICY "Users can manage own photos" ON user_photos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own photos" ON user_photos
  FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- REALTIME SUBSCRIPTIONS
-- =============================================

-- Enable realtime for chat_messages (for live messaging)
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_threads;
ALTER PUBLICATION supabase_realtime ADD TABLE match_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE lesson_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE rental_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE availability_posts;
ALTER PUBLICATION supabase_realtime ADD TABLE feed_posts;

-- =============================================
-- SAMPLE DATA (Optional - for testing)
-- =============================================

-- =============================================
-- INPUT LENGTH / ABUSE GUARDS
-- =============================================
-- Prevent oversized payloads from being dumped into user-generated fields.
ALTER TABLE profiles
  ADD CONSTRAINT profiles_bio_len CHECK (bio IS NULL OR char_length(bio) <= 500),
  ADD CONSTRAINT profiles_full_name_len CHECK (char_length(full_name) <= 80),
  ADD CONSTRAINT profiles_phone_len CHECK (phone IS NULL OR char_length(phone) <= 20);

ALTER TABLE chat_messages
  ADD CONSTRAINT chat_messages_content_len CHECK (char_length(content) BETWEEN 1 AND 2000);

ALTER TABLE feed_posts
  ADD CONSTRAINT feed_posts_title_len CHECK (char_length(title) <= 140),
  ADD CONSTRAINT feed_posts_description_len CHECK (description IS NULL OR char_length(description) <= 2000);

ALTER TABLE reviews
  ADD CONSTRAINT reviews_comment_len CHECK (comment IS NULL OR char_length(comment) <= 1000);

ALTER TABLE reports
  ADD CONSTRAINT reports_reason_len CHECK (char_length(reason) <= 200),
  ADD CONSTRAINT reports_description_len CHECK (description IS NULL OR char_length(description) <= 2000);

ALTER TABLE help_requests
  ADD CONSTRAINT help_requests_topic_len CHECK (char_length(topic) <= 200),
  ADD CONSTRAINT help_requests_message_len CHECK (char_length(message) <= 4000);

-- =============================================
-- RATE LIMITS (simple per-user throttles)
-- =============================================
-- Max 20 chat messages per minute per user.
CREATE OR REPLACE FUNCTION chat_messages_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM chat_messages
  WHERE sender_id = NEW.sender_id
    AND created_at > NOW() - INTERVAL '1 minute';
  IF cnt >= 20 THEN
    RAISE EXCEPTION 'rate limit exceeded for chat messages';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS chat_messages_rate_limit_trg ON chat_messages;
CREATE TRIGGER chat_messages_rate_limit_trg
  BEFORE INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION chat_messages_rate_limit();

-- Max 5 reports per hour per reporter.
CREATE OR REPLACE FUNCTION reports_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM reports
  WHERE reporter_id = NEW.reporter_id
    AND created_at > NOW() - INTERVAL '1 hour';
  IF cnt >= 5 THEN
    RAISE EXCEPTION 'rate limit exceeded for reports';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reports_rate_limit_trg ON reports;
CREATE TRIGGER reports_rate_limit_trg
  BEFORE INSERT ON reports
  FOR EACH ROW
  EXECUTE FUNCTION reports_rate_limit();

-- =============================================
-- ADMIN AUDIT LOG
-- =============================================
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

CREATE POLICY "Only admins read admin actions" ON admin_actions
  FOR SELECT USING (is_admin());

CREATE POLICY "Only admins write admin actions" ON admin_actions
  FOR INSERT WITH CHECK (is_admin() AND admin_id = auth.uid());

-- =============================================
-- STORAGE BUCKET POLICIES
-- =============================================
-- Buckets must already exist: 'avatars' (public read), 'user-uploads' (private).
-- Every object is keyed by its owner's uid prefix: <uid>/...
INSERT INTO storage.buckets (id, name, public)
  VALUES ('avatars', 'avatars', true)
  ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public)
  VALUES ('user-uploads', 'user-uploads', false)
  ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects;
CREATE POLICY "Avatars are publicly readable" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
CREATE POLICY "Users delete own avatar" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users read own uploads" ON storage.objects;
CREATE POLICY "Users read own uploads" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'user-uploads'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users write own uploads" ON storage.objects;
CREATE POLICY "Users write own uploads" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'user-uploads'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users manage own uploads" ON storage.objects;
CREATE POLICY "Users manage own uploads" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'user-uploads'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users delete own uploads" ON storage.objects;
CREATE POLICY "Users delete own uploads" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'user-uploads'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- =============================================
-- ADMIN SEED
-- =============================================
-- Promotes the pre-authorised admin accounts ONCE, server-side.
-- The former client-side ADMIN_EMAILS list has been removed; admin
-- membership is now authoritative here.
UPDATE profiles
SET role = 'admin'
WHERE email IN (
  'adminemre@gmail.com',
  'adminberra@gmail.com',
  'adminemir@gmail.com',
  'adminrana@gmail.com',
  'adminzeynep@gmail.com'
);

-- Insert sample rentals
INSERT INTO rentals (name, type, sport, price, location, description) VALUES
  ('Maslak Tenis Kortu', 'saha', 'Tenis', 1250, 'Maslak, İstanbul', 'Profesyonel tenis kortu, aydınlatmalı'),
  ('Kadıköy Halı Saha', 'saha', 'Futbol', 800, 'Kadıköy, İstanbul', 'Kapalı halı saha, 7v7'),
  ('Beşiktaş Basketbol Sahası', 'saha', 'Basketbol', 600, 'Beşiktaş, İstanbul', 'Açık hava basketbol sahası'),
  ('Wilson Tenis Raketi', 'ekipman', 'Tenis', 1550, 'Ekipman Kiralık', 'Wilson Pro Staff profesyonel raket'),
  ('Nike Futbol Topu', 'ekipman', 'Futbol', 250, 'Ekipman Kiralık', 'FIFA onaylı maç topu'),
  ('Spalding Basketbol Topu', 'ekipman', 'Basketbol', 300, 'Ekipman Kiralık', 'Official NBA Game Ball');
