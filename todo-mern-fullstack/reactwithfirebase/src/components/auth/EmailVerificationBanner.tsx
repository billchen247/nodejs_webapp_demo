import { useState } from "react";
import { useAuth } from "../../app/AuthContext.tsx";

export default function EmailVerificationBanner() {
    const { user, services, refreshUser } = useAuth();
    const [message, setMessage] = useState<string | null>(null);
    const [isBusy, setIsBusy] = useState(false);

    if (!user || !services.capabilities.supportsEmailVerification || user.emailVerified !== false) {
        return null;
    }

    const run = async (action: () => Promise<void>, success: string) => {
        setIsBusy(true);
        setMessage(null);
        try {
            await action();
            setMessage(success);
        } catch (err) {
            setMessage((err as Error).message);
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <div
            role="region"
            aria-label="Email verification"
            style={{ backgroundColor: "#fff3cd", borderBottom: "1px solid #ffeeba", padding: "0.75rem 1rem", color: "#856404" }}
        >
            <span>Please verify your email address ({user.email}). </span>
            <button
                type="button"
                disabled={isBusy}
                onClick={() => run(() => services.auth.sendEmailVerification!(), "Verification email sent.")}
            >
                Resend email
            </button>{" "}
            <button
                type="button"
                disabled={isBusy}
                onClick={() => run(refreshUser, "Status refreshed.")}
            >
                I have verified
            </button>
            <span role="status" style={{ marginLeft: "0.75rem" }}>
                {message}
            </span>
        </div>
    );
}
