-- Core tables for GigShield: jobs, savings goal, and community benchmark rates

create extension if not exists "pgcrypto"; -- needed for gen_random_uuid()

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  gig_type text not null,
  platform text,
  payment numeric not null default 0,
  distance numeric default 0,
  hours_worked numeric default 0,
  date date not null default current_date,
  location text,
  expected_payment numeric default 0,
  community_average numeric default 0,
  status text default 'Fair',
  created_at timestamp with time zone default now()
);

create table if not exists savings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  goal_amount numeric not null default 0,
  current_saved numeric not null default 0,
  created_at timestamp with time zone default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  created_at timestamp with time zone default now()
);

create table if not exists community_benchmark (
  id uuid primary key default gen_random_uuid(),
  gig_type text not null unique,
  unit text not null, -- 'per_km' for distance-based gigs, 'per_hour' for time-based gigs
  average_rate numeric not null
);

-- Simple indexes to keep dashboard queries fast without any extra complexity
create index if not exists idx_jobs_date on jobs (date);
create index if not exists idx_jobs_gig_type on jobs (gig_type);