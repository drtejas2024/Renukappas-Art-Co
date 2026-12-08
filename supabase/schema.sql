-- ============================================================================
-- RENUKAPPA'S ART — SUPABASE DATABASE, STORAGE, ADMIN AUTH & RLS SCHEMA
-- Run this script in your Supabase Dashboard -> SQL Editor on a fresh database.
-- If you already ran an earlier schema without admin_users, run:
--   supabase/migrations/002_admin_authorization.sql
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. ADMINISTRATOR AUTHORIZATION TABLE & HELPER
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Only an authenticated user can check their own admin row; nobody can write via client APIs.
drop policy if exists "Users can view their own admin record" on public.admin_users;
create policy "Users can view their own admin record"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Security-definer helper using auth.uid() with safe search_path (prevents RLS recursion).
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

-- Verify intended initial administrator UUID matches girishshetty271@gmail.com in auth.users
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
    raise exception 'Admin setup aborted: user UUID % does not exist in auth.users.', v_expected_id;
  end if;

  if v_actual_email <> lower(v_expected_email) then
    raise exception 'Admin setup aborted: UUID % belongs to %, expected %.',
      v_expected_id, v_actual_email, v_expected_email;
  end if;

  insert into public.admin_users (user_id, email, role)
  values (v_expected_id, v_expected_email, 'admin')
  on conflict (user_id) do update
    set email = excluded.email,
        role = 'admin';
end $$;

-- ----------------------------------------------------------------------------
-- 2. ARTWORKS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  price numeric,
  currency text not null default 'INR',
  year text,
  medium text,
  size text,
  image_url text not null,
  aspect text not null default 'portrait' check (aspect in ('portrait', 'landscape')),
  is_published boolean not null default true,
  is_sold boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists artworks_published_sort_idx
  on public.artworks (is_published, sort_order, created_at);

-- ----------------------------------------------------------------------------
-- 3. SITE SETTINGS TABLE (SINGLE RECORD)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default',
  artist_name text,
  artist_bio text,
  artist_philosophy text,
  artist_image_url text,
  location_name text,
  address text,
  city text,
  state text,
  country text,
  google_maps_url text,
  contact_email text,
  contact_phone text,
  whatsapp_number text,
  instagram_url text,
  about_heading text,
  help_heading text,
  help_content text,
  enquiry_button_text text default 'Enquire',
  enquiry_message text,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (
  singleton_key,
  artist_name,
  about_heading,
  artist_bio,
  artist_philosophy,
  instagram_url,
  help_heading,
  help_content,
  enquiry_button_text,
  enquiry_message
)
values (
  'default',
  'Renukappa',
  'Quiet Works Shaped by Memory, Light, and Pigment',
  'Renukappa is an independent visual artist whose studio practice bridges classical glazing, Indian tonal sensibilities, and contemplative studies of nature. Each original work is built slowly in translucent layers, inviting unhurried observation.',
  'A painting should not announce itself from across a crowded room; it should wait in stillness until the viewer slows down enough to meet it. Working with earth ochres, deep umbers, and muted crimson glazes, the focus remains on atmosphere, permanence, and quiet light.',
  'https://www.instagram.com/renukappas.co',
  'Acquisitions, Viewing Appointments & Enquiries',
  'Every painting presented in Renukappa''s Art is an original, one-of-a-kind work. Private viewings, high-resolution detail photographs, and acquisition conversations are handled personally rather than through an automated checkout.',
  'Enquire',
  'Hello, I would like to enquire about "{title}" ({year}, {medium}, {size}) from Renukappa''s Art.'
)
on conflict (singleton_key) do nothing;

-- ----------------------------------------------------------------------------
-- 4. FAQS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists faqs_published_sort_idx
  on public.faqs (is_published, sort_order, created_at);

insert into public.faqs (question, answer, sort_order, is_published)
select q, a, s, true
from (
  values
    (
      'How can I enquire about a painting?',
      'Open any work in the exhibition and select Enquire beneath its title and dimensions. Submit the enquiry form or reach out directly using the listed studio contact details.',
      1
    ),
    (
      'Are all artworks original?',
      'Yes. Every work offered through the private exhibition is an original painting created by the artist—never mass-produced prints—unless explicitly noted otherwise.',
      2
    ),
    (
      'Can I request additional artwork photographs?',
      'Yes. Upon enquiry, close-up detail views of brushwork, surface texture, framing edges, and natural-light studio photographs can be shared privately before you decide.',
      3
    ),
    (
      'Are the listed prices final?',
      'Displayed prices are indicative gallery estimates in Indian Rupees (INR) and are subject to confirmation upon direct enquiry, along with framing and insured crating details.',
      4
    ),
    (
      'Where is the artist located and can I arrange a studio visit?',
      'Studio location details appear on the About page once configured. Private studio viewing appointments can be requested through the enquiry form or Instagram @renukappas.co.',
      5
    )
) as defaults(q, a, s)
where not exists (select 1 from public.faqs);

-- ----------------------------------------------------------------------------
-- 5. ENQUIRIES TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid references public.artworks(id) on delete set null,
  artwork_title text,
  visitor_name text not null,
  email text not null,
  phone text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists enquiries_status_created_idx
  on public.enquiries (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. TABLE PRIVILEGES & ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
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

alter table public.artworks enable row level security;
alter table public.site_settings enable row level security;
alter table public.faqs enable row level security;
alter table public.enquiries enable row level security;

-- ARTWORKS RLS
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

-- SITE SETTINGS RLS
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

-- FAQS RLS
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

-- ENQUIRIES RLS (public can INSERT only; public and non-admin users CANNOT read any enquiries)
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

-- ----------------------------------------------------------------------------
-- 7. SUPABASE STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('artworks', 'artworks', true),
  ('artist-assets', 'artist-assets', true)
on conflict (id) do update set public = true;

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
