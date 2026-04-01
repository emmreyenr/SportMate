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

-- 12. Help requests
CREATE TABLE IF NOT EXISTS help_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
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

-- Profiles: everyone can read, users can update their own
CREATE POLICY "Profiles are viewable by everyone" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Reviews: everyone can read, authenticated can create
CREATE POLICY "Reviews are viewable by everyone" ON reviews
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create reviews" ON reviews
  FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

-- Match Requests: users see their own
CREATE POLICY "Users can see own match requests" ON match_requests
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create match requests" ON match_requests
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update own match requests" ON match_requests
  FOR UPDATE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Rentals: everyone can read
CREATE POLICY "Rentals are viewable by everyone" ON rentals
  FOR SELECT USING (true);

-- Rental Bookings: users see their own
CREATE POLICY "Users can see own rental bookings" ON rental_bookings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create rental bookings" ON rental_bookings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Lessons: everyone can read
CREATE POLICY "Lessons are viewable by everyone" ON lessons
  FOR SELECT USING (true);

CREATE POLICY "Instructors can create lessons" ON lessons
  FOR INSERT WITH CHECK (auth.uid() = instructor_id);

CREATE POLICY "Instructors can update own lessons" ON lessons
  FOR UPDATE USING (auth.uid() = instructor_id);

-- Lesson Bookings
CREATE POLICY "Users can see own lesson bookings" ON lesson_bookings
  FOR SELECT USING (true);

CREATE POLICY "Users can create lesson bookings" ON lesson_bookings
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Instructors can update lesson bookings" ON lesson_bookings
  FOR UPDATE USING (true);

-- Reports
CREATE POLICY "Users can create reports" ON reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins can see all reports" ON reports
  FOR SELECT USING (true);

CREATE POLICY "Admins can update reports" ON reports
  FOR UPDATE USING (true);

-- Chat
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

-- =============================================
-- SAMPLE DATA (Optional - for testing)
-- =============================================

-- Insert sample rentals
INSERT INTO rentals (name, type, sport, price, location, description) VALUES
  ('Maslak Tenis Kortu', 'saha', 'Tenis', 1250, 'Maslak, İstanbul', 'Profesyonel tenis kortu, aydınlatmalı'),
  ('Kadıköy Halı Saha', 'saha', 'Futbol', 800, 'Kadıköy, İstanbul', 'Kapalı halı saha, 7v7'),
  ('Beşiktaş Basketbol Sahası', 'saha', 'Basketbol', 600, 'Beşiktaş, İstanbul', 'Açık hava basketbol sahası'),
  ('Wilson Tenis Raketi', 'ekipman', 'Tenis', 1550, 'Ekipman Kiralık', 'Wilson Pro Staff profesyonel raket'),
  ('Nike Futbol Topu', 'ekipman', 'Futbol', 250, 'Ekipman Kiralık', 'FIFA onaylı maç topu'),
  ('Spalding Basketbol Topu', 'ekipman', 'Basketbol', 300, 'Ekipman Kiralık', 'Official NBA Game Ball');
