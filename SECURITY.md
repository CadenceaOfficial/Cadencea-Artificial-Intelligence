# Security review

Last reviewed: 2026-12-05. This is a scoped review for the Android assistant and its shared chat flow. It is not a complete penetration test, and no production data was intentionally changed.

## Fixed in this branch

- `AssistActivity` is not exported and no longer declares public assistant/voice-command activity filters.
- Assistant mode does not request screen context or keyguard access; the Activity is not configured to wake or show over the lock screen.
- Android app backup is disabled to avoid copying local WebView authentication state into device backups.
- Backend tests now use a local dummy KV binding rather than the deployment config's remote KV binding.
- The Cloudflare Worker preflight was checked for both `https://localhost` and the public website origin; each returned only its matching allowed origin.

## Findings and residual risk

| Severity | Finding | Status |
| --- | --- | --- |
| Medium | The live GitHub Pages response returns HSTS but not `X-Frame-Options` or an HTTP CSP `frame-ancestors` directive. The page has a meta CSP, but that directive cannot be enforced from a meta tag. Embedding protection remains unresolved because this task is limited to app work and GitHub Pages does not use `firebase.json` response headers. | Open |
| Moderate, development only | `functions/` dependency audit reports five moderate ESLint-related advisories (`eslint`, `file-entry-cache`, `flat-cache`, `rimraf`, and `glob`). Fixing the chain requires an ESLint major upgrade; the deployed function runtime is not affected by these development packages. | Open |
| Informational | `firebase.js` ships Firebase web client configuration and a reCAPTCHA site key. These are public client identifiers, not private service credentials; restrict their use in the Firebase/Google consoles and enforce App Check and Firestore rules. | Review configuration |
| Informational | Default-assistant hardware shortcuts vary by device and must be enabled by the user in Android settings. No physical phone was available for invocation testing. | Device check needed |
| Low / incomplete feature | The exported `CadeiRecognitionService` has no additional bind permission. Its current implementation immediately returns `ERROR_CLIENT` and does not capture or return audio. | Android speech-recognition services are discoverable by other apps; this stub exposes no useful data but should be reviewed before speech recognition is implemented. |

## APK release controls

- The release workflow reads signing and Firebase config only from GitHub Actions secrets. Neither the keystore nor `google-services.json` is committed.
- Before publishing, the workflow verifies the APK signature and requires the signing certificate to match the latest published `Cadei.apk`. It also checks app ID, increasing version code, tag/version agreement, and packaged web assets.
- No release was created in this task. The public v1.6.9 APK was downloaded; its signing certificate matches the local v1.7.1 APK and the local Android debug keystore. The release workflow will repeat the signer comparison in CI.
- The public app uses an Android Debug signing certificate. Replacing it without a supported signing-key migration would block in-place updates. Keep the matching key private and restrict repository Actions access. Publishing is blocked until the matching key and Firebase config are entered as Actions secrets.

## Checks performed

- Firestore ownership, validation, and chat deletion rules: 4 emulator tests passed.
- Cloudflare Worker protections and request behavior: 12 local tests passed.
- Root and backend dependency audits reported no advisories. The separate Firebase Functions development dependency audit reported the moderate findings above.
- A high-confidence credential-pattern scan found no private key, GitHub token, Slack token, AWS access key, or Stripe secret pattern in tracked files or Git history. No Google service credential JSON is tracked. The scan is not a substitute for provider-side key restrictions or rotation.
- The Firestore emulator and backend test harness use demo/local data. No production migration or data reset was run.

## Limits

- No real-device assistant, sign-in, microphone, or OEM gesture test was possible.
- This review did not exhaustively fuzz every endpoint, upload parser, or third-party integration. Do not treat it as certification that the whole project is secure.
- No credential rotation or production hosting change was made.
