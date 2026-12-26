-- Rollback for D1 Migration 0001: Security, Privacy & Critical Query Indexes
-- Restores schema to pre-0001 state without touching any user diary, profile,
-- list, follow, or legacy tables.

DROP INDEX IF EXISTS room_votes_pick;
DROP INDEX IF EXISTS errors_at;
DROP INDEX IF EXISTS invites_uid_created;
DROP INDEX IF EXISTS lists_uid_pub_upd;
DROP INDEX IF EXISTS reacts_thread;
DROP INDEX IF EXISTS reacts_kind_at;
DROP INDEX IF EXISTS profiles_pub_upd;
DROP INDEX IF EXISTS profile_films_uid;
DROP INDEX IF EXISTS profile_films_k;

DROP TABLE IF EXISTS profile_films;

DELETE FROM pindex WHERE k = 'pf_v1';
UPDATE profiles SET summary = NULL;
ALTER TABLE profiles DROP COLUMN summary;
