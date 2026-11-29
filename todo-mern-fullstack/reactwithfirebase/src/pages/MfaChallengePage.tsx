import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import MfaCodeInput from "../components/auth/MfaCodeInput.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import { primaryButtonStyle } from "../components/common/formStyles.ts";

export default function MfaChallengePage() {
    const navigate = useNavigate();
    const { pendingMfa, isAuthenticated, completeMfaSignIn, cancelMfa } = useAuth();
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Once the second factor succeeds pendingMfa is cleared and the user is signed in:
    // go to the dashboard directly instead of bouncing through /login.
    if (isAuthenticated) return <Navigate to="/dashboard" replace />;
    if (!pendingMfa) return <Navigate to="/login" replace />;

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        try {
            await completeMfaSignIn(code);
            navigate("/dashboard");
        } catch (err) {
            setError((err as Error).message);
            setCode("");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: "400px", margin: "2rem auto", padding: "1rem" }}>
            <h1>Two-Factor Verification</h1>
            <p>Your password was accepted. Enter the code from your authenticator app to finish signing in.</p>
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            <form onSubmit={handleSubmit} aria-label="Verify second factor">
                <MfaCodeInput value={code} onChange={setCode} />
                <button type="submit" disabled={isLoading || code.length !== 6} style={primaryButtonStyle(isLoading || code.length !== 6)}>
                    {isLoading ? "Verifying..." : "Verify"}
                </button>
            </form>
            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                        cancelMfa();
                        navigate("/login");
                    }}
                >
                    Cancel and return to log in
                </button>
            </p>
            <p style={{ fontSize: "0.9rem", color: "#666" }}>
                Lost your authenticator? Recovery is handled by Firebase account recovery, not by this app. See
                docs/MFA_LEARNING.md.
            </p>
        </div>
    );
}
