-- ================================================================
-- ChairMate — Supabase Setup
-- Run this entire file in the Supabase SQL Editor
-- ================================================================

-- 1. Main table
CREATE TABLE IF NOT EXISTS chairs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url        TEXT NOT NULL,
  country          TEXT NOT NULL DEFAULT 'Unknown',
  country_flag     TEXT NOT NULL DEFAULT '🌍',
  chair_type       TEXT NOT NULL DEFAULT 'Unknown',
  rarity_score     INT  NOT NULL DEFAULT 50,
  structural_score INT  NOT NULL DEFAULT 50,
  emotional_score  INT  NOT NULL DEFAULT 50,
  student_prob     INT  NOT NULL DEFAULT 50,
  era              TEXT NOT NULL DEFAULT 'Unknown',
  scientific_name  TEXT NOT NULL DEFAULT 'Sedia incognita',
  likely_owner     TEXT NOT NULL DEFAULT 'Unknown',
  embedding        TEXT,          -- JSON-encoded CLIP embedding (512 floats)
  dino_embedding   TEXT,          -- JSON-encoded DINOv2 embedding (384 floats)
  embed_version    SMALLINT,      -- how the embeddings were made (lib/analysis.ts)
  is_seed          BOOLEAN NOT NULL DEFAULT false,  -- starter chair, not a real upload
  credit           TEXT,          -- photo credit, for starter photos
  credit_url       TEXT,          -- where the credit links to
  owner_name       TEXT,          -- optional public name the uploader typed
  retired_at       TIMESTAMPTZ,   -- starter photo hidden because a real upload replaced it
  retired_by       UUID,          -- the upload that replaced it
  uploaded_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Upgrading an older table: add the newer columns
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS dino_embedding TEXT;
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS embed_version SMALLINT;
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS is_seed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS credit TEXT;
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS credit_url TEXT;
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS owner_name TEXT;
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS retired_at TIMESTAMPTZ;
ALTER TABLE chairs ADD COLUMN IF NOT EXISTS retired_by UUID;
ALTER TABLE chairs DROP CONSTRAINT IF EXISTS owner_name_length;
ALTER TABLE chairs ADD CONSTRAINT owner_name_length
  CHECK (owner_name IS NULL OR char_length(owner_name) BETWEEN 1 AND 30);

-- 2. Indexes
CREATE INDEX IF NOT EXISTS chairs_uploaded_at_idx ON chairs (uploaded_at DESC);
CREATE INDEX IF NOT EXISTS chairs_country_idx     ON chairs (country);
CREATE INDEX IF NOT EXISTS chairs_rarity_idx      ON chairs (rarity_score);
CREATE INDEX IF NOT EXISTS chairs_is_seed_idx     ON chairs (is_seed) WHERE is_seed;
CREATE INDEX IF NOT EXISTS chairs_active_seed_idx ON chairs (is_seed) WHERE is_seed AND retired_at IS NULL;

-- 3. RLS
ALTER TABLE chairs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone can read" ON chairs;
CREATE POLICY "anyone can read" ON chairs FOR SELECT USING (true);

-- No INSERT/UPDATE/DELETE policies on purpose. Only the API server writes,
-- using the service role key, which bypasses RLS. An INSERT policy here
-- would let anyone with the public anon key write rows directly.
-- (Older versions of this file created one; this removes it.)
DROP POLICY IF EXISTS "service can write" ON chairs;

-- 4. Starter chairs
-- Don't insert them here. After the table and bucket exist, run
--   npm run seed
-- which loads 82 real chair photos (Wikimedia Commons, with credits) from
-- data/starter-chairs.json, embeddings included.
-- Older versions of this file inserted 8 demo rows with random
-- picsum.photos pictures (not chairs). Remove them with:
--   DELETE FROM chairs WHERE image_url LIKE 'https://picsum.photos/%';

-- 5. Upload rate limit (used by pages/api/upload.ts, lib/rateLimit.ts)
-- Upload rate limit: one row per upload attempt, keyed by a hash of the
-- visitor's IP (the IP itself is never stored). Only the server (service
-- role) can touch it: RLS is on with no policies, and the function is not
-- callable by anon or signed-in users.
create table if not exists public.upload_attempts (
  id         bigserial primary key,
  ip_hash    text        not null,
  created_at timestamptz not null default now()
);
create index if not exists upload_attempts_ip_time on public.upload_attempts (ip_hash, created_at);
alter table public.upload_attempts enable row level security;

-- Records an attempt and returns true when the visitor is still under the
-- limit; returns false (and records nothing) when they are over it.
create or replace function public.try_upload_attempt(p_ip_hash text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  -- keep the table small: drop attempts older than a day now and then
  if random() < 0.02 then
    delete from upload_attempts where created_at < now() - interval '1 day';
  end if;
  select count(*) into n from upload_attempts
    where ip_hash = p_ip_hash and created_at > now() - make_interval(secs => p_window_seconds);
  if n >= p_limit then
    return false;
  end if;
  insert into upload_attempts (ip_hash) values (p_ip_hash);
  return true;
end;
$$;
revoke all on function public.try_upload_attempt(text, int, int) from public, anon, authenticated;
grant execute on function public.try_upload_attempt(text, int, int) to service_role;

-- ================================================================
-- STORAGE: Do this in Supabase Dashboard > Storage
-- ================================================================
-- 1. Create bucket named: chairs
-- 2. Set bucket to: PUBLIC (this alone makes images readable by URL)
-- 3. Do NOT add an INSERT policy for anon. Uploads go through the API
--    server with the service role key. An anon INSERT policy would let
--    anyone upload any file to your bucket.
-- ================================================================

-- ================================================================
-- UPGRADE PATH: pgvector (optional, for better similarity)
-- ================================================================
-- Uncomment and run after enabling pgvector extension:
--
-- CREATE EXTENSION IF NOT EXISTS vector;
--
-- ALTER TABLE chairs ADD COLUMN IF NOT EXISTS embedding_vec vector(512);
-- (Matching now blends CLIP and DINOv2 and corrects the CLIP vectors
-- first, see lib/matchSpace.ts. A SQL version would need both.)
--
-- CREATE INDEX ON chairs USING ivfflat (embedding_vec vector_cosine_ops)
--   WITH (lists = 10);
--
-- CREATE OR REPLACE FUNCTION match_chairs(
--   query_embedding vector(512),
--   exclude_id UUID,
--   match_count INT DEFAULT 5
-- )
-- RETURNS TABLE (id UUID, image_url TEXT, country TEXT, country_flag TEXT,
--   chair_type TEXT, rarity_score INT, structural_score INT, emotional_score INT,
--   student_prob INT, era TEXT, scientific_name TEXT, likely_owner TEXT,
--   uploaded_at TIMESTAMPTZ, similarity FLOAT)
-- LANGUAGE sql STABLE AS $$
--   SELECT id, image_url, country, country_flag, chair_type, rarity_score,
--     structural_score, emotional_score, student_prob, era, scientific_name,
--     likely_owner, uploaded_at,
--     1 - (embedding_vec <=> query_embedding) AS similarity
--   FROM chairs WHERE id != exclude_id
--   ORDER BY embedding_vec <=> query_embedding LIMIT match_count;
-- $$;
-- ================================================================
