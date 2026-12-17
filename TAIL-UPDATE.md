# Cookie Break - tail-only animation

This patch is based on CookieBreak-My-Expressions-Full.zip. It retains manual expressions, the cleaner practice flow, meeting types, ElevenLabs voice playback, automatic transcription, rewards and existing saved-data keys.

## Install on your existing project

1. Extract CookieBreak-Tail-Only.zip.
2. Replace public/index.html and public/sw.js in the GitHub repository used by your existing site. Keep the public/ folder structure and commit the changes.
3. After your new deployment is published, finish any active practice, close all Cookie Break browser tabs/Home Screen windows, then reopen the same site. This lets its service worker switch versions without interrupting a recording.
4. The small Home control now reads "Pause tail wag". Use "Resume tail wag" to re-enable it if Quiet mode was saved. System Reduce Motion is respected.

Do not clear browser website data just to get this update; that could erase local practice history. Export a backup from Settings before changing deployments.

There are no changes to provider API keys, passphrases, voice IDs, server functions, expression content, review schedules, local storage keys or transcription consent.

## What changed

- The original Cookie illustration data is unchanged.
- Home's original image has no animation, transform, scale, skew or mesh effects.
- A separately clipped copy of the original tail rotates gently around its base. An outer SVG safety clip confines all changed pixels to the tail's small left-hand area. A static foreground seam preserves the attachment to the body.
- Tapping Cookie speeds up only that tail wag. Whole-image bobbing, head/ear movement, floating hearts and reward-picture bouncing are removed.
- Listening, speaking and review illustrations remain still.
- Quiet mode and Reduce Motion hide the overlay entirely and display the original static drawing.
- The service worker shell version is tail-only-v1; it retains network-first page loading and excludes voice/transcription requests from caching.

## Verification

55 existing Node tests passed. 34 Chromium check groups passed: 8 tail-specific, 14 practice/interface and 12 manual-expression checks. The tests compare rendered pixels at 320, 390, 430 and 1440 CSS-pixel viewport widths. All detected differences are confined to the tail's safety area; the face region changes by zero pixels. Tap frames are compared as well.

All provider/backend files match the previous package byte-for-byte. Original ApprovedCookie image data also matches byte-for-byte.

Limitations: no physical iPhone or Safari test, and no live ElevenLabs calls. In-memory browser tests use synthetic storage and media capability. The separate real-localhost storage test could not run because this environment blocked navigation to localhost; it is not counted as passed. No claim is made that these changes are already deployed to your site.

CookieBreak-Tail-Preview.mp4 is captured from actual rendered app frames, not a generated animation or replacement illustration.
