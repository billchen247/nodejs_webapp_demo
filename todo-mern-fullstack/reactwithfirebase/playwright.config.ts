/* =============================================================================
 * playwright.config.ts — End-to-end test configuration
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

// @ts-ignore
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://localhost:5173";

export default defineConfig({
    testDir: "./src/tests/e2e",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: "html",
    use: {
        baseURL,
        trace: "on-first-retry",
    },
    projects: [
        {
            name: "mern",
            use: { ...devices["Desktop Chrome"] },
        },
        {
            name: "firebase",
            use: { ...devices["Desktop Firefox"] },
        },
    ],
    webServer: {
        command: "npm run dev",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
    },
});
