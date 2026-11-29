/* =============================================================================
 * playwright.config.ts — End-to-end test configuration
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

// @ts-ignore
import { defineConfig, devices } from "@playwright/test";

const isMern = process.env.E2E_TARGET === "mern";
const isFirebase = process.env.E2E_TARGET === "firebase";
const FIREBASE_WEB_URL = "http://localhost:5193";
const MERN_API_URL = "http://localhost:4100";
const MERN_WEB_URL = "http://localhost:5183";
const mernURL = process.env.E2E_BASE_URL || MERN_WEB_URL;
const firebaseURL = process.env.E2E_BASE_URL || FIREBASE_WEB_URL;

// `E2E_TARGET=mern` starts an isolated backend (in-memory Mongo + unmodified Express) and Vite wired to it.
const mernWebServers = [
    {
        command: "node scripts/mern-test-env.mjs",
        url: `${MERN_API_URL}/health`,
        reuseExistingServer: false,
        timeout: 120_000,
    },
    {
        command: "npx vite --port 5183 --strictPort",
        url: MERN_WEB_URL,
        reuseExistingServer: false,
        timeout: 120_000,
        env: {
            BROWSER: "none",
            VITE_BACKEND: "mern",
            VITE_MERN_API_URL: MERN_API_URL,
        },
    },
];

// `E2E_TARGET=firebase` starts the Auth + Firestore emulators (demo project, no real Firebase) and Vite wired to them.
const firebaseWebServers = [
    {
        command: "bash scripts/firebase-emulators-for-e2e.sh",
        url: "http://localhost:8080",
        reuseExistingServer: false,
        timeout: 180_000,
    },
    {
        command: "npx vite --port 5193 --strictPort",
        url: FIREBASE_WEB_URL,
        reuseExistingServer: false,
        timeout: 120_000,
        env: {
            BROWSER: "none",
            VITE_BACKEND: "firebase",
            VITE_USE_FIREBASE_EMULATOR: "true",
            VITE_FIREBASE_PROJECT_ID: "demo-todo-app",
            VITE_FIREBASE_API_KEY: "demo-api-key",
            VITE_FIREBASE_AUTH_DOMAIN: "localhost",
        },
    },
];

export default defineConfig({
    testDir: "./src/tests/e2e",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: "html",
    use: {
        trace: "on-first-retry",
    },
    projects: [
        {
            name: "mern",
            testDir: "./e2e/mern",
            use: { ...devices["Desktop Chrome"], baseURL: mernURL },
        },
        {
            name: "firebase",
            testDir: "./e2e/firebase",
            use: { ...devices["Desktop Chrome"], baseURL: firebaseURL },
        },
    ],
    // No E2E_TARGET (plain `npm run e2e`): start both stacks, since both projects run.
    webServer: isMern ? mernWebServers : isFirebase ? firebaseWebServers : [...mernWebServers, ...firebaseWebServers],
});
