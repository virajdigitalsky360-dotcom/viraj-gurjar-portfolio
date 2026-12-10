-- Run this script in Supabase SQL Editor for your project.
-- Admin authorization uses the server-managed app_metadata role claim.
-- Never authorize writes using user-editable user_metadata.
create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 800),
  category text not null default 'featured' check (category in ('featured','reel','youtube','client')),
  video_url text,
  thumbnail_url text,
  external_url text,
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_settings (
  id text primary key check (id = 'main'),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.portfolio_settings enable row level security;

drop policy if exists "Anyone can read published projects" on public.projects;
create policy "Anyone can read published projects" on public.projects for select to anon, authenticated using (published = true);
drop policy if exists "Admins can read all projects" on public.projects;
create policy "Admins can read all projects" on public.projects for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com');
drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects" on public.projects for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com');
drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects" on public.projects for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com');
drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects" on public.projects for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com');

drop policy if exists "Anyone can read portfolio settings" on public.portfolio_settings;
create policy "Anyone can read portfolio settings" on public.portfolio_settings for select to anon, authenticated using (id = 'main');
drop policy if exists "Admins can insert portfolio settings" on public.portfolio_settings;
create policy "Admins can insert portfolio settings" on public.portfolio_settings for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com' and id = 'main');
drop policy if exists "Admins can update portfolio settings" on public.portfolio_settings;
create policy "Admins can update portfolio settings" on public.portfolio_settings for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com' and id = 'main');

grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;
grant select on public.portfolio_settings to anon, authenticated;
grant insert, update on public.portfolio_settings to authenticated;

-- Create a PUBLIC bucket for thumbnails and published portfolio videos.
-- Do not upload private client material or confidential footage to this bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 104857600, array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm'])
on conflict (id) do update set public = true, file_size_limit = 104857600, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media" on storage.objects for select to anon, authenticated using (bucket_id = 'portfolio-media');
drop policy if exists "Admins can upload portfolio media" on storage.objects;
create policy "Admins can upload portfolio media" on storage.objects for insert to authenticated with check (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com');
drop policy if exists "Admins can update portfolio media" on storage.objects;
create policy "Admins can update portfolio media" on storage.objects for update to authenticated using (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com') with check (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and (auth.jwt() ->> 'email') = 'viraj.digitalsky360@gmail.com');
drop policy if exists "Admins can delete portfolio media" on storage.objects;
create policy "Admins can delete portfolio media" on storage.objects for delete to authenticated using (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- After creating your Auth user, set their role from a trusted server/SQL session:
-- update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'::jsonb where email = 'YOUR_ADMIN_EMAIL';
-- Then sign out and back in so a fresh access token contains the admin role.
