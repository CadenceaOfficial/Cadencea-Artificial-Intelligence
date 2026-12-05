# Project status

Last reviewed: 2026-12-05

## Current work

- Android work is on the dedicated `android-app` branch. The main branch and live website were not changed.
- Android app version metadata is `1.7.1` / version code `18`; shared web assets use cache version `50`.
- Android build tools are installed in `/home/kanha/Android/Sdk`; the user's Bash profile sets `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `JAVA_HOME`, and Android tool paths.
- Required toolchain: JDK 21, Android Gradle Plugin 8.13.0, Gradle 8.14.3, Android platform 36, and Build Tools 35.0.0 (selected by AGP 8.13.0). Build Tools 36.0.0 is also installed.
- Release builds use environment-only signing credentials. No signing key or Firebase config is tracked.

## APK and release status

- `npm run android:apk` produced `android/app/build/outputs/apk/debug/app-debug.apk` from the current source. Package ID, version name/code, signature, and all 43 packaged web assets were checked.
- This is a debug-signed APK. It may not install over a copy signed by the existing GitHub release key. No GitHub Release was created and no APK was uploaded.
- The latest published GitHub release is `v1.6.9`; the source is `1.7.1` / code `18`.
- The repository had no release workflow. `.github/workflows/android-release.yml` now builds on `v*` tag pushes, verifies identity/version/assets and signing-certificate continuity with the latest published `Cadei.apk`, and creates the release only in a subsequent job after verification succeeds.
- The workflow requires repository Actions secrets for the existing release keystore and Firebase Android configuration. Until the existing signing key is available and matches the published APK, release publishing will stop.
- The published APK could not be downloaded from this environment for local signer comparison; the workflow performs that comparison on the GitHub runner before publishing.
- No Android device is connected, so installation and the default-assistant gesture were not tested on a phone.

See [ANDROID.md](ANDROID.md), [APK_RELEASE_AUDIT.md](APK_RELEASE_AUDIT.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), and [TESTING.md](TESTING.md) for details.
