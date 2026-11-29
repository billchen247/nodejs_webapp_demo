import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
    assertFails,
    assertSucceeds,
    initializeTestEnvironment,
    type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, getDocs, collection, setDoc, setLogLevel, updateDoc } from "firebase/firestore";

setLogLevel("silent");

const NOW = "2026-01-01T00:00:00.000Z";
const todo = (over: Record<string, unknown> = {}) => ({
    title: "Write tests",
    completed: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...over,
});
const project = (over: Record<string, unknown> = {}) => ({
    name: "Course project",
    description: "desc",
    createdAt: NOW,
    updatedAt: NOW,
    ...over,
});

let env: RulesTestEnvironment;

beforeAll(async () => {
    env = await initializeTestEnvironment({
        projectId: "demo-rules-test",
        firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "localhost", port: 8080 },
    });
});
afterAll(async () => env?.cleanup());
beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        await setDoc(doc(db, "users/alice/todos/t1"), todo());
        await setDoc(doc(db, "users/alice/projects/p1"), project());
    });
});

describe("unauthenticated access", () => {
    it("cannot read, list, create, update or delete", async () => {
        const db = env.unauthenticatedContext().firestore();
        await assertFails(getDoc(doc(db, "users/alice/todos/t1")));
        await assertFails(getDocs(collection(db, "users/alice/todos")));
        await assertFails(setDoc(doc(db, "users/alice/todos/new"), todo()));
        await assertFails(updateDoc(doc(db, "users/alice/todos/t1"), { title: "x" }));
        await assertFails(deleteDoc(doc(db, "users/alice/todos/t1")));
        await assertFails(getDoc(doc(db, "users/alice/projects/p1")));
    });
});

describe("owner access", () => {
    it("can read and list own todos and projects", async () => {
        const db = env.authenticatedContext("alice").firestore();
        await assertSucceeds(getDoc(doc(db, "users/alice/todos/t1")));
        await assertSucceeds(getDocs(collection(db, "users/alice/todos")));
        await assertSucceeds(getDoc(doc(db, "users/alice/projects/p1")));
        await assertSucceeds(getDocs(collection(db, "users/alice/projects")));
    });

    it("can create, update and delete own todos", async () => {
        const db = env.authenticatedContext("alice").firestore();
        await assertSucceeds(setDoc(doc(db, "users/alice/todos/t2"), todo()));
        await assertSucceeds(updateDoc(doc(db, "users/alice/todos/t2"), { completed: true, updatedAt: "2026-02-01T00:00:00.000Z" }));
        await assertSucceeds(deleteDoc(doc(db, "users/alice/todos/t2")));
    });

    it("can create, update and delete own projects", async () => {
        const db = env.authenticatedContext("alice").firestore();
        await assertSucceeds(setDoc(doc(db, "users/alice/projects/p2"), project()));
        await assertSucceeds(updateDoc(doc(db, "users/alice/projects/p2"), { name: "Renamed" }));
        await assertSucceeds(deleteDoc(doc(db, "users/alice/projects/p2")));
    });
});

describe("cross-user access", () => {
    it("another user cannot read, write or delete alice's data", async () => {
        const db = env.authenticatedContext("bob").firestore();
        await assertFails(getDoc(doc(db, "users/alice/todos/t1")));
        await assertFails(getDocs(collection(db, "users/alice/todos")));
        await assertFails(getDoc(doc(db, "users/alice/projects/p1")));
        await assertFails(setDoc(doc(db, "users/alice/todos/evil"), todo()));
        await assertFails(updateDoc(doc(db, "users/alice/todos/t1"), { title: "hacked" }));
        await assertFails(deleteDoc(doc(db, "users/alice/todos/t1")));
        await assertFails(deleteDoc(doc(db, "users/alice/projects/p1")));
    });

    it("ownership is the path: a document cannot be moved/created under another uid", async () => {
        const db = env.authenticatedContext("bob").firestore();
        await assertFails(setDoc(doc(db, "users/alice/projects/p9"), project()));
        await assertSucceeds(setDoc(doc(db, "users/bob/projects/p9"), project()));
    });

    it("the users/{uid} document itself and unknown collections are denied", async () => {
        const db = env.authenticatedContext("alice").firestore();
        await assertFails(getDoc(doc(db, "users/alice")));
        await assertFails(setDoc(doc(db, "users/alice"), { role: "admin" }));
        await assertFails(setDoc(doc(db, "users/alice/secrets/s1"), { a: 1 }));
        await assertFails(getDoc(doc(db, "other/x")));
    });
});

describe("field validation", () => {
    it("rejects extra fields (e.g. an ownerId override)", async () => {
        const db = env.authenticatedContext("alice").firestore();
        await assertFails(setDoc(doc(db, "users/alice/todos/x1"), todo({ ownerId: "bob" })));
        await assertFails(updateDoc(doc(db, "users/alice/todos/t1"), { ownerId: "bob" }));
    });

    it("rejects missing fields and wrong types", async () => {
        const db = env.authenticatedContext("alice").firestore();
        const { completed: _c, ...missing } = todo();
        await assertFails(setDoc(doc(db, "users/alice/todos/x2"), missing));
        await assertFails(setDoc(doc(db, "users/alice/todos/x3"), todo({ completed: "yes" })));
        await assertFails(setDoc(doc(db, "users/alice/todos/x4"), todo({ title: 42 })));
        await assertFails(setDoc(doc(db, "users/alice/projects/x5"), project({ description: null })));
    });

    it("rejects empty and oversized titles/names", async () => {
        const db = env.authenticatedContext("alice").firestore();
        await assertFails(setDoc(doc(db, "users/alice/todos/x6"), todo({ title: "" })));
        await assertFails(setDoc(doc(db, "users/alice/todos/x7"), todo({ title: "a".repeat(201) })));
        await assertSucceeds(setDoc(doc(db, "users/alice/todos/x8"), todo({ title: "a".repeat(200) })));
        await assertFails(setDoc(doc(db, "users/alice/projects/x9"), project({ name: "n".repeat(121) })));
        await assertFails(setDoc(doc(db, "users/alice/projects/x10"), project({ description: "d".repeat(2001) })));
    });

    it("rejects changing createdAt on update", async () => {
        const db = env.authenticatedContext("alice").firestore();
        await assertFails(updateDoc(doc(db, "users/alice/todos/t1"), { createdAt: "1999-01-01T00:00:00.000Z" }));
        await assertFails(updateDoc(doc(db, "users/alice/projects/p1"), { createdAt: "1999-01-01T00:00:00.000Z" }));
    });
});
