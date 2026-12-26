-- Reversible D1 Migration 0001: Security, Privacy & Critical Query Indexes
-- Run ONLY after taking a staging D1 backup (see cloud/migrations/README.md).
-- Note: Adding `profiles.summary` is idempotent via app setup(); if running SQL
-- directly on a DB that already ran the updated Worker, skip the ALTER TABLE line.

ALTER TABLE profiles ADD COLUMN summary TEXT;

CREATE TABLE IF NOT EXISTS profile_films (
  uid INTEGER NOT NULL,
  k TEXT NOT NULL,
  row_idx INTEGER NOT NULL,
  r INTEGER NOT NULL DEFAULT 0,
  h INTEGER NOT NULL DEFAULT 0,
  w TEXT NOT NULL DEFAULT '',
  eid TEXT NOT NULL DEFAULT '',
  rw INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'D',
  sp INTEGER NOT NULL DEFAULT 0,
  rx TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (uid, k, row_idx)
);

CREATE INDEX IF NOT EXISTS profile_films_k ON profile_films(k, uid);
CREATE INDEX IF NOT EXISTS profile_films_uid ON profile_films(uid);
CREATE INDEX IF NOT EXISTS profiles_pub_upd ON profiles(public, updated);
CREATE INDEX IF NOT EXISTS reacts_kind_at ON reacts(kind, at);
CREATE INDEX IF NOT EXISTS reacts_thread ON reacts(owner, eid, kind, uid, at);
CREATE INDEX IF NOT EXISTS lists_uid_pub_upd ON lists(uid, pub, updated);
CREATE INDEX IF NOT EXISTS invites_uid_created ON invites(uid, created);
CREATE INDEX IF NOT EXISTS errors_at ON errors(at);
CREATE INDEX IF NOT EXISTS room_votes_pick ON room_votes(pick);
