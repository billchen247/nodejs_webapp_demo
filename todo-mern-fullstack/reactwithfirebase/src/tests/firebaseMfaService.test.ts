import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => {
    const factor = { uid: "f1", displayName: "Authenticator app", enrollmentTime: "2026-01-01T00:00:00.000Z" };
    const mf = {
        enrolledFactors: [] as Array<typeof factor>,
        getSession: vi.fn(async () => ({ session: true })),
        enroll: vi.fn(async () => undefined),
        unenroll: vi.fn(async () => undefined),
    };
    return {
        factor,
        mf,
        fbAuth: { currentUser: null as null | Record<string, unknown> },
        generateSecret: vi.fn(),
        assertionForEnrollment: vi.fn((secret: unknown, code: string) => ({ secret, code, kind: "enroll" })),
        assertionForSignIn: vi.fn((uid: string, code: string) => ({ uid, code, kind: "signin" })),
        getMultiFactorResolver: vi.fn(),
        reauthenticateWithCredential: vi.fn(),
        reauthenticateWithPopup: vi.fn(),
    };
});

vi.mock("firebase/auth", () => ({
    multiFactor: () => m.mf,
    getMultiFactorResolver: m.getMultiFactorResolver,
    TotpMultiFactorGenerator: {
        FACTOR_ID: "totp",
        generateSecret: m.generateSecret,
        assertionForEnrollment: m.assertionForEnrollment,
        assertionForSignIn: m.assertionForSignIn,
    },
    EmailAuthProvider: { credential: (email: string, password: string) => ({ email, password }) },
    GoogleAuthProvider: class {},
    reauthenticateWithCredential: m.reauthenticateWithCredential,
    reauthenticateWithPopup: m.reauthenticateWithPopup,
}));
vi.mock("../services/firebase/firebaseConfig.ts", () => ({ firebaseAuth: m.fbAuth }));

import { createFirebaseMfaService } from "../services/firebase/firebaseMfaService.ts";
import { ERROR_MFA_CODE_REQUIRED, ERROR_REQUIRES_RECENT_LOGIN } from "../domain/types/index.ts";

const signedInUser = { uid: "u1", email: "me@example.com", displayName: "Me", emailVerified: true, providerData: [] };

beforeEach(() => {
    vi.clearAllMocks();
    m.mf.enrolledFactors = [];
    m.fbAuth.currentUser = signedInUser;
});

describe("TOTP enrollment", () => {
    it("generates a secret and returns an otpauth URI plus manual key; nothing is persisted", async () => {
        m.generateSecret.mockResolvedValue({
            secretKey: "ABCD EFGH",
            generateQrCodeUrl: (account: string, issuer: string) => `otpauth://totp/${issuer}:${account}?secret=ABCDEFGH`,
        });
        const challenge = await createFirebaseMfaService().startTotpEnrollment();
        expect(challenge.secretKey).toBe("ABCD EFGH");
        expect(challenge.otpAuthUri).toContain("otpauth://totp/");
        expect(challenge.otpAuthUri).toContain("me@example.com");
        expect(m.mf.getSession).toHaveBeenCalledOnce();
    });

    it("requires a signed-in user", async () => {
        m.fbAuth.currentUser = null;
        await expect(createFirebaseMfaService().startTotpEnrollment()).rejects.toMatchObject({ code: "NOT_AUTHENTICATED" });
    });

    it("finishes enrollment with a valid 6-digit code and lists the new factor", async () => {
        m.generateSecret.mockResolvedValue({ secretKey: "K", generateQrCodeUrl: () => "otpauth://x" });
        const svc = createFirebaseMfaService();
        await svc.startTotpEnrollment();
        m.mf.enroll.mockImplementation(async () => {
            m.mf.enrolledFactors = [m.factor];
        });
        const factors = await svc.finishTotpEnrollment("123456", "My phone");
        expect(m.assertionForEnrollment).toHaveBeenCalledWith(expect.anything(), "123456");
        expect(m.mf.enroll).toHaveBeenCalledWith(expect.anything(), "My phone");
        expect(factors).toEqual([{ uid: "f1", displayName: "Authenticator app", enrolledAt: m.factor.enrollmentTime }]);
    });

    it("rejects malformed codes before calling Firebase", async () => {
        const svc = createFirebaseMfaService();
        for (const bad of ["12345", "1234567", "abcdef", "12 456", ""]) {
            await expect(svc.finishTotpEnrollment(bad)).rejects.toMatchObject({ code: "INVALID_CODE_FORMAT" });
        }
        expect(m.mf.enroll).not.toHaveBeenCalled();
    });

    it("refuses to finish without starting enrollment first", async () => {
        await expect(createFirebaseMfaService().finishTotpEnrollment("123456")).rejects.toMatchObject({
            code: "NO_ENROLLMENT",
        });
    });

    it("maps an invalid-verification-code error from Firebase to a friendly message and keeps the secret for retry", async () => {
        m.generateSecret.mockResolvedValue({ secretKey: "K", generateQrCodeUrl: () => "otpauth://x" });
        const svc = createFirebaseMfaService();
        await svc.startTotpEnrollment();
        m.mf.enroll.mockRejectedValueOnce({ code: "auth/invalid-verification-code" });
        await expect(svc.finishTotpEnrollment("000000")).rejects.toMatchObject({
            code: "auth/invalid-verification-code",
            message: expect.stringMatching(/incorrect/i),
        });
        m.mf.enroll.mockResolvedValueOnce(undefined);
        await expect(svc.finishTotpEnrollment("123456")).resolves.toBeDefined();
    });

    it("surfaces requires-recent-login so the UI can ask for reauthentication", async () => {
        m.generateSecret.mockRejectedValue({ code: "auth/requires-recent-login" });
        await expect(createFirebaseMfaService().startTotpEnrollment()).rejects.toMatchObject({
            code: ERROR_REQUIRES_RECENT_LOGIN,
        });
    });

    it("maps unverified email and operation-not-allowed (TOTP not enabled in the project)", async () => {
        m.generateSecret.mockRejectedValueOnce({ code: "auth/unverified-email" });
        await expect(createFirebaseMfaService().startTotpEnrollment()).rejects.toMatchObject({
            message: expect.stringMatching(/verify your email/i),
        });
        m.generateSecret.mockRejectedValueOnce({ code: "auth/operation-not-allowed" });
        await expect(createFirebaseMfaService().startTotpEnrollment()).rejects.toMatchObject({
            message: expect.stringMatching(/not enabled/i),
        });
    });
});

describe("factor listing and unenrollment", () => {
    it("lists enrolled factors", async () => {
        m.mf.enrolledFactors = [m.factor];
        expect(await createFirebaseMfaService().listFactors()).toHaveLength(1);
    });

    it("unenrolls an enrolled factor", async () => {
        m.mf.enrolledFactors = [m.factor];
        await createFirebaseMfaService().unenrollFactor("f1");
        expect(m.mf.unenroll).toHaveBeenCalledWith(m.factor);
    });

    it("errors for a factor that is not enrolled and never calls unenroll", async () => {
        await expect(createFirebaseMfaService().unenrollFactor("ghost")).rejects.toMatchObject({ code: "FACTOR_NOT_FOUND" });
        expect(m.mf.unenroll).not.toHaveBeenCalled();
    });

    it("propagates requires-recent-login on unenroll", async () => {
        m.mf.enrolledFactors = [m.factor];
        m.mf.unenroll.mockRejectedValueOnce({ code: "auth/requires-recent-login" });
        await expect(createFirebaseMfaService().unenrollFactor("f1")).rejects.toMatchObject({
            code: ERROR_REQUIRES_RECENT_LOGIN,
        });
    });
});

describe("reauthentication", () => {
    it("reauthenticates with the password", async () => {
        await createFirebaseMfaService().reauthenticate({ password: "pw" });
        expect(m.reauthenticateWithCredential).toHaveBeenCalledWith(signedInUser, { email: "me@example.com", password: "pw" });
    });

    it("requires a password when not using Google", async () => {
        await expect(createFirebaseMfaService().reauthenticate({})).rejects.toMatchObject({ code: "PASSWORD_REQUIRED" });
    });

    it("reauthenticates with a Google popup", async () => {
        await createFirebaseMfaService().reauthenticate({ useGoogle: true });
        expect(m.reauthenticateWithPopup).toHaveBeenCalled();
    });

    it("when the account has MFA, asks for the TOTP code, then resolves with it", async () => {
        const resolveSignIn = vi.fn(async () => ({}));
        m.reauthenticateWithCredential.mockRejectedValueOnce({ code: "auth/multi-factor-auth-required" });
        m.getMultiFactorResolver.mockReturnValue({ hints: [{ factorId: "totp", uid: "f1" }], resolveSignIn });
        const svc = createFirebaseMfaService();
        await expect(svc.reauthenticate({ password: "pw" })).rejects.toMatchObject({ code: ERROR_MFA_CODE_REQUIRED });
        await svc.reauthenticate({ totpCode: "654321" });
        expect(m.assertionForSignIn).toHaveBeenCalledWith("f1", "654321");
        expect(resolveSignIn).toHaveBeenCalledOnce();
    });
});

describe("MFA sign-in (completeSignIn)", () => {
    const resolverWith = (resolveSignIn: unknown, hints = [{ factorId: "totp", uid: "f1" }]) => ({ hints, resolveSignIn });
    const cred = { user: { uid: "u1", email: "me@example.com", displayName: "Me", metadata: {}, providerData: [] } };

    it("resolves the sign-in with the TOTP assertion and returns the user", async () => {
        const resolveSignIn = vi.fn(async () => cred);
        const user = await createFirebaseMfaService().completeSignIn(resolverWith(resolveSignIn), "123456");
        expect(m.assertionForSignIn).toHaveBeenCalledWith("f1", "123456");
        expect(user).toMatchObject({ id: "u1", email: "me@example.com" });
    });

    it("rejects invalid format without contacting Firebase", async () => {
        const resolveSignIn = vi.fn();
        await expect(createFirebaseMfaService().completeSignIn(resolverWith(resolveSignIn), "12")).rejects.toMatchObject({
            code: "INVALID_CODE_FORMAT",
        });
        expect(resolveSignIn).not.toHaveBeenCalled();
    });

    it("invalid and expired codes are rejected by Firebase and mapped, with no user returned", async () => {
        const resolveSignIn = vi
            .fn()
            .mockRejectedValueOnce({ code: "auth/invalid-verification-code" })
            .mockRejectedValueOnce({ code: "auth/code-expired" });
        const svc = createFirebaseMfaService();
        await expect(svc.completeSignIn(resolverWith(resolveSignIn), "000000")).rejects.toMatchObject({
            message: expect.stringMatching(/incorrect/i),
        });
        await expect(svc.completeSignIn(resolverWith(resolveSignIn), "000000")).rejects.toMatchObject({
            message: expect.stringMatching(/expired/i),
        });
    });

    it("errors when the account has no TOTP factor hint", async () => {
        const resolveSignIn = vi.fn();
        await expect(
            createFirebaseMfaService().completeSignIn(resolverWith(resolveSignIn, [{ factorId: "phone", uid: "p1" }]), "123456"),
        ).rejects.toMatchObject({ code: "MFA_FACTOR_UNSUPPORTED" });
        expect(resolveSignIn).not.toHaveBeenCalled();
    });
});
