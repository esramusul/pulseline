import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from "firebase/app-check";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAppCheck: AppCheck | null = null;
let cachedAI: AI | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return cachedApp;
}

export function initFirebaseAppCheck(): AppCheck | null {
  if (typeof window === "undefined") return null;
  if (cachedAppCheck) return cachedAppCheck;

  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  // Debug tokens must never ship in a production bundle. `process.env.NODE_ENV`
  // is replaced with a literal at build time, so in `next build` these
  // branches become dead code and the token string is stripped by the minifier.
  const isDev = process.env.NODE_ENV === "development";
  const debugToken = isDev ? process.env.NEXT_PUBLIC_APP_CHECK_DEBUG_TOKEN : undefined;
  const debugMode = isDev ? process.env.NEXT_PUBLIC_APP_CHECK_DEBUG === "true" : false;

  if (!siteKey && !debugToken) return null;

  if (debugToken) {
    (self as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
  } else if (debugMode) {
    (self as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }

  try {
    cachedAppCheck = initializeAppCheck(getFirebaseApp(), {
      provider: new ReCaptchaEnterpriseProvider(siteKey || "debug-token-placeholder"),
      isTokenAutoRefreshEnabled: true,
    });
    return cachedAppCheck;
  } catch (err) {
    console.warn("[PulseLine] App Check initialization warning:", err);
    return null;
  }
}

export function getFirebaseAI(): AI {
  if (cachedAI) return cachedAI;
  const app = getFirebaseApp();
  initFirebaseAppCheck();
  cachedAI = getAI(app, { backend: new GoogleAIBackend() });
  return cachedAI;
}
