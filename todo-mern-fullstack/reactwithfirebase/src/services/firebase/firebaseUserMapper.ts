import type { User as FirebaseUser } from "firebase/auth";
import type { User } from "../../domain/types/index.ts";

export function mapFirebaseUser(firebaseUser: FirebaseUser | null): User | null {
    if (!firebaseUser) return null;
    const email = firebaseUser.email ?? "";
    return {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || email.split("@")[0] || "User",
        email,
        role: "student",
        createdAt: firebaseUser.metadata?.creationTime
            ? new Date(firebaseUser.metadata.creationTime).toISOString()
            : new Date().toISOString(),
        emailVerified: firebaseUser.emailVerified,
        providers: firebaseUser.providerData.map((p) => p.providerId),
    };
}
