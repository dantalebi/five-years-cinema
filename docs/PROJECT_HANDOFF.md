# TVC15 · Project handoff

**Phases One and Two approved locally. Staging preflight passed. Release awaits explicit approval.** Repository `dantalebi/five-years-cinema`, branch `staging`, reviewed base `9020db280e8e078a0da2e34ae9bce8f9964288da`. Phase Three has not started.

## Phase 2.1B · owner approved · staging only

Isolated staging base `debf68f`. AGENTS.md was absent. The owner explicitly approved proceeding with this handoff, the Phase 2.1A blueprint and existing restrictions. This section supersedes earlier navigation and type choices for the local candidate. Earlier release evidence applies only to its original revision.

- Option C is provisional through Phase 5. Archivo carries upright film headlines, controls, captions, metadata and reading text. Cormorant Garamond marks Editorial headlines. Latin and extended Latin variable fonts and OFL notices ship locally. The existing Persian fallback remains. Six WOFF2 assets add about 440 KiB to the offline shell. Keep `src/fonts`, the build script and generated public assets together.
- Home, Discover, Editorial and Community are primary. Community retains /discuss, with Activity and Members links. Profile, Diary, Watchlist and Lists are in the account menu. Home conditionally removes a duplicate Members link. Underseen retains the gems identifier and ranking. Today’s Channel uses a focusable native scrolling gallery with arrow keys, Home, End and ordinary Tab navigation.
- Fresh login previously omitted the owner flag until /api/me completed. Login now supplies the server-derived role. Cached roles are discarded on startup, so a returning session waits for server verification. Owners can open Curate Home directly from Home or through Your site. Existing authorization, draft projection and version checks remain authoritative.
- The existing editor supports independent 100–250% zoom, focal positions and reset. The original source is unchanged. Older programmes default to 100%. The title alone is italic in film captions, followed by director and year. TMDB provenance and optional selected-image rights credit sit separately. Changing artwork clears old credit and framing.
- Manual uploads are deferred. Preserve the proposal in /workspace/Review-2.1B/Preflight.md. Future work would require private storage, image validation, rights tracking and controlled draft and publication access. No provisioning or migration occurred.

### Local evidence

Rebuild with `python3 cloud/build_cloud.py`. Node 24 passed all 22 tests including invalid zoom rejection. Local Chromium passed feat_foundation (port 8791, delayed owner check, gallery, four destinations and Diary), feat_menu (profile and sync), feat_editorial and feat_home (fallback and test imagery). Use disposable test/server.mjs with PROVISION_TEST_OWNER=1 for owner cases. For image tests set HOME_ART=1 on the fixture server and HOME_STILLS to the test card directory for the runner. Home covers 320, 390, 768 and 1440 px, dark mode, keyboard focus, draft isolation, publishing, replacement, section changes and unpublishing. Screenshot evidence uses synthetic framing guides and poster fallbacks. The full browser suite, live artwork, real devices, assistive technology and network performance remain unverified. No commit, push or remote release. The owner approved the candidate including removal of Double Bill numbering.

### Phase 2.1B final release check · staging authorized

GitHub staging remained at debf68febce35196327faabf98471c2344a41e13. All 88 public files matched an isolated rebuild. All 22 Node tests and Chromium foundation, editorial, Home with framing cards and menu passed again. No schema change or migration. Manual uploads and Phase 5 typography refinement remain deferred.

Static HEAD on / and /sw.js redirected to Cloudflare Access. The owner verified in Cloudflare that tvc15 production automatic deployments are disabled, staging previews are enabled, Preview DB points to tvc15-staging and legacy film-diary automatic deployments remain disabled. This clears the isolation hold for the approved staging push only. Confirm the preview deployment against the new commit before treating it as live. Phase 3A remains pending.

## Creative direction

Lead with one film. Keep stills unobstructed, with credits close below and generous space between subjects. Pair a regular serif headline and italic ending with plain sans-serif controls. Use warm paper, dark ink, restrained green and the existing TVC15 wordmark. Compose phone and desktop crops separately. Keep motion optional, prose specific and inviting, and account messages direct. The [Phase One guide](../cloud/test/direction/README.md) records the tokens and voice. The sample double bill belongs to the test fixtures.

## How it works

- **First visit and Home** — After recovery, a member can explore without logging, importing or following. Shared curation precedes personal activity. Without curation, the daily lead comes from the catalogue. Seasonal channels, published work and visible club activity supply further routes in. Public discovery respects privacy, suspensions, blocks and spoiler flags.
- **Owner workflow** — Open Editorial management → Curate Home at `/admin/editorial/home`. Choose a film, verified TMDB backdrop, crops, copy, film notes, publications and channel. Preview, save the draft, then confirm publication. Unpublishing restores automatic selection and retains the draft. There is no revision archive.
- **Client** — `cloud/src/cloud.js` handles startup and routes. `home.js`, `home.css` and `home-editor.js` implement the programme and its editor. `editorial.js` links the workspace. `shared/focus.js` manages rendering. `recommendations.js` retains an open explanation across sync.
- **Server** — `cloud/functions/api/[[path]].js` routes through `cloud/lib/editorial.js` and `cloud/lib/home.js`. Members read `GET /api/editorial/home`. Only owners may read or write `/api/admin/editorial/home`. One versioned D1 settings record, `home-programme`, separates draft and live. No new dependency or migration. Local base and candidate both report schema `2:52:6715`.
- **Build** — Run `python3 cloud/build_cloud.py` from the repository root. Include generated `cloud/public/` with the matching Functions and libraries. All 80 files matched a clean rebuild. Only `focus.js` and the worker cache version (`fd-70485fea69de`) differ from the approved static bundle.

## Evidence and limits

All 22 Node tests passed on the clean candidate. A delayed news response could remove focus after closing a still. The release fix restores focus to the same film on redraw. The delayed-response check and the complete Home walkthrough passed on rerun. All ten screenshots matched Phase Two byte for byte. Phase Two passed 13 targeted Chromium suites, including `cloud/test/feat_home.cjs`. Coverage included signup, empty and established accounts, permissions, publication, keyboard operation, reduced motion and widths from 320 to 1440 px. API regressions live in `cloud/test/editorial.test.cjs`. The complete browser suite was not rerun. Live imagery, real devices, screen readers and remote performance remain unverified. Local captures used supplied stills and poster fallbacks. The catalogue dates *Out of the Blue* to 1981, while the owner supplied 1980. Open tabs may retain a previous selection until refresh.

## Release boundary

Only the `tvc15` Pages **Preview** for `staging` at https://staging.tvc15.pages.dev/ may be targeted. Require explicit approval before commit, push or deployment. A push may deploy immediately. Never use `cloud/deploy.sh`, change `main`, change production or promote a preview.

### Release preflight · GO for staging only

| Check | Evidence |
| --- | --- |
| Git and assets | GitHub's `refs/heads/staging` matches the reviewed base. All 80 generated files match the release manifest. |
| TVC15 deployment settings | Owner confirmed Preview is restricted to `staging` and Production automatic deployments are disabled. Owner verified active Preview `2453c7ac-b55c-4266-b212-ec9c04784482` succeeded for `staging` at `9020db2`, with root `/cloud`, output `/public`, an empty build command, build system v3 and Functions routing for `/api/:path*`. Owner confirmed encrypted variables are present. |
| Access | Owner verified wildcard Preview Access applications on both Pages projects and a shared email-only Allow policy with no Bypass rule. Signed-out Incognito requests to `/sw.js` on `2453c7ac.tvc15.pages.dev`, `b4fa8576.film-diary-cdo.pages.dev` and `staging.film-diary-cdo.pages.dev` redirected to Access. The workspace independently observed HTTP 302 to Access on `/` and `/sw.js` for the primary staging alias. |
| D1 isolation · verified | Owner verified the active deployment through the Cloudflare API. The request succeeded with no errors. The `tvc15` Preview deployment `2453c7ac-b55c-4266-b212-ec9c04784482` has effective binding `DB` to `8f5a2f3d-12c4-4af2-87a9-bf2c75c7f7a6`, the ID of `tvc15-staging`. The production database has a distinct ID. |
| Legacy film-diary | Owner confirmed automatic deployments are paused, there are no legacy deploy hooks, and legacy Preview has no configured D1 binding or secrets. Legacy Production retains its existing database and secrets. |
| External automation · residual risk | Both repository workflows use `main` for push events and have no Pages deployment step. GitHub returned zero deployment records and zero push-triggered Actions runs for `staging`. The workspace integration received HTTP 403 for webhooks and HTTP 404 for the installations query. External CI and unlisted integrations remain unverified. Any discovered production or legacy trigger on a staging push is a blocker. |
| Recovery | Owner confirmed a fresh December 22, 2026 recovery bookmark for `tvc15-staging`. The bookmark remains in the private recovery record. |

Use static HEAD requests and dashboard metadata for preflight. Review Access policy coverage of API paths in the dashboard. API startup can write even on GET. After explicit rollback approval, redeploy the previous matched code and assets to staging only. Any remote migration, data change or restore requires explicit approval.
