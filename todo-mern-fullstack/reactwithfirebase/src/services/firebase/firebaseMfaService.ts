/* =============================================================================
 * src/services/firebase/firebaseMfaService.ts — TOTP MFA via Firebase Auth
 * =============================================================================
 *
 * Uses the Firebase Web SDK MFA APIs (Identity Platform). Secrets live only in
 * memory during enrollment; Firebase stores the enrolled factor and enforces the
 * second-factor challenge on the server. Nothing is written to Firestore.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import {
    multiFactor,
    getMultiFactorResolver,
    TotpMultiFactorGenerator,
    EmailAuthProvider,
    GoogleAuthProvider,
    reauthenticateWithCredential,
    reauthenticateWithPopup,
    type MultiFactorResolver,
    type TotpSecret,
} from "firebase/auth";
import type { MfaService } from "../../domain/interfaces/index.ts";
import {
    AppError,
    ERROR_MFA_CODE_REQUIRED,
    type MfaFactor,
    type ReauthInput,
    type TotpEnrollmentChallenge,
} from "../../domain/types/index.ts";
import { firebaseAuth } from "./firebaseConfig.ts";
import { mapFirebaseError } from "./firebaseErrors.ts";
import { mapFirebaseUser } from "./firebaseUserMapper.ts";

const ISSUER = "Todo App";

function currentUserOrThrow() {
    const user = firebaseAuth.currentUser;
    if (!user) throw new AppError("NOT_AUTHENTICATED", "You must be signed in.");
    return user;
}

function listCurrentFactors(): MfaFactor[] {
    return multiFactor(currentUserOrThrow()).enrolledFactors.map((f) => ({
        uid: f.uid,
        displayName: f.displayName ?? "Authenticator app",
        enrolledAt: f.enrollmentTime,
    }));
}

function validateCode(code: string): void {
    if (!/^\d{6}$/.test(code)) {
        throw new AppError("INVALID_CODE_FORMAT", "Enter the 6-digit code from your authenticator app.");
    }
}

export function createFirebaseMfaService(): MfaService {
    let pendingSecret: TotpSecret | null = null;
    let pendingReauthResolver: MultiFactorResolver | null = null;

    return {
        async listFactors() {
            return listCurrentFactors();
        },

        async startTotpEnrollment(): Promise<TotpEnrollmentChallenge> {
            const user = currentUserOrThrow();
            try {
                const session = await multiFactor(user).getSession();
                const secret = await TotpMultiFactorGenerator.generateSecret(session);
                pendingSecret = secret;
                return {
                    secretKey: secret.secretKey,
                    otpAuthUri: secret.generateQrCodeUrl(user.email ?? user.uid, ISSUER),
                };
            } catch (err) {
                throw mapFirebaseError(err);
            }
        },

        async finishTotpEnrollment(code, displayName = "Authenticator app") {
            validateCode(code);
            if (!pendingSecret) {
                throw new AppError("NO_ENROLLMENT", "Start enrollment first, then enter the code.");
            }
            const user = currentUserOrThrow();
            try {
                const assertion = TotpMultiFactorGenerator.assertionForEnrollment(pendingSecret, code);
                await multiFactor(user).enroll(assertion, displayName);
                pendingSecret = null;
                return listCurrentFactors();
            } catch (err) {
                throw mapFirebaseError(err);
            }
        },

        async unenrollFactor(factorUid) {
            const user = currentUserOrThrow();
            const factor = multiFactor(user).enrolledFactors.find((f) => f.uid === factorUid);
            if (!factor) throw new AppError("FACTOR_NOT_FOUND", "That authenticator is no longer enrolled.");
            try {
                await multiFactor(user).unenroll(factor);
            } catch (err) {
                throw mapFirebaseError(err);
            }
        },

        async reauthenticate(input: ReauthInput) {
            const user = currentUserOrThrow();

            if (pendingReauthResolver && input.totpCode) {
                validateCode(input.totpCode);
                const hint = pendingReauthResolver.hints.find(
                    (h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID,
                );
                if (!hint) throw new AppError("MFA_FACTOR_UNSUPPORTED", "No authenticator app is enrolled.");
                try {
                    await pendingReauthResolver.resolveSignIn(
                        TotpMultiFactorGenerator.assertionForSignIn(hint.uid, input.totpCode),
                    );
                    pendingReauthResolver = null;
                    return;
                } catch (err) {
                    throw mapFirebaseError(err);
                }
            }

            try {
                if (input.useGoogle) {
                    await reauthenticateWithPopup(user, new GoogleAuthProvider());
                } else {
                    if (!user.email || !input.password) {
                        throw new AppError("PASSWORD_REQUIRED", "Enter your password to continue.");
                    }
                    await reauthenticateWithCredential(
                        user,
                        EmailAuthProvider.credential(user.email, input.password),
                    );
                }
            } catch (err) {
                if ((err as { code?: string } | null)?.code === "auth/multi-factor-auth-required") {
                    pendingReauthResolver = getMultiFactorResolver(firebaseAuth, err as never);
                    throw new AppError(
                        ERROR_MFA_CODE_REQUIRED,
                        "Enter the 6-digit code from your authenticator app to confirm.",
                    );
                }
                throw mapFirebaseError(err);
            }
        },

        async completeSignIn(resolver, code) {
            validateCode(code);
            const mfaResolver = resolver as MultiFactorResolver;
            const hint = mfaResolver.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID);
            if (!hint) {
                throw new AppError("MFA_FACTOR_UNSUPPORTED", "This account has no supported second factor.");
            }
            try {
                const credential = await mfaResolver.resolveSignIn(
                    TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code),
                );
                const mapped = mapFirebaseUser(credential.user);
                if (!mapped) throw new Error("Failed to map user");
                return mapped;
            } catch (err) {
                throw mapFirebaseError(err);
            }
        },
    };
}
