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
- `npm run android:apk`: passed with JDK 21, AGP 8.13.0, Gradle 8.14.3, Android platform 36, and AGP-selected Build Tools 35.0.0. APK metadata reports `com.cadencea.ai`, version `1.7.1`, code `18`; `apksigner verify` passed.
- APK SHA-256: `fa2273a5b849eead3f52893f1500fc396b2c7e9bea8e7a7fc4f2772c687c917e`.
- APK contents were compared against the current Android web-assets directory: all 43 files matched exactly.
- `cd android && ./gradlew --no-daemon lint`: passed with zero errors after fixing the API 26 `setUiEnabled` guard, manifest ordering, and declaring camera/microphone hardware optional. There are 22 warnings, including the exported no-op recognition-service warning and existing resource warnings; the SDK parser and `flatDir` warnings also remain.
- `./android/gradlew --no-daemon -p android packageRelease` without release credentials: stopped at the explicit signing guard, as intended; it did not produce an unsigned release APK.
- Workflow YAML parsed successfully; all six embedded Bash steps passed `bash -n`, and every GitHub Action reference is pinned to a full commit SHA. `actionlint` was unavailable in the environment.

## Not completed

- A release-signed APK and GitHub release were not produced. The local artifact is debug-signed; the original release keystore is not present in the tracked project. GitHub Actions secrets must be configured, and the workflow must confirm the existing release signer before publishing.
- The GitHub Actions workflow has not been run on GitHub. The current release APK could not be downloaded in this environment for local signer comparison; the future workflow performs that comparison on its runner.
- No Android device is connected. Installation, release-key update behavior, and the power/home/gesture invocation were not device-tested.
- No full end-to-end backend request was sent to a model provider during the test run.
