# Top History — Interactive History Quiz & Classroom League Platform

**Top History** is a fast, mobile-first Next.js 16 platform for school students (Grades 5–11) featuring admin-managed Solo Test links, Classroom Leagues (Bamboozle, Kahoot, Blooket, and Gimkit), EN/RU/UZ i18n, and a server-verified Admin Panel backed by Supabase Postgres.

## Environment Variables

Copy `.env.example` to `.env.local` for local development. For deployment, open **Vercel → Project Settings → Environment Variables** and add these exact Supabase variables for every environment (Production, Preview, and Development as needed):

```env
# Supabase → Project Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Supabase service-role/secret key. Server only; never use NEXT_PUBLIC_.
SUPABASE_SERVICE_ROLE_KEY=your_server_only_service_role_key

# Server-side Admin Token (never prefix with NEXT_PUBLIC_)
ADMIN_TOKEN=your_secure_admin_token

# Optional Telegram/social settings
SESSION_SECRET=your_random_session_secret
NEXT_PUBLIC_BOT_USERNAME=your_top_history_bot
NEXT_PUBLIC_TELEGRAM_URL=https://t.me/your_channel
NEXT_PUBLIC_INSTAGRAM_URL=https://instagram.com/your_page
NEXT_PUBLIC_YOUTUBE_URL=https://youtube.com/@your_channel
```

The service-role key bypasses Row Level Security and must remain server-only. Do not put it in client code, `NEXT_PUBLIC_*`, or browser storage.

## Database Setup and Import

1. In Supabase, open **SQL Editor** and run the files in `supabase/migrations` in filename order.
2. In Vercel, add all three Supabase variables above. Select the environments where the site will run and save.
3. Redeploy the project so the server and browser bundles receive the new environment settings.
4. Open `/admin`, sign in, create or edit a topic, and add its Solo Test or platform URLs by difficulty. Each difficulty supports up to three URL variants.

The latest migration moves existing platform URLs into `topic_links` as medium-difficulty links and deletes all rows from `questions`. Solo tests and league games then open the links configured for the selected topic and difficulty. The admin banner names missing environment variables but never prints their values.

## Repairing Text Encoding

The repair command defaults to a dry run and scans the local question seed plus SQL/JSON/CSV/TSV files in the seed directories. Review its changed-line report before applying seed repairs:

```bash
npm run repair:mojibake
npm run repair:mojibake -- --write
```

To scan all configured Supabase tables without changing data, use the server-only `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and run:

```bash
npm run repair:mojibake -- --database
```

Back up the database and review the table/row/column report before applying database changes with `npm run repair:mojibake -- --database --write`. Never expose the service-role key to client code or a `NEXT_PUBLIC_*` variable. The GitHub Actions mojibake scan runs on pushes and pull requests; run `npm run test:mojibake` locally.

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
