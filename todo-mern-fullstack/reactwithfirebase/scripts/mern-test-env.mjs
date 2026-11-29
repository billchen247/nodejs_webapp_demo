/* Starts an isolated MERN test stack: in-memory MongoDB + the UNMODIFIED Express backend.
 *
 * - Never touches the developer's real database (mongodb-memory-server is ephemeral).
 * - JWT secret is generated per run and passed as an inline env var.
 * - Used by Vitest globalSetup (import) and by Playwright webServer (run as CLI: stays alive).
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(here, "../../backend");

export const MERN_TEST_API_PORT = Number(process.env.MERN_TEST_API_PORT ?? 4100);
export const MERN_TEST_CLIENT_ORIGIN = process.env.MERN_TEST_CLIENT_ORIGIN ?? "http://localhost:5183";
export const MERN_TEST_API_URL = `http://localhost:${MERN_TEST_API_PORT}`;

async function waitForHealth(url, child, timeoutMs = 60_000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        if (child.exitCode !== null) throw new Error(`Backend exited early with code ${child.exitCode}`);
        try {
            const res = await fetch(`${url}/health`);
            if (res.ok) return;
        } catch {
            // not up yet
        }
        await new Promise((r) => setTimeout(r, 300));
    }
    throw new Error("Timed out waiting for backend /health");
}

export async function startMernTestStack() {
    const mongo = await MongoMemoryServer.create();
    const mongoUri = `${mongo.getUri()}todo_mern_test`;

    const child = spawn(path.join(backendDir, "node_modules/.bin/tsx"), ["src/server.ts"], {
        cwd: backendDir,
        env: {
            ...process.env,
            NODE_ENV: "test",
            PORT: String(MERN_TEST_API_PORT),
            MONGODB_URI: mongoUri,
            JWT_SECRET: randomBytes(48).toString("hex"),
            CLIENT_ORIGIN: MERN_TEST_CLIENT_ORIGIN,
        },
        stdio: ["ignore", "pipe", "pipe"],
    });
    let log = "";
    child.stdout.on("data", (d) => (log += d));
    child.stderr.on("data", (d) => (log += d));

    try {
        await waitForHealth(MERN_TEST_API_URL, child);
    } catch (err) {
        child.kill("SIGTERM");
        await mongo.stop();
        throw new Error(`${err.message}\n--- backend output ---\n${log}`);
    }

    return {
        apiUrl: MERN_TEST_API_URL,
        async stop() {
            child.kill("SIGTERM");
            await new Promise((r) => (child.exitCode !== null ? r() : child.once("exit", r)));
            await mongo.stop();
        },
    };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const stack = await startMernTestStack();
    console.log(`[mern-test-env] backend ready at ${stack.apiUrl}`);
    const shutdown = async () => {
        await stack.stop();
        process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
    setInterval(() => {}, 1 << 30);
}
