import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../app/AuthContext.tsx";
import { ERROR_CANCELLED } from "../../domain/types/index.ts";
import ErrorMessage from "../common/ErrorMessage.tsx";

export default function GoogleSignInButton() {
    const navigate = useNavigate();
    const { services, loginWithGoogle } = useAuth();
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    if (!services.capabilities.supportsGoogle) return null;

    const handleClick = async () => {
        setError(null);
        setIsLoading(true);
        try {
            const outcome = await loginWithGoogle();
            navigate(outcome === "mfa-required" ? "/login/mfa" : "/dashboard");
        } catch (err) {
            if ((err as { code?: string }).code !== ERROR_CANCELLED) {
                setError((err as Error).message);
            } else {
                setError("Google sign-in was cancelled.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div>
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            <button
                type="button"
                className="secondary"
                onClick={handleClick}
                disabled={isLoading}
                style={{ width: "100%", padding: "0.75rem" }}
            >
                {isLoading ? "Opening Google..." : "Continue with Google"}
            </button>
        </div>
    );
}
