-- 1. Function to notify on new message (Replies)
create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
as $$
declare
  recipient_id uuid;
  msg_preview text;
  room_n text;
begin
  -- Get room name
  select name into room_n from public.rooms where id = new.room_id;
  
  -- Preview text
  msg_preview := substring(new.content from 1 for 50);

  -- Find all users who have messaged in this room before, excluding the sender
  for recipient_id in 
    select distinct user_id 
    from public.messages 
    where room_id = new.room_id and user_id != new.user_id
  loop
    insert into public.notifications (user_id, type, data)
    values (
      recipient_id,
      'reply',
      jsonb_build_object(
        'room_id', new.room_id,
        'room_name', room_n,
        'from_username', (select username from public.users where id = new.user_id),
        'message_preview', msg_preview
      )
    );
  end loop;
  
  return new;
end;
$$;

drop trigger if exists on_message_created on public.messages;
create trigger on_message_created
  after insert on public.messages
  for each row
  execute procedure public.notify_on_message();


-- 2. Function to notify on new room
create or replace function public.notify_on_new_room()
returns trigger
language plpgsql
security definer
as $$
declare
  member_id uuid;
  comm_name text;
begin
  select name into comm_name from public.communities where id = new.community_id;

  for member_id in 
    select user_id 
    from public.community_members 
    where community_id = new.community_id
  loop
    insert into public.notifications (user_id, type, data)
    values (
      member_id,
      'new_room',
      jsonb_build_object(
        'room_id', new.id,
        'room_name', new.name,
        'community_name', comm_name
      )
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists on_room_created on public.rooms;
create trigger on_room_created
  after insert on public.rooms
  for each row
  execute procedure public.notify_on_new_room();


-- 3. RLS for notifications (already mostly there, but ensure it's tight)
alter table public.notifications enable row level security;
drop policy if exists "Users can view their own notifications" on public.notifications;
create policy "Users can view their own notifications" on public.notifications
  for select using (auth.uid() = user_id);

drop policy if exists "Users can update their own notifications" on public.notifications;
create policy "Users can update their own notifications" on public.notifications
  for update using (auth.uid() = user_id);

-- Policy to allow the trigger (security definer) to insert notifications
-- This is handled by 'security definer' on the function, but for manual inserts:
create policy "System can insert notifications" on public.notifications
  for insert with check (true); 
