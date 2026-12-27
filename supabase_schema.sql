-- ============================================================
-- Top History — Complete Supabase Postgres Schema
-- Safe to run on an existing database (uses IF NOT EXISTS).
-- ============================================================

-- 1. Topics table (grades, subjects, topics, and external game links)
CREATE TABLE IF NOT EXISTS public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade integer NOT NULL DEFAULT 8 CHECK (grade >= 5 AND grade <= 11),
  subject text NOT NULL,
  title text NOT NULL,
  kahoot_url text DEFAULT '',
  blooket_url text DEFAULT '',
  gimkit_url text DEFAULT '',
  bamboozle_url text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (grade, subject, title)
);

CREATE TABLE IF NOT EXISTS public.topic_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('solo', 'kahoot', 'blooket', 'gimkit', 'bamboozle')),
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  variant smallint NOT NULL DEFAULT 1 CHECK (variant BETWEEN 1 AND 3),
  url text NOT NULL CHECK (url ~* '^https?://'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (topic_id, platform, difficulty, variant)
);

CREATE INDEX IF NOT EXISTS idx_topic_links_topic_platform
  ON public.topic_links (topic_id, platform, difficulty, variant);

-- 2. Questions table (compatible with existing columns + new columns)
CREATE TABLE IF NOT EXISTS public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid REFERENCES public.topics(id) ON DELETE SET NULL,
  fan text NOT NULL,
  mavzu text NOT NULL,
  savol text NOT NULL,
  variantlar text[] NOT NULL CHECK (array_length(variantlar, 1) = 4),
  javob integer NOT NULL CHECK (javob >= 0 AND javob <= 3),
  izoh text DEFAULT '',
  sinf integer NOT NULL DEFAULT 8 CHECK (sinf >= 5 AND sinf <= 11),
  lang text NOT NULL DEFAULT 'uz' CHECK (lang IN ('uz', 'ru', 'en')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Add columns safely if upgrading an older questions table
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS topic_id uuid REFERENCES public.topics(id) ON DELETE SET NULL;
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS lang text NOT NULL DEFAULT 'uz';
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_questions_grade_subject_topic
  ON public.questions (sinf, fan, mavzu);

-- 3. Users table (Telegram auth & roles)
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id text UNIQUE,
  username text,
  first_name text,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Quiz & League Results table
CREATE TABLE IF NOT EXISTS public.results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  fan text NOT NULL,
  mavzu text NOT NULL,
  grade integer NOT NULL DEFAULT 8,
  score integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  time_spent integer DEFAULT 0,
  mode text NOT NULL DEFAULT 'solo',
  taken_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.results ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.results ADD COLUMN IF NOT EXISTS grade integer NOT NULL DEFAULT 8;
ALTER TABLE public.results ADD COLUMN IF NOT EXISTS time_spent integer DEFAULT 0;
ALTER TABLE public.results ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'solo';

-- 5. League Matches table (for team/league results)
CREATE TABLE IF NOT EXISTS public.league_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text NOT NULL CHECK (mode IN ('free_site', 'bamboozle', 'kahoot', 'blooket', 'gimkit')),
  grade integer NOT NULL DEFAULT 8,
  subject text NOT NULL DEFAULT '',
  topic text NOT NULL DEFAULT '',
  team_a_name text DEFAULT 'Team A',
  team_b_name text DEFAULT 'Team B',
  team_a_score integer NOT NULL DEFAULT 0,
  team_b_score integer NOT NULL DEFAULT 0,
  winner text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Row Level Security (RLS)
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_matches ENABLE ROW LEVEL SECURITY;

-- Public read access for topics and questions (note: API strips javob before sending to client)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'topics' AND policyname = 'Public read topics') THEN
    CREATE POLICY "Public read topics" ON public.topics FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'topic_links' AND policyname = 'Public read topic links') THEN
    CREATE POLICY "Public read topic links" ON public.topic_links FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'questions' AND policyname = 'Public read questions') THEN
    CREATE POLICY "Public read questions" ON public.questions FOR SELECT USING (true);
  END IF;
END $$;

GRANT SELECT ON public.topic_links TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.topics, public.topic_links, public.questions TO service_role;
