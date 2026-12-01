-- Esquema inicial de GoTrip para Supabase.
-- Ejecutar en el SQL Editor del proyecto. Las contrasenas se gestionan con Supabase Auth.

create table if not exists public.cities (
  id text primary key,
  name text not null,
  country text not null,
  title text not null,
  region text not null,
  description text not null default '',
  photo_url text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  constraint cities_coordinates_check check (
    (latitude is null or latitude between -90 and 90)
    and (longitude is null or longitude between -180 and 180)
  )
);

create table if not exists public.attractions (
  id text primary key,
  city_id text not null references public.cities(id) on update cascade on delete restrict,
  name text not null,
  country text not null,
  description text not null default '',
  details text not null default '',
  photo_url text,
  address text,
  attraction_type text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  constraint attractions_coordinates_check check (
    (latitude is null or latitude between -90 and 90)
    and (longitude is null or longitude between -180 and 180)
  )
);

create index if not exists attractions_city_id_idx on public.attractions(city_id);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  city_id text references public.cities(id) on update cascade on delete set null,
  destination text not null,
  start_date date,
  end_date date,
  status text not null default 'planning'
    check (status in ('planning', 'ongoing', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  constraint trips_date_range_check check (
    start_date is null or end_date is null or end_date >= start_date
  )
);

create index if not exists trips_user_id_idx on public.trips(user_id);

create table if not exists public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid,
  attraction_id text references public.attractions(id) on update cascade on delete set null,
  activity_date date not null,
  activity_time time,
  title text not null,
  place text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint itinerary_items_trip_owner_fkey
    foreign key (trip_id, user_id)
    references public.trips(id, user_id)
    on delete cascade
);

create index if not exists itinerary_items_user_date_idx
  on public.itinerary_items(user_id, activity_date);
create index if not exists itinerary_items_trip_id_idx
  on public.itinerary_items(trip_id);

create table if not exists public.user_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attraction_id text references public.attractions(id) on update cascade on delete set null,
  name text not null,
  city text not null default '',
  place_status text not null check (place_status in ('visited', 'favorite')),
  created_at timestamptz not null default now()
);

create index if not exists user_places_user_id_idx on public.user_places(user_id);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trips_set_updated_at on public.trips;
create trigger trips_set_updated_at
  before update on public.trips
  for each row execute function public.set_updated_at();

drop trigger if exists itinerary_items_set_updated_at on public.itinerary_items;
create trigger itinerary_items_set_updated_at
  before update on public.itinerary_items
  for each row execute function public.set_updated_at();

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.cities enable row level security;
alter table public.attractions enable row level security;
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.user_places enable row level security;
alter table public.user_preferences enable row level security;

drop policy if exists "Anyone can read cities" on public.cities;
create policy "Anyone can read cities"
  on public.cities for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can read attractions" on public.attractions;
create policy "Anyone can read attractions"
  on public.attractions for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can read their profile" on public.profiles;
create policy "Users can read their profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users can manage their trips" on public.trips;
create policy "Users can manage their trips"
  on public.trips for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage their itinerary" on public.itinerary_items;
create policy "Users can manage their itinerary"
  on public.itinerary_items for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage their places" on public.user_places;
create policy "Users can manage their places"
  on public.user_places for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage their preferences" on public.user_preferences;
create policy "Users can manage their preferences"
  on public.user_preferences for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select on public.cities, public.attractions to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete
  on public.trips, public.itinerary_items, public.user_places, public.user_preferences
  to authenticated;
