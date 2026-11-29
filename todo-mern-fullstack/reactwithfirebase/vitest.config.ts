/* =============================================================================
 * vitest.config.ts — Unit and component test configuration
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react() as any],
    test: {
        globals: true,
        include: ["src/**/*.test.{ts,tsx}"],
        environment: "jsdom",
        setupFiles: ["./src/tests/setup.ts"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html"],
        },
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
} as any);
