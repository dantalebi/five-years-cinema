# TVC15 · Personal discovery and release

The site stays on Cloudflare Pages and D1. The catalogue and its stable Discover links remain independent of members’ diaries.

## Phase 4 · Personal discovery

- **Four in Focus** pairs four films with short programme notes. Each programme opens from Discover and has a permanent link. The add button skips titles already watched or scheduled. It appends to a personal list or adds films to the current week.
- **World cinema** follows the year selected in Diary → Stats. Co-productions count once in each credited country. Historical countries retain their own names in the index. Small territories and former countries may only appear in the list.
- **Tonight** starts with watchlists. Solo viewers can opt into local recommendations. Groups can pass a single phone around for a vote on up to three films. Leaving the page or changing the shortlist can clear the vote. Participants have no shared online ballot.
- **Comparing notes** shows how far apart two viewers’ ratings are and how often they agree within half a star.
- **Private notes** sync with the account. Only the separate review can appear on a published profile. The owner’s backup includes private notes in plain text.

## Phase 5 · Release checks

1. Run the Node and browser suites against local test accounts. Check edits from a second device, imports, date boundaries, missing posters, visibility and recovery after going offline.
2. Rebuild with an empty output directory and compare the files to the committed site. Test a fresh browser and an upgrade from the previous service worker on the same local origin. Compare portrait and desktop layouts in both colour schemes.
3. Push the tested revision to main, keeping the previous revision available for rollback. Confirm the main SHA and compare the service worker at the live URL with the build. Track deployment confirmation separately from the push.
4. Ask members which recommendations they picked and how the short programmes fit their plans. Review coverage and director variety alongside that feedback. The current app collects no acceptance telemetry.
