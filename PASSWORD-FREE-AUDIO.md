# Cookie Break 2.1.1 - password-free audio (explicit owner opt-in)

This update removes the repeated app-access password step for ElevenLabs speech
and transcription WHEN the owner explicitly enables public audio. The actual
ElevenLabs API key stays exclusively in server environment variables.

## Read before enabling

Public means public: anyone who can call this site's audio endpoints can consume
your ElevenLabs credits. The app header and same-origin checks are not a login;
a non-browser client can copy them. IP limits are useful friction, not a global
billing cap. Set a dedicated API key's credit quota BEFORE enabling this mode.
Do not put an API key or a shared password in HTML, GitHub, or a URL.

For an invite-only service, keep passphrase mode or use real user login. This
update does not make a public service private without authentication.

## Apply to the existing project

1. Export a progress backup in Cookie Break. Replace all SIX files in the update,
   preserving their paths. Do not upload only the HTML.

   public/index.html
   public/sw.js
   netlify/functions/_shared/voice-config.mjs
   netlify/functions/speech.mjs
   netlify/functions/voices.mjs
   netlify/functions/transcribe.mjs

2. In ElevenLabs, edit the API key used by Cookie Break. Keep Text to Speech and
   Speech to Text permissions and set a credit quota appropriate for your budget.
   This update cannot inspect or set your account's billing limits.

3. In Netlify > Environment variables, ADD:

   COOKIE_AUDIO_ACCESS_MODE=public

   Use Functions scope (or All scopes) and the Production context. KEEP the
   existing ELEVENLABS_API_KEY, voice and model variables. COOKIE_VOICE_ACCESS can
   remain stored for an easy rollback; it is ignored only for public audio.

4. Commit the files and redeploy AFTER saving the environment variable. Confirm
   Published, finish any active recording, close all Cookie Break tabs, and reopen
   the same site. Settings shows v2.1.1.

5. Start a practice session and press Hear the example. No voice password field
   should appear in public mode. The audio-sharing consent remains. Enable
   Auto-transcribe to send new takes for transcription, without entering a
   password. This does not automatically authorize unrelated transcript AI review.

## Access and privacy

- Default remains passphrase-protected. A missing, misspelled or blank mode does
  not open access. Removing COOKIE_VOICE_ACCESS alone will NOT enable public mode.
- A public GET to /.netlify/functions/voices?access=1 returns only accessMode and
  configured. It does not call ElevenLabs or return keys, passwords or voice IDs.
- Only authorized server voice IDs are accepted. Clients cannot choose arbitrary
  IDs or provide their own API key in request bodies.
- Public phrases are capped at 1,200 characters; the prior protected-mode cap is
  unchanged. Recordings retain the existing 4 MB size limit.
- Client/requested text is not written to logs by these functions. Provider data
  retention and billing policies still apply. Public audio does not read anyone
  else's local expressions or recordings; it also does not add cloud sync.
- Existing text and audio sending consents are separate from access authorization.
- Optional contextual AI feedback is NOT opened: COOKIE_REVIEW_ACCESS remains
  required by that separate service. Local text feedback still works normally.
- Existing 10/30-minute sessions, integrated recall, learning garden, custom
  expressions, meeting types, tail-only animation, rewards and storage IDs remain.

## Rate limits

All three functions export a Netlify rateLimit config at their existing paths:

- speech: 12 requests per 60 seconds, per IP/domain.
- transcribe: 6 requests per 60 seconds, per IP/domain.
- voices (including free mode discovery): 60 requests per 60 seconds, per IP/domain.

The existing instance-local 30-per-10-minute generation/transcription limits remain
as supplemental checks. Instance memory is not an account-wide cap. IP-based rules
may group coworkers on the same network and may be bypassed with other IPs. Netlify
also documents an enforcement delay; limits do not guarantee a hard spend ceiling.
Check deploy logs for rate-limit rule validation. This environment could not
validate actual Netlify rule enforcement; set a provider credit quota regardless.

## Roll back to private audio

Set COOKIE_AUDIO_ACCESS_MODE=passphrase (or remove it), ensure the existing
COOKIE_VOICE_ACCESS is at least 16 characters, redeploy, and reopen. Password entry
is restored automatically. Do not delete the ElevenLabs API key.

## Test results and limits

- 92 Node tests passed (including 18 new public/private audio checks).
- 19 existing learning-flow Chromium check groups passed after updating the version
  assertion to 2.1.1. These exercise recall, manual expressions, rewards and feedback.
- 8 new Chromium check groups passed: no password field in public mode, mocked
  playback, caching, opted-in transcription, fresh-session discovery, responsive
  layout and existing private-mode playback.
- Provider, storage and HTTPS capability were mocked for browser checks. Direct
  browser navigation was blocked by the environment. No real API key, provider
  account, live Netlify deployment, iPhone or Safari was tested. Your live site and
  account were not changed. No billable audio was generated here.

## Official references

ElevenLabs API key secrecy, scopes and credit quotas:
https://elevenlabs.io/docs/api-reference/authentication
Netlify code-based rate limits, timing and plan limitations:
https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
Netlify function environment scopes and redeployment:
https://docs.netlify.com/build/functions/environment-variables/
