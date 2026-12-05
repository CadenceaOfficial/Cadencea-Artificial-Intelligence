# Architecture

## Web app and Android app

- `index.html`, `style.css`, and `script.js` provide the shared chat interface.
- `scripts/build-web.mjs` copies the web app and Capacitor runtime into ignored `www/`; `npx cap sync android` copies that bundle into the Android project.
- The Android launcher uses `MainActivity`. `AssistActivity` loads the same local HTTPS WebView origin with `mode=assistant`; its translucent theme and assistant CSS show a bottom sheet while the phone screen remains behind it.
- `CadeiVoiceInteractionService` and `CadeiVoiceInteractionSessionService` expose the system assistant entry point. Android's settings select Cadei as default. OEMs decide which supported shortcut invokes the selected assistant.
- `CadeiAssistantPlugin` handles close, expand, and opening Android assistant settings. It only closes or expands `AssistActivity`.

## Identity and chat data

- `firebase.js` initializes Firebase Auth and Firestore. The Android WebView uses IndexedDB auth persistence; the native Google sign-in plugin supplies Android sign-in.
- On startup, `script.js` renders a new-chat greeting while Firebase restores its saved account. It blocks sending until auth restoration completes, then associates persistent chat reads and writes with the authenticated UID.
- Firestore data is under `Users/{uid}`. `firestore.rules` checks the caller UID for profile and chat operations. Guest messages are not written as account chats, and assistant mode shows a reminder when no account is signed in.

## Backend and distribution

- `cadence-ai-backend/src/index.js` is the Cloudflare Worker for AI requests, token checks, quotas, titles, and file-data validation. Its production origin list includes the Android WebView origin `https://localhost`.
- `functions/index.js` contains the Firebase Functions Gemini endpoint, with Firebase token verification and per-user quota storage.
- `android-updates.js` checks the repository's release metadata for app updates. It does not publish releases itself.
- `.github/workflows/android-release.yml` runs on `v*` tag pushes. A build job creates and verifies the signed APK, including matching its signer to the latest published `Cadei.apk`; only then can the separate publish job create a GitHub Release. It requires Actions secrets for the existing signing key and ignored Firebase Android config.
- `firebase.json` describes Firebase Hosting headers. The main public URL is GitHub Pages, so those response-header settings do not apply there; `index.html` also carries a meta CSP for supported directives.

## Test environments

- `cadence-ai-backend/wrangler.jsonc` is the deployment/development Worker config and has a remote KV binding.
- `cadence-ai-backend/wrangler.test.jsonc` is the isolated local Vitest config. It uses a demo project ID, a dummy KV namespace, and no remote bindings.
