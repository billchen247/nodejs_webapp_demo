// @ts-expect-error plain .mjs helper without types
import { startMernTestStack } from "../../../scripts/mern-test-env.mjs";

let stack: { stop(): Promise<void> } | undefined;

export async function setup() {
    stack = await startMernTestStack();
}

export async function teardown() {
    await stack?.stop();
}
