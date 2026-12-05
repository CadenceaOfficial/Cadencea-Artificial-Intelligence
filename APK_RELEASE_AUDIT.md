# Android APK build and release audit

Reviewed: 2026-12-05

## Prioritized findings

| Priority | Finding | Evidence / consequence | Action |
| --- | --- | --- | --- |
| P0 | Android SDK components were missing from the build environment. | The project requires Android platform 36. AGP 8.13.0 selected Build Tools 35.0.0 during the successful build. | Installed command-line tools, platform-tools, Android 36, and Build Tools 35.0.0 under `/home/kanha/Android/Sdk`; also installed 36.0.0. Accepted SDK package licenses. |
| P0 | No GitHub Actions workflow exists for Android releases. | `.github/workflows/` was absent. | Add a tag-triggered release workflow that builds, verifies, and only then publishes `Cadei.apk`. |
| P0 | Release signing material is not in the repository. | No signing key is present in the tracked project; secrets and keys are ignored. Android will reject an update signed with a different certificate. | Require Actions secrets and compare the candidate APK certificate to the latest published APK before publishing. |
| P1 | The source version is ahead of the public release. | Gradle declares version `1.7.1` / code `18`; GitHub's latest release is `v1.6.9`. | Verify the built APK metadata against its source and the prior release before a future tag can publish. |
| P1 | GitHub's previous APK could not be downloaded from this environment for a local certificate comparison. | The release API responded, but the redirected asset connection timed out. | Make certificate continuity a mandatory check inside the GitHub-hosted release job; failure blocks release creation. |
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

This is a build/release pipeline audit, not a complete application security assessment. No release was created, no production data was touched, and no signing secret was generated or uploaded. A local debug APK is not interchangeable with the existing release-signed app. Until the existing release signing key is available to GitHub Actions, release publishing must remain blocked.
