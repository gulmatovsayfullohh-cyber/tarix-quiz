# Top History — Interactive History Quiz & Classroom League Platform

**Top History** is a fast, mobile-first Next.js 16 platform for school students (Grades 5–11) featuring Solo Quizzes, Classroom Leagues (Ruchnoy, Split-Screen 2-Group Duel, Bamboozle, Kahoot/Blooket/Gimkit), EN/RU/UZ i18n, and a server-verified Admin Panel backed by Supabase Postgres.

## Environment Variables

Create `.env.local` locally and configure these in **Vercel → Project Settings → Environment Variables**:

```env
# Server-side Admin Token (NEVER prefix with NEXT_PUBLIC_)
ADMIN_TOKEN=your_secure_admin_token

# Cookie signing secret for Telegram/Guest user sessions (optional; falls back to ADMIN_TOKEN)
SESSION_SECRET=your_random_session_secret

# Supabase Postgres (Required for shared questions, topics, links, users, and results)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Telegram Bot Username (without @) for registration deep links
NEXT_PUBLIC_BOT_USERNAME=your_top_history_bot

# Social Links (optional)
NEXT_PUBLIC_TELEGRAM_URL=https://t.me/your_channel
NEXT_PUBLIC_INSTAGRAM_URL=https://instagram.com/your_page
NEXT_PUBLIC_YOUTUBE_URL=https://youtube.com/@your_channel
```

## Database Setup & One-Time Migration

1. Open your Supabase project → **SQL Editor** and run `supabase_schema.sql` to create `topics`, `questions`, `users`, `results`, and `league_matches` tables + RLS policies.
2. Ensure `.env.local` has your real `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. Run the one-time migration script to import all default questions and topics into Supabase:

```bash
npm run migrate
```

(Alternatively, sign into `/admin` and click **"Import Default Questions to DB"**.)

## How to Add / Access Admin

1. Set `ADMIN_TOKEN` in `.env.local` (locally) and in Vercel Environment Variables (production).
2. Visit `/admin` — unauthenticated users see **Access denied**.
3. Click **Admin sign in** (or visit `/admin/login`) and enter `ADMIN_TOKEN`.
4. The server verifies the token using `crypto.timingSafeEqual` and sets an `httpOnly`, `sameSite=lax` cookie (`admin_session`).

## Development & Build

```bash
npm install
npm run dev
npm run build
```
