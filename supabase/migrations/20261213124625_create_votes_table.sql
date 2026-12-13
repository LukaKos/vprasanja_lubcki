/*
# Create votes table for the name-picking quiz

1. New Tables
- `votes`
  - `id` (bigserial, primary key) - unique identifier for each vote
  - `question_id` (integer, not null) - which question the vote belongs to
  - `name` (text, not null) - which name the voter picked (nika, maria, tai, zika, azbe, luka)
  - `created_at` (timestamp) - when the vote was cast

2. Security
- Enable RLS on `votes`.
- This app has no sign-in, so grant SELECT + INSERT to `anon` and `authenticated`.
- Anyone can read the vote counts and submit a vote; nobody can edit or delete votes.
- A CHECK constraint keeps `name` limited to the six allowed names.
*/

CREATE TABLE IF NOT EXISTS votes (
  id bigserial PRIMARY KEY,
  question_id integer NOT NULL,
  name text NOT NULL CHECK (name IN ('nika', 'maria', 'tai', 'zika', 'azbe', 'luka')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS votes_question_id_idx ON votes (question_id);

ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON votes TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can read votes" ON votes;
CREATE POLICY "Anyone can read votes" ON votes
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can submit a vote" ON votes;
CREATE POLICY "Anyone can submit a vote" ON votes
FOR INSERT
TO anon, authenticated
WITH CHECK (true);
