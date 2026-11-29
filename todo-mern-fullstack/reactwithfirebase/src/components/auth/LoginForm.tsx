import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../../app/AuthContext.tsx";
import ErrorMessage from "../common/ErrorMessage.tsx";
import FormField from "../common/FormField.tsx";
import { primaryButtonStyle } from "../common/formStyles.ts";
import GoogleSignInButton from "./GoogleSignInButton.tsx";

export default function LoginForm() {
    const navigate = useNavigate();
    const { login, services } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        try {
            const outcome = await login({ email, password });
            navigate(outcome === "mfa-required" ? "/login/mfa" : "/dashboard");
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div>
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            <form onSubmit={handleSubmit} aria-label="Log in">
                <FormField
                    id="email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <FormField
                    id="password"
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                <button type="submit" disabled={isLoading} style={primaryButtonStyle(isLoading)}>
                    {isLoading ? "Logging in..." : "Log In"}
                </button>
            </form>
            {services.capabilities.supportsPasswordReset && (
                <p style={{ marginTop: "1rem", textAlign: "center" }}>
                    <Link to="/reset-password">Forgot your password?</Link>
                </p>
            )}
            {services.capabilities.supportsGoogle && (
                <div style={{ marginTop: "1rem" }}>
                    <GoogleSignInButton />
                </div>
            )}
        </div>
    );
}
