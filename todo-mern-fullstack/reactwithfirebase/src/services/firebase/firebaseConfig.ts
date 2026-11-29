/* =============================================================================
 * src/services/firebase/firebaseConfig.ts — Firebase initialization
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === "true";

const firebaseConfig = {
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || (useEmulator ? "demo-todo-app" : undefined),
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || (useEmulator ? "demo-api-key" : undefined),
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firestore = getFirestore(firebaseApp);

if (useEmulator) {
    try {
        connectAuthEmulator(firebaseAuth, "http://localhost:9099", {
            disableWarnings: true,
        });
    } catch {
        // Emulator already connected
    }

    try {
        connectFirestoreEmulator(firestore, "localhost", 8080);
    } catch {
        // Emulator already connected
    }
}
