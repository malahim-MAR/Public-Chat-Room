-- ==========================================
-- SQL FIX FOR MEETINGSTRANGERS
-- Run this in your Supabase SQL Editor
-- ==========================================

-- 1. FIX USER RLS POLICIES
DROP POLICY IF EXISTS "users select public" ON public.users;
DROP POLICY IF EXISTS "users insert own only" ON public.users;
DROP POLICY IF EXISTS "users update own only" ON public.users;
DROP POLICY IF EXISTS "Users can view profiles" ON public.users;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Public user read" ON public.users;

CREATE POLICY "Users can view profiles" ON public.users FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- 2. FIX COMMUNITY_MEMBERS RLS POLICIES
DROP POLICY IF EXISTS "community_members select public" ON public.community_members;
DROP POLICY IF EXISTS "community_members insert own only" ON public.community_members;
DROP POLICY IF EXISTS "community_members delete own only" ON public.community_members;
DROP POLICY IF EXISTS "Users can join communities" ON public.community_members;
DROP POLICY IF EXISTS "Users can leave communities" ON public.community_members;
DROP POLICY IF EXISTS "Anyone can view members" ON public.community_members;

CREATE POLICY "Anyone can view members" ON public.community_members FOR SELECT USING (true);
CREATE POLICY "Users can join communities" ON public.community_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can leave communities" ON public.community_members FOR DELETE USING (auth.uid() = user_id);

-- 3. FIX MESSAGES RLS POLICIES
DROP POLICY IF EXISTS "messages select public" ON public.messages;
DROP POLICY IF EXISTS "messages insert own only" ON public.messages;
DROP POLICY IF EXISTS "messages delete own or admin" ON public.messages;
DROP POLICY IF EXISTS "Anyone can read messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
DROP POLICY IF EXISTS "Users can delete own messages" ON public.messages;

CREATE POLICY "Anyone can read messages" ON public.messages FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can send messages" ON public.messages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own messages" ON public.messages FOR DELETE USING (auth.uid() = user_id);

-- 4. FIX MEET_SESSIONS RLS POLICIES
DROP POLICY IF EXISTS "meet_sessions select participants" ON public.meet_sessions;
DROP POLICY IF EXISTS "Users can create sessions" ON public.meet_sessions;
DROP POLICY IF EXISTS "Users can view own sessions" ON public.meet_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON public.meet_sessions;

CREATE POLICY "Users can create sessions" ON public.meet_sessions FOR INSERT WITH CHECK (auth.uid() = user1_id);
CREATE POLICY "Users can view own sessions" ON public.meet_sessions FOR SELECT USING (auth.uid() = user1_id OR auth.uid() = user2_id);
CREATE POLICY "Users can update own sessions" ON public.meet_sessions FOR UPDATE USING (auth.uid() = user1_id OR auth.uid() = user2_id);

-- 5. FIX NOTIFICATIONS RLS POLICIES
DROP POLICY IF EXISTS "notifications select own only" ON public.notifications;
DROP POLICY IF EXISTS "notifications update own only" ON public.notifications;
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Anyone authenticated can insert notifications" ON public.notifications;

CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Anyone authenticated can insert notifications" ON public.notifications FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 6. ENABLE REALTIME
-- Note: This requires admin privileges. If you get an error, enable it manually via Supabase Dashboard -> Database -> Replication
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Could not add messages to realtime publication automatically.';
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Could not add notifications to realtime publication automatically.';
  END;
END $$;

-- 7. STORAGE BUCKET: AVATARS
-- Note: Creating buckets via SQL is complex in Supabase. 
-- Recommendation: Go to Storage -> New Bucket -> name it "avatars" -> toggle Public to ON.
-- Then run these policies:

-- Allow public read of avatars
DROP POLICY IF EXISTS "Avatar public read" ON storage.objects;
CREATE POLICY "Avatar public read" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

-- Allow authenticated users to upload their own avatar
DROP POLICY IF EXISTS "Avatar upload" ON storage.objects;
CREATE POLICY "Avatar upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'avatars' AND
  auth.role() = 'authenticated'
);
