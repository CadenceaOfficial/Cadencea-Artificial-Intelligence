import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

import {
    CustomProvider,
    initializeAppCheck,
    ReCaptchaEnterpriseProvider
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app-check.js";
import { getCapacitorPlugin } from "./android-capacitor.mjs";

import { 
    getAuth,
    GoogleAuthProvider,
    indexedDBLocalPersistence,
    initializeAuth
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDOHTdr-oFbWLs6nPPv-35hxuxBM4B9fxg",
  authDomain: "cadence-ai-37cdf.firebaseapp.com",
  projectId: "cadence-ai-37cdf",
  storageBucket: "cadence-ai-37cdf.firebasestorage.app",
  messagingSenderId: "1098338394667",
  appId: "1:1098338394667:web:23993db4a595de4484406e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Use native Play Integrity attestation in Capacitor. The website uses the
// reCAPTCHA key, which is restricted to the live website host and cannot verify
// the Android WebView origin (capacitor://localhost).
const isNativeCapacitor = window.Capacitor?.isNativePlatform?.() === true
  || ["android", "ios"].includes(window.Capacitor?.getPlatform?.());
let appCheck = null;
if (isNativeCapacitor) {
  try {
    const nativeAppCheck = await getCapacitorPlugin("FirebaseAppCheck");
    await nativeAppCheck.initialize({ isTokenAutoRefreshEnabled: true });
    appCheck = initializeAppCheck(app, {
      provider: new CustomProvider({
        getToken: () => nativeAppCheck.getToken({ forceRefresh: false })
      }),
      isTokenAutoRefreshEnabled: true
    });
  } catch (error) {
    console.error("Native Firebase App Check could not be initialized.", error);
  }
} else {
  appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(
      "6LcaQjYuAAAAAN_Egye8K4hwtimJPWtRJo-_HDGU"
    ),
    isTokenAutoRefreshEnabled: true
  });
}
export { appCheck };

// Export services
export const db = getFirestore(app);
export const auth = isNativeCapacitor
  ? initializeAuth(app, { persistence: indexedDBLocalPersistence })
  : getAuth(app);
export const googleProvider = new GoogleAuthProvider();
