// Centralized, safe Firebase client configuration for P-Urban (browser only).
// Values come from Vite env vars (VITE_*). Hardcoded fallbacks exist ONLY for local development convenience
// and should be overridden via .env (copy from .env.example).
//
// SECURITY NOTES:
// - Firebase Web config keys (apiKey, etc.) are not secret by design; they identify the project for the client SDK.
// - Still: manage them via environment for consistency, rotation, and to avoid surprises across environments.
// - Never put real privileged secrets here.

const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyAK1OAkZkvbVXM76HT9QjHgFzFG5pv1XjQ",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "p-urban.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "p-urban",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "p-urban.appspot.com",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1005712713515",
  appId: env.VITE_FIREBASE_APP_ID || "1:1005712713515:web:ebbf2dccf541fb1daa876e",
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || "G-PCJ8N01PSN",
};

export const recaptchaSiteKey = env.VITE_RECAPTCHA_SITE_KEY || "";

if (import.meta.env && import.meta.env.DEV && !env.VITE_FIREBASE_API_KEY) {
  console.warn(
    "[P-Urban] Using fallback Firebase client config. Create a .env file from .env.example for proper configuration."
  );
}

export default firebaseConfig;
