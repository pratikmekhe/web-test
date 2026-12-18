-- Leads table for a website contact form (plain PostgreSQL 13+: Cloud SQL, RDS, Azure, Neon, a VPS).
-- Written to by a SERVER-SIDE endpoint only. (For Supabase use supabase-leads.sql.)

CREATE TABLE IF NOT EXISTS leads (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email       TEXT NOT NULL CHECK (char_length(email) <= 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message     TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  ip_hash     CHAR(64) NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_leads_ip_time ON leads (ip_hash, created_at);

-- Least privilege for the app's database user:
-- GRANT SELECT, INSERT ON leads TO app_user;
