# Your Cookie Break voice is selected

Voice ID: `nia4v8gpciXL8QXq9Q3K`

This selects the voice; it does not supply an ElevenLabs account or API key.
No voice pack or iPhone voice installation is required for this server version.

## Already using the previous server-enabled package?

Set `ELEVENLABS_VOICE_ID` to the ID above in your server environment settings.
If `COOKIE_VOICES_JSON` is set, it takes priority: remove it or update its voice.
Redeploy and reopen the app. Existing credentials and the app passphrase can
remain unchanged. No need to replace the interface just to change a voice.

## Have not connected ElevenLabs yet?

This package contains the app and server functions with the ID preselected.
Deploy the project using the Git/function workflow in README.md, not just its
HTML. Configure these two private server variables:

- `ELEVENLABS_API_KEY`: a key from your own ElevenLabs account with Text to
  Speech access. Never put this in HTML, chat, or a public repository.
- `COOKIE_VOICE_ACCESS`: a separate random app passphrase of at least 16
  characters (32 recommended), protecting the speech endpoint.

The voice ID and model have defaults in code, so they are not additional
required settings. Model availability and voice access must be checked with
your account. The optional model override is explained in README.md.

Open the hosted app, start a lesson, and choose ElevenLabs - site default.
Enter the app passphrase (NOT the provider API key) and consent to sending
the phrase for generation. The requested text goes to ElevenLabs; generation
uses your account allowance. Your recordings are not sent by this endpoint.

The selected ID is configured, not activated or auditioned. Tests use mocked
responses. No credentials, real audio, hosting, or account access are included.
