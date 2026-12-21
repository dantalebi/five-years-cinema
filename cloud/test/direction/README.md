# TVC15 · Fellow travellers

**Phase One, local design review.** This is a sample double bill written around the owner's two stills. It has no publication record, contributor, engagement counts or member history. The new page lives entirely in the test harness. Nothing loads it on Home or in the deployed app.

## What to look for

A father and daughter nearly fill a windscreen. A figure on the sand is easy to miss. The note asks the reader to look back at the first picture. That second look is the point of pairing these films.

The opening has one image. Its caption sits below the frame, leaving faces and shadows alone. Film titles and short observations form the middle of the page. The second image shares a spread with the note. On a phone the title breaks with a small indent, the car fills the width, and the same shoreline leads directly into the prose. The existing wordmark, green and seven test-card colours carry TVC15 across both sizes.

**A useful first visit** means someone can discover a film, see the commitment in minutes and take away an observation without signing in. The proof tests that idea for one pair. It says nothing about whether people will return tomorrow. The frequency and quality of future selections matter more than an animated refresh.

## Design tokens

The working values are in `programme.css`. The selectors apply to the proof only.

| Role | Light | Dark |
| --- | --- | --- |
| Paper · `--bg` | #F8F7F2 | #141918 |
| Text · `--ink` | #171D1B | #F4F2E9 |
| Credits · `--muted` | #525D58 | #BAC4BD |
| Action and focus · `--osd` | #136040 | #8DD9AE |
| Dividing rule · `--line` | #C9CCC5 | #46504B |

| Element | Use |
| --- | --- |
| Headline | Times New Roman, Times or Liberation Serif. Regular with one italic turn. 64–117 px on wide screens, 56–90 px on phones. |
| Reading voice | Same serif at 20–26 px, line height 1.4. Keep programme notes near 38 characters per line on the wide spread. |
| Utility voice | Helvetica Neue, Helvetica or Arial. 16–18 px for the introduction and descriptions, 13–15 px for most navigation and credits. The smallest navigation uses 12 px at 365 px and below. |
| Space | A 1232 px maximum frame. Gutters of 20–88 px. Group a caption within 5 px of its frame. Allow 28–48 px within a subject and 76–140 px between subjects, accounting for control padding. |
| Images | Square corners. No tint or type overlay. The car uses a 2.28 wide crop or a 1.35 phone crop with both faces protected. Keep the shoreline intact. Open either image at its native proportions. Use uncut poster art with its film when available. |
| Controls | 44 px navigation and viewer buttons, 2 px focus outline with 3 px offset. A thin rule marks structure. Text links underline on hover. |
| Motion | Colour changes take 150 ms. Reduced motion removes transitions. Stills advance only on request. No moving backgrounds or automatic paging. |

## Voice and tone

Write for the person who has seen one film by a director and the person who has seen them all. Give both something specific to notice.

| Situation | Principle | Example |
| --- | --- | --- |
| Invitation | Begin with something the viewer can see. | “A father and daughter in a convertible. Strangers on a train.” |
| Programme note | Make one observation, then leave room for disagreement. | “Which of the two pictures feels lonelier?” |
| Discovery | Name a useful constraint. | “Films under 90 minutes” |
| Action | Say what will happen. | “View still” or “Save to watchlist” |
| Missing image | Keep the title, year and director readable. Avoid a warning for a missing decoration. | “Out of the Blue · Dennis Hopper · 1980” |
| Recoverable failure | Explain what failed and offer an action. | “The catalogue couldn’t load. Try again.” |
| Account security | Give the next step without disclosing whether an account exists. | “If the address matches an account, we’ll send a reset link.” |

Use a byline only with the contributor’s approval. Distinguish a catalogue selection from a published pick. Never imply that friends watched something or that the service knows someone’s taste without evidence. Avoid promises of streaming availability. These are writing examples, with no change to authentication or error handling.

## Local review

Run from the staging worktree with Node, Playwright and Chromium. Rebuild with `python3 cloud/build_cloud.py`. Use the owner's original PNGs in a separate art directory. The filenames for the review are `39269.png` for *Out of the Blue* and `63663.png` for *Maine-Ocean Express*. Optional PNG posters take the same number followed by `-poster.png`. The supplied archive has only stills. No third-party artwork was downloaded.

```sh
PLAYWRIGHT_BROWSERS_PATH=/workspace/.cinema-browsers node cloud/test/direction/review.cjs /workspace/phase-one/art /workspace/phase-one/final
```

The runner intercepts browser requests and serves the generated app and its real catalogue from disk. A local editorial response supplies the sample text. The harness waits for the real editorial article, decorates that one view, checks the film links and captures the app at desktop and mobile widths. The downloadable HTML keeps the two original PNGs inline, uses local fonts and connects film titles to their frames for offline use. The half-circle switches themes for this page only. Open either still, use the arrows to compare, then press Escape to return.

The catalogue identifies Hopper’s film as 1981. This proof displays the owner's 1980 date for TMDB 39269. The catalogue and application records are unchanged. Resolve the date convention and confirm image rights before publication.
