-- Run this entire file in your Supabase SQL Editor

-- 1. Profiles table (extends Supabase auth)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text,
  role text not null default 'student'
);
alter table public.profiles enable row level security;
create policy "Users can read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Admins can read all profiles" on public.profiles for select using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);
create policy "Admins can insert profiles" on public.profiles for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', new.email), coalesce(new.raw_user_meta_data->>'role', 'student'));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- 2. Missions table
create table public.missions (
  id uuid default gen_random_uuid() primary key,
  category text not null,
  text text not null,
  added_by uuid references auth.users,
  created_at timestamptz default now()
);
alter table public.missions enable row level security;
create policy "Everyone can read missions" on public.missions for select using (true);
create policy "Admins can insert missions" on public.missions for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  or auth.uid() is not null
);
create policy "Admins can delete missions" on public.missions for delete using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  or added_by = auth.uid()
);

-- 3. Progress table
create table public.progress (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  mission_id uuid references public.missions not null,
  day_index integer not null,
  done boolean default false,
  updated_at timestamptz default now(),
  unique(user_id, mission_id, day_index)
);
alter table public.progress enable row level security;
create policy "Students manage own progress" on public.progress for all using (auth.uid() = user_id);
create policy "Admins read all progress" on public.progress for select using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
);

-- 4. Seed default missions
insert into public.missions (category, text) values
('Communication', 'Start a conversation with a teacher before or after a lesson'),
('Communication', 'Keep a conversation going for at least 10 exchanges'),
('Communication', 'Ask "Why?" or "How about you?" during a conversation'),
('Communication', 'Tell a story about yourself that lasts at least one minute'),
('Communication', 'Ask a teacher about their hometown, family, hobbies, or dreams'),
('Communication', 'Greet every teacher in English — morning, afternoon, and evening'),
('Classroom', 'Ask at least 3 questions in every group lesson'),
('Classroom', 'Speak first at least once in every lesson'),
('Classroom', 'Share an opinion even if you are not completely confident'),
('Classroom', 'Ask another student a question during class'),
('Classroom', 'Respond to another student''s comment in class'),
('Classroom', 'Use one new phrase you heard the previous day'),
('Real World', 'Order food in English and ask a question about the menu'),
('Real World', 'Ask hotel staff a question — any question'),
('Real World', 'Ask a local for a recommendation'),
('Real World', 'Ask for directions instead of using Google Maps'),
('Real World', 'Handle one real-life situation using only English'),
('Real World', 'Start a short conversation with a Grab driver or shop staff'),
('Photo Missions', 'Take a photo with every teacher you have a lesson with today'),
('Photo Missions', 'Take a photo with a new friend or acquaintance you made today'),
('Photo Missions', 'Take a photo with a restaurant or cafe staff member'),
('Photo Missions', 'Take a photo with someone you talked to outside the school'),
('Reflection', 'Write a short English diary tonight — at least 5 sentences'),
('Reflection', 'Write down one thing you were proud of today'),
('Reflection', 'Write down three useful phrases you heard today'),
('Reflection', 'Write down one moment when you used English without overthinking'),
('Reflection', 'Write down one thing you want to keep doing after returning to Japan');
