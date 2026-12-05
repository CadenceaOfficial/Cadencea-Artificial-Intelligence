# Project status

Last reviewed: 2026-12-05

## Current work

- Working branch: `android-app`, based on `origin/main` at `06d18a8`; assistant changes are pushed at `effd9c8`.
- Android default-assistant entry point and half-screen chat are in this branch. The user must choose Cadei in Android's Digital assistant setting; the phone maker controls whether a power, home, or gesture shortcut invokes it.
- The assistant shares the app's Firebase sign-in. Messages wait for Firebase to restore the session; a signed-in user's messages use that user's Firestore chat space. With no account, the panel says Guest mode and warns that chats are not saved.
- Android version metadata is `1.7.1` / version code `18`; shared web assets use cache version `50`.
- The WebView assistant does not read screen contents or appear over the lock screen. Assistant input is text; speech recognition is not implemented.

## Release state

- The branch is pushed, but no APK was produced or verified for these changes. An older ignored APK artifact exists in the build output directory and predates this work; it must not be treated as this version.
- No change has been deployed to the live website or `main`.
- Gradle sync completed, but `assembleDebug` stopped because no Android SDK is installed. Android SDK setup also requires an explicit license acceptance; see `ANDROID.md` for the build command after setup.
- No Android device is connected, so the system assistant gesture was not tested on a phone.

See [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), and [TESTING.md](TESTING.md) for current details and limits.
