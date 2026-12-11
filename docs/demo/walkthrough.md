# Demo runbook

Prepared 11 December 2026 for the 12 December demonstration. This is a rehearsal
script and release checklist, not evidence that a video or submission is complete.

## The story in one sentence

DeformGuard turns historical regional satellite evidence into a private,
traceable investigation with a question and a next action.

## Account-enabled release update

When feature 013 is deployed, the pilot requires registration and login. Use
the user icon → **My reports** to reopen investigations. `demo:check` defaults to
signed-out access checks; `--authenticated` separately verifies the reviewed
histories. Complete the feature's migration and email-delivery checks before
inviting new users. See [feature 013](../features/013-pilot-accounts.md).

An optional research stop at `/dashboard/recent` shows the 8–20 November 2026
coherence result. Say: “We processed our first recent radar pair. This is a
research preview; we have not yet validated a 2025–2026 displacement series.”
Do not replace the historical archive's 2024 end date with the trial date.

## Before recording

1. Investigation PR #8 is merged as `2804299` and its production build is READY.
   Confirm the same intended release before recording. A successful preview is
   not a production release. The public demo address is
   `https://deformguard.vercel.app/dashboard`.
2. With Node 24, run `npm run check`, `npm run build`, and
   `npm run demo:check -- --url https://deformguard.vercel.app`.
   A failed Cases page means the live site may still have the older release.
   Do not announce a full pass from health alone.
3. Sign in before recording, away from screen capture. Confirm the production
   account can create and reopen a case. Confirmation/recovery redirect URLs
   need the deployed origin; see [feature 009](../features/009-investigation-workflow.md).
4. Open the dashboard, use Latest date and Trailing year. Select Cell 05.
   Wait for all nine histories. Use the same theme throughout the recording.
5. Download a CSV and briefing, open both, and check print preview. Keep these
   files available locally as an explicitly labelled backup. Never replace a
   failed live data request with an unlabeled screenshot or invented values.
6. Hide personal account details and unrelated windows in the recording. Keep
   case text suitable for showing publicly; saved cases themselves remain private.
   Rehearse once with a timer. The targets below have not been audience-tested.

## Three-minute application walkthrough

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:25 | Archive heading, dates, native coverage | “This is historical regional evidence around Umka, Serbia. The archive ends on 27 February 2024. The nine cells are approximately one kilometre across; they are not road sections.” |
| 0:25–0:55 | Shared trailing-year table, select Cell 05 | “The same period lets us compare signed line-of-sight trends. Cell order is geographic, not a safety ranking. Cell 05 has 31 finite values in this window.” |
| 0:55–1:25 | Chart, Table, quality and source | “This exploratory estimate is minus 16.11 millimetres per year along the satellite's line of sight. Negative means away from the satellite. It is not vertical motion or a failure probability. We preserve the dates, gaps, source and processing assumptions.” |
| 1:25–1:45 | Change period to trailing two years, then return to one year | “When the coverage rule fails, we withhold the trend. Here the longer window contains a 96-day unobserved interval. That does not mean stable ground.” |
| 1:45–2:20 | Create investigation; title “Umka demo · regional review” | “I save a question and next action together with a copy of the original evidence. The next step is independent local measurement and engineering review before attributing motion to any road.” |
| 2:20–2:45 | Open case, Needs review, save, return through My reports | “This case is private to the analyst. Its question and status can change; the captured measurements cannot. Reopening retains the same evidence.” |
| 2:45–3:00 | Case briefing control and previously checked export | “The briefing carries the saved revision, question, action and source into a review conversation. Our next milestone is validating this workflow with engineers and acquiring finer local observations.” |

Use this question: “Does this regional LOS pattern warrant independent local
measurement?” Use this next action: “Obtain independent local measurements and
engineering review before attributing motion to any road.” Do not call the
status change an inspection being performed.

## Recording and fallback

Record the actual application interaction with narration. A recording file has
not been produced by this preparation step. Before submission, play the whole
recording, check audio and legibility, verify its sharing permissions, and add
its real location to the submission checklist. Keep a local copy for Demo Day.

If the network fails, say “This is our recorded walkthrough of the same release.”
If no recording is ready, use the saved briefing and CSV, explicitly identified
as exports, and explain which live steps are unavailable. If basemap tiles fail
but data load, use the cell selector and table; the map background is context.
Never retry repeatedly on stage: make one recovery attempt, then use the backup.

## Submission checklist

| Deliverable | Current material | Remaining action |
| --- | --- | --- |
| Dynamic web app | Archive and cases deployed at `2804299`; local signed-in acceptance passed | Rehearse the public production workflow |
| Repository and setup | Root README, migrations, reviewed data, feature records | Confirm reviewer access and pin final commit |
| Short demo video | Timed script above | Record, review audio/video and save/share the actual file |
| SWOT and PESTEL feeding BMC | [Business model](business-model.md) | Team review of assumptions |
| Five-minute pitch | [Speaker script and six-slide outline](pitch.md) | Assemble presentation and rehearse spoken timing |
| Verification report | [Release feature](../features/010-demo-release.md), feature 009 | Add final production check result |
| Submission | No submission performed | Confirm organizer cutoff/channel and submit actual links |

Do not submit a protected preview as the public website. Do not mark the pitch
deck, recording, or organizer submission complete because their scripts exist.
