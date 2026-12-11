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
  uploaded_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Indexes
CREATE INDEX IF NOT EXISTS chairs_uploaded_at_idx ON chairs (uploaded_at DESC);
CREATE INDEX IF NOT EXISTS chairs_country_idx     ON chairs (country);
CREATE INDEX IF NOT EXISTS chairs_rarity_idx      ON chairs (rarity_score);

-- 3. RLS
ALTER TABLE chairs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone can read" ON chairs;
CREATE POLICY "anyone can read" ON chairs FOR SELECT USING (true);

-- No INSERT/UPDATE/DELETE policies on purpose. Only the API server writes,
-- using the service role key, which bypasses RLS. An INSERT policy here
-- would let anyone with the public anon key write rows directly.
-- (Older versions of this file created one; this removes it.)
DROP POLICY IF EXISTS "service can write" ON chairs;

-- 4. Seed data (so gallery isn't empty on launch)
INSERT INTO chairs (image_url, country, country_flag, chair_type, rarity_score, structural_score, emotional_score, student_prob, era, scientific_name, likely_owner)
VALUES
  ('https://picsum.photos/seed/ch1/400/400','Poland',      '🇵🇱','Standard Academic Plastic',    95,60,44,83,'Post-IKEA Democratization Era (2003–present)','Sedia vulgaris domesticus',   'Engineering student, 3rd year'),
  ('https://picsum.photos/seed/ch2/400/400','India',       '🇮🇳','Stackable Event Chair',         88,55,38,75,'Classic Institutional Procurement (1992–2008)','Sella academica plastica',    'A teacher who deserved better'),
  ('https://picsum.photos/seed/ch3/400/400','Brazil',      '🇧🇷','Bureaucratic Office Swivel',    72,70,52,40,'Pre-Pandemic Office Surplus (2015–2019)',     'Chaise bureaucraticus modernus','Underpaid government employee'),
  ('https://picsum.photos/seed/ch4/400/400','Nigeria',     '🇳🇬','Folding Chair (Resilient)',     60,45,65,60,'Government Issue (undatable)',                'Sedimentum habitatorus communis','PhD candidate (Year 7)'),
  ('https://picsum.photos/seed/ch5/400/400','Germany',     '🇩🇪','Mesh Back Professional',        45,85,30,25,'Pre-Pandemic Office Surplus (2015–2019)',     'Scamnum officinalis antiquus', 'An overworked junior developer'),
  ('https://picsum.photos/seed/ch6/400/400','Philippines', '🇵🇭','Vintage Wooden Institution',    30,50,80,50,'Classic Institutional Procurement (1992–2008)','Cathedra studiosus proletarius','Someone''s parent who bought it in 1998'),
  ('https://picsum.photos/seed/ch7/400/400','Mexico',      '🇲🇽','Dining Chair (Aspirational)',   55,65,55,45,'Amazon Marketplace Era (2016–present)',        'Sedia vulgaris domesticus',   'A startup founder with no budget'),
  ('https://picsum.photos/seed/ch8/400/400','Vietnam',     '🇻🇳','Standard Academic Plastic',    90,40,48,88,'Post-IKEA Democratization Era (2003–present)','Sella academica plastica',    'A student who inherited it from a student')
ON CONFLICT DO NOTHING;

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
