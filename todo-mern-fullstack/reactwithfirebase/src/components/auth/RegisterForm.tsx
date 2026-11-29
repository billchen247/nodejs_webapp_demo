import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../app/AuthContext.tsx";
import ErrorMessage from "../common/ErrorMessage.tsx";
import FormField from "../common/FormField.tsx";
import { primaryButtonStyle } from "../common/formStyles.ts";

export default function RegisterForm() {
    const navigate = useNavigate();
    const { register } = useAuth();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    // Firebase signs the user in before registration finishes, so the app may already have
    // moved on (even logged out). Only navigate if this form is still on screen.
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        try {
            await register({ name, email, password });
            if (mounted.current) navigate("/dashboard");
        } catch (err) {
            if (mounted.current) setError((err as Error).message);
        } finally {
            if (mounted.current) setIsLoading(false);
        }
    };

    return (
        <div>
            {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}
            <form onSubmit={handleSubmit} aria-label="Register">
                <FormField id="name" label="Name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
                <FormField id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <FormField
                    id="password"
                    label="Password"
                    hint="At least 8 characters."
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                <button type="submit" disabled={isLoading} style={primaryButtonStyle(isLoading)}>
                    {isLoading ? "Registering..." : "Register"}
                </button>
            </form>
        </div>
    );
}
