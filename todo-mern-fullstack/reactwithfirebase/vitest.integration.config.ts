import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        include: ["tests/integration/mern/**/*.test.ts"],
        environment: "node",
        globalSetup: ["./tests/integration/mern/globalSetup.ts"],
        env: {
            VITE_BACKEND: "mern",
            VITE_MERN_API_URL: "http://localhost:4100",
        },
        fileParallelism: false,
        testTimeout: 20_000,
        hookTimeout: 120_000,
    },
});
