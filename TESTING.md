# Testing

Last reviewed: 2026-12-05

## Passed

- `npm run test:android`: 7/7 tests passed, including assistant bootstrap/manifest checks, shared web startup, account-state send gating, and native update/sign-in adapters.
- `npm --prefix cadence-ai-backend test -- --run`: 12/12 tests passed using `wrangler.test.jsonc` and local bindings.
- `npm run test:rules`: 4/4 Firestore rules tests passed in the local emulator on Java 21. Expected permission-denied log entries are assertions that unauthorized writes are rejected.
- `npm --prefix functions run lint`: passed.
- `node --check` passed for the changed web scripts, Capacitor adapter, Cloudflare Worker, and Firebase Function.
- `npm audit --json` at the root and for `cadence-ai-backend`: zero vulnerabilities. `functions/` has five moderate development-tool advisories; see `SECURITY.md`.
- Responsive browser preview covered 320x568, 375x812, 430x932, 768x1024, 1024x1366, 1366x768, 1440x900, and 1920x1080. The assistant panel stayed within the viewport, with no horizontal overflow; the smallest mobile layout was visually inspected.

## Not completed

- `npm run android:apk` synchronized the web assets and reached Gradle, then stopped because the Android SDK is absent (`SDK location not found`). No APK was produced by this run. An older ignored APK artifact is present, but predates these changes and is not verified for this version.
- No Android device is connected. Installation, signing with a personal release key, and the power/home/gesture invocation need a device/build environment with the Android SDK.
- No full end-to-end backend request was sent to a model provider during the test run.
