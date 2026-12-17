# Cookie Break — meeting context update

This update starts from CookieBreak-Transcribe-Full.zip. It changes only the web UI, local meeting planner and shell-cache version. Your existing Netlify settings, ElevenLabs voice, API key and transcription endpoint are unchanged.

## Install on an existing GitHub/Netlify deployment
1. Export a backup in Cookie Break Settings if you have important saved progress.
2. Extract CookieBreak-Meeting-Context.zip. Replace `public/index.html` and `public/sw.js` in the existing GitHub repository (preserve the paths). Commit to your deployment branch. Do not delete your `netlify/functions` folder.
3. Wait until Netlify reports the deployment published. Open the same site. Close and reopen any existing Home Screen app tabs if the old offline shell persists.
4. Go to Today > Your next meeting > Edit. Choose Meeting type: Internal discussion, set Who will you meet?, objective and agenda, and save. Automatic mode infers the type from the title/audience; you can override it explicitly.
5. Start a new 10- or 30-minute session. An unfinished older session deliberately keeps its original content; use Start a new session to apply the new meeting plan.

## Changes
- New meeting types: Automatic, Internal discussion, Investment bank meeting, Investor meeting, Client or partner meeting, Other business meeting.
- Internal and non-bank sessions have their own local wording, topics, participant role, follow-ups and transitions. They use the agenda rather than assuming fundraising or using the old strategic options automatically. Valuation and capital remain selectable topics for internal meetings.
- Ordinary cues use labels such as Colleague, Banker, Investor, or Agenda. The session briefing explains once that rehearsal dialogue is written for practice. Source-linked exercises retain their source wording and label.
- The original expression library still includes its curated IB-focused expressions; deliberately opening one of these independent drills does not rewrite the original lesson into a different business context.
- The 10/30-minute durations, approved source cards, progress, mangoes, voice and automatic transcription remain in place. Dialogue remains local template-based, not a live contextual AI conversation.

## Verification
Run `node --test tests/*.test.mjs` from the full package. All 43 checks passed including existing voice/transcription checks with mocked providers and nine meeting context checks. A live Chromium file navigation was blocked by the environment; visual and device tests are pending. No deployment to your account was performed.
