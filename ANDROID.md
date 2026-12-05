# Cadencea Android app

This branch adds a Capacitor Android container around the existing Cadei web app. It keeps the existing Firebase project and API backend. The Android WebView CORS allowlist update was deployed to the Worker with the user's approval. The static-site build copies web assets into Capacitor's `www/` directory and does not publish GitHub Pages.

## Build a local debug APK

Requirements: Node.js 22+, JDK 21, Android SDK Platform 36, and Android Build Tools 35.0.0 (the default selected by Android Gradle Plugin 8.13.0). The project uses Gradle 8.14.3. Firestore emulator tests also require JDK 21 or later. Set `ANDROID_HOME` and `ANDROID_SDK_ROOT` to the SDK location and `JAVA_HOME` to JDK 21. A fresh checkout also needs the ignored `android/app/google-services.json` for this Firebase project; do not commit it.

```sh
npm ci
yes | sdkmanager --sdk_root="$ANDROID_HOME" --licenses
sdkmanager --sdk_root="$ANDROID_HOME" --install "platform-tools" "platforms;android-36" "build-tools;35.0.0"
npm run android:apk
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Android Studio can also open the `android/` directory. A debug APK may not replace an APK signed with a different certificate. For this project, the local debug certificate matches the public v1.6.9 release certificate; this was verified by comparing both APKs. No phone install was performed.

## In-app Android updates

On Android, Cadei checks the latest published GitHub Release for this repository through Capacitor's native HTTPS client and compares its version with the installed app. When a newer release includes an APK named `Cadei.apk`, the app shows an update banner. Tapping **Download & install** downloads the APK into the app cache and opens Android's package installer. Android requires you to confirm installation; on some devices you may first need to allow Cadei to install apps from this source in Android settings.

The `.github/workflows/android-release.yml` workflow on the `android-app` branch runs when a `v*` tag is pushed. It builds a signed APK, verifies its application ID, version name/code, packaged web assets, and signature against the latest published `Cadei.apk`, then creates the GitHub Release and uploads the verified APK under the exact name `Cadei.apk`. A failed build or check prevents release creation. Do not manually create the release first. No release tag has been pushed.

Before tagging a release, increment both `versionCode` and `versionName` in `android/app/build.gradle`; the tag must match the version name (for example, version `1.8.0` uses tag `v1.8.0`). Configure these GitHub Actions secrets in the repository settings:

- `GOOGLE_SERVICES_JSON_BASE64` — base64 encoding of this project's ignored `android/app/google-services.json`.
- `CADEI_RELEASE_KEYSTORE_BASE64` — base64 encoding of the local Android debug keystore whose certificate matches the public APK.
- `CADEI_RELEASE_KEYSTORE_PASSWORD`, `CADEI_RELEASE_KEY_ALIAS`, and `CADEI_RELEASE_KEY_PASSWORD` — the existing keystore credentials.

Keep the same signing key used by the latest published APK. The local Android debug keystore is the only matching keystore found; there is no separate production release keystore. The workflow compares signer certificates and stops if they differ, so Android can continue installing updates over the existing app. Never commit the keystore, passwords, or Firebase configuration. The repository is public, so release APKs are public downloads. The checker embedded in v1.6.9 already reads the latest release API and can offer v1.7.1 when a stable release containing the exact `Cadei.apk` asset is published. It compares release tag versions, validates the APK URL and size, reports download progress, and opens Android's installer; release notes and versionCode are not used by the checker. Android validates the APK signature and the user confirms installation.

## Current feature status and service requirements

- Existing file selection, camera capture input, and microphone recording remain in the web app. Capacitor's Android WebView requests camera/audio runtime permissions; the corresponding Android permissions are declared in the manifest.
- Cadei also registers as an Android Default Digital Assistant (`CadeiVoiceInteractionService`, `CadeiVoiceInteractionSessionService`, `CadeiRecognitionService`, and `AssistActivity`). After selecting Cadei under Android **Settings > Apps > Default apps > Digital assistant app** (if the phone offers third-party assistants), the device's configured assistant gesture opens the translucent half-screen overlay (`https://localhost/?mode=assistant`). This reuses the saved Firebase account; sending waits until Firebase finishes restoring it. When no account is signed in, the panel uses guest mode and reminds the user that chats are not saved. The panel does not request screen context or appear above the lock screen. You can open the Android assistant setting from **Settings > Set as phone assistant** inside Cadei. The assistant overlay has text input; speech recognition is not implemented. Shortcut gestures and third-party assistant availability vary by phone maker and Android version, so a long press of power or home cannot be guaranteed by the app.
- Offline launch uses the existing service worker and its cached app shell. Model requests, Firebase sync, and other server features still need a network connection.
- Android Google sign-in uses the native Google account picker, not an external browser, to avoid the previous browser session-storage error. If Android Credential Manager cannot start, the app retries with the alternate Google sign-in screen. This build uses the Firebase Android config supplied for the project; `android/app/google-services.json` is ignored by Git and must stay uncommitted. A fresh clone needs its own copy of that file to build with the same Firebase setup. Web sign-in continues to use the existing popup flow.
- If Google sign-in fails, the Android app displays a cause-specific message and diagnostic code; this helps distinguish Firebase provider or OAuth setup errors from network errors.
- The Android app uses `https://localhost` as its local WebView origin. The backend allowlist in `cadence-ai-backend/wrangler.jsonc` includes that origin, and the Worker CORS update has been deployed.
- Firebase App Check uses the existing reCAPTCHA Enterprise web key. Confirm that `localhost` is accepted by that key, or configure a native App Check provider before enforcing App Check for the Android app.
- Push delivery is not enabled yet. It needs the Firebase Android app registration and `google-services.json`, an FCM plugin/native setup, user permission/token registration, and a trusted backend sender using server-side credentials. No service-account or provider secret belongs in this repository or APK.
- Scheduled/background work is not enabled. Android WorkManager can run bounded jobs, but durable sync/notification work needs a defined job and backend behavior; Android does not guarantee arbitrary continuous background execution.

Building locally does not deploy Firebase or publish GitHub Pages. Android APK distribution uses GitHub Releases.
