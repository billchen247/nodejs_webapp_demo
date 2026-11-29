import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        include: ["tests/integration/firebase/**/*.test.ts"],
        environment: "node",
        env: {
            VITE_BACKEND: "firebase",
            VITE_USE_FIREBASE_EMULATOR: "true",
            VITE_FIREBASE_PROJECT_ID: "demo-todo-app",
            VITE_FIREBASE_API_KEY: "demo-api-key",
        },
        fileParallelism: false,
        testTimeout: 20_000,
        hookTimeout: 60_000,
    },
});
