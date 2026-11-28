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
            {error && <div className="error">{error}</div>}
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: "1rem" }}>
                    <label htmlFor="name">Name</label>
                    <input
                        id="name"
                        type="text"
                        required
                        value={input.name}
                        onChange={(e) => setInput({ ...input, name: e.target.value })}
                        style={{ width: "100%", display: "block", marginTop: "0.5rem" }}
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
                        style={{ width: "100%", display: "block", marginTop: "0.5rem" }}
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
                        style={{ width: "100%", display: "block", marginTop: "0.5rem" }}
                    />
                </div>
                <button type="submit" disabled={isLoading} style={{ width: "100%" }}>
                    {isLoading ? "Registering..." : "Register"}
                </button>
            </form>
            <p style={{ marginTop: "1rem", textAlign: "center" }}>
                Already registered? <Link to="/login">Log In</Link>
            </p>
        </div>
    );
}
