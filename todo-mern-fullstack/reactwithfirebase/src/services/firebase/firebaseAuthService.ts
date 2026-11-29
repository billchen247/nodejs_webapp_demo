/* =============================================================================
 * src/services/firebase/firebaseAuthService.ts — Auth adapter for Firebase
 * =============================================================================
 *
 * Uses Firebase Authentication for email/password and Google sign-in.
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
    User as FirebaseUser,
    reload,
} from "firebase/auth";
import type { AuthService } from "../../domain/interfaces/index.ts";
import type { User, RegisterInput, LoginInput } from "../../domain/types/index.ts";
import { firebaseAuth } from "./firebaseConfig.ts";

function mapFirebaseUser(firebaseUser: FirebaseUser | null): User | null {
    if (!firebaseUser) return null;
    return {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || "Unknown",
        email: firebaseUser.email || "",
        role: "student",
        createdAt: firebaseUser.metadata?.creationTime
            ? new Date(firebaseUser.metadata.creationTime).toISOString()
            : new Date().toISOString(),
    };
}

export function createFirebaseAuthService(): AuthService {
    return {
        async register(input: RegisterInput): Promise<User> {
            const result = await createUserWithEmailAndPassword(
                firebaseAuth,
                input.email,
                input.password,
            );
            await updateProfile(result.user, { displayName: input.name });
            await sendEmailVerification(result.user);
            const mapped = mapFirebaseUser(result.user);
            if (!mapped) throw new Error("Failed to map user");
            return mapped;
        },

        async login(input: LoginInput): Promise<User> {
            const result = await signInWithEmailAndPassword(
                firebaseAuth,
                input.email,
                input.password,
            );
            const mapped = mapFirebaseUser(result.user);
            if (!mapped) throw new Error("Failed to map user");
            return mapped;
        },

        async logout(): Promise<void> {
            await signOut(firebaseAuth);
        },

        async getCurrentUser(): Promise<User | null> {
            return new Promise((resolve) => {
                const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
                    unsubscribe();
                    resolve(mapFirebaseUser(user));
                });
            });
        },

        isAuthenticated(): boolean {
            return firebaseAuth.currentUser !== null;
        },

        async sendEmailVerification(): Promise<void> {
            const user = firebaseAuth.currentUser;
            if (!user) throw new Error("No user signed in");
            await sendEmailVerification(user);
        },

        async reloadUser(): Promise<void> {
            const user = firebaseAuth.currentUser;
            if (!user) throw new Error("No user signed in");
            await reload(user);
        },

        async signInWithGoogle(): Promise<User> {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(firebaseAuth, provider);
            const mapped = mapFirebaseUser(result.user);
            if (!mapped) throw new Error("Failed to map user");
            return mapped;
        },

        isEmailVerified(): boolean {
            const user = firebaseAuth.currentUser;
            return user?.emailVerified ?? false;
        },

        getAuthProvider(): string {
            const user = firebaseAuth.currentUser;
            if (!user) return "none";
            if (user.providerData.some((p) => p.providerId === "google.com")) {
                return "google";
            }
            if (user.providerData.some((p) => p.providerId === "password")) {
                return "email";
            }
            return "unknown";
        },

        async sendPasswordReset(email: string): Promise<void> {
            await sendPasswordResetEmail(firebaseAuth, email);
        },
    };
}
