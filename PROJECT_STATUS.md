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
- This is a debug-signed APK, but its signing certificate exactly matches the public `v1.6.9` APK. The application ID is unchanged and version code `18` is higher than `16`, so Android's update compatibility checks are satisfied. No phone was modified and no GitHub Release was created.
- The latest published GitHub release is `v1.6.9`; the source is `1.7.1` / code `18`.
- `.github/workflows/android-release.yml` builds on `v*` tag pushes, verifies identity/version/assets and signing-certificate continuity with the latest published `Cadei.apk`, and creates the release only in a subsequent job after verification succeeds. It is on the dedicated `android-app` branch; no release tag was pushed.
- No separate production release keystore was found. The local Android debug keystore has the exact certificate used by public `v1.6.9` and by the local `v1.7.1` APK. Preserve it for update continuity; do not generate a replacement.
- The release workflow needs five repository Actions secrets: `GOOGLE_SERVICES_JSON_BASE64`, `CADEI_RELEASE_KEYSTORE_BASE64`, `CADEI_RELEASE_KEYSTORE_PASSWORD`, `CADEI_RELEASE_KEY_ALIAS`, and `CADEI_RELEASE_KEY_PASSWORD`. All five are currently missing, so a tagged release would stop before building.
- The v1.6.9 APK was downloaded and inspected locally. Its embedded update checker reads GitHub's `/releases/latest` API, so a stable `v1.7.1` release with a `Cadei.apk` asset will be offered automatically. The checker displays download progress and opens Android's installer; the user must confirm installation.
- No Android device is connected, so installation and the default-assistant gesture were not tested on a phone.

See [ANDROID.md](ANDROID.md), [APK_RELEASE_AUDIT.md](APK_RELEASE_AUDIT.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), and [TESTING.md](TESTING.md) for details.
