import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Helper to safely get env vars or fallback to hardcoded demo values
const getEnv = (key: string, fallback: string) => {
  try {
    // @ts-ignore
    const env = (import.meta as any).env;
    return env?.[key] || fallback;
  } catch {
    return fallback;
  }
};

const firebaseConfig = {
  apiKey: getEnv("VITE_FIREBASE_API_KEY", "AIzaSyAK1OAkZkvbVXM76HT9QjHgFzFG5pv1XjQ"),
  authDomain: getEnv("VITE_FIREBASE_AUTH_DOMAIN", "p-urban.firebaseapp.com"),
  projectId: getEnv("VITE_FIREBASE_PROJECT_ID", "p-urban"),
  storageBucket: getEnv("VITE_FIREBASE_STORAGE_BUCKET", "p-urban.firebasestorage.app"),
  messagingSenderId: getEnv("VITE_FIREBASE_MESSAGING_SENDER_ID", "1005712713515"),
  appId: getEnv("VITE_FIREBASE_APP_ID", "1:1005712713515:web:ebbf2dccf541fb1daa876e"),
  measurementId: "G-PCJ8N01PSN"
};

// Initialize Firebase (Modular style)
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;