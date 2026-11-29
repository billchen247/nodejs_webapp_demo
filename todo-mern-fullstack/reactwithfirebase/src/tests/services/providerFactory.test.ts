import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/firebase/firebaseAuthService.ts", () => ({ createFirebaseAuthService: () => ({ kind: "firebase-auth" }) }));
vi.mock("../../services/firebase/firebaseTodoRepository.ts", () => ({ createFirebaseTodoRepository: () => ({ kind: "firebase-todos" }) }));
vi.mock("../../services/firebase/firebaseProjectRepository.ts", () => ({ createFirebaseProjectRepository: () => ({ kind: "firebase-projects" }) }));
vi.mock("../../services/firebase/firebaseMfaService.ts", () => ({ createFirebaseMfaService: () => ({ kind: "firebase-mfa" }) }));

import { createServices } from "../../services/providerFactory.ts";

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("providerFactory", () => {
    it("builds the MERN provider without MFA and with every Firebase-only capability off", () => {
        vi.stubEnv("VITE_BACKEND", "mern");
        const services = createServices();
        expect(services.mfa).toBeUndefined();
        expect(services.capabilities).toEqual({
            supportsMfa: false,
            supportsGoogle: false,
            supportsEmailVerification: false,
            supportsPasswordReset: false,
        });
        expect(services.auth.sendPasswordReset).toBeUndefined();
        expect(services.auth.signInWithGoogle).toBeUndefined();
    });

    it("builds the Firebase provider with MFA and all capabilities", () => {
        vi.stubEnv("VITE_BACKEND", "firebase");
        const services = createServices();
        expect(services.auth).toEqual({ kind: "firebase-auth" });
        expect(services.todos).toEqual({ kind: "firebase-todos" });
        expect(services.projects).toEqual({ kind: "firebase-projects" });
        expect(services.mfa).toEqual({ kind: "firebase-mfa" });
        expect(Object.values(services.capabilities).every(Boolean)).toBe(true);
    });

    it("is case-insensitive for the provider name", () => {
        vi.stubEnv("VITE_BACKEND", "FIREBASE");
        expect(createServices().capabilities.supportsMfa).toBe(true);
    });

    it.each(["", "mongo", "supabase"])("rejects unsupported VITE_BACKEND value %j with a clear error", (value) => {
        vi.stubEnv("VITE_BACKEND", value);
        expect(() => createServices()).toThrow(/Invalid VITE_BACKEND.*"mern" or "firebase"/);
    });

    it("rejects a missing VITE_BACKEND", () => {
        vi.stubEnv("VITE_BACKEND", undefined as unknown as string);
        expect(() => createServices()).toThrow(/Invalid VITE_BACKEND/);
    });
});
