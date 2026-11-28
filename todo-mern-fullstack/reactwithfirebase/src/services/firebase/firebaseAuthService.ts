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
} from "firebase/auth";
import type { AuthService } from "../../domain/interfaces/index.ts";
import type { User, RegisterInput, LoginInput } from "../../domain/types/index.ts";
import { firebaseAuth } from "./firebaseConfig.ts";

function mapFirebaseUser(firebaseUser: unknown): User {
    const user = firebaseUser as any;
    return {
        id: user.uid,
        name: user.displayName || "Unknown",
        email: user.email || "",
        role: "student",
        createdAt: new Date(user.metadata?.creationTime).toISOString(),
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
            return mapFirebaseUser(result.user);
        },

        async login(input: LoginInput): Promise<User> {
            const result = await signInWithEmailAndPassword(
                firebaseAuth,
                input.email,
                input.password,
            );
            return mapFirebaseUser(result.user);
        },

        async logout(): Promise<void> {
            await signOut(firebaseAuth);
        },

        async getCurrentUser(): Promise<User | null> {
            return new Promise((resolve) => {
                const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
                    unsubscribe();
                    resolve(user ? mapFirebaseUser(user) : null);
                });
            });
        },

        isAuthenticated(): boolean {
            return firebaseAuth.currentUser !== null;
        },
    };
}
