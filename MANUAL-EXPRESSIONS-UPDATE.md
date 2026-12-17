# Cookie Break: personal expressions

## Install on your existing site

Export a backup in Settings first. Extract CookieBreak-My-Expressions.zip and replace these two files in the existing GitHub repository, keeping the folder structure:

- public/index.html
- public/sw.js

Commit the update and let the connected deployment publish it. No Netlify environment-variable changes or server-function replacements are needed. If an older screen remains, finish or save the current practice session, close the site's other tabs/Home Screen instance, and reopen the website. The service worker deliberately does not replace an active session.

## Use

Open Expressions > Add expression. The phrase is required; a situation/context is optional. More details contains an optional short title, purpose, and meaning/notes. Leave Add to my reviews checked to start spaced review immediately, or uncheck it to keep the phrase in your library only.

My expressions filters to personally entered phrases. Open an entry to edit, delete, toggle reviews, or start Listen & Speak. Your current voice configuration and transcription opt-in apply to these exercises as well. Personal wording is not automatically corrected or certified. Playback/transcription still use the existing permissions and service setup.

Reviews show your context before revealing the phrase. If no context is supplied, the prompt uses the optional title or purpose. Adding entries does not award mangoes. Actual review/speaking attempts follow the existing reward rules.

A case/spacing/trailing-punctuation duplicate links to the existing expression instead of creating another entry. Notes/context edits keep the current review schedule. A changed phrase starts a fresh schedule while keeping historical attempts. Removing an entry deletes its review queue/history records but retains recorded practice sessions and the independent reward ledger. A paused session referencing a deleted entry is removed; previously saved session answers remain.

All personal content stays in this browser's local storage and is included in JSON backups. There is no cross-device synchronization. Personal wording is not put in widget previews. The app can hold up to 300 personal entries, subject to browser storage capacity. If storage is full, saving shows an error and keeps the editor open.

## Verification

- 55 code tests passed (43 existing + 12 personal-expression tests).
- 14 existing Chromium check groups passed.
- 12 new Chromium check groups passed, covering entry/edit/delete, reload with stored state, recall, duplicates, speaking, literal-markup safety, unsaved changes, and 320/390/430/1440px layouts.
- In-memory browser checks use simulated local/session storage and blocked network. Service tests use mocked provider responses.
- A separate real-origin storage/export/import test was attempted, but this environment blocks localhost navigation with ERR_BLOCKED_BY_ADMINISTRATOR. That suite is included for running locally and is not counted as passing.
- No live ElevenLabs requests, physical iPhone, real microphone, or Safari testing performed.
- Cookie artwork and all Netlify function files are unchanged from CookieBreak-Clean-Full.zip.
