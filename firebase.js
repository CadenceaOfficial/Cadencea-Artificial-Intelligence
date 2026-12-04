import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

import {
    initializeAppCheck,
    ReCaptchaEnterpriseProvider
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app-check.js";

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

// Start App Check before accessing Firebase services so every request carries
// an attestation token. This site key is public and restricted to production hosts.
export const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(
      "6LcaQjYuAAAAAN_Egye8K4hwtimJPWtRJo-_HDGU",
  ),
  isTokenAutoRefreshEnabled: true,
});

// Export services
export const db = getFirestore(app);
const isNativeCapacitor = window.Capacitor?.isNativePlatform?.() === true;
export const auth = isNativeCapacitor
  ? initializeAuth(app, { persistence: indexedDBLocalPersistence })
  : getAuth(app);
export const googleProvider = new GoogleAuthProvider();
