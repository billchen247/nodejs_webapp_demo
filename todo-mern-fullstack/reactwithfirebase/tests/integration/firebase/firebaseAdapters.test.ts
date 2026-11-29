import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { doc, getDoc, setDoc, setLogLevel } from "firebase/firestore";
import { createFirebaseAuthService } from "../../../src/services/firebase/firebaseAuthService.ts";
import { createFirebaseTodoRepository } from "../../../src/services/firebase/firebaseTodoRepository.ts";
import { createFirebaseProjectRepository } from "../../../src/services/firebase/firebaseProjectRepository.ts";
import { firebaseAuth, firestore } from "../../../src/services/firebase/firebaseConfig.ts";
import {
    applyPasswordReset,
    applyVerifyEmail,
    clearEmulators,
    latestOobCode,
    listOobCodes,
} from "./emulatorHelpers.ts";

setLogLevel("silent");

const auth = createFirebaseAuthService();
const todos = createFirebaseTodoRepository();
const projects = createFirebaseProjectRepository();

const alice = { name: "Alice", email: "alice@example.com", password: "password123" };
const bob = { name: "Bob", email: "bob@example.com", password: "password456" };

beforeAll(clearEmulators);
beforeEach(async () => {
    await auth.logout();
});

describe("Firebase auth adapter", () => {
    it("registers a user, maps it to the domain User, and signs them in", async () => {
        const user = await auth.register(alice);
        expect(user).toMatchObject({ name: "Alice", email: alice.email });
        expect(user.id).toBeTruthy();
        expect(auth.isAuthenticated()).toBe(true);
        expect(auth.getAuthProvider?.()).toBe("email");
    });

    it("rejects duplicate registration with a friendly error", async () => {
        await expect(auth.register(alice)).rejects.toThrow(/already/i);
    });

    it("logs in and out; getCurrentUser reflects the state", async () => {
        expect(await auth.getCurrentUser()).toBeNull();
        const user = await auth.login({ email: alice.email, password: alice.password });
        expect((await auth.getCurrentUser())?.id).toBe(user.id);
        await auth.logout();
        expect(auth.isAuthenticated()).toBe(false);
        expect(await auth.getCurrentUser()).toBeNull();
    });

    it("rejects a wrong password", async () => {
        await expect(auth.login({ email: alice.email, password: "nope-nope" })).rejects.toThrow();
        expect(auth.isAuthenticated()).toBe(false);
    });

    it("notifies subscribers on sign-in and sign-out", async () => {
        const seen: Array<string | null> = [];
        const unsubscribe = auth.subscribe!((u) => seen.push(u?.email ?? null));
        await auth.login({ email: alice.email, password: alice.password });
        await auth.logout();
        unsubscribe();
        expect(seen).toContain(alice.email);
        expect(seen[seen.length - 1]).toBeNull();
    });

    it("email verification: unverified until the emailed link is applied", async () => {
        await auth.login({ email: alice.email, password: alice.password });
        expect(auth.isEmailVerified?.()).toBe(false);
        await auth.sendEmailVerification!();
        await applyVerifyEmail(await latestOobCode(alice.email, "VERIFY_EMAIL"));
        await auth.reloadUser!();
        expect(auth.isEmailVerified?.()).toBe(true);
    });

    it("password reset: emails a code and the new password works", async () => {
        await auth.sendPasswordReset!(alice.email);
        await applyPasswordReset(await latestOobCode(alice.email, "PASSWORD_RESET"), "brand-new-pass1");
        await expect(auth.login({ email: alice.email, password: alice.password })).rejects.toThrow();
        await expect(auth.login({ email: alice.email, password: "brand-new-pass1" })).resolves.toMatchObject({
            email: alice.email,
        });
        alice.password = "brand-new-pass1";
    });

    it("password reset for an unknown email does not reveal anything useful", async () => {
        const before = (await listOobCodes()).length;
        await auth.sendPasswordReset!("nobody@example.com").catch(() => undefined);
        expect((await listOobCodes()).length).toBe(before);
    });
});

describe("Firebase Todo repository (Firestore)", () => {
    it("rejects access when signed out", async () => {
        await expect(todos.getTodos()).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it("supports full CRUD with normalized ISO timestamps", async () => {
        await auth.login({ email: alice.email, password: alice.password });
        const created = await todos.createTodo({ title: "  Learn Firestore  " });
        expect(created).toMatchObject({ title: "Learn Firestore", completed: false });
        expect(new Date(created.createdAt).toISOString()).toBe(created.createdAt);

        expect((await todos.getTodos()).map((t) => t.id)).toContain(created.id);
        expect((await todos.getTodo(created.id)).title).toBe("Learn Firestore");

        const updated = await todos.updateTodo(created.id, { completed: true, title: "Learned" });
        expect(updated).toMatchObject({ completed: true, title: "Learned" });
        expect(updated.createdAt).toBe(created.createdAt);
        expect(updated.updatedAt >= created.updatedAt).toBe(true);

        await todos.deleteTodo(created.id);
        await expect(todos.getTodo(created.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
});

describe("Firebase Project repository (Firestore)", () => {
    it("supports full CRUD", async () => {
        await auth.login({ email: alice.email, password: alice.password });
        const created = await projects.createProject({ name: "React course", description: "Final project" });
        expect(created).toMatchObject({ name: "React course", description: "Final project" });
        expect((await projects.getProjects()).map((p) => p.id)).toContain(created.id);

        const updated = await projects.updateProject(created.id, { name: "React course v2" });
        expect(updated.name).toBe("React course v2");
        expect(updated.description).toBe("Final project");

        await projects.deleteProject(created.id);
        await expect(projects.getProject(created.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
});

describe("Ownership enforced by Auth + Firestore Security Rules", () => {
    it("another signed-in user cannot see or touch alice's data", async () => {
        await auth.login({ email: alice.email, password: alice.password });
        const aliceUid = firebaseAuth.currentUser!.uid;
        const aliceTodo = await todos.createTodo({ title: "alice private" });
        await auth.logout();

        await auth.register(bob);
        expect((await todos.getTodos()).find((t) => t.id === aliceTodo.id)).toBeUndefined();
        await expect(todos.getTodo(aliceTodo.id)).rejects.toMatchObject({ code: "NOT_FOUND" });

        const alicePath = `users/${aliceUid}/todos/${aliceTodo.id}`;
        await expect(getDoc(doc(firestore, alicePath))).rejects.toMatchObject({ code: "permission-denied" });
        await expect(
            setDoc(doc(firestore, alicePath), { title: "pwned", completed: true, createdAt: "x", updatedAt: "x" }),
        ).rejects.toMatchObject({ code: "permission-denied" });
    });

    it("signed-out clients cannot read anything", async () => {
        await auth.login({ email: alice.email, password: alice.password });
        const uid = firebaseAuth.currentUser!.uid;
        await auth.logout();
        await expect(getDoc(doc(firestore, `users/${uid}/todos/anything`))).rejects.toMatchObject({
            code: "permission-denied",
        });
    });
});
