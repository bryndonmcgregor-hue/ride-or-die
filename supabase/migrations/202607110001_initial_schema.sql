create extension if not exists pgcrypto with schema extensions;

create type public.coaster_status as enum ('operating', 'seasonal', 'closed', 'announced');
create type public.swipe_choice as enum ('ride', 'die', 'unknown');
create type public.review_status as enum ('published', 'hidden', 'pending');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username is null or username ~ '^[a-zA-Z0-9_]{3,24}$'),
  display_name text check (display_name is null or char_length(display_name) <= 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.parks (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 160),
  city text,
  region text,
  country_code text not null default 'US' check (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.coasters (
  id uuid primary key default extensions.gen_random_uuid(),
  park_id uuid not null references public.parks(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 160),
  tagline text check (tagline is null or char_length(tagline) <= 240),
  manufacturer text,
  opened_year smallint check (opened_year is null or opened_year between 1880 and 2200),
  speed_mph numeric(6,2) check (speed_mph is null or speed_mph >= 0),
  drop_feet numeric(7,2) check (drop_feet is null or drop_feet >= 0),
  image_url text,
  image_alt text,
  image_attribution text,
  accent_color text not null default '#d9ff57' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  badge text check (badge is null or char_length(badge) <= 40),
  status public.coaster_status not null default 'operating',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  coaster_id uuid not null references public.coasters(id) on delete cascade,
  rating numeric(2,1) not null check (rating between 0.5 and 5 and rating * 2 = trunc(rating * 2)),
  review_text text check (review_text is null or char_length(review_text) <= 5000),
  preferred_seat text check (preferred_seat is null or char_length(preferred_seat) <= 80),
  status public.review_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, coaster_id)
);

create table public.swipes (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  coaster_id uuid not null references public.coasters(id) on delete cascade,
  choice public.swipe_choice not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, coaster_id)
);

create index coasters_park_id_idx on public.coasters(park_id);
create index coasters_status_idx on public.coasters(status);
create index reviews_coaster_id_published_idx on public.reviews(coaster_id) where status = 'published';
create index reviews_user_id_idx on public.reviews(user_id);
create index swipes_user_id_idx on public.swipes(user_id);
create index swipes_coaster_id_idx on public.swipes(coaster_id);

create function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger parks_set_updated_at before update on public.parks
for each row execute function public.set_updated_at();
create trigger coasters_set_updated_at before update on public.coasters
for each row execute function public.set_updated_at();
create trigger reviews_set_updated_at before update on public.reviews
for each row execute function public.set_updated_at();
create trigger swipes_set_updated_at before update on public.swipes
for each row execute function public.set_updated_at();

create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create view public.coaster_stats
with (security_invoker = true)
as
select
  c.id as coaster_id,
  count(distinct r.id)::integer as review_count,
  coalesce(round(avg(r.rating), 2), 0)::numeric as average_rating,
  0::integer as ride_count,
  0::integer as die_count
from public.coasters c
left join public.reviews r on r.coaster_id = c.id and r.status = 'published'
group by c.id;

alter table public.profiles enable row level security;
alter table public.parks enable row level security;
alter table public.coasters enable row level security;
alter table public.reviews enable row level security;
alter table public.swipes enable row level security;

revoke all on table public.profiles, public.parks, public.coasters, public.reviews, public.swipes from anon, authenticated;
revoke all on table public.coaster_stats from anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;

grant select on public.parks, public.coasters, public.coaster_stats to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update on public.profiles to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant select, insert, update, delete on public.swipes to authenticated;

create policy "Public profiles are readable"
on public.profiles for select to anon, authenticated using (true);
create policy "Users update their profile"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Parks are publicly readable"
on public.parks for select to anon, authenticated using (true);
create policy "Operating coasters are publicly readable"
on public.coasters for select to anon, authenticated using (status in ('operating', 'seasonal'));

create policy "Published reviews are publicly readable"
on public.reviews for select to anon, authenticated
using (status = 'published' or (select auth.uid()) = user_id);
create policy "Users create their reviews"
on public.reviews for insert to authenticated
with check ((select auth.uid()) = user_id and status = 'published');
create policy "Users update their reviews"
on public.reviews for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id and status = 'published');
create policy "Users delete their reviews"
on public.reviews for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "Users read their swipes"
on public.swipes for select to authenticated
using ((select auth.uid()) = user_id);
create policy "Users create their swipes"
on public.swipes for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy "Users update their swipes"
on public.swipes for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Users delete their swipes"
on public.swipes for delete to authenticated
using ((select auth.uid()) = user_id);
