# Current update: v2.1.1

See [PASSWORD-FREE-AUDIO.md](PASSWORD-FREE-AUDIO.md) first. Password-free audio is an explicit server opt-in; prior setup notes below describe private mode. API credentials remain server-side.

# Latest update: tail-only animation

Cookie stays still; only his tail wags. Replace `public/index.html` and `public/sw.js` from **CookieBreak-Tail-Only.zip**. See **TAIL-UPDATE.md** for verification, update instructions and limitations. Manual expressions, transcription, ElevenLabs settings and progress storage are unchanged.

---

# Personal expressions update

See **MANUAL-EXPRESSIONS-UPDATE.md** for the new library/editor, installation, and testing limits.

# Latest release: clean interface and safe motion

See `CLEAN-UPDATE.md` for this update and current testing limits. Existing deployments only need the two files in `CookieBreak-Clean.zip`. The voice and transcription backend is unchanged.

---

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

---

# Original voice setup reference

# Cookie Break: your selected ElevenLabs voice

The default voice ID is already configured as `nia4v8gpciXL8QXq9Q3K`.
This is the Cookie Break website plus its server functions. No API key,
voice recording, or paid account is included. Nothing has been deployed.

## What changes

- The example-audio provider defaults to ElevenLabs on new and existing installs
  the first time this version runs. Practice history, mangoes and source material
  are not intentionally changed. Export a backup before deploying.
- Your voice ID is built into the server registry. That voice is selected for every
  authorized device; Safari and Chrome do not need to install it.
- Users can still explicitly choose device speech or a saved recording.
- Cloud playback does not silently fall back to a robotic device voice on errors.
- A configuration fingerprint separates cached audio when the site voice or model
  changes. The client checks that configuration when playing, at most once per
  minute per open page. Reload the app for an immediate check.
- API credentials stay on the server. The site passphrase is different from the
  ElevenLabs key. Each browser session needs the passphrase and text-send consent.
- Optional transcript review remains separate and inactive without its own setup.

This does NOT synchronize progress or recordings between devices. It provides
one server-configured voice; examples are cached separately on each device.
No natural-voice generation, hosting, or physical iPhone test has been performed.

## 1. Your voice is selected; authorize speech generation

You have selected voice `nia4v8gpciXL8QXq9Q3K`. You do not need to choose it
again or install a voice pack. The ID identifies the speaker, but it does not
grant API access. We have not verified this voice's availability, name, model
compatibility, or sound quality. Check that your account can access this voice. Voice Library voices currently require a paid tier for API use.
Create an API key for this app with Text to Speech and Speech to Text permissions and a credit limit.
Do not share the key in chat or commit it to Git. Creating the key does not deploy
or activate this app.

Official references:
https://elevenlabs.io/docs/help-center/technical/how-do-i-find-the-voice-id-of-my-voices-via-the-website-and-api
https://elevenlabs.io/docs/api-reference/authentication
https://elevenlabs.io/docs/eleven-creative/voices/voice-library/
https://elevenlabs.io/docs/overview/models/

## 2. Put the extracted project in a private GitHub repository

Upload the CONTENTS of this folder, not the ZIP as a single file. netlify.toml,
public/, and netlify/ must be at the repository root. Confirm .gitignore and the
secret-free .env.example are included; there is no real .env file in this package.
Never upload an .env containing your secrets.

In your existing Netlify project, link the repository from:
Project configuration > Developer settings > Continuous deployment > Repository
Use the same existing Netlify site and address where possible. Creating a new
address does not transfer local browser progress. Use backups for transfers.

Build command: leave empty. Publish directory: public.
Functions directory: netlify/functions (already set in netlify.toml).
The functions need a Git-backed or Netlify CLI/API deployment. Do not treat this
source ZIP as the earlier static-only drag-and-drop upload ZIP.

https://docs.netlify.com/build/git-workflows/repo-permissions-linking/
https://docs.netlify.com/build/functions/get-started/

## 3. Configure Netlify environment variables

Set these in the project environment settings for the production context.
Ensure the variables are available to Functions; All scopes is fine when scope
selection is not available. Values are not put in client HTML.

ELEVENLABS_API_KEY: your secret provider key
ELEVENLABS_VOICE_ID: optional; defaults to nia4v8gpciXL8QXq9Q3K
If this variable already exists with a different value, update it to the ID
above or remove it. An existing COOKIE_VOICES_JSON also overrides the default;
remove or update it to use the selected voice.
ELEVENLABS_MODEL_ID: eleven_v4 (or an allowed model available to your account)
COOKIE_VOICE_ACCESS: a unique random private site passphrase, at least 16 chars

Use a long randomly generated passphrase (for example, 32 characters). Do not use
an example password from a guide. Share it only with people allowed to spend the
site's speech quota. Do not enter the ElevenLabs key into the app's passphrase box.

The adapter supports eleven_v4, eleven_v3, and eleven_multilingual_v2. Choose a
voice/model pairing you have auditioned. An API voice can differ from its web
preview when model or settings differ. The adapter uses stability 0.5 and
similarity_boost 0.75; test the result before treating it as a teaching reference.

Redeploy after setting or changing the variables.
https://docs.netlify.com/build/functions/environment-variables/

## 4. Use the app on phone or PC

Open the same hosted HTTPS address. Start a practice session, select Change voice
or Voice setup & more options, and keep Example audio set to ElevenLabs - site
default. Enter COOKIE_VOICE_ACCESS (not your provider key), then tap Use for this
browser session. Tap Load configured voices if desired, then Hear the example.
Consent before transmitting phrase text remains required. An error is displayed
instead of an undisclosed device-voice fallback. New generations need a network.
No Apple Developer account or downloadable voice pack is needed.

On each device the default voice comes from the same backend. Authorization and
optional local playback preferences remain local; this is not account sync.
When changing the site default later, update ELEVENLABS_VOICE_ID, redeploy, and
reload the app. Changed server configuration has a new audio-cache identity.

## Troubleshooting

404 or 'server connection missing': check the deployment includes speech and
voices Functions, not just public/index.html. Do not add an arbitrary endpoint.
401: the app's site passphrase does not match COOKIE_VOICE_ACCESS.
503: missing/invalid server variables or an unsupported model.
502: check the provider key permission, credits, voice/API access and model.
429: wait or replay an existing example; inspect provider quota.
No sound on iPhone: start playback with a tap and check device output/volume.
An old interface: finish recording and close/reopen all app tabs so the new
service worker can activate; do not delete local data to force an update.

## Privacy and spending limits

Only the requested phrase and configured voice/delivery options are sent for
speech generation. This speech endpoint does not accept learner audio, complete
meeting files, or arbitrary provider voice IDs. That is not a promise of zero
provider retention. Do not transmit confidential text without authorization.
No transcript or speech text is intentionally logged by these functions. The new transcribe function separately accepts authorized practice audio and sends it to ElevenLabs under the provider's terms.
A private repository does NOT make your hosted site private. Secure site access.
The shared passphrase is for a small private prototype, not a multi-user product.
The in-memory rate limiter is per server instance, not a global spending cap.
Set ElevenLabs key-level credit limits; use proper user authentication and durable
quotas before a public rollout. Hosting and speech may have charges.

## Local code checks

Node.js 22+:
    node --test tests/*.test.mjs

Tests use mocked provider responses. They do not prove voice quality, provider
account eligibility, a live Netlify deployment, or physical iPhone playback.


## What was verified in this revision

Automated tests check that the selected ID is used when no override is present,
that server overrides still work, and that the speech request uses this ID with
a server-only API credential. Provider responses are mocked. No real speech was
generated and nothing was deployed. Original account/setup instructions are
included for convenience; a static HTML upload does not deploy these functions.

## Animated mascot update
See [MOTION-UPDATE.md](MOTION-UPDATE.md) for the cumulative patch, animation details and validation limits.
