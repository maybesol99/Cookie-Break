# Cookie Break — animated mascot update

This update is based on the Meeting Context edition. It preserves the approved border-collie artwork, logo, colors, typography, meeting-specific conversation templates, review data and rewards. No new network requests are made by the animation.

## Update your existing GitHub/Netlify site
1. Export a backup in Cookie Break Settings first.
2. Extract CookieBreak-Animated.zip. Upload/replace the three files at these paths: `public/index.html`, `public/sw.js`, `netlify/functions/transcribe.mjs`. The transcription function is the same one from the transcription update; including it makes this patch cumulative for users who skipped that update. Keep all other existing project files.
3. Commit to the branch Netlify deploys. Wait for the successful published deploy. If an old offline shell remains, finish your recording and close/reopen all app tabs and Home Screen windows. Do not clear local storage just to update.
4. No changes to the existing voice ID, ElevenLabs API key, site passphrase or other environment variables are required. For automatic transcription, the existing API key must also have Speech to Text permission and credits; enable automatic transcription in the Speak step and provide consent. The server endpoint uses the existing passphrase. Recordings are only submitted with consent. Text feedback still does not assess pronunciation or intonation.

## Mascot motion
- Cookie moves gently when Home appears. Tap Cookie for a small bounce and a heart.
- Cookie gives a subtle nod when a speaking exercise opens and a short listening motion during recording.
- A completed session and the end of recall reviews give Cookie a small celebratory movement. The mango reward also pops when present.
- Animations use CSS transforms on the original drawings, not a redrawn frame-by-frame character or video. Automatic animation sequences finish within five seconds, and do not shift the layout. Quiet mode and system reduced-motion settings turn them off.

## Verification
43 existing Node tests passed (including meeting-context logic and mocked speech/transcription tests). All embedded JavaScript passed syntax checks. In-memory Chromium tests at 390px width checked Home motion, tap reaction, quiet mode and reduced motion, the three-exercise flow with the transcription toggle, and completion animation. The recording-state CSS was checked via its class; a real recording and provider request were not used in these browser tests. Local HTTP browser navigation was blocked by the environment. Live deployment, physical iPhone behavior and real ElevenLabs requests remain untested.
