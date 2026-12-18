# Cookie Break 2.1.0 - Learning loop update

## What changes

- Start a fresh 10-minute session with up to 2 due expression recalls, or a
  30-minute session with up to 4. Review prompts are filtered for the meeting
  type, so an internal discussion does not get bank-specific warmups.
- Recall before revealing the expression. Speak or type, compare, then select
  Again, With help, or Recalled. Different wording is tracked separately.
- A hint or a retry after seeing feedback does not count as independent recall.
  Ratings are self-reported; recordings are not scored for pronunciation.
- Update the existing review schedule once per completed recall. Skips do not
  change it. Honest attempts still receive the existing reward, within its
  existing once-per-expression-per-day limit.
- Return to the meeting opening after warmup. Matching reviewed phrases can be
  used at an appropriate later stage, with optional self-confirmation of reuse.
- Show a conservative wording correction beside the original. Grammar and
  optional style edits are distinct. Preserve numbers and uncertainty. Save a
  proposed phrase through the existing manual editor without leaving practice.
- Retain the text of earlier attempts during a retry and in session history.
  Audio remains temporary, just as before.
- Progress includes a small mango-garden dashboard with separate practice,
  recall, delayed-recall and self-confirmed-use counts. This is a progress view,
  not a garden mini-game or a proficiency score.
- Settings displays version 2.1.0 and includes an integrated-review toggle and
  an app-update check. Updates do not force a reload during a recording.

## Apply to the existing site

1. Export a JSON backup from the app first.
2. Replace these files at exactly these paths in the existing GitHub repository:
   public/index.html
   public/sw.js
3. Commit and wait for the Netlify production deployment to be Published.
4. Finish any current exercise, close all Cookie Break tabs / Home Screen
   windows, and reopen. Do NOT clear website data.
5. Check Settings > Learning & updates > v2.1.0.
6. Start a NEW session. A resumed older session keeps its original sequence.

No new environment variables, provider permissions, or backend changes are
required for the local features. Existing ElevenLabs speech, selected voice,
transcription, consent, manual expressions, source import, reviews, rewards,
and the pixel-locked tail-only animation are retained.

## Optional contextual AI feedback

The new review screen can reuse the ALREADY INCLUDED transcript-review function.
It is optional and is NOT activated by an ElevenLabs key. It needs the existing
OPENAI_API_KEY, COOKIE_REVIEW_ACCESS (at least 16 characters), and
COOKIE_REVIEW_MODEL settings on the server, plus explicit in-app consent and the
separate review passphrase. Only the selected response and practice cue are
sent; no recording is sent by this feature. Provider usage/retention rules
apply. Do not add credentials to source files or backups.

The response is validated against exact source quotes before display. A failed,
stale, cancelled, or unconfigured request leaves the original wording intact.
The local feedback is a limited rule-based check, not comprehensive coaching.

## Learning evidence and limits

- "Recalled" means self-reported recall without a hint.
- "After a week" requires self-reported independent recall on at least 3 local
  calendar days spanning at least 7 elapsed days. This is an initial product
  threshold, not a research-established guarantee of memorization.
- "Used again" means the user confirmed use in a matching meeting exercise.
  The app does not independently judge appropriateness.
- A wording change starts a new evidence fingerprint; old attempts remain in
  history. Context/notes changes alone do not reset expression evidence.
- Missed days do not take away rewards. A later forgotten item is marked Revisit.
- Data remains local. JSON export/import includes the new records. There is no
  account sync, Dots synchronization, live adaptive conversation, acoustic
  assessment, or FSRS implementation in this update.
- Only reviewed phrases whose purpose matches a later meeting task are linked;
  not every due expression is forced into every conversation.

## Verification for this release

- 74 Node tests passed (19 new learning-core tests plus 55 regression tests).
- 19 new Chromium UI-check groups passed.
- 12 manual-expression UI regression groups passed.
- 8 tail-animation regression groups passed, including pixel-lock comparisons
  of the face/body at 320, 390, 430 and 1440 px.
- Provider responses, storage and secure-origin/media capability were mocked
  in the new in-memory browser checks. No real API credits were used.
- A separate real-origin browser storage test was BLOCKED by this environment's
  navigation policy (ERR_BLOCKED_BY_ADMINISTRATOR); it is not counted as passed.
- Physical iPhone, Safari, live provider quality, and live deployment are not
  verified here. Test on the published site after applying the update.
- Preview images show fictional test practice, not the user's actual history.
