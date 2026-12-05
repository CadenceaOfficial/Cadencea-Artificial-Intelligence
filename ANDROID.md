# Cadencea Android app

This branch adds a Capacitor Android container around the existing Cadei web app. It keeps the existing Firebase project and API backend. The Android WebView CORS allowlist update was deployed to the Worker with the user's approval. The static-site build copies web assets into Capacitor's `www/` directory and does not publish GitHub Pages.

## Build a local debug APK

Requirements: Node.js 22+, Android Studio with Android SDK, and the JDK supported by the installed Android Gradle Plugin. On Linux, set `ANDROID_HOME` to the SDK location and ensure the JDK is available as `JAVA_HOME` or on `PATH`.

```sh
npm ci
npm run android:sync
cd android
./gradlew assembleDebug
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Android Studio can also open the `android/` directory. A release APK for personal sideloading must be signed with a keystore that you control; do not commit the keystore or its passwords.

## In-app Android updates

On Android, Cadei checks the latest published GitHub Release for this repository through Capacitor's native HTTPS client and compares its version with the installed app. When a newer release includes an APK named `Cadei.apk`, the app shows an update banner. Tapping **Download & install** downloads the APK into the app cache and opens Android's package installer. Android requires you to confirm installation; on some devices you may first need to allow Cadei to install apps from this source in Android settings.

To publish a future update, increment both `versionCode` and `versionName` in `android/app/build.gradle`, build an APK, and publish a GitHub Release with a matching version tag (for example `v1.2.0`) and the APK asset named exactly `Cadei.apk`. Keep the same signing key for every update so Android can install it over the existing app. The repository is public, so release APKs are public downloads. The in-app checker cannot update versions older than the first APK that contains this checker; those users must install the first update once.

## Current feature status and service requirements

- Existing file selection, camera capture input, and microphone recording remain in the web app. Capacitor's Android WebView requests camera/audio runtime permissions; the corresponding Android permissions are declared in the manifest.
- Cadei also registers as an Android Default Digital Assistant (`CadeiVoiceInteractionService`, `CadeiVoiceInteractionSessionService`, `CadeiRecognitionService`, and `AssistActivity`). When selected under Android **Settings > Apps > Default apps > Digital assistant app**, holding the power or home button opens Cadei as a translucent half-screen overlay (`https://localhost/?mode=assistant`) blended over the current screen, using the last signed-in account (or guest mode with a reminder when signed out). You can also open that Android setting from **Settings > Set as phone assistant** inside Cadei.
- Offline launch uses the existing service worker and its cached app shell. Model requests, Firebase sync, and other server features still need a network connection.
- Android Google sign-in uses the native Google account picker, not an external browser, to avoid the previous browser session-storage error. If Android Credential Manager cannot start, the app retries with the alternate Google sign-in screen. This build uses the Firebase Android config supplied for the project; `android/app/google-services.json` is ignored by Git and must stay uncommitted. A fresh clone needs its own copy of that file to build with the same Firebase setup. Web sign-in continues to use the existing popup flow.
- If Google sign-in fails, the Android app displays a cause-specific message and diagnostic code; this helps distinguish Firebase provider or OAuth setup errors from network errors.
- The Android app uses `https://localhost` as its local WebView origin. The backend allowlist in `cadence-ai-backend/wrangler.jsonc` includes that origin, and the Worker CORS update has been deployed.
- Firebase App Check uses the existing reCAPTCHA Enterprise web key. Confirm that `localhost` is accepted by that key, or configure a native App Check provider before enforcing App Check for the Android app.
- Push delivery is not enabled yet. It needs the Firebase Android app registration and `google-services.json`, an FCM plugin/native setup, user permission/token registration, and a trusted backend sender using server-side credentials. No service-account or provider secret belongs in this repository or APK.
- Scheduled/background work is not enabled. Android WorkManager can run bounded jobs, but durable sync/notification work needs a defined job and backend behavior; Android does not guarantee arbitrary continuous background execution.

Building locally does not deploy Firebase or publish GitHub Pages. Android APK distribution uses GitHub Releases.
