-- ==========================================
-- SQL FIX FOR MEETINGSTRANGERS - NSFW & CALLS
-- Run this in your Supabase SQL Editor
-- ==========================================

-- 1. ADD NSFW FIELDS TO USERS TABLE
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS is_adult_verified boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS nsfw_enabled boolean DEFAULT false;

-- 2. ADD NSFW FLAG TO COMMUNITIES TABLE
ALTER TABLE communities
  ADD COLUMN IF NOT EXISTS is_nsfw boolean DEFAULT false;

-- 3. ADD NSFW FLAG TO ROOMS TABLE
ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS is_nsfw boolean DEFAULT false;

-- 4. UPDATE RLS: NSFW communities only visible to verified users
DROP POLICY IF EXISTS "Communities visible to all" ON communities;

CREATE POLICY "SFW communities visible to all"
  ON communities FOR SELECT
  USING (
    is_nsfw = false
    OR (
      is_nsfw = true
      AND auth.uid() IN (
        SELECT id FROM users
        WHERE nsfw_enabled = true
        AND is_adult_verified = true
      )
    )
  );

-- 5. UPDATE RLS: NSFW rooms only visible to verified users
DROP POLICY IF EXISTS "Rooms visible to all" ON rooms;

CREATE POLICY "SFW rooms visible to all"
  ON rooms FOR SELECT
  USING (
    is_nsfw = false
    OR (
      is_nsfw = true
      AND auth.uid() IN (
        SELECT id FROM users
        WHERE nsfw_enabled = true
        AND is_adult_verified = true
      )
    )
  );

-- 6. SEED NSFW COMMUNITIES
INSERT INTO communities (name, description, icon, color, is_nsfw)
VALUES
  ('🔞 Adults Only',     'General adult conversation. 18+ only.',          '🔞', '#e05252', true),
  ('💋 Flirty Chat',     'Playful, flirty conversation between adults.',    '💋', '#ec4899', true),
  ('🍷 Late Night',      'Late night vibes, random deep conversations.',    '🍷', '#8b5cf6', true),
  ('📸 Adult Creative',  'Adult art, photography, and creative expression.','📸', '#f59e0b', true),
  ('🔥 Hot Takes',       'Controversial opinions, spicy debates.',          '🔥', '#f97316', true),
  ('😈 No Filter',       'Say what you actually think. No judgement.',      '😈', '#6366f1', true);

-- 7. SEED NSFW ROOMS
-- (Repeat pattern for each community mapped by name)
INSERT INTO rooms (community_id, name, topic, is_nsfw)
SELECT id, '#general', 'Open conversation', true FROM communities WHERE name = '🔞 Adults Only'
UNION ALL
SELECT id, '#introductions', 'Say hello', true FROM communities WHERE name = '🔞 Adults Only'
UNION ALL
SELECT id, '#random', 'Anything goes', true FROM communities WHERE name = '🔞 Adults Only'
UNION ALL
SELECT id, '#general', 'Open conversation', true FROM communities WHERE name = '💋 Flirty Chat'
UNION ALL
SELECT id, '#introductions', 'Say hello', true FROM communities WHERE name = '💋 Flirty Chat'
UNION ALL
SELECT id, '#random', 'Anything goes', true FROM communities WHERE name = '💋 Flirty Chat'
UNION ALL
SELECT id, '#general', 'Open conversation', true FROM communities WHERE name = '🍷 Late Night'
UNION ALL
SELECT id, '#introductions', 'Say hello', true FROM communities WHERE name = '🍷 Late Night'
UNION ALL
SELECT id, '#random', 'Anything goes', true FROM communities WHERE name = '🍷 Late Night'
UNION ALL
SELECT id, '#general', 'Open conversation', true FROM communities WHERE name = '📸 Adult Creative'
UNION ALL
SELECT id, '#introductions', 'Say hello', true FROM communities WHERE name = '📸 Adult Creative'
UNION ALL
SELECT id, '#random', 'Anything goes', true FROM communities WHERE name = '📸 Adult Creative'
UNION ALL
SELECT id, '#general', 'Open conversation', true FROM communities WHERE name = '🔥 Hot Takes'
UNION ALL
SELECT id, '#introductions', 'Say hello', true FROM communities WHERE name = '🔥 Hot Takes'
UNION ALL
SELECT id, '#random', 'Anything goes', true FROM communities WHERE name = '🔥 Hot Takes'
UNION ALL
SELECT id, '#general', 'Open conversation', true FROM communities WHERE name = '😈 No Filter'
UNION ALL
SELECT id, '#introductions', 'Say hello', true FROM communities WHERE name = '😈 No Filter'
UNION ALL
SELECT id, '#random', 'Anything goes', true FROM communities WHERE name = '😈 No Filter';


-- ==========================================
-- FEATURE 2: VOICE & VIDEO CALLS
-- ==========================================

-- 8. Add call fields to meet_sessions
ALTER TABLE meet_sessions
  ADD COLUMN IF NOT EXISTS call_room_url text,
  ADD COLUMN IF NOT EXISTS call_status text DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS call_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS call_type text;
-- call_status values: 'none' | 'voice_requested' | 'video_requested' | 'active' | 'ended'
-- call_type values: null | 'voice' | 'video'

-- 9. Add is_system column to messages
ALTER TABLE messages 
  ADD COLUMN IF NOT EXISTS is_system boolean DEFAULT false;
