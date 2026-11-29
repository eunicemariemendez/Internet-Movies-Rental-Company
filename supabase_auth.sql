-- Author: Rupinder Kaur
-- Date: November 28, 2026
-- This script sets up staff and admin roles for the movie portal.
-- It uses the existing movies table and Supabase Auth accounts.
-- It gives each account a staff profile and replaces the original movie policies.
-- It lets guests read the catalogue, signed-in users add movies, and admins edit or delete them.

begin;

-- Create a profile for each account. New users start as staff.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'staff' check (role in ('staff', 'admin'))
);

create or replace function public.create_movie_staff_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.create_movie_staff_profile()
  from public, anon, authenticated;

drop trigger if exists create_movie_staff_profile on auth.users;
create trigger create_movie_staff_profile
  after insert on auth.users
  for each row execute function public.create_movie_staff_profile();

-- Add profiles for accounts the group has already created.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- Signed-in users can read their own role. Role changes are made in the SQL Editor.
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;

drop policy if exists "Read own movie profile" on public.profiles;
create policy "Read own movie profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Remove the original policies and replace them with role-based permissions.
alter table public.movies enable row level security;

drop policy if exists "Allow read access to movies" on public.movies;
drop policy if exists "Allow insert access to movies" on public.movies;
drop policy if exists "Allow update access to movies" on public.movies;
drop policy if exists "Allow delete access to movies" on public.movies;
drop policy if exists "Public movie catalogue" on public.movies;
drop policy if exists "Signed-in movie inserts" on public.movies;
drop policy if exists "Admin movie updates" on public.movies;
drop policy if exists "Admin movie deletes" on public.movies;

revoke all on public.movies from public, anon, authenticated;
grant select on public.movies to anon, authenticated;
grant insert (title, actors, release_year),
      update (title, actors, release_year)
  on public.movies to authenticated;
grant delete on public.movies to authenticated;
grant usage on sequence public.movies_id_seq to authenticated;

create policy "Public movie catalogue" on public.movies
  for select to anon, authenticated
  using (true);

create policy "Signed-in movie inserts" on public.movies
  for insert to authenticated
  with check (true);

create policy "Admin movie updates" on public.movies
  for update to authenticated
  using (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  ));

create policy "Admin movie deletes" on public.movies
  for delete to authenticated
  using (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  ));

commit;