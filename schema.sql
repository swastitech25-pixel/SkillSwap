-- ============================================================================
-- SkillSwap PostgreSQL Schema for Supabase
-- Run this complete script in your Supabase Project -> SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Members
CREATE TABLE IF NOT EXISTS public.members (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT UNIQUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Computer Science',
  year_of_study TEXT NOT NULL DEFAULT 'Undergraduate',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  teaching_skills TEXT[] NOT NULL DEFAULT '{}',
  learning_interests TEXT[] NOT NULL DEFAULT '{}',
  roll_number TEXT NOT NULL DEFAULT '2024CSB1142',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migrations if members table already existed
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS email TEXT UNIQUE;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT 'Computer Science';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS year_of_study TEXT NOT NULL DEFAULT 'Undergraduate';

-- 2. Skill Offers
CREATE TABLE IF NOT EXISTS public.skill_offers (
  id TEXT PRIMARY KEY,
  mentor_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 10),
  category TEXT NOT NULL CHECK (category IN (
    'Programming', 'Web Development', 'Design', 'Mathematics',
    'Languages', 'Music', 'Communication', 'Business'
  )),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes IN (30, 60)),
  credit_cost INTEGER NOT NULL CHECK (credit_cost BETWEEN 1 AND 5),
  avg_rating NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  review_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_offers_mentor ON public.skill_offers(mentor_id);
CREATE INDEX IF NOT EXISTS idx_skill_offers_category ON public.skill_offers(category);

-- 3. Time Slots
CREATE TABLE IF NOT EXISTS public.time_slots (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL REFERENCES public.skill_offers(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_time_slots_offer ON public.time_slots(offer_id);
CREATE INDEX IF NOT EXISTS idx_time_slots_start ON public.time_slots(start_time);

-- 4. Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL REFERENCES public.skill_offers(id) ON DELETE CASCADE,
  slot_id TEXT NOT NULL UNIQUE REFERENCES public.time_slots(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  skill_title TEXT NOT NULL,
  credit_cost INTEGER NOT NULL CHECK (credit_cost BETWEEN 1 AND 5),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes IN (30, 60)),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Booked', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  refund_amount INTEGER,
  CHECK (learner_id <> mentor_id)
);

CREATE INDEX IF NOT EXISTS idx_bookings_learner ON public.bookings(learner_id);
CREATE INDEX IF NOT EXISTS idx_bookings_mentor ON public.bookings(mentor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);

-- 5. Credit Ledger (Single Source of Truth: balance = 10 + SUM(amount))
CREATE TABLE IF NOT EXISTS public.credit_ledger (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  booking_id TEXT REFERENCES public.bookings(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('Booking deduction', 'Cancellation refund', 'Teaching reward')),
  amount INTEGER NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credit_ledger_member ON public.credit_ledger(member_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ledger_booking_type
  ON public.credit_ledger(booking_id, member_id, type)
  WHERE booking_id IS NOT NULL;

-- 6. Ratings & 7. Reviews
CREATE TABLE IF NOT EXISTS public.ratings (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  offer_id TEXT NOT NULL REFERENCES public.skill_offers(id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id TEXT PRIMARY KEY,
  rating_id TEXT NOT NULL UNIQUE REFERENCES public.ratings(id) ON DELETE CASCADE,
  booking_id TEXT NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  offer_id TEXT NOT NULL REFERENCES public.skill_offers(id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  learner_name TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_member ON public.notifications(member_id, is_read);

-- 9. Achievements
CREATE TABLE IF NOT EXISTS public.achievements (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (member_id, badge_key)
);

-- 10. User Preferences (Private per-member settings, goals, favorites & recently viewed)
CREATE TABLE IF NOT EXISTS public.user_preferences (
  member_id TEXT PRIMARY KEY REFERENCES public.members(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  font_size TEXT NOT NULL DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  high_contrast BOOLEAN NOT NULL DEFAULT FALSE,
  language TEXT NOT NULL DEFAULT 'en-US',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  date_format TEXT NOT NULL DEFAULT 'MMM d, yyyy',
  time_format TEXT NOT NULL DEFAULT '12h' CHECK (time_format IN ('12h', '24h')),
  notify_bookings BOOLEAN NOT NULL DEFAULT TRUE,
  notify_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  notify_cancellations BOOLEAN NOT NULL DEFAULT TRUE,
  notify_achievements BOOLEAN NOT NULL DEFAULT TRUE,
  notify_digest BOOLEAN NOT NULL DEFAULT FALSE,
  profile_visibility TEXT NOT NULL DEFAULT 'campus' CHECK (profile_visibility IN ('campus', 'mentors', 'private')),
  show_roll_number BOOLEAN NOT NULL DEFAULT TRUE,
  allow_mentor_messages BOOLEAN NOT NULL DEFAULT TRUE,
  preferred_categories TEXT[] NOT NULL DEFAULT '{}',
  weekly_goal_sessions INTEGER NOT NULL DEFAULT 3 CHECK (weekly_goal_sessions BETWEEN 1 AND 20),
  preferred_availability TEXT[] NOT NULL DEFAULT '{}',
  favorite_offer_ids TEXT[] NOT NULL DEFAULT '{}',
  recently_viewed_ids TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS font_size TEXT NOT NULL DEFAULT 'medium';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS reduced_motion BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS high_contrast BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'en-US';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS date_format TEXT NOT NULL DEFAULT 'MMM d, yyyy';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS time_format TEXT NOT NULL DEFAULT '12h';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS notify_bookings BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS notify_reminders BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS notify_cancellations BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS notify_achievements BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS notify_digest BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS profile_visibility TEXT NOT NULL DEFAULT 'campus';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS show_roll_number BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS allow_mentor_messages BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS preferred_categories TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS weekly_goal_sessions INTEGER NOT NULL DEFAULT 3;
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS preferred_availability TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS favorite_offer_ids TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.user_preferences ADD COLUMN IF NOT EXISTS recently_viewed_ids TEXT[] NOT NULL DEFAULT '{}';

-- ============================================================================
-- Helper Function: Compute Member Balance = 10 + SUM(credit_ledger.amount)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.ss_get_member_balance(p_member_id TEXT)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
  SELECT 10 + COALESCE(SUM(amount), 0)::INTEGER
  FROM public.credit_ledger
  WHERE member_id = p_member_id;
$$;

-- ============================================================================
-- Helper Function: Evaluate & Unlock Achievements Atomically
-- ============================================================================
CREATE OR REPLACE FUNCTION public.ss_sync_achievements(p_member_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_taught INTEGER;
  v_learned INTEGER;
  v_total INTEGER;
  v_categories INTEGER;
  v_avg_rating NUMERIC;
BEGIN
  SELECT COUNT(*) INTO v_taught
  FROM public.bookings
  WHERE mentor_id = p_member_id AND status = 'Completed';

  SELECT COUNT(*) INTO v_learned
  FROM public.bookings
  WHERE learner_id = p_member_id AND status = 'Completed';

  v_total := v_taught + v_learned;

  SELECT COUNT(DISTINCT o.category) INTO v_categories
  FROM public.bookings b
  JOIN public.skill_offers o ON o.id = b.offer_id
  WHERE (b.learner_id = p_member_id OR b.mentor_id = p_member_id) AND b.status = 'Completed';

  SELECT COALESCE(AVG(score), 0) INTO v_avg_rating
  FROM public.ratings
  WHERE mentor_id = p_member_id;

  IF v_taught >= 1 THEN
    INSERT INTO public.achievements(id, member_id, badge_key, title, description)
    VALUES ('ach-' || gen_random_uuid()::TEXT, p_member_id, 'first_taught', 'First Lesson Taught', 'Completed your first peer mentoring session.')
    ON CONFLICT (member_id, badge_key) DO NOTHING;
  END IF;

  IF v_learned >= 1 THEN
    INSERT INTO public.achievements(id, member_id, badge_key, title, description)
    VALUES ('ach-' || gen_random_uuid()::TEXT, p_member_id, 'first_learned', 'First Lesson Learned', 'Completed your first learning session with a peer mentor.')
    ON CONFLICT (member_id, badge_key) DO NOTHING;
  END IF;

  IF v_total >= 5 THEN
    INSERT INTO public.achievements(id, member_id, badge_key, title, description)
    VALUES ('ach-' || gen_random_uuid()::TEXT, p_member_id, 'five_sessions', '5 Sessions Completed', 'Reached 5 total completed learning and mentoring sessions.')
    ON CONFLICT (member_id, badge_key) DO NOTHING;
  END IF;

  IF v_total >= 10 THEN
    INSERT INTO public.achievements(id, member_id, badge_key, title, description)
    VALUES ('ach-' || gen_random_uuid()::TEXT, p_member_id, 'ten_sessions', '10 Sessions Completed', 'Completed 10 peer-to-peer knowledge exchange sessions.')
    ON CONFLICT (member_id, badge_key) DO NOTHING;
  END IF;

  IF v_taught >= 2 AND v_avg_rating >= 4.5 THEN
    INSERT INTO public.achievements(id, member_id, badge_key, title, description)
    VALUES ('ach-' || gen_random_uuid()::TEXT, p_member_id, 'top_mentor', 'Top Mentor', 'Maintained a 4.5+ average rating across multiple completed lessons.')
    ON CONFLICT (member_id, badge_key) DO NOTHING;
  END IF;

  IF v_categories >= 3 THEN
    INSERT INTO public.achievements(id, member_id, badge_key, title, description)
    VALUES ('ach-' || gen_random_uuid()::TEXT, p_member_id, 'skill_explorer', 'Skill Explorer', 'Completed sessions across 3 or more distinct skill categories.')
    ON CONFLICT (member_id, badge_key) DO NOTHING;
  END IF;
END;
$$;

-- ============================================================================
-- Atomic RPC: Book Skill Session (Enforces all 5 validations + row locking)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.ss_book_session(
  p_learner_id TEXT,
  p_offer_id TEXT,
  p_slot_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_offer RECORD;
  v_slot RECORD;
  v_balance INTEGER;
  v_active_count INTEGER;
  v_overlap_count INTEGER;
  v_booking_id TEXT;
  v_ledger_id TEXT;
BEGIN
  -- Lock learner row to prevent concurrent over-spending / limit races
  PERFORM 1 FROM public.members WHERE id = p_learner_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid demo member selected.';
  END IF;

  SELECT * INTO v_offer FROM public.skill_offers WHERE id = p_offer_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Skill offer not found.';
  END IF;

  -- Validation 5: Self-booking
  IF v_offer.mentor_id = p_learner_id THEN
    RAISE EXCEPTION 'You cannot book your own skill offer.';
  END IF;

  -- Lock slot row to prevent simultaneous double booking
  SELECT * INTO v_slot FROM public.time_slots
  WHERE id = p_slot_id AND offer_id = p_offer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected time slot was not found for this skill.';
  END IF;

  -- Validation 2: Slot unavailable or in the past
  IF NOT v_slot.is_available OR v_slot.start_time <= NOW() THEN
    RAISE EXCEPTION 'This time slot is no longer available or has already passed.';
  END IF;

  -- Validation 3: Maximum 3 active Booked sessions
  SELECT COUNT(*) INTO v_active_count
  FROM public.bookings
  WHERE learner_id = p_learner_id AND status = 'Booked';

  IF v_active_count >= 3 THEN
    RAISE EXCEPTION 'Maximum booking limit reached: you can have at most 3 active Booked sessions.';
  END IF;

  -- Validation 4: Exact start/end time overlap check
  SELECT COUNT(*) INTO v_overlap_count
  FROM public.bookings
  WHERE (learner_id = p_learner_id OR mentor_id = p_learner_id)
    AND status = 'Booked'
    AND start_time < v_slot.end_time
    AND end_time > v_slot.start_time;

  IF v_overlap_count > 0 THEN
    RAISE EXCEPTION 'Time overlap detected: you already have another active session during this time window.';
  END IF;

  -- Validation 1: Insufficient credits
  v_balance := public.ss_get_member_balance(p_learner_id);
  IF v_balance < v_offer.credit_cost THEN
    RAISE EXCEPTION 'Insufficient credits: this session costs % credits, but your balance is %.', v_offer.credit_cost, v_balance;
  END IF;

  v_booking_id := 'BK-' || upper(substring(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
  v_ledger_id := 'TX-' || upper(substring(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));

  -- Re-use or clean up any old cancelled booking on this reopened slot
  DELETE FROM public.bookings WHERE slot_id = p_slot_id AND status = 'Cancelled';

  INSERT INTO public.bookings(
    id, offer_id, slot_id, learner_id, mentor_id,
    skill_title, credit_cost, duration_minutes,
    start_time, end_time, status
  )
  VALUES (
    v_booking_id, v_offer.id, v_slot.id, p_learner_id, v_offer.mentor_id,
    v_offer.title, v_offer.credit_cost, v_offer.duration_minutes,
    v_slot.start_time, v_slot.end_time, 'Booked'
  );

  UPDATE public.time_slots SET is_available = FALSE WHERE id = v_slot.id;

  INSERT INTO public.credit_ledger(id, member_id, booking_id, type, amount, description)
  VALUES (
    v_ledger_id,
    p_learner_id,
    v_booking_id,
    'Booking deduction',
    -v_offer.credit_cost,
    'Booked session: ' || v_offer.title
  );

  INSERT INTO public.notifications(id, member_id, type, title, message)
  VALUES
    ('ntf-' || gen_random_uuid()::TEXT, p_learner_id, 'booking', 'Session Booked',
     'Confirmed "' || v_offer.title || '" (' || v_booking_id || ') for ' || v_offer.credit_cost || ' credits.'),
    ('ntf-' || gen_random_uuid()::TEXT, v_offer.mentor_id, 'booking', 'New Learner Booking',
     'A peer booked your "' || v_offer.title || '" session (' || v_booking_id || ').');

  RETURN jsonb_build_object(
    'booking_id', v_booking_id,
    'balance', public.ss_get_member_balance(p_learner_id)
  );
END;
$$;

-- ============================================================================
-- Atomic RPC: Cancel Skill Booking (Server-side 2-hour 100% vs 50% floor math)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.ss_cancel_booking(
  p_booking_id TEXT,
  p_member_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_booking RECORD;
  v_refund INTEGER;
  v_ledger_id TEXT;
BEGIN
  SELECT * INTO v_booking
  FROM public.bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  IF v_booking.learner_id <> p_member_id THEN
    RAISE EXCEPTION 'Only the learner who booked this session can cancel it.';
  END IF;

  IF v_booking.status <> 'Booked' THEN
    RAISE EXCEPTION 'Only active Booked sessions can be cancelled.';
  END IF;

  IF (v_booking.start_time - NOW()) >= INTERVAL '2 hours' THEN
    v_refund := v_booking.credit_cost;
  ELSE
    v_refund := FLOOR(v_booking.credit_cost * 0.5)::INTEGER;
  END IF;

  UPDATE public.bookings
  SET status = 'Cancelled',
      cancelled_at = NOW(),
      refund_amount = v_refund
  WHERE id = p_booking_id;

  UPDATE public.time_slots
  SET is_available = TRUE
  WHERE id = v_booking.slot_id;

  IF v_refund > 0 THEN
    v_ledger_id := 'TX-' || upper(substring(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
    INSERT INTO public.credit_ledger(id, member_id, booking_id, type, amount, description)
    VALUES (
      v_ledger_id,
      p_member_id,
      p_booking_id,
      'Cancellation refund',
      v_refund,
      'Refund for cancelled session: ' || v_booking.skill_title
    );
  END IF;

  INSERT INTO public.notifications(id, member_id, type, title, message)
  VALUES
    ('ntf-' || gen_random_uuid()::TEXT, p_member_id, 'cancellation', 'Session Cancelled',
     'Cancelled "' || v_booking.skill_title || '" (' || p_booking_id || '). Refunded ' || v_refund || ' credits.'),
    ('ntf-' || gen_random_uuid()::TEXT, v_booking.mentor_id, 'cancellation', 'Session Slot Reopened',
     'Booking ' || p_booking_id || ' for "' || v_booking.skill_title || '" was cancelled; slot reopened.');

  RETURN jsonb_build_object(
    'booking_id', p_booking_id,
    'refund_amount', v_refund,
    'balance', public.ss_get_member_balance(p_member_id)
  );
END;
$$;

-- ============================================================================
-- Atomic RPC: Complete Session (Mentor Desk -> Credit Transfer)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.ss_complete_session(
  p_booking_id TEXT,
  p_mentor_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_booking RECORD;
  v_ledger_id TEXT;
BEGIN
  SELECT * INTO v_booking
  FROM public.bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  IF v_booking.mentor_id <> p_mentor_id THEN
    RAISE EXCEPTION 'Only the session mentor can mark this session as completed.';
  END IF;

  IF v_booking.status <> 'Booked' THEN
    RAISE EXCEPTION 'Only Booked sessions can be marked as completed.';
  END IF;

  IF v_booking.start_time > NOW() THEN
    RAISE EXCEPTION 'Cannot complete a session before its scheduled start time.';
  END IF;

  UPDATE public.bookings
  SET status = 'Completed',
      completed_at = NOW()
  WHERE id = p_booking_id;

  v_ledger_id := 'TX-' || upper(substring(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
  INSERT INTO public.credit_ledger(id, member_id, booking_id, type, amount, description)
  VALUES (
    v_ledger_id,
    p_mentor_id,
    p_booking_id,
    'Teaching reward',
    v_booking.credit_cost,
    'Teaching reward: ' || v_booking.skill_title
  );

  PERFORM public.ss_sync_achievements(p_mentor_id);
  PERFORM public.ss_sync_achievements(v_booking.learner_id);

  INSERT INTO public.notifications(id, member_id, type, title, message)
  VALUES
    ('ntf-' || gen_random_uuid()::TEXT, p_mentor_id, 'reward', 'Credits Earned',
     'Session "' || v_booking.skill_title || '" completed! Earned +' || v_booking.credit_cost || ' credits.'),
    ('ntf-' || gen_random_uuid()::TEXT, v_booking.learner_id, 'completed', 'Session Completed',
     'Your session "' || v_booking.skill_title || '" is marked completed. You can now submit a rating!');

  RETURN jsonb_build_object(
    'booking_id', p_booking_id,
    'credits_earned', v_booking.credit_cost,
    'balance', public.ss_get_member_balance(p_mentor_id)
  );
END;
$$;

-- ============================================================================
-- Atomic RPC: Submit Rating & Review
-- ============================================================================
CREATE OR REPLACE FUNCTION public.ss_submit_rating(
  p_booking_id TEXT,
  p_learner_id TEXT,
  p_score INTEGER,
  p_comment TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_booking RECORD;
  v_learner_name TEXT;
  v_rating_id TEXT;
  v_review_id TEXT;
  v_avg NUMERIC(3,2);
  v_cnt INTEGER;
BEGIN
  IF p_score < 1 OR p_score > 5 THEN
    RAISE EXCEPTION 'Rating score must be between 1 and 5.';
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  IF v_booking.learner_id <> p_learner_id THEN
    RAISE EXCEPTION 'Only the learner can rate this session.';
  END IF;

  IF v_booking.status <> 'Completed' THEN
    RAISE EXCEPTION 'Only completed sessions can be rated.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.ratings WHERE booking_id = p_booking_id) THEN
    RAISE EXCEPTION 'This session has already been rated.';
  END IF;

  SELECT name INTO v_learner_name FROM public.members WHERE id = p_learner_id;
  v_rating_id := 'rat-' || gen_random_uuid()::TEXT;
  v_review_id := 'rev-' || gen_random_uuid()::TEXT;

  INSERT INTO public.ratings(id, booking_id, offer_id, mentor_id, learner_id, score)
  VALUES (v_rating_id, p_booking_id, v_booking.offer_id, v_booking.mentor_id, p_learner_id, p_score);

  INSERT INTO public.reviews(id, rating_id, booking_id, offer_id, mentor_id, learner_id, learner_name, comment, score)
  VALUES (v_review_id, v_rating_id, p_booking_id, v_booking.offer_id, v_booking.mentor_id, p_learner_id, COALESCE(v_learner_name, 'Student'), COALESCE(trim(p_comment), ''), p_score);

  SELECT COALESCE(ROUND(AVG(score), 2), 0), COUNT(*)
  INTO v_avg, v_cnt
  FROM public.ratings
  WHERE offer_id = v_booking.offer_id;

  UPDATE public.skill_offers
  SET avg_rating = v_avg, review_count = v_cnt
  WHERE id = v_booking.offer_id;

  PERFORM public.ss_sync_achievements(v_booking.mentor_id);

  INSERT INTO public.notifications(id, member_id, type, title, message)
  VALUES ('ntf-' || gen_random_uuid()::TEXT, v_booking.mentor_id, 'rating', 'New Session Rating',
    v_learner_name || ' rated "' || v_booking.skill_title || '" ' || p_score || '/5 stars.');

  RETURN jsonb_build_object('rating_id', v_rating_id, 'avg_rating', v_avg, 'review_count', v_cnt);
END;
$$;

-- ============================================================================
-- Security: Row Level Security (RLS)
-- Browser clients can read public showcase data; mutations go through backend RPCs.
-- ============================================================================
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read members" ON public.members;
CREATE POLICY "Public read demo or own member" ON public.members
  FOR SELECT USING (is_demo = TRUE OR auth.uid() = auth_user_id);

DROP POLICY IF EXISTS "Own member update" ON public.members;
CREATE POLICY "Own member update" ON public.members
  FOR UPDATE USING (auth.uid() = auth_user_id)
  WITH CHECK (auth.uid() = auth_user_id);

DROP POLICY IF EXISTS "Public read offers" ON public.skill_offers;
CREATE POLICY "Public read offers" ON public.skill_offers FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read slots" ON public.time_slots;
CREATE POLICY "Public read slots" ON public.time_slots FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read bookings" ON public.bookings;
CREATE POLICY "Public read bookings" ON public.bookings FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read reviews" ON public.reviews;
CREATE POLICY "Public read reviews" ON public.reviews FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Member scoped preferences select" ON public.user_preferences;
CREATE POLICY "Member scoped preferences select" ON public.user_preferences
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.members m
      WHERE m.id = user_preferences.member_id
        AND (m.auth_user_id = auth.uid() OR m.is_demo = TRUE)
    )
  );

DROP POLICY IF EXISTS "Own preferences upsert" ON public.user_preferences;
CREATE POLICY "Own preferences upsert" ON public.user_preferences
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.members m
      WHERE m.id = user_preferences.member_id
        AND m.auth_user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.members m
      WHERE m.id = user_preferences.member_id
        AND m.auth_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Member scoped notifications" ON public.notifications;
CREATE POLICY "Member scoped notifications" ON public.notifications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.members m
      WHERE m.id = notifications.member_id
        AND (m.auth_user_id = auth.uid() OR m.is_demo = TRUE)
    )
  );
