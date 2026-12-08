-- ============================================================================
-- MIGRATION 002: EXPLICIT ADMIN AUTHORIZATION & STRICT RLS POLICIES
-- Safe, non-destructive, idempotent migration for existing Renukappa's Art DBs.
-- Preserves all existing tables, artworks, settings, FAQs, and enquiries.
-- ============================================================================

-- 1. Create admin_users table if not already present
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Only allow an authenticated user to read their own admin authorization row.
-- No INSERT/UPDATE/DELETE policies exist for anon or authenticated users.
drop policy if exists "Users can view their own admin record" on public.admin_users;
create policy "Users can view their own admin record"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 2. Create secure SECURITY DEFINER helper using auth.uid() with fixed search_path
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 3. Verify UUID exists in auth.users and matches girishshetty271@gmail.com before inserting
do $$
declare
  v_expected_id constant uuid := '2f92d3cb-accd-4b95-9648-496156b3e116';
  v_expected_email constant text := 'girishshetty271@gmail.com';
  v_actual_email text;
begin
  select lower(email)
    into v_actual_email
    from auth.users
   where id = v_expected_id;

  if v_actual_email is null then
    raise exception 'Migration aborted: user UUID % was not found in auth.users.', v_expected_id;
  end if;

  if v_actual_email <> lower(v_expected_email) then
    raise exception 'Migration aborted: UUID % belongs to %, expected %.',
      v_expected_id, v_actual_email, v_expected_email;
  end if;

  insert into public.admin_users (user_id, email, role)
  values (v_expected_id, v_expected_email, 'admin')
  on conflict (user_id) do update
    set email = excluded.email,
        role = 'admin';
end $$;

-- 4. Grant baseline PostgreSQL role privileges (enforced together with RLS below)
grant usage on schema public to anon, authenticated;

revoke all on table public.admin_users from anon, public;
grant select on table public.admin_users to authenticated;

grant select on table public.artworks to anon;
grant select, insert, update, delete on table public.artworks to authenticated;

grant select on table public.site_settings to anon;
grant select, insert, update, delete on table public.site_settings to authenticated;

grant select on table public.faqs to anon;
grant select, insert, update, delete on table public.faqs to authenticated;

grant insert on table public.enquiries to anon;
grant select, insert, update, delete on table public.enquiries to authenticated;

-- 5. Tighten RLS policies on artworks
alter table public.artworks enable row level security;

drop policy if exists "Public can read published artworks" on public.artworks;
create policy "Public can read published artworks"
  on public.artworks
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Admin full access to artworks" on public.artworks;
drop policy if exists "Admin can read all artworks" on public.artworks;
create policy "Admin can read all artworks"
  on public.artworks
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admin can insert artworks" on public.artworks;
create policy "Admin can insert artworks"
  on public.artworks
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admin can update artworks" on public.artworks;
create policy "Admin can update artworks"
  on public.artworks
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin can delete artworks" on public.artworks;
create policy "Admin can delete artworks"
  on public.artworks
  for delete
  to authenticated
  using (public.is_admin());

-- 5. Tighten RLS policies on site_settings
alter table public.site_settings enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can manage site settings" on public.site_settings;
drop policy if exists "Admin can insert site settings" on public.site_settings;
create policy "Admin can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admin can update site settings" on public.site_settings;
create policy "Admin can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin can delete site settings" on public.site_settings;
create policy "Admin can delete site settings"
  on public.site_settings
  for delete
  to authenticated
  using (public.is_admin());

-- 6. Tighten RLS policies on faqs
alter table public.faqs enable row level security;

drop policy if exists "Public can read published faqs" on public.faqs;
create policy "Public can read published faqs"
  on public.faqs
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Admin full access to faqs" on public.faqs;
drop policy if exists "Admin can read all faqs" on public.faqs;
create policy "Admin can read all faqs"
  on public.faqs
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admin can insert faqs" on public.faqs;
create policy "Admin can insert faqs"
  on public.faqs
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admin can update faqs" on public.faqs;
create policy "Admin can update faqs"
  on public.faqs
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin can delete faqs" on public.faqs;
create policy "Admin can delete faqs"
  on public.faqs
  for delete
  to authenticated
  using (public.is_admin());

-- 7. Tighten RLS policies on enquiries
alter table public.enquiries enable row level security;

drop policy if exists "Public can submit enquiries" on public.enquiries;
create policy "Public can submit enquiries"
  on public.enquiries
  for insert
  to anon, authenticated
  with check (
    char_length(trim(visitor_name)) > 0
    and char_length(trim(email)) > 0
  );

drop policy if exists "Admin can read enquiries" on public.enquiries;
create policy "Admin can read enquiries"
  on public.enquiries
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admin can update enquiries" on public.enquiries;
create policy "Admin can update enquiries"
  on public.enquiries
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin can delete enquiries" on public.enquiries;
create policy "Admin can delete enquiries"
  on public.enquiries
  for delete
  to authenticated
  using (public.is_admin());

-- 8. Tighten Supabase Storage policies for artworks & artist-assets
drop policy if exists "Public can view gallery and artist images" on storage.objects;
create policy "Public can view gallery and artist images"
  on storage.objects
  for select
  to public
  using (bucket_id in ('artworks', 'artist-assets'));

drop policy if exists "Admin can upload gallery and artist images" on storage.objects;
create policy "Admin can upload gallery and artist images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('artworks', 'artist-assets')
    and public.is_admin()
  );

drop policy if exists "Admin can update gallery and artist images" on storage.objects;
create policy "Admin can update gallery and artist images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('artworks', 'artist-assets')
    and public.is_admin()
  )
  with check (
    bucket_id in ('artworks', 'artist-assets')
    and public.is_admin()
  );

drop policy if exists "Admin can delete gallery and artist images" on storage.objects;
create policy "Admin can delete gallery and artist images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('artworks', 'artist-assets')
    and public.is_admin()
  );
