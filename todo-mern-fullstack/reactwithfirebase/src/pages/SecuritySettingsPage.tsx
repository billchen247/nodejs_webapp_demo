import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import StatusMessage from "../components/common/StatusMessage.tsx";
import { cardStyle } from "../components/common/formStyles.ts";
import MfaFactorsManager from "../components/security/MfaFactorsManager.tsx";

export default function SecuritySettingsPage() {
    const navigate = useNavigate();
    const { user, services, refreshUser } = useAuth();
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const caps = services.capabilities;

    const run = async (action: () => Promise<void>, success: string) => {
        setError(null);
        setMessage(null);
        try {
            await action();
            setMessage(success);
        } catch (err) {
            setError((err as Error).message);
        }
    };

    if (!caps.supportsMfa) {
        return (
            <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
                <h1>Security Settings</h1>
                <section style={cardStyle} aria-labelledby="mern-auth">
                    <h2 id="mern-auth">Authentication on this backend</h2>
                    <ul>
                        <li>Email and password registration and login</li>
                        <li>Session via the existing HttpOnly JWT cookie</li>
                        <li>Logout and profile endpoints</li>
                    </ul>
                    <p>
                        Two-factor authentication, email verification, password reset and Google sign-in are not
                        available here. The existing Express backend is intentionally kept unchanged, so it does not
                        implement MFA. Switch to the Firebase provider (VITE_BACKEND=firebase) to explore MFA.
                    </p>
                </section>
                <Link to="/account">Back to account</Link>
            </div>
        );
    }

    return (
        <div style={{ padding: "2rem", maxWidth: "600px", margin: "0 auto" }}>
            <h1>Security Settings</h1>
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            {message && <StatusMessage message={message} />}

            <section style={cardStyle} aria-labelledby="sec-email">
                <h2 id="sec-email">Email</h2>
                <p><strong>Address:</strong> {user?.email}</p>
                <p><strong>Verified:</strong> {user?.emailVerified ? "Yes" : "No"}</p>
                {user?.emailVerified === false && (
                    <button onClick={() => run(() => services.auth.sendEmailVerification!(), "Verification email sent.")}>
                        Send verification email
                    </button>
                )}{" "}
                <button className="secondary" onClick={() => run(refreshUser, "Status refreshed.")}>
                    Refresh status
                </button>
            </section>

            <section style={cardStyle} aria-labelledby="sec-password">
                <h2 id="sec-password">Password</h2>
                <button
                    onClick={() => run(() => services.auth.sendPasswordReset!(user?.email ?? ""), "Password reset email sent.")}
                    disabled={!user?.providers?.includes("password")}
                >
                    Send password reset email
                </button>
                {!user?.providers?.includes("password") && <p>Your account signs in with Google, so there is no password to reset.</p>}
            </section>

            <section style={cardStyle} aria-labelledby="sec-mfa">
                <h2 id="sec-mfa">Two-factor authentication (TOTP)</h2>
                <MfaFactorsManager />
                <button onClick={() => navigate("/account/security/mfa")}>Add or manage authenticator</button>
            </section>

            <Link to="/account">Back to account</Link>
        </div>
    );
}
