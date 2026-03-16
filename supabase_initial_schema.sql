-- Enable UUID extension just in case
create extension if not exists "uuid-ossp";

-- 1. users (extends Supabase auth.users)
create table public.users (
  id uuid references auth.users not null primary key,
  username text unique not null constraint username_length check (char_length(username) >= 3 and char_length(username) <= 20),
  display_name text,
  bio text,
  avatar_url text,
  role text default 'user' check (role in ('user', 'admin')),
  created_at timestamptz default now()
);

-- 2. communities
create table public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  icon text,
  color text,
  created_at timestamptz default now()
);

-- 3. community_members
create table public.community_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  community_id uuid references public.communities(id) on delete cascade not null,
  joined_at timestamptz default now(),
  unique(user_id, community_id)
);

-- 4. rooms
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  community_id uuid references public.communities(id) on delete cascade not null,
  name text not null,
  topic text,
  created_at timestamptz default now()
);

-- 5. messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  content text not null,
  created_at timestamptz default now()
);

-- 6. meet_sessions
create table public.meet_sessions (
  id uuid primary key default gen_random_uuid(),
  user1_id uuid references public.users(id) not null,
  user2_id uuid references public.users(id) not null,
  icebreaker text,
  started_at timestamptz default now(),
  ended_at timestamptz,
  status text default 'active' check (status in ('active', 'ended'))
);

-- 7. friends
create table public.friends (
  id uuid primary key default gen_random_uuid(),
  user1_id uuid references public.users(id) not null,
  user2_id uuid references public.users(id) not null,
  created_at timestamptz default now()
);

-- 8. reports
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.messages(id) not null,
  reported_by uuid references public.users(id) not null,
  reason text,
  created_at timestamptz default now()
);

-- 9. notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  type text check (type in ('reply', 'match', 'new_room', 'friend_request')),
  data jsonb,
  read boolean default false,
  created_at timestamptz default now()
);

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.rooms enable row level security;
alter table public.messages enable row level security;
alter table public.meet_sessions enable row level security;
alter table public.friends enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

-- RLS POLICIES

-- users: select public, insert/update own row only
create policy "users select public" on public.users for select using (true);
create policy "users insert own only" on public.users for insert with check (auth.uid() = id);
create policy "users update own only" on public.users for update using (auth.uid() = id);

-- communities: select public
create policy "communities select public" on public.communities for select using (true);

-- messages: select public (authenticated), insert own only, delete own or admin
create policy "messages select public" on public.messages for select using (auth.role() = 'authenticated');
create policy "messages insert own only" on public.messages for insert with check (auth.uid() = user_id);
create policy "messages delete own or admin" on public.messages for delete using (
  auth.uid() = user_id or 
  exists (select 1 from public.users where id = auth.uid() and role = 'admin')
);

-- community_members: select public, insert/delete own only
create policy "community_members select public" on public.community_members for select using (true);
create policy "community_members insert own only" on public.community_members for insert with check (auth.uid() = user_id);
create policy "community_members delete own only" on public.community_members for delete using (auth.uid() = user_id);

-- rooms: select public
create policy "rooms select public" on public.rooms for select using (true);

-- notifications: select/update own only
create policy "notifications select own only" on public.notifications for select using (auth.uid() = user_id);
create policy "notifications update own only" on public.notifications for update using (auth.uid() = user_id);

-- reports: insert authenticated, select admin only
create policy "reports insert authenticated" on public.reports for insert with check (auth.role() = 'authenticated' and auth.uid() = reported_by);
create policy "reports select admin only" on public.reports for select using (
  exists (select 1 from public.users where id = auth.uid() and role = 'admin')
);

-- Additional basic policies for complete access
create policy "meet_sessions select participants" on public.meet_sessions for select using (auth.uid() = user1_id or auth.uid() = user2_id);
create policy "friends select own" on public.friends for select using (auth.uid() = user1_id or auth.uid() = user2_id);


-- SEED DATA
-- Insert communities and rooms
do $$ 
declare
  c_temp uuid;
begin
  -- General
  insert into public.communities (name, description, icon, color) values ('General', 'Talk about literally anything', '🌍', '#6366f1') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-chat', 'General chat room'), (c_temp, 'news-updates', 'News and updates'), (c_temp, 'recommendations', 'Share recommendations'), (c_temp, 'off-topic', 'Random discussions');

  -- Gaming
  insert into public.communities (name, description, icon, color) values ('Gaming', 'Games, consoles, streams, metas', '🎮', '#10b981') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-gaming', 'General gaming talk'), (c_temp, 'news-gaming', 'Gaming news'), (c_temp, 'recommendations', 'Game recommendations'), (c_temp, 'off-topic', 'Not gaming');

  -- Music
  insert into public.communities (name, description, icon, color) values ('Music', 'Genres, artists, playlists, vibes', '🎵', '#f59e0b') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-music', 'General music talk'), (c_temp, 'news-music', 'Music news'), (c_temp, 'recommendations', 'Music recommendations'), (c_temp, 'off-topic', 'Not music');

  -- Tech & Dev
  insert into public.communities (name, description, icon, color) values ('Tech & Dev', 'Code, gadgets, startups, AI', '💻', '#3b82f6') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-tech', 'General tech talk'), (c_temp, 'news-tech', 'Tech news'), (c_temp, 'recommendations', 'Tech recommendations'), (c_temp, 'off-topic', 'Not tech');

  -- Creative
  insert into public.communities (name, description, icon, color) values ('Creative', 'Art, design, writing, photography', '🎨', '#ec4899') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-creative', 'General creative talk'), (c_temp, 'news-creative', 'Creative news'), (c_temp, 'recommendations', 'Creative recommendations'), (c_temp, 'off-topic', 'Not creative');

  -- Mental Health
  insert into public.communities (name, description, icon, color) values ('Mental Health', 'Safe, supportive, judgment-free', '🌱', '#22c55e') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-support', 'General support'), (c_temp, 'news-health', 'Health news'), (c_temp, 'recommendations', 'Helpful resources'), (c_temp, 'off-topic', 'Distractions');

  -- Food & Life
  insert into public.communities (name, description, icon, color) values ('Food & Life', 'Recipes, restaurants, lifestyle', '🍕', '#f97316') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-food', 'General food talk'), (c_temp, 'news-food', 'Food news'), (c_temp, 'recommendations', 'Food recommendations'), (c_temp, 'off-topic', 'Not food');

  -- Fitness
  insert into public.communities (name, description, icon, color) values ('Fitness', 'Workouts, nutrition, motivation', '🏋️', '#ef4444') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-fitness', 'General fitness talk'), (c_temp, 'news-fitness', 'Fitness news'), (c_temp, 'recommendations', 'Fitness recommendations'), (c_temp, 'off-topic', 'Not fitness');

  -- Movies & TV
  insert into public.communities (name, description, icon, color) values ('Movies & TV', 'Reviews, recommendations, theories', '🎬', '#8b5cf6') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-movies', 'General movies talk'), (c_temp, 'news-movies', 'Movies news'), (c_temp, 'recommendations', 'Movies recommendations'), (c_temp, 'off-topic', 'Not movies');

  -- Travel
  insert into public.communities (name, description, icon, color) values ('Travel', 'Stories, tips, dream destinations', '✈️', '#06b6d4') returning id into c_temp;
  insert into public.rooms (community_id, name, topic) values (c_temp, 'general-travel', 'General travel talk'), (c_temp, 'news-travel', 'Travel news'), (c_temp, 'recommendations', 'Travel recommendations'), (c_temp, 'off-topic', 'Not travel');
end $$;
