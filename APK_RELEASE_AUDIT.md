# Android APK build and release audit

Reviewed: 2026-12-05

## Prioritized findings

| Priority | Finding | Evidence / consequence | Action |
| --- | --- | --- | --- |
| P0 | Android SDK components were missing from the build environment. | The project requires Android platform 36. AGP 8.13.0 selected Build Tools 35.0.0 during the successful build. | Installed command-line tools, platform-tools, Android 36, and Build Tools 35.0.0 under `/home/kanha/Android/Sdk`; also installed 36.0.0. Accepted SDK package licenses. |
| P0 | GitHub release publishing is blocked by missing private configuration. | The workflow requires five Actions secrets, and all five are currently missing. | Add the secrets through repository Settings > Secrets and variables > Actions; do not push a release tag until then. |
| P0 | No separate production release keystore was found. | The local Android debug keystore has the exact signing certificate used by public `v1.6.9` and the local `v1.7.1` APK. All five signing/Firebase Actions secrets are missing. | Preserve the matching key and enter it only through repository Actions secrets. Do not generate a replacement key. |
| Moderate | The existing public app uses an Android Debug signing certificate. | Certificate subject is `Android Debug`. This is weaker release-key hygiene, but replacing it now would prevent ordinary in-place updates. | Keep access restricted and retain the key until a deliberate migration plan is approved. |
| P1 | The source version is ahead of the public release. | Gradle declares version `1.7.1` / code `18`; GitHub's latest release is `v1.6.9`. | Verify the built APK metadata against its source and the prior release before a future tag can publish. |
| P1 | The GitHub-hosted release workflow has not run. | The required Actions secrets are missing; no release has been built or published by CI. | Keep release publishing blocked until secrets are entered and the workflow succeeds. |
| P2 | SDK setup needs to survive new shells. | The SDK and JDK were absent from the user's shell configuration. | Set user-level `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `JAVA_HOME`, and `PATH`; add ignored Gradle `local.properties`. |

## Verified project requirements

- Android Gradle Plugin: 8.13.0 (`android/build.gradle`)
- Gradle wrapper: 8.14.3 (`android/gradle/wrapper/gradle-wrapper.properties`)
- JDK: 21
- Android platform / compile SDK / target SDK: 36
- Android Build Tools used by this AGP build: 35.0.0 (AGP-selected default; 36.0.0 is also installed)
- App ID: `com.cadencea.ai`
- Current app version: `1.7.1` / version code `18`
- Firebase's local `google-services.json` exists and is ignored by Git. Its contents were not printed or committed.

## Scope and limits

This is a build/release pipeline audit, not a complete application security assessment. The public `v1.6.9` APK was downloaded and its certificate compared with the local `v1.7.1` APK. App ID, signer certificate, and increasing version code are compatible for an in-place Android update. No phone was modified, no release was created, and no signing secret was generated or uploaded. GitHub publishing remains blocked until the five required Actions secrets are configured.
