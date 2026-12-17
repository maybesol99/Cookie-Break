# Cookie Break - clean interface and safe motion

Release: clean-motion-20261217-v3

## Install this update

1. Replace `public/index.html` and `public/sw.js` in your existing GitHub project with the files in `CookieBreak-Clean.zip`. Keep the rest of your repository.
2. Commit the update and let your existing deployment finish publishing.
3. Close other Cookie Break tabs/Home Screen windows and reopen the published site if the old interface is still visible. The new review button says **Continue** and no longer shows a **Next in this meeting** preview.

No API key, voice ID, passphrase, environment variable, or backend function changes are needed. Do not clear browser website data: it contains local learning progress. The updated service worker uses a new app-shell cache, but does not reset user data or force an update during an active recording.

## What changed

- The warped 13-frame sprite is removed completely. The approved Cookie artwork itself is byte-identical to the previous release.
- Home uses a small rigid lift. Tapping produces a lift/tilt and a separate heart. There is no face warping, scale change, or artificial eye animation.
- Cookie stays still during listening, speaking, and review. Completion has one gentle lift. Quiet mode and the device's Reduce Motion preference are respected.
- Practice screens keep the conversation cue and the example, but remove the repeated next-topic panels, save explanations, and persistent guidance boxes.
- Delivery tips, context/source references and limitations are under **Practice help**. Provider setup is under **Voice settings**.
- Automatic-transcription consent, provider-disclosure text, playback/transcription errors, and editing controls are retained. Feedback remains based on text, not pronunciation or intonation.
- The 10- and 30-minute routes, internal-meeting context, transcription function, selected ElevenLabs voice, review scheduler, rewards and storage keys are unchanged.

## Verification

- 43 existing Node checks passed. External-service responses in these tests are mocked.
- 14 in-memory Chromium UI test groups passed, including 320, 390, 430 and 1440px layouts; rigid-motion transforms; original-image identity; quiet/reduced motion; meeting planning; typed feedback; 10-/30-minute routes; resume; and rewards.
- The browser tests use mocked storage and microphone capability. Local HTTP navigation is blocked in this environment, so the tests load the actual HTML in memory rather than exercising a live deployment.
- Real ElevenLabs requests, physical iPhone recording/playback, and live service-worker update behavior were not tested here.
- Screenshots use a fictional internal meeting and a manually entered sample response.

The patch contains only two changed app files. The full project is supplied separately for a fresh installation; existing installations should use the patch.
