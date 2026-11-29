/* =============================================================================
 * src/pages/RegisterPage.tsx — Registration page
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useAuth } from "../app/AuthContext.tsx";
import ErrorMessage from "../components/common/ErrorMessage.tsx";
import type { RegisterInput } from "../domain/types/index.ts";

export default function RegisterPage() {
    const navigate = useNavigate();
    const { services } = useAuth();
    const [input, setInput] = useState<RegisterInput>({ name: "", email: "", password: "" });
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            await services.auth.register(input);
            navigate("/dashboard");
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: "400px", margin: "2rem auto", padding: "1rem" }}>
            <h1>Register</h1>
            {error && (
                <ErrorMessage
                    message={error}
                    onDismiss={() => setError(null)}
                />
            )}
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: "1rem" }}>
                    <label htmlFor="name">Name</label>
                    <input
                        id="name"
                        type="text"
                        required
                        value={input.name}
                        onChange={(e) => setInput({ ...input, name: e.target.value })}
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
                    <label htmlFor="password">Password (min 8 chars)</label>
                    <input
                        id="password"
                        type="password"
                        minLength={8}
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
                    {isLoading ? "Registering..." : "Register"}
                </button>
            </form>
            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                Already registered? <Link to="/login" style={{ color: "#007bff" }}>Log In</Link>
            </p>
        </div>
    );
}
