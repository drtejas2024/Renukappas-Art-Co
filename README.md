# RENUKAPPA'S ART

A sunlit, museum-inspired digital art gallery and studio content management application built with **React**, **Vite**, **plain CSS**, and **Supabase**.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Key Features](#4-key-features)
5. [Frontend Architecture and Functionality](#5-frontend-architecture-and-functionality)
6. [Backend Architecture and Functionality](#6-backend-architecture-and-functionality)
7. [Administrator Dashboard Features](#7-administrator-dashboard-features)
8. [Database Architecture and Tables](#8-database-architecture-and-tables)
9. [Supabase Authentication and Authorization](#9-supabase-authentication-and-authorization)
10. [Row Level Security (RLS) Implementation](#10-row-level-security-rls-implementation)
11. [Supabase Storage and Image Management](#11-supabase-storage-and-image-management)
12. [Technology Stack](#12-technology-stack)
13. [Complete Project Folder Structure](#13-complete-project-folder-structure)
14. [Installation Prerequisites](#14-installation-prerequisites)
15. [Local Setup Instructions](#15-local-setup-instructions)
16. [Environment Variable Configuration](#16-environment-variable-configuration)
17. [Supabase Project Configuration](#17-supabase-project-configuration)
18. [Database Setup and Migration Execution Order](#18-database-setup-and-migration-execution-order)
19. [Running the Development Server](#19-running-the-development-server)
20. [Building the Production Application](#20-building-the-production-application)
21. [Previewing the Production Build](#21-previewing-the-production-build)
22. [Administrator Login Setup and Authorization](#22-administrator-login-setup-and-authorization)
23. [Deployment Instructions](#23-deployment-instructions)
24. [Security Considerations](#24-security-considerations)
25. [Current Development Status](#25-current-development-status)
26. [Known Limitations and Remaining Tasks](#26-known-limitations-and-remaining-tasks)
27. [Future Enhancements](#27-future-enhancements)

---

## 1. Project Overview

**RENUKAPPA'S ART** is an independent artist's digital exhibition platform designed to feel like walking through a sunlit private gallery rather than browsing a standard e-commerce storefront. Visitors explore paintings in a 3D perspective stage, inspect brushwork in a full-screen zoom-and-pan viewer, read editorial artist and enquiry guides, and submit acquisition enquiries directly to the artist.

For day-to-day content updates without touching code, the project includes a protected **Studio Portal** (`/admin` and `/admin/dashboard`) backed by **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security), with an automatic local demo mode (`localStorage` + `IndexedDB`) when Supabase environment variables are not configured.

---

## 2. Problem Statement

Traditional portfolio templates and e-commerce grids flatten original paintings into repetitive cards with checkout buttons, which undermines fine-art presentation. At the same time, an individual artist needs to independently publish paintings, update mediums/dimensions/prices, upload high-resolution photographs, edit studio contact details, manage FAQs, and review visitor enquiries securely without developer intervention or exposing admin privileges to unauthorized accounts.

---

## 3. Project Objectives

- Present original paintings in an atmospheric, museum-style sand-beige (`#E8D5BB`) 3D spatial exhibition with flowing calligraphic (`Parisienne`) painting titles.
- Provide smooth, multi-modal gallery navigation (wheel lock, keyboard arrows, touch swipe, mouse parallax, indicator dots, and clickable background frames) while respecting `prefers-reduced-motion`.
- Support full-screen artwork inspection with zoom and pan on desktop and touch devices.
- Replace automated shopping carts with personal acquisition enquiry workflows backed by a secure `enquiries` table.
- Enable complete self-service administration through `/admin/dashboard`, restricted strictly to explicitly authorized administrators in `public.admin_users` and enforced at the database layer via PostgreSQL RLS.

---

## 4. Key Features

- **Alternating 3D Spatial Gallery (`/`):** Five curated room compositions cycle artwork entry directions (right, upper-left, upper-right, lower-center-left, deep right) with GPU-accelerated `translate3d`, `scale`, `rotateY`, `blur`, and `opacity` transitions.
- **Dynamic Pigment Wall Glow:** Downsamples each active painting on a `32 × 32` hidden canvas (`src/utils/extractDominantColor.js`) and cross-fades subtle radial ambient lighting behind the stage.
- **Full-Screen Artwork Viewer (`ArtworkViewer.jsx`):** Zoom (`100%`–`400%`), mouse-wheel zoom, `+`/`-`/`0`/`Escape` shortcuts, pointer drag-to-pan, double-click zoom toggle, and mobile pinch/drag support.
- **Private Acquisition Enquiry (`EnquiryModal.jsx`):** Captures visitor name, email, optional phone, and pre-filled artwork message; persists directly to `public.enquiries` and surfaces configured direct phone, email, WhatsApp, and Instagram links.
- **Editorial Artist & Visitor Pages (`/about`, `/help`):** Editable biography, artistic philosophy, optional portrait, studio location, 4-step enquiry guide, and interactive FAQ accordion.
- **Protected Studio Dashboard (`/admin`, `/admin/dashboard`):** Live connection badge (`Connected`, `Demo mode`, `Connection error`), overview metrics, artwork CRUD + image optimization + reordering + publish/unpublish + sold/available toggles, enquiry status management, About/Location/Contact/Enquiry settings, and FAQ CRUD.

---

## 5. Frontend Architecture and Functionality

The frontend is built strictly with React, Vite, plain `.js`/`.jsx`, and plain CSS (no TypeScript, CSS frameworks, or external 3D libraries).

- **Entry & Routing (`src/main.jsx`, `src/App.jsx`):**
  - `BrowserRouter` mounts `App.jsx`, which subscribes to public catalog state via `useGalleryStore({ adminMode: false })`.
  - Public routes: `/` (`Gallery`), `/about` (`About`), `/help` (`Help`), `*` (`NotFound`).
  - Admin routes: `/admin` (`AdminLogin`), `/admin/dashboard` (`ProtectedRoute` wrapping `AdminDashboard`). Admin routes are intentionally omitted from `Navbar.jsx` and `Footer.jsx`.
- **Visual System (`src/styles/global.css`, `index.html`):**
  - Palette: main background `#E8D5BB`, light sand `#F0E3D0`, warm beige `#DCC5A8`, espresso text `#382A21`, muted taupe `#79695B`, antique bronze `#A47A49`, subtle border `#C8B092`.
  - Typography: `Parisienne` for painting titles and large editorial headings, `Cormorant Garamond` for section headings and prices, `Montserrat` for navigation, metadata, and controls.
- **Gallery Modules:**
  - `src/components/ArtworkStage.jsx` renders sculpted antique bronze-gold frames (`--frame-gold`) with dark espresso inner rabbets, `onError` fallback panels, and asymmetric spatial room poses (`ROOM_COMPOSITIONS`).
  - `src/hooks/useGalleryNavigation.js` handles mouse wheel (`1000ms` lock to prevent momentum skipping), keyboard arrows, and touch swipes.
  - `src/components/ArtworkIndicator.jsx` displays the left-side vertical progress track (switching to a horizontal row on screens `<= 768px`).
  - `src/components/ArtworkInfo.jsx` formats prices (`INR`, `USD`, `EUR`), displays `Private Collection · Sold` when `is_sold` is true, and triggers `EnquiryModal`.

---

## 6. Backend Architecture and Functionality

Data access is isolated in a single repository and media layer:

- **`src/lib/supabase.js`:** Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from `import.meta.env`, exports `isSupabaseConfigured`, and initializes the Supabase client with persistent sessions.
- **`src/services/galleryRepository.js`:** Unified CRUD repository for artworks, site settings, FAQs, and enquiries:
  - **When Supabase is configured (`isSupabaseConfigured === true`):** Reads and writes directly against Supabase PostgreSQL (`artworks`, `site_settings`, `faqs`, `enquiries`) and returns explicit `connectionStatus` (`'connected'` or `'error'`) without silently substituting placeholder paintings.
  - **When Supabase is not configured (`isSupabaseConfigured === false`):** Runs in local demo mode using `localStorage` (`renukappas_art_*_v1` keys) seeded from `src/data/placeholderArtworks.js` and `src/data/siteSettings.js`.
- **`src/hooks/useGalleryStore.js`:** Subscribes components to live mutations (`renukappas:data-updated` and `storage` events) so dashboard updates reflect immediately across public pages.

---

## 7. Administrator Dashboard Features

Accessible via `/admin` → `/admin/dashboard`:

- **Connection Status Indicator (`AdminDashboard.jsx`, `DashboardOverview.jsx`):** Reflects actual database query results (`Connected` when live Supabase queries succeed, `Connection error` with details when a query fails, or `Demo mode` when `.env` Supabase variables are absent).
- **Overview (`src/admin/DashboardOverview.jsx`):** Displays Total Artworks, Published, Unpublished, Sold Works, and New Enquiries, plus quick navigation buttons.
- **Artwork Management (`src/admin/ArtworkManager.jsx`, `src/admin/ArtworkForm.jsx`):**
  - View all published and unpublished artworks with thumbnails, order numbers, prices, and status badges.
  - Add or edit artworks: Title, Year Created, Medium, Dimensions, Display Order, Price, Currency (`INR`, `USD`, `EUR`), Description, Image Upload/Replace/Remove, Publish status, and Sold status.
  - Reorder artworks (`↑` / `↓`), toggle Publish/Unpublish, toggle Sold/Available, and delete with confirmation.
- **Enquiries (`src/admin/EnquiryManager.jsx`):** Lists visitor enquiries joined with artwork title, email, phone, message, timestamp, status selector (`new`, `contacted`, `closed`), and delete confirmation.
- **About & Location Settings (`src/admin/SiteSettings.jsx`):** Edits artist name, About heading, biography, artistic philosophy, optional portrait upload, studio name, address, city, state, country, and Google Maps URL.
- **Contact & Enquiry Settings (`src/admin/SiteSettings.jsx`):** Edits contact email, phone number, WhatsApp number, Instagram URL, enquiry button text, enquiry reference message template (`{title}`, `{year}`, `{medium}`, `{size}`), Help heading, and Help introduction.
- **Help & FAQs (`src/admin/FAQManager.jsx`):** Add, edit, reorder (`↑` / `↓`), publish/unpublish, and delete FAQs with confirmation.

---

## 8. Database Architecture and Tables

Defined in [`supabase/schema.sql`](./supabase/schema.sql):

| Table | Purpose | Key Columns & Constraints |
|---|---|---|
| `public.admin_users` | Explicit administrator allowlist | `user_id` (PK, FK -> `auth.users.id`), `email` (unique), `role` (`'admin'`), `created_at` |
| `public.artworks` | Exhibition paintings & metadata | `id` (UUID PK), `title`, `description`, `price`, `currency` (`'INR'`), `year`, `medium`, `size`, `image_url`, `aspect` (`'portrait'` / `'landscape'`), `is_published`, `is_sold`, `sort_order`, `created_at`; indexed on `(is_published, sort_order, created_at)` |
| `public.site_settings` | Single-record artist & site configuration | `id` (UUID PK), `singleton_key` (unique `'default'`), artist bio/philosophy/portrait, location fields, contact/social URLs, About/Help headings & copy, enquiry button/template, `updated_at` |
| `public.faqs` | Help page FAQ items | `id` (UUID PK), `question`, `answer`, `sort_order`, `is_published`, `created_at`; indexed on `(is_published, sort_order, created_at)` |
| `public.enquiries` | Visitor artwork enquiries | `id` (UUID PK), `artwork_id` (FK -> `artworks.id` on delete set null), `artwork_title`, `visitor_name`, `email`, `phone`, `message`, `status` (`'new'` / `'contacted'` / `'closed'`), `created_at`; indexed on `(status, created_at desc)` |

---

## 9. Supabase Authentication and Authorization

- **`src/services/authService.js`:**
  - In Supabase mode, signs in via `supabase.auth.signInWithPassword({ email, password })` and never falls back to `src/config/demoAuth.js`.
  - Immediately verifies the authenticated `user.id` against `public.admin_users`. If no matching `'admin'` row exists, `authService` immediately calls `supabase.auth.signOut()` and rejects login with `"Access denied: this account does not have administrator privileges."`
  - `getSessionAsync()` and `subscribe()` restore and re-verify admin authorization across page refreshes.
- **`src/components/ProtectedRoute.jsx`:**
  - Displays `LoadingScreen` while checking the session, signs out and redirects unauthorized authenticated users to `/admin`, and redirects unauthenticated visitors to `/admin`.

---

## 10. Row Level Security (RLS) Implementation

Database-level authorization is enforced in [`supabase/schema.sql`](./supabase/schema.sql) and [`supabase/migrations/002_admin_authorization.sql`](./supabase/migrations/002_admin_authorization.sql) alongside explicit PostgreSQL role `GRANT` privileges in [`supabase/migrations/003_table_grants.sql`](./supabase/migrations/003_table_grants.sql):

- **Helper Function `public.is_admin()`:** `SECURITY DEFINER` SQL function with `set search_path = public` checking `exists (select 1 from public.admin_users where user_id = auth.uid())`. It never trusts client-supplied user IDs or email strings.
- **`admin_users`:** `anon` has zero table privileges; `authenticated` can only `SELECT` its own row (`auth.uid() = user_id`); no client `INSERT`, `UPDATE`, or `DELETE` policies exist.
- **`artworks` & `faqs`:** `anon` and `authenticated` can read rows where `is_published = true`; only `public.is_admin()` can read unpublished rows or `INSERT`/`UPDATE`/`DELETE`.
- **`site_settings`:** `anon` and `authenticated` can `SELECT`; only `public.is_admin()` can `INSERT`/`UPDATE`/`DELETE`.
- **`enquiries`:** `anon` and `authenticated` can `INSERT` non-empty `visitor_name` and `email` rows; `anon` has no `SELECT` privilege or policy; only `public.is_admin()` can `SELECT`, `UPDATE`, or `DELETE` enquiries.

---

## 11. Supabase Storage and Image Management

Handled by [`src/lib/imageStore.js`](./src/lib/imageStore.js) and [`src/hooks/useResolvedImage.js`](./src/hooks/useResolvedImage.js):

- **Buckets:** `artworks` (artwork paintings) and `artist-assets` (artist portraits), both configured as public read buckets in `supabase/schema.sql`.
- **Client-Side Optimization:** Validates MIME type (`JPG`, `PNG`, `WebP`, `GIF`) and file size (`<= 15 MB`), detects orientation (`portrait` vs `landscape`), and resizes images on an offscreen canvas to a maximum dimension of `2000px` while preserving aspect ratio.
- **Storage Modes:**
  - **Live Supabase Mode:** Uploads optimized blobs to `artworks` or `artist-assets` via `supabase.storage.from(bucket).upload(...)`, saves the public URL to the database, and removes obsolete files via `supabase.storage.from(bucket).remove(...)` when replaced or deleted.
  - **Local Demo Mode:** Stores image blobs in browser `IndexedDB` (`renukappas_art_media`) referenced via `idb://...` URIs.
- **Storage RLS Policies:** Public `SELECT` on `artworks` and `artist-assets`; `INSERT`, `UPDATE`, and `DELETE` on `storage.objects` require `public.is_admin()`.

---

## 12. Technology Stack

From [`package.json`](./package.json):

- **UI Library:** `react` (`^19.0.0`), `react-dom` (`^19.0.0`)
- **Routing:** `react-router-dom` (`^7.5.0`)
- **Backend SDK:** `@supabase/supabase-js` (`^2.49.4`)
- **Build Tooling:** `vite` (`^6.2.0`), `@vitejs/plugin-react` (`^4.3.4`)
- **Language & Styling:** Plain JavaScript (ES Modules, `.js` / `.jsx`) and plain CSS (`src/styles/*.css`)

---

## 13. Complete Project Folder Structure

```text
Renukappa's Art/
├── .env.example                       # Public template for Supabase environment variables
├── .gitignore                         # Git ignore rules (keeps .env.example & supabase SQL tracked)
├── index.html                         # Root HTML, SEO/OG metadata, Google Fonts (Parisienne, Cormorant Garamond, Montserrat)
├── package.json                       # Project scripts (dev, build, preview) and allowed dependencies
├── package-lock.json                  # Locked npm dependency tree
├── README.md                          # Project documentation
├── vercel.json                        # Vercel SPA rewrite to /index.html
├── vite.config.js                     # Vite React plugin configuration
├── public/
│   ├── _redirects                     # Netlify SPA redirect rule (/* /index.html 200)
│   ├── favicon.svg                    # Brand favicon
│   ├── og-image.svg                   # Open Graph preview graphic
│   └── artworks/
│       ├── ATTRIBUTION.md             # Public Domain sources for local demo artwork images
│       ├── floral-still-life-vase.jpg
│       ├── moonlight-nocturne.jpg
│       ├── river-landscape-sunset.jpg
│       └── vasantika-spring-portrait.jpg
├── supabase/
│   ├── schema.sql                     # Full database schema, buckets, grants, RLS policies, and initial seed
│   └── migrations/
│       ├── 002_admin_authorization.sql # Idempotent admin_users + is_admin() + strict RLS upgrade
│       └── 003_table_grants.sql       # PostgreSQL role GRANT statements for anon & authenticated
└── src/
    ├── main.jsx                       # React root mount + BrowserRouter
    ├── App.jsx                        # Route configuration and public gallery store subscription
    ├── admin/
    │   ├── ArtworkForm.jsx            # Artwork add/edit form + image upload/optimization
    │   ├── ArtworkManager.jsx         # Artwork list, reorder, publish/unpublish, sold toggle, delete
    │   ├── DashboardOverview.jsx      # Summary stats & live Supabase connection status card
    │   ├── EnquiryManager.jsx         # Visitor enquiry list, status updates, and deletion
    │   ├── FAQManager.jsx             # FAQ add, edit, reorder, publish/unpublish, and delete
    │   └── SiteSettings.jsx           # About, Location, Contact, Social, and Enquiry settings forms
    ├── components/
    │   ├── ArtworkIndicator.jsx       # Left-side vertical (desktop) / horizontal (mobile) progress indicator
    │   ├── ArtworkInfo.jsx            # Artwork metadata, sample/sold price, and enquire trigger
    │   ├── ArtworkStage.jsx           # Alternating 3D perspective stage and antique bronze-gold frames
    │   ├── ArtworkViewer.jsx          # Full-screen zoom, wheel-zoom, and drag/touch pan viewer
    │   ├── EnquiryModal.jsx           # Acquisition enquiry form and studio contact links
    │   ├── Footer.jsx                 # Public site footer
    │   ├── LoadingScreen.jsx          # Minimal exhibition loading state
    │   ├── Navbar.jsx                 # Fixed top navigation (RENUKAPPA'S ART | COLLECTION, ABOUT, HELP)
    │   └── ProtectedRoute.jsx         # Admin route guard checking Supabase/demo session & authorization
    ├── config/
    │   └── demoAuth.js                # Local demo fallback credentials (inactive in Supabase mode)
    ├── data/
    │   ├── placeholderArtworks.js     # 4 local Public Domain demo artworks (used only in Demo Mode)
    │   └── siteSettings.js            # Default exhibition settings & FAQ placeholders
    ├── hooks/
    │   ├── useGalleryNavigation.js    # Wheel lock, keyboard arrows, and touch swipe navigation
    │   ├── useGalleryStore.js         # Live store hook syncing Supabase or local demo state
    │   └── useResolvedImage.js        # Resolves standard URLs and IndexedDB (idb://) blob URLs
    ├── lib/
    │   ├── imageStore.js              # Image validation, 2000px resize, Supabase Storage / IndexedDB upload
    │   └── supabase.js                # Supabase client initialization and isSupabaseConfigured flag
    ├── pages/
    │   ├── About.jsx                  # Editorial artist profile, philosophy, location, and social page
    │   ├── AdminDashboard.jsx         # Protected Studio CMS shell and connection badge
    │   ├── AdminLogin.jsx             # Studio Portal login screen
    │   ├── Gallery.jsx                # Main spatial exhibition page + dynamic pigment glow + parallax
    │   ├── Help.jsx                   # Enquiry guide, FAQ accordion, and direct contact page
    │   └── NotFound.jsx               # Custom 404 exhibition page
    ├── services/
    │   ├── authService.js             # Supabase Auth + admin_users verification (with demo fallback)
    │   └── galleryRepository.js       # CRUD abstraction for artworks, settings, FAQs, and enquiries
    ├── styles/
    │   ├── about.css                  # About page styles
    │   ├── admin.css                  # Admin login and dashboard styles
    │   ├── gallery.css                # 3D stage, frames, viewer, and enquiry modal styles
    │   ├── global.css                 # Theme variables, fonts, navbar, footer, buttons, 404
    │   └── help.css                   # Help page and FAQ accordion styles
    └── utils/
        └── extractDominantColor.js    # 32x32 canvas pigment colour extractor for ambient wall glow
```

---

## 14. Installation Prerequisites

- **Node.js** (LTS recommended; tested locally on `v26.13.1`)
- **npm** (tested locally on `11.20.0`)
- Modern browser (Chrome, Edge, Firefox, or Safari)
- A **Supabase** project (required for live backend mode; optional for local demo mode)

---

## 15. Local Setup Instructions

```bash
# 1. Navigate to the project root
cd "C:\Renukappa's Art"

# 2. Install dependencies
npm install

# 3. Create your root .env file from .env.example (for live Supabase mode)
copy .env.example .env
```

---

## 16. Environment Variable Configuration

Vite reads `.env` only from the **project root** (`C:\Renukappa's Art\.env`), never from subdirectories like `supabase/migrations/`.

Add the following variables to `.env` (using values from **Supabase Dashboard → Project Settings → API**):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

- Only variables prefixed with `VITE_` are exposed to the browser by Vite.
- Never place a `service_role` key or database password in `.env` or anywhere in `src/`.
- When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are left blank or `.env` is omitted, the app runs in **Local Demo Mode** (using optional `VITE_DEMO_ADMIN_EMAIL` / `VITE_DEMO_ADMIN_PASSWORD` or the defaults in `src/config/demoAuth.js`).

---

## 17. Supabase Project Configuration

1. In your Supabase project, open **Authentication → Providers → Email** and **disable public sign-ups** so visitors cannot register accounts.
2. Under **Authentication → Users**, create your administrator user manually and note their **User UID** and **Email**.
3. Ensure the `artworks` and `artist-assets` Storage buckets exist as public buckets (created automatically by `supabase/schema.sql`).

---

## 18. Database Setup and Migration Execution Order

Open **Supabase Dashboard → SQL Editor → New query** and execute SQL in this order:

1. **Fresh Database Setup:**
   Run the entire [`supabase/schema.sql`](./supabase/schema.sql) file. This creates `admin_users`, `is_admin()`, `artworks`, `site_settings`, `faqs`, `enquiries`, Storage buckets (`artworks`, `artist-assets`), PostgreSQL `GRANT` privileges, and strict RLS policies.
2. **Upgrading an Earlier Database (Non-Destructive):**
   - Run [`supabase/migrations/002_admin_authorization.sql`](./supabase/migrations/002_admin_authorization.sql) to add `public.admin_users`, `public.is_admin()`, verify the intended admin UUID against `auth.users`, and tighten all table and Storage RLS policies.
   - Run [`supabase/migrations/003_table_grants.sql`](./supabase/migrations/003_table_grants.sql) to ensure `anon` and `authenticated` roles have the required baseline PostgreSQL table `GRANT` privileges (`SELECT` on public tables, `INSERT` only on `enquiries` for `anon`, etc.) so PostgREST does not return `401 / 42501 permission denied`.

> **Note:** Before running `schema.sql` or `002_admin_authorization.sql`, verify that the expected administrator UUID and email in the script's `DO $$ ... $$` verification block match the administrator user in `auth.users`. If they do not match, PostgreSQL raises an exception and aborts safely.

---

## 19. Running the Development Server

```bash
npm run dev
```

Vite serves the app at `http://localhost:5173/` (stop and restart `npm run dev` whenever you create or edit `.env`).

---

## 20. Building the Production Application

```bash
npm run build
```

Generates the optimized static production bundle in `dist/`.

---

## 21. Previewing the Production Build

```bash
npm run preview
```

Serves the compiled `dist/` bundle locally to verify production behavior before deploying.

---

## 22. Administrator Login Setup and Authorization

1. Navigate to `/admin` (not linked in public navigation or footer).
2. Sign in with the authorized administrator's Supabase email and password.
3. Any user in `auth.users` who is **not** present in `public.admin_users` is rejected immediately on login and blocked by `ProtectedRoute.jsx` and PostgreSQL RLS.
4. **Adding another administrator safely:** Create the user in **Supabase Dashboard → Authentication → Users**, copy their UID and email, and run in **SQL Editor**:

```sql
do $$
declare
  v_id uuid := 'NEW-ADMIN-USER-UUID';
  v_email text := 'new-admin@example.com';
  v_found text;
begin
  select lower(email) into v_found from auth.users where id = v_id;
  if v_found is null or v_found <> lower(v_email) then
    raise exception 'UUID % does not match email % in auth.users', v_id, v_email;
  end if;

  insert into public.admin_users (user_id, email, role)
  values (v_id, v_email, 'admin')
  on conflict (user_id) do update set email = excluded.email, role = 'admin';
end $$;
```

---

## 23. Deployment Instructions

The project includes preconfigured Single-Page Application (SPA) routing rules so direct navigation to `/about`, `/help`, `/admin`, and `/admin/dashboard` resolves to `index.html`:

- **Vercel ([`vercel.json`](./vercel.json)):**
  1. Connect your repository in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
  2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables**.
  3. Add your `.co` custom domain under **Domains** and configure the DNS `A` / `CNAME` records provided by Vercel.
- **Netlify ([`public/_redirects`](./public/_redirects)):**
  1. Connect your repository in Netlify (`Build Command: npm run build`, `Publish Directory: dist`).
  2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Site configuration → Environment variables**.
  3. Add your `.co` domain under **Domain management** and update DNS records as instructed.

---

## 24. Security Considerations

- Never commit `.env` or any file containing keys or passwords.
- Never place `SUPABASE_SERVICE_ROLE_KEY` or database passwords in frontend code or `VITE_*` variables.
- Keep public sign-ups disabled in Supabase Auth.
- Rely on PostgreSQL `GRANT` privileges + RLS (`public.is_admin()`) rather than frontend route hiding alone.
- `public.admin_users` intentionally has no client-side `INSERT`, `UPDATE`, or `DELETE` policies; administrators can only be added via Supabase SQL Editor or `service_role`.

---

## 25. Current Development Status

- **Completed & Verified in Local Build + Chrome:**
  - Full sand-beige public exhibition (`/`, `/about`, `/help`, `*`), alternating 3D spatial choreography, full-screen zoom/pan viewer, dynamic colour glow, enquiry modal, and responsive mobile layout.
  - Full Studio Portal (`/admin`, `/admin/dashboard`) CRUD workflows tested in local demo mode (`localStorage` + `IndexedDB`).
  - Root `.env` connected to the Supabase project (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` detected by Vite); `npm run build` succeeds.
  - Live Supabase Auth verified rejecting invalid/demo credentials at `/admin`, and unauthenticated `/admin/dashboard` redirects to `/admin`.
- **Pending Live Database Execution & End-to-End Verification:**
  - Live PostgREST query check observed `401 / 42501: permission denied for table artworks` prior to running [`supabase/migrations/003_table_grants.sql`](./supabase/migrations/003_table_grants.sql).
  - Live authenticated admin login, non-admin rejection against live Auth, live artwork CRUD, Storage uploads to `artworks` / `artist-assets`, and live enquiry round-trips have **not** yet been verified after applying `003_table_grants.sql`.

---

## 26. Known Limitations and Remaining Tasks

- Execute [`supabase/migrations/003_table_grants.sql`](./supabase/migrations/003_table_grants.sql) in Supabase SQL Editor and re-verify `/` and `/admin/dashboard` show **Connected** with live data.
- Sign in to `/admin` with the authorized administrator account, upload real original artwork photographs, and configure real studio address, phone, WhatsApp, and email in **About & Location** and **Contact & Enquiry**.
- Production deployment (`vercel` / `netlify`) and custom `.co` DNS cutover have not been executed yet.

---

## 27. Future Enhancements

- Code-splitting the admin dashboard (`React.lazy`) to reduce the initial public JavaScript bundle size (`dist/assets/index-*.js` currently exceeds Vite's 500 kB chunk warning due to `@supabase/supabase-js` + admin modules).
- Email notifications (e.g., via Supabase Edge Functions) when a visitor submits a new enquiry.
- Multi-image gallery views per artwork (framing edge, detail macro, room scale).
- Configurable currency conversion or exhibition room collections/series filtering.
