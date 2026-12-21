# TVC15: the multi-user film diary

The code for the multi-user version of the diary: accounts, each person's own diary and plan, public profiles at `/u/<username>`, following, a friends feed, and the taste match.

- **Front end:** `public/`, built by `build_cloud.py` from `src/`, `src/shared/`, `brand/out/` and the catalogue in `catalog/dist/`.
- **Server:** `functions/api/[[path]].js`, which runs as Cloudflare Pages Functions.
- **Database:** Cloudflare D1, a SQL database.

Everything fits in Cloudflare's free plan.

## Setting it up (once)

1. **Cloudflare account:** sign up for free at dash.cloudflare.com.
2. **Database:** go to Storage & Databases → D1 → Create, and name it `film-diary`.
3. **Site:** go to Workers & Pages → Create → Pages → Connect to Git, and pick the GitHub repo `five-years-cinema`. Then fill in:
   - Project name: anything (it becomes `<name>.pages.dev`)
   - Production branch: `main`
   - Framework preset: None
   - Build command: *(leave empty)*
   - Build output directory: `public`
   - Root directory (under "Advanced"): `cloud`

   Then press Save and Deploy.
4. **Database:** in the project, go to Settings → Bindings → Add → D1 database. Variable name `DB`, database `film-diary`.
5. **Secrets:** go to Settings → Variables and Secrets and add these, each as **Secret**:
   - `TMDB_TOKEN`: your TMDB "API Read Access Token". Posters and film search for everyone go through the site, so nobody else needs their own key.
   - New accounts require a verified email. An existing `SIGNUP_CODE` no longer gates registration. The owner can still close registration under **Your site**.
   - `OWNER` *(optional)*: your username (or several, separated by commas). The owner gets one more page, **Your site** (`/admin`): how many people have joined and how active they are, and every account, public or private, with counts only. Until it's set, the owner is `talebi`.
   - `PEPPER` *(optional)*: any long random text. Set it **before the first account** and never change it. Moving to a new project with the same database: copy the same value over, or nobody can sign in.
   - Set both `RESEND_API_KEY` and `MAIL_FROM` for registration and password resets. Without them, new registration pauses. Existing members can still sign in or use a recovery key.
     1. Get a domain of your own (a `pages.dev` address can't send email). Cloudflare Registrar sells them at cost.
     2. Make a free account at resend.com (3,000 emails a month, 100 a day), add the domain under Domains, and add the DNS records it shows (with the domain on Cloudflare, Resend can add them for you). Wait until it says Verified.
     3. In Resend, make an API key with "Sending access" only, and add it here as `RESEND_API_KEY`.
     4. Add `MAIL_FROM` (it can be plain text, not secret): the name and address emails come from, on that domain, like `TVC15 <hello@your-domain.com>`.
     5. After the redeploy: in Settings → Account, add your own email and open the link it sends. Then on **Your site**, under Site health, press **Send me a test email**.

     A new member enters a six-digit code before the account is created. Codes expire in ten minutes or after five incorrect guesses. Resending replaces the code. Existing members can confirm an address in Settings → Account. **Forgot password?** sends a single-use link valid for one hour. The recovery key still works.
6. **Redeploy:** under Deployments, choose Retry deployment, so the database and the secrets take effect.

*Moving to a new address:* make the new project as above with the same database, then set `MOVED_TO` in `build_cloud.py` to its address: the old one sends everyone there.
7. **Your data:** open `https://<project>.pages.dev` and create your account. On the old site, go to Settings → Backup → **Download everything**, and pick that file on the new site's first screen.

## How it's built

- **Passwords:** the browser stretches the password with PBKDF2-SHA256, 600,000 rounds, salted with the username. The server then hashes that result again with its own random salt.
  - The password is never sent as typed.
  - This fits the free plan's limit of about 10 ms of CPU per request.
- **Sessions:**
  - The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`.
  - The database stores only a SHA-256 of each session token.
  - Changing your password signs out your other devices. Signing out clears the device.
- **Request checks:**
  - Requests that change something must come from the site itself. A POST must also be JSON.
  - Sign-in attempts are limited (10 per 15 minutes per username).
  - Sign-ups are limited (5 per hour per address).
  - Sizes are limited per change and per account.
- **Sync:** the server stores the app's own key-by-key store, and for each key the newest change wins.
  - A device sends the keys it changed.
  - It gets back whatever changed after the server sequence number it last saw.
- **Proxies:** TMDB requests (members only, a short list of allowed paths, cached for a day) and Letterboxd RSS (any username, cached for 30 minutes).
- **Deleting an account** removes every row that belongs to it.

## The Discover catalog

Discover reads one static file, `public/catalog/catalog.json` (about 11,500 films, under 2 MB before compression).
It's built on GitHub by `.github/workflows/catalog.yml`, which runs `catalog/build.mjs`:

- **What it starts from:** `catalog/seed.json`, the films and how they rank.
  - It holds canon lists, the five-year plan, and films a panel of Letterboxd accounts has seen.
  - It's made by `catalog/seed.py` from inputs that stay out of the repo.
  - Only derived percentiles leave it: no account names, ratings or counts.
- **TMDB:** each film is matched on TMDB for its poster, directors, countries and genres.
  - When Letterboxd names the director, a match must agree with it.
  - Series such as *Dekalog* are matched as TV, with a negative id.
- **Movements:** each one is completed from its core directors' filmographies. The movements, eras and ways in are defined in `catalog/taxonomy.mjs`.
- **Cache:** what TMDB answered is kept in `catalog/tmdb-cache.json`, so a later run only asks about what's new.
- **When it runs:** on the 3rd of each month, whenever the seed, taxonomy or build script changes, or by hand from the Actions tab.
- **Secret:** it needs one repository secret, `TMDB_TOKEN`, which is TMDB's "API Read Access Token".
- **Going live:** the push that saves the catalog is what puts the new one on the site.

## Running it locally

Use Python 3 and Node.js 24 with built-in SQLite. The browser suites use Playwright for Node and Chromium. Work from the `cloud/` directory. The local server runs the Pages function against a disposable database, with TMDB and Letterboxd fixtures. It needs no production credentials.

```sh
python3 build_cloud.py
node test/server.mjs 8790
```

Edit the inputs under `src/`, including `src/shared/` for the Cloud edition of the shared UI. Rebuild after edits and commit the corresponding `public/` files. The builder prepares the files in a temporary directory and replaces the offline worker last. It leaves unrelated files alone. When retiring an asset, remove its obsolete generated file as well.

Stop the manual server before running the suite. Every browser suite starts with a fresh database. A busy port will fail the run.

```sh
bash test/all.sh
```

On the Codex image with the system Chromium adapter, set `export PLAYWRIGHT_BROWSERS_PATH=/workspace/.cinema-browsers` first. Set `OUT` to an existing or new output directory outside the checkout to keep screenshots and per-suite logs together.

## Diary and Stats

- `src/diary.js` projects local records into dated viewings and undated films. Only `fxProfileData` decides which diary fields are included in the public export. Private Stats can use the projection directly.
- `src/statistics.js` counts each film once, using its latest available rating. Dated rewatches add time and diary entries. An undated entry contributes to lifetime totals only. Missing runtimes contribute no minutes.
- `src/wrapped.js` uses the same summary for a calendar year. From Diary → Stats choose a year with at least three dated entries, then select **On air**. The story poster is generated locally. Anyone sharing it should check the included name and titles.
- For UI changes check `/stats`, the signed-in profile's Stats tab, and the public profile separately. The local view can update before the server publishes a profile.

## Release

Cloudflare Pages consumes the tracked site on `main`. From a clean, committed checkout, `bash deploy.sh` checks that the local revision includes the latest upstream main, runs the suite, verifies there is no build drift and pushes HEAD to main. It does not change database settings. Verify the Pages deployment status and check the deployed worker, the catalog and a signed-in Stats refresh before calling a release live. For a rollback, restore the previous tested code and its matching public assets together via a revert.

## Programmes, maps and Tonight

- The five programmes in `src/programmes.js` refer to TMDB IDs. Verify them against the current catalogue when changing the selection. The routes start at `/discover?section=series`.
- `src/atlas.js` contains static Equal Earth paths from Natural Earth’s public-domain 1:110m boundaries via world-atlas 2.0.2. The file includes the distribution licence. Maps use production credits and can fall back to the same-origin catalogue. No viewing history is sent to a map service.
- A `note:` key belongs to one diary entry. Treat the entire account export as private. Notes are included in sync and backups, with no end-to-end encryption. Keep the public projection in `src/diary.js` explicit when adding fields.
- For solo picks in `/activity/tonight`, the browser can estimate how a viewer rates a film relative to their average. The model uses directors, genres, catalogue groups, countries, decades and film-specific tags. With at least ten matching rated films, the newest fifth is held back. The model is used only if its mean absolute error on that set is lower than predicting the personal average. A win on a small sample does not establish that recommendations will be more popular.
- `test/feat_repertory.cjs` covers the real catalogue, the public API and the owner’s backup. `test/feat_tonight.cjs` covers group choices. The test server uses synthetic metadata, so verify artwork with real network access after release.

## Director credits and posters

Stats groups distinct films by director. The Credits selector in private Stats shows the actual titles, including a separate list of films with missing credits. Check the selected year before comparing counts. A second viewing adds a diary entry and leaves the director’s film count unchanged.

A saved director takes precedence. The diary projection can use crew credits from the metadata cache. If those are missing, `fxCat.credit` looks up the film by TMDB ID or an unambiguous title and year. The same lookup supplies artwork. The app stores poster paths from film pages under a TMDB key, and retries a failed small rendition at the film page size. Artwork availability still depends on TMDB.

## Film classification

Edit the keyword aliases, editorial readings and double features in `catalog/facets.mjs`. Keep axis names and tag IDs stable because they appear in saved links such as `/discover/sound/tape?subject=paranoia`. The film key is the signed TMDB ID. Two titles can share a name and a release year.

Each reading starts with its two strongest cues. A cue can be a defining editorial choice, a supporting observation, an exact keyword match or a catalogue grouping. The low two bits of each encoded tag store that distinction. The other bits select an entry in the catalogue’s own tag table. Missing evidence leaves the field empty. An era or a director alone cannot establish a mood.

Review a double feature in both directions. The short label and note should describe what a viewer can compare, without assuming a historical influence. The catalogue compiler omits the pair if either title is absent. Each title with a published connection can also appear in Staff Picks.

The regular TMDB build classifies each title automatically. To refresh just the classification from the checked-in metadata, run these commands from `cloud/`.

```sh
node catalog/enrich.mjs
python3 build_cloud.py
node --test test/*.test.cjs
node test/coverage.cjs
```

The audit checks every positive movie ID, prints the number of titles with each kind of evidence and samples titles that yielded no recommendations. Use `node test/coverage.cjs 49` to inspect every 49th film during development. Coverage measures the availability of candidates. Members' opinions are still needed to evaluate their relevance.

## Recommendations and planning

**Discover → For You** separates explicit likes, ratings of at least four stars and unrated viewings. The latest entry for a film determines its signal. An unrated log can prompt Related Films and will keep that title out of future suggestions. Low ratings reduce affinity. The model uses an additional learned adjustment when a held-out set of recent ratings beats the viewer’s mean. Computation stays in the browser.

Suggestions favour strong thematic and formal evidence. A season is only a tie-breaker. For sparsely described titles, the fallback requires the same primary production country, decade and at least one shared genre. A related row uses a director once and a short reason at most twice. The discovery page also sets aside films with a shared cue from another country or decade.

The viewer can select a reason under a poster to hide the film or lower the weight of similar choices. Preferences use one private `cfg:rec:<tmdb>` record per film. They sync with the account and appear in its private backup. They stay out of the public profile. Restore a preference in **For You → Manage hidden films**. Search and ordinary catalogue filters still include hidden films.

Choose **Account menu → Build a plan → Start from my diary** to preview a four-week programme or a longer schedule. The generator uses the same affinity profile together with catalogue rankings and strand quotas. Only accepting the preview replaces the plan.

**Activity** compares recent ratings that differ by at least two stars. The seven-day comparison counts distinct titles on the viewer’s device. Each followed member supplies at most 30 recent entries, so a plus sign marks a potentially incomplete count.

Browser tests in `test/feat_recommendations.cjs` cover stacked filters, reloads, explanations, feedback, undo and restoring a hidden title. `test/feat_journey.cjs` covers sign-up, privacy choices, navigation, poster fallbacks and the four-week plan. `test/feat_social.cjs` exercises comparisons with two accounts. Run them with the isolated databases created by `test/all.sh`.


## Home and the cineclub

The quick actions in the masthead scroll away. The five main destinations are Home, Discover, Discuss, Diary and Profile. Search uses a native dialog over the current screen. The browser Back button closes it without resetting filters. Home brings together recent public activity, a compact weekly programme when available, the next real screening and the daily catalogue selection. Use Manage to expand the weekly controls. Activity has filters for watches, reviews and public lists.

- A discussion, a screening and a poll each have one permanent address under `/discuss/<id>`. A linked film lists its discussions, including past screenings. Members supply their own copy of the film.
- Screening times use UTC milliseconds in D1. The interface displays local times. Calendar export includes the screening and a one-hour discussion slot, both linked to the same conversation.
- The default feed covers members’ posts. Following includes topics started by members the viewer follows, plus individual subscribed topics. Trending ranks visible replies from the last seven days. Home excludes future screenings from this ranking to avoid repeating the ticket.
- Only signed-in members can read or post. Posts are attributed, including for members with private diaries. Votes and attendance are stored per account and exposed to other members in aggregate. Blocks and suspended accounts are filtered. Authors can remove their posts and site owners can moderate. Deleting a topic removes its replies and participation records.
- The existing schema version check installs the additive D1 tables in `lib/discuss.js`. The Pages function imports the module and registers the routes. There are no additional secrets or bindings. The service worker never caches API responses.
- `test/discuss_api.mjs` covers permissions, filters, votes and visibility. `test/feat_discuss.cjs` exercises two isolated sessions, local times, calendar exports, spoiler controls, mobile layouts and navigation.

## Editorial on staging

- Pages serves the film catalogue through its `ASSETS` binding. The editorial API checks film IDs and filmmaker names against that catalogue before saving or publishing. The same catalogue supplies artwork and film links in the browser. The browser renders editorial prose as plain text with paragraphs and line breaks.
- Current configured owners retain their permissions. Signup reserves the configured `OWNER` usernames, including the legacy default when `OWNER` is unset. On a new private environment, provision and verify the intended account before assigning its username to `OWNER`. Keep bootstrap registration behind Access.
- The first API request after a deployment rechecks the additive schema. A schema failure returns HTTP 503 and delays retries without recording completion. Capture a staging D1 recovery point before deployment. An approved code rollback should restore the previous server revision and its matching generated assets together. Leave the additive editorial table in place for recovery and file a separate request for any data restoration or removal.
- For a staging release, verify branch control allows only `staging`, verify the Preview `DB` binding points to `tvc15-staging`, and check Access and `noindex` on the staging alias and applicable deployment URLs. The release script above pushes to `main` and is unsuitable for staging.
