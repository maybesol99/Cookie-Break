# Latest: optional password-free audio

Follow [PASSWORD-FREE-AUDIO.md](PASSWORD-FREE-AUDIO.md) for the v2.1.1 update. Do not delete your ElevenLabs API key. Keep the existing setup private unless you deliberately set COOKIE_AUDIO_ACCESS_MODE=public and configure a provider credit quota.

# Latest update: tail-only animation

Cookie stays still; only his tail wags. Replace `public/index.html` and `public/sw.js` from **CookieBreak-Tail-Only.zip**. See **TAIL-UPDATE.md** for verification, update instructions and limitations. Manual expressions, transcription, ElevenLabs settings and progress storage are unchanged.

---

# Latest update: My expressions

For an existing Cookie Break site, replace public/index.html and public/sw.js from CookieBreak-My-Expressions.zip. API keys, voice configuration, and transcription backend do not change. See MANUAL-EXPRESSIONS-UPDATE.md.

# Cookie Break - automatic transcription update

For the already-working ElevenLabs version of Cookie Break:

1. Export a backup of practice progress from Cookie Break Settings.
2. In ElevenLabs, go to API Keys, edit your existing Cookie Break key, and enable Speech to Text access as well as Text to Speech. Keep existing credit restrictions. If you must replace the key, update ELEVENLABS_API_KEY in Netlify and redeploy. Do not commit credentials to GitHub.
3. In your existing private GitHub repository, replace public/index.html and public/sw.js and add netlify/functions/transcribe.mjs. The separate update ZIP contains exactly these three files at their correct paths. Extract first and upload the contents, retaining directory structure. Commit to the branch Netlify deploys. For a fresh repository, the full project ZIP has all files.
4. In Netlify, wait for the deployment triggered by the commit, or trigger a new deployment. Confirm the new deploy is Published and the Functions list includes transcribe, speech and voices. No new environment variables are needed. Keep COOKIE_VOICE_ACCESS, ELEVENLABS_API_KEY and any existing voice/model overrides unchanged unless you changed the API key.
5. Reload your published site on phone or PC. If the old screen persists, finish any practice and close/reopen all Cookie Break tabs and Home Screen windows to allow the service worker to update. Do not clear local website data merely to update.
6. In the Speak step, enable Automatically transcribe my recordings; alternatively choose Transcribe my recording on Review and confirm audio-sharing consent. The consent applies to the current browser session and can be turned off. The same app passphrase protects the endpoint.
7. Record and stop. ElevenLabs Scribe v2 fills in the editable transcript. Check the transcript (especially technical terms and names) and select Check wording. Then retry or continue. Audio processing is separate from example voice playback. It preserves fillers/false starts where recognized, rather than intentionally polishing the transcript. Local wording feedback remains rule-based; it is not intonation or pronunciation assessment.

The app uses the existing provider API key on the server only. Audio is sent to ElevenLabs only when you opt in, may be retained under the provider's terms, and counts toward provider usage. Only send practice content that you are authorized to share. The app does not archive your audio; the approved/edited text may be saved locally as practice progress. The upload cap for transcription is 4 MB; keep recordings short. Manual entry and local audio playback still work if transcription fails. If a request is canceled, a provider charge may already have occurred. Per-instance rate limits are not global quotas.

This package has not been deployed or tested with real ElevenLabs credentials. 34 automated code and mocked integration checks passed. The environment blocked browser navigation, so no live browser or physical iPhone verification was possible.

Provider docs:
https://elevenlabs.io/docs/api-reference/speech-to-text/convert
https://elevenlabs.io/docs/help-center/technical/how-do-i-authorize-myself-using-an-api-key
