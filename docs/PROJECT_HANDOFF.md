# TVC15 · Project handoff

**Phase 3A · owner approved for staging only.** Staging preflight passed. The owner visually approved Phase 2.1B and approved the following Phase 3A behavior for local implementation. Defer visual, typography, spacing and terminology refinements to Phase 5.

## Phase 3A · First Take and Tonight

### Phase 3A staging release

The approved cloud tree matched the isolated patch rebuild byte for byte. All six personal selection tests passed again. The matching Chromium results confirm private First Take answers, three manual replacements, reset integrity and group Tonight voting. Static HEAD requests to both protected paths still redirected to Cloudflare Access. The two repository push workflows target main only. No server, schema or deployment settings changed. The owner verified staging-only Preview, DB → tvc15-staging (8f5a2f3d-12c4-4af2-87a9-bf2c75c7f7a6), and disabled production and legacy automatic deployments for this release.

**Phase 5 follow-up.** Test simultaneous offline changes and travel across device-local dates. Last-write-wins sync can replace another device’s daily selection, exclusions and remaining allowance. Reconcile these conflicts without keeping recommendation history. Retain the deferred visual and typography review.

### Verified starting point

The checkout on `work` was stale. The separate `staging` worktree matches GitHub's `refs/heads/staging` at `de893ad8b6acfcf54db844bb5b16afe72ff648a2`. The [Cloudflare Pages check](https://github.com/dantalebi/five-years-cinema/runs/157528459186) reported a successful `tvc15` deployment `8c1ce41f-e21d-4d62-8fb1-95949a91c0cc` for that SHA and the staging alias. Static HEAD checks on `/` and `/sw.js` both returned 302 to Access. No remote API calls to the app. The implementation required no schema change or remote database operation. Older release approvals and binding evidence below apply only to their stated revisions.

### Member experience

- After recovery, start First Take or skip straight to Home. Choose one of four responses on each of eight cards, use the keyboard or swipe left to dislike and right to like. Back, Next and Clear answer allow corrections. Only Save choices writes answers. Profile → First Take reopens the same selection for its owner.
- One film per curated pool varies the starting point by username across eras and traditions. Liked and Disliked count as seen only in personal Tonight. Interested is a weaker positive and remains eligible. Haven’t seen it is neutral. Real viewings take precedence. No Diary, Watchlist or public profile entries are created from these choices. Reset requires confirmation, clears First Take and replaces today’s choice while preserving the library, hidden films and replacement limit.
- Home keeps the editorial lead and programme. The member sees one Tonight entry following the programme. Open its film page for the reason and the existing feedback controls. Activity → Tonight retains its independent solo options, shared Watchlists and group ballot.
- Tonight follows the device calendar through local midnight, including DST. Home checks again on focus and visibility changes. Refreshes, ordinary taste edits and later synced sessions retain an eligible pick. Another film replaces one title at a time, up to three times that day. A watched, dismissed, unavailable or newly featured film is replaced without using a turn. No history screen, streak or quota countdown.

### Selection and data

- `cloud/src/personal.js` reuses catalogue marks, Repertory seeds, model, feedback and director diversity. Alternate eligible Watchlist and discovery opportunities, falling back to the available set. Exclude watched, hidden, previously offered and featured films. Prefer different directors when available. Rank with catalogue merit, taste, editorial links, theme evidence and negative feedback. Interleave the regular and Underseen shortlists with a stable account and local-day offset. A shared decade, country or single genre alone cannot justify a personal explanation.
- With no history, Four in Focus notes and Double Feature connections lead into the catalogue. For example, a viewer who likes Edward Yang’s *Yi Yi* can discover Tsai Ming-liang’s *Goodbye, Dragon Inn* through the Static Frames collection. Film evidence is used only for cinema connections. No sensitive personal traits, other members’ private signals, external AI or acceptance tracking.
- Existing account-scoped sync stores `cfg:first:<TMDB id>` and one rolling `cfg:tonight` record with a local date, title ID, number of manual replacements and same-day exclusions. No archived recommendations. A later selection overwrites the previous day. Public profile projection excludes these keys. A member’s private backup may include them. Accounts on different local dates or editing offline concurrently can overwrite the rolling record under existing last-write-wins sync. The daily limit is a client experience rule. Unmatched Watchlist titles are ineligible until resolved to a catalogue film.
- Letterboxd signup CSV builds a plan. Settings → Letterboxd imports a Watchlist CSV or full ZIP. The existing helper references `https://letterboxd.com/settings/data/`. Both read-only checks were blocked by the workspace proxy (403), so the new flow gives manual export steps and leaves the direct link pending live verification.

### Local verification

- Node 24 passed all 28 tests with `cd cloud && node --test test/*.test.cjs`. The six new cases cover starter variety, timezone boundaries, cold-start rotation, evidence, replacements, exclusions and invalid state. The existing safety test intentionally exercises a duplicate email failure.
- The disposable local API suite and 14 targeted Chromium suites passed during development. These were `feat_personal`, `feat_repertory`, `feat_offline`, `feat_verification`, `feat_forms`, `feat_foundation`, `feat_home`, `feat_menu`, `feat_editorial`, `feat_recommendations`, `feat_tonight`, `feat_profile`, `feat_club_signup` and `feat_recovery`. Use a fresh in-memory `test/server.mjs` per suite with the signup policies in `test/all.sh`. Foundation uses port 8791 with the provisioned test owner. The new suite defaults to 8790 and supports `PERSONAL_PORT`.
- At 320 px the new walkthrough checks escape without saving, keyboard and touch, three replacements, dismissal, a second signed-in session, another member’s access, reset integrity and a sleeping tab crossing New York midnight. An immediate ZIP upload exposed a sync redraw detaching the file input. Settings now keeps that panel attached, covered by a file chooser regression. A separate synthetic ZIP imported twice preserved one rated and liked Diary entry, one undated viewing and one Watchlist film without duplication.
- Rebuild from the repository root with `python3 cloud/build_cloud.py`. The offline shell includes `personal.js` and `first-take.js`. All 90 public files matched an isolated rebuild of the review patch. No full browser sweep, physical devices, screen readers, live images, live Letterboxd export or authenticated staging run. Phase 3B remains out of scope.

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
