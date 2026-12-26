# D1 Migrations Runbook (Staging First)

Always run migrations on **staging** first, and **always take a backup before executing**.

## 0001: Security, Privacy & Critical Query Indexes

Adds `profiles.summary`, indexed `profile_films` table (replacing full-table `pindex` scans in `GET /api/film`), and missing D1 indexes on `profiles`, `reacts`, `lists`, `invites`, `errors`, and `room_votes`. Existing tables (`clubs`, `rooms`, `topics`, `news`, etc.) are untouched.

### 1. Backup staging D1 first
```bash
npx wrangler d1 export <STAGING_D1_NAME> --remote --output="backup-staging-$(date +%Y%m%d-%H%M%S).sql"
```

### 2. Apply migration on staging D1
```bash
npx wrangler d1 execute <STAGING_D1_NAME> --remote --file=cloud/migrations/0001_security_and_indexes.up.sql
```
*(Note: The Worker's `setup()` also applies these idempotently on first request if not pre-applied.)*

### 3. Backfill `profiles.summary` and `profile_films` from existing public profiles
Signed in as the site owner on staging, call `POST /api/admin/backfill` repeatedly until `remaining === 0`:
```bash
curl -sS -X POST "https://<staging-host>/api/admin/backfill" \
  -H "content-type: application/json" \
  -H "origin: https://<staging-host>" \
  -H "cookie: fd_s=<OWNER_SESSION>" \
  -d '{}'
```
Unmigrated profiles are also lazily backfilled on read if `GET /api/people` or `GET /api/film` runs before manual backfill finishes.

### 4. Rollback (if ever needed)
```bash
npx wrangler d1 execute <STAGING_D1_NAME> --remote --file=cloud/migrations/0001_security_and_indexes.down.sql
```
Then redeploy the previous Worker build.
