-- Core tables for GigShield: jobs, savings goal, profiles, and community benchmark rates

create extension if not exists "pgcrypto"; -- needed for gen_random_uuid()

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  gig_type text not null,
  platform text,
  role text,
  payment numeric not null default 0,
  distance numeric default 0,
  hours_worked numeric default 0,
  date date not null default current_date,
  time_of_day text default 'Evening',
  location text,
  notes text,
  expected_payment numeric default 0,
  community_average numeric default 0,
  safety_score numeric,
  status text default 'Fair',
  created_at timestamp with time zone default now()
);

create table if not exists savings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  goal_name text default 'Emergency Fund',
  goal_amount numeric not null default 0,
  current_saved numeric not null default 0,
  created_at timestamp with time zone default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  city text,
  preferred_language text default 'en',
  trusted_contact_name text,
  trusted_contact_phone text,
  created_at timestamp with time zone default now()
);

create table if not exists community_benchmark (
  id uuid primary key default gen_random_uuid(),
  gig_type text not null unique,
  unit text not null, -- 'per_km' for distance-based gigs, 'per_hour' for time-based gigs
  average_rate numeric not null
);

-- Indexes to keep dashboard queries fast
create index if not exists idx_jobs_user_date on jobs (user_id, date);
create index if not exists idx_jobs_gig_type on jobs (gig_type);

-- Enable Row Level Security (RLS)
alter table jobs enable row level security;
alter table savings enable row level security;
alter table profiles enable row level security;
alter table community_benchmark enable row level security;

-- Users can only manage their own jobs
create policy "Users manage own jobs" on jobs
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Users can only manage their own savings
create policy "Users manage own savings" on savings
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Users can only manage their own profile
create policy "Users manage own profile" on profiles
  for all using (auth.uid() = id)
  with check (auth.uid() = id);

-- Community benchmark rates are readable by all authenticated users
create policy "Readable community benchmarks" on community_benchmark
  for select using (true);
