/* =============================================================================
 * src/pages/LoginPage.tsx — Login page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import type { LoginInput } from "../domain/types/index.ts";

export default function LoginPage() {
    const navigate = useNavigate();
    const { services } = useAuth();
    const [input, setInput] = useState<LoginInput>({ email: "", password: "" });
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            await services.auth.login(input);
            navigate("/dashboard");
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: "400px", margin: "2rem auto", padding: "1rem" }}>
            <h1>Log In</h1>
            {error && (
                <ErrorMessage
                    message={error}
                    onDismiss={() => setError(null)}
                />
            )}
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: "1rem" }}>
                    <label htmlFor="email">Email</label>
                    <input
                        id="email"
                        type="email"
                        required
                        value={input.email}
                        onChange={(e) => setInput({ ...input, email: e.target.value })}
                        style={{
                            width: "100%",
                            display: "block",
                            marginTop: "0.5rem",
                            padding: "0.5rem",
                            border: "1px solid #ddd",
                            borderRadius: "4px",
                            fontSize: "1rem",
                        }}
                    />
                </div>
                <div style={{ marginBottom: "1rem" }}>
                    <label htmlFor="password">Password</label>
                    <input
                        id="password"
                        type="password"
                        required
                        value={input.password}
                        onChange={(e) => setInput({ ...input, password: e.target.value })}
                        style={{
                            width: "100%",
                            display: "block",
                            marginTop: "0.5rem",
                            padding: "0.5rem",
                            border: "1px solid #ddd",
                            borderRadius: "4px",
                            fontSize: "1rem",
                        }}
                    />
                </div>
                <button
                    type="submit"
                    disabled={isLoading}
                    style={{
                        width: "100%",
                        padding: "0.75rem",
                        backgroundColor: "#007bff",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        fontSize: "1rem",
                        cursor: isLoading ? "not-allowed" : "pointer",
                        opacity: isLoading ? 0.7 : 1,
                    }}
                >
                    {isLoading ? "Logging in..." : "Log In"}
                </button>
            </form>
            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                No account? <Link to="/register" style={{ color: "#007bff" }}>Register</Link>
            </p>
        </div>
    );
}
