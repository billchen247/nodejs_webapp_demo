import { AppError, ERROR_CANCELLED, ERROR_REQUIRES_RECENT_LOGIN } from "../../domain/types/index.ts";

const MESSAGES: Record<string, string> = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "Incorrect email or password.",
    "auth/invalid-email": "That email address is not valid.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Password is too weak. Use at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/popup-blocked": "The sign-in popup was blocked by the browser. Allow popups and try again.",
    "auth/account-exists-with-different-credential":
        "An account already exists with this email using a different sign-in method. Sign in with that method first.",
    "auth/invalid-verification-code": "That code is incorrect. Check your authenticator app and try again.",
    "auth/code-expired": "That code has expired. Enter the current code from your authenticator app.",
    "auth/unverified-email": "Verify your email address before enabling two-factor authentication.",
    "auth/second-factor-already-in-use": "This authenticator is already enrolled on the account.",
    "auth/operation-not-allowed":
        "This sign-in method or TOTP MFA is not enabled for the Firebase project. See docs/MFA_LEARNING.md.",
    "auth/user-disabled": "This account has been disabled.",
};

export function mapFirebaseError(err: unknown): AppError {
    if (err instanceof AppError) return err;
    const code = (err as { code?: string } | null)?.code;
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return new AppError(ERROR_CANCELLED, "Sign-in was cancelled.");
    }
    if (code === "auth/requires-recent-login") {
        return new AppError(ERROR_REQUIRES_RECENT_LOGIN, "Please confirm your identity again to continue.");
    }
    if (code && MESSAGES[code]) return new AppError(code, MESSAGES[code]);
    const message = err instanceof Error ? err.message : "Something went wrong.";
    return new AppError(code ?? "UNKNOWN", message);
}
