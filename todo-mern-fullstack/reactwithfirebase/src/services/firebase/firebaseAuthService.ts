/* =============================================================================
 * src/services/firebase/firebaseAuthService.ts — Auth adapter for Firebase
 * =============================================================================
 *
 * Email/password, Google sign-in, verification, password reset. When the
 * account has MFA enrolled, Firebase rejects the first factor with
 * auth/multi-factor-auth-required; we surface that as MfaRequiredError and the
 * user is NOT signed in until the MFA service resolves the second factor.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    sendEmailVerification,
    sendPasswordResetEmail,
    signInWithPopup,
    GoogleAuthProvider,
    getMultiFactorResolver,
    reload,
} from "firebase/auth";
import { MfaRequiredError, type AuthService } from "../../domain/interfaces/index.ts";
import type { User, RegisterInput, LoginInput } from "../../domain/types/index.ts";
import { firebaseAuth } from "./firebaseConfig.ts";
import { mapFirebaseError } from "./firebaseErrors.ts";
import { mapFirebaseUser } from "./firebaseUserMapper.ts";

function rethrow(err: unknown): never {
    if ((err as { code?: string } | null)?.code === "auth/multi-factor-auth-required") {
        throw new MfaRequiredError(getMultiFactorResolver(firebaseAuth, err as never));
    }
    throw mapFirebaseError(err);
}

function requireUser(user: User | null): User {
    if (!user) throw new Error("Failed to map user");
    return user;
}

export function createFirebaseAuthService(): AuthService {
    return {
        async register(input: RegisterInput): Promise<User> {
            try {
                const result = await createUserWithEmailAndPassword(firebaseAuth, input.email, input.password);
                await updateProfile(result.user, { displayName: input.name });
                await sendEmailVerification(result.user);
                return requireUser(mapFirebaseUser(result.user));
            } catch (err) {
                throw mapFirebaseError(err);
            }
        },

        async login(input: LoginInput): Promise<User> {
            try {
                const result = await signInWithEmailAndPassword(firebaseAuth, input.email, input.password);
                return requireUser(mapFirebaseUser(result.user));
            } catch (err) {
                return rethrow(err);
            }
        },

        async logout(): Promise<void> {
            await signOut(firebaseAuth);
        },

        async getCurrentUser(): Promise<User | null> {
            await firebaseAuth.authStateReady();
            return mapFirebaseUser(firebaseAuth.currentUser);
        },

        subscribe(listener) {
            return onAuthStateChanged(firebaseAuth, (u) => listener(mapFirebaseUser(u)));
        },

        isAuthenticated(): boolean {
            return firebaseAuth.currentUser !== null;
        },

        async sendEmailVerification(): Promise<void> {
            const user = firebaseAuth.currentUser;
            if (!user) throw new Error("No user signed in");
            try {
                await sendEmailVerification(user);
            } catch (err) {
                throw mapFirebaseError(err);
            }
        },

        async reloadUser(): Promise<void> {
            const user = firebaseAuth.currentUser;
            if (!user) throw new Error("No user signed in");
            await reload(user);
        },

        async signInWithGoogle(): Promise<User> {
            try {
                const result = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
                return requireUser(mapFirebaseUser(result.user));
            } catch (err) {
                return rethrow(err);
            }
        },

        isEmailVerified(): boolean {
            return firebaseAuth.currentUser?.emailVerified ?? false;
        },

        getAuthProvider(): string {
            const user = firebaseAuth.currentUser;
            if (!user) return "none";
            if (user.providerData.some((p) => p.providerId === "password")) return "email";
            if (user.providerData.some((p) => p.providerId === "google.com")) return "google";
            return "unknown";
        },

        async sendPasswordReset(email: string): Promise<void> {
            try {
                await sendPasswordResetEmail(firebaseAuth, email);
            } catch (err) {
                throw mapFirebaseError(err);
            }
        },
    };
}
