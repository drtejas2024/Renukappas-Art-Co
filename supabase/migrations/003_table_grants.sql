-- ============================================================================
-- MIGRATION 003: REQUIRED POSTGRESQL ROLE PRIVILEGES FOR RLS TABLES
-- Run this in Supabase SQL Editor if PostgREST returns 401 / 42501
-- ("permission denied for table ...").
-- Safe & idempotent: RLS policies (including public.is_admin()) still enforce
-- row-level access control for every table.
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- admin_users: anon has no privileges; authenticated can only select own row (via RLS)
revoke all on table public.admin_users from anon, public;
grant select on table public.admin_users to authenticated;

-- artworks: anon can only select (RLS filters is_published = true); authenticated writes gated by is_admin()
revoke all on table public.artworks from anon, public;
grant select on table public.artworks to anon;
grant select, insert, update, delete on table public.artworks to authenticated;

-- site_settings: anon can only select; authenticated writes gated by is_admin()
revoke all on table public.site_settings from anon, public;
grant select on table public.site_settings to anon;
grant select, insert, update, delete on table public.site_settings to authenticated;

-- faqs: anon can only select (RLS filters is_published = true); authenticated writes gated by is_admin()
revoke all on table public.faqs from anon, public;
grant select on table public.faqs to anon;
grant select, insert, update, delete on table public.faqs to authenticated;

-- enquiries: anon can ONLY insert (cannot read/update/delete); authenticated gated by is_admin()
revoke all on table public.enquiries from anon, public;
grant insert on table public.enquiries to anon;
grant select, insert, update, delete on table public.enquiries to authenticated;
