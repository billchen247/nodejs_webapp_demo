/* =============================================================================
 * src/vite-env.d.ts — Vite environment variable types
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

interface ImportMetaEnv {
    readonly VITE_BACKEND: "mern" | "firebase";
    readonly VITE_MERN_API_URL: string;
    readonly VITE_USE_FIREBASE_EMULATOR: string;
    readonly VITE_FIREBASE_PROJECT_ID: string;
    readonly VITE_FIREBASE_API_KEY: string;
    readonly VITE_FIREBASE_AUTH_DOMAIN: string;
    readonly VITE_FIREBASE_DATABASE_URL: string;
    readonly VITE_FIREBASE_STORAGE_BUCKET: string;
    readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string;
    readonly VITE_FIREBASE_APP_ID: string;
    readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

declare module "*.css" {
    const content: string;
    export default content;
}
