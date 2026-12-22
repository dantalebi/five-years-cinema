# Phase 3D staging release

Use this preflight for this release only. Record live outcomes in the release report. A branch update alone does not establish a successful deployment.

- [x] Local staging matches GitHub at 18acdc49e0871c31c46635e73c572cfebd75f92e before release. Main is a1af36e378a2b51d576966d96bd4d646fbc2654a.
- [x] Current owner attestation confirms main production with automatic builds off, staging-only previews, separate preview DB bound to tvc15-staging (8f5a2f3d-12c4-4af2-87a9-bf2c75c7f7a6), legacy film-diary auto builds off, both existing deployments reviewed and no unexpected hooks or automation. Deployment IDs were not supplied.
- [x] Alias root, worker and config API redirect to Access. Owner confirms owner-only coverage of alias and direct hostnames including API with no bypass. Workspace cannot inspect Cloudflare settings.
- [x] Local permissions, override scopes, framing, fallback, Guest Picks, route loading, detail and Watchlist checks. Rebuild public assets and compare bytes. No schema migration.
- [x] All 35 Node tests, seven selected browser suites and six viewport checks passed. Clean index build matched. Staged files reviewed.
- [ ] Push only HEAD to refs/heads/staging. No production script.
- [ ] Match remote SHA to successful Pages preview and record deployment ID and URL. Read effective DB binding on that deployment before authenticated writes.
- [ ] Verify Access on alias and direct host, Home and Discover entry and lazy loading, optional entrance, first and last alignment, dismissal and focus return, keyboard, touch, list, reduced motion, light and dark on mobile and desktop.
- [ ] Check catalogue posters and fallback with real delivery, alternate picker, crop and zoom, owner-only permissions and shared versus local overrides. Use cleared material only. Verify Guest Picks and article view, film links and reversible Watchlist toggle. Restore test state.
- [ ] Sample loading and scroll timing. Recheck main and compare production and film-diary deployment records with preflight. Hold Phase 4A for owner review.
