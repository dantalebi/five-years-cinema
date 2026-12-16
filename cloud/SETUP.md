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
   - `SIGNUP_CODE`: an invite code you give your friends. Without it, anyone could sign up.
   - `OWNER` *(optional)*: your username (or several, separated by commas). The owner gets one more page, **Your site** (`/admin`): how many people have joined and how active they are, and every account, public or private, with counts only. Until it's set, the owner is `talebi`.
   - `PEPPER` *(optional)*: any long random text. Set it **before the first account** and never change it. Moving to a new project with the same database: copy the same value over, or nobody can sign in.
   - `RESEND_API_KEY` and `MAIL_FROM` *(optional, together)*: password-reset email. Without them the site has no email at all, and a forgotten password needs the recovery key. To set it up:
     1. Get a domain of your own (a `pages.dev` address can't send email). Cloudflare Registrar sells them at cost.
     2. Make a free account at resend.com (3,000 emails a month, 100 a day), add the domain under Domains, and add the DNS records it shows (with the domain on Cloudflare, Resend can add them for you). Wait until it says Verified.
     3. In Resend, make an API key with "Sending access" only, and add it here as `RESEND_API_KEY`.
     4. Add `MAIL_FROM` (it can be plain text, not secret): the name and address emails come from, on that domain, like `TVC15 <hello@your-domain.com>`.
     5. After the redeploy: in Settings → Account, add your own email and open the link it sends. Then on **Your site**, under Site health, press **Send me a test email**.

     With email on, members can add an email (at sign-up or in Settings → Account), confirmed by a link, and **Forgot your password?** sends a reset link that works once, for an hour. The recovery key stays as a second way back in.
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
- For solo picks in `/activity/tonight`, the browser can estimate how a viewer rates a film relative to their average. The model uses director, genre, catalogue group, country and decade. With at least ten matching rated films, the newest fifth is held back. The model is used only if its mean absolute error on that set is lower than predicting the personal average. A win on a small sample does not establish that recommendations will be more popular.
- `test/feat_repertory.cjs` covers the real catalogue, the public API and the owner’s backup. `test/feat_tonight.cjs` covers group choices. The test server uses synthetic metadata, so verify artwork with real network access after release.

## Director credits and posters

Stats groups distinct films by director. The Credits selector in private Stats shows the actual titles, including a separate list of films with missing credits. Check the selected year before comparing counts. A second viewing adds a diary entry and leaves the director’s film count unchanged.

A saved director takes precedence. The diary projection can use crew credits from the metadata cache. If those are missing, `fxCat.credit` looks up the film by TMDB ID or an unambiguous title and year. The same lookup supplies artwork. The app stores poster paths from film pages under a TMDB key, and retries a failed small rendition at the film page size. Artwork availability still depends on TMDB.

## Planning from a diary

Choose **Plan → Start from my diary** and preview a four-week programme or a longer schedule. The diary is matched locally. Each distinct film contributes once. A viewing without a rating is a weak signal, likes and high ratings favour related films, and low ratings reduce their weight. Common credits count less than distinctive ones. The classifier groups candidates by affinity. The generator combines that score with its existing catalogue rankings and strand quotas. The visible interests are signals from the diary, not promises that a particular film will be scheduled. The preference profile is rebuilt in memory. Only accepting a preview replaces the plan.

The model in Tonight has its own evaluation against the viewer’s mean. The plan builder uses a content-based heuristic with no measured acceptance rate yet. The film page and home page also show possible double bills across directors, with the shared movement, subject or genre underneath.

Run `test/feat_directors.cjs` for credit recovery and `test/feat_journey.cjs` for sign-up, privacy choices, navigation, poster fallbacks and the four-week plan. Both use the isolated server started by `test/all.sh`.
